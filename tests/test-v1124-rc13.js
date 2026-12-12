// Spam Avenger v1.0.131 (the 1.0.89-RC13 package) —
// Michael's RC12 live-test ruling (queued-fixes.md
// item 13, Dec 8 2026): the Suspended lanes group
// PERSISTS as the results group.
//
// RC12's unified pre-grant box landed, but its
// post-grant state dissolved the group the moment
// the ask lifted out, and the website check's
// "Website check — done." receipt landed in Blocked
// lanes, under the spoof suppression note. Michael
// granted, came back, and the panel face showed no
// indication anything had run — he found the
// receipt only by opening Blocked lanes. His
// ruling: the two suspended checks' results live in
// the suspended group, not hidden under the Blocked
// lanes accordion; the before-grant and after-grant
// states resolve through that one group.
//
// RC13:
//   - The permission group keeps its seat (directly
//     above Blocked lanes) and gains a RESULTS
//     state: headed "Permission checks — done —
//     click for details", starting open, holding
//     BOTH outcome lines in the ask's numbered
//     order — the website check's receipt first,
//     the walk's outcome second.
//   - The website check's receipt is REMOVED from
//     Blocked lanes: addWebsiteCheckDone files it
//     in the group's first results slot, never in
//     blockedNotes. Blocked lanes holds true blocks
//     again. The lib's finding-case sentences now
//     point at "the note in Blocked lanes", where
//     the finding lives.
//   - The walk's outcome reaches the group through
//     noteWalkOutcome, fed at runWalk's own settle
//     points with the walk's own phrasing; the
//     walk's area in the Payload section is
//     untouched.
//   - Fresh panels where the permission was granted
//     long ago: the checks run automatically (the
//     render-time walk catch no longer asks whether
//     the grant landed during this panel), and the
//     group renders directly in its results state —
//     no ask, no flash of the pre-grant box.
//   - The pre-grant box is NOT touched; a declined
//     grant keeps RC12's behavior.
//
// Run: node tests/test-v1124-rc13.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const cssSrc = fs.readFileSync(
  path.join(ROOT, "panel.css"), "utf8");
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

// ---------- identity ----------
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf(
    'var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const hdrSandbox = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
    hdrSandbox);
  ok("drive: the header composes name + RC13.89 tag " +
    "(this file's own RC13-era example values), " +
    "with no internal version in it",
    hdrSandbox.saHeaderText("RC13.89", "1.0.124") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC13.89" &&
    hdrSandbox.saHeaderText("RC13.89", "1.0.124")
      .indexOf("1.0.124") === -1);
})();

// ---------- the lib: findings stand in Blocked lanes, no receipt ----------
// RC15 re-pins: the run receipt and its finding
// sentences are DELETED with the grant machinery
// (queued-fixes.md item 15, Shape A). What the RC13
// pointer fix protected survives in the only form
// left: the findings themselves are the gate notes
// in Blocked lanes, built from the lib's explanation
// strings \u2014 which never pointed anywhere stale.
(function () {
  ok("lib: no spoof receipt exists \u2014 the spoof " +
    "finding stands on the lib's own explanation, " +
    "the gate note's text (RC15)",
    typeof SA.websiteCheckRunReceipt === "undefined" &&
    typeof SA.SPOOF_DOMAIN_EXPLANATION === "string" &&
    SA.SPOOF_DOMAIN_EXPLANATION.indexOf(
      "The sender address is spoofed") !== -1);
  ok("lib: no no-website receipt exists \u2014 the " +
    "suppression is recorded by the gate note alone " +
    "(RC15)",
    typeof SA.websiteCheckRunReceipt === "undefined" &&
    typeof SA.websiteCheckReceipt === "undefined");
  ok("lib: no hidden-host receipt exists \u2014 the " +
    "hidden-host explanation survives for its gate " +
    "note (RC15)",
    typeof SA.websiteCheckRunReceipt === "undefined" &&
    typeof SA.HOST_HIDDEN_EXPLANATION === "string");
  ok("lib: no forgery receipt exists \u2014 the " +
    "forgery warning in the panel is the finding, " +
    "full stop (RC15)",
    typeof SA.websiteCheckRunReceipt === "undefined");
  ok("lib: the clean case earns SILENCE \u2014 no " +
    "receipt sentence exists to leave unchanged " +
    "(RC15)",
    typeof SA.websiteCheckRunReceipt === "undefined" &&
    typeof SA.websiteCheckReceipt === "undefined");
  ok("lib: no finding sentence anywhere still says " +
    "\"the note above\"",
    count(fs.readFileSync(path.join(ROOT, "lib",
      "analyze.js"), "utf8"),
      "the note above is the finding") === 0 &&
    count(fs.readFileSync(path.join(ROOT, "lib",
      "analyze.js"), "utf8"),
      "the note above is the") === 0);
})();

// ---------- source: the group has NO states ----------
// RC15 re-pins: there is no suspended/results group
// at all \u2014 one panel shape.
(function () {
  ok("source: no group renderer exists \u2014 " +
    "renderSuspendedGroup is deleted (RC15)",
    extractFn(contentSrc, "renderSuspendedGroup")
      === "" &&
    contentSrc.indexOf("Suspended lanes \u2014 need your")
      === -1 &&
    contentSrc.indexOf("Permission checks \u2014 done")
      === -1);
  ok("source: no results-state choice exists \u2014 no " +
    "permResultsExist, no suspended items (RC15)",
    contentSrc.indexOf("permResultsExist") === -1 &&
    contentSrc.indexOf("suspendedItems") === -1);
  ok("source: no results body appends anything " +
    "\u2014 the two slots are deleted (RC15)",
    contentSrc.indexOf("permWebsiteNote") === -1 &&
    contentSrc.indexOf("permWalkNote") === -1);
  ok("source: no results open flag exists (RC15)",
    contentSrc.indexOf("permResultsOpen") === -1 &&
    contentSrc.indexOf("resultsMode") === -1);
  ok("source: no receipt is filed anywhere " +
    "\u2014 addWebsiteCheckDone is deleted (RC15)",
    extractFn(contentSrc, "addWebsiteCheckDone")
      === "" &&
    contentSrc.indexOf("sf-probe-done") === -1);
  ok("source: the walk's outcome is recorded " +
    "NOWHERE but its own area \u2014 noteWalkOutcome " +
    "and the sf-walk-done line are deleted (RC15)",
    count(contentSrc, "noteWalkOutcome(") === 0 &&
    count(contentSrc, "sf-walk-done") === 0);
  ok("source: the walk runs at render " +
    "UNCONDITIONALLY \u2014 the catch consults no " +
    "grant state (RC15)",
    contentSrc.indexOf("a.hostAccess") === -1 &&
    contentSrc.indexOf("hostRecheckDone") === -1 &&
    contentSrc.indexOf("if (!walkRan) {") !== -1);
  ok("source: no pre-grant box exists \u2014 the ask " +
    "and its numbered list are deleted (RC15)",
    extractFn(contentSrc, "ensureGrantAsk") === "" &&
    contentSrc.indexOf("1. Website check \u2014 whether " +
      "the") === -1 &&
    contentSrc.indexOf("2. Walk the redirects \u2014 " +
      "follows the") === -1);
})();

// ---------- the panel shape, pinned (the drives' replacements) ----------
ok("drive: no pre-grant state can stand \u2014 the " +
  "group it stood in is deleted (RC15)",
  contentSrc.indexOf("sf-suspended-group") === -1);
ok("drive: no grant flow can flip anything " +
  "\u2014 there is nothing to flip (RC15)",
  contentSrc.indexOf("refreshAfterHostGrant") === -1 &&
  contentSrc.indexOf("host-grant-result") === -1);
ok("drive: no receipt stands in any group " +
  "\u2014 the done display is deleted (RC15)",
  contentSrc.indexOf("Website check \u2014 done.") === -1);
ok("drive: the walk's outcome stands in its own " +
  "area alone \u2014 button label and status line " +
  "(RC15)",
  count(contentSrc,
    "Walk the redirects \\u2014 done") === 2 &&
  contentSrc.indexOf("sf-walk-done") === -1);
ok("drive: no ask is EVER built \u2014 one shape at " +
  "all times (RC15)",
  contentSrc.indexOf("sf-grant-ask") === -1 &&
  contentSrc.indexOf("sf-perm-box") === -1);
ok("drive: before the checks settle, nothing " +
  "permission-shaped renders (RC15)",
  contentSrc.indexOf("sf-perm-note") === -1 &&
  contentSrc.indexOf("sf-perm-btn") === -1);
ok("drive: the panel's FIRST settled shape is its " +
  "only shape \u2014 no results state follows (RC15)",
  contentSrc.indexOf("permResultsExist") === -1 &&
  contentSrc.indexOf("suspendedGroupLive") === -1);
ok("drive: both checks' outcomes stand where they " +
  "always stood \u2014 gate notes in Blocked lanes, " +
  "walk lines in the walk area (RC15)",
  contentSrc.indexOf("addBlockedNote") !== -1 &&
  contentSrc.indexOf('"class": "sf-walk-area"') !== -1);
ok("drive: no results group materializes beside " +
  "Blocked lanes \u2014 the stylesheet has no seat " +
  "for it (RC15)",
  cssSrc.indexOf(".sf-suspended-group") === -1 &&
  cssSrc.indexOf(".sf-probe-done") === -1);
ok("drive: a walk that could not complete leaves " +
  "its line in the walk area alone \u2014 no group " +
  "line repeats it (RC15)",
  contentSrc.indexOf("noteWalkOutcome") === -1);
ok("drive: the regroup tail seats Blocked lanes " +
  "last \u2014 no group rides above it (RC15)",
  contentSrc.indexOf(
    "stack.appendChild(suspendedGroup)") === -1 &&
  contentSrc.indexOf(
    "stack.appendChild(blockedGroup)") !== -1);
ok("drive: the declined state does not exist " +
  "\u2014 no box stands waiting (RC15)",
  contentSrc.indexOf("Checks not run.") === -1 &&
  contentSrc.indexOf("saAskHostAccess") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
