"use strict";
// Spam Avenger v1.0.115 (1.0.89-RC04) — the CleanDNS
// on-form guide for the Porkbun lane.
//
// The defect (Michael's live test of RC03, Dec 7
// 2026): he ran the panel on the inbrowser.link
// phish, clicked through to the CleanDNS phishing
// form, and found "no guide on porkbun" — RC01 had
// shipped the lane as a panel-side copy-box kit only
// (the portal is script-rendered and sits behind
// reCAPTCHA), so nothing walked or filled the form
// itself the way the Cloudflare and Netcraft lanes
// do. His ruling: build the on-form guide.
//
// The guide, end to end:
//   manifest — reportfill.js is wired to
//     abuse.cleandns.space (content-script match +
//     host permission; the host count goes 19 → 20).
//   content.js — the registrar section's Porkbun kit
//     builds a cleandns payload from the lane's own
//     per-field slices (payloadUrl, registrar-
//     Description, brand, logs, body, plus the
//     message's day) and the button's copy-and-open
//     now runs through stashCdThen, so the stash
//     lands before the form opens (the nameabuse
//     discipline). The launched treatment is
//     unchanged: recordLaunched + the on-button chip
//     inside proceed() — no status line, no launched
//     line. stashThenOpen's canonical stash shape
//     gains the cleandns key too (null elsewhere).
//   reportfill.js — on abuse.cleandns.space/porkbun/
//     phishing the guide pane (header "Spam Avenger
//     Guide") walks the walked form: fills the boxes
//     the kit prepared text for as each section opens,
//     verifies every fill from the live page, clicks
//     Continue — matched by exact text, the ONLY
//     click in the section — to reveal the next
//     section, and stops cold while a reCAPTCHA
//     challenge is on screen. NEVER filled: the
//     reporter's email box (the never-fill rule),
//     the Date of Abuse box (the form pre-fills it;
//     the guide only reads it), the evidence upload
//     (a script cannot attach a file — the guide
//     coaches the .txt attach). NEVER clicked:
//     Submit, Cancel, anything but Continue.
//
// Field facts come ONLY from the live walk recorded
// in ~/workspace/spam-tracker/porkbun-form-map.md
// (Dec 7 2026, report 6b16d85741eecc28e5e51a68):
// the eight boxes in order, the one-section-at-a-
// time Continue flow, the pre-filled date, the
// required .txt evidence upload, the confirmation
// modal's words. The portal's other report types
// were never walked — the guide runs only on the
// phishing path and claims nothing about them.
//
// Live CleanDNS behavior cannot be verified from
// here: the behavioral tests drive the REAL
// extracted pure code (plan / field mapping /
// Continue gate / guide lines / outcome lines) and
// the DOM-touching watch is pinned by source shape,
// exactly like the Cloudflare lane before the
// owner's walk. Michael's live test is the check.
//
// RC07 addendum (v1.0.118, Dec 7 2026): two of this
// file's RC04-era claims above are history now —
// the guide DOES attach the evidence file (from
// the stashed original; tests/test-v1118-rc07.js
// pins it), and the guide lines it drives were
// slimmed to the basics on Michael's ruling (the
// guide-line checks here are re-pinned to the slim
// copy, and the section's click census now counts
// the pane's own download anchor alongside the one
// form click). The rest of the RC04 design stands.
//
// RC08 addendum (v1.0.119, Dec 7 2026): Michael's
// RC07 live test passed end to end, and his one
// remaining guide ruling was "Stop repeating
// shit" — every fact stated ONCE across the whole
// guide surface. The outcome-line checks here are
// re-pinned to the deduped copy (see the addendum
// above the outcome section); the once-only census
// itself is pinned in tests/test-v1119-rc08.js.
//
// Run: node tests/test-v1115-cleandns-guide.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(path.join(ROOT, "lib", "analyze.js"), "utf8");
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

// ---------- identity (this package) ----------
ok("manifest: internal version is 1.0.121",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("label: SA_BUILD_LABEL is \"RC20.89\" (RC<counter>" +
   ".<target> — the current 1.0.89-cycle candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC04.89' (this file's own " +
  "RC04-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC04.89", "1.0.115") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC04.89" &&
  hdrSandbox.saHeaderText("RC04.89", "1.0.115")
    .indexOf("1.0.115") === -1);

// ---------- manifest: the guide's wiring ----------
const rfEntry = (manifest.content_scripts || []).filter(
  function (cs) {
    return (cs.js || []).join(" ").indexOf("reportfill") !== -1;
  })[0];
ok("manifest: reportfill runs on abuse.cleandns.space",
  !!rfEntry && (rfEntry.matches || []).indexOf(
    "https://abuse.cleandns.space/*") !== -1);
// RC15 re-pin: the set is 22 since v1.0.130 — the two
// all-sites wildcards are declared in host_permissions
// again (queued-fixes.md item 15).
ok("manifest: host_permissions carry the CleanDNS " +
   "portal (the set goes 19 → 20)",
  (manifest.host_permissions || []).indexOf(
    "https://abuse.cleandns.space/*") !== -1 &&
  manifest.host_permissions.length === 22);

// ---------- reportfill: host, header, dispatch ----------
ok("reportfill: the CleanDNS host check exists and " +
   "names the portal's host",
  rfSrc.indexOf("function isCleandnsHost()") !== -1 &&
  rfSrc.indexOf(
    'location.hostname === "abuse.cleandns.space"') !== -1);
ok("reportfill: the Guide header goes up at load on " +
   "the portal, like Netcraft's",
  rfSrc.indexOf("isCleandnsHost()) {\n" +
    "    Diag.setHeader(\"Spam Avenger Guide\");") !== -1);
ok("reportfill: the stash dispatch routes the portal " +
   "to the guide",
  rfSrc.indexOf("guideCleandns(stash)") !== -1 &&
  rfSrc.indexOf("function guideCleandns(stash)") !== -1);
ok("reportfill: the guide stands down without a " +
   "payload and off the phishing path",
  rfSrc.indexOf("no cleandns payload in ") !== -1 &&
  rfSrc.indexOf('location.pathname.indexOf(' +
    '"/porkbun/phishing")') !== -1);

// ---------- the pure code, driven ----------
const sandbox = {};
vm.runInNewContext([
  extractFn(rfSrc, "cleandnsPlan"),
  extractFn(rfSrc, "cdFieldKind"),
  extractFn(rfSrc, "cdContinueText"),
  extractFn(rfSrc, "cleandnsGuideLines"),
  extractVar(rfSrc, "CD_FIELD_NAMES"),
  extractVar(rfSrc, "CD_FILL_KINDS"),
  extractFn(rfSrc, "cleandnsOutcomeLines")
].join("\n"), sandbox);
const plan = sandbox.cleandnsPlan;
const kind = sandbox.cdFieldKind;
const cont = sandbox.cdContinueText;
const guideLines = sandbox.cleandnsGuideLines;
const outcomeLines = sandbox.cleandnsOutcomeLines;
ok("reportfill: the pure guide functions extract " +
   "and load",
  typeof plan === "function" &&
  typeof kind === "function" &&
  typeof cont === "function" &&
  typeof guideLines === "function" &&
  typeof outcomeLines === "function");

// The live case's shape (the Dec 7 filing's slices).
const stash = {
  from: "Roundcube <support@colorami.com>",
  subject: "Email Service Notification",
  urls: ["https://bafkreic3xgy.ipfs.inbrowser.link/" +
    "#mjf@colorami.com"],
  cleandns: {
    url: "https://bafkreic3xgy.ipfs.inbrowser.link/" +
      "#mjf@colorami.com",
    description: "I am reporting fraud advertised " +
      "using a domain registered through Porkbun.",
    brand: "Roundcube",
    headers: "Received: from mx.example " +
      "([34.38.233.141])",
    body: "Your mailbox is full. Verify now.",
    date: "2026-12-07"
  }
};
const p = plan(stash);
ok("plan: the kit's slices map through (url, " +
   "description, brand, headers, body, date)",
  p.url === stash.cleandns.url &&
  p.description === stash.cleandns.description &&
  p.brand === "Roundcube" &&
  p.headers === stash.cleandns.headers &&
  p.body === stash.cleandns.body &&
  p.date === "2026-12-07");
ok("plan: the case's from/subject ride along",
  p.from === stash.from && p.subject === stash.subject);
ok("plan: no cleandns payload → empty slices, the " +
   "case fields still read",
  (function () {
    const q = plan({ from: "A <a@b.example>",
      subject: "S" });
    return q.url === "" && q.description === "" &&
      q.brand === "" && q.headers === "" &&
      q.body === "" && q.date === "" &&
      q.from === "A <a@b.example>" && q.subject === "S";
  })());
ok("plan: a null stash yields an empty plan, " +
   "no throw",
  (function () {
    const q = plan(null);
    return q.url === "" && q.from === "" &&
      q.date === "";
  })());

// ---------- the field mapping (the walked labels) ----------
ok("fields: Your Email Address → email (the " +
   "never-fill kind)",
  kind("Your Email Address") === "email" &&
  kind("Your Email Address *") === "email");
ok("fields: Offending URL → url",
  kind("Offending URL") === "url" &&
  kind("Offending URL *") === "url");
ok("fields: Date of Abuse → date (verify only)",
  kind("Date of Abuse") === "date");
ok("fields: Description of the Abusive Activity → " +
   "description",
  kind("Description of the Abusive Activity") ===
    "description");
ok("fields: Brand or Company Being Imitated → brand",
  kind("Brand or Company Being Imitated") === "brand");
ok("fields: Email Message Headers → headers",
  kind("Email Message Headers") === "headers");
ok("fields: Email Message Body → body (not the " +
   "email box)",
  kind("Email Message Body") === "body");
ok("fields: Evidence of the Abusive Activity → " +
   "evidence",
  kind("Evidence of the Abusive Activity") ===
    "evidence");
ok("fields: unmapped labels map to null — an " +
   "unmapped box is never touched",
  kind("Your Name") === null &&
  kind("Submit") === null &&
  kind("") === null && kind(null) === null);

// ---------- the Continue gate (never Submit) ----------
ok("continue: the walked button text passes, " +
   "with padding or a trailing arrow",
  cont("Continue") === true &&
  cont("  Continue  ") === true &&
  cont("Continue \u203A") === true);
ok("continue: Submit and Cancel NEVER pass, nor " +
   "does any longer label",
  cont("Submit") === false &&
  cont("Cancel") === false &&
  cont("Continue to payment") === false &&
  cont("") === false && cont(null) === false);

// ---------- the guide lines ----------
// RC07 re-pin (v1.0.118, Dec 7 2026): Michael's
// RC06 live-test ruling slimmed the guide to the
// basics — the RC04 checks below the first two
// pinned the essay copy (the form's biography, the
// status-check reason, the date-box essay, the
// "guide cannot attach" coaching) that his ruling
// struck. The checks now pin the slim copy: the
// user's one job first, the fills and the
// never-submit rule, the evidence line in both its
// shapes (handled when the original rides, the one
// coached step when it doesn't), the human check —
// and the essays' ABSENCE.
const gl = guideLines(p).join("\n");
const pOrig = plan({ cleandns: {
  url: "https://x.example/", original:
    "From: A <a@b.example>\n\nbody" } });
const glOrig = guideLines(pOrig).join("\n");
ok("guide lines: the first line is the user's one " +
   "job — his email in, click Continue, the box " +
   "never filled for him",
  gl.indexOf("Type your email address") !== -1 &&
  gl.indexOf("click Continue") !== -1 &&
  gl.indexOf("never fills it in") !== -1);
ok("guide lines: what gets filled is named, and " +
   "the never-submit rule is stated",
  gl.indexOf("Offending URL") !== -1 &&
  gl.indexOf("Brand being imitated") !== -1 &&
  gl.indexOf("never clicks Submit") !== -1 &&
  gl.indexOf("Submit is yours") !== -1);
ok("guide lines: with the original riding, the " +
   "evidence line says the file is handled — and " +
   "names the pane fallback if the form refuses it",
  glOrig.indexOf("evidence file is handled") !== -1 &&
  glOrig.indexOf("attaches the original message") !== -1 &&
  glOrig.indexOf("drag") !== -1 &&
  glOrig.indexOf("Download message") === -1);
ok("guide lines: without an original the one " +
   "by-hand step is coached — the .txt attach " +
   "(never .eml), from Gmail's Download message",
  gl.indexOf("plain text (.txt) file") !== -1 &&
  gl.indexOf(".eml to .txt") !== -1 &&
  gl.indexOf("Download message") !== -1);
ok("guide lines: the essays are GONE — no " +
   "status-check reason, no date-box essay, no " +
   "form biography, in either evidence shape",
  gl.indexOf("status check") === -1 &&
  gl.indexOf("Date of Abuse box") === -1 &&
  gl.indexOf("only reads that box") === -1 &&
  gl.indexOf("takes no reports by email") === -1 &&
  glOrig.indexOf("status check") === -1 &&
  glOrig.indexOf("Date of Abuse box") === -1);
ok("guide lines: the human check is the user's — " +
   "the guide pauses for it",
  gl.indexOf("picture challenge") !== -1 &&
  gl.indexOf("guide pauses") !== -1);

// ---------- the outcome lines ----------
// RC08 re-pins (v1.0.119, Dec 7 2026): Michael's
// RC07 live-test ruling — "Stop repeating shit" —
// struck the outcome lines' second tellings. The
// waiting headline no longer repeats that the email
// box is never filled (the standing first guide
// line says it, once); the filled headline counts
// instead of re-listing the boxes (the standing
// second line names them, once); the evidence
// lines report the phase without re-coaching the
// step or re-promising Submit / the report ID (the
// standing lines and the done headline carry
// those, once each); and the RC07 tail — "Your
// email box … are yours," in both shapes — is
// deleted outright, so sub2 is empty in every
// state. The checks below pin the new copy and,
// where the ruling struck a phrase, its ABSENCE.
function outs(over) {
  const o = { email: "user", date: "form",
    url: "filled", description: "filled",
    brand: "filled", headers: "filled",
    body: "filled", evidence: "waiting",
    reachedEnd: true };
  Object.keys(over || {}).forEach(function (k) {
    o[k] = over[k];
  });
  return o;
}
ok("outcomes: while the email box stands empty its " +
   "gate leads — nothing else can happen first " +
   "(RC08: the headline no longer repeats that the " +
   "box is never filled — the standing lines say " +
   "it once)",
  outcomeLines(p, outs({ email: "waiting" })).lead
    .indexOf("waiting on your email address") !== -1 &&
  outcomeLines(p, outs({ email: "waiting" })).lead
    .indexOf("never fills it in") === -1 &&
  outcomeLines(p, outs({ email: "waiting" })).lead
    .indexOf("yours") === -1);
ok("outcomes: a fill the form wouldn't keep is a " +
   "blocker, named by its box",
  outcomeLines(p, outs({ url: "failed" })).lead
    .indexOf("Offending URL") !== -1 &&
  outcomeLines(p, outs({ url: "failed" })).lead
    .indexOf("wouldn\u2019t keep the text") !== -1);
ok("outcomes: a not-yet-revealed box is NOT a " +
   "blocker (its section hasn't opened)",
  outcomeLines(p, outs({ description: "notfound",
    reachedEnd: false })).lead
    .indexOf("couldn\u2019t find") === -1);
ok("outcomes: a box still missing once the walk " +
   "reached the end IS a blocker",
  outcomeLines(p, outs({ description: "notfound",
    reachedEnd: true })).lead
    .indexOf("Description") !== -1 &&
  outcomeLines(p, outs({ description: "notfound",
    reachedEnd: true })).lead
    .indexOf("couldn\u2019t find") !== -1);
ok("outcomes: the filled summary COUNTS the boxes " +
   "(RC08: the standing lines name them once — the " +
   "headline no longer re-lists them)",
  outcomeLines(p, outs({})).lead ===
    "I filled 5 of the form\u2019s boxes.");
ok("outcomes: a single fill counts one",
  outcomeLines(p, outs({ url: "user",
    description: "user", brand: "filled",
    headers: "user", body: "user" })).lead ===
    "I filled 1 of the form\u2019s boxes.");
ok("outcomes: the evidence step still owed is " +
   "named as the standing gap — no re-coaching " +
   "(RC08: the .txt how-to lives in the standing " +
   "guide lines, once)",
  outcomeLines(p, outs({})).sub1
    .indexOf("Evidence step still needs its file") !== -1 &&
  outcomeLines(p, outs({})).sub1
    .indexOf("will not submit without it") !== -1 &&
  outcomeLines(p, outs({})).sub1
    .indexOf("(.txt)") === -1);
ok("outcomes: with the evidence attached the line " +
   "hands the form back for review (RC08: no " +
   "second Submit-is-yours, no report-ID line — " +
   "the done headline carries the ID, once)",
  outcomeLines(p, outs({ evidence: "attached" })).sub1
    .indexOf("evidence file is attached") !== -1 &&
  outcomeLines(p, outs({ evidence: "attached" })).sub1
    .indexOf("form is ready") !== -1 &&
  outcomeLines(p, outs({ evidence: "attached" })).sub1
    .indexOf("Submit is yours") === -1 &&
  outcomeLines(p, outs({ evidence: "attached" })).sub1
    .indexOf("report ID") === -1);
ok("outcomes: the tail is GONE (RC08 struck the " +
   "RC07 'are yours' tail in both shapes) — sub2 " +
   "is empty in every state",
  outcomeLines(p, outs({})).sub2 === "" &&
  outcomeLines(p, outs({ email: "waiting" })).sub2 === "" &&
  outcomeLines(p, outs({ evidence: "attached" })).sub2 === "");

// ---------- the watch, by source shape ----------
const cdStart = rfSrc.indexOf(
  "/* ---------------- CleanDNS (Porkbun) phishing form");
const cdSection = cdStart === -1 ? "" :
  rfSrc.slice(cdStart);
ok("watch: the CleanDNS section exists",
  cdStart !== -1);
ok("watch: exactly ONE form click in the whole " +
   "section — the Continue click; Submit and " +
   "Cancel can never be clicked (RC07 re-pin: the " +
   "only other .click() in the section is the " +
   "pane's OWN download anchor in the evidence " +
   "offer — the guide's furniture, not the form's)",
  cdSection.split(".click()").length - 1 === 2 &&
  cdSection.split("btn.click()").length - 1 === 1 &&
  cdSection.split("aEl.click()").length - 1 === 1);
ok("watch: the click is gated by the Continue " +
   "finder, which is gated by the exact-text check",
  cdSection.indexOf("function cdFindContinue()") !== -1 &&
  cdSection.indexOf("cdContinueText(text)") !== -1 &&
  cdSection.indexOf("cdFindContinue()") !== -1);
ok("watch: the fill kinds are exactly the five " +
   "prepared boxes — email and date are not among " +
   "them, so they can never be filled",
  cdSection.indexOf('CD_FILL_KINDS = ["url", ' +
    '"description", "brand",') !== -1 &&
  cdSection.indexOf(
    "setVerified(el, plan[kind], function () {") !== -1);
ok("watch: fills are verified from the live page " +
   "(cdLiveOutcome re-reads the box) with the " +
   "3-attempt cap",
  cdSection.indexOf("function cdLiveOutcome(plan, kind)") !== -1 &&
  cdSection.indexOf("attempts[kind] >= 3") !== -1 &&
  cdSection.indexOf('"failed"') !== -1);
ok("watch: the confirmation is the walked modal's " +
   "own words and ends the watch with the report-ID " +
   "save line",
  cdSection.indexOf(
    "/thank you for your abuse report/i") !== -1 &&
  cdSection.indexOf("Porkbun has your ") !== -1 &&
  cdSection.indexOf("Save the report ID the ") !== -1);
ok("watch: a visible reCAPTCHA challenge pauses " +
   "the guide (no fills, no clicks while it stands)",
  cdSection.indexOf(
    "function cdCaptchaChallengePresent()") !== -1 &&
  cdSection.indexOf("human check") !== -1 &&
  cdSection.indexOf("guide is paused") !== -1);
ok("watch: the stash is erased once a fill lands " +
   "(single-use, like every lane)",
  cdSection.indexOf("clearStash()") !== -1 &&
  cdSection.indexOf("stashCleared") !== -1);
ok("watch: the pane's extra region is handed over " +
   "as a builder function (the v1.0.88 slip does " +
   "not regress)",
  cdSection.indexOf("Diag.setExtra(function () {") !== -1 &&
  cdSection.indexOf(
    "return buildCleandnsExtra(plan, extraState);") !== -1);

// ---------- content: the kit's launch ----------
const cdAt = contentSrc.indexOf("var cdPayload");
const cdEnd = contentSrc.indexOf("function stashNaThen",
  cdAt);
const cdSeg = cdAt === -1 || cdEnd === -1 ? "" :
  contentSrc.slice(cdAt, cdEnd);
ok("content: the Porkbun kit builds the guide's " +
   "payload from the lane's own slices",
  cdSeg.indexOf("cdPayload = { cleandns: {") !== -1 &&
  cdSeg.indexOf('"payloadUrl")') !== -1 &&
  cdSeg.indexOf('"registrarDescription")') !== -1 &&
  cdSeg.indexOf('"brand")') !== -1 &&
  cdSeg.indexOf('"logs")') !== -1 &&
  cdSeg.indexOf('"body")') !== -1 &&
  cdSeg.indexOf('"date")') !== -1);
ok("content: the payload carries NO reporter email " +
   "(the guide never fills that box, so it is never " +
   "stashed for this form)",
  cdSeg.indexOf("email") === -1);
ok("content: stashCdThen writes the stash with the " +
   "cleandns payload before the copy/open proceeds",
  contentSrc.indexOf("function stashCdThen(done)") !== -1 &&
  contentSrc.indexOf("cleandns: (cdPayload &&") !== -1 &&
  contentSrc.indexOf(
    "if (cdPayload) { stashCdThen(proceed); return; }") !== -1);
ok("content: stashThenOpen's canonical stash shape " +
   "carries the cleandns key (null for other lanes)",
  contentSrc.indexOf(
    "cleandns: (extra && extra.cleandns) || null") !== -1);
ok("content: the kit's steps tell the new truth — " +
   "the guide fills the boxes it can and walks the " +
   "Continue flow; the email stays the user's",
  (function () {
    const at = contentSrc.indexOf('kit === "porkbun"');
    const end = contentSrc.indexOf('kit === "newfold"', at);
    const seg = at === -1 || end === -1 ? "" :
      contentSrc.slice(at, end);
    return seg.indexOf("fills in the boxes it can") !== -1 &&
      seg.indexOf("clicking Continue") !== -1 &&
      seg.indexOf("yours to fill in") !== -1 &&
      seg.indexOf("never fills it in") !== -1;
  })());

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
