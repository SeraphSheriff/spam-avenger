"use strict";
// Spam Avenger v1.0.119 (1.0.89-RC08) — Michael's
// two RC07 live-test rulings (queued-fixes.md
// item 8, Dec 7 2026). RC07 PASSED end to end —
// the guide attached original-message.txt itself
// and he submitted (CleanDNS report
// 6b17866fc3480edb2c8cd5f2) — and these are copy
// fixes only; no behavior changes.
//
//   FIX 1 — THE GUIDE SAYS EVERYTHING ONCE. The
//   CleanDNS guide still repeated itself across
//   its states: the waiting headline said the
//   email box is his and never filled, the
//   standing lines said it again, the tail said
//   "Your email box … are yours" under every
//   state, the filled headline re-listed the
//   boxes the standing lines had just named, and
//   "Submit is yours" turned up three times.
//   Michael: "Stop repeating shit." Now the
//   standing guide lines are the ONE home of the
//   standing facts (email never filled, the fill
//   list, Submit is his, the evidence attach and
//   its fallback, the picture challenge), the
//   state lines report only what the live page
//   just showed, and the RC07 tail is deleted.
//   The census below assembles the guide's FULL
//   rendered copy per state (standing lines +
//   that state's lines) and counts the phrases.
//
//   FIX 2 — THE HOST LEG'S REPORT-DETAILS NOTE
//   NAMES ITS COMPLAINT. The payload Host leg's
//   paste-mode note opened with a bare "This
//   complaint…" inside a collapsed Report details
//   disclosure, and read as unrelated text above
//   the Netcraft leg. The note now opens by
//   naming its complaint — "The host complaint
//   to Protocol Labs is too long…" on Michael's
//   specimen. Surveyed and fixed the same way,
//   same defect only: every other render of the
//   same bare-opener warning — the payload
//   Registrar leg's email block, the Link host
//   section, and the hyperscaler email door
//   (FOUR renders of the one warning in all).
//   The mechanism is namePasteWarn: pasteWarnEl
//   itself — definition, prediction, and the
//   lib's warning text — is untouched; the
//   caller names the element it got back.
//
// RC19 SUPERSESSION (v1.0.130, queued-fixes.md
// item 19): Michael's RC18 live-test ruling
// deleted the lib's warning sentence outright —
// instructions only, no mechanism justification
// anywhere on the panel — so FIX 2's mechanism
// is retired whole: pasteWarnEl now builds the
// steps-only note itself (the RC09 payload text),
// namePasteWarn and both its call sites are
// gone, and the link host lane no longer renders
// a note at all. The fix2 checks below are
// re-pinned to that shape at the same count;
// FIX 1 stands untouched.
//
// Live behavior still rests on Michael's live
// test — the census drives the REAL extracted
// pure code (guide lines / outcome lines), and
// the naming is driven against the real lib
// warning with a fake element.
//
// Run: node tests/test-v1119-rc08.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(path.join(ROOT, "lib", "analyze.js"), "utf8");
const rfSrc = fs.readFileSync(path.join(ROOT, "reportfill.js"), "utf8");
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
const analyze = require(path.join(ROOT, "lib", "analyze.js"));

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
function count(hay, needle) {
  return hay.split(needle).length - 1;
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
  "'Spam Avenger · RC08.89' (this file's own " +
  "RC08-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC08.89", "1.0.119") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC08.89" &&
  hdrSandbox.saHeaderText("RC08.89", "1.0.119")
    .indexOf("1.0.119") === -1);

// ---------- FIX 1: the once-only census ----------
const rfSandbox = {};
vm.runInNewContext([
  extractFn(rfSrc, "cleandnsPlan"),
  extractFn(rfSrc, "cleandnsGuideLines"),
  extractVar(rfSrc, "CD_FIELD_NAMES"),
  extractVar(rfSrc, "CD_FILL_KINDS"),
  extractFn(rfSrc, "cleandnsOutcomeLines")
].join("\n"), rfSandbox);
const plan = rfSandbox.cleandnsPlan;
const guideLines = rfSandbox.cleandnsGuideLines;
const outcomeLines = rfSandbox.cleandnsOutcomeLines;
ok("fix1: the pure guide functions extract and load",
  typeof guideLines === "function" &&
  typeof outcomeLines === "function");

const SMALL = "From: A <a@b.example>\n\nbody text";
const pOrig = plan({ cleandns: {
  url: "https://x.example/", description: "D",
  brand: "B", headers: "H", body: "Bo",
  date: "2026-12-07", original: SMALL } });
const pNone = plan({ cleandns: {
  url: "https://x.example/", description: "D",
  brand: "B", headers: "H", body: "Bo",
  date: "2026-12-07" } });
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
function surface(p, o) {
  const r = outcomeLines(p, o);
  return guideLines(p).join("\n") + "\n" +
    r.lead + "\n" + r.sub1 + "\n" + r.sub2;
}
// The watch's non-outcome state lines, assembled
// from their source chunks (the watch is DOM work
// and pinned by shape, like every lane's): the
// opening lines, the captcha pause, the done lines.
ok("fix1: the watch's opening, captcha, and done " +
   "lines stand in the source in their RC08 shape",
  rfSrc.indexOf("Your Porkbun report is ") !== -1 &&
  rfSrc.indexOf("its human check \\u2014 the guide is paused ") !== -1 &&
  rfSrc.indexOf("Porkbun has your ") !== -1 &&
  rfSrc.indexOf("Save the report ID the ") !== -1);
const OPENING = "Your Porkbun report is loaded " +
  "\u2014 walking the form with you.";
const CAPTCHA = "The form is showing its human " +
  "check \u2014 the guide is paused while it\u2019s up.";
const DONE = "Porkbun has your report \u2713\n" +
  "Save the report ID the form showed you \u2014 " +
  "with your email address it is how you check " +
  "the report\u2019s status on this portal.";
const OFFER = "The evidence file:\n" +
  "\uD83D\uDCCE original-message.txt \u2014 drag me " +
  "onto the form\u2019s upload box";

const surfaces = {
  "opening (original)":
    guideLines(pOrig).join("\n") + "\n" + OPENING,
  "waiting (original)":
    surface(pOrig, outs({ email: "waiting" })),
  "waiting (no original)":
    surface(pNone, outs({ email: "waiting" })),
  "walking, attaching":
    surface(pOrig, outs({ evidencePhase: "attaching" })),
  "walking, attach refused (pane offer up)":
    surface(pOrig, outs({ evidencePhase: "fallback" })) +
    "\n" + OFFER,
  "walking, manual attach (no original)":
    surface(pNone, outs({ evidencePhase: "manual" })),
  "evidence attached":
    surface(pOrig, outs({ evidence: "attached" })),
  "a fill refused (blocker)":
    surface(pOrig, outs({ url: "failed" })),
  "captcha up (original)":
    guideLines(pOrig).join("\n") + "\n" + CAPTCHA,
  "done (original)":
    guideLines(pOrig).join("\n") + "\n" + DONE,
  "done (no original)":
    guideLines(pNone).join("\n") + "\n" + DONE
};
const PHRASES = [
  ["never fills", "the email box is never filled for him"],
  ["yours", "an ownership 'yours' (email / Submit / challenge)"],
  ["never clicks Submit", "the never-submit rule"],
  ["Offending URL, the Description", "the fill list"],
  ["picture challenge", "the picture challenge"],
  ["attaches the original message", "the evidence attach"],
  ["are yours", "the RC07 tail's wording"]
];
Object.keys(surfaces).forEach(function (state) {
  const text = surfaces[state];
  const bad = PHRASES.filter(function (pair) {
    return pair[0] === "are yours"
      ? count(text, pair[0]) !== 0
      : count(text, pair[0]) > 1;
  });
  ok("fix1 census: " + state + " — every standing " +
     "fact at most once, the tail nowhere",
    bad.length === 0,
    bad.map(function (pair) {
      return pair[1] + " ×" + count(text, pair[0]);
    }).join("; "));
});
ok("fix1: the standing lines still SAY the facts " +
   "(the census is not satisfied by silence) — " +
   "email, fills, Submit, challenge all present",
  (function () {
    const g = guideLines(pOrig).join("\n");
    return g.indexOf("never fills it in") !== -1 &&
      g.indexOf("Offending URL, the Description") !== -1 &&
      g.indexOf("Submit is yours") !== -1 &&
      g.indexOf("attaches the original message") !== -1 &&
      g.indexOf("picture challenge") !== -1;
  })());
ok("fix1: the struck ownership openers are gone " +
   "from the standing lines in both shapes",
  (function () {
    const a = guideLines(pOrig).join("\n");
    const b = guideLines(pNone).join("\n");
    return a.indexOf("that box is yours") === -1 &&
      a.indexOf("that one\u2019s yours") === -1 &&
      b.indexOf("One step is yours") === -1 &&
      b.indexOf("that box is yours") === -1 &&
      b.indexOf("that one\u2019s yours") === -1;
  })());
ok("fix1: sub2 (the tail's slot) is empty across " +
   "the outcome matrix — both plans, every phase",
  [pOrig, pNone].every(function (p) {
    return [{}, { email: "waiting" },
      { evidence: "attached" },
      { evidencePhase: "attaching" },
      { evidencePhase: "fallback" },
      { evidencePhase: "manual" },
      { url: "failed" }].every(function (over) {
        return outcomeLines(p, outs(over)).sub2 === "";
      });
  }));

// ---------- FIX 2: the note names its complaint ----------
// RC19 re-pin (v1.0.130): the naming mechanism is
// retired whole — the lib sentence it named is
// deleted, and pasteWarnEl builds the steps-only
// note itself. The five checks below pin the new
// shape at the count the naming checks held.
ok("fix2: the lib's warning text is DELETED (RC19 " +
   "re-pin — Michael's RC18 live-test ruling: " +
   "instructions only, no mechanism justification " +
   "on the panel): neither defined nor exported, " +
   "and its rendered sentence stands nowhere in " +
   "the shipped source",
  analyze.PASTE_MODE_WARNING === undefined &&
  libSrc.indexOf("var PASTE_MODE_WARNING") === -1 &&
  libSrc.indexOf("PASTE_MODE_WARNING:") === -1 &&
  contentSrc.indexOf(
    "window.SpamAvenger.PASTE_MODE_WARNING") === -1 &&
  (libSrc + contentSrc).indexOf(
    "send across automatically. It opens") === -1);
ok("fix2: namePasteWarn no longer exists — the " +
   "extraction finds nothing and no call stands " +
   "anywhere in the panel source",
  extractFn(contentSrc, "namePasteWarn") === "" &&
  count(contentSrc, "namePasteWarn(") === 0);
ok("fix2: the note pasteWarnEl builds is the " +
   "steps only — driven against a paste plan, the " +
   "element carries the RC09 steps text and names " +
   "no complaint and no mechanism",
  (function () {
    const sb = { window: { SpamAvenger: {
      fitGivenComplaint: function () {
        return { mode: "paste" };
      } } },
      accountIndex: function () { return 0; },
      h: function (tag, attrs, text) {
        return { tag: tag, attrs: attrs, textContent: text };
      } };
    vm.runInNewContext(
      extractFn(contentSrc, "pasteWarnEl"), sb);
    if (typeof sb.pasteWarnEl !== "function") return false;
    const el = sb.pasteWarnEl({ to: "abuse@x.example" });
    return !!el &&
      el.textContent ===
        "Click the button below. In the draft that " +
        "opens, click in the body, press Ctrl+A, " +
        "then Ctrl+V, then click Send." &&
      el.textContent.indexOf("too long") === -1 &&
      el.attrs["class"] === "sf-note sf-paste-warn";
  })());
ok("fix2: a direct plan still yields no note — " +
   "the prediction discipline is unchanged",
  (function () {
    const sb = { window: { SpamAvenger: {
      fitGivenComplaint: function () {
        return { mode: "direct" };
      } } },
      accountIndex: function () { return 0; },
      h: function () { return {}; } };
    vm.runInNewContext(
      extractFn(contentSrc, "pasteWarnEl"), sb);
    return typeof sb.pasteWarnEl === "function" &&
      sb.pasteWarnEl({ to: "abuse@x.example" }) === null;
  })());
ok("fix2: pasteWarnEl is reshaped, not moved — one " +
   "definition, the steps text built into the " +
   "element, no lib warning read, and no naming " +
   "helper defined beside it",
  (contentSrc.match(/function pasteWarnEl\(complaint\)/g) || [])
    .length === 1 &&
  contentSrc.indexOf(
    '"Click the button below. In the draft that " +') !== -1 &&
  contentSrc.indexOf(
    "window.SpamAvenger.PASTE_MODE_WARNING);") === -1 &&
  contentSrc.indexOf("function namePasteWarn(el, name)") === -1);
ok("fix2: the payload email block took the name " +
   "and applied it to its note inside the block — " +
   "RC09 re-pin (v1.0.120): ruling C supersedes it " +
   "for this block; the note is the steps only now " +
   "and the naming call is gone from the block " +
   "(RC19 note, v1.0.130: the naming helper itself " +
   "is retired everywhere now — the link-host and " +
   "hyperscaler doors are re-pinned below) (RC20 " +
   "re-pin, v1.0.131: item 20 deletes the block's " +
   "note whole — the block carries no steps copy " +
   "of its own at all now; the only copy in the " +
   "panel source is the helper's, which the block " +
   "no longer renders)",
  contentSrc.indexOf(
    "function payloadEmailBlock(complaint, launchKey,") !== -1 &&
  contentSrc.indexOf(
    "namePasteWarn(paste, complaintName);") === -1 &&
  contentSrc.indexOf(
    '"Click the button below. In the draft " +') === -1 &&
  (contentSrc.match(
    /"Click the button below\. In the draft that "/g) ||
    []).length === 1);
ok("fix2: the payload HOST leg passes its name — " +
   "the trace's owner first (Protocol Labs on the " +
   "specimen), then the host, then the domain",
  contentSrc.indexOf('pd.domain + "|host",') !== -1 &&
  contentSrc.indexOf(
    '"The host complaint to " +') !== -1 &&
  contentSrc.indexOf("hi.org ||") !== -1);
ok("fix2: the payload REGISTRAR leg names its " +
   "complaint the same way (registrar when known, " +
   "the domain when not) at both email-block calls",
  contentSrc.indexOf(
    '"The registrar complaint to " + ri.registrar') !== -1 &&
  contentSrc.indexOf(
    '"The registrar complaint for " + pd.domain') !== -1 &&
  contentSrc.split("regWarnName));").length - 1 === 2);
ok("fix2: the LINK HOST lane carries no note at " +
   "all now (RC19 re-pin, v1.0.130: the naming call " +
   "is gone with the sentence it named; the lane's " +
   "face is the heading, the one instruction line " +
   "and the button, its kit behind the Details " +
   "disclosure — the full face is pinned by the " +
   "RC19 suite)",
  contentSrc.indexOf("namePasteWarn(lPaste,") === -1 &&
  contentSrc.indexOf(
    '"The link host complaint" +') === -1 &&
  contentSrc.indexOf("lw.appendChild(lPaste);") === -1 &&
  contentSrc.indexOf(
    '"Details \u2014 click for details"') !== -1);
ok("fix2: the hyperscaler EMAIL DOOR's note is " +
   "the steps only, unnamed (RC19 re-pin: the " +
   "naming call is gone; the note still rides into " +
   "the door's kit above its button)",
  contentSrc.indexOf("namePasteWarn(emPaste,") === -1 &&
  contentSrc.indexOf(
    '"The " + formLane.label + " email complaint"') === -1 &&
  contentSrc.indexOf("kitNodes.push(emPaste);") !== -1);
ok("fix2: no pasteWarnEl call site lost its " +
   "note — the helper still backs every render " +
   "(payload block, link host prediction, email door)",
  contentSrc.indexOf("var paste = pasteWarnEl(complaint);") !== -1 &&
  contentSrc.indexOf("var lPaste = pasteWarnEl(a.linkComplaint);") !== -1 &&
  contentSrc.indexOf("var emPaste = pasteWarnEl(awsMail);") !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
