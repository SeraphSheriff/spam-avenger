// Spam Avenger v1.0.131 (the v1.0.89 RC20 package) —
// queued-fixes.md item 20: the Payload domains
// section, decluttered. Michael's RC19 live test
// (Dec 12 2026): RC19's link host lane is "much
// better all fixed now"; the remaining clutter is
// in the payload section, on the Google Forms
// receipt specimen. (1) The furniture entries —
// schema.org, googleapis.com, gstatic.com — each
// show their full blue furniture note on first
// paint with nothing to do in them: "anything
// that doesn't have a button hidden and nothing
// to act on should be collapsed." (2) The
// forms.gle registrar leg and the host leg each
// carry a "Report details — click for details"
// accordion whose only content is a blue box
// repeating the paste instruction the green
// button already carries ("Open in Gmail —
// Ctrl+A, Ctrl+V, Send") — and the fold hides
// the button: "that accordion report details for
// the registrar can just go away… we can get rid
// of that." (3) The same two shapes audited
// panel-wide (the §19 sibling-audit pattern).
//
// What this file pins:
//   - identity: manifest 1.0.131, SA_BUILD_LABEL
//     RC20.89, the header composition.
//   - the no-action payload rows (furniture-only,
//     covered-by-sender, benign): one collapsed
//     line each — the domain and "— click for
//     details" on the toggle, the note (and, for a
//     benign row, its redirect provenance) inside
//     the collapse, the note texts byte-unchanged,
//     no standalone domain line, no action button.
//     DRIVEN on fixtures, not just source-read.
//   - the payload email legs: the instruction-only
//     Report details accordion is DELETED — the
//     block appends only its actions row, the
//     button stands on the face outside any
//     display:none container in both fit modes,
//     its label still tells the truth, and the
//     steps string renders nowhere in the block.
//     DRIVEN in paste and direct modes.
//   - the Netcraft leg's accordion is unchanged:
//     explainer inside, button after it on the
//     face (it was not indicted — its details
//     hold the actual evidence text).
//   - the audit's clean shapes stay clean: the
//     sender form kits keep their accordions ahead
//     of their actions rows (buttons outside the
//     fold), the Blocked lanes group starts
//     collapsed, the walk's explainer stays behind
//     its own label, the header details start
//     collapsed. The disclosure census stands at
//     twelve calls + definition — composition
//     moved (email block out, no-action collapse
//     in), count unchanged.
//
// Live behavior rests on Michael's live test.

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");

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
function fakeH(tag, attrs) {
  const el = { tagName: (tag || "").toUpperCase(),
    attrs: attrs || {}, children: [], style: {},
    textContent: "",
    appendChild: function (c) {
      el.children.push(c); return c;
    },
    addEventListener: function () {},
    setAttribute: function (k, v) {
      el.attrs[k] = v;
    } };
  for (let i = 2; i < arguments.length; i++) {
    el.children.push(arguments[i]);
  }
  return el;
}
function textOf(node) {
  if (node == null) return "";
  if (typeof node === "string") return node;
  let t = node.textContent || "";
  (node.children || []).forEach(function (c) {
    t += textOf(c);
  });
  return t;
}
function findAll(node, pred, out) {
  out = out || [];
  if (!node || typeof node !== "object") return out;
  if (pred(node)) out.push(node);
  (node.children || []).forEach(function (c) {
    findAll(c, pred, out);
  });
  return out;
}

// ---------- identity ----------
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const sb = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"), sb);
  ok("drive: the header composes name + RC20.89 tag " +
    "(the internal version absent)",
    sb.saHeaderText("RC20.89", "1.0.131") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC20.89" &&
    sb.saHeaderText("RC20.89", "1.0.131")
      .indexOf("1.0.131") === -1);
})();

// ---------- item 1: the no-action rows collapse ----------
const rowSeg = segBetween(contentSrc,
  "function payloadRowEl(pd)", "function renderPayloadSection()");
ok("payloadRowEl located for the pins", rowSeg.length > 0);
ok("the no-action gate: bareNoteRow stands on the " +
  "three early-return flags, and the plain domain " +
  "line renders only for unlegged rows WITH legs",
  rowSeg.indexOf(
    "var bareNoteRow = !!(pd.coveredBySender ||") !== -1 &&
  rowSeg.indexOf("if (!leggedRow && !bareNoteRow) {") !== -1);
ok("one collapse helper serves all three rows — " +
  "the domain and '— click for details' on the " +
  "toggle, via the accordion's label parameter",
  rowSeg.indexOf("function collapseNotes(nodes) {") !== -1 &&
  rowSeg.indexOf('key + "-note", pd.domain +') !== -1 &&
  rowSeg.indexOf(
    '" \\u2014 click for details"') !== -1 &&
  count(rowSeg, "return collapseNotes(") === 3);
ok("the three note texts are byte-unchanged — " +
  "only their placement moved",
  rowSeg.indexOf(
    '"page furniture \\u2014 an image the message "') !== -1 &&
  rowSeg.indexOf(
    '"This is the sender\\u2019s own domain \\u2014 the "') !== -1 &&
  rowSeg.indexOf(
    '"A major platform \\u2014 the link\\u2019s decoy "') !== -1 &&
  rowSeg.indexOf(
    '"the walk found it."') !== -1);
ok("a legged row still appends its redirect " +
  "provenance to its face (the RC10 settlement " +
  "stands for rows with lanes)",
  rowSeg.indexOf("viaNodes.forEach(function (n) {") !== -1 &&
  rowSeg.indexOf("return collapseNotes(viaNodes);") <
    rowSeg.indexOf("viaNodes.forEach(function (n) {"));

function driveRow(pd) {
  const sb = {
    window: { SpamAvenger: {
      defangUrl: function (u) { return u; } } },
    h: fakeH
  };
  vm.runInNewContext(
    extractFn(contentSrc, "payloadKitAccordion") + "\n" +
    extractFn(contentSrc, "payloadRowEl"), sb);
  return sb.payloadRowEl(pd);
}
function rowShape(name, pd, label, noteBits, nodeCount) {
  const w = driveRow(pd);
  const wraps = findAll(w, function (e) {
    return e.attrs["class"] === "sf-fallback-wrap";
  });
  const toggles = findAll(w, function (e) {
    return e.attrs["class"] === "sf-fallback-toggle";
  });
  const bodies = findAll(w, function (e) {
    return e.attrs["class"] === "sf-fallback-body";
  });
  const domainLines = findAll(w, function (e) {
    return e.attrs["class"] === "sf-payload-domain";
  });
  const actionBtns = findAll(w, function (e) {
    return e.tagName === "BUTTON" &&
      e.attrs["class"] !== "sf-fallback-toggle";
  });
  const body = bodies[0];
  ok(name + ": one collapsed line — the toggle " +
    "carries the domain, the body starts hidden, " +
    "no domain line, no action button",
    w.children.length === 1 && wraps.length === 1 &&
    toggles.length === 1 && bodies.length === 1 &&
    toggles[0].children[1] === label &&
    toggles[0].attrs["aria-expanded"] === "false" &&
    body.style.display === "none" &&
    domainLines.length === 0 && actionBtns.length === 0);
  ok(name + ": the note rides inside the collapse",
    !!body && body.children.length === nodeCount &&
    noteBits.every(function (bit) {
      return textOf(body).indexOf(bit) !== -1;
    }),
    body ? textOf(body) : "no body");
}
rowShape("furniture row (schema.org)",
  { domain: "schema.org", furnitureOnly: true,
    registrarInfo: null },
  "schema.org \u2014 click for details",
  ["page furniture", "no complaint was prepared"], 1);
rowShape("covered-by-sender row",
  { domain: "eyefix.fun", coveredBySender: true,
    registrarInfo: null },
  "eyefix.fun \u2014 click for details",
  ["sender\u2019s own domain", "Nothing is duplicated"], 1);
rowShape("benign walk row (instagram.com)",
  { domain: "instagram.com", benign: true,
    registrarInfo: null,
    viaRedirect: { parentDomain: "eyefix.fun",
      chain: ["https://l.eyefix.fun/x",
        "https://instagram.com/"] } },
  "instagram.com \u2014 click for details",
  ["Behind a redirect from eyefix.fun",
   "the walk found it.", "decoy"], 3);

// ---------- item 2: the email legs' accordion is deleted ----------
const ebSeg = segBetween(contentSrc,
  "function payloadEmailBlock(complaint, launchKey,",
  "function payloadRowEl(pd)");
ok("payloadEmailBlock located for the pins",
  ebSeg.length > 0);
ok("the block carries no accordion and no note — " +
  "no payloadKitAccordion call, no text " +
  "substitution, no paste-warning element",
  ebSeg.indexOf("payloadKitAccordion(") === -1 &&
  ebSeg.indexOf("paste.textContent") === -1 &&
  ebSeg.indexOf("sf-paste-warn") === -1 &&
  ebSeg.indexOf("Click the button below") === -1);
ok("the deletion is recorded in the block (the " +
  "RC20 comment names the ruling)",
  ebSeg.indexOf("RC20, queued-fixes.md item 20") !== -1 &&
  ebSeg.indexOf("DELETED") !== -1);
ok("the legs still route through the one block — " +
  "registrar and host call sites unchanged",
  count(contentSrc,
    "wrap.appendChild(payloadEmailBlock(") === 3 &&
  count(contentSrc,
    "pd.domain + \"|registrar\", regWarnName));") === 2 &&
  contentSrc.indexOf(
    "payloadEmailBlock(pd.hostComplaint,") !== -1);
ok("the steps string renders exactly once in the " +
  "panel source — inside pasteWarnEl, which the " +
  "payload legs no longer render (the link host " +
  "lane and the hyperscaler door keep their own " +
  "settled shapes)",
  count(contentSrc,
    '"Click the button below. In the draft that "') === 1);

function driveBlock(mode) {
  const sb = {
    window: { SpamAvenger: {
      fitGivenComplaint: function () {
        return { mode: mode };
      } } },
    accountIndex: function () { return 0; },
    h: fakeH,
    payloadLaunched: {},
    payloadCompose: function () {},
    saBadgeOnElement: function () {}
  };
  vm.runInNewContext(
    extractFn(contentSrc, "pasteWarnEl") + "\n" +
    extractFn(contentSrc, "payloadEmailBlock"), sb);
  return sb.payloadEmailBlock(
    { to: "abuse@x.example", body: "text" },
    "x.example|registrar", "name");
}
[["paste", "Open in Gmail \u2014 Ctrl+A, Ctrl+V, Send"],
 ["direct", "Open in Gmail \u2014 just click Send"]]
.forEach(function (pair) {
  const w = driveBlock(pair[0]);
  const hidden = findAll(w, function (e) {
    return e.style && e.style.display === "none";
  });
  const warns = findAll(w, function (e) {
    return (e.attrs["class"] || "")
      .indexOf("sf-paste-warn") !== -1 ||
      (e.attrs["class"] || "")
      .indexOf("sf-fallback") !== -1;
  });
  const btns = findAll(w, function (e) {
    return e.tagName === "BUTTON";
  });
  ok("drive (" + pair[0] + "): the block appends " +
    "only its actions row — the button on the " +
    "face, outside any hidden container, its " +
    "label telling the truth",
    w.children.length === 1 &&
    w.children[0].attrs["class"] === "sf-actions" &&
    btns.length === 1 &&
    w.children[0].children[0] === btns[0] &&
    textOf(btns[0]) === pair[1] &&
    hidden.length === 0 && warns.length === 0,
    "children=" + w.children.length +
      " btns=" + btns.length +
      " hidden=" + hidden.length);
});

// ---------- the Netcraft leg is unchanged ----------
const ncSeg = segBetween(contentSrc,
  "// --- the Netcraft leg (v1.0.106, RC12) ---",
  "function renderPayloadSection()");
ok("the Netcraft leg keeps its shape: the " +
  "explainer rides in its collapsed disclosure " +
  "and the button follows on the face (its " +
  "details hold the evidence text — not indicted)",
  ncSeg.indexOf("payloadKitAccordion([") !== -1 &&
  ncSeg.indexOf(
    '"Netcraft blocks reported phish in browser "') !== -1 &&
  ncSeg.indexOf("payloadKitAccordion([") <
    ncSeg.indexOf(
      'h("div", { "class": "sf-actions" }, nBtn)'));

// ---------- item 3: the audit's clean shapes stay clean ----------
ok("the sender form kits keep their accordions " +
  "ahead of their actions rows — the buttons " +
  "stand outside the fold",
  contentSrc.indexOf(
    'payloadKitAccordion(kitNodes, "complaint")') !== -1 &&
  contentSrc.indexOf(
    'payloadKitAccordion(wKitNodes, "website")') !== -1 &&
  contentSrc.indexOf(
    'payloadKitAccordion(lKitNodes, "linkhost")') !== -1 &&
  contentSrc.indexOf(
    'payloadKitAccordion(rKitNodes, "registrar")') !== -1);
ok("the Blocked lanes group starts collapsed " +
  "(explanations only — no button exists in it " +
  "to hide)",
  contentSrc.indexOf("var blockedOpen = false;") !== -1 &&
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 click for details"') !== -1);
ok("the walk's explainer stays behind its own " +
  "collapsed label, its button on the face",
  contentSrc.indexOf(
    '"What the walk does \\u2014 click for details"') !== -1);
ok("the header details start collapsed (facts " +
  "only — no action button lives inside)",
  contentSrc.indexOf(
    'details.style.display = "none";') !== -1);
ok("the disclosure census: twelve calls plus the " +
  "definition — the composition moved (email " +
  "block out, no-action collapse in), the count " +
  "stands",
  count(contentSrc, "payloadKitAccordion(") === 13,
  "got " + count(contentSrc, "payloadKitAccordion("));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
