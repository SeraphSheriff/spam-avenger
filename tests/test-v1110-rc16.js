// Spam Avenger for Gmail — v1.0.110 (RC16) pins.
// Born with v1.0.110. The RC15 live test (Dec 5, 2026)
// came back "really clean" and left two tail items:
//   (1) FTC + SAFE BROWSING: THE LAUNCHED STAMP LEAVES
//       THE STATUS LINE — RC15 item 1 took the launched
//       lines off the sender rows and payload email
//       buttons (chip only), but deliberately scoped
//       out the FTC / Safe Browsing stash-status lines
//       as multi-purpose surfaces. The user extended
//       the ruling to them explicitly: after a launch
//       their lines must not repeat the launch fact or
//       its timestamp (the on-button chip is the
//       record); the lines' other jobs — the
//       storage-failure warnings — stay, and the
//       return-visit line presets for ftc/sb go with
//       the in-session write. Other lanes through the
//       same choke point (the registrar form kits)
//       keep their launched line, untouched.
//   (2) PAYLOAD FORM BUTTONS GAIN THE CHIP — the
//       payload rows' Cloudflare and Netcraft buttons
//       were the only launch buttons with no launched
//       state. They carry the ✓ + time chip now, on
//       the payload email buttons' RC14 pattern:
//       render-scoped in payloadLaunched under
//       "<domain>|cloudflare" / "<domain>|netcraft",
//       the badge appended to the button itself (after
//       the label span, never inside it), and NO
//       launched line (item 1's rule: chip only,
//       everywhere).
// Run: node tests/test-v1110-rc16.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const cssSrc = fs.readFileSync(
  path.join(ROOT, "panel.css"), "utf8");
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else {
    fail++;
    console.log("  FAIL " + name + (extra ? " — " + extra : ""));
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
function helpersBlock() {
  return contentSrc.slice(
    contentSrc.indexOf("// [sa-history-helpers-begin]"),
    contentSrc.indexOf("// [sa-history-helpers-end]"));
}
function findAll(root, pred) {
  const out = [];
  (function walk(n) {
    if (!n || n.nodeType === 3) return;
    if (n.tagName && pred(n)) out.push(n);
    (n.children || []).forEach(walk);
  })(root);
  return out;
}

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC16.88', internal version absent",
  hdrSandbox.saHeaderText("RC16.88", "1.0.110") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC16.88" &&
  hdrSandbox.saHeaderText("RC16.88", "1.0.110")
    .indexOf("1.0.110") === -1);

// ---------- a small fake DOM (the RC13–RC15 pattern) ----------
function FakeEl(tag) {
  this.tagName = String(tag).toUpperCase();
  this.children = [];
  this.className = ""; this.id = ""; this.style = {};
  this.parent = null; this.attrs = {};
  this._listeners = {};
}
Object.defineProperty(FakeEl.prototype, "childNodes", {
  get: function () { return this.children; }
});
Object.defineProperty(FakeEl.prototype, "textContent", {
  get: function () {
    return this.children.map(function (c) {
      return c.nodeType === 3 ? c.text : (c.textContent || "");
    }).join("");
  },
  set: function (v) {
    this.children = v ? [{ nodeType: 3, text: String(v),
      parent: this }] : [];
  }
});
FakeEl.prototype.appendChild = function (c) {
  if (c.parent) {
    const i = c.parent.children.indexOf(c);
    if (i !== -1) c.parent.children.splice(i, 1);
  }
  c.parent = this; this.children.push(c); return c;
};
FakeEl.prototype.setAttribute = function (k, v) {
  this.attrs[k] = String(v);
  if (k === "id") this.id = String(v);
  if (k === "class") this.className = String(v);
};
FakeEl.prototype.getAttribute = function (k) {
  return Object.prototype.hasOwnProperty.call(this.attrs, k)
    ? this.attrs[k] : null;
};
FakeEl.prototype.addEventListener = function (ev, fn) {
  (this._listeners[ev] = this._listeners[ev] || []).push(fn);
};
FakeEl.prototype.click = function () {
  (this._listeners.click || []).forEach(function (fn) {
    fn({});
  });
};
function h(tag, attrs) {
  const e = new FakeEl(tag);
  if (attrs) Object.keys(attrs).forEach(function (k) {
    if (k === "class") e.className = attrs[k];
    else e.setAttribute(k, attrs[k]);
  });
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null) continue;
    if (typeof c === "string") {
      e.appendChild({ nodeType: 3, text: c, parent: e });
    } else e.appendChild(c);
  }
  return e;
}
function badgesOn(btn) {
  return findAll(btn, function (e) {
    return e.className === "sf-done-badge";
  });
}

// ---------- (1) source pins ----------
const stashSeg = (function () {
  const s = contentSrc.indexOf("function stashThenOpen(");
  const e = contentSrc.indexOf('acc.actionRow("sf-sec-ftc"', s);
  return (s === -1 || e === -1) ? "" : contentSrc.slice(s, e);
})();
ok("item 1: open() gates the launched line on the lane " +
  "— ftc/sb clear their line, the write itself survives " +
  "for the other lanes",
  stashSeg.indexOf('if (lane === "ftc" || lane === "sb") {') !== -1 &&
  stashSeg.indexOf('setStashStatus("");') !== -1 &&
  stashSeg.indexOf("setStashStatus(saLaunchedText(now));") !== -1 &&
  stashSeg.indexOf('setStashStatus("");') <
    stashSeg.indexOf("setStashStatus(saLaunchedText(now));"));
ok("item 1: the record and the badge still fire at the " +
  "same choke point, off the one shared `now`",
  stashSeg.indexOf("recordLaunched(lane);") !== -1 &&
  stashSeg.indexOf("applyLaunchedBadge(lane, now);") !== -1 &&
  (stashSeg.match(/var now = Date\.now\(\);/g) || []).length === 1);
ok("item 1: all three storage-failure warnings survive " +
  "verbatim in the stash flow (the lines' other job)",
  (stashSeg.match(/Couldn\u2019t save the report|Couldn't save the report/g) || [])
    .length >= 3 &&
  stashSeg.indexOf("browser \u2014 opening the form blank") !== -1 &&
  stashSeg.indexOf("form will open blank. You can copy the details") !== -1);
ok("item 1: the ftc/sb line presets are gone from the " +
  "history-load callback — and the local preset helper " +
  "with them",
  contentSrc.indexOf('preset(ftcStatus.el, "ftc")') === -1 &&
  contentSrc.indexOf('preset(sbStatus.el, "sb")') === -1 &&
  contentSrc.indexOf("function preset(el, lane)") === -1);
ok("item 1: the call sites still pass their lanes and " +
  "their status setters (the lines keep their element " +
  "and their warning job)",
  contentSrc.indexOf('ftcStatus.set, "ftc"') !== -1 &&
  contentSrc.indexOf('sbStatus.set, "sb"') !== -1 &&
  contentSrc.indexOf('mkStashStatus("sf-ftc-status")') !== -1 &&
  contentSrc.indexOf('mkStashStatus("sf-sb-status")') !== -1);
ok("item 1: saPresetText itself is untouched — the " +
  "helper still computes the line; only its last two " +
  "panel call sites are gone",
  extractFn(contentSrc, "saPresetText")
    .indexOf("saLaunchedText(rec[lane])") !== -1);

// ---------- (1) the stashThenOpen drive ----------
function driveStash(lane, opts) {
  opts = opts || {};
  const writes = [], opened = [], recorded = [], badged = [];
  let setCb = null;
  const sandbox = {
    window: {
      open: function (url) { opened.push(url); },
      SpamAvenger: {
        fromAddressSpoofed: function () { return false; }
      }
    },
    document: {
      createElement: function (tag) { return new FakeEl(tag); }
    },
    a: {
      urls: ["https://phish.example/login"], from: "x@phish.example",
      subject: "Verify", ip: "192.0.2.1", host: "mail.phish.example",
      date: "2026-12-05", sextortion: null
    },
    recordLaunched: function (l) { recorded.push(l); },
    applyLaunchedBadge: function (l, ts) { badged.push([l, ts]); },
    setTimeout: function () { return 0; }
  };
  if (!opts.noChrome) {
    sandbox.chrome = {
      storage: { local: {
        set: function (obj, cb) { setCb = cb; },
        get: function () {}
      } },
      runtime: {}
    };
  }
  const stashThenOpen = vm.runInNewContext(
    helpersBlock() + "\n" +
    extractFn(contentSrc, "stashThenOpen") +
    "\n;stashThenOpen;", sandbox);
  const handler = stashThenOpen("https://example.gov/form",
    function (msg) { writes.push(msg); }, lane, null);
  handler({ preventDefault: function () {} });
  return {
    writes: writes, opened: opened, recorded: recorded,
    badged: badged,
    landStash: function (lastError) {
      if (sandbox.chrome) sandbox.chrome.runtime.lastError =
        lastError || null;
      if (setCb) setCb();
    }
  };
}
(function () {
  const d = driveStash("ftc");
  d.landStash(null);
  ok("item 1 drive (ftc, success): the form opened, the " +
    "lane recorded, the badge applied — and the ONLY " +
    "status write is the clear: no launched stamp, no " +
    "timestamp in the line",
    d.opened.length === 1 &&
    JSON.stringify(d.recorded) === '["ftc"]' &&
    d.badged.length === 1 && d.badged[0][0] === "ftc" &&
    d.writes.length === 1 && d.writes[0] === "",
    JSON.stringify(d.writes));
})();
(function () {
  const d = driveStash("sb");
  d.landStash(null);
  ok("item 1 drive (sb, success): same shape — one " +
    "clearing write, nothing else",
    d.opened.length === 1 &&
    JSON.stringify(d.recorded) === '["sb"]' &&
    d.badged.length === 1 &&
    d.writes.length === 1 && d.writes[0] === "",
    JSON.stringify(d.writes));
})();
(function () {
  const d = driveStash("sb");
  d.landStash({ message: "boom" });
  ok("item 1 drive (sb, storage error): the warning " +
    "still lands AFTER the launch and stays the final " +
    "word in the line",
    d.opened.length === 1 && d.writes.length === 2 &&
    d.writes[0] === "" &&
    d.writes[1].indexOf("\u26A0 Couldn't save the report") === 0 &&
    d.writes[1].indexOf("form will open blank") !== -1 &&
    d.writes.join(" ").indexOf("Launched") === -1,
    JSON.stringify(d.writes));
})();
(function () {
  const d = driveStash("ftc", { noChrome: true });
  ok("item 1 drive (ftc, no storage): the form still " +
    "opens and the no-storage warning is the line's " +
    "final word — no launched stamp before it",
    d.opened.length === 1 && d.writes.length === 2 &&
    d.writes[0] === "" &&
    d.writes[1].indexOf(
      "\u26A0 Couldn't save the report in this") === 0 &&
    d.writes.join(" ").indexOf("Launched") === -1,
    JSON.stringify(d.writes));
})();
(function () {
  const d = driveStash("registrar");
  d.landStash(null);
  ok("item 1 drive (registrar, success): the OTHER lanes " +
    "through the choke point keep the launched line, " +
    "exactly as before — the gate is ftc/sb only",
    d.opened.length === 1 && d.writes.length === 1 &&
    /^\u2713 Launched /.test(d.writes[0]),
    JSON.stringify(d.writes));
})();

// ---------- (2) source pins ----------
ok("item 2: the Cloudflare helper derives the row key " +
  "and stamps at the click, badge on the button",
  contentSrc.indexOf(
    'var cfLaunchKey = (pd.domain || "") + "|cloudflare";') !== -1 &&
  contentSrc.indexOf("payloadLaunched[cfLaunchKey] = cfNow;") !== -1 &&
  contentSrc.indexOf(
    'saBadgeOnElement(btn, "payload", cfNow, false);') !== -1 &&
  contentSrc.indexOf(
    "if (cfPrior) saBadgeOnElement(btn, \"payload\", cfPrior, false);") !== -1);
ok("item 2: the Netcraft leg derives its key and stamps " +
  "at the click, with the re-render prior stamp",
  contentSrc.indexOf(
    'var ncLaunchKey = (pd.domain || "") + "|netcraft";') !== -1 &&
  contentSrc.indexOf("payloadLaunched[ncLaunchKey] = ncNow;") !== -1 &&
  contentSrc.indexOf(
    'saBadgeOnElement(nBtn, "payload", ncNow, false);') !== -1 &&
  contentSrc.indexOf("var ncPrior = payloadLaunched[ncLaunchKey];") !== -1);
ok("item 2: NO launched line joins either form button — " +
  "neither segment names a status element or the " +
  "launched text",
  (function () {
    const cfSeg = contentSrc.slice(
      contentSrc.indexOf("function payloadCfCopyOpen("),
      contentSrc.indexOf("function payloadEmailBlock("));
    const ncSeg = contentSrc.slice(
      contentSrc.indexOf("the Netcraft leg (v1.0.106"),
      contentSrc.indexOf("function renderPayloadSection()"));
    return cfSeg.indexOf("saLaunchedText") === -1 &&
      cfSeg.indexOf("sf-status") === -1 &&
      ncSeg.indexOf("saLaunchedText") === -1 &&
      ncSeg.indexOf("sf-status") === -1;
  })());
ok("item 2: the chip is the shared .sf-done-badge pill — " +
  "nowrap, so the chip itself never breaks; it rides " +
  "after the label inside the button",
  cssSrc.indexOf("#spam-avenger-panel .sf-done-badge {") !== -1 &&
  cssSrc.indexOf("white-space: nowrap") !== -1);

// ---------- (2) the Cloudflare drive ----------
function driveCf(launched) {
  const stashCalls = [];
  const sandbox = {
    window: { open: function () {} },
    document: {
      createElement: function (tag) { return new FakeEl(tag); }
    },
    h: h,
    navigator: {
      clipboard: {
        writeText: function () { return { catch: function () {} }; }
      }
    },
    a: { bucket: "fraud" },
    payloadLaunched: launched,
    stashThenOpen: function (url, set, lane, extra) {
      return function () {
        stashCalls.push({ url: url, extra: extra });
      };
    },
    setTimeout: function () { return 0; }
  };
  const api = vm.runInNewContext(helpersBlock() + "\n" +
    extractFn(contentSrc, "payloadCfCopyOpen") +
    "\n;({ wire: payloadCfCopyOpen });", sandbox);
  return { api: api, stashCalls: stashCalls };
}
(function () {
  const launched = {};
  const d = driveCf(launched);
  const label = h("span", { "class": "sf-btn-label" },
    "Copy evidence & open the Cloudflare abuse form");
  const btn = h("button", { "class": "sf-btn-blue",
    "type": "button" }, label);
  const pd = { domain: "x.example", url: "https://x.example/p" };
  d.api.wire(btn, label, "EVIDENCE TEXT", pd);
  ok("item 2 drive (cf): no chip before the click",
    badgesOn(btn).length === 0);
  btn.click();
  const badges = badgesOn(btn);
  ok("item 2 drive (cf): the click stamps the render map " +
    "and the chip lands ON the button — after the label " +
    "span, never inside it — and the form still opens " +
    "through the stash",
    typeof launched["x.example|cloudflare"] === "number" &&
    badges.length === 1 && badges[0].parent === btn &&
    /^\u2713 \d{1,2}:\d{2}/.test(badges[0].textContent || "") &&
    d.stashCalls.length === 1 &&
    d.stashCalls[0].extra.cloudflare.evidence === "EVIDENCE TEXT",
    JSON.stringify({
      launched: launched, badges: badges.length,
      stash: d.stashCalls.length }));
  const label2 = h("span", { "class": "sf-btn-label" },
    "Copy evidence & open the Cloudflare abuse form");
  const btn2 = h("button", { "class": "sf-btn-blue",
    "type": "button" }, label2);
  d.api.wire(btn2, label2, "EVIDENCE TEXT", pd);
  ok("item 2 drive (cf): a re-rendered row re-stamps the " +
    "chip from the render's map, before any click",
    badgesOn(btn2).length === 1 &&
    badgesOn(btn2)[0].textContent === badges[0].textContent);
})();

// ---------- (2) the Netcraft drive (the whole row) ----------
function driveRow(launched) {
  const stashCalls = [];
  const SA = {
    primaryLink: function () { return "https://x.example/p"; },
    buildPayloadNetcraftEvidence: function () {
      return "NC EVIDENCE";
    },
    buildPayloadCloudflareEvidence: function () { return ""; },
    defangUrl: function (u) { return u; }
  };
  const sandbox = {
    window: { SpamAvenger: SA, open: function () {} },
    document: {
      createElement: function (tag) { return new FakeEl(tag); }
    },
    h: h,
    mkRow: function () { return h("div", null); },
    pasteWarnEl: function () { return null; },
    accountIndex: function () { return "0"; },
    navigator: {
      clipboard: {
        writeText: function () { return { catch: function () {} }; }
      }
    },
    a: { bucket: "other" },
    payloadLaunched: launched,
    HYPER_FORM_HINTS: {},
    OVH_FORM_HINT: null,
    stashThenOpen: function (url, set, lane, extra) {
      return function () {
        stashCalls.push({ url: url, extra: extra });
      };
    },
    setTimeout: function () { return 0; }
  };
  const api = vm.runInNewContext(helpersBlock() + "\n" +
    extractFn(contentSrc, "payloadCompose") + "\n" +
    extractFn(contentSrc, "payloadCopyOpen") + "\n" +
    extractFn(contentSrc, "payloadCfCopyOpen") + "\n" +
    extractFn(contentSrc, "payloadEmailBlock") + "\n" +
    // 1.0.89-RC10: the Netcraft leg now calls the
    // accordion helper (its explainer rides in the
    // collapsed disclosure), so the driven sandbox
    // supplies it like the other row helpers.
    extractFn(contentSrc, "payloadKitAccordion") + "\n" +
    extractFn(contentSrc, "payloadRowEl") +
    "\n;({ row: payloadRowEl });", sandbox);
  return { api: api, stashCalls: stashCalls };
}
const NC_PD = {
  domain: "x.example", url: "https://x.example/p",
  urls: ["https://x.example/p"],
  registrarInfo: null, hostInfo: null
};
function ncButton(wrap) {
  return findAll(wrap, function (e) {
    return e.tagName === "BUTTON" &&
      (e.textContent || "").indexOf("Netcraft report form") !== -1;
  })[0];
}
(function () {
  const launched = {};
  const d = driveRow(launched);
  const wrap = d.api.row(NC_PD);
  const btn = ncButton(wrap);
  ok("item 2 drive (netcraft): the leg renders its button " +
    "with no chip before the click",
    !!btn && badgesOn(btn).length === 0);
  btn.click();
  const badges = badgesOn(btn);
  ok("item 2 drive (netcraft): the click stamps the " +
    "render map and the chip lands on the button — and " +
    "the stash still carries the evidence to the guide",
    typeof launched["x.example|netcraft"] === "number" &&
    badges.length === 1 && badges[0].parent === btn &&
    /^\u2713 \d{1,2}:\d{2}/.test(badges[0].textContent || "") &&
    d.stashCalls.length === 1 &&
    d.stashCalls[0].extra.netcraft.evidence === "NC EVIDENCE",
    JSON.stringify({
      launched: launched, badges: badges.length,
      stash: d.stashCalls.length }));
  const wrap2 = d.api.row(NC_PD);
  const btn2 = ncButton(wrap2);
  ok("item 2 drive (netcraft): a re-rendered row " +
    "re-stamps the chip from the render's map",
    !!btn2 && badgesOn(btn2).length === 1 &&
    badgesOn(btn2)[0].textContent === badges[0].textContent);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
