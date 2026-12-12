// Spam Avenger — the RC10 trim test. Born with v1.0.106
// (the v1.0.88 RC10 package, Michael's ruling on the
// RC09 live test, Dec 5 2026): the payload section
// carried displays that restated what the add-on had
// already handled — an "Advertised in the message" URL
// box, a registrar fact table (name / registered /
// abuse contact), a section orientation paragraph, and
// multi-sentence Cloudflare and walk explainers. The
// governing rule: the panel shows what the user must do
// and the draft they will send; anything the add-on
// already handled is not displayed a second time; if a
// sentence doesn't change a click, it doesn't get a
// box. This file pins the cuts, the two one-line
// explainers verbatim, and the explicit keeps (the
// send-as note, the furniture absence note, the
// freshness tell, the RC06/RC08 permission states).
// Run: node tests/test-v1104-rc10-trim.js

"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");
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
function slice(from, to) {
  const i = contentSrc.indexOf(from);
  const j = contentSrc.indexOf(to, i + 1);
  return (i === -1 || j === -1) ? "" : contentSrc.slice(i, j);
}
const rowSlice = slice("function payloadRowEl",
  "function renderPayloadSection");
const secSlice = slice("function renderPayloadSection",
  "function runLaneGating");
const emailSlice = slice("function payloadEmailBlock",
  "function payloadRowEl");

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);

// ---------- cut 1: the Advertised box ----------
ok("payload rows render no 'Advertised in the message' box",
  rowSlice.length > 0 &&
  rowSlice.indexOf("Advertised in the message: ") === -1);
ok("the viaRedirect provenance note survives the cut",
  rowSlice.indexOf("the walk found it.") !== -1);

// ---------- cut 2: the registrar fact table ----------
ok("payload rows render no Registrar fact row",
  rowSlice.indexOf('mkRow("Registrar", ri.registrar)') === -1);
ok("payload rows render no Registered fact row",
  rowSlice.indexOf('mkRow("Registered"') === -1);
ok("payload email blocks render no Abuse contact row " +
   "(the draft's To: line carries it)",
  emailSlice.length > 0 &&
  emailSlice.indexOf('mkRow("Abuse contact"') === -1);
ok("the Registrar leg heading survives (the lanes below " +
   "still need their label) — RC09 re-pin: it now carries " +
   "the domain on the same line",
  rowSlice.indexOf('h("b", null, "Registrar")') === -1 &&
  rowSlice.indexOf('"Registrar: " + pd.domain') !== -1);
ok("the freshness tell survives the cut",
  rowSlice.indexOf("fresh-domain fraud tell.") !== -1);

// ---------- cut 3: the orientation box ----------
ok("the payload section renders no orientation box",
  secSlice.length > 0 &&
  secSlice.indexOf("desks above cover") === -1 &&
  contentSrc.indexOf("The desks above cover the SENDER") === -1);

// ---------- shrink 4: the Cloudflare one-liner ----------
ok("payload Cloudflare explainer is the RC10 one-liner",
  rowSlice.indexOf("Cloudflare hides the real host, so this goes ") !== -1 &&
  rowSlice.indexOf("through their form, which forwards it to the ") !== -1 &&
  rowSlice.indexOf("host and the site operator.") !== -1);
ok("the old payload Cloudflare paragraph is gone",
  rowSlice.indexOf("The site at this domain sits behind Cloudflare") === -1 &&
  rowSlice.indexOf("The box holds the report \u2014 the ") === -1);
ok("the Cloudflare form button survives and the " +
  "evidence box is GONE (v1.0.109/RC15 item 2: the " +
  "guide on the form page carries the report text)",
  rowSlice.indexOf("sf-payload-cf-evidence-") === -1 &&
  rowSlice.indexOf(
    "Copy evidence & open the Cloudflare abuse form") !== -1);

// ---------- shrink 5: the walk one-liner ----------
ok("walk explainer rides in the walk area's collapsed " +
  "details (1.0.89-RC10), text unchanged from the RC10 " +
  "one-liner",
  secSlice.indexOf("Follows each link\\u2019s redirects to find ") !== -1 &&
  secSlice.indexOf("the real destination, and traces any new ") !== -1 &&
  secSlice.indexOf("domain it finds. Pings the site\\u2019s ") !== -1 &&
  secSlice.indexOf("What the walk does \\u2014 click for details") !== -1);
ok("the old walk paragraph is gone",
  contentSrc.indexOf("A link can hide its real destination") === -1);
// RC15 re-pin (of the RC10 re-pin): the pre-click
// permission line is DELETED outright — no grant
// exists to point at; the walk area renders with no
// state line at all (item 15).
ok("the pre-click permission line is GONE (1.0.89-RC15: " +
  "no grant exists — the walk area carries no state line)",
  secSlice.indexOf("Needs permission to visit the sites behind ") === -1 &&
  secSlice.indexOf(
    "the same single grant the ") === -1 &&
  secSlice.indexOf(
    "these links. You\\u2019ll be asked in a new tab ") === -1 &&
  secSlice.indexOf(
    "these links. You\\u2019ll be asked when you click.") === -1);
ok("the RC08 declined box and its grant button are " +
  "GONE (1.0.89-RC10: one grant surface; the declined " +
  "outcome lives in the one ask)",
  secSlice.indexOf("sf-walk-perm-box") === -1 &&
  secSlice.indexOf("sf-walk-grant") === -1 &&
  secSlice.indexOf(
    "Grant Spam Avenger permission and walk") === -1);

// ---------- the explicit keeps ----------
ok("the send-as note no longer renders in payload email " +
  "blocks (v1.0.108/RC14, item 1 supersedes the RC10 " +
  "keep: the note renders once, at the top of the panel)",
  emailSlice.indexOf("sendAsHintEl()") === -1 &&
  contentSrc.indexOf("var sendAsTopNote = sendAsHintEl();") !== -1 &&
  libSrc.indexOf("This spam was addressed to ") !== -1);
ok("the furniture absence note still renders in payload rows",
  rowSlice.indexOf("page furniture \\u2014 an image the message ") !== -1 &&
  rowSlice.indexOf("no complaint was prepared ") !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
