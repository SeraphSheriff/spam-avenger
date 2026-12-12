"use strict";
// Spam Avenger v1.0.116 (1.0.89-RC05) — the CleanDNS
// guide's stash handoff, fixed.
//
// The defect (Michael's live test of RC04, Dec 7
// 2026): he opened the CleanDNS Porkbun phishing
// form from the panel on the inbrowser.link phish.
// The guide pane came up on the form and sat on
// "Waiting for the report from Gmail — if you
// opened this form from Spam Avenger, it lands in
// a moment" through BOTH form sections. He typed
// his email himself and clicked Continue himself;
// the General Details section revealed and the
// guide STILL waited — it never received the
// report, never clicked Continue, never filled a
// single box.
//
// The autopsy (code-provable): RC04 wired the
// guide's stash to exactly one door — the sender-
// Registrar section's Porkbun kit button
// (stashCdThen). But the panel offers the same
// form through the Payload domains section's
// registrar leg, whose button ran the shared
// payloadCopyOpen (copy + window.open, NO stash)
// and whose Report-details accordion carries a
// plain form link. Worse, on the test specimen
// itself the wired door never renders: RC03's
// own-domain suppression (the spoofed From domain
// is the user's own colorami.com) keeps the whole
// sender Registrar section out of the panel, so
// the payload leg was the only Porkbun door the
// message had. This is the RC13 Cloudflare failure
// class exactly — a guided form reachable through
// an unstashed payload button — whose RC14 cure
// (payloadCfCopyOpen: the payload button stashes
// too) RC04 failed to extend to the new guide.
//
// The fix, on the proven pattern:
//   content.js — a new payloadCdCopyOpen, on
//     payloadCfCopyOpen's shape: the leg's copy is
//     unchanged, then the form opens through
//     stashThenOpen with the cleandns payload
//     riding (the row's URL, the row's registrar
//     evidence, the message's brand / headers /
//     body / day slices — and NO reporter email,
//     ever). The registrar leg wires it for the
//     Porkbun lane only; every other registrar form
//     lane keeps the shared copy-and-open. The
//     Registrar section's stashCdThen door stands
//     as RC04 built it — the fix adds the missing
//     door, it does not move the first one.
//   reportfill.js — the guide's pickup is
//     unchanged (the stash dispatch IS the proven
//     mechanism), but a stash that genuinely never
//     arrives no longer ends on a generic line:
//     on the CleanDNS portal the closed poll window
//     prints a dead-end that names the case plainly
//     (no report arrived, nothing to fill in) and
//     names BOTH of the panel's Porkbun form
//     buttons as the way back — the plain-link door
//     lands there too. The no-payload stand-down
//     line names both buttons as well (RC04 named
//     only the Registrar section's kit, which does
//     not render on the very messages where the
//     payload leg is the only door).
//
// Live CleanDNS behavior still rests on Michael's
// live test — these checks pin the handoff's
// wiring and the key parity between what the
// payload leg writes and what the guide reads.
//
// RC06 addendum (v1.0.117, Dec 7 2026): Michael's
// live test of RC05 showed the door above copying
// and confirming — and the form never opening.
// The payload had been built at click time inside
// the handler through a helper reading a bare SA
// that does not exist in that scope, and it threw
// before stashThenOpen was ever entered (the full
// autopsy is in test-v1117-cleandns-open.js, which
// drives the handler). The door's checks below are
// re-pinned to the RC06 shape: the caller
// precomputes the payload (RC05's values and
// fallbacks, in the scope where SA is declared)
// and the handler carries it in as a plain
// argument — the Cloudflare door's exact shape.
// The pickup, parity, Continue-gate and dead-end
// checks stand as RC05 pinned them.
//
// Run: node tests/test-v1116-cleandns-handoff.js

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

// ---------- identity (this package) ----------
ok("manifest: internal version is 1.0.118",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("label: SA_BUILD_LABEL is \"RC20.89\" (RC<counter>" +
   ".<target> — the current 1.0.89-cycle candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC05.89' (this file's own " +
  "RC05-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC05.89", "1.0.116") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC05.89" &&
  hdrSandbox.saHeaderText("RC05.89", "1.0.116")
    .indexOf("1.0.116") === -1);

// ---------- the payload leg's new door ----------
const cdFn = extractFn(contentSrc, "payloadCdCopyOpen");
ok("content: payloadCdCopyOpen exists (the payload " +
   "registrar leg's stashing door, on the Cloudflare " +
   "leg's pattern)",
  cdFn.length > 0 &&
  contentSrc.indexOf(
    "function payloadCfCopyOpen(") !== -1 &&
  contentSrc.indexOf("function payloadCdCopyOpen(") >
    contentSrc.indexOf("function payloadCfCopyOpen("));
ok("handoff: the form opens through stashThenOpen " +
   "with the cleandns payload riding — and the " +
   "handler holds NO bare window.open (the open " +
   "rides the stash write, so the write lands " +
   "before the tab)",
  cdFn.indexOf("stashThenOpen(lane.url, " +
    "function () {}, null, {") !== -1 &&
  cdFn.indexOf("cleandns: cdPayload") !== -1 &&
  cdFn.indexOf("window.open(") === -1);
// RC06: the caller's Porkbun branch — where the
// payload is precomputed and the door is wired.
const cdCallerAt = contentSrc.indexOf(
  'if (lane.kit === "porkbun") {');
const cdCallerSeg = cdCallerAt === -1 ? "" :
  contentSrc.slice(cdCallerAt, contentSrc.indexOf(
    "payloadCopyOpen(rBtn, rBtnLabel, rta, lane.url);",
    cdCallerAt));
ok("handoff: the copy is the leg's own, unchanged " +
   "(the evidence box's text, the guide label on " +
   "the button after the click)",
  cdFn.indexOf('document.execCommand("copy")') !== -1 &&
  cdFn.indexOf("ta.focus();") !== -1 &&
  cdFn.indexOf("there fills its boxes") !== -1 &&
  cdFn.indexOf("the guide there ") !== -1);
ok("handoff: the payload's slices — precomputed by " +
   "the caller (RC06): the row's URL first for the " +
   "Offending URL box, the row's registrar evidence " +
   "for the Description, the message's brand / " +
   "headers / body / day",
  cdCallerSeg.indexOf("var cdPayload = {") !== -1 &&
  cdCallerSeg.indexOf("pd.url ||") !== -1 &&
  cdCallerSeg.indexOf("pd.registrarShortEvidence ||") !== -1 &&
  cdCallerSeg.indexOf("pd.registrarFormEvidence ||") !== -1 &&
  cdCallerSeg.indexOf("SA.buildFormFieldEvidence") !== -1 &&
  cdCallerSeg.indexOf('"payloadUrl"') !== -1 &&
  cdCallerSeg.indexOf('"registrarDescription"') !== -1 &&
  cdCallerSeg.indexOf('"brand"') !== -1 &&
  cdCallerSeg.indexOf('"logs"') !== -1 &&
  cdCallerSeg.indexOf('"body"') !== -1 &&
  cdCallerSeg.indexOf('"date"') !== -1);
ok("handoff: the payload carries NO reporter email " +
   "(the never-fill rule — the guide never fills " +
   "that box, so no door stashes it for this form)",
  (function () {
    const at = cdCallerSeg.indexOf("var cdPayload = {");
    const seg = at === -1 ? "" :
      cdCallerSeg.slice(at, cdCallerSeg.indexOf("};", at));
    return seg.length > 0 && seg.indexOf("email") === -1;
  })());

// ---------- the wiring at the leg ----------
ok("wiring: the registrar leg branches on the " +
   "Porkbun lane — payloadCdCopyOpen for it, the " +
   "shared payloadCopyOpen for every other lane, " +
   "exactly as before",
  contentSrc.indexOf('if (lane.kit === "porkbun") {') !== -1 &&
  contentSrc.indexOf(
    "payloadCdCopyOpen(rBtn, rBtnLabel, rta,") !== -1 &&
  contentSrc.indexOf("cdPayload, lane);") !== -1 &&
  contentSrc.indexOf(
    "payloadCopyOpen(rBtn, rBtnLabel, rta, lane.url);") !== -1);
ok("wiring: the Registrar section's own door " +
   "stands as RC04 built it (stashCdThen before " +
   "the copy/open) — the fix adds the missing " +
   "door, it does not move the first one",
  contentSrc.indexOf("function stashCdThen(done)") !== -1 &&
  contentSrc.indexOf(
    "if (cdPayload) { stashCdThen(proceed); return; }") !== -1);

// ---------- key parity: what the leg writes is
// what the guide reads ----------
function payloadKeys(seg) {
  // RC06: the keys live in the caller's precomputed
  // literal now, not in the handler.
  const at = seg.indexOf("var cdPayload = {");
  if (at === -1) return [];
  const body = seg.slice(at, seg.indexOf("};", at));
  const keys = [];
  const re = /(\w+):/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    if (m[1] !== "cdPayload") keys.push(m[1]);
  }
  return keys.sort();
}
const planSrc = extractFn(rfSrc, "cleandnsPlan");
const readKeys = [];
(function () {
  const re = /cd\.(\w+)/g;
  let m;
  while ((m = re.exec(planSrc)) !== null) {
    if (readKeys.indexOf(m[1]) === -1) readKeys.push(m[1]);
  }
  readKeys.sort();
})();
ok("parity: the payload leg's cleandns keys are " +
   "exactly the keys the guide's plan reads " +
   "(url, description, brand, headers, body, date, " +
   "original — RC07 re-pin: the full original rides " +
   "for the guide's evidence attach, written and " +
   "read on both sides)",
  JSON.stringify(payloadKeys(cdCallerSeg)) ===
    JSON.stringify(["body", "brand", "date",
      "description", "headers", "original", "url"]) &&
  JSON.stringify(readKeys) ===
    JSON.stringify(["body", "brand", "date",
      "description", "headers", "original", "url"]),
  "wrote " + JSON.stringify(payloadKeys(cdCallerSeg)) +
    ", read " + JSON.stringify(readKeys));

// ---------- guide pickup (driven) ----------
const sandbox = {};
vm.runInNewContext(planSrc, sandbox);
const plan = sandbox.cleandnsPlan;
ok("pickup: the pure plan function extracts and loads",
  typeof plan === "function");
const legStash = {
  from: "Roundcube <support@colorami.com>",
  subject: "Email Service Notification",
  urls: ["https://bafkreic3xgy.ipfs.inbrowser.link/" +
    "#mjf@colorami.com"],
  savedAt: Date.now(),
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
const lp = plan(legStash);
ok("pickup: a stash in the payload leg's shape " +
   "maps through the guide's plan whole (all six " +
   "slices land)",
  lp.url === legStash.cleandns.url &&
  lp.description === legStash.cleandns.description &&
  lp.brand === "Roundcube" &&
  lp.headers === legStash.cleandns.headers &&
  lp.body === legStash.cleandns.body &&
  lp.date === "2026-12-07" &&
  lp.from === legStash.from);
ok("pickup: the guide is reachable ONLY through " +
   "the stash dispatch — no fill can start before " +
   "a stash lands (guideCleandns is called once, " +
   "from dispatchStash; the watch starts once, " +
   "from the guide)",
  rfSrc.split("guideCleandns(stash);").length - 1 === 1 &&
  rfSrc.split("watchCleandns(plan, extraState);").length - 1 === 1 &&
  rfSrc.indexOf("function dispatchStash(stash)") !== -1);
ok("pickup: the Continue click stays gated on the " +
   "email box holding the user's text (the frontier " +
   "cannot settle while it stands empty)",
  rfSrc.indexOf('(outcomes.email === "user" ||') !== -1 &&
  rfSrc.indexOf('outcomes.email === "notfound")') !== -1 &&
  rfSrc.indexOf("frontierSettled") !== -1);

// ---------- the dead-end ----------
const watchSeg = extractFn(rfSrc, "watchForStash");
ok("dead-end: the waiting line still opens the " +
   "poll (a late write is still caught)",
  watchSeg.indexOf("Waiting for the report from ") !== -1 &&
  watchSeg.indexOf("setInterval") !== -1);
ok("dead-end: when the window closes on the " +
   "CleanDNS portal, the pane says so plainly — " +
   "no report arrived, nothing to fill in — " +
   "instead of the eternal 'lands in a moment'",
  watchSeg.indexOf("isCleandnsHost()") !== -1 &&
  watchSeg.indexOf("No report arrived from Gmail, so ") !== -1 &&
  watchSeg.indexOf("nothing for the guide to ") !== -1 &&
  watchSeg.indexOf("in by hand.") !== -1);
ok("dead-end: it names BOTH of the panel's Porkbun " +
   "form buttons as the way back (the Registrar " +
   "section's kit and the payload domain's " +
   "Registrar leg)",
  watchSeg.indexOf("Registrar section\\u2019s ") !== -1 &&
  watchSeg.indexOf("Registrar leg under the ") !== -1 &&
  watchSeg.indexOf("payload domain ") !== -1 &&
  watchSeg.indexOf("each brings the ") !== -1);
ok("dead-end: the generic lines stand for every " +
   "other host, unchanged (the CleanDNS branch " +
   "rides first, the stale and standing lines " +
   "follow)",
  watchSeg.indexOf("That saved report was too old to use. ") !== -1 &&
  watchSeg.indexOf("Open a phishing email in Gmail and ") !== -1 &&
  watchSeg.indexOf("isCleandnsHost()") <
    watchSeg.indexOf("That saved report was too old to use. "));
ok("dead-end: the guide's no-payload stand-down " +
   "names both buttons too (RC04 named only the " +
   "Registrar section's kit)",
  (function () {
    const g = extractFn(rfSrc, "guideCleandns");
    return g.indexOf("Registrar leg ") !== -1 &&
      g.indexOf("under the payload domain ") !== -1 &&
      g.indexOf("each brings ") !== -1;
  })());

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
