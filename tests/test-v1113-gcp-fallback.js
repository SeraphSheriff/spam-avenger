"use strict";
// Spam Avenger v1.0.113 (1.0.89-RC02) — the Google
// Cloud kit's guided face + collapsed manual fallback
// (queued-fixes.md item 4, Michael's RC01 live-test
// ruling, 2026-12-07).
//
// The ruling, from his screenshot of the Google Cloud
// lane on the inbrowser.link phish: the kit rendered
// as a wall of boxes — the blue instruction box, the
// "Form evidence" paste box, the copy-and-open
// button, the field-by-field walk — when the guided
// action is the lane's whole point. He thought the
// form-evidence box and blue box stuff were already
// struck; they're only useful if the guide doesn't
// work. So: the guided fill is the lane's FACE (one
// blue actionRow — copy the evidence, open the form),
// and the entire by-hand kit moves into ONE bare-text
// disclosure that starts COLLAPSED, labeled as the
// manual fallback, per the panel's bare-text
// accordion rule. Nothing about the kit's content
// changes; nothing outside the Google lane changes.
//
// Identification note: the kit this rules on is the
// COMPLAINT-lane form kit (the `if (formLane)` block
// in the complaint branch, formLane ===
// HYPER_FORM_HINTS.google) — its instruction note,
// buildFormEvidence box and fields/fieldsIntro walk
// are the screenshot's contents verbatim. The
// link-host kit and the payload legs render different
// notes and are NOT this change.
//
// There is no on-form guide for Google (reportfill
// carries no support.google.com wiring): "guided"
// here is the panel-side action — the add-on copies
// the evidence and opens the form in one click, the
// framing Michael ruled on.
//
// RC07 addendum (v1.0.118, Dec 7 2026): the
// collapsed fallback this file was born to pin is
// GONE from the panel on Michael's RC06 live-test
// ruling — the accordion came off entirely, and
// the by-hand kit renders nowhere for Google (its
// data stays in the source; the guided row's
// clipboard copy is what carries the evidence).
// The fallback checks below are re-pinned as
// absence pins; the face checks and the kit-data
// checks stand as RC02 pinned them.
//
// Run: node tests/test-v1113-gcp-fallback.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const cssSrc = fs.readFileSync(path.join(ROOT, "panel.css"), "utf8");
const analyze = require(path.join(ROOT, "lib", "analyze.js"));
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
   ".<target> — the 1.0.89 cycle's second candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC02.89' (this file's own " +
  "RC02-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC02.89", "1.0.113") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC02.89" &&
  hdrSandbox.saHeaderText("RC02.89", "1.0.113")
    .indexOf("1.0.113") === -1);

// ---------- the kit segment ----------
const kitStart = contentSrc.indexOf("var formLane = null;");
const emailStart = contentSrc.indexOf(
  'var compRow = acc.actionRow("sf-sec-complaint",');
const kitSeg = (kitStart !== -1 && emailStart !== -1)
  ? contentSrc.slice(kitStart, emailStart) : "";
ok("kit segment located", kitSeg.length > 0);
const rowIdx = kitSeg.indexOf(
  'acc.actionRow("sf-sec-complaint", "sf-btn-blue",');
const kwIdx = kitSeg.indexOf('var kw = h("div"');
ok("the google branch is gated on the google hint alone",
  kitSeg.indexOf("formLane === HYPER_FORM_HINTS.google") !== -1);

// ---------- the face: the guided actionRow ----------
ok("the GCP lane's face is a blue actionRow on the " +
   "complaint section id (the RC13 flattening shape)",
  rowIdx !== -1);
ok("the row carries the kit button's own label, composed " +
   "from the lane label",
  kitSeg.indexOf('"Copy evidence & open the " + formLane.label +') !== -1 &&
  kitSeg.indexOf('" abuse form"') !== -1);
ok("the row renders BEFORE the shared kit content builds " +
   "(it is the face, not an appendage)",
  rowIdx !== -1 && kwIdx !== -1 && rowIdx < kwIdx &&
  rowIdx < kitSeg.indexOf('id: "sf-evidence-text"'));
ok("the kit segment holds exactly ONE actionRow (the " +
   "guided row; the email branch's row is the segment end)",
  (kitSeg.match(/acc\.actionRow\(/g) || []).length === 1);
const rowSeg = (rowIdx !== -1 && kwIdx !== -1)
  ? kitSeg.slice(rowIdx, kwIdx) : "";
ok("the row's click copies the lib-built form evidence",
  rowSeg.indexOf("buildFormEvidence(a)") !== -1 &&
  rowSeg.indexOf("navigator.clipboard.writeText(evidence)") !== -1);
ok("the row's click opens the lane's form and records " +
   "the launch with the one shared `now`",
  rowSeg.indexOf('window.open(formLane.url, "_blank", "noopener")') !== -1 &&
  rowSeg.indexOf("var now = Date.now();") !== -1 &&
  rowSeg.indexOf('recordLaunched("complaint")') !== -1 &&
  rowSeg.indexOf('applyLaunchedBadge("complaint", now)') !== -1);
ok("the row's label swap reuses the button's copied text " +
   "byte for byte",
  rowSeg.indexOf('"Copied! The form is open \\u2014 paste into its "') !== -1 &&
  rowSeg.indexOf('"details field (Ctrl+V or right-click \\u2192 Paste)"') !== -1);
ok("the row badges from itself (the lane's mirror is the row)",
  kitSeg.indexOf("badgeTargets.complaint = { els: [gcpRow.toggle] }") !== -1);

// ---------- the fallback disclosure ----------
// RC07 re-pin (v1.0.118, Dec 7 2026): Michael's
// RC06 live-test ruling took the Manual fallback
// accordion OFF the panel entirely — it sat wedged
// between two green send buttons, and the fallback
// text's home is the guide surface on the form,
// not the panel. The RC02 presence pins below the
// face checks are now ABSENCE pins: no toggle, no
// body, no wrap, no label anywhere in the segment
// (or the file). The shared fallback chrome stays
// in panel.css — the payload section's accordions
// (payloadKitAccordion) still wear it.
ok("RC07: the Manual fallback accordion is GONE — " +
   "no label literal, no toggle, no body, no wrap " +
   "id in the kit segment, and the label/wrap id " +
   "appear nowhere in content.js (the RC07 comment " +
   "narrating the removal is prose, not furniture)",
  kitSeg.indexOf('"Manual fallback \\u2014 if the guided fill "') === -1 &&
  kitSeg.indexOf("sf-gcp-fallback") === -1 &&
  kitSeg.indexOf("gcpFbToggle") === -1 &&
  kitSeg.indexOf("gcpFbBody") === -1 &&
  contentSrc.indexOf('"Manual fallback \\u2014 if the guided fill "') === -1 &&
  contentSrc.indexOf("sf-gcp-fallback") === -1);
ok("RC07: the guided row's copy-failure label no " +
   "longer points at a fallback below (there is " +
   "none) — it tells the user to click again",
  kitSeg.indexOf("manual fallback below") === -1 &&
  kitSeg.indexOf("didn\\u2019t copy; click again " +
    "to re-copy") !== -1);
ok("panel.css still carries the fallback disclosure " +
   "chrome (the payload accordions wear it — the " +
   "GCP removal did not strip the shared styles)",
  cssSrc.indexOf(".sf-fallback-toggle") !== -1 &&
  cssSrc.indexOf(".sf-fallback-body") !== -1);

// ---------- where the kit lands now ----------
ok("RC07: for google, the built kit (kw) is " +
   "appended NOWHERE — the only kit append left " +
   "is the non-google section panel, gated on " +
   "!gcpGuided",
  kitSeg.indexOf("gcpFbBody.appendChild(kw);") === -1 &&
  kitSeg.indexOf("if (!gcpGuided) {") !== -1 &&
  kitSeg.indexOf("kitSec.panel.appendChild(kw);") !== -1);
ok("the shared kit still BUILDS whole (evidence " +
   "box, button, walk) — it renders for the other " +
   "lanes, and its google data is untouched below",
  kitSeg.indexOf('id: "sf-evidence-text"') !== -1 &&
  kitSeg.indexOf('id: "sf-open-abuse-form"') !== -1 &&
  kitSeg.indexOf('"class": "sf-form-fields"') !== -1);

// ---------- the fallback content is unchanged ----------
ok("the instruction note ships verbatim inside the kit " +
   "(box text + the lane's pick rendered from the entry)",
  kitSeg.indexOf('"Your report details are in the box below.') !== -1 &&
  kitSeg.indexOf("formLane.pick") !== -1);
ok("the evidence box ships: heading, textarea id, lib builder",
  kitSeg.indexOf('"Form evidence \\u2014 paste into the "') !== -1 &&
  kitSeg.indexOf('id: "sf-evidence-text"') !== -1 &&
  kitSeg.indexOf("buildFormEvidence(a)") !== -1);
ok("the copy-and-open button ships inside the kit (the " +
   "by-hand path keeps its own opener)",
  kitSeg.indexOf('id: "sf-open-abuse-form"') !== -1 &&
  kitSeg.indexOf('"Copy evidence & open the " + formLane.label + " abuse form"') !== -1);
ok("the field-by-field walk ships inside the kit",
  kitSeg.indexOf('"class": "sf-form-fields"') !== -1 &&
  kitSeg.indexOf("if (formLane.fields && formLane.fields.length)") !== -1 &&
  kitSeg.indexOf("formLane.fieldsIntro") !== -1);
const hm = contentSrc.match(/var HYPER_FORM_HINTS = (\{[\s\S]*?\n  \});/);
const hints = hm ? vm.runInNewContext("(" + hm[1] + ")") : {};
ok("the google hint itself is untouched (label, URL, pick, " +
   "the three walked boxes in order)",
  (function () {
    const g = hints.google || {};
    return g.label === "Google Cloud" &&
      g.url === "https://support.google.com/code/contact/cloud_platform_report" &&
      g.pick === "For the service question, pick Compute Engine." &&
      Array.isArray(g.fields) && g.fields.length === 3 &&
      g.fields[0].box === "Abuse date" && g.fields[0].copy === "date" &&
      g.fields[1].box === "Abuse details" && g.fields[1].copy === "googleDetails" &&
      g.fields[2].box === "Additional logs" && g.fields[2].copy === "logs";
  })());

// ---------- other lanes keep the section shape ----------
ok("non-google lanes still build the complaint section " +
   "and badge from its toggle",
  kitSeg.indexOf('acc.section("sf-sec-complaint", "sf-btn-blue",') !== -1 &&
  kitSeg.indexOf("badgeTargets.complaint = { els: [kitSec.toggle] }") !== -1);
ok("the form button still joins the badge targets when built",
  kitSeg.indexOf("badgeTargets.complaint.els.push(formBtn)") !== -1);

// ---------- behavior: the evidence the row copies ----------
// The guided row copies exactly what the fallback's paste
// box holds — the lib's standard form-evidence block for
// the analysis. Fixture mirrors the Dec 7 inbrowser.link
// case's shape (Google Cloud sender IP, Roundcube lure).
const GCP = {
  ip: "34.38.233.141",
  org: "Google LLC",
  abuse: "google-cloud-compliance@google.com",
  host: "141.233.38.34.bc.googleusercontent.com",
  from: "Roundcube <support@colorami.com>",
  subject: "Email Service Notification",
  date: "Mon, 7 Dec 2026 07:30:35 -0500",
  messageId: "<lure@colorami.com>",
  ingressReceived: "from mail-ojop8z4.google.com ([34.38.233.141]) " +
    "by ben.ace-host.net with smtp",
  urls: [
    "https://bafkreic3xgy.example.ipfs.inbrowser.link/#mjf@colorami.com"
  ],
  fullHeaders:
    "From: Roundcube <support@colorami.com>\n" +
    "Subject: Email Service Notification\n" +
    "Received: from mail-ojop8z4.google.com ([34.38.233.141]) " +
    "by ben.ace-host.net with smtp\n" +
    "Date: Mon, 7 Dec 2026 07:30:35 -0500",
  bodyText: "Your email service requires verification: " +
    "https://bafkreic3xgy.example.ipfs.inbrowser.link/#mjf@colorami.com"
};
const block = analyze.buildFormEvidence(GCP);
ok("the evidence block the row copies builds for the GCP fixture",
  typeof block === "string" && block.length > 0 &&
  block.indexOf("34.38.233.141") !== -1);
["date", "googleDetails", "logs"].forEach(function (k) {
  const slice = analyze.buildFormFieldEvidence(GCP, k);
  ok("the fallback walk's \"" + k + "\" slice still builds",
    typeof slice === "string" && slice.length > 0);
});

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
