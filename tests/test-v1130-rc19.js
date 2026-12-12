// Spam Avenger v1.0.131 (the v1.0.89 RC19 package) —
// queued-fixes.md item 19: the link host complaint
// lane's face, decluttered. Michael's RC18 live test
// (Dec 12 2026): RC18 fixed WHAT the lane names —
// the docs.google.com form is the payload — but its
// expanded face was a stack: a wordy blue explainer
// box, six fact rows (Page / Domain / Website IP /
// Host / Owned by / Abuse contact), the full email
// draft box, and a second blue box justifying that
// the complaint "is too long to send across
// automatically. It opens in Gmail as a short note —
// the full text is copied for you, and you paste it
// in." The green Open-in-Gmail button sat below all
// of it. His words: "We're taking up too much real
// estate… the blue box at the bottom just needs to
// have instructions it doesn't need to back up
// why… A simple control A, control V in the opened
// draft is enough… maybe an accordion to tighten up
// some of that space, and just have the accordion
// labeled details or something and only show them
// the part that matters. Control A, Control V,
// click the green button." He also flagged he is
// not sure the too-long claim is even true — he
// took our word for it.
//
// What this file pins:
//   - identity: manifest 1.0.131, SA_BUILD_LABEL
//     RC20.89, the header composition.
//   - the lane's new face, in render order: the
//     section heading (unchanged), ONE short
//     instruction line when the complaint will open
//     in paste mode, the green button directly
//     under it, and ONE collapsed accordion labeled
//     "Details — click for details" below the
//     button — nothing else on the face.
//   - the kit inside the accordion: the explainer,
//     the six fact rows and the full draft box,
//     collected into lDetNodes in their old order;
//     the complaint text, the facts and the draft
//     themselves untouched.
//   - the button's truth-in-labeling (the payload
//     legs' RC09 pattern): the paste prediction
//     runs BEFORE the button is built; paste mode
//     labels it "Open in Gmail — Ctrl+A, Ctrl+V,
//     Send", a direct fit keeps "just click Send".
//   - the justification DELETED, not moved: the
//     lib's PASTE_MODE_WARNING is gone (no
//     definition, no export), no shipped source
//     renders its sentence, the naming helper that
//     opened it (namePasteWarn) is retired with
//     both call sites, pasteWarnEl itself now
//     builds the steps-only note (driven below),
//     and the hyperscaler email door's note is the
//     steps only. The WHY survives only inside the
//     compose, in the lib's PASTE_NOTE — the RC09
//     settlement, pinned unchanged.
//   - the sibling audit's shape facts: the link
//     FORM kit (the accordion's other "linkhost"
//     tenant) is undisturbed, and the disclosure
//     census stands at twelve calls + definition.
//
// Live behavior rests on Michael's live test.

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");
const bgSrc = fs.readFileSync(
  path.join(ROOT, "background.js"), "utf8");
const rfSrc = fs.readFileSync(
  path.join(ROOT, "reportfill.js"), "utf8");
const demandSrc = fs.readFileSync(
  path.join(ROOT, "lib", "demand.js"), "utf8");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else {
    fail++;
    console.log("  FAIL " + name +
      (extra ? " — " + extra : ""));
  }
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
function segBetween(src, startNeedle, endNeedle) {
  const s = src.indexOf(startNeedle);
  if (s === -1) return "";
  const e = src.indexOf(endNeedle, s + startNeedle.length);
  return e === -1 ? "" : src.slice(s, e);
}

// ---------- identity ----------
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const sb = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"), sb);
  ok("drive: the header composes name + RC19.89 tag " +
    "(this file's own RC19-era example values; " +
    "the internal version absent)",
    sb.saHeaderText("RC19.89", "1.0.130") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC19.89" &&
    sb.saHeaderText("RC19.89", "1.0.130")
      .indexOf("1.0.130") === -1);
})();

// ---------- the link host email lane's new face ----------
const lSeg = segBetween(contentSrc,
  "} else if (a.linkComplaint) {", "} else {");
ok("the link host email branch is found, its " +
  "heading unchanged",
  lSeg.length > 0 &&
  lSeg.indexOf(
    '"Link host complaint \u2014 ready to send"') !== -1);
ok("the face appends exactly three things to the " +
  "lane body — the instruction line, the actions " +
  "row, the Details accordion — and the body to " +
  "the section",
  count(lSeg, "lw.appendChild(") === 3 &&
  lSeg.indexOf("lSec.panel.appendChild(lw);") !== -1,
  "got " + count(lSeg, "lw.appendChild("));
ok("render order on the face: instruction line, " +
  "then the button row, then the accordion — the " +
  "button above the kit, the accordion last",
  (function () {
    const ins = lSeg.indexOf(
      'lw.appendChild(h("p", { "class": "sf-note" },');
    const act = lSeg.indexOf(
      'lw.appendChild(h("div", { "class": "sf-actions" }, lBtn));');
    const acc = lSeg.indexOf(
      "lw.appendChild(payloadKitAccordion(lDetNodes,");
    return ins !== -1 && act !== -1 && acc !== -1 &&
      ins < act && act < acc;
  })());
ok("the instruction line is Michael's short form, " +
  "shown only when the prediction says paste",
  lSeg.indexOf("if (lPaste) {") !== -1 &&
  lSeg.indexOf(
    '"In the draft that opens: Ctrl+A, Ctrl+V, " +') !== -1 &&
  lSeg.indexOf('"then Send."') !== -1 &&
  lSeg.indexOf(
    "var lPaste = pasteWarnEl(a.linkComplaint);") !== -1);
ok("the button is built from the prediction — " +
  "paste mode names the steps on the button " +
  "itself, a direct fit keeps 'just click Send'; " +
  "id, badge and wiring unchanged",
  lSeg.indexOf('id: "sf-link-compose"') !== -1 &&
  lSeg.indexOf(
    '"Open in Gmail \u2014 Ctrl+A, Ctrl+V, Send"') !== -1 &&
  lSeg.indexOf(
    '"Open in Gmail \u2014 just click Send"') !== -1 &&
  lSeg.indexOf("lPaste\n") !== -1 &&
  lSeg.indexOf("badgeTargets.linkhost.els.push(lBtn);") !== -1 &&
  lSeg.indexOf(
    'wireCompose(lBtn, a.linkComplaint, "linkhost");') !== -1);
ok("the accordion carries the lane's own label — " +
  "'Details — click for details'",
  lSeg.indexOf(
    '"linkhost", "Details \u2014 click for details"') !== -1);

// ---------- the kit inside the accordion ----------
ok("the explainer rides in the details, not on " +
  "the face — collected into lDetNodes, its text " +
  "byte-unchanged",
  lSeg.indexOf(
    'lDetNodes.push(h("p", { "class": "sf-note" },') !== -1 &&
  lSeg.indexOf(
    '"sender\'s own website: this is who hosts ' +
    'the PAGE "') !== -1);
ok("all six fact rows ride in the details, in " +
  "their old order",
  (function () {
    const rows = ["Page", "Domain", "Website IP",
      "Host", "Owned by", "Abuse contact"];
    let last = -1;
    return rows.every(function (r) {
      const at = lSeg.indexOf(
        'lDetNodes.push(mkRow("' + r + '"');
      const found = at !== -1 && at > last;
      if (found) last = at;
      return found;
    });
  })());
ok("the full draft box rides in the details — " +
  "the same textarea, the same To/Subject/body",
  lSeg.indexOf('id: "sf-link-text"') !== -1 &&
  lSeg.indexOf("lDetNodes.push(lTa);") !== -1 &&
  lSeg.indexOf(
    'lTa.value = "To: " + a.linkComplaint.to +') !== -1);
ok("drive: the accordion the lane builds starts " +
  "collapsed, wears the Details label, and holds " +
  "the nodes it was handed",
  (function () {
    function fakeH(tag, attrs) {
      const el = { tag: tag, attrs: attrs || {},
        children: [], style: {}, textContent: "",
        appendChild: function (c) {
          el.children.push(c); return c;
        },
        addEventListener: function () {},
        setAttribute: function () {} };
      for (let i = 2; i < arguments.length; i++) {
        el.children.push(arguments[i]);
      }
      return el;
    }
    const sb = { h: fakeH };
    vm.runInNewContext(
      extractFn(contentSrc, "payloadKitAccordion"), sb);
    if (typeof sb.payloadKitAccordion !== "function") {
      return false;
    }
    const nodeA = { marker: "explainer" };
    const acc = sb.payloadKitAccordion([nodeA],
      "linkhost", "Details \u2014 click for details");
    const toggle = acc.children[0], body = acc.children[1];
    return !!toggle && !!body &&
      acc.attrs["class"] === "sf-fallback-wrap" &&
      body.style.display === "none" &&
      body.attrs.id === "sf-payload-details-linkhost" &&
      body.children[0] === nodeA &&
      toggle.children[1] ===
        "Details \u2014 click for details" &&
      toggle.children[0].children[0] === "\u25B8" &&
      toggle.attrs["aria-expanded"] === "false";
  })());

// ---------- the justification is deleted ----------
const shipped = libSrc + contentSrc + bgSrc + rfSrc +
  demandSrc;
ok("the lib neither defines nor exports the " +
  "warning — the variable is gone whole",
  SA.PASTE_MODE_WARNING === undefined &&
  libSrc.indexOf("var PASTE_MODE_WARNING") === -1 &&
  libSrc.indexOf("PASTE_MODE_WARNING:") === -1);
ok("no shipped source renders the justification " +
  "sentence — its text stands nowhere as copy",
  shipped.indexOf(
    "send across automatically. It opens") === -1 &&
  shipped.indexOf(
    "the full text is copied for you, and you " +
    "paste it in") === -1 &&
  contentSrc.indexOf(
    "window.SpamAvenger.PASTE_MODE_WARNING") === -1);
ok("the lane itself carries no paste-warning " +
  "element at all — no sf-paste-warn in its branch",
  lSeg.indexOf("sf-paste-warn") === -1 &&
  lSeg.indexOf("appendChild(lPaste)") === -1);
ok("the naming helper is retired whole — no " +
  "definition, no call, in the panel source",
  contentSrc.indexOf(
    "function namePasteWarn(el, name)") === -1 &&
  count(contentSrc, "namePasteWarn(") === 0);
ok("drive: pasteWarnEl builds the steps-only note " +
  "on a paste plan and nothing on a direct plan",
  (function () {
    function drive(mode) {
      const sb = { window: { SpamAvenger: {
        fitGivenComplaint: function () {
          return { mode: mode };
        } } },
        accountIndex: function () { return 0; },
        h: function (tag, attrs, text) {
          return { tag: tag, attrs: attrs,
            textContent: text };
        } };
      vm.runInNewContext(
        extractFn(contentSrc, "pasteWarnEl"), sb);
      return sb.pasteWarnEl({ to: "abuse@x.example" });
    }
    const el = drive("paste");
    return !!el &&
      el.textContent ===
        "Click the button below. In the draft that " +
        "opens, click in the body, press Ctrl+A, " +
        "then Ctrl+V, then click Send." &&
      el.textContent.indexOf("too long") === -1 &&
      el.attrs["class"] === "sf-note sf-paste-warn" &&
      drive("direct") === null;
  })());
ok("the hyperscaler email door's note is the " +
  "steps only — the naming call is gone, the note " +
  "still rides into the door's kit",
  contentSrc.indexOf("namePasteWarn(emPaste,") === -1 &&
  contentSrc.indexOf(
    '"The " + formLane.label + " email complaint"') === -1 &&
  contentSrc.indexOf("kitNodes.push(emPaste);") !== -1);
ok("the WHY survives only inside the compose — " +
  "the lib's PASTE_NOTE is byte-unchanged (the " +
  "RC09 settlement)",
  SA.PASTE_NOTE ===
    "The complaint was too long for a direct email " +
    "link, so Spam Avenger copied it to your " +
    "clipboard instead.\n\n" +
    "Click in this box, press Ctrl+A (Cmd+A on a " +
    "Mac) to select this note, then press Ctrl+V " +
    "(Cmd+V on a Mac) to paste the full complaint " +
    "in its place, then click Send.");

// ---------- the sibling audit's shape facts ----------
ok("the link FORM kit is undisturbed — its own " +
  "two-argument accordion call stands as RC14 " +
  "left it (the default Report details label)",
  contentSrc.indexOf(
    'payloadKitAccordion(lKitNodes, "linkhost")') !== -1 &&
  contentSrc.indexOf(
    'label || "Report details \\u2014 click for ' +
    'details"') !== -1);
ok("the disclosure census: twelve calls plus the " +
  "definition (RC20 re-pin, v1.0.131: the count " +
  "stands, the composition moved — the payload " +
  "email block's call is deleted (item 20) and " +
  "the payload no-action rows' collapse is the " +
  "twelfth call now)",
  count(contentSrc, "payloadKitAccordion(") === 13,
  "got " + count(contentSrc, "payloadKitAccordion("));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
