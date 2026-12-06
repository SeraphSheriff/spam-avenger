/* Spam Avenger for Gmail — background worker (v1.0.73).
 *
 * A thin network proxy for the panel, plus (v1.0.83) the
 * Gmail-access toolbar badge. The proxy exists for one reason: the lane-gating checks need to fetch
 * exists for one reason: the lane-gating checks need to fetch
 * the SENDER's and the LINK's websites (arbitrary hosts a
 * content script cannot read — page-origin CORS), read DNS
 * answers, and enumerate subdomains via crt.sh. All decisions
 * are made by lib/analyze.js in the panel; this file only
 * fetches and hands back raw facts.
 *
 * It runs as a service worker in Chrome and as an event page
 * in Firefox (the manifest carries both background keys and
 * points them at this one file — hence: no importScripts, no
 * DOM, no state worth keeping). Messages are accepted only in
 * the { sa: 1, kind: ... } shape the content script sends,
 * hostnames are validated before any fetch, and every fetch
 * is credential-free with a short timeout — a probe must never
 * hang the panel.
 */
(function () {
  "use strict";

  var api = (typeof chrome !== "undefined" && chrome.runtime)
    ? chrome : ((typeof browser !== "undefined") ? browser : null);
  if (!api || !api.runtime || !api.runtime.onMessage) return;

  var HOST_RE = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

  function fetchText(url, timeoutMs, cap) {
    return new Promise(function (resolve) {
      var ctl = (typeof AbortController !== "undefined")
        ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) {} }
      }, timeoutMs);
      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(v);
      }
      var p;
      try {
        p = fetch(url, {
          credentials: "omit",
          redirect: "follow",
          signal: ctl ? ctl.signal : undefined,
          headers: { "Accept": "text/html,application/xhtml+xml,*/*" }
        });
      } catch (e) {
        finish(null);
        return;
      }
      Promise.resolve(p).then(function (res) {
        var finalHost = "";
        try {
          finalHost = new URL(res.url).hostname || "";
        } catch (e) {}
        var out = {
          status: res.status,
          finalUrl: res.url || url,
          finalHost: finalHost,
          contentType: (res.headers && res.headers.get)
            ? (res.headers.get("content-type") || "") : ""
        };
        // Bodies are read only for page-shaped answers; the
        // classification needs a snippet, never the whole page.
        if (!/html|text|xhtml/i.test(out.contentType) &&
            out.contentType !== "") {
          out.text = "";
          out.raw = "";
          finish(out);
          return;
        }
        res.text().then(function (t) {
          var full = String(t || "");
          out.raw = full.slice(0, cap);
          out.text = full.replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
            .trim().slice(0, 4000);
          finish(out);
        }, function () {
          out.text = "";
          out.raw = "";
          finish(out);
        });
      }, function (err) {
        finish({ error: String((err && err.name) || "fetch-failed") });
      });
    });
  }

  // Probe one host's website: HTTPS first (the modern web),
  // plain HTTP when HTTPS fails outright at network level.
  // An HTTP error status is still an ANSWER (a real server
  // refusing is a real server) — only a network failure falls
  // through to the second scheme.
  function probeSite(host) {
    if (!HOST_RE.test(String(host || ""))) {
      return Promise.resolve({ outcome: "error", error: "bad-host" });
    }
    return fetchText("https://" + host + "/", 6000, 9000)
      .then(function (r) {
        if (r && !r.error) {
          return { outcome: "response", status: r.status,
            finalUrl: r.finalUrl, finalHost: r.finalHost,
            contentType: r.contentType, text: r.text, raw: r.raw };
        }
        return fetchText("http://" + host + "/", 6000, 9000)
          .then(function (r2) {
            if (r2 && !r2.error) {
              return { outcome: "response", status: r2.status,
                finalUrl: r2.finalUrl, finalHost: r2.finalHost,
                contentType: r2.contentType, text: r2.text,
                raw: r2.raw };
            }
            return { outcome: "error",
              error: (r2 && r2.error) || (r && r.error) || "fetch-failed" };
          });
      });
  }

  // One DNS-over-HTTPS question, answered as the parsed reply
  // (or null). dns.google is already a permitted host; running
  // it here keeps the origin-discovery queries in one place.
  function doh(name, type) {
    var n = String(name || "").toLowerCase().replace(/\.$/, "");
    var t = String(type || "A").toUpperCase();
    if (!HOST_RE.test(n) ||
        ["A", "AAAA", "MX", "TXT", "CNAME"].indexOf(t) === -1) {
      return Promise.resolve(null);
    }
    return fetchText("https://dns.google/resolve?name=" +
      encodeURIComponent(n) + "&type=" + encodeURIComponent(t),
      5000, 60000).then(function (r) {
        if (!r || r.error || !r.raw) return null;
        try { return JSON.parse(r.raw); } catch (e) { return null; }
      });
  }

  // Subdomain enumeration from Certificate Transparency
  // (crt.sh): every name that has ever carried a certificate
  // for this domain. Returns the de-duplicated hostname list
  // (wildcards stripped, the apex itself dropped), or null
  // when the service can't be reached — callers treat null as
  // "no extra candidates", never as an error.
  function crtsh(domain) {
    var d = String(domain || "").toLowerCase().replace(/\.$/, "")
      .replace(/^www\./, "");
    if (!HOST_RE.test(d)) return Promise.resolve(null);
    return fetchText("https://crt.sh/?q=%25." +
      encodeURIComponent(d) + "&output=json", 8000, 400000)
      .then(function (r) {
        if (!r || r.error || !r.raw) return null;
        var rows;
        try { rows = JSON.parse(r.raw); } catch (e) { return null; }
        if (!Array.isArray(rows)) return null;
        var seen = {};
        var out = [];
        rows.forEach(function (row) {
          var names = String((row && row.name_value) || "")
            .split(/\n/);
          names.forEach(function (nm) {
            nm = nm.trim().toLowerCase()
              .replace(/^\*\./, "").replace(/\.$/, "");
            if (nm && nm !== d && !seen[nm] &&
                nm.endsWith("." + d)) {
              seen[nm] = 1;
              out.push(nm);
            }
          });
        });
        return out.slice(0, 300);
      });
  }

  // v1.0.83: the Gmail-access badge. Firefox MV3 can leave
  // the manifest's host permissions ungranted after install,
  // so the shield silently never paints (see lib/demand.js
  // for the popup half of this fix). While access to the
  // Gmail origin is ungranted, the toolbar action carries a
  // "!" badge — a visible something's-wrong mark before the
  // user clicks anything. Granted (Chrome, always) clears
  // it, silently. Checked at install/startup and whenever
  // permissions change; an API that can't answer leaves the
  // badge alone.
  var GMAIL_ACCESS = { origins: ["https://mail.google.com/*"] };
  function applyGmailBadge(granted) {
    if (typeof granted !== "boolean") return;
    if (!api.action || !api.action.setBadgeText) return;
    try {
      api.action.setBadgeText({ text: granted ? "" : "!" });
      if (!granted && api.action.setBadgeBackgroundColor) {
        api.action.setBadgeBackgroundColor(
          { color: "#c0392b" });
      }
    } catch (e) {}
  }
  function refreshGmailBadge() {
    if (!api.permissions || !api.permissions.contains) return;
    try {
      var r = api.permissions.contains(GMAIL_ACCESS,
        function (g) { applyGmailBadge(g); });
      if (r && typeof r.then === "function") {
        r.then(function (g) { applyGmailBadge(g); },
               function () {});
      }
    } catch (e) {}
  }
  if (api.runtime.onInstalled) {
    api.runtime.onInstalled.addListener(refreshGmailBadge);
  }
  if (api.runtime.onStartup) {
    api.runtime.onStartup.addListener(refreshGmailBadge);
  }
  if (api.permissions) {
    if (api.permissions.onAdded) {
      api.permissions.onAdded.addListener(refreshGmailBadge);
    }
    if (api.permissions.onRemoved) {
      api.permissions.onRemoved.addListener(refreshGmailBadge);
    }
  }
  refreshGmailBadge();

  // v1.0.100: the all-sites grant is OPTIONAL now. Through
  // v1.0.99 the manifest's host_permissions carried
  // https://*/* + http://*/* — every install held access to
  // every website from day one, although only two features
  // spend it: the redirect walk and the site probe below
  // (both fetch arbitrary hosts). The wildcards now live in
  // optional_host_permissions, and the panel asks for them
  // only when the user clicks one of those two features.
  // The panel is a content script and content scripts have
  // no permissions API in either browser, so the panel
  // asks HERE: contains() is answered from this worker,
  // and the request itself is fired by the grant page (the
  // toolbar popup, popup.html, opened in a tab — an
  // extension page, where a click is a user gesture and
  // permissions.request genuinely prompts; a request from
  // this worker would carry no gesture — Firefox refuses
  // those outright, and a service worker has no UI surface
  // for Chrome's prompt either).
  var HOST_ACCESS = { origins: ["https://*/*", "http://*/*"] };
  function hostAccessContains(cb) {
    if (!api.permissions || !api.permissions.contains) {
      cb(null);
      return;
    }
    var done = false;
    function finish(v) {
      if (done) return;
      done = true;
      cb(typeof v === "boolean" ? v : null);
    }
    try {
      var r = api.permissions.contains(HOST_ACCESS,
        function (g) { finish(g); });
      if (r && typeof r.then === "function") {
        r.then(function (g) { finish(g); },
               function () { finish(null); });
      }
    } catch (e) { finish(null); }
  }

  // One grant flow at a time: the Gmail tab that asked, and
  // the grant tab opened for it. The result reaches the
  // panel three ways, whichever lands first — the grant
  // page's own "grant-result" message (relayed below),
  // permissions.onAdded (the grant landing by any route),
  // and the grant tab closing (the user dismissed the ask
  // unanswered: the panel settles on the current truth).
  // The panel also re-checks contains() itself when its
  // window regains focus, so a missed relay cannot strand
  // the flow.
  var grantFlow = null; // { tabId, grantTabId }
  function relayGrantResult(granted) {
    if (!grantFlow || grantFlow.tabId == null) return;
    var tabId = grantFlow.tabId;
    grantFlow = null;
    if (!api.tabs || !api.tabs.sendMessage) return;
    var msg = { sa: 1, kind: "host-grant-result",
      granted: !!granted };
    try {
      var r = api.tabs.sendMessage(tabId, msg,
        function () {
          // Swallow lastError: a panel that navigated
          // away mid-flow is a normal outcome.
          try { void api.runtime.lastError; } catch (e) {}
        });
      if (r && typeof r.then === "function") {
        r.then(function () {}, function () {});
      }
    } catch (e) {}
  }
  function settleGrantFlow() {
    if (!grantFlow) return;
    hostAccessContains(function (g) {
      if (g === true) relayGrantResult(true);
    });
  }
  if (api.permissions && api.permissions.onAdded) {
    api.permissions.onAdded.addListener(settleGrantFlow);
  }
  if (api.tabs && api.tabs.onRemoved) {
    api.tabs.onRemoved.addListener(function (tabId) {
      if (grantFlow && grantFlow.grantTabId === tabId) {
        hostAccessContains(function (g) {
          relayGrantResult(g === true);
        });
      }
    });
  }
  function openGrantPage(sender, sendResponse) {
    grantFlow = { tabId: (sender && sender.tab)
      ? sender.tab.id : null, grantTabId: null };
    if (!api.tabs || !api.tabs.create) {
      sendResponse({ opened: false });
      return;
    }
    var url = api.runtime.getURL("popup.html") +
      "?sa-grant=hosts";
    var answered = false;
    function opened(tab) {
      if (answered) return;
      answered = true;
      if (tab && grantFlow) grantFlow.grantTabId = tab.id;
      sendResponse({ opened: !!tab });
    }
    try {
      var r = api.tabs.create({ url: url }, opened);
      if (r && typeof r.then === "function") {
        r.then(opened, function () { opened(null); });
      }
    } catch (e) { opened(null); }
  }

  // v1.0.95: the redirect walk, for the panel's Payload
  // domains section. On the user's click ONLY (the panel
  // never asks on its own — following a spam link is a
  // click, and a click is the user's call), fetch one of
  // the message's URLs with redirect handling MANUAL, so
  // every hop is recorded: the chain is the evidence that
  // surfaces the domains hiding behind the message's
  // links (the eyefix.fun case: the buy link's domain
  // existed only as a redirect target). Nothing is
  // rendered and no body is read — statuses and Location
  // headers only, bodies cancelled unread. Credential-
  // free, per-hop timeout, a small hop cap, loop-safe.
  // Resolves { url, chain, finalUrl, status } or
  // { url, chain, error } — never rejects.
  var WALK_MAX_HOPS = 6;
  var WALK_TIMEOUT_MS = 6000;
  function walkRedirects(startUrl) {
    var start = String(startUrl || "");
    var parsed;
    try { parsed = new URL(start); } catch (e) {
      return Promise.resolve({ url: start, chain: [start],
        error: "bad-url" });
    }
    if ((parsed.protocol !== "http:" &&
         parsed.protocol !== "https:") ||
        !HOST_RE.test(parsed.hostname || "")) {
      return Promise.resolve({ url: start, chain: [start],
        error: "bad-url" });
    }
    var chain = [start];
    var current = start;
    function hop() {
      if (chain.length - 1 >= WALK_MAX_HOPS) {
        return Promise.resolve({ url: start, chain: chain,
          finalUrl: current, status: 0, truncated: true });
      }
      var ctl = (typeof AbortController !== "undefined")
        ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) {} }
      }, WALK_TIMEOUT_MS);
      var p;
      try {
        p = fetch(current, {
          credentials: "omit",
          redirect: "manual",
          signal: ctl ? ctl.signal : undefined,
          headers: { "Accept": "text/html,application/xhtml+xml,*/*" }
        });
      } catch (e) {
        clearTimeout(timer);
        return Promise.resolve({ url: start, chain: chain,
          finalUrl: current, error: "fetch-failed" });
      }
      return Promise.resolve(p).then(function (res) {
        clearTimeout(timer);
        if (res.body && res.body.cancel) {
          try { res.body.cancel(); } catch (e) {}
        }
        var loc = (res.headers && res.headers.get)
          ? res.headers.get("location") : null;
        if (res.status >= 300 && res.status < 400 && loc) {
          var next;
          try { next = new URL(loc, current).href; }
          catch (e) {
            return { url: start, chain: chain,
              finalUrl: current, status: res.status };
          }
          if (!/^https?:\/\//i.test(next) ||
              chain.indexOf(next) !== -1) {
            return { url: start, chain: chain,
              finalUrl: current, status: res.status };
          }
          chain.push(next);
          current = next;
          return hop();
        }
        return { url: start, chain: chain,
          finalUrl: current, status: res.status };
      }, function () {
        clearTimeout(timer);
        return { url: start, chain: chain,
          finalUrl: current, error: "fetch-failed" };
      });
    }
    return hop();
  }

  api.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || msg.sa !== 1) return false;
    if (msg.kind === "probe") {
      probeSite(msg.host).then(sendResponse);
      return true;
    }
    if (msg.kind === "walk") {
      walkRedirects(msg.url).then(sendResponse);
      return true;
    }
    if (msg.kind === "doh") {
      doh(msg.name, msg.type).then(sendResponse);
      return true;
    }
    if (msg.kind === "crtsh") {
      crtsh(msg.domain).then(sendResponse);
      return true;
    }
    if (msg.kind === "perm-hosts") {
      // v1.0.100: the panel's all-sites access check (the
      // content script has no permissions API of its own).
      // granted is true / false, or null when the API can't
      // answer — the panel treats null as "behave as the
      // pre-v1.0.100 builds did" and asks nothing.
      hostAccessContains(function (g) {
        sendResponse({ granted: g });
      });
      return true;
    }
    if (msg.kind === "grant-hosts") {
      // v1.0.100: open the grant page for the panel; the
      // answer comes back through relayGrantResult.
      openGrantPage(sender, sendResponse);
      return true;
    }
    if (msg.kind === "grant-result") {
      // v1.0.100: the grant page reporting its prompt's
      // outcome — relay it to the panel tab that asked.
      relayGrantResult(!!msg.granted);
      sendResponse({ relayed: true });
      return false;
    }
    return false;
  });
})();
