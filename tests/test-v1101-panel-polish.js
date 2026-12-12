// Spam Avenger — the panel-polish test. Born with
// v1.0.101 (the v1.0.88 RC07 package, Michael's calls,
// Dec 5 2026); extended by v1.0.102 (RC08) with the
// PID-below-Blocked-group closing step and the one-box
// permission asks; extended by v1.0.103 (RC09) with the
// tier-first ordering (Michael overruled color-first:
// users care about effort, and the few-click lanes sat
// strewn between the ones that expand — tier 1 is the
// direct action rows, tier 2 the accordions, color
// within tier), Forward's plain label (no \u2197 — it
// opens a Gmail compose, not a website), and the Blocked
// lanes group as an accordion with a truthful header.
// Extended by v1.0.106 (RC12): the ordering key is
// COLOR BLOCKS now (Michael's RC11 live-test ruling
// superseded the tier sort — greens together, blues
// together, framed/mixed next, Blocked, PID), and the
// legend's unset default starts collapsed. The RC07
// package:
//   (1) Lane ordering by effort: the stack regroups at
//       each render settle point — green lanes (Spam
//       Avenger does the work) first in their existing
//       relative order, then blue (guided), then the PID
//       lane last. The regroup is a settle-time DOM
//       permutation (saRegroupStack), NOT a factory
//       change: makeAccordion still appends in creation
//       order (test-v1064 pins that), and non-lane stack
//       children keep their exact slots.
//   (2) The "Not Spam but still unwanted" (PID) lane
//       leaves blue for SLATE (sf-btn-slate, #54606a): it
//       is not a report — it drafts a statutory
//       data-deletion demand — and blue means "guided
//       report" everywhere else. A hairline divider
//       (.sf-pid-divider) rides directly above it; the
//       legit bucket's PID promotion hides the divider
//       and is exempt from the regroup (the v1.0.72
//       promotion owns that layout).
//   (3) The color legend gains the slate entry and goes
//       collapsible behind a "Button colors" disclosure
//       toggle; the choice persists under
//       saLegendCollapsed (fresh installs start
//       expanded).
// Run: node tests/test-v1101-panel-polish.js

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

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);

// ---------- (2) the PID lane in slate, under a divider ----------
ok("PID section is created with sf-btn-slate",
  contentSrc.indexOf(
    'acc.section("sf-sec-pid", "sf-btn-slate"') !== -1);
ok("PID section is no longer created blue",
  contentSrc.indexOf(
    'acc.section("sf-sec-pid", "sf-btn-blue"') === -1);
ok("the PID divider is created with the lane",
  contentSrc.indexOf('"class": "sf-pid-divider"') !== -1 &&
  contentSrc.indexOf('"id": "sf-pid-divider"') !== -1);
ok("slate CSS: accordion toggle in #54606a with a darker hover",
  /button\.sf-acc-toggle\.sf-btn-slate\s*\{\s*background: #54606a/
    .test(cssSrc) &&
  /sf-acc-toggle\.sf-btn-slate:hover\s*\{\s*background: #45515a/
    .test(cssSrc));
ok("slate CSS: .sf-actions family carries the same hexes",
  /\.sf-actions button\.sf-btn-slate\s*\{\s*background: #54606a/
    .test(cssSrc));
ok("slate is full-strength (no opacity/graying trick on the class)",
  !/sf-btn-slate[^}]*opacity/.test(cssSrc));
ok("divider CSS mirrors the blocked-group hairline",
  /\.sf-pid-divider\s*\{[^}]*border-top: 1px solid #dadce0/
    .test(cssSrc));
ok("legend dot for slate in the button's hex",
  /\.sf-dot-slate\s*\{\s*color: #54606a;?\s*\}/.test(cssSrc));

// ---------- (3) the legend: slate entry + collapsible ----------
ok("legend lists the slate entry in the panel's voice",
  contentSrc.indexOf("sf-dot-slate") !== -1 &&
  contentSrc.indexOf(" slate \\u2014 a different road: not a " +
    "report, but a legal demand to have your data deleted.")
    !== -1);
ok("legend entries state the RC11 grammar (green = an " +
  "email, blue = a form, the framed entry for both kinds)",
  contentSrc.indexOf(" green \\u2014 an email: one click " +
    "opens it in Gmail, ready to send.") !== -1 &&
  contentSrc.indexOf(" blue \\u2014 a form on a website: " +
    "the \\u2197 means it opens in a new tab.") !== -1 &&
  contentSrc.indexOf(" green with a blue frame \\u2014 both " +
    "kinds inside: an email and a form.") !== -1 &&
  contentSrc.indexOf("sf-dot-mixed") !== -1);
ok("the legend is wrapped in a disclosure toggle + wrap",
  contentSrc.indexOf('"class": "sf-legend-toggle"') !== -1 &&
  contentSrc.indexOf('"class": "sf-legend-wrap"') !== -1 &&
  contentSrc.indexOf('"id": "sf-legend-toggle"') !== -1);
ok("legend wrap/toggle CSS present",
  cssSrc.indexOf(".sf-legend-wrap") !== -1 &&
  cssSrc.indexOf(".sf-legend-toggle") !== -1);
ok("the legend still inserts directly above the stack",
  contentSrc.indexOf("body.insertBefore(legend, stack)") !== -1);
ok("collapse state persists under saLegendCollapsed (set on click)",
  contentSrc.indexOf(
    "store.set({ saLegendCollapsed: collapsed })") !== -1);
ok("the stored choice is read back and applied on render",
  contentSrc.indexOf(
    'legendStore.get("saLegendCollapsed"') !== -1 &&
  contentSrc.indexOf("setLegendCollapsed(true)") !== -1);
ok("RC12: fresh installs start COLLAPSED (toggle born " +
  "aria-expanded=false, the collapsed default applied " +
  "synchronously; a stored preference still wins)",
  /"id": "sf-legend-toggle", "aria-expanded": "false"/
    .test(contentSrc) &&
  contentSrc.indexOf("setLegendCollapsed(true);") !== -1 &&
  contentSrc.indexOf(
    'typeof res.saLegendCollapsed ===') !== -1);

// ---------- (1) the regroup: wiring ----------
ok("saLaneGroupOf + saRegroupStack are defined",
  contentSrc.indexOf(
    "function saLaneGroupOf(toggle, unitEls) {") !== -1 &&
  contentSrc.indexOf("function saRegroupStack(stack) {") !== -1);
// RC15 re-pin: back to FOUR settle points — RC14's
// fifth (the post-grant refresh) is deleted with the
// grant machinery (item 15).
ok("regroupLanes runs at the four settle points " +
  "(RC15 re-pin of the RC14 five: the post-grant " +
  "refresh is deleted with the grant machinery)",
  (contentSrc.match(/regroupLanes\(\);/g) || []).length === 4,
  "got " + (contentSrc.match(/regroupLanes\(\);/g) || []).length);
ok("the legit bucket is exempt from the regroup",
  contentSrc.indexOf('if (a.bucket === "legit") return;') !== -1);
ok("the legit promotion hides the divider it strands",
  contentSrc.indexOf(
    'stack.querySelector(".sf-pid-divider")') !== -1 &&
  contentSrc.indexOf(
    'pidDivider.style.display = "none"') !== -1);
ok("makeAccordion is untouched (factory still appends in order)",
  contentSrc.indexOf("stack.appendChild(tgl);\n" +
    "      stack.appendChild(panel);") !== -1);

// ---------- (1) the regroup: extract + drive ----------
// Fake DOM with the move semantics saRegroupStack relies
// on (appendChild / insertBefore relocate a node that
// already has a parent).
function FakeEl(tag) {
  this.tagName = tag; this.children = []; this.className = "";
  this.id = ""; this.style = {}; this.parent = null;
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

function extractFn(name) {
  const start = contentSrc.indexOf("function " + name + "(");
  if (start === -1) return "";
  let depth = 0, end = -1;
  for (let i = contentSrc.indexOf("{", start);
       i < contentSrc.length; i++) {
    if (contentSrc[i] === "{") depth++;
    else if (contentSrc[i] === "}") {
      depth--; if (!depth) { end = i; break; }
    }
  }
  return contentSrc.slice(start, end + 1);
}
const regroupSrc = extractFn("saLaneGroupOf") + "\n" +
  extractFn("saRegroupStack");
ok("both regroup functions extract cleanly",
  regroupSrc.indexOf("saLaneGroupOf") !== -1 &&
  regroupSrc.indexOf("saRegroupStack") !== -1);
const api = vm.runInNewContext(regroupSrc +
  "\n;({ saLaneGroupOf: saLaneGroupOf," +
  " saRegroupStack: saRegroupStack });", {});
ok("regroup functions evaluate",
  typeof api.saLaneGroupOf === "function" &&
  typeof api.saRegroupStack === "function");

function el(tag, id, cls) {
  const e = new FakeEl(tag);
  e.id = id || ""; e.className = cls || "";
  return e;
}
function section(stack, id, cls) {
  const t = el("button", id + "-toggle", "sf-acc-toggle " + cls);
  const p = el("div", id + "-panel", "sf-acc-panel");
  stack.appendChild(t); stack.appendChild(p);
  return { toggle: t, panel: p };
}
function row(stack, id, cls, statusId) {
  const t = el("button", id + "-toggle", "sf-acc-toggle " + cls);
  stack.appendChild(t);
  let s = null;
  if (statusId) {
    s = el("p", statusId, "sf-fine sf-status");
    stack.appendChild(s);
  }
  return { toggle: t, status: s };
}
function toggleOrder(stack) {
  return stack.children
    .filter(function (c) {
      return (" " + c.className + " ")
        .indexOf(" sf-acc-toggle ") !== -1;
    })
    .map(function (c) { return c.id; });
}

if (typeof api.saRegroupStack === "function") {
  // saLaneGroupOf ranks — RC12 (v1.0.106): COLOR BLOCKS.
  // RC09's tier-first key (and its RC11 survival) is
  // superseded by Michael's RC11 live-test ruling: green
  // units 0, blue units 1, mixed (framed) units 2, units
  // in no lane color 3, PID 9. The kind is read off the
  // toggle's own dress — the settle paint has settled it
  // by regroup time — so a unit's shape (action row vs
  // accordion) no longer moves it, and the unit argument
  // is accepted but unread.
  function bareToggle(cls, withLabelSpan) {
    const t = el("button", "x-toggle", "sf-acc-toggle " + cls);
    if (withLabelSpan) {
      t.appendChild(el("span", "", "sf-acc-label"));
    }
    return t;
  }
  function rankOf(cls, withPanel) {
    const t = bareToggle(cls);
    const els = [t];
    if (withPanel) els.push(el("div", "", "sf-acc-panel"));
    else els.push(el("p", "", "sf-fine sf-status"));
    return api.saLaneGroupOf(t, els);
  }
  ok("rank: PID toggle is 9 (always last)",
    api.saLaneGroupOf(el("button", "sf-sec-pid-toggle",
      "sf-acc-toggle sf-btn-slate")) === 9);
  ok("rank (RC12): green is block 0 — row or accordion alike",
    rankOf("sf-btn-green", false) === 0 &&
    rankOf("sf-btn-green", true) === 0);
  ok("rank (RC12): blue is block 1 — row or accordion alike",
    rankOf("sf-btn-blue", false) === 1 &&
    rankOf("sf-btn-blue", true) === 1);
  ok("rank (RC12): the framed mixed dress is block 2, " +
    "no lane color is block 3",
    rankOf("sf-btn-green sf-acc-mixed", true) === 2 &&
    rankOf("sf-btn-slate", false) === 3 &&
    rankOf("sf-btn-slate", true) === 3 &&
    api.saLaneGroupOf(null) === 3);
  ok("rank (RC12): a bare toggle's kind is its dress, " +
    "not the label-span marker",
    api.saLaneGroupOf(bareToggle("sf-btn-green", true)) === 0 &&
    api.saLaneGroupOf(bareToggle("sf-btn-green", false)) === 0);

  // A mixed stack in today's target order (the RC06
  // screenshot's shape): complaint green, FTC blue, SB
  // green, a standing note, website blue, Forward green,
  // registrar green, payload blue, divider, PID, and the
  // Blocked lanes group at the end.
  const stack = el("div", "sf-stack", "sf-stack");
  section(stack, "sf-sec-complaint", "sf-btn-green");
  row(stack, "sf-sec-ftc", "sf-btn-blue", "sf-ftc-status");
  row(stack, "sf-sec-sb", "sf-btn-green", "sf-sb-status");
  const note = el("p", "", "sf-note");
  stack.appendChild(note);
  section(stack, "sf-sec-website", "sf-btn-blue");
  row(stack, "sf-sec-fwd", "sf-btn-green", "sf-fwd-status");
  section(stack, "sf-sec-registrar", "sf-btn-green");
  section(stack, "sf-sec-payload", "sf-btn-blue");
  const divider = el("hr", "sf-pid-divider", "sf-pid-divider");
  stack.appendChild(divider);
  const pid = section(stack, "sf-sec-pid", "sf-btn-slate");
  const blocked = el("div", "sf-blocked-group", "sf-blocked-group");
  stack.appendChild(blocked);

  api.saRegroupStack(stack);
  ok("grouping (RC12): the green block, the blue block, " +
    "PID last — relative order kept inside each block",
    JSON.stringify(toggleOrder(stack)) === JSON.stringify([
      "sf-sec-complaint-toggle", "sf-sec-sb-toggle",
      "sf-sec-fwd-toggle", "sf-sec-registrar-toggle",
      "sf-sec-ftc-toggle", "sf-sec-website-toggle",
      "sf-sec-payload-toggle", "sf-sec-pid-toggle"]),
    "got " + JSON.stringify(toggleOrder(stack)));
  ok("each lane's panel/status still rides directly under it",
    stack.children.every(function (c, i, kids) {
      if ((" " + c.className + " ").indexOf(" sf-acc-panel ") !== -1) {
        return (" " + kids[i - 1].className + " ")
          .indexOf(" sf-acc-toggle ") !== -1;
      }
      if ((" " + c.className + " ").indexOf(" sf-status ") !== -1) {
        return (" " + kids[i - 1].className + " ")
          .indexOf(" sf-acc-toggle ") !== -1;
      }
      return true;
    }));
  ok("the divider sits directly above the PID toggle",
    stack.children[stack.children.indexOf(pid.toggle) - 1]
      === divider);
  // RC08: the PID unit closes the stack — the Blocked
  // group renders ABOVE the divider now, and the PID
  // panel is the stack's last child. (RC07 left the
  // group beneath the lane; Michael's live test called
  // the lane for the very bottom.)
  ok("RC08: the PID lane closes the stack, below the " +
    "Blocked lanes group",
    stack.children[stack.children.length - 1] === pid.panel &&
    stack.children[stack.children.indexOf(divider) - 1]
      === blocked);
  ok("the standing note kept its slot (4th unit boundary)",
    stack.children.indexOf(note) === 6,
    "got index " + stack.children.indexOf(note));

  const before = stack.children.slice();
  api.saRegroupStack(stack);
  ok("a second regroup is a no-op (idempotent)",
    stack.children.length === before.length &&
    stack.children.every(function (c, i) {
      return c === before[i];
    }));

  // Drift: an async lane inserts before the PID toggle,
  // landing between the divider and the lane — the next
  // regroup re-pins the divider and groups the arrival.
  const late = section(stack, "sf-sec-linkhost", "sf-btn-blue");
  stack.insertBefore(late.toggle, pid.toggle);
  stack.insertBefore(late.panel, pid.toggle);
  api.saRegroupStack(stack);
  ok("drift: a late blue accordion joins the blue block",
    JSON.stringify(toggleOrder(stack)) === JSON.stringify([
      "sf-sec-complaint-toggle", "sf-sec-sb-toggle",
      "sf-sec-fwd-toggle", "sf-sec-registrar-toggle",
      "sf-sec-ftc-toggle", "sf-sec-website-toggle",
      "sf-sec-payload-toggle", "sf-sec-linkhost-toggle",
      "sf-sec-pid-toggle"]),
    "got " + JSON.stringify(toggleOrder(stack)));
  ok("drift: the divider is re-pinned above the PID toggle",
    stack.children[stack.children.indexOf(pid.toggle) - 1]
      === divider &&
    stack.children[stack.children.length - 1] === pid.panel);

  // RC08 late arrival: a blocked note lands after the
  // settle and renderBlockedGroup re-appends the group
  // at the stack's end (below the PID unit) — the next
  // regroup moves the divider + PID unit back below it.
  stack.appendChild(blocked);
  ok("late note: the re-appended group sits below the " +
    "PID unit until the next settle",
    stack.children[stack.children.length - 1] === blocked);
  api.saRegroupStack(stack);
  ok("late note: the settle restores PID at the very " +
    "bottom (divider above the toggle, group above the " +
    "divider)",
    stack.children[stack.children.length - 1] === pid.panel &&
    stack.children[stack.children.indexOf(pid.toggle) - 1]
      === divider &&
    stack.children[stack.children.indexOf(divider) - 1]
      === blocked);
}

// ---------- RC08 (v1.0.102): the closing step + the
// one-box permission asks ----------
ok("RC08: saRegroupStack carries the below-the-group " +
  "closing step",
  contentSrc.indexOf(
    'hasClass(now[k], "sf-blocked-group")') !== -1);
ok("RC08: the legit promotion still puts the PID lane " +
  "on top (insertBefore at firstChild)",
  contentSrc.indexOf(
    "stack.insertBefore(pidToggle, stack.firstChild);")
    !== -1);
// RC15 re-pins: the RC10 grant surface is DELETED
// outright (item 15) — no box, no button, no styles,
// no labels.
ok("RC15: NO permission ask is built — the RC10 " +
  "one-box grant surface is deleted outright",
  (contentSrc.match(/"class": "sf-perm-box"/g) || [])
    .length === 0);
ok("RC15: no grant button and no perm-box styles remain",
  (contentSrc.match(/"class": "sf-perm-btn"/g) || [])
    .length === 0 &&
  cssSrc.indexOf(".sf-perm-box") === -1 &&
  cssSrc.indexOf(".sf-perm-btn") === -1);
ok("RC15: every grant label is gone (the shared one " +
  "and both per-check labels)",
  contentSrc.indexOf(
    '"Grant Spam Avenger permission"') === -1 &&
  contentSrc.indexOf(
    '"Grant Spam Avenger permission and check"') === -1 &&
  contentSrc.indexOf(
    '"Grant Spam Avenger permission and walk"') === -1);
ok("RC10: the walk carries no grant surface of its own",
  contentSrc.indexOf('"sf-walk-grant"') === -1 &&
  contentSrc.indexOf('"sf-walk-perm-box"') === -1);
ok("RC08: no standalone lane-style 'Grant permission' " +
  "button remains",
  contentSrc.indexOf('"Grant permission"') === -1);
ok("RC15: the ask's note copy is gone with the ask " +
  "(the numbered list, the one-line tail — all of it)",
  contentSrc.indexOf('"Two checks need your permission."')
    === -1 &&
  contentSrc.indexOf("1. Website check \\u2014 whether the ")
    === -1 &&
  contentSrc.indexOf(
    "sender\\u2019s domain has a real website, ") === -1 &&
  contentSrc.indexOf("one of the forgery tells.") === -1 &&
  contentSrc.indexOf("One grant covers both") === -1);
ok("RC15: the walk carries no pre-click state line " +
  "at all (the RC10 pointer line is deleted, not " +
  "reworded)",
  contentSrc.indexOf("the same single grant the ")
    === -1 &&
  contentSrc.indexOf("Grant it in the ") === -1 &&
  contentSrc.indexOf(
    "You\\u2019ll be asked in a new tab ") === -1 &&
  contentSrc.indexOf('"sf-walk-perm-note"') === -1);

// ---------- RC09 (v1.0.103): Forward's plain label +
// the Blocked lanes accordion ----------
ok("RC09: actionRow takes an optional glyph (\"\" = none)",
  contentSrc.indexOf(
    "function actionRow(id, toggleClass, label, onFire, " +
    "btnId,") !== -1 &&
  contentSrc.indexOf('if (glyphChar !== "") {') !== -1 &&
  contentSrc.indexOf(
    'glyphChar == null ? "\\u2197" : glyphChar') !== -1);
ok("RC09: Forward's row passes the empty glyph (no \u2197)",
  contentSrc.indexOf(
    'function () { gmailForwardPhish(); }, ' +
    '"sf-fwd-phish", "")') !== -1);
ok("RC09/RC11: the other action rows keep the default " +
  "\u2197 — FTC blue, and Safe Browsing blue since RC11 " +
  "(it opens a form; green is for email lanes)",
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-ftc", "sf-btn-blue",') !== -1 &&
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-sb", "sf-btn-blue",') !== -1 &&
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-sb", "sf-btn-green",') === -1);
ok("RC09: the Blocked group builds a disclosure toggle " +
  "and a body",
  contentSrc.indexOf('"class": "sf-blocked-toggle"') !== -1 &&
  contentSrc.indexOf('"class": "sf-blocked-body"') !== -1 &&
  cssSrc.indexOf(".sf-blocked-toggle") !== -1 &&
  cssSrc.indexOf(".sf-blocked-body") !== -1);
// RC15 re-pins: the permission header variant and
// its perm-box gate are deleted — one header, always.
ok("RC15: only the plain Blocked header line exists " +
  "(the permission variant is deleted)",
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 click for details"') !== -1 &&
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 one check needs your "') === -1 &&
  contentSrc.indexOf(
    '"permission \\u2014 click for details"') === -1);
ok("RC15: no perm-box gate remains in the Blocked " +
  "header construction",
  contentSrc.indexOf(
    '.indexOf(" sf-perm-box ") !== -1') === -1 &&
  contentSrc.indexOf(
    'bn.querySelector(".sf-perm-box")') === -1);
ok("RC09: the Blocked toggle starts collapsed and is " +
  "not persisted",
  contentSrc.indexOf("var blockedOpen = false;") !== -1 &&
  contentSrc.indexOf("blockedOpen ? \"\" : \"none\"") !== -1 &&
  contentSrc.indexOf("saBlocked") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
