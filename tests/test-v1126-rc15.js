// Spam Avenger for Gmail v1.0.131 (the 1.0.89-RC15
// package) — the grant machinery is DELETED and the
// all-sites access is declared at install again
// (queued-fixes.md item 15, Michael's ruling, Dec 8
// 2026).
//
// Since v1.0.100 the manifest carried https://*/* +
// http://*/* as OPTIONAL host permissions, behind an
// in-panel grant ask, a Suspended lanes group that
// held the checks the grant gated, a Permission
// checks results group that filed their outcomes, a
// grant page in the toolbar popup, and a background
// relay that carried the answer back. RC15 deletes
// ALL of it: the wildcards sit in host_permissions
// (declared at install, the pre-v1.0.100 shape), the
// website check runs with the trace chain on every
// panel, the redirect walk sits permanently in its
// Payload-section area and runs on its button plus
// the render-time catch, a website-check finding
// stands as a finding note in Blocked lanes, and a
// clean check is silent — no receipt anywhere.
//
// Coverage: identity (1.0.131 / RC20.89, the driven
// header); the manifest's permission shape (wildcards
// declared, no optional hosts, the narrow list intact
// ahead of them); absence pins for every deleted
// mechanism across content.js, background.js,
// lib/demand.js, popup.html and panel.css; the
// checks-run wiring (the trace chain calls the lane
// gating directly; the walk click runs the walk; the
// render-time catch is unconditional); the walk's
// permanent seat (exactly one append); the finding's
// Blocked-lanes seat (first-pass gate notes; the lib
// receipt functions are gone); PRIVACY.md's two
// halves plus the no-PII statement (item 15(4) with
// ADDENDUM 2).
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const bgSrc = fs.readFileSync(
  path.join(ROOT, "background.js"), "utf8");
const demandSrc = fs.readFileSync(
  path.join(ROOT, "lib", "demand.js"), "utf8");
const popupSrc = fs.readFileSync(
  path.join(ROOT, "popup.html"), "utf8");
const cssSrc = fs.readFileSync(
  path.join(ROOT, "panel.css"), "utf8");
const privacySrc = fs.readFileSync(
  path.join(ROOT, "PRIVACY.md"), "utf8");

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
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const sb = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"), sb);
  ok("drive: the header composes name + RC15.89 tag " +
    "(this file's own RC15-era example values; " +
    "the internal version absent)",
    sb.saHeaderText("RC15.89", "1.0.126") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC15.89" &&
    sb.saHeaderText("RC15.89", "1.0.126")
      .indexOf("1.0.126") === -1);
})();

// ---------- the manifest's permission shape ----------
ok("manifest: the two all-sites wildcards are DECLARED " +
  "in host_permissions, appended after the narrow list",
  manifest.host_permissions.length === 22 &&
  manifest.host_permissions[20] === "https://*/*" &&
  manifest.host_permissions[21] === "http://*/*");
ok("manifest: NO optional_host_permissions remain",
  manifest.optional_host_permissions === undefined);
ok("manifest: the narrow list is intact ahead of the " +
  "wildcards (mail.google.com first, cleandns last)",
  manifest.host_permissions[0] ===
    "https://mail.google.com/*" &&
  manifest.host_permissions[19] ===
    "https://abuse.cleandns.space/*");
ok("manifest: permissions stays storage-only",
  JSON.stringify(manifest.permissions) ===
    JSON.stringify(["storage"]));

// ---------- absence: content.js ----------
ok("content: the grant ask is deleted (builder, box, " +
  "button, labels, note copy)",
  contentSrc.indexOf("ensureGrantAsk") === -1 &&
  contentSrc.indexOf("sf-grant-ask") === -1 &&
  contentSrc.indexOf("sf-perm-box") === -1 &&
  contentSrc.indexOf("Grant Spam Avenger permission") === -1 &&
  contentSrc.indexOf(
    "Two checks need your permission.") === -1);
ok("content: the Suspended lanes group and its " +
  "collector are deleted",
  contentSrc.indexOf("sf-suspended-group") === -1 &&
  contentSrc.indexOf("renderSuspendedGroup") === -1 &&
  contentSrc.indexOf("addSuspendedItem") === -1 &&
  contentSrc.indexOf("removeSuspendedItem") === -1 &&
  contentSrc.indexOf("suspendedGroupLive") === -1);
ok("content: the Permission checks results group is " +
  "deleted (state, notes, outcome recorder, receipt)",
  contentSrc.indexOf("Permission checks") === -1 &&
  contentSrc.indexOf("permWebsiteNote") === -1 &&
  contentSrc.indexOf("permWalkNote") === -1 &&
  contentSrc.indexOf("noteWalkOutcome") === -1 &&
  contentSrc.indexOf("addWebsiteCheckDone") === -1 &&
  contentSrc.indexOf("sf-probe-done") === -1 &&
  contentSrc.indexOf("sf-walk-done") === -1);
ok("content: the grant hooks and flows are deleted " +
  "(access probe, gate, ask, registry, refresh, " +
  "focus re-check, message listener)",
  contentSrc.indexOf("saHostAccess") === -1 &&
  contentSrc.indexOf("saWalkGate") === -1 &&
  contentSrc.indexOf("saAskHostAccess") === -1 &&
  contentSrc.indexOf("saOnHostGranted") === -1 &&
  contentSrc.indexOf("refreshAfterHostGrant") === -1 &&
  contentSrc.indexOf("saGrantFocusRecheck") === -1 &&
  contentSrc.indexOf("host-grant-result") === -1 &&
  contentSrc.indexOf("a.hostAccess") === -1);
ok("content: the walk's pointer lines and declined " +
  "copy are deleted",
  contentSrc.indexOf("sf-walk-perm-note") === -1 &&
  contentSrc.indexOf("Needs permission to visit") === -1 &&
  contentSrc.indexOf("Checks not run.") === -1 &&
  contentSrc.indexOf("pointToGrantAsk") === -1);
ok("content: the Blocked header has ONE line — the " +
  "permission variant and its perm-box gate are gone",
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 click for details"') !== -1 &&
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 one check needs your "') === -1 &&
  contentSrc.indexOf(" sf-perm-box ") === -1);

// ---------- absence: background.js ----------
ok("background: no permission message kinds remain " +
  "(perm-hosts, grant-hosts, grant-result)",
  bgSrc.indexOf("perm-hosts") === -1 &&
  bgSrc.indexOf("grant-hosts") === -1 &&
  bgSrc.indexOf("grant-result") === -1);
ok("background: no grant flow machinery remains " +
  "(contains check, flow state, grant page open)",
  bgSrc.indexOf("hostAccessContains") === -1 &&
  bgSrc.indexOf("grantFlow") === -1 &&
  bgSrc.indexOf("sa-grant=hosts") === -1 &&
  bgSrc.indexOf("HOST_ACCESS") === -1);

// ---------- absence: lib/demand.js + popup.html + panel.css ----------
ok("demand: the grant-page section is deleted " +
  "(origins, check, request, result relay, box, " +
  "page test, slimming, slot init)",
  demandSrc.indexOf("HOST_ACCESS_ORIGINS") === -1 &&
  demandSrc.indexOf("hostAccessGranted") === -1 &&
  demandSrc.indexOf("requestHostAccess") === -1 &&
  demandSrc.indexOf("buildHostGrantBox") === -1 &&
  demandSrc.indexOf("isGrantPage") === -1 &&
  demandSrc.indexOf("slimGrantPage") === -1 &&
  demandSrc.indexOf("initGrantSlot") === -1 &&
  demandSrc.indexOf("sa-grant=hosts") === -1);
ok("demand (driven): the module exports no host-access " +
  "machinery; the PID and Gmail-access exports stand",
  typeof SA === "object" &&
  (function () {
    const D = require(path.join(ROOT, "lib", "demand.js"));
    return typeof D.hostAccessGranted === "undefined" &&
      typeof D.requestHostAccess === "undefined" &&
      typeof D.HOST_ACCESS_ORIGINS === "undefined" &&
      typeof D.buildDemand === "function" &&
      typeof D.gmailAccessGranted === "function";
  })());
ok("popup: no grant slot, no main wrapper, no grant " +
  "styles — the ordinary popup stands alone",
  popupSrc.indexOf('id="sa-grant-slot"') === -1 &&
  popupSrc.indexOf('id="sa-popup-main"') === -1 &&
  popupSrc.indexOf(".sa-grant-box") === -1 &&
  popupSrc.indexOf('id="sa-details-slot"') !== -1);
ok("panel.css: the perm rule family and the suspended " +
  "and done-note rules are deleted; the walk area's " +
  "rule stands",
  cssSrc.indexOf(".sf-perm-box") === -1 &&
  cssSrc.indexOf(".sf-perm-note") === -1 &&
  cssSrc.indexOf(".sf-perm-line") === -1 &&
  cssSrc.indexOf(".sf-perm-btn") === -1 &&
  cssSrc.indexOf(".sf-suspended-group") === -1 &&
  cssSrc.indexOf(".sf-probe-done") === -1 &&
  cssSrc.indexOf(".sf-walk-area") !== -1);

// ---------- the checks-run wiring ----------
ok("wiring: the trace chain calls the lane gating " +
  "DIRECTLY — no access record, no ask, no receipt step",
  contentSrc.indexOf("return runLaneGating();") !== -1 &&
  contentSrc.indexOf("a.hostAccess = access;") === -1);
ok("wiring: the lane gating still probes the sender " +
  "and link sites (the check itself is untouched)",
  extractFn(contentSrc, "runLaneGating")
    .indexOf("saProbeSiteHost(") !== -1);
(function () {
  const at = contentSrc.indexOf(
    'walkBtn.addEventListener("click"');
  const slice = at === -1 ? "" :
    contentSrc.slice(at, at + 400);
  ok("wiring: the walk button runs the walk directly " +
    "(no gate consulted, no pointer)",
    slice.indexOf("runWalk();") !== -1 &&
    slice.indexOf("saWalkGate") === -1 &&
    slice.indexOf("pointToGrantAsk") === -1);
})();
ok("wiring: the render-time catch is unconditional " +
  "(the RC13 catch with no grant condition)",
  contentSrc.indexOf("if (!walkRan) {") !== -1 &&
  contentSrc.indexOf("var walkRan = false;") !== -1 &&
  contentSrc.indexOf("hostRecheckDone") === -1);

// ---------- the walk's permanent seat ----------
ok("walk: the area is appended to the payload section " +
  "from exactly ONE place — its permanent seat",
  count(contentSrc, "w.appendChild(walkArea);") === 1,
  "got " + count(contentSrc, "w.appendChild(walkArea);"));
ok("walk: no suspension or move-home exists — the " +
  "area is never detached",
  contentSrc.indexOf("suspendWalkArea") === -1 &&
  contentSrc.indexOf("moveWalkHome") === -1);

// ---------- the finding's Blocked-lanes seat ----------
ok("finding: the domain trace sections file their " +
  "gate notes into Blocked lanes on the first pass",
  extractFn(contentSrc, "renderDomainTraceSections")
    .indexOf("placeGateNote(") !== -1 &&
  contentSrc.indexOf("addBlockedNote(n)") !== -1);
ok("finding: the lib's verdict machinery stands " +
  "(the probe classifier, the forgery warning, the " +
  "explanation strings the gate notes carry)",
  typeof SA.classifySiteProbe === "function" &&
  typeof SA.fromDomainForgeryWarning === "function" &&
  typeof SA.SPOOF_DOMAIN_EXPLANATION === "string" &&
  typeof SA.HOST_HIDDEN_EXPLANATION === "string");
ok("finding: the lib receipt functions are DELETED — " +
  "a clean check has nothing to file, anywhere",
  typeof SA.websiteCheckReceipt === "undefined" &&
  typeof SA.websiteCheckRunReceipt === "undefined");

// ---------- PRIVACY.md: the two halves + no PII ----------
ok("privacy: the permission is described as declared " +
  "at install — the optional wording is gone",
  privacySrc.indexOf("declared at install") !== -1 &&
  privacySrc.indexOf("optional, and asked for") === -1 &&
  privacySrc.indexOf("Last updated: December 8, 2026")
    !== -1);
ok("privacy: the POSITIVE half is itemized (RDAP, DNS, " +
  "the home-page fetch, the redirect follow)",
  privacySrc.indexOf("RDAP lookups") !== -1 &&
  privacySrc.indexOf("DNS lookups") !== -1 &&
  privacySrc.indexOf(
    "Fetching the sender domain's home page") !== -1 &&
  privacySrc.indexOf(
    "Following the message's own links through " +
    "their redirects") !== -1);
ok("privacy: the NEGATIVE half is explicit (no content " +
  "collection, no tracking, no other messages, " +
  "nothing sent anywhere else)",
  privacySrc.indexOf(
    "What the access is NOT used for") !== -1 &&
  privacySrc.indexOf(
    "does not collect, store, or send the content") !== -1 &&
  privacySrc.indexOf(
    "It does not track your browsing") !== -1 &&
  privacySrc.indexOf(
    "It does not touch your other messages") !== -1 &&
  privacySrc.indexOf(
    "Nothing fetched is sent anywhere else") !== -1);
ok("privacy: ADDENDUM 2 — no user email address or any " +
  "PII goes to the lookup services; the identifiers " +
  "sent are the spammer's",
  privacySrc.indexOf(
    "send your email address, your name") !== -1 &&
  privacySrc.indexOf(
    "identifiable information about you to any " +
    "lookup service") !== -1 &&
  privacySrc.indexOf(
    "**spammer's** identifiers, not yours") !== -1 &&
  privacySrc.indexOf(
    "the spam's own domain names") !== -1 &&
  privacySrc.indexOf("its sending IP address") !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
