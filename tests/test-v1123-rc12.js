// Spam Avenger v1.0.123 (the 1.0.89-RC12 package) —
// Michael's RC11 live-test ruling (queued-fixes.md
// item 12, Dec 8 2026): the PRE-GRANT suspended
// state is ONE blue box.
//
// RC11 landed the Suspended lanes group, but
// expanded it read as three disjointed things: the
// blue "Two checks need your permission" box, then
// BELOW it — outside the box — the walk's "What the
// walk does" expander, its white button, and two
// more paragraphs explaining the same permission
// again. RC12 unifies the pre-grant state:
//
//   - The grant ask's note is a numbered list with a
//     short clause per check ("1. Website check —
//     whether the sender's domain has a real website,
//     one of the forgery tells." / "2. Walk the
//     redirects — follows the links to where they
//     really go."), a one-line tail, and the grant
//     button inside the same box.
//   - The walk's area is WITHHELD from the panel
//     while the grant is missing — never appended,
//     or detached if a late answer suspends an area
//     already home. It is no longer collected into
//     the Suspended lanes group; the group holds the
//     box alone, and Grant is the only action the
//     suspended state offers.
//   - A declined grant leaves the unified box
//     standing, its declined note naming both checks
//     as one line inside the box.
//   - The POST-GRANT arrangement is RC10/RC11's,
//     untouched: the grant hook moves the walk home
//     and runs it; the receipts stand as before.
//
// This file pins: the identity; the unified note's
// copy and line structure (source + driven); the
// walk's withholding (source: no collection call
// anywhere, the suspension detaches, the move home
// appends without a collector removal); the driven
// corner (the group holding the box alone, one
// button in the whole group, the declined note
// inside the box); and the post-grant seams.
//
// Live behavior still rests on Michael's live test.
//
// Run: node tests/test-v1123-rc12.js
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
  ok("drive: the header composes name + RC12.89 tag " +
    "(this file's own RC12-era example values; " +
    "the internal version absent)",
    hdrSandbox.saHeaderText("RC12.89", "1.0.123") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC12.89" &&
    hdrSandbox.saHeaderText("RC12.89", "1.0.123")
      .indexOf("1.0.123") === -1);
})();

// ---------- the unified note (source) ----------
// RC15 re-pins: the note, the withholding, and the
// post-grant seams are all DELETED with the grant
// machinery (queued-fixes.md item 15). The checks
// below pin the absence; the walk's permanent seat
// is the survivor.
ok("note: NO numbered list exists \u2014 the two-check " +
  "note is deleted with the ask (RC15)",
  contentSrc.indexOf("1. Website check") === -1 &&
  contentSrc.indexOf("2. Redirect walk") === -1);
ok("note: the grant point is made NOWHERE \u2014 the " +
  "one-line tail is deleted too (RC15)",
  contentSrc.indexOf("One grant covers both") === -1 &&
  contentSrc.indexOf(
    "Two checks need your permission.") === -1);
ok("note: no ruled-line div exists \u2014 the " +
  "sf-perm-line class is gone from panel and " +
  "stylesheet (RC15)",
  contentSrc.indexOf("sf-perm-line") === -1 &&
  cssSrc.indexOf(".sf-perm-line") === -1);
ok("note: the stylesheet rules NO perm lines \u2014 " +
  "the whole perm-box rule family is deleted (RC15)",
  cssSrc.indexOf(".sf-perm-box") === -1 &&
  cssSrc.indexOf(".sf-perm-note") === -1 &&
  cssSrc.indexOf(".sf-perm-btn") === -1);
ok("note: the declined outcome does not exist " +
  "\u2014 its line is deleted (RC15)",
  contentSrc.indexOf("Checks not run.") === -1 &&
  contentSrc.indexOf("can\u2019t run without your " +
    "permission") === -1);

// ---------- the walk withheld (source) ----------
ok("walk: the area is NEVER collected \u2014 there " +
  "is no collector to collect it (RC15)",
  contentSrc.indexOf("addSuspendedItem") === -1 &&
  contentSrc.indexOf("suspendWalkArea") === -1);
ok("walk: NOTHING withholds the area \u2014 it is " +
  "never detached from its seat (RC15)",
  contentSrc.indexOf("function suspendWalkArea()")
    === -1 &&
  count(contentSrc, "w.appendChild(walkArea);") === 1);
ok("walk: there is no move home \u2014 the area is " +
  "built in its seat and stays (RC15)",
  contentSrc.indexOf("function moveWalkHome()")
    === -1 &&
  contentSrc.indexOf("moveWalkHome();") === -1);

// ---------- post-grant seams (source) ----------
ok("post-grant: the placement branches on NOTHING " +
  "\u2014 no access state is read at placement (RC15)",
  contentSrc.indexOf("a.hostAccess") === -1 &&
  contentSrc.indexOf("saHostAccess") === -1);
ok("post-grant: no corner hook exists \u2014 no " +
  "listener registry, no focus re-check (RC15)",
  contentSrc.indexOf("saOnHostGranted") === -1 &&
  contentSrc.indexOf("saGrantFocusRecheck") === -1);

// ---------- the corner, pinned (the drives' replacements) ----------
ok("drive: the box builds NOWHERE \u2014 zero perm " +
  "boxes in the panel source (RC15)",
  count(contentSrc, '"class": "sf-perm-box"') === 0);
ok("drive: the note renders NOWHERE \u2014 its class " +
  "is gone from panel and stylesheet (RC15)",
  contentSrc.indexOf("sf-perm-note") === -1 &&
  cssSrc.indexOf(".sf-perm-note") === -1);
ok("drive: no suspended group holds anything " +
  "\u2014 the group itself is deleted (RC15)",
  contentSrc.indexOf("sf-suspended-group") === -1 &&
  cssSrc.indexOf(".sf-suspended-group") === -1);
ok("drive: no declined rewrite can happen \u2014 the " +
  "ask call itself is deleted (RC15)",
  contentSrc.indexOf("saAskHostAccess") === -1 &&
  contentSrc.indexOf("ensureGrantAsk") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
