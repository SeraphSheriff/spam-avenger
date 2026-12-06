// Spam Avenger for Gmail — v1.0.111 (RC17) pins.
// Born with v1.0.111. The RC16 live test (Dec 5, 2026)
// passed "with flying colors" and left ONE thing: the
// website check leaves no trace when it finds nothing.
// Grant the permission from the check's ask, come back
// to Gmail, the check runs — and if it finds nothing the
// whole ask box is simply gone, "so you kind of forget
// what it did." The walk, by contrast, keeps its section
// and displays "done" with an outcome line. RC17 gives
// the website check the same kind of receipt:
//   - When the sender-site probe RAN for the open
//     message (permission already granted, or granted
//     and run through RC14's unified refresh) and found
//     nothing, a "Website check — done." note with ONE
//     outcome sentence takes the probe's slot in Blocked
//     lanes, and persists for the life of the render.
//   - A FINDING (forgery warning, spoof suppression,
//     no-website suppression, hidden host) is the
//     statement — no done line beside it.
//   - Done means it RAN: ungranted is NOT CHECKED and
//     earns no receipt (the ask renders instead, exactly
//     as before).
// Run: node tests/test-v1111-rc17.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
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
ok("manifest version is 1.0.88",
  manifest.version === "1.0.88", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC17.88 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC17.88', internal version absent",
  hdrSandbox.saHeaderText("RC17.88", "1.0.111") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC17.88" &&
  hdrSandbox.saHeaderText("RC17.88", "1.0.111")
    .indexOf("1.0.111") === -1);

// ---------- the lib decision: SA.websiteCheckReceipt ----------
ok("lib: websiteCheckReceipt is exported",
  typeof SA.websiteCheckReceipt === "function");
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
(function () {
  const live = SA.websiteCheckReceipt(analysis());
  ok("lib: granted + live + clean earns the receipt — " +
    "the real-website outcome sentence",
    typeof live === "string" &&
    live.indexOf("real website") !== -1 &&
    live.indexOf("no forgery tell") !== -1,
    JSON.stringify(live));
  const unk = SA.websiteCheckReceipt(analysis({
    laneGate: { senderSite: "unknown" } }));
  ok("lib: granted + unknown earns the receipt — the " +
    "ran-but-concluded-nothing sentence",
    typeof unk === "string" &&
    unk.indexOf("concluded nothing") !== -1,
    JSON.stringify(unk));
  ok("lib: a forgery warning is a FINDING — no receipt",
    SA.websiteCheckReceipt(analysis({
      forgeryWarning: true,
      laneGate: { senderSite: "nosite" } })) === null);
  ok("lib: spoof suppression is a FINDING — no receipt",
    SA.websiteCheckReceipt(analysis({
      spoofDomainSuppressed: true })) === null);
  ok("lib: no-website suppression is a FINDING — " +
    "no receipt",
    SA.websiteCheckReceipt(analysis({
      websiteSuppressed: "nosite",
      laneGate: { senderSite: "nosite" } })) === null);
  ok("lib: a parked verdict rides its suppression " +
    "flag — no receipt",
    SA.websiteCheckReceipt(analysis({
      websiteSuppressed: "parked",
      laneGate: { senderSite: "parked" } })) === null);
  ok("lib: a hidden host is a FINDING — no receipt",
    SA.websiteCheckReceipt(analysis({
      websiteHostHidden: true })) === null);
  ok("lib: a bare nosite verdict earns no receipt " +
    "even without its flag (defensive)",
    SA.websiteCheckReceipt(analysis({
      laneGate: { senderSite: "nosite" } })) === null);
  ok("lib: UNGRANTED earns no receipt — not checked " +
    "is not done",
    SA.websiteCheckReceipt(analysis({
      hostAccess: false })) === null);
  ok("lib: an unanswerable grant state earns no " +
    "receipt (the probe slot stays silent, as before)",
    SA.websiteCheckReceipt(analysis({
      hostAccess: null })) === null);
  ok("lib: no lane gating yet — no receipt",
    SA.websiteCheckReceipt(analysis({
      laneGate: null })) === null);
  ok("lib: gating without a sender verdict — no receipt",
    SA.websiteCheckReceipt(analysis({
      laneGate: {} })) === null);
  ok("lib: no sender domain — no receipt",
    SA.websiteCheckReceipt(analysis({
      senderDomain: "" })) === null);
  ok("lib: skip-complaint mail never probes — no receipt",
    SA.websiteCheckReceipt(analysis({
      skipComplaint: true })) === null);
})();

// ---------- a small fake DOM (the RC13/RC14 pattern) ----------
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
FakeEl.prototype.insertBefore = function (c, ref) {
  if (c.parent) {
    const i = c.parent.children.indexOf(c);
    if (i !== -1) c.parent.children.splice(i, 1);
  }
  c.parent = this;
  const at = ref ? this.children.indexOf(ref) : -1;
  if (at === -1) this.children.push(c);
  else this.children.splice(at, 0, c);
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

// Drive one render's probe corner: the real blocked-note
// machinery (collector + group render) and the real
// addWebsiteCheckDone, over the fake DOM. Each call is a
// FRESH render — its own blockedNotes, its own shown
// flag — exactly as renderResult re-creates them.
function driveProbeCorner(a) {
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
    clearEl: function (el) {
      while (el.firstChild) el.removeChild(el.firstChild);
    }
  };
  vm.runInNewContext(seg +
    "\nvar websiteCheckDoneShown = false;\n" +
    extractFn(contentSrc, "addWebsiteCheckDone"),
    sandbox);
  return { sandbox: sandbox, stack: stack };
}
function doneNotes(sb) {
  return sb.blockedNotes.filter(function (n) {
    return hasClass(n, "sf-probe-done");
  });
}

(function () {
  // Granted already, clean live result: the receipt
  // renders with its outcome line.
  const d = driveProbeCorner(analysis());
  d.sandbox.addWebsiteCheckDone();
  const notes = doneNotes(d.sandbox);
  ok("drive: granted + clean — the done display " +
    "renders, bold lead + the outcome sentence",
    notes.length === 1 &&
    notes[0].textContent.indexOf(
      "Website check \u2014 done.") !== -1 &&
    notes[0].textContent.indexOf("real website") !== -1,
    "notes=" + d.sandbox.blockedNotes.length);
  // It materializes with the group and survives the
  // group's own re-renders (the settle sequence).
  d.sandbox.blockedGroupLive = true;
  d.sandbox.renderBlockedGroup();
  d.sandbox.renderBlockedGroup();
  const inGroup = d.stack.querySelectorAll(".sf-probe-done");
  ok("drive: the receipt persists across the blocked " +
    "group's re-renders, exactly once",
    inGroup.length === 1 &&
    d.stack.querySelector("#sf-blocked-group") !== null);
  // A lane regroup does not touch the collector: the
  // receipt is still the same single note afterwards.
  const regroup = vm.runInNewContext(
    extractFn(contentSrc, "saLaneGroupOf") + "\n" +
    extractFn(contentSrc, "saRegroupStack") +
    "\n;saRegroupStack;", {});
  const t = h("button", { "class": "sf-acc-toggle " +
    "sf-btn-blue", "id": "sf-sec-ftc-toggle" });
  const p = h("div", { "class": "sf-acc-panel",
    "id": "sf-sec-ftc-panel" });
  d.stack.appendChild(t); d.stack.appendChild(p);
  regroup(d.stack);
  d.sandbox.renderBlockedGroup();
  ok("drive: the receipt persists across a lane regroup",
    d.stack.querySelectorAll(".sf-probe-done").length === 1 &&
    doneNotes(d.sandbox).length === 1);
  // Both settle paths firing in one render print it once.
  d.sandbox.addWebsiteCheckDone();
  ok("drive: a second settle path in the same render " +
    "never duplicates the receipt",
    doneNotes(d.sandbox).length === 1);
})();

(function () {
  // The RC14 grant path: the ask stood in the group; the
  // grant's hook lifts it out; the refresh's receipt
  // takes its place.
  const d = driveProbeCorner(analysis({ hostAccess: false }));
  const ask = h("div", { "class": "sf-perm-box" },
    h("p", { "class": "sf-perm-note" },
      "Website check not run."));
  d.sandbox.addBlockedNote(ask);
  d.sandbox.blockedGroupLive = true;
  d.sandbox.renderBlockedGroup();
  const headingBefore = d.stack.querySelector(
    ".sf-blocked-heading");
  ok("drive (grant path): before the grant, the ask " +
    "stands in the group and the header names it",
    d.stack.querySelectorAll(".sf-perm-box").length === 1 &&
    headingBefore !== null &&
    headingBefore.textContent.indexOf(
      "needs your permission") !== -1);
  // The grant lands: the registered hook splices the ask
  // out of the collector (the real hook's own move), and
  // the analysis now records the grant.
  const ix = d.sandbox.blockedNotes.indexOf(ask);
  d.sandbox.blockedNotes.splice(ix, 1);
  d.sandbox.renderBlockedGroup();
  d.sandbox.a.hostAccess = true;
  d.sandbox.addWebsiteCheckDone();
  const headingAfter = d.stack.querySelector(
    ".sf-blocked-heading");
  ok("drive (grant path): after the grant, the receipt " +
    "REPLACES the ask — ask gone, done display in its " +
    "slot, header back to the plain line",
    d.stack.querySelectorAll(".sf-perm-box").length === 0 &&
    d.stack.querySelectorAll(".sf-probe-done").length === 1 &&
    headingAfter !== null &&
    headingAfter.textContent.indexOf(
      "needs your permission") === -1,
    d.stack.textContent);
})();

(function () {
  // A finding renders; the receipt stays out of its way.
  const d = driveProbeCorner(analysis({
    forgeryWarning: true,
    laneGate: { senderSite: "nosite" } }));
  const finding = h("p", { "class": "sf-note" },
    h("b", null, "Website host complaint:"), " finding");
  d.sandbox.addBlockedNote(finding);
  d.sandbox.addWebsiteCheckDone();
  ok("drive: with a finding on the panel, the finding " +
    "is the only statement — no done line beside it",
    doneNotes(d.sandbox).length === 0 &&
    d.sandbox.blockedNotes.length === 1 &&
    d.sandbox.blockedNotes[0] === finding);
})();

(function () {
  // Ungranted: the helper adds nothing (the ask's own
  // render is pinned at source level below).
  const d = driveProbeCorner(analysis({ hostAccess: false }));
  d.sandbox.addWebsiteCheckDone();
  ok("drive: ungranted — no done display (not checked " +
    "is not done)",
    doneNotes(d.sandbox).length === 0 &&
    d.sandbox.blockedNotes.length === 0);
  // Ran but inconclusive: the receipt carries the
  // honest outcome.
  const d2 = driveProbeCorner(analysis({
    laneGate: { senderSite: "unknown" } }));
  d2.sandbox.addWebsiteCheckDone();
  const n2 = doneNotes(d2.sandbox);
  ok("drive: granted + unknown — the receipt renders " +
    "with the concluded-nothing outcome",
    n2.length === 1 &&
    n2[0].textContent.indexOf("concluded nothing") !== -1);
  // A fresh message render starts without the receipt:
  // a new corner (new collector, new flag) holds nothing.
  const d3 = driveProbeCorner(analysis());
  ok("drive: a fresh render starts with no done " +
    "display in its collector",
    d3.sandbox.blockedNotes.length === 0 &&
    doneNotes(d3.sandbox).length === 0);
})();

// ---------- source pins: the two call sites + the ask ----------
(function () {
  const refreshAt = contentSrc.indexOf(
    "function refreshAfterHostGrant()");
  const refreshSeg = refreshAt === -1 ? ""
    : contentSrc.slice(refreshAt, refreshAt + 1400);
  ok("source: the grant refresh settles the receipt " +
    "after the gating delta",
    refreshSeg.indexOf("applyGrantGatingDelta();") !== -1 &&
    refreshSeg.indexOf("addWebsiteCheckDone();") >
      refreshSeg.indexOf("applyGrantGatingDelta();"));
  const askAt = contentSrc.indexOf(
    "probeGrantBtn.addEventListener");
  const callAt = contentSrc.indexOf(
    "addWebsiteCheckDone();", askAt);
  ok("source: the section render settles the receipt " +
    "after the probe ask block",
    askAt !== -1 && callAt > askAt);
  ok("source: exactly one receipt construction site " +
    "(the sf-probe-done note is built in one place)",
    count(contentSrc, "sf-probe-done") === 2 &&
    count(contentSrc, "Website check \\u2014 done.") === 1);
  ok("source: the ungranted ask is unchanged — same " +
    "condition, same bold lead",
    contentSrc.indexOf("if (a.hostAccess === false && " +
      "a.senderDomain &&") !== -1 &&
    contentSrc.indexOf("Website check not run.") !== -1);
  ok("source: the walk's done display is untouched",
    count(contentSrc,
      "Walk the redirects \\u2014 done") === 2);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
