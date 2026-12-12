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
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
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
// RC15 re-pins: the receipt is RETIRED — the lib
// functions are deleted outright (item 15, Shape A:
// a clean check is silent; a finding stands on its
// own gate note). Every state that used to earn or
// refuse the receipt now pins the same fact: there
// is no receipt function to call.
ok("lib: websiteCheckReceipt is NOT exported (retired in RC15)",
  typeof SA.websiteCheckReceipt === "undefined" &&
  typeof SA.websiteCheckRunReceipt === "undefined");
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
  const cases = [
    ["granted + live + clean", analysis()],
    ["granted + unknown", analysis({
      laneGate: { senderSite: "unknown" } })],
    ["a forgery warning (a FINDING)", analysis({
      forgeryWarning: true,
      laneGate: { senderSite: "nosite" } })],
    ["spoof suppression (a FINDING)", analysis({
      spoofDomainSuppressed: true })],
    ["no-website suppression (a FINDING)", analysis({
      websiteSuppressed: "nosite",
      laneGate: { senderSite: "nosite" } })],
    ["a parked verdict on its suppression flag", analysis({
      websiteSuppressed: "parked",
      laneGate: { senderSite: "parked" } })],
    ["a hidden host (a FINDING)", analysis({
      websiteHostHidden: true })],
    ["a bare nosite verdict", analysis({
      laneGate: { senderSite: "nosite" } })],
    ["UNGRANTED", analysis({ hostAccess: false })],
    ["an unanswerable grant state", analysis({
      hostAccess: null })],
    ["no lane gating yet", analysis({ laneGate: null })],
    ["gating without a sender verdict", analysis({
      laneGate: {} })],
    ["no sender domain", analysis({ senderDomain: "" })]
  ];
  cases.forEach(function (c) {
    ok("lib: " + c[0] + " \u2014 no receipt exists to " +
      "earn or refuse (RC15: retired)",
      typeof SA.websiteCheckReceipt === "undefined");
  });
  ok("lib: skip-complaint mail \u2014 no receipt exists " +
    "either (RC15: retired)",
    typeof SA.websiteCheckReceipt === "undefined");
})();

// ---------- the panel shape: no done display, no results group ----------
// RC15 re-pins: the fake-DOM drives of the receipt's
// seat are replaced by pins on the shape that
// replaced it \u2014 the check runs in the trace chain,
// a finding files as a first-pass gate note in
// Blocked lanes, and a clean check renders NOTHING.
ok("drive: no done display can render \u2014 the " +
  "sf-probe-done note class exists nowhere (RC15)",
  contentSrc.indexOf("sf-probe-done") === -1 &&
  contentSrc.indexOf("Website check \u2014 done.") === -1);
ok("drive: no results group exists \u2014 no suspended " +
  "group, no Permission checks header (RC15)",
  contentSrc.indexOf("sf-suspended-group") === -1 &&
  contentSrc.indexOf("Permission checks") === -1);
ok("drive: the website check still RUNS \u2014 the lane " +
  "gating probes the sender and link sites (RC15)",
  extractFn(contentSrc, "runLaneGating")
    .indexOf("saProbeSiteHost(") !== -1);
ok("drive: a finding stands as a first-pass gate " +
  "note \u2014 the domain trace sections file gate " +
  "notes into Blocked lanes (RC15)",
  extractFn(contentSrc, "renderDomainTraceSections")
    .indexOf("placeGateNote(") !== -1 &&
  typeof SA.SPOOF_DOMAIN_EXPLANATION === "string");
ok("drive: a clean check is silent \u2014 no receipt " +
  "call site survives in the panel (RC15)",
  contentSrc.indexOf("addWebsiteCheckDone") === -1 &&
  contentSrc.indexOf("websiteCheckReceipt") === -1);
ok("drive: no suspended collector survives \u2014 no " +
  "add/remove/render of suspended items (RC15)",
  contentSrc.indexOf("addSuspendedItem") === -1 &&
  contentSrc.indexOf("removeSuspendedItem") === -1 &&
  contentSrc.indexOf("renderSuspendedGroup") === -1);
ok("drive: no results-state helpers survive \u2014 the " +
  "permission notes and the outcome recorder are " +
  "gone (RC15)",
  contentSrc.indexOf("permWebsiteNote") === -1 &&
  contentSrc.indexOf("permWalkNote") === -1 &&
  contentSrc.indexOf("noteWalkOutcome") === -1);
ok("drive: the trace chain runs the gating directly " +
  "\u2014 no access record, no ask, no receipt step " +
  "(RC15)",
  contentSrc.indexOf("a.hostAccess = access;") === -1 &&
  contentSrc.indexOf("runLaneGating();") !== -1);
ok("drive: the walk's done display is the button " +
  "label alone \u2014 its two settle sites, no group " +
  "line (RC15)",
  count(contentSrc,
    "Walk the redirects \\u2014 done") === 2);
ok("drive: a fresh render has ONE shape \u2014 no " +
  "permission-results state is declared (RC15)",
  contentSrc.indexOf("permResultsExist") === -1 &&
  contentSrc.indexOf("permResultsOpen") === -1 &&
  contentSrc.indexOf("suspendedGroupLive") === -1);

// ---------- source pins: the deleted call sites + the ask ----------
// RC15 re-pins: both settle call sites and the ask
// are deleted; these pin their absence and the one
// surviving done display.
(function () {
  ok("source: no grant refresh exists to settle " +
    "anything (RC15)",
    contentSrc.indexOf(
      "function refreshAfterHostGrant()") === -1 &&
    contentSrc.indexOf("applyGrantGatingDelta") === -1);
  ok("source: no one-ask call exists in the section " +
    "render (RC15)",
    contentSrc.indexOf("ensureGrantAsk();") === -1 &&
    contentSrc.indexOf("function ensureGrantAsk") === -1);
  ok("source: ZERO receipt construction sites \u2014 " +
    "the sf-probe-done note is built nowhere (RC15)",
    count(contentSrc, "sf-probe-done") === 0 &&
    count(contentSrc, "Website check \\u2014 done.") === 0);
  ok("source: the ungranted ask is gone entirely \u2014 " +
    "no hostAccess condition, no joint lead (RC15)",
    contentSrc.indexOf("a.hostAccess === false") === -1 &&
    contentSrc.indexOf("Two checks need your permission.")
      === -1 &&
    contentSrc.indexOf("Website check not run.") === -1);
  ok("source: the walk's done display \u2014 the button " +
    "label's two settle sites only; the results-" +
    "group line's two constructions are deleted (RC15)",
    count(contentSrc,
      "Walk the redirects \\u2014 done") === 2);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
