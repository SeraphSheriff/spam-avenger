// Spam Avenger v1.0.131 (the 1.0.89-RC14 package) —
// Michael's RC13 live-test ruling (queued-fixes.md
// item 14, Dec 8 2026): the form lanes' kits come
// OFF the panel face.
//
// Permission checks / blocked / suspended verified
// clean in the same test — but on an Alibaba Cloud
// specimen (sending IP 47.79.76.164) the "Abuse
// report — use their form" accordion still rendered
// its ENTIRE kit inline and expanded: two blue
// explainer boxes, the evidence box, the button,
// the field-by-field walk with its provisional
// guide box, then "Or email it instead" with its
// own blue box, the draft box, a paste note and the
// green button. Michael: "I thought we cleaned up
// all of this superfluous lengthy wordy blue boxes
// and moved it to the guide panel stuff." The
// settled clutter rulings (RC02/RC03 item 5: buttons
// are the face; kits, instructions, evidence blocks
// and fallbacks collapse by default) were applied
// lane by lane and the top-level form-kit sections
// never got the pass.
//
// RC14: an audit of every lane rendering a full kit
// on its face found FOUR renders of the one pattern
// — the complaint form kit (Google exempt by
// construction: its kit is attached nowhere since
// RC07; AWS / Azure / Alibaba / OVH render here),
// the website-host form kit, the link-host form
// kit, and the registrar form kits. Each now
// collects its kit material into nodes that land in
// ONE collapsed "Report details — click for
// details" disclosure (the payload legs'
// payloadKitAccordion), with the section heading
// and the action button alone on the face. Content
// is untouched: every draft, evidence block, copy
// slice and instruction survives, one click down.
// The registrar section's fact rows and freshness
// warning stay on its face — tells, not kit. The
// payload legs were already collapsed (RC03); the
// Cloudflare link-host section carries explainer
// notes and a button only, no kit, and is unchanged.
//
// Run: node tests/test-v1125-rc14.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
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
function seg(from, to) {
  const i = contentSrc.indexOf(from);
  const j = to ? contentSrc.indexOf(to, i) : contentSrc.length;
  return i === -1 || j === -1 ? "" : contentSrc.slice(i, j);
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
  ok("drive: the header composes name + RC14.89 tag " +
    "(this file's own RC14-era example values), " +
    "with no internal version in it",
    hdrSandbox.saHeaderText("RC14.89", "1.0.125") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC14.89" &&
    hdrSandbox.saHeaderText("RC14.89", "1.0.125")
      .indexOf("1.0.125") === -1);
})();

// ---------- the disclosure census ----------
ok("the disclosure now has twelve calls plus its " +
  "definition (seven through RC10, plus RC14's " +
  "complaint, website, linkhost, registrar — and " +
  "RC19's link host EMAIL Details disclosure; RC19 " +
  "re-pin, v1.0.130) (RC20 re-pin, v1.0.131: the " +
  "count stands — the payload email block's call " +
  "is deleted (item 20) and the payload no-action " +
  "rows' collapse takes its place)",
  count(contentSrc, "payloadKitAccordion(") === 13,
  "got " + count(contentSrc, "payloadKitAccordion("));

// ---------- the complaint form kit ----------
const cSeg = seg("var kitNodes = [];",
  "kitSec.panel.appendChild(kw);");
ok("complaint kit: the kit collects into kitNodes",
  cSeg.length > 0 &&
  cSeg.indexOf("var kitNodes = [];") !== -1);
ok("complaint kit: fact, note, evidence heading, " +
  "evidence box and form link are PUSHED to the " +
  "kit nodes, never appended to the face wrap",
  cSeg.indexOf("kitNodes.push(eta);") !== -1 &&
  cSeg.indexOf("kw.appendChild(eta)") === -1 &&
  cSeg.indexOf('kitNodes.push(h("b", null,') !== -1 &&
  count(cSeg, "kitNodes.push") >= 5);
ok("complaint kit: the field-by-field steps join " +
  "the kit nodes",
  cSeg.indexOf("kitNodes.push(fwrap);") !== -1 &&
  cSeg.indexOf("kw.appendChild(fwrap)") === -1);
ok("complaint kit: the email fallback — heading, " +
  "note, draft box, paste note and its button — " +
  "joins the kit nodes whole",
  cSeg.indexOf("kitNodes.push(emTa);") !== -1 &&
  cSeg.indexOf("kitNodes.push(emPaste);") !== -1 &&
  cSeg.indexOf("kw.appendChild(emTa)") === -1);
ok("complaint kit: the face assembly puts ONE " +
  "collapsed disclosure ahead of the button's " +
  "actions row, gated on !gcpGuided (Google's kit " +
  "stays attached nowhere — RC07 unregressed)",
  cSeg.indexOf('payloadKitAccordion(kitNodes, "complaint")') !== -1 &&
  cSeg.indexOf("kw.insertBefore(") !== -1 &&
  cSeg.indexOf("if (!gcpGuided) {") !== -1 &&
  contentSrc.indexOf(
    "gcpGuided = formLane === HYPER_FORM_HINTS.google") !== -1);

// ---------- Alibaba content is untouched ----------
(function () {
  const m = contentSrc.match(
    /var HYPER_FORM_HINTS = (\{[\s\S]*?\n  \});/);
  const hints = m ? vm.runInNewContext("(" + m[1] + ")") : {};
  ok("alibaba kit content intact: the provisional " +
    "intro, the four field steps and the email door " +
    "all survive the move",
    !!hints.alibaba &&
    hints.alibaba.fieldsIntro.indexOf("provisional") !== -1 &&
    JSON.stringify(hints.alibaba.fields.map(function (f) {
      return f.box; })) ===
      JSON.stringify(["Report type", "Description",
        "Proof of abuse", "URLs in the message"]) &&
    hints.alibaba.emailTo ===
      "DomainAbuse@service.aliyun.com");
})();

// ---------- the website-host form kit ----------
const wSeg = seg("var wKitNodes = [];",
  "wFormSec.panel.appendChild(wfw);");
ok("website kit: fact, note, evidence box and " +
  "form link are pushed to kit nodes, never " +
  "appended to the face wrap",
  wSeg.length > 0 &&
  wSeg.indexOf("wKitNodes.push(wEta);") !== -1 &&
  wSeg.indexOf("wfw.appendChild(wEta)") === -1);
ok("website kit: ONE collapsed disclosure is " +
  "inserted ahead of the button's actions row",
  wSeg.indexOf('payloadKitAccordion(wKitNodes, "website")') !== -1 &&
  wSeg.indexOf("wfw.insertBefore(") !== -1 &&
  wSeg.indexOf("wActions") !== -1);

// ---------- the link-host form kit ----------
const lSeg = seg("var lKitNodes = [];",
  "lFormSec.panel.appendChild(lfw);");
ok("link kit: fact, note, evidence box and form " +
  "link are pushed to kit nodes, never appended " +
  "to the face wrap",
  lSeg.length > 0 &&
  lSeg.indexOf("lKitNodes.push(lEta);") !== -1 &&
  lSeg.indexOf("lfw.appendChild(lEta)") === -1);
ok("link kit: the per-field steps join the kit " +
  "nodes BEFORE the disclosure is built (it " +
  "consumes its nodes at build time)",
  lSeg.indexOf("lKitNodes.push(lfWrap);") !== -1 &&
  lSeg.indexOf("lKitNodes.push(lfWrap);") <
    lSeg.indexOf('payloadKitAccordion(lKitNodes, "linkhost")') &&
  lSeg.indexOf("lfw.appendChild(lfWrap)") === -1);

// ---------- the registrar form kits ----------
const rSeg = seg("var rKitNodes = [];",
  'payloadKitAccordion(rKitNodes, "registrar")');
ok("registrar kit: the actions box, evidence box " +
  "and form link are pushed to kit nodes",
  rSeg.length > 0 &&
  rSeg.indexOf(
    "rKitNodes.push(regActionsBox(regKit, regFormLane))") !== -1 &&
  rSeg.indexOf("rKitNodes.push(rEta);") !== -1 &&
  rSeg.indexOf("rw.appendChild(rEta)") === -1 &&
  rSeg.indexOf(
    "rw.appendChild(regActionsBox(regKit, regFormLane))") === -1);
ok("registrar kit: the per-field steps (GoDaddy's) " +
  "join the kit nodes",
  contentSrc.indexOf("rKitNodes.push(gwrap);") !== -1 &&
  contentSrc.indexOf("rw.appendChild(gwrap)") === -1);
ok("registrar kit: the fact rows and the freshness " +
  "warning stay on the face — tells, not kit",
  contentSrc.indexOf(
    'rw.appendChild(mkRow("Registrar", ri.registrar))') !== -1 &&
  contentSrc.indexOf('rw.appendChild(h("p", { "class": "sf-warn" },') !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
