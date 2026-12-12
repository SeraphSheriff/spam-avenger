// Spam Avenger v1.0.131 (the v1.0.89 RC18 package) —
// queued-fixes.md item 18 + ADDENDUM: the Google
// Forms receipt specimen. Michael's RC17 live test
// (Dec 12 2026) ran a genuine Forms response receipt
// (spamdodger@gmail.com, Dec 11 2026 19:14 UTC) and
// the panel indicted itself four ways:
//   1. the link trace LED with the
//      fonts.googleapis.com/css stylesheet URL and
//      built a hosting complaint to
//      network-abuse@google.com naming it the landing
//      page;
//   2. Payload domains stacked three-lane trios
//      (platform/registrar + host + Netcraft) for
//      googleapis.com, schema.org AND forms.gle —
//      nine buttons, all aimed at Google;
//   3. schema.org — a namespace URI
//      (http://schema.org/ViewAction), never a page —
//      got a registrar leg;
//   4. docs.google.com got no leg at all (diagnosed
//      below: the settled provider-whitelist /
//      own-domain policy, NOT a bug — pinned as
//      policy, unchanged).
// gstatic.com was correctly furniture-suppressed and
// stays that way.
//
// The fixture drive (the real specimen through the
// classifier, per-URL) established the two survival
// paths from evidence:
//   (a) the fonts URL survived on the TEXT source:
//       furnitureOnlyUrls counts any URL found in a
//       tag-stripped text source as reader-visible,
//       and stripTags left <style> element CONTENTS
//       standing as "text" — the stylesheet @import
//       rode the CSS source into the page set. (The
//       raw side was already stripped; the text side
//       was the hole. isAssetUrl also missed the URL:
//       the Fonts API path is the bare segment /css,
//       no dot-extension.)
//   (b) the schema.org URI survived in the STRIPPED
//       RAW source: it rides an itemtype attribute
//       (<div itemprop="action" itemscope
//       itemtype="http://schema.org/ViewAction">) and
//       stripFurnitureContexts stripped xmlns and
//       schemalocation but not itemtype/itemid.
//
// What this file pins:
//   - identity: manifest 1.0.131, SA_BUILD_LABEL
//     RC20.89, the header composition.
//   - the fixture end-to-end: the furniture set is
//     exactly {fonts URL, schema.org URI, the two
//     gstatic PNGs}; forms.gle is the primary link and
//     stays it with the stylesheet forced to the head
//     of the URL list (the live extraction order);
//     payloadDomainList marks the googleapis.com and
//     schema.org groups furniture-only and carries NO
//     google.com group (the docs.google.com policy
//     pin: whitelisted provider infrastructure).
//   - the root fixes as units: stripTags excises
//     script/style bodies; isAssetUrl knows /css,
//     /css2 and .dtd; the class rules (isResourceUrl /
//     isNamespaceUrl) make a resource endpoint or a
//     vocabulary URI furniture even as an anchor
//     target, while a storage.googleapis.com payload
//     page is untouched; stripFurnitureContexts
//     strips itemtype/itemid.
//   - the operator dedupe on a stubbed trace: three
//     payload domains, two sharing one operator — one
//     host leg and one Netcraft leg per operator, the
//     duplicate row's facts standing, its registrar
//     leg untouched; a platform row builds NO host
//     lane and NO Netcraft evidence while its platform
//     evidence stands.
//   - source-shape pins for each change, and the
//     panel's two new stand-down notes.

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else {
    fail++;
    console.log("  FAIL " + name +
      (extra ? " — " + extra : ""));
  }
}
function extractFn(src, name) {
  const start = src.indexOf("function " + name + "(");
  if (start === -1) return "";
  let depth = 0, end = -1;
  for (let i = src.indexOf("{", start); i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--; if (!depth) { end = i; break; }
    }
  }
  return src.slice(start, end + 1);
}

// ---------- identity ----------
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const sb = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"), sb);
  ok("drive: the header composes name + RC18.89 tag " +
    "(this file's own RC18-era example values; " +
    "the internal version absent)",
    sb.saHeaderText("RC18.89", "1.0.129") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC18.89" &&
    sb.saHeaderText("RC18.89", "1.0.129")
      .indexOf("1.0.129") === -1);
})();

// ---------- the fixture, end to end ----------
const FIXTURE = path.join(__dirname, "fixtures",
  "google-forms-receipt-2026-12-11.eml");
const rawFixture = fs.readFileSync(FIXTURE, "utf8");
ok("fixture: the saved specimen is the genuine Forms " +
  "receipt (forms-receipts-noreply@google.com)",
  rawFixture.indexOf(
    "forms-receipts-noreply@google.com") !== -1);
const fa = SA.analyze(rawFixture);
const FONTS_URL = fa.urls.filter(function (u) {
  return u.indexOf("fonts.googleapis.com") !== -1;
})[0];
const SCHEMA_URL = "http://schema.org/ViewAction";
const GLE_URL = "https://forms.gle/8iLqNLdwVqfvD1Cj9";
ok("fixture: the furniture set is exactly the fonts " +
  "stylesheet, the schema.org URI and the two " +
  "gstatic PNGs — four URLs, no more",
  fa.furnitureUrls.length === 4 &&
  fa.furnitureUrls.indexOf(FONTS_URL) !== -1 &&
  fa.furnitureUrls.indexOf(SCHEMA_URL) !== -1 &&
  fa.furnitureUrls.filter(function (u) {
    return u.indexOf("www.gstatic.com") !== -1;
  }).length === 2,
  JSON.stringify(fa.furnitureUrls));
ok("fixture: the forms.gle short link is NOT " +
  "furniture and IS the primary link; the payload " +
  "is the form",
  fa.furnitureUrls.indexOf(GLE_URL) === -1 &&
  SA.primaryLink(fa) === GLE_URL &&
  SA.primaryLinkDomain(fa) === "forms.gle",
  SA.primaryLink(fa));
(function () {
  const re = [FONTS_URL].concat(fa.urls.filter(
    function (u) { return u !== FONTS_URL; }));
  const reordered = Object.assign({}, fa, { urls: re });
  ok("fixture: with the stylesheet forced to the " +
    "head of the URL list (the live RC17 extraction " +
    "order) the primary link is STILL the form — " +
    "the stylesheet can never lead the trace",
    SA.primaryLink(reordered) === GLE_URL,
    SA.primaryLink(reordered));
})();
(function () {
  const groups = {};
  SA.payloadDomainList(fa).forEach(function (g) {
    groups[g.domain] = g;
  });
  ok("fixture: payloadDomainList marks the " +
    "googleapis.com and schema.org groups " +
    "furniture-only, keeps forms.gle a page group, " +
    "and the gstatic suppression still holds",
    !!groups["googleapis.com"] &&
    groups["googleapis.com"].furnitureOnly === true &&
    !!groups["schema.org"] &&
    groups["schema.org"].furnitureOnly === true &&
    !!groups["gstatic.com"] &&
    groups["gstatic.com"].furnitureOnly === true &&
    !!groups["forms.gle"] &&
    groups["forms.gle"].furnitureOnly === false,
    JSON.stringify(Object.keys(groups)));
  ok("fixture: NO google.com group exists — " +
    "docs.google.com is mailbox-provider " +
    "infrastructure (the PROVIDER_WHITELIST) and " +
    "never becomes payload; that is the settled " +
    "policy behind the 'missing' docs leg, pinned " +
    "here unchanged, not a bug",
    !groups["google.com"] &&
    SA.whitelisted("docs.google.com") === true &&
    SA.whitelisted("drive.google.com") === true);
})();

// ---------- the root fixes as units ----------
(function () {
  const sb = {};
  vm.runInNewContext(
    extractFn(libSrc, "stripTags"), sb);
  const stripped = sb.stripTags(
    "<style nonce=\"x\">@import url(" +
    "https://fonts.googleapis.com/css?family=X);" +
    "</style><p>Hello reader</p>" +
    "<script>var u = \"https://tracker.example/x\";" +
    "</script>");
  ok("unit: stripTags excises style and script " +
    "BODIES — code the reader never sees is not " +
    "message text (survival path (a), closed at the " +
    "root)",
    stripped.indexOf("fonts.googleapis.com") === -1 &&
    stripped.indexOf("tracker.example") === -1 &&
    stripped.indexOf("Hello reader") !== -1,
    JSON.stringify(stripped));
})();
ok("unit: isAssetUrl knows the bare /css and /css2 " +
  "segments and the .dtd class — and a real page is " +
  "still not an asset",
  SA.isAssetUrl(FONTS_URL) === true &&
  SA.isAssetUrl("https://fonts.googleapis.com/css2" +
    "?family=Roboto") === true &&
  SA.isAssetUrl("http://www.w3.org/TR/xhtml1/DTD/" +
    "xhtml1-transitional.dtd") === true &&
  SA.isAssetUrl("https://example.com/landing.html") ===
    false &&
  SA.isAssetUrl("https://example.com/logo.png") ===
    true);
ok("unit: isResourceUrl / isNamespaceUrl classify " +
  "by what a URL IS — fonts hosts and /css paths " +
  "are resources, schema.org is a vocabulary, and " +
  "a storage.googleapis.com payload page is " +
  "NEITHER (exact hosts, never a googleapis suffix)",
  SA.isResourceUrl(FONTS_URL) === true &&
  SA.isResourceUrl("https://fonts.gstatic.com/s/" +
    "roboto/v30/font.woff2") === true &&
  SA.isResourceUrl("https://cdn.example/css") ===
    true &&
  SA.isResourceUrl("https://storage.googleapis.com" +
    "/bucket/page.html") === false &&
  SA.isNamespaceUrl(SCHEMA_URL) === true &&
  SA.isNamespaceUrl("https://www.schema.org/Thing") ===
    true &&
  SA.isNamespaceUrl("https://example.com/") === false);
(function () {
  const FONTS = FONTS_URL;
  const anchorRaw = "<a href=\"" + FONTS + "\">x</a>";
  ok("unit: the class rule beats context — the " +
    "fonts URL is furniture even as an ANCHOR " +
    "target and even as bare visible text; the " +
    "schema.org URI is furniture as an anchor too",
    SA.furnitureOnlyUrls([FONTS], [anchorRaw],
      ["see " + FONTS]).indexOf(FONTS) !== -1 &&
    SA.furnitureOnlyUrls([FONTS], ["<p>x</p>"],
      ["see " + FONTS + " now"]).indexOf(FONTS) !== -1 &&
    SA.furnitureOnlyUrls([SCHEMA_URL],
      ["<a href=\"" + SCHEMA_URL + "\">x</a>"],
      [""]).indexOf(SCHEMA_URL) !== -1);
  const GCS = "https://storage.googleapis.com/" +
    "bucket/page.html";
  ok("unit: a storage.googleapis.com page that is " +
    "anchored and visible is NOT furniture — the " +
    "Dec 5 fixture's real phish page keeps its lanes",
    SA.furnitureOnlyUrls([GCS],
      ["<a href=\"" + GCS + "\">go</a>"],
      ["go " + GCS]).indexOf(GCS) === -1);
})();
(function () {
  const src = "<div itemprop=\"action\" itemscope " +
    "itemtype=\"http://schema.org/ViewAction\">" +
    "<meta itemprop=\"url\" content=\"https://" +
    "docs.google.com/forms/x\"></div>" +
    "<a href=\"https://real.example/landing\">go</a>";
  const out = SA.stripFurnitureContexts(src);
  ok("unit: stripFurnitureContexts strips itemtype " +
    "(survival path (b), closed at the root) — the " +
    "schema.org URI is gone from the stripped " +
    "source while a real anchor survives",
    out.indexOf("schema.org") === -1 &&
    out.indexOf("real.example/landing") !== -1,
    out);
})();

// ---------- operator dedupe: modeled rows ----------
(function () {
  function mrow(domain, org, abuse, over) {
    return Object.assign({
      domain: domain, furnitureOnly: false,
      coveredBySender: false, benign: false,
      platform: null, operatorDup: null,
      hostInfo: { ip: "203.0.113.1", org: org,
        abuse: abuse },
      hostComplaint: { to: abuse, body: "host" },
      hostFormEvidence: "form",
      hostCloudflare: null,
      registrarComplaint: { to: "abuse@registrar.example",
        body: "registrar" }
    }, over || {});
  }
  const rows = [
    mrow("alpha-scam.example", "StubNet LLC",
      "abuse@stubnet.example"),
    mrow("beta-scam.example", "StubNet LLC",
      "abuse@stubnet.example"),
    mrow("gamma-scam.example", "OtherHost Inc",
      "abuse@otherhost.example"),
    mrow("tenant.example", "StubNet LLC",
      "abuse@stubnet.example",
      { platform: { name: "Google Cloud" },
        hostComplaint: null, hostFormEvidence: null })
  ];
  SA.markOperatorDups(rows, {});
  ok("dedupe: the first row per operator keeps its " +
    "host leg; the second same-operator row is " +
    "marked operatorDup naming the first domain, " +
    "its host letter and form evidence stood down, " +
    "its host FACTS and its REGISTRAR leg untouched",
    rows[0].operatorDup === null &&
    !!rows[0].hostComplaint &&
    !!rows[1].operatorDup &&
    rows[1].operatorDup.domain ===
      "alpha-scam.example" &&
    rows[1].operatorDup.operator === "StubNet LLC" &&
    rows[1].hostComplaint === null &&
    rows[1].hostFormEvidence === null &&
    rows[1].hostInfo.ip === "203.0.113.1" &&
    !!rows[1].registrarComplaint);
  ok("dedupe: a different operator keeps its legs, " +
    "and a PLATFORM row stands outside the " +
    "accounting — neither marked nor claiming the " +
    "operator's slot",
    rows[2].operatorDup === null &&
    !!rows[2].hostComplaint &&
    rows[3].operatorDup === null);
  ok("dedupe: payloadOperatorKey is the host " +
    "trace's own verdict (org + abuse desk), and " +
    "null when there is no operator to name",
    SA.payloadOperatorKey(rows[0]).key ===
      "stubnet llc|abuse@stubnet.example" &&
    SA.payloadOperatorKey({ hostInfo: null }) ===
      null &&
    SA.payloadOperatorKey({ hostInfo:
      { org: "", abuse: "" } }) === null);
})();

// ---------- the stubbed trace ----------
function vcard(pairs) {
  return ["vcard", [["version", {}, "text", "4.0"]]
    .concat(pairs)];
}
function domainRdap(registrar, abuse) {
  return {
    objectClassName: "domain",
    events: [{ eventAction: "registration",
      eventDate: "2026-12-01T00:00:00Z" }],
    entities: [{
      objectClassName: "entity", roles: ["registrar"],
      vcardArray: vcard([["fn", {}, "text", registrar]]),
      entities: [{
        objectClassName: "entity", roles: ["abuse"],
        vcardArray: vcard([["fn", {}, "text", "Abuse"],
          ["email", {}, "text", abuse]])
      }]
    }]
  };
}
function ipRdap(abuse, org) {
  return {
    objectClassName: "ip network", name: org,
    entities: [{
      objectClassName: "entity", roles: ["abuse"],
      vcardArray: vcard([["fn", {}, "text", org],
        ["email", {}, "text", abuse]])
    }]
  };
}
const DOMAIN_RDAP = {
  "alpha-scam.example": domainRdap("Stub Registrar LLC",
    "abuse@registrar.example"),
  "beta-scam.example": domainRdap("Stub Registrar LLC",
    "abuse@registrar.example"),
  "gamma-scam.example": domainRdap("Stub Registrar LLC",
    "abuse@registrar.example")
};
const HOST_IP = {
  "alpha-scam.example": "203.0.113.10",
  "beta-scam.example": "203.0.113.20",
  "gamma-scam.example": "203.0.113.30",
  "tenantbucket.storage.googleapis.com": "203.0.113.40"
};
const IP_RDAP = {
  "203.0.113.10": ipRdap("abuse@stubnet.example",
    "StubNet LLC"),
  "203.0.113.20": ipRdap("abuse@stubnet.example",
    "StubNet LLC"),
  "203.0.113.30": ipRdap("abuse@otherhost.example",
    "OtherHost Inc"),
  "203.0.113.40": ipRdap("network-abuse@google.com",
    "Google LLC")
};
function jsonRes(obj) {
  return Promise.resolve({
    ok: true, status: 200,
    json: function () { return Promise.resolve(obj); },
    text: function () {
      return Promise.resolve(JSON.stringify(obj));
    }
  });
}
global.fetch = function (url) {
  const u = String(url);
  if (u.indexOf("data.iana.org") !== -1) {
    return jsonRes({ services: [[["example", "com",
      "net"], ["https://rdap.stub/"]]] });
  }
  let m = u.match(/\/domain\/([a-z0-9.-]+)/i);
  if (m && DOMAIN_RDAP[
      decodeURIComponent(m[1]).toLowerCase()]) {
    return jsonRes(DOMAIN_RDAP[
      decodeURIComponent(m[1]).toLowerCase()]);
  }
  m = u.match(/\/ip\/([0-9.]+)/);
  if (m && IP_RDAP[m[1]]) return jsonRes(IP_RDAP[m[1]]);
  if (u.indexOf("dns.google") !== -1) {
    const nameM = u.match(/[?&]name=([a-z0-9.-]+)/i);
    const typeM = u.match(/[?&]type=([A-Z0-9]+)/i);
    const name = nameM
      ? decodeURIComponent(nameM[1]).toLowerCase() : "";
    const type = typeM ? typeM[1] : "A";
    if (type === "PTR" ||
        name.indexOf("in-addr.arpa") !== -1) {
      return jsonRes({ Status: 0, Answer: [{
        name: name, type: 12, TTL: 300,
        data: "host.stub.example." }] });
    }
    if (HOST_IP[name]) {
      return jsonRes({ Status: 0, Answer: [{
        name: name, type: 1, TTL: 300,
        data: HOST_IP[name] }] });
    }
    return jsonRes({ Status: 3 });
  }
  return Promise.reject(new Error("unstubbed: " + u));
};
const ALPHA = "https://alpha-scam.example/land";
const BETA = "https://beta-scam.example/land";
const GAMMA = "https://gamma-scam.example/land";
const PLAT = "https://tenantbucket.storage" +
  ".googleapis.com/payload.html";
const TRACE_A = {
  from: "\"Promo\" <promo@sender.example>",
  subject: "Claim your prize",
  date: "Fri, 12 Dec 2026 09:00:00 +0000",
  senderDomain: "sender.example",
  bucket: "spam",
  urls: [ALPHA, BETA, GAMMA, PLAT],
  fullHeaders: "From: \"Promo\" " +
    "<promo@sender.example>\n" +
    "Subject: Claim your prize",
  bodyText: "Claim your prize now."
};
SA.tracePayloadDomains(TRACE_A).then(function () {
  const rows = TRACE_A.payloadDomains || [];
  function rowFor(d) {
    return rows.filter(function (r) {
      return r.domain === d;
    })[0];
  }
  const alpha = rowFor("alpha-scam.example");
  const beta = rowFor("beta-scam.example");
  const gamma = rowFor("gamma-scam.example");
  const plat = rowFor("googleapis.com");
  ok("trace: four rows — three payload domains and " +
    "the googleapis.com platform row",
    rows.length === 4 && !!alpha && !!beta &&
    !!gamma && !!plat,
    JSON.stringify(rows.map(function (r) {
      return r.domain; })));
  ok("trace: the first StubNet row keeps the " +
    "operator's host leg (email to " +
    "abuse@stubnet.example) and is no duplicate",
    !!alpha && !!alpha.hostComplaint &&
    alpha.hostComplaint.to ===
      "abuse@stubnet.example" &&
    alpha.operatorDup === null);
  ok("trace: the second StubNet row is the " +
    "operator duplicate — host leg stood down, " +
    "facts standing, registrar leg untouched",
    !!beta && !!beta.operatorDup &&
    beta.operatorDup.domain === "alpha-scam.example" &&
    beta.hostComplaint === null &&
    beta.hostFormEvidence === null &&
    !!beta.hostInfo &&
    beta.hostInfo.ip === "203.0.113.20" &&
    !!beta.registrarComplaint);
  ok("trace: the OtherHost row keeps its own host " +
    "leg — the dedupe is per operator, not per " +
    "section",
    !!gamma && gamma.operatorDup === null &&
    !!gamma.hostComplaint &&
    gamma.hostComplaint.to ===
      "abuse@otherhost.example");
  ok("trace: across the section exactly TWO host " +
    "legs stand for three non-platform domains " +
    "(one per operator)",
    rows.filter(function (r) {
      return !!r.hostComplaint;
    }).length === 2);
  ok("trace: the platform row collapsed into its " +
    "platform leg — platform evidence built, NO " +
    "host lane of any kind, NO Netcraft evidence",
    !!plat && !!plat.platform &&
    plat.platform.name === "Google Cloud" &&
    !!plat.platformFormEvidence &&
    plat.hostComplaint === null &&
    plat.hostFormEvidence === null &&
    plat.hostCloudflare === null &&
    SA.buildPayloadNetcraftEvidence(TRACE_A, plat) ===
      null);
  ok("trace: Netcraft evidence stands for the " +
    "operator's first row and is null for its " +
    "duplicate — one Netcraft leg per operator",
    !!SA.buildPayloadNetcraftEvidence(TRACE_A,
      alpha) &&
    SA.buildPayloadNetcraftEvidence(TRACE_A,
      beta) === null);
}).then(function () {
  // ---------- source-shape pins ----------
  ok("source: stripTags excises script/style bodies; " +
    "stripFurnitureContexts strips itemtype/itemid",
    libSrc.indexOf(
      ".replace(/<style\\b[\\s\\S]*?<\\/style\\s*>/gi") !==
      -1 &&
    libSrc.indexOf("(?:itemtype|itemid)") !== -1);
  ok("source: the class rules and the operator " +
    "dedupe are wired — RESOURCE_HOSTS exact-host " +
    "list, the trace's platform stand-down, " +
    "markOperatorDups at both trace entry points, " +
    "the Netcraft builder's platform/dup guard",
    libSrc.indexOf("RESOURCE_HOSTS") !== -1 &&
    libSrc.indexOf("if (pd.platform) return pd;") !==
      -1 &&
    libSrc.indexOf("markOperatorDups(rows, {});") !==
      -1 &&
    libSrc.indexOf("markOperatorDups(rows, seen);") !==
      -1 &&
    libSrc.indexOf(
      "if (pd.platform || pd.operatorDup) " +
      "return null;") !== -1);
  ok("source: the panel carries the two stand-down " +
    "notes (operator duplicate, platform row) ahead " +
    "of the generic host branch",
    contentSrc.indexOf("Same operator as the ") !== -1 &&
    contentSrc.indexOf(
      "The platform report above is this row") !== -1 &&
    contentSrc.indexOf("pd.operatorDup") !== -1);

  console.log("\n" + pass + " passed, " + fail +
    " failed");
  if (fail) process.exitCode = 1;
}).catch(function (e) {
  console.log("ERROR " + (e && e.stack || e));
  console.log("\n" + pass + " passed, " +
    (fail + 1) + " failed");
  process.exitCode = 1;
});
