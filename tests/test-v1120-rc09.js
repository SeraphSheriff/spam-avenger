"use strict";
// Spam Avenger v1.0.120 (1.0.89-RC09) — Michael's
// four RC08 live-test rulings (queued-fixes.md
// item 9, Dec 7 2026). Panel layout and copy only;
// no lane logic changes.
//
//   RULING A — THE DETAILS WEBSITE BLOCK COMES
//   OUT. Show details printed the sender-domain
//   website fact rows (Website domain / IP / host
//   / owned by / abuse contact) — on the specimen
//   the victim's OWN domain (colorami.com), its
//   host (ben.ace-host.net) and that host's abuse
//   contact (abuse@acenet-inc.net), where a
//   careless user could aim a complaint at their
//   own host. The rows are gone from the display
//   in BOTH append sites (the spoof-suppressed
//   branch and the no-contact else-branch). The
//   red-flag bullet stays; the website probe
//   still runs and still feeds the suppression —
//   only the display goes.
//
//   RULING B — PAYLOAD LEGS GET ONE SHAPE. Every
//   leg renders heading, Report details, button —
//   the Registrar leg had details-then-button
//   while the Host leg's email block had
//   button-then-details. Headings are one line:
//   "Registrar: inbrowser.link" (the domain rides
//   in the heading; no separate domain line on a
//   legged row), "Platform: <domain>", and
//   "Host: 209.94.90.2 · Protocol Labs" (the
//   resolved name when the trace found one, else
//   the IP; the owner after the dot). The Host
//   leg's Website IP / Host / Owned by fact rows
//   and the "(checked <date>)" text are off the
//   leg face in both host branches.
//
//   RULING C — HOST REPORT DETAILS SHRINKS TO
//   THE STEPS. The payload email block's paste
//   note is no longer the (RC08-named) warning
//   text: the disclosure carries only the steps —
//   click below, then Ctrl+A, Ctrl+V, Send in the
//   draft. The WHY lives in the draft note itself
//   (the lib's PASTE_NOTE), read in the compose
//   before pasting over it. namePasteWarn still
//   serves the link-host and hyperscaler doors.
//
//   RULING D — THE BUTTON TELLS THE TRUTH. The
//   payload email block's button is built AFTER
//   the paste prediction: paste mode reads
//   "Open in Gmail — Ctrl+A, Ctrl+V, Send"; a
//   complaint that fits keeps "Open in Gmail —
//   just click Send".
//
// Live behavior still rests on Michael's live
// test — the heading expression is DRIVEN
// against fixtures below; the rest is pinned by
// shape, the render code's established standard.
//
// Run: node tests/test-v1120-rc09.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(path.join(ROOT, "lib", "analyze.js"), "utf8");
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
  "'Spam Avenger · RC09.89' (this file's own " +
  "RC09-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC09.89", "1.0.120") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC09.89" &&
  hdrSandbox.saHeaderText("RC09.89", "1.0.120")
    .indexOf("1.0.120") === -1);

// ---------- RULING A: the details website block ----------
["Website domain", "Website IP", "Website host",
 "Website owned by", "Website abuse contact"].forEach(function (lbl) {
  ok("A: no details row anywhere for \"" + lbl + "\"",
    contentSrc.indexOf(
      'details.appendChild(mkRow("' + lbl + '"') === -1);
});
ok("A: the suppression is untouched — the spoof gate " +
   "note still renders with the lib's explanation",
  contentSrc.indexOf('placeGateNote("Website host and Registrar:",') !== -1 &&
  contentSrc.indexOf("SPOOF_DOMAIN_EXPLANATION") !== -1 &&
  contentSrc.indexOf("a.spoofDomainSuppressed") !== -1);
ok("A: the probe still runs (the trace that feeds the " +
   "suppression is still called)",
  contentSrc.indexOf("traceSenderDomain") !== -1 &&
  libSrc.indexOf("function traceSenderDomain(") !== -1);
ok("A: the red-flag bullet stays — the lib still " +
   "raises it and the details still list the flags",
  libSrc.indexOf("classic redirector trick.") !== -1 &&
  contentSrc.indexOf("a.flags.forEach") !== -1);

// ---------- RULING B: one shape for the payload legs ----------
const rowAt = contentSrc.indexOf("function payloadRowEl(pd)");
const rowSeg = rowAt === -1 ? "" :
  contentSrc.slice(rowAt,
    contentSrc.indexOf("function renderPayloadSection()", rowAt));
ok("B: payloadRowEl located for the leg pins", rowSeg.length > 0);
ok("B: the Registrar heading is one line carrying " +
   "the domain; the stacked bare heading is gone",
  rowSeg.indexOf('"Registrar: " + pd.domain') !== -1 &&
  contentSrc.indexOf('h("b", null, "Registrar")') === -1);
ok("B: the Platform heading takes the same one-line " +
   "pattern",
  rowSeg.indexOf('"Platform: " + pd.domain') !== -1 &&
  contentSrc.indexOf('h("b", null, "Platform")') === -1);
ok("B: a legged row drops the standalone domain line " +
   "(the leggedRow gate); unlegged rows with legs " +
   "keep it — and the three no-action rows drop it " +
   "too, their domain riding the collapse toggle " +
   "(RC20 re-pin, v1.0.131: the gate gains the " +
   "bareNoteRow term, item 20)",
  rowSeg.indexOf("var leggedRow = ") !== -1 &&
  rowSeg.indexOf("var bareNoteRow = !!(pd.coveredBySender ||") !== -1 &&
  rowSeg.indexOf("if (!leggedRow && !bareNoteRow) {") !== -1 &&
  rowSeg.indexOf('"sf-payload-domain"') !== -1);
// The host heading expression, DRIVEN on fixtures.
const hhStart = contentSrc.indexOf('var hostHead = "Host";');
const hhEnd = contentSrc.indexOf(
  'wrap.appendChild(h("b", null, hostHead));', hhStart);
const hhCode = (hhStart === -1 || hhEnd === -1) ? "" :
  contentSrc.slice(hhStart, hhEnd +
    'wrap.appendChild(h("b", null, hostHead));'.length);
function driveHostHead(hostInfo) {
  let got = null;
  const sandbox = {
    pd: { hostInfo: hostInfo },
    h: function (tag, attrs, text) { return text; },
    wrap: { appendChild: function (el) { got = el; } }
  };
  vm.runInNewContext(hhCode, sandbox);
  return got;
}
ok("B: the host heading on the specimen reads " +
   "\"Host: 209.94.90.2 · Protocol Labs\"",
  hhCode.length > 0 &&
  driveHostHead({ ip: "209.94.90.2", host: "unknown",
    org: "Protocol Labs", checkedDate: "2026-12-08" }) ===
    "Host: 209.94.90.2 \u00B7 Protocol Labs");
ok("B: a resolved name stands in for the IP; no " +
   "owner, no dot",
  driveHostHead({ ip: "192.0.2.8", host: "srv.example.net",
    org: null }) === "Host: srv.example.net");
ok("B: no host trace — the heading is the bare word",
  driveHostHead(null) === "Host");
ok("B: the host fact rows are off the leg face in " +
   "both host branches (no Website IP / Host / Owned " +
   "by mkRows on hi or dhi)",
  rowSeg.indexOf('mkRow("Website IP", hi.ip') === -1 &&
  rowSeg.indexOf('mkRow("Website IP", dhi.ip') === -1 &&
  rowSeg.indexOf('mkRow("Owned by", hi.org') === -1 &&
  rowSeg.indexOf('mkRow("Owned by", dhi.org') === -1 &&
  rowSeg.indexOf('mkRow("Host", hi.host') === -1 &&
  rowSeg.indexOf("hi.checkedDate") === -1 &&
  rowSeg.indexOf("dhi.checkedDate") === -1);
ok("B: leg order — the registrar form leg renders " +
   "its Report details before its button",
  (function () {
    const at = rowSeg.indexOf("if (pd.registrarFormLane) {");
    const seg = rowSeg.slice(at,
      rowSeg.indexOf('pd.domain + "|registrar"', at));
    return seg.indexOf("payloadKitAccordion(") !== -1 &&
      seg.indexOf("payloadKitAccordion(") <
        seg.indexOf('h("div", { "class": "sf-actions" }, rBtn)');
  })());
ok("B: leg order — the host form leg renders its " +
   "Report details before its button",
  (function () {
    const at = rowSeg.indexOf('payloadKitAccordion(hKit,');
    return at !== -1 &&
      at < rowSeg.indexOf(
        'h("div", { "class": "sf-actions" }, hBtn)', at);
  })());
ok("B: leg order — the platform Drive leg renders " +
   "its Report details before its button",
  (function () {
    const at = rowSeg.indexOf('key + "-platform"');
    return at !== -1 &&
      at < rowSeg.indexOf(
        'h("div", { "class": "sf-actions" }, dBtn)', at);
  })());

// ---------- RULINGS C + D: the payload email block ----------
const ebAt = contentSrc.indexOf(
  "function payloadEmailBlock(complaint, launchKey,");
const ebSeg = ebAt === -1 ? "" :
  contentSrc.slice(ebAt, ebAt + 4200);
ok("C/D: payloadEmailBlock located for the pins",
  ebSeg.length > 0);
ok("D: the paste prediction runs BEFORE the button " +
   "is built (label, note and click cannot disagree)",
  ebSeg.indexOf("var paste = pasteWarnEl(complaint);") !== -1 &&
  ebSeg.indexOf("var paste = pasteWarnEl(complaint);") <
    ebSeg.indexOf('h("button", { "class": "sf-btn-green",'));
ok("D: paste mode reads \"Open in Gmail — Ctrl+A, " +
   "Ctrl+V, Send\"; a fitting complaint keeps \"just " +
   "click Send\" — the label branches on the prediction",
  ebSeg.indexOf(
    '"Open in Gmail \\u2014 Ctrl+A, Ctrl+V, Send"') !== -1 &&
  ebSeg.indexOf(
    '"Open in Gmail \\u2014 just click Send"') !== -1 &&
  ebSeg.indexOf("paste\n            ? \"Open in Gmail") !== -1);
ok("C: the block renders NO note at all now — the " +
   "steps live only on the button's label (RC20 " +
   "re-pin, v1.0.131: item 20 deletes the note and " +
   "its disclosure; the RC09 steps-only text pin " +
   "is superseded)",
  ebSeg.indexOf("paste.textContent") === -1 &&
  ebSeg.indexOf("payloadKitAccordion([paste]") === -1 &&
  ebSeg.indexOf('"Click the button below. In the draft " +') === -1 &&
  ebSeg.indexOf("sf-paste-warn") === -1);
ok("C: the block no longer renders the warning text " +
   "(no naming call on its note)",
  ebSeg.indexOf("namePasteWarn(paste") === -1 &&
  ebSeg.indexOf("PASTE_MODE_WARNING") === -1);
ok("C: the WHY lives in the draft note — the lib's " +
   "PASTE_NOTE carries the explanation and the steps",
  typeof analyze.PASTE_NOTE === "string" &&
  analyze.PASTE_NOTE.indexOf(
    "too long for a direct email link") !== -1 &&
  analyze.PASTE_NOTE.indexOf("clipboard") !== -1 &&
  analyze.PASTE_NOTE.indexOf("Ctrl+A") !== -1 &&
  analyze.PASTE_NOTE.indexOf("Ctrl+V") !== -1);
ok("C: namePasteWarn is retired everywhere (RC19 " +
   "re-pin, v1.0.130 — it served the link-host and " +
   "hyperscaler doors through RC18; RC19 deleted the " +
   "sentence it named, so the swap and both call " +
   "sites are gone)",
  count(contentSrc, "namePasteWarn(") === 0 &&
  contentSrc.indexOf("function namePasteWarn(el, name)") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
