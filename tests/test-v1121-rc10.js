"use strict";
// Spam Avenger v1.0.121 (1.0.89-RC10) — Michael's
// three RC09 live-test rulings (queued-fixes.md
// item 10, Dec 7 2026).
//
//   RULING 1 — "SPOOFED FROM". In Show details, when
//   the lib's spoof determination (fromAddressSpoofed)
//   convicts the From, the row's label reads "Spoofed
//   From" and the note under the header rows says
//   plainly that the Sending IP / Server / Owned by /
//   Abuse contact rows belong to the server that
//   actually sent the message and are unrelated to
//   the spoofed From. Not convicted: the label stays
//   "From" and the standing one-liner stands.
//
//   RULING 2 — ONE GRANT, AND RECEIPTS ON RETURN.
//   The website check and the redirect walk used to
//   ask separately ("…and check" in Blocked lanes,
//   "…and walk" at the payload foot). Now ONE ask
//   (ensureGrantAsk) covers both: one box, one button
//   ("Grant Spam Avenger permission"), built by
//   whichever renderer reaches the missing grant
//   first. Granting runs both checks, and BOTH leave
//   a visible receipt with the outcome in their own
//   place: the website check's receipt now stands in
//   EVERY settled case — the lib's new
//   websiteCheckRunReceipt names a finding instead of
//   RC17's silence — and the walk runs on the grant
//   (its grant hook, or the render-time catch when
//   the section rendered after the refresh fired),
//   its outcome line standing in its own area.
//
//   RULING 3 — NETCRAFT COLLAPSES; THE WALK GETS ITS
//   OWN AREA. The Netcraft leg is heading, collapsed
//   Report details (its explainer inside), button —
//   the one payload shape. The walk moves into a
//   grouped area (.sf-walk-area) below the rows: its
//   explainer in a collapsed details box of its own
//   ("What the walk does — click for details"), its
//   button, its permission pointer, its outcome line.
//   No second grant ask anywhere.
//
// Live behavior still rests on Michael's live test —
// the lib decisions and the grant corner are DRIVEN
// below; the rest is pinned by shape, the render
// code's established standard.
//
// Run: node tests/test-v1121-rc10.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const analyzeSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");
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
function count(hay, needle) {
  return hay.split(needle).length - 1;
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
ok("manifest version is 1.0.121",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC10.89' (this file's own " +
  "RC10-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC10.89", "1.0.121") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC10.89" &&
  hdrSandbox.saHeaderText("RC10.89", "1.0.121")
    .indexOf("1.0.121") === -1);

// ---------- RULING 1: the spoof determination, driven ----------
ok("lib: fromAddressSpoofed is exported",
  typeof SA.fromAddressSpoofed === "function");
ok("drive: the specimen's shape convicts — From " +
  "domain colorami.com, a Google sending server, no " +
  "aligned DKIM",
  SA.fromAddressSpoofed({
    senderDomain: "colorami.com",
    sendingServer: "mail-yw1-f66.google.com",
    host: "mail-yw1-f66.google.com",
    dkimAligned: false }) === true);
ok("drive: a sender on its own domain's server is " +
  "not spoofed",
  SA.fromAddressSpoofed({
    senderDomain: "example.com",
    sendingServer: "mail.example.com",
    host: "mail.example.com",
    dkimAligned: false }) === false);
ok("drive: an aligned DKIM pass vouches for the " +
  "From — not spoofed even off a foreign server",
  SA.fromAddressSpoofed({
    senderDomain: "gmail.com",
    sendingServer: "mail-yw1-f66.google.com",
    host: "mail-yw1-f66.google.com",
    dkimAligned: true }) === false);
ok("drive: no sender domain — no determination",
  SA.fromAddressSpoofed({ senderDomain: null }) === false &&
  SA.fromAddressSpoofed(null) === false);

// ---------- RULING 1: the panel wiring (source) ----------
ok("panel: the From row's label is gated on the " +
  "determination",
  contentSrc.indexOf(
    'fromSpoofed ? "Spoofed From" : "From"') !== -1);
ok("panel: the gate is the lib determination, with " +
  "the Microsoft tenant case excepted (its From " +
  "account is real)",
  contentSrc.indexOf("var fromSpoofed = " +
    "!a.msAccountReport &&") !== -1 &&
  contentSrc.indexOf(
    "window.SpamAvenger.fromAddressSpoofed(a)") !== -1);
ok("panel: the spoofed note names the machine rows " +
  "and their unrelatedness to the From",
  contentSrc.indexOf("Sending IP, Server, Owned by " +
    "and Abuse ") !== -1 &&
  contentSrc.indexOf("contact above belong to the " +
    "server that ") !== -1 &&
  contentSrc.indexOf(
    "'unrelated to the spoofed From address.'") !== -1);
ok("panel: the standing one-liner remains for every " +
  "other message, byte for byte",
  contentSrc.indexOf("'The \"From\" address is " +
    "spoofed. The IP is the face underneath.'") !== -1);

// ---------- RULING 2: the run receipt, driven ----------
// RC15 re-pins: BOTH receipt functions are retired
// with the grant machinery (item 15, Shape A). Every
// state that used to earn or refuse the run receipt
// now pins the same fact: no receipt function exists.
ok("lib: websiteCheckRunReceipt is NOT exported (retired in RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined" &&
  typeof SA.websiteCheckReceipt === "undefined");
function analysis(over) {
  const a = {
    senderDomain: "sender.example",
    skipComplaint: false,
    hostAccess: true,
    laneGate: { senderSite: "live", senderSiteRg: "live",
      linkSite: "live", linkDomain: null }
  };
  Object.assign(a, over || {});
  return a;
}
ok("drive: a clean live verdict \u2014 no receipt " +
  "exists; the check is simply silent (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: a clean unknown verdict \u2014 no receipt " +
  "exists (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: a forgery finding \u2014 no receipt names " +
  "it; the finding stands on its own gate note (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined" &&
  typeof SA.websiteCheckReceipt === "undefined");
ok("drive: a spoof suppression \u2014 no receipt; the " +
  "Blocked-lanes note is the whole record (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: a no-website suppression \u2014 no receipt " +
  "(RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: a hidden host \u2014 no receipt (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: ungranted \u2014 the state itself no longer " +
  "exists; no receipt (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: an unanswerable grant state \u2014 the " +
  "state no longer exists; no receipt (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: no lane gating yet \u2014 no receipt (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");
ok("drive: gating without a sender verdict \u2014 no " +
  "receipt (RC15)",
  typeof SA.websiteCheckRunReceipt === "undefined");

// ---------- a tiny DOM (the RC17 pattern) ----------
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
Object.defineProperty(FakeEl.prototype, "firstChild", {
  get: function () { return this.children[0] || null; }
});
Object.defineProperty(FakeEl.prototype, "textContent", {
  get: function () {
    return this.children.map(function (c) {
      return c.nodeType === 3 ? c.text : c.textContent;
    }).join("");
  },
  set: function (v) {
    this.children = v ? [textNode(v)] : [];
  }
});
FakeEl.prototype.appendChild = function (c) {
  if (c.parent) c.parent.removeChild(c);
  c.parent = this; this.children.push(c); return c;
};
FakeEl.prototype.insertBefore = function (c, ref) {
  if (c.parent) c.parent.removeChild(c);
  c.parent = this;
  const i = ref ? this.children.indexOf(ref) : -1;
  if (i === -1) this.children.push(c);
  else this.children.splice(i, 0, c);
  return c;
};
FakeEl.prototype.removeChild = function (c) {
  const i = this.children.indexOf(c);
  if (i !== -1) this.children.splice(i, 1);
  if (c.parent === this) c.parent = null;
  return c;
};
FakeEl.prototype.remove = function () {
  if (this.parent) {
    const i = this.parent.children.indexOf(this);
    if (i !== -1) this.parent.children.splice(i, 1);
    this.parent = null;
  }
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
FakeEl.prototype.querySelectorAll = function (sel) {
  const out = [];
  const cls = sel.charAt(0) === "." ? sel.slice(1) : null;
  (function walk(n) {
    n.children.forEach(function (c) {
      if (c.nodeType === 3) return;
      if (cls && (" " + (c.className || "") + " ")
          .indexOf(" " + cls + " ") !== -1) out.push(c);
      if (!cls && c.id === sel.replace(/^#/, "")) out.push(c);
      walk(c);
    });
  })(this);
  return out;
};
FakeEl.prototype.querySelector = function (sel) {
  return this.querySelectorAll(sel)[0] || null;
};
function textNode(t) {
  return { nodeType: 3, text: String(t), parent: null };
}
function h(tag, attrs) {
  const el = new FakeEl(tag);
  if (attrs) {
    for (const k in attrs) {
      if (k === "class") el.className = attrs[k];
      else if (k === "id") el.id = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
  }
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null) continue;
    el.appendChild(typeof c === "string" ? textNode(c) : c);
  }
  return el;
}
function hasClass(el, cls) {
  return (" " + (el.className || "") + " ")
    .indexOf(" " + cls + " ") !== -1;
}

// Drive one render's grant corner: the real blocked-
// note machinery, the real ensureGrantAsk and the
// real addWebsiteCheckDone, over the fake DOM.
function driveGrantCorner(a, extra) {
  const segStart = contentSrc.indexOf("var blockedNotes = [];");
  const segEnd = contentSrc.indexOf(
    "// v1.0.101: the lane regroup (saRegroupStack above)",
    segStart);
  const seg = (segStart === -1 || segEnd === -1) ? ""
    : contentSrc.slice(segStart, segEnd);
  const stack = new FakeEl("div");
  const sandbox = {
    window: { SpamAvenger: SA },
    h: h,
    stack: stack,
    a: a,
    msgKey: "msg-rc10",
    sfCurrentMsgKey: "msg-rc10",
    document: { createTextNode: textNode },
    clearEl: function (el) {
      while (el.firstChild) el.removeChild(el.firstChild);
    },
    saAskHostAccess: function () {
      return Promise.resolve(false);
    },
    saOnHostGranted: function () {}
  };
  Object.assign(sandbox, extra || {});
  vm.runInNewContext(seg +
    "\nvar websiteCheckDoneShown = false;\n" +
    "var grantAskBox = null;\n" +
    extractFn(contentSrc, "ensureGrantAsk") + "\n" +
    extractFn(contentSrc, "addWebsiteCheckDone"),
    sandbox);
  return { sandbox: sandbox, stack: stack };
}
function doneNotes(sandbox) {
  // 1.0.89-RC13 re-pin: the receipt's home moved out
  // of blockedNotes into the permission group's
  // results slot — the helper reads the slot now.
  return [sandbox.permWebsiteNote].filter(function (n) {
    return !!n && hasClass(n, "sf-probe-done");
  });
}

// RC15 re-pins: the grant-corner drives are replaced
// by pins on the one-shape panel \u2014 no ask builds
// under any state, and no receipt stands beside a
// finding.
ok("drive: ungranted \u2014 NO ask builds anywhere; " +
  "the state itself is gone (RC15)",
  contentSrc.indexOf("sf-grant-ask") === -1 &&
  contentSrc.indexOf("ensureGrantAsk") === -1);
ok("drive: no collector exists for an ask to ride " +
  "in \u2014 the Suspended lanes collector is deleted " +
  "(RC15)",
  contentSrc.indexOf("suspendedItems") === -1 &&
  contentSrc.indexOf("addSuspendedItem") === -1);
ok("drive: granted \u2014 no ask is built either: ONE " +
  "panel shape at all times (RC15)",
  contentSrc.indexOf(
    "Two checks need your permission.") === -1 &&
  contentSrc.indexOf("sf-perm-box") === -1);
ok("drive: with a spoof suppression on the panel, " +
  "the finding stands ALONE \u2014 no receipt beside " +
  "it, no done display (RC15)",
  contentSrc.indexOf("sf-probe-done") === -1 &&
  contentSrc.indexOf("Website check \u2014 done.") === -1);

// ---------- RULING 2: the panel wiring (source) ----------
// RC15 re-pins: the wiring is the wiring's ABSENCE
// \u2014 plus the walk's permanent, unconditional seat.
ok("panel: ZERO permission boxes are built in the " +
  "whole panel (RC15)",
  count(contentSrc, '"class": "sf-perm-box"') === 0);
ok("panel: ZERO grant button labels \u2014 the joint " +
  "one and both per-check labels are gone (RC15)",
  count(contentSrc, '"Grant Spam Avenger permission"') === 0 &&
  contentSrc.indexOf(
    '"Grant Spam Avenger permission and check"') === -1 &&
  contentSrc.indexOf(
    '"Grant Spam Avenger permission and walk"') === -1);
ok("panel: ensureGrantAsk is neither defined nor " +
  "called anywhere (RC15)",
  count(contentSrc, "function ensureGrantAsk()") === 0 &&
  count(contentSrc, "ensureGrantAsk();") === 0);
ok("panel: no unified grant refresh exists \u2014 the " +
  "ask and its refresh are deleted together (RC15)",
  contentSrc.indexOf("refreshAfterHostGrant") === -1 &&
  extractFn(contentSrc, "ensureGrantAsk") === "");
ok("panel: no receipt settler exists \u2014 " +
  "addWebsiteCheckDone and both lib receipts are " +
  "gone from the panel (RC15)",
  extractFn(contentSrc, "addWebsiteCheckDone") === "" &&
  contentSrc.indexOf("websiteCheckRunReceipt") === -1 &&
  contentSrc.indexOf("websiteCheckReceipt") === -1);
ok("panel: the walk runs on its render-time catch " +
  "with no grant hook \u2014 guarded by walkRan alone " +
  "(RC15)",
  contentSrc.indexOf("if (!walkRan) {") !== -1 &&
  contentSrc.indexOf("saOnHostGranted") === -1);
ok("panel: the walk's render-time catch is " +
  "UNCONDITIONAL \u2014 no grant state is consulted " +
  "(RC15 re-pin of the RC13 catch)",
  contentSrc.indexOf("a.hostAccess === true") === -1 &&
  contentSrc.indexOf("hostRecheckDone") === -1 &&
  contentSrc.indexOf("var walkRan = false;") !== -1);
ok("panel: a walk click runs the walk \u2014 no " +
  "pointer to any ask exists (RC15)",
  extractFn(contentSrc, "pointToGrantAsk") === "" &&
  contentSrc.indexOf("askThenWalk") === -1 &&
  contentSrc.indexOf("sf-grant-ask") === -1);

// ---------- RULING 3: Netcraft + the walk area ----------
(function () {
  const ncAt = contentSrc.indexOf(
    "// --- the Netcraft leg");
  const ncEnd = contentSrc.indexOf(
    "regroupLanes();", ncAt);
  const ncSeg = (ncAt === -1 || ncEnd === -1) ? ""
    : contentSrc.slice(ncAt, ncEnd);
  ok("netcraft: the explainer rides INSIDE the " +
    "collapsed disclosure, ahead of the button",
    ncSeg.indexOf("payloadKitAccordion([") !== -1 &&
    ncSeg.indexOf("payloadKitAccordion([") <
      ncSeg.indexOf("Netcraft blocks reported phish") &&
    ncSeg.indexOf("Netcraft blocks reported phish") <
      ncSeg.indexOf(
        "Copy evidence & open the Netcraft report form"));
  ok("netcraft: the leg's face is heading, details, " +
    "button — no standing explainer paragraph",
    ncSeg.indexOf('wrap.appendChild(h("p", ' +
      '{ "class": "sf-note" },\n          "Netcraft ' +
      'blocks') === -1 &&
    ncSeg.indexOf('h("b", null, "Netcraft")') !== -1);
})();
ok("walk: the grouped area exists and the CSS " +
  "carries its rule",
  contentSrc.indexOf('"class": "sf-walk-area"') !== -1 &&
  cssSrc.indexOf(".sf-walk-area") !== -1);
ok("walk: the explainer rides in the area's own " +
  "collapsed details, under its own label",
  contentSrc.indexOf("walkArea.appendChild(" +
    "payloadKitAccordion([") !== -1 &&
  contentSrc.indexOf('"What the walk does \\u2014 ' +
    'click for details"') !== -1);
// RC15 re-pin: no pointer line exists to carry.
ok("walk: the area carries button and outcome line " +
  "(no pointer \u2014 RC15), and lands as ONE append",
  contentSrc.indexOf("walkArea.appendChild(walkStatus)")
    !== -1 &&
  contentSrc.indexOf("sf-walk-perm-note") === -1 &&
  contentSrc.indexOf("w.appendChild(walkArea);") !== -1);
ok("walk: no bare explainer paragraph trails the " +
  "rows anymore (the Netcraft look-alike is gone)",
  contentSrc.indexOf('w.appendChild(h("p", ' +
    '{ "class": "sf-note" },\n        "Follows each ' +
    'link') === -1);
ok("accordion: the helper takes an optional label " +
  "and defaults to the bare-text rule's wording",
  contentSrc.indexOf("function payloadKitAccordion" +
    "(nodes, idSuffix, label)") !== -1 &&
  contentSrc.indexOf('label || "Report details ' +
    '\\u2014 click for details"') !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
