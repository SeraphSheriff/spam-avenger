"use strict";
// Spam Avenger v1.0.118 (1.0.89-RC07) — Michael's
// three RC06 live-test rulings (queued-fixes.md
// item 7, Dec 7 2026):
//
//   1. THE EVIDENCE ATTACH. RC06's guide filled
//      every CleanDNS box and then coached the
//      evidence attach — Gmail's three-dot menu,
//      Download message, rename .eml to .txt —
//      because "a script cannot attach a file."
//      Michael called that a deflection moat, and
//      he was right: the add-on already holds the
//      full original message (it fetched the
//      show-original to analyze it). RC07 stashes
//      the original with the cleandns payload
//      (capped — cdOriginalText), and the guide
//      attaches it itself: a File built in the form
//      window's own compartment, handed to the
//      form's file input through a DataTransfer,
//      input/change fired, and the result VERIFIED
//      from the live page (cdEvidenceState) — never
//      assumed from the dispatch. If the form won't
//      register it, the file moves into the guide
//      pane (a draggable chip + a Save button), so
//      the worst case is one drag or one pick. The
//      guide still never clicks Submit.
//   2. THE GUIDE TEXT IS SLIMMED to the basics
//      (pinned here by line count and shape; the
//      copy itself is pinned in test-v1115's
//      re-pinned guide-line checks).
//   3. THE MANUAL FALLBACK ACCORDION IS OFF THE
//      MAIN PANEL (pinned in test-v1113's re-pinned
//      absence checks; one cross-check lives here).
//
// The DOM-touching pieces are DRIVEN here with
// fakes faithful to their contracts (the v1117
// discipline): the attach is run against a fake
// file input and a fake page compartment, and the
// evidence state is judged against fake pages.
// Live CleanDNS behavior still rests on Michael's
// live test — nobody has run RC07 at the portal
// from here.
//
// Run: node tests/test-v1118-rc07.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const rfSrc = fs.readFileSync(path.join(ROOT, "reportfill.js"), "utf8");
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); }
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
function extractVar(src, name) {
  const start = src.indexOf("var " + name + " =");
  if (start === -1) return "";
  let depth = 0, end = -1;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") depth--;
    else if (c === ";" && depth === 0) { end = i; break; }
  }
  return end === -1 ? "" : src.slice(start, end + 1);
}

// ---------- identity ----------
ok("manifest: internal version is 1.0.121",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("label: SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC07.89' (this file's own " +
  "RC07-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC07.89", "1.0.118") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC07.89" &&
  hdrSandbox.saHeaderText("RC07.89", "1.0.118")
    .indexOf("1.0.118") === -1);

// ---------- content: the original is retained ----------
ok("content: the shield click keeps the fetched " +
   "original on the analysis (a.originalText = raw)",
  contentSrc.indexOf("a.originalText = raw;") !== -1);

// ---------- content: cdOriginalText, driven ----------
const cdSandbox = {};
vm.runInNewContext([
  extractVar(contentSrc, "CD_ORIGINAL_MAX"),
  extractFn(contentSrc, "cdOriginalText")
].join("\n"), cdSandbox);
const cdOriginalText = cdSandbox.cdOriginalText;
ok("cdOriginalText extracts and loads",
  typeof cdOriginalText === "function");
const SMALL = "From: A <a@b.example>\n\nbody text";
ok("cdOriginalText: a held original rides, whole",
  cdOriginalText({ originalText: SMALL }) === SMALL);
ok("cdOriginalText: no original (or no analysis) " +
   "rides as null — the guide degrades, never breaks",
  cdOriginalText({}) === null &&
  cdOriginalText(null) === null &&
  cdOriginalText({ originalText: "" }) === null);
ok("cdOriginalText: an original past the stash " +
   "cap (1,000,000 chars) rides as null",
  cdOriginalText({ originalText: "x".repeat(1000001) }) === null &&
  typeof cdOriginalText(
    { originalText: "x".repeat(1000000) }) === "string");

// ---------- content: both doors carry it ----------
ok("content: BOTH cleandns payload builds carry " +
   "the original (the Registrar kit's literal and " +
   "the payload leg's caller literal)",
  contentSrc.split("original: cdOriginalText(a)").length - 1 === 2);

// ---------- reportfill: the plan reads it ----------
const pureSandbox = {};
vm.runInNewContext([
  extractFn(rfSrc, "cleandnsPlan"),
  extractVar(rfSrc, "CD_EVIDENCE_NAME"),
  extractFn(rfSrc, "cleandnsGuideLines"),
  extractVar(rfSrc, "CD_FIELD_NAMES"),
  extractVar(rfSrc, "CD_FILL_KINDS"),
  extractFn(rfSrc, "cleandnsOutcomeLines")
].join("\n"), pureSandbox);
const plan = pureSandbox.cleandnsPlan;
ok("plan: the stashed original maps through to " +
   "the guide's plan; absent → empty",
  plan({ cleandns: { original: SMALL } }).original === SMALL &&
  plan({ cleandns: {} }).original === "" &&
  plan({ cleandns: { original: null } }).original === "");
ok("evidence name: the file is original-message.txt " +
   "everywhere it is built, offered, or looked for",
  pureSandbox.CD_EVIDENCE_NAME === "original-message.txt");

// ---------- the slim guide, by shape ----------
const guideLines = pureSandbox.cleandnsGuideLines;
ok("guide: the slim guide is FOUR lines in both " +
   "evidence shapes (email, fills, evidence, " +
   "human check) — the essays are out",
  guideLines(plan({ cleandns: { original: SMALL } })).length === 4 &&
  guideLines(plan({ cleandns: {} })).length === 4);

// ---------- outcome lines: the attach phases ----------
const outcomeLines = pureSandbox.cleandnsOutcomeLines;
function outs(over) {
  const o = { email: "user", date: "form",
    url: "filled", description: "filled",
    brand: "filled", headers: "filled",
    body: "filled", evidence: "waiting",
    evidencePhase: "", reachedEnd: true };
  Object.keys(over || {}).forEach(function (k) {
    o[k] = over[k];
  });
  return o;
}
const pOrig = plan({ cleandns: { original: SMALL } });
const pNone = plan({ cleandns: {} });
// RC08 re-pins (v1.0.119, Dec 7 2026): the say-it-
// once ruling struck the outcome lines' second
// tellings — the attached line's "Submit is yours"
// (the standing guide lines state it, once), the
// fallback line's drag/save instructions (the
// standing evidence line carries them, once), the
// manual line's .txt coaching (the standing
// no-original line carries it, once), and the
// "are yours" tail in both shapes (deleted; sub2
// is empty). The checks pin the new copy and the
// struck phrases' absence from the outcome lines.
ok("outcomes: with the attach landed the closing " +
   "line says the form is ready (RC08: Submit-is-" +
   "his is NOT restated here)",
  outcomeLines(pOrig, outs({ evidence: "attached" })).sub1
    .indexOf("form is ready") !== -1 &&
  outcomeLines(pOrig, outs({ evidence: "attached" })).sub1
    .indexOf("Submit is yours") === -1);
ok("outcomes: while the guide is attaching, the " +
   "line says so — no coaching, no silence",
  outcomeLines(pOrig, outs({ evidencePhase: "attaching" })).sub1
    .indexOf("Attaching the original message") !== -1);
ok("outcomes: when the form wouldn't take it, the " +
   "line reports just that (RC08: the drag / save " +
   "instructions live in the standing guide line, " +
   "once — not repeated here)",
  outcomeLines(pOrig, outs({ evidencePhase: "fallback" })).sub1
    .indexOf("wouldn\u2019t take the evidence file") !== -1 &&
  outcomeLines(pOrig, outs({ evidencePhase: "fallback" })).sub1
    .indexOf("drag it onto") === -1);
ok("outcomes: with no original stashed the line " +
   "names the standing gap (RC08: the .txt " +
   "coaching lives in the standing guide line, " +
   "once — not repeated here)",
  outcomeLines(pNone, outs({ evidencePhase: "manual" })).sub1
    .indexOf("Evidence step still needs its file") !== -1 &&
  outcomeLines(pNone, outs({ evidencePhase: "manual" })).sub1
    .indexOf("plain text (.txt) file") === -1);
ok("outcomes: the tail is GONE in both shapes " +
   "(RC08 struck the RC07 'are yours' tail) — " +
   "sub2 is empty with and without an original",
  outcomeLines(pOrig, outs({})).sub2 === "" &&
  outcomeLines(pNone, outs({})).sub2 === "");

// ---------- the attach machinery, driven ----------
function FakeFile(parts, name, opts) {
  this.parts = parts; this.name = name;
  this.type = (opts && opts.type) || "";
}
function FakeEvent(type, opts) {
  this.type = type;
  this.bubbles = !!(opts && opts.bubbles);
}
function makeFakeWin(dtThrows) {
  function FakeDT() {
    if (dtThrows) throw new Error("no DataTransfer");
    const files = [];
    this.items = { add: function (f) { files.push(f); } };
    Object.defineProperty(this, "files", {
      get: function () {
        const o = { length: files.length };
        files.forEach(function (f, i) { o[i] = f; });
        return o;
      }
    });
  }
  return { File: FakeFile, DataTransfer: FakeDT,
    Event: FakeEvent,
    getComputedStyle: function () {
      return { display: "block", visibility: "visible" };
    } };
}
function fakeRectEl(props) {
  const el = {
    tagName: "DIV", textContent: "", value: "",
    disabled: false, _hidden: false,
    getAttribute: function () { return null; },
    getBoundingClientRect: function () {
      return el._hidden
        ? { width: 0, height: 0 }
        : { width: 120, height: 24 };
    }
  };
  Object.keys(props || {}).forEach(function (k) {
    el[k] = props[k];
  });
  return el;
}
function fakeFileInput(win, files) {
  return {
    tagName: "INPUT",
    files: files || { length: 0 },
    dispatched: [],
    getAttribute: function (n) {
      return n === "type" ? "file" : null;
    },
    ownerDocument: { defaultView: win },
    dispatchEvent: function (ev) {
      this.dispatched.push(ev.type); return true;
    }
  };
}
const pageState = { inputs: [], buttons: [],
  labels: [], bodyText: "" };
const fakeDocument = {
  querySelectorAll: function (sel) {
    if (sel === "input") return pageState.inputs;
    if (sel.indexOf("button") !== -1) {
      return pageState.buttons;
    }
    if (sel.indexOf("label") !== -1) {
      return pageState.labels;
    }
    return [];
  },
  body: { get textContent() { return pageState.bodyText; } }
};
const domSandbox = { document: fakeDocument,
  window: makeFakeWin(false) };
vm.runInNewContext([
  extractVar(rfSrc, "CD_EVIDENCE_NAME"),
  extractFn(rfSrc, "isVisible"),
  extractFn(rfSrc, "cdEvidenceFile"),
  extractFn(rfSrc, "cdFindFileInput"),
  extractFn(rfSrc, "cdSubmitText"),
  extractFn(rfSrc, "cdFindSubmit"),
  extractFn(rfSrc, "cdEvidenceState"),
  extractFn(rfSrc, "cdEvidenceRevealed"),
  extractFn(rfSrc, "cdAttachEvidence")
].join("\n"), domSandbox);
ok("attach machinery extracts and loads",
  typeof domSandbox.cdAttachEvidence === "function" &&
  typeof domSandbox.cdEvidenceState === "function" &&
  typeof domSandbox.cdEvidenceFile === "function");

// cdEvidenceFile: built from the page compartment's
// constructor, named and typed for the form.
(function () {
  const win = makeFakeWin(false);
  const f = domSandbox.cdEvidenceFile(win,
    { original: SMALL });
  ok("cdEvidenceFile: the File carries the whole " +
     "original under the .txt name, text/plain",
    !!f && f.name === "original-message.txt" &&
    f.type === "text/plain" &&
    f.parts[0] === SMALL);
  ok("cdEvidenceFile: no original (or no File " +
     "constructor) → null, never a throw",
    domSandbox.cdEvidenceFile(win, { original: "" }) === null &&
    domSandbox.cdEvidenceFile({}, { original: SMALL }) === null &&
    domSandbox.cdEvidenceFile(null, { original: SMALL }) === null);
})();

// cdAttachEvidence: the happy path — the input ends
// holding our File, and the input/change pair fired.
(function () {
  const win = makeFakeWin(false);
  const input = fakeFileInput(win);
  pageState.inputs = [input];
  const done = domSandbox.cdAttachEvidence(
    { original: SMALL });
  ok("attach: dispatched — the form's file input " +
     "now holds the evidence File (name + content)",
    done === true &&
    input.files.length === 1 &&
    input.files[0].name === "original-message.txt" &&
    input.files[0].parts[0] === SMALL);
  ok("attach: the input/change pair uploaders " +
     "listen for both fired",
    input.dispatched.indexOf("input") !== -1 &&
    input.dispatched.indexOf("change") !== -1);
})();

// cdAttachEvidence: refusals degrade to false — the
// watch's fallback offer is built on exactly this.
(function () {
  const winBad = makeFakeWin(true);
  const inputBad = fakeFileInput(winBad);
  pageState.inputs = [inputBad];
  ok("attach: a DataTransfer the page refuses " +
     "degrades to false (the pane offer follows)",
    domSandbox.cdAttachEvidence({ original: SMALL }) === false &&
    inputBad.dispatched.length === 0);
  pageState.inputs = [fakeFileInput(makeFakeWin(false))];
  ok("attach: no original in the plan → false, " +
     "nothing dispatched",
    domSandbox.cdAttachEvidence({ original: "" }) === false);
  pageState.inputs = [];
  ok("attach: no file input on the page → false",
    domSandbox.cdAttachEvidence({ original: SMALL }) === false);
})();

// cdEvidenceState: judged from the live page, all
// four signals.
(function () {
  const win = makeFakeWin(false);
  pageState.buttons = [];
  pageState.bodyText = "Evidence of the Abusive " +
    "Activity \u2014 You must provide evidence";
  pageState.inputs = [fakeFileInput(win,
    { length: 1, 0: { name: "original-message.txt" } })];
  ok("state: a file in the input reads attached",
    domSandbox.cdEvidenceState() === "attached");
  pageState.inputs = [fakeFileInput(win)];
  pageState.bodyText = "Attached: original-message.txt";
  ok("state: the uploader's own file list (our " +
     "name on the page, input cleared) reads attached",
    domSandbox.cdEvidenceState() === "attached");
  pageState.bodyText = "Evidence \u2014 You must " +
    "provide evidence";
  ok("state: the must-provide error standing reads " +
     "waiting, even with an enabled Submit around",
    domSandbox.cdEvidenceState() === "waiting");
  pageState.bodyText = "Evidence of the Abusive Activity";
  pageState.buttons = [fakeRectEl(
    { tagName: "BUTTON", textContent: "Submit" })];
  ok("state: error gone + Submit enabled (the " +
     "walked map's end state) reads attached",
    domSandbox.cdEvidenceState() === "attached");
  pageState.buttons = [fakeRectEl(
    { tagName: "BUTTON", textContent: "Submit",
      disabled: true })];
  ok("state: error gone but Submit still disabled " +
     "reads waiting — the end state hasn't stood up",
    domSandbox.cdEvidenceState() === "waiting");
  pageState.inputs = [];
  ok("state: no file input yet reads notfound " +
     "(the section hasn't opened)",
    domSandbox.cdEvidenceState() === "notfound");
})();

// cdEvidenceRevealed: the attach waits for the
// section to stand revealed.
(function () {
  const win = makeFakeWin(false);
  pageState.inputs = [fakeFileInput(win)];
  pageState.labels = [fakeRectEl(
    { textContent: "Evidence of the Abusive Activity" })];
  ok("revealed: the section's label on screen " +
     "opens the attach gate",
    domSandbox.cdEvidenceRevealed() === true);
  pageState.labels = [fakeRectEl(
    { textContent: "Evidence of the Abusive Activity",
      _hidden: true })];
  ok("revealed: the label present but hidden keeps " +
     "the gate shut (attempts aren't spent early)",
    domSandbox.cdEvidenceRevealed() === false);
  pageState.labels = [fakeRectEl(
    { textContent: "Drop files here or browse" })];
  ok("revealed: the drop-zone text opens the gate too",
    domSandbox.cdEvidenceRevealed() === true);
})();

// ---------- the watch + pane offer, by shape ----------
const cdStart = rfSrc.indexOf(
  "/* ---------------- CleanDNS (Porkbun) phishing form");
const cdSection = cdStart === -1 ? "" : rfSrc.slice(cdStart);
ok("watch: the attach is attempted from the watch, " +
   "capped at two tries, gated on the revealed section",
  cdSection.indexOf("attachTries < 2") !== -1 &&
  cdSection.indexOf("cdAttachEvidence(plan)") !== -1 &&
  cdSection.indexOf("cdEvidenceRevealed()") !== -1);
ok("watch: a failed attach flips the phase to " +
   "fallback after its settle window, and the " +
   "outcome lines are handed the phase",
  cdSection.indexOf('"fallback" : "attaching"') !== -1 &&
  cdSection.indexOf("outcomes.evidencePhase = attachPhase;") !== -1);
ok("pane: the fallback offer re-renders the extra " +
   "region with the file in it — and stands down " +
   "when the attach lands after all",
  cdSection.split(
    "return buildCleandnsExtra(plan, extraState);").length - 1 >= 3 &&
  cdSection.indexOf("extraState.evidenceFallback = true;") !== -1 &&
  cdSection.indexOf("extraState.evidenceFallback = false;") !== -1);
ok("pane: the offer is a draggable chip carrying " +
   "the File plus a Save button — never the Gmail " +
   "download-and-rename dance",
  cdSection.indexOf('chip.setAttribute("draggable", "true")') !== -1 &&
  cdSection.indexOf("dt.items.add(file)") !== -1 &&
  cdSection.indexOf('"Save the evidence file"') !== -1 &&
  cdSection.indexOf("createObjectURL") !== -1 &&
  cdSection.indexOf("aEl.download = CD_EVIDENCE_NAME") !== -1);
ok("pane: the offer renders ONLY under the " +
   "fallback flag with an original in hand",
  cdSection.indexOf("extraState.evidenceFallback &&") !== -1 &&
  cdSection.indexOf("buildCdEvidenceOffer(plan)") !== -1);

// ---------- the panel fallback, cross-check ----------
// (The full absence pins live in test-v1113's
// re-pinned checks; this is the belt to its braces.)
ok("panel: no Manual fallback furniture survives " +
   "anywhere in content.js (label literal, wrap id)",
  contentSrc.indexOf('"Manual fallback \u2014 if the guided fill "') === -1 &&
  contentSrc.indexOf("sf-gcp-fallback") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
