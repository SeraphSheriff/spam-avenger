// Spam Avenger — the RC11 grammar test. Born with
// v1.0.106 (the v1.0.88 RC11 package, Michael's rulings,
// Dec 5 2026):
//   (1) The color grammar: GREEN (#1e8e3e) means the
//       action sends an EMAIL (opens a Gmail compose,
//       one click) and never carries a ↗; BLUE (#1a73e8)
//       means the action opens a FORM on a website,
//       always in a new tab, and always carries ↗ — the
//       arrow is a promise a new tab definitely opens,
//       and an email compose's tab behavior depends on
//       the user's own Gmail setup, so green never makes
//       that promise. Known fix: the Safe Browsing row
//       was a form wearing green; it is blue now.
//   (2) Accordion headers are dressed by their CONTENTS
//       at settle time (saPaintSectionToggles): all
//       email -> green, all form -> blue, both kinds ->
//       the mixed dress (green fill, 9px solid blue
//       frame, sf-acc-mixed). The walk button wears the
//       neutral class — it is neither kind and casts no
//       vote. Slate (PID) is never repainted.
//   (3) Order: Payload domains renders ABOVE the Blocked
//       lanes group; Blocked is the last working section,
//       directly above the PID divider, PID last.
//   (4) The header: an RC build reads "Spam Avenger ·
//       RC12.88" — RC<counter>.<target release minor> —
//       and the internal build number (1.0.106) appears
//       nowhere in it. Published builds keep name +
//       plain version.
//   (5) The legend states the grammar, with a chip
//       marker for the framed entry.
// Run: node tests/test-v1105-rc11-grammar.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const cssSrc = fs.readFileSync(
  path.join(ROOT, "panel.css"), "utf8");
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

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.88", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC17.88 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);

// ---------- (4) the header ----------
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
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: saHeaderText extracts and loads",
  typeof hdrSandbox.saHeaderText === "function");
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC11.88' (this file's own " +
  "RC11-era example values)",
  hdrSandbox.saHeaderText("RC11.88", "1.0.105") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC11.88");
ok("header: the internal version appears nowhere in " +
  "an RC build's header",
  hdrSandbox.saHeaderText("RC11.88", "1.0.105")
    .indexOf("1.0.105") === -1 &&
  hdrSandbox.saHeaderText("RC11.88", "1.0.105")
    .indexOf("(") === -1);
ok("header: a published build still reads name · " +
  "plain version",
  hdrSandbox.saHeaderText("", "1.0.88") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 1.0.88");
ok("header: showPanel's version span renders empty " +
  "in RC mode (the span and its click stay)",
  contentSrc.indexOf('SA_BUILD_LABEL ? ""') !== -1 &&
  contentSrc.indexOf(
    'SA_BUILD_LABEL ? " (" + SF_VERSION + ")"') === -1);

// ---------- (1) the grammar on the action rows ----------
ok("grammar: Safe Browsing row is BLUE (a form) — the " +
  "green dress is gone",
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-sb", "sf-btn-blue",') !== -1 &&
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-sb", "sf-btn-green",') === -1);
ok("grammar: Forward row stays green with the empty " +
  "glyph (an email; no tab promise)",
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-fwd", "sf-btn-green",') !== -1 &&
  contentSrc.indexOf(
    '"sf-fwd-phish", "")') !== -1);
ok("grammar: FTC row stays blue with the default \u2197",
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-ftc", "sf-btn-blue",') !== -1);
ok("grammar: actionRow's default glyph is still \u2197 " +
  "and \"\" still suppresses it",
  contentSrc.indexOf('if (glyphChar !== "") {') !== -1 &&
  contentSrc.indexOf(
    'glyphChar == null ? "\\u2197" : glyphChar') !== -1);

// ---------- (1) the walk button is neutral ----------
const payloadSecSrc = slice("function renderPayloadSection",
  "function runLaneGating");
ok("walk: the Walk the redirects button wears " +
  "sf-btn-neutral, not a lane color",
  payloadSecSrc.indexOf(
    '"class": "sf-btn-neutral",') !== -1 &&
  payloadSecSrc.indexOf(
    '"class": "sf-btn-blue",\n        "type": "button", ' +
    '"id": "sf-payload-walk"') === -1 &&
  payloadSecSrc.indexOf('"id": "sf-payload-walk"') !== -1);
ok("walk: neutral CSS — plain chrome in the " +
  "permission-button family (white, hairline border)",
  /button\.sf-btn-neutral\s*\{\s*background: #fff;/
    .test(cssSrc) &&
  /button\.sf-btn-neutral\s*\{[^}]*border: 1px solid #dadce0/
    .test(cssSrc) &&
  /button\.sf-btn-neutral:hover\s*\{\s*background: #f1f3f4/
    .test(cssSrc));

// ---------- (2) the mixed dress ----------
ok("mixed CSS: green toggle framed in 9px solid " +
  "#1a73e8, box-sizing border-box restated",
  /button\.sf-acc-toggle\.sf-acc-mixed\s*\{\s*border: 9px solid #1a73e8;\s*box-sizing: border-box;/
    .test(cssSrc));
ok("paint: the three paint functions are defined",
  contentSrc.indexOf(
    "function saSectionKindOf(panel) {") !== -1 &&
  contentSrc.indexOf(
    "function saPaintSectionToggle(sec) {") !== -1 &&
  contentSrc.indexOf(
    "function saPaintSectionToggles(acc) {") !== -1);
ok("paint: makeAccordion registers its sections and " +
  "returns the registry",
  contentSrc.indexOf("var sections = [];") !== -1 &&
  contentSrc.indexOf("sections.push(sec);") !== -1 &&
  contentSrc.indexOf("sections: sections };") !== -1);
ok("paint: regroupLanes paints BEFORE it regroups " +
  "(a repainted header sorts as the color it wears)",
  contentSrc.indexOf(
    "try { saPaintSectionToggles(acc); } catch (e) {}") !== -1 &&
  contentSrc.indexOf(
    "try { saPaintSectionToggles(acc); } catch (e) {}") <
  contentSrc.indexOf(
    "try { saRegroupStack(stack); } catch (e) {}"));

// ---------- (2) the paint, driven ----------
// Fake DOM with the childNodes shape the paint walks.
function FakeEl(tag) {
  this.tagName = tag; this.children = [];
  this.className = ""; this.id = ""; this.style = {};
  this.parent = null;
}
Object.defineProperty(FakeEl.prototype, "childNodes", {
  get: function () { return this.children; }
});
FakeEl.prototype.appendChild = function (c) {
  if (c.parent) {
    const i = c.parent.children.indexOf(c);
    if (i !== -1) c.parent.children.splice(i, 1);
  }
  c.parent = this; this.children.push(c); return c;
};
FakeEl.prototype.insertBefore = function (c, ref) {
  if (c.parent) {
    const i = c.parent.children.indexOf(c);
    if (i !== -1) c.parent.children.splice(i, 1);
  }
  c.parent = this;
  const at = ref ? this.children.indexOf(ref) : -1;
  if (at === -1) this.children.push(c);
  else this.children.splice(at, 0, c);
  return c;
};
function el(tag, cls) {
  const e = new FakeEl(tag);
  e.className = cls || "";
  return e;
}
function panelWith() {
  const p = el("div", "sf-acc-panel");
  for (let i = 0; i < arguments.length; i++) {
    const wrap = el("div", "sf-complaint");
    wrap.appendChild(el("button", arguments[i]));
    p.appendChild(wrap);
  }
  return p;
}
const paintApi = vm.runInNewContext(
  extractFn(contentSrc, "saSectionKindOf") + "\n" +
  extractFn(contentSrc, "saPaintSectionToggle") + "\n" +
  extractFn(contentSrc, "saPaintSectionToggles") +
  "\n;({ saSectionKindOf: saSectionKindOf," +
  " saPaintSectionToggle: saPaintSectionToggle," +
  " saPaintSectionToggles: saPaintSectionToggles });",
  {});
ok("paint: the paint functions evaluate",
  typeof paintApi.saSectionKindOf === "function" &&
  typeof paintApi.saPaintSectionToggle === "function");
ok("kind: all-email contents classify green",
  paintApi.saSectionKindOf(
    panelWith("sf-btn-green", "sf-btn-green")) === "green");
ok("kind: all-form contents classify blue",
  paintApi.saSectionKindOf(
    panelWith("sf-btn-blue")) === "blue");
ok("kind: both kinds classify mixed",
  paintApi.saSectionKindOf(
    panelWith("sf-btn-green", "sf-btn-blue")) === "mixed");
ok("kind: the neutral walk button casts no vote — a " +
  "form-only payload with the walk classifies blue, " +
  "an email-only one green",
  paintApi.saSectionKindOf(panelWith(
    "sf-btn-blue", "sf-btn-neutral")) === "blue" &&
  paintApi.saSectionKindOf(panelWith(
    "sf-btn-green", "sf-btn-neutral")) === "green");
ok("kind: a panel with no colored button classifies " +
  "null (the creation dress stands)",
  paintApi.saSectionKindOf(panelWith("sf-perm-btn")) === null &&
  paintApi.saSectionKindOf(el("div", "sf-acc-panel")) === null);

function painted(toggleCls, panel) {
  const t = el("button", toggleCls);
  paintApi.saPaintSectionToggle({ toggle: t, panel: panel });
  return t.className;
}
ok("paint: a blue-created toggle over mixed contents " +
  "takes the framed dress (green + sf-acc-mixed)",
  painted("sf-acc-toggle sf-btn-blue",
    panelWith("sf-btn-green", "sf-btn-blue")) ===
    "sf-acc-toggle sf-btn-green sf-acc-mixed");
ok("paint: a green-created toggle over all-form " +
  "contents is corrected to blue",
  painted("sf-acc-toggle sf-btn-green",
    panelWith("sf-btn-blue")) ===
    "sf-acc-toggle sf-btn-blue");
ok("paint: a truthful toggle keeps its dress",
  painted("sf-acc-toggle sf-btn-green",
    panelWith("sf-btn-green")) ===
    "sf-acc-toggle sf-btn-green");
ok("paint: an already-framed toggle repaints cleanly " +
  "(no class pile-up)",
  painted("sf-acc-toggle sf-btn-green sf-acc-mixed",
    panelWith("sf-btn-green", "sf-btn-blue")) ===
    "sf-acc-toggle sf-btn-green sf-acc-mixed");
ok("paint: the PID slate toggle is never repainted, " +
  "whatever its panel holds",
  painted("sf-acc-toggle sf-btn-slate",
    panelWith("sf-btn-green")) ===
    "sf-acc-toggle sf-btn-slate");
ok("paint: a contents-less panel leaves the toggle " +
  "as created",
  painted("sf-acc-toggle sf-btn-blue",
    el("div", "sf-acc-panel")) ===
    "sf-acc-toggle sf-btn-blue");

// ---------- (3) Blocked last, driven ----------
// The RC10-broken arrangement: the Blocked group sits
// above the divider, and the payload section landed
// between the divider and the PID toggle (its insert
// found the divider stranded above the PID toggle
// after a settle). RC10's conditional step left the
// group on top of the payload; RC11 normalizes the
// tail outright.
const regroupApi = vm.runInNewContext(
  extractFn(contentSrc, "saLaneGroupOf") + "\n" +
  extractFn(contentSrc, "saRegroupStack") +
  "\n;({ saRegroupStack: saRegroupStack });", {});
function sec(stack, id, cls) {
  const t = el("button", cls); t.id = id + "-toggle";
  const p = el("div", "sf-acc-panel"); p.id = id + "-panel";
  stack.appendChild(t); stack.appendChild(p);
  return { toggle: t, panel: p };
}
function rowEl(stack, id, cls) {
  const t = el("button", cls); t.id = id + "-toggle";
  const label = el("span", "sf-acc-label");
  t.appendChild(label);
  stack.appendChild(t);
  const s = el("p", "sf-fine sf-status");
  stack.appendChild(s);
  return t;
}
const stack = el("div", "sf-stack");
sec(stack, "sf-sec-complaint", "sf-acc-toggle sf-btn-green");
rowEl(stack, "sf-sec-ftc", "sf-acc-toggle sf-btn-blue");
rowEl(stack, "sf-sec-fwd", "sf-acc-toggle sf-btn-green");
const blocked = el("div", "sf-blocked-group");
stack.appendChild(blocked);
const divider = el("hr", "sf-pid-divider");
stack.appendChild(divider);
const payload = sec(stack, "sf-sec-payload",
  "sf-acc-toggle sf-btn-green sf-acc-mixed");
const pid = sec(stack, "sf-sec-pid",
  "sf-acc-toggle sf-btn-slate");
regroupApi.saRegroupStack(stack);
const kids = stack.children;
ok("order: the payload toggle renders ABOVE the " +
  "Blocked lanes group",
  kids.indexOf(payload.toggle) < kids.indexOf(blocked));
ok("order: the Blocked group sits directly above " +
  "the PID divider",
  kids[kids.indexOf(divider) - 1] === blocked);
ok("order: the PID unit closes the stack below the " +
  "group",
  kids[kids.length - 1] === pid.panel &&
  kids[kids.indexOf(pid.toggle) - 1] === divider);
const beforeTail = kids.slice();
regroupApi.saRegroupStack(stack);
ok("order: the tail normalization is idempotent",
  stack.children.length === beforeTail.length &&
  stack.children.every(function (c, i) {
    return c === beforeTail[i];
  }));

// ---------- (5) the legend ----------
ok("legend: the green line states the grammar",
  contentSrc.indexOf(" green \\u2014 an email: one click " +
    "opens it in Gmail, ready to send.") !== -1);
ok("legend: the blue line states the grammar (the " +
  "\u2197 is the new-tab promise)",
  contentSrc.indexOf(" blue \\u2014 a form on a website: " +
    "the \\u2197 means it opens in a new tab.") !== -1);
ok("legend: the framed line states both kinds inside",
  contentSrc.indexOf(" green with a blue frame \\u2014 " +
    "both kinds inside: an email and a form.") !== -1);
ok("legend: the slate line is the standing one",
  contentSrc.indexOf(" slate \\u2014 a different road: " +
    "not a report, but a legal demand to have your " +
    "data deleted.") !== -1);
ok("legend: the old color meanings are gone (green " +
  "is not 'does the work', blue is not 'a few steps')",
  contentSrc.indexOf("Spam Avenger does the work; " +
    "you just review and send.") === -1 &&
  contentSrc.indexOf("needs a few steps from you, " +
    "and I'll guide you through them.") === -1);
ok("legend: the framed entry's marker renders as an " +
  "empty chip, not a dot",
  contentSrc.indexOf(
    'e[0] === "sf-dot-mixed" ? "" : "\\u25CF"') !== -1 &&
  /\.sf-dot-mixed\s*\{[^}]*background: #1e8e3e/
    .test(cssSrc) &&
  /\.sf-dot-mixed\s*\{[^}]*border: 3px solid #1a73e8/
    .test(cssSrc));
ok("legend: the collapse behavior and the " +
  "saLegendCollapsed key are untouched",
  contentSrc.indexOf(
    "store.set({ saLegendCollapsed: collapsed })") !== -1 &&
  contentSrc.indexOf(
    'legendStore.get("saLegendCollapsed"') !== -1 &&
  contentSrc.indexOf('"id": "sf-legend-toggle"') !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
