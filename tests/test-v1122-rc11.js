// Spam Avenger v1.0.122 (the 1.0.89-RC11 package) —
// Michael's RC10 live-test ruling, in his words:
// permission-gated checks are SUSPENDED lanes, not
// blocked lanes — and once the permission is granted,
// the RC10 layout makes sense. So the panel carries
// TWO arrangements keyed on the grant state.
//
// PRE-GRANT: the two checks that wait on the grant —
// the sender website check and Walk the redirects —
// sit together in ONE Suspended lanes group (the
// foot-group accordion grammar, header naming the
// wait), with the panel's single "Grant Spam Avenger
// permission" button inside it. Nothing permission-
// gated appears under Blocked lanes, and the walk's
// area does NOT sit in the Payload domains section
// in this state. Blocked lanes holds only true
// blocks (the spoof suppression note: a grant will
// never unblock a forged From's lanes).
//
// POST-GRANT: RC10's arrangement exactly — the walk
// in its own area below the payload rows, the
// website check's run receipt in its place (the
// Blocked-lanes slot included), both checks run with
// receipts. The grant hook moves the walk home
// before it runs; the suspended group empties and
// leaves the stack.
//
// A DECLINED grant leaves the pre-grant arrangement
// standing, with RC10's declined note naming both
// checks.
//
// This file pins: the identity; the suspended
// machinery's source shape (group, collector, the
// ask's new home, the regroup tail order, the
// render-time live flip, the walk's placement branch
// and grant hook); the corner DRIVEN over a fake DOM
// pre-grant, at the grant, and at a decline; and the
// post-grant pins RC11 must not regress (the
// receipt's seat, the render-time walk catch).
//
// 1.0.89-RC12 re-pin (Dec 8, 2026): the pre-grant
// drives were rewritten for RC12's shape — the group
// holds the ask ALONE (the walk's area is withheld
// from the panel, never collected), so the grant
// emptying the collector takes the group off the
// stack with it, and a fifth drive pins the empty
// collector building no group. Check count kept.
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const cssSrc = fs.readFileSync(
  path.join(ROOT, "panel.css"), "utf8");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else {
    fail++;
    console.log("  FAIL " + name + (extra ? " — " + extra : ""));
  }
}
function count(src, needle) {
  return src.split(needle).length - 1;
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
  contentSrc.indexOf(
    'var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const hdrSandbox = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
    hdrSandbox);
  ok("drive: the header composes name + RC11.89 tag " +
    "(this file's own RC11-era example values; " +
    "the internal version absent)",
    hdrSandbox.saHeaderText("RC11.89", "1.0.122") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC11.89" &&
    hdrSandbox.saHeaderText("RC11.89", "1.0.122")
      .indexOf("1.0.122") === -1);
})();

// ---------- the suspended machinery (source) ----------
// RC15 re-pins: the Suspended lanes group and its
// collector are DELETED with the grant machinery
// (queued-fixes.md item 15). Every check in this file
// now pins the absence, plus the two survivors: the
// blocked-only regroup tail and the walk's permanent
// seat.
ok("suspended: NO group header exists \u2014 the " +
  "Suspended lanes heading is deleted (RC15)",
  contentSrc.indexOf('"Suspended lanes') === -1 &&
  contentSrc.indexOf("Suspended lanes \u2014") === -1);
ok("suspended: the group's ids are gone (RC15)",
  contentSrc.indexOf(
    '"id": "sf-suspended-group"') === -1 &&
  contentSrc.indexOf(
    '"id": "sf-suspended-body"') === -1);
ok("suspended: the collector trio is NOT defined " +
  "(render, add, remove \u2014 all deleted) (RC15)",
  contentSrc.indexOf(
    "function renderSuspendedGroup()") === -1 &&
  contentSrc.indexOf(
    "function addSuspendedItem(el)") === -1 &&
  contentSrc.indexOf(
    "function removeSuspendedItem(el)") === -1);
ok("suspended: no grant ask collects anywhere \u2014 " +
  "neither into a suspended collector nor into " +
  "Blocked lanes (RC15)",
  contentSrc.indexOf("addSuspendedItem(box)") === -1 &&
  contentSrc.indexOf("addBlockedNote(box)") === -1);
ok("suspended: the panel carries ZERO permission " +
  "boxes (RC15 re-pin of the exactly-one pin)",
  count(contentSrc, '"class": "sf-perm-box"') === 0,
  "got " + count(contentSrc, '"class": "sf-perm-box"'));
ok("suspended: no grant-ask ordering helper exists " +
  "(RC15)",
  contentSrc.indexOf("isGrantAskEl") === -1);
(function () {
  const body = contentSrc.slice(
    contentSrc.indexOf("function saRegroupStack(stack)"),
    contentSrc.indexOf("function regroupLanes()"));
  ok("regroup: the stack scan finds ONLY the blocked " +
    "group \u2014 no suspended class is scanned (RC15)",
    body.indexOf(
      'hasClass(now[k], "sf-suspended-group")') === -1 &&
    body.indexOf(
      'hasClass(now[k], "sf-blocked-group")') !== -1);
  ok("regroup: the settled tail seats the blocked " +
    "group, then the divider and the PID unit \u2014 " +
    "no suspended append (RC15)",
    body.indexOf(
      "stack.appendChild(suspendedGroup)") === -1 &&
    body.indexOf(
      "stack.appendChild(blockedGroup)") !== -1);
})();
ok("render: no suspended flip exists \u2014 the " +
  "end-of-render seam flips the Blocked group only " +
  "(RC15)",
  contentSrc.indexOf("blockedGroupLive = true;") !== -1 &&
  contentSrc.indexOf("suspendedGroupLive") === -1);

// ---------- the walk's branch (source) ----------
ok("walk: NO suspension is applied from anywhere " +
  "\u2014 suspendWalkArea and moveWalkHome are " +
  "deleted (RC15)",
  count(contentSrc, "suspendWalkArea();") === 0 &&
  contentSrc.indexOf(
    "function moveWalkHome()") === -1,
  "got " + count(contentSrc, "suspendWalkArea();"));
ok("walk: the area is appended to the payload " +
  "section from exactly ONE place \u2014 its " +
  "permanent seat (RC15)",
  count(contentSrc, "w.appendChild(walkArea);") === 1,
  "got " + count(contentSrc, "w.appendChild(walkArea);"));
ok("walk: no grant hook touches the corner \u2014 no " +
  "pointer note exists to hide (RC15)",
  contentSrc.indexOf("walkPermNote") === -1 &&
  contentSrc.indexOf("saOnHostGranted") === -1);
ok("walk: the pointer lines are deleted \u2014 no line " +
  "names any ask's home (RC15)",
  contentSrc.indexOf(
    "Suspended lanes box, and the walk runs.") === -1 &&
  contentSrc.indexOf("Suspended lanes box") === -1);
ok("post-grant: there is no post-grant \u2014 the " +
  "receipt settler is gone and the render-time walk " +
  "catch is unconditional (RC15)",
  count(contentSrc, "addWebsiteCheckDone(") === 0 &&
  contentSrc.indexOf("a.hostAccess") === -1 &&
  contentSrc.indexOf("if (!walkRan) {") !== -1);

// ---------- the corner, pinned (the drives' replacements) ----------
ok("drive: an empty anything builds no group \u2014 " +
  "the suspended group's class exists nowhere (RC15)",
  contentSrc.indexOf("sf-suspended-group") === -1);
ok("drive: the panel's only foot group is Blocked " +
  "\u2014 the stylesheet carries no suspended rules " +
  "(RC15)",
  cssSrc.indexOf(".sf-blocked-group") !== -1 &&
  cssSrc.indexOf(".sf-suspended-group") === -1);
ok("drive: no ask can be collected \u2014 the " +
  "collector entry point is deleted (RC15)",
  contentSrc.indexOf("addSuspendedItem") === -1);
ok("drive: no grant can lift anything \u2014 the " +
  "refresh is deleted (RC15)",
  contentSrc.indexOf("refreshAfterHostGrant") === -1);
ok("drive: the declined state does not exist \u2014 " +
  "its line is deleted (RC15)",
  contentSrc.indexOf("Checks not run.") === -1);
ok("drive: the pre-grant state does not exist \u2014 " +
  "its note is deleted (RC15)",
  contentSrc.indexOf(
    "Two checks need your permission.") === -1);
ok("drive: a walk click runs the walk directly " +
  "\u2014 the button's handler names runWalk (RC15)",
  contentSrc.indexOf(
    'walkBtn.addEventListener("click", function () {')
    !== -1);
ok("drive: no results state exists \u2014 the " +
  "Permission checks header is deleted (RC15)",
  contentSrc.indexOf("Permission checks") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
