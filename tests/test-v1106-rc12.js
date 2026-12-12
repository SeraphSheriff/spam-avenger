// Spam Avenger — the RC12 test. Born with v1.0.106
// (the v1.0.88 RC12 package, Michael's rulings, Dec 5
// 2026):
//   (1) COLOR-BLOCK ORDER — the RC09 tier-then-color
//       sort is superseded: greens together, blues
//       together, framed/mixed accordions next, the
//       Blocked lanes group, then the PID divider + PID
//       lane last. Relative order inside a block is the
//       order the lanes rendered in.
//   (2) The "Button colors" legend starts COLLAPSED
//       when no preference is stored; a stored
//       saLegendCollapsed (either way) still wins.
//   (3) Bare-text accordion headers carry their words:
//       the legend header reads "Button colors — click
//       for details", matching Blocked lanes' pattern.
//   (4) NETCRAFT LANES — a blue form lane in each
//       payload row (report.netcraft.com/report, the
//       Cloudflare pattern) gated exactly like the row's
//       other lanes, and scam@netcraft.com as the third
//       recipient of the APWG + CISA forward, whose
//       button now names all three.
// Run: node tests/test-v1106-rc12.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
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
function slice(from, to) {
  const i = contentSrc.indexOf(from);
  const j = contentSrc.indexOf(to, i + 1);
  return (i === -1 || j === -1) ? "" : contentSrc.slice(i, j);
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
ok("manifest version is 1.0.88",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC12.88', internal version absent",
  hdrSandbox.saHeaderText("RC12.88", "1.0.106") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC12.88" &&
  hdrSandbox.saHeaderText("RC12.88", "1.0.106")
    .indexOf("1.0.106") === -1);

// ---------- fake DOM (the v1105 shape) ----------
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
function el(tag, cls, id) {
  const e = new FakeEl(tag);
  e.className = cls || ""; e.id = id || "";
  return e;
}

// ---------- (1) color-block order, driven ----------
// The brief's concrete panel, created interleaved the
// way a real render lands (rows and sections in mixed
// creation order, colors scrambled), with the relative
// order inside each color matching the real panel's:
// greens Forward, complaint, website, registrar; blues
// FTC, Safe Browsing.
const regroupApi = vm.runInNewContext(
  extractFn(contentSrc, "saLaneGroupOf") + "\n" +
  extractFn(contentSrc, "saRegroupStack") +
  "\n;({ saLaneGroupOf: saLaneGroupOf," +
  " saRegroupStack: saRegroupStack });", {});
ok("order: the regroup functions evaluate",
  typeof regroupApi.saRegroupStack === "function");
function sec(stack, id, cls) {
  const t = el("button", "sf-acc-toggle " + cls, id + "-toggle");
  const p = el("div", "sf-acc-panel", id + "-panel");
  stack.appendChild(t); stack.appendChild(p);
  return { toggle: t, panel: p };
}
function row(stack, id, cls) {
  const t = el("button", "sf-acc-toggle " + cls, id + "-toggle");
  t.appendChild(el("span", "sf-acc-label"));
  stack.appendChild(t);
  stack.appendChild(el("p", "sf-fine sf-status"));
  return t;
}
const stack = el("div", "sf-stack");
row(stack, "sf-sec-fwd", "sf-btn-green");
row(stack, "sf-sec-ftc", "sf-btn-blue");
sec(stack, "sf-sec-complaint", "sf-btn-green");
row(stack, "sf-sec-sb", "sf-btn-blue");
sec(stack, "sf-sec-website", "sf-btn-green");
const payload = sec(stack, "sf-sec-payload",
  "sf-btn-green sf-acc-mixed");
sec(stack, "sf-sec-registrar", "sf-btn-green");
const blocked = el("div", "sf-blocked-group");
stack.appendChild(blocked);
const divider = el("hr", "sf-pid-divider");
stack.appendChild(divider);
const pid = sec(stack, "sf-sec-pid", "sf-btn-slate");
regroupApi.saRegroupStack(stack);
function toggleOrder(st) {
  return st.children
    .filter(function (c) {
      return (" " + c.className + " ")
        .indexOf(" sf-acc-toggle ") !== -1;
    })
    .map(function (c) { return c.id; });
}
ok("order (RC12): greens, blues, framed, PID — the " +
  "brief's concrete sequence",
  JSON.stringify(toggleOrder(stack)) === JSON.stringify([
    "sf-sec-fwd-toggle", "sf-sec-complaint-toggle",
    "sf-sec-website-toggle", "sf-sec-registrar-toggle",
    "sf-sec-ftc-toggle", "sf-sec-sb-toggle",
    "sf-sec-payload-toggle", "sf-sec-pid-toggle"]),
  "got " + JSON.stringify(toggleOrder(stack)));
const kids = stack.children;
ok("order: the payload (framed) toggle renders ABOVE " +
  "the Blocked lanes group",
  kids.indexOf(payload.toggle) < kids.indexOf(blocked));
ok("order: Blocked sits directly above the PID " +
  "divider, the divider directly above the PID toggle",
  kids[kids.indexOf(divider) - 1] === blocked &&
  kids[kids.indexOf(pid.toggle) - 1] === divider);
ok("order: the PID panel is the stack's last child",
  kids[kids.length - 1] === pid.panel);
const beforeOrder = kids.slice();
regroupApi.saRegroupStack(stack);
ok("order: the color-block regroup is idempotent",
  stack.children.length === beforeOrder.length &&
  stack.children.every(function (c, i) {
    return c === beforeOrder[i];
  }));
ok("rank (RC12): the framed dress outranks blue, the " +
  "colorless dress ranks below it",
  regroupApi.saLaneGroupOf(
    el("button", "sf-acc-toggle sf-btn-green sf-acc-mixed")) === 2 &&
  regroupApi.saLaneGroupOf(
    el("button", "sf-acc-toggle sf-btn-slate")) === 3);

// ---------- (2)+(3) the legend ----------
ok("legend: the header carries its words — " +
  "'Button colors — click for details'",
  contentSrc.indexOf(
    '}, legendCaret, "Button colors \\u2014 click for details");') !== -1);
ok("legend: the toggle is born collapsed " +
  "(aria-expanded=false, caret ▸)",
  contentSrc.indexOf(
    '"id": "sf-legend-toggle", "aria-expanded": "false"') !== -1 &&
  contentSrc.indexOf(
    'var legendCaret = h("span", { "class": "sf-acc-caret" }, "\\u25B8");') !== -1);
ok("legend: the collapsed default is applied " +
  "synchronously at build",
  contentSrc.indexOf("setLegendCollapsed(true);") !== -1);
ok("legend: a stored preference is applied as stored " +
  "(either way wins over the default)",
  contentSrc.indexOf(
    "setLegendCollapsed(res.saLegendCollapsed);") !== -1 &&
  contentSrc.indexOf(
    'typeof res.saLegendCollapsed ===') !== -1);
ok("legend: the choice still persists under " +
  "saLegendCollapsed on click",
  contentSrc.indexOf(
    "store.set({ saLegendCollapsed: collapsed })") !== -1);
// Driven: setLegendCollapsed's mechanics against fake
// legend elements (the function's closure names ride
// as sandbox globals).
const legendSandbox = {
  legendBody: { style: {} },
  legendCaret: { textContent: "" },
  legendToggle: {
    attrs: {},
    setAttribute: function (k, v) { this.attrs[k] = v; }
  }
};
vm.runInNewContext(
  extractFn(contentSrc, "setLegendCollapsed") +
  "\n;setLegendCollapsed(true);", legendSandbox);
ok("legend driven: collapsed hides the body, points " +
  "the caret right, aria-expanded=false",
  legendSandbox.legendBody.style.display === "none" &&
  legendSandbox.legendCaret.textContent === "\u25B8" &&
  legendSandbox.legendToggle.attrs["aria-expanded"] === "false");
vm.runInNewContext("setLegendCollapsed(false);",
  legendSandbox);
ok("legend driven: expanded restores the body, " +
  "points the caret down, aria-expanded=true",
  legendSandbox.legendBody.style.display === "" &&
  legendSandbox.legendCaret.textContent === "\u25BE" &&
  legendSandbox.legendToggle.attrs["aria-expanded"] === "true");
// RC15 re-pin: only ONE Blocked header variant
// remains — the permission variant was deleted with
// the grant ask (item 15).
ok("bare text: the one remaining Blocked header still " +
  "carries 'click for details'; the permission variant " +
  "is deleted (RC15)",
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 click for details"') !== -1 &&
  contentSrc.indexOf(
    '"Blocked lanes \\u2014 one check needs your "') === -1 &&
  contentSrc.indexOf(
    '"permission \\u2014 click for details"') === -1);

// ---------- (4a) Netcraft: the lib builder, driven ----------
const LEAD = "https://secure-sign-verify.xyz/login";
const BRAND_PAGE = "https://www.docusign.com/support";
const ncA = {
  from: "\"DocuSign\" <dse@docusign.net>",
  subject: "Please sign this document",
  date: "Fri, 05 Dec 2026 04:03:44 -0600",
  ip: "198.51.100.77",
  urls: [LEAD, BRAND_PAGE],
  furnitureUrls: [],
  fullHeaders: "From: \"DocuSign\" <dse@docusign.net>\n" +
    "Subject: Please sign this document",
  bodyText: "Sign now."
};
function ncRow(over) {
  return Object.assign({
    domain: "secure-sign-verify.xyz",
    host: "secure-sign-verify.xyz",
    url: LEAD, urls: [LEAD],
    furnitureOnly: false, bystander: false,
    viaRedirect: null
  }, over || {});
}
const ncNormal = SA.buildPayloadNetcraftEvidence(
  ncA, ncRow());
ok("netcraft evidence: a normal row builds the report",
  typeof ncNormal === "string" && ncNormal.length > 0);
ok("netcraft evidence: the text carries the row's " +
  "full payload page URL and names Netcraft " +
  "(v1.0.108/RC14: the URL rides in the reporting " +
  "sentence — the 'Advertised page:' line and the " +
  "long evidence tail are gone, and the built text " +
  "holds exactly one http(s) URL; the full one-URL " +
  "audit lives in the RC14 test)",
  ncNormal.indexOf(LEAD) !== -1 &&
  ncNormal.indexOf("Advertised page:") === -1 &&
  ncNormal.indexOf("Netcraft") !== -1 &&
  (ncNormal.match(/https?:\/\//g) || []).length === 1);
ok("netcraft evidence: a furniture-only row builds " +
  "NOTHING (no lane)",
  SA.buildPayloadNetcraftEvidence(ncA, ncRow({
    furnitureOnly: true,
    url: "https://www.docusign.com/logo.png",
    urls: ["https://www.docusign.com/logo.png"]
  })) === null);
ok("netcraft evidence: a bystander row NOT carrying " +
  "the lead link builds NOTHING (no lane)",
  SA.buildPayloadNetcraftEvidence(ncA, ncRow({
    domain: "docusign.com", host: "www.docusign.com",
    url: BRAND_PAGE, urls: [BRAND_PAGE], bystander: true
  })) === null);
const ncLeadRow = SA.buildPayloadNetcraftEvidence(
  ncA, ncRow({
    domain: "secure-sign-verify.xyz",
    url: LEAD, urls: [BRAND_PAGE, LEAD], bystander: true
  }));
ok("netcraft evidence: a bystander row carrying the " +
  "lead link DOES build the report",
  typeof ncLeadRow === "string" &&
  ncLeadRow.indexOf(LEAD) !== -1);
ok("netcraft evidence: a row with no page URL builds " +
  "NOTHING",
  SA.buildPayloadNetcraftEvidence(ncA, ncRow({
    url: null, urls: []
  })) === null);

// ---------- (4a) Netcraft: the panel gate, driven ----------
// The panel's own gate, extracted verbatim (the ncLead
// computation + the ncOk expression) and evaluated
// against the same fixtures with the real lib behind SA.
const gateStart = contentSrc.indexOf("var ncLead = SA.primaryLink");
const gateEndMarker = "SA.buildPayloadNetcraftEvidence(a, pd));";
const gateEnd = contentSrc.indexOf(gateEndMarker, gateStart);
const gateSrc = (gateStart === -1 || gateEnd === -1) ? ""
  : contentSrc.slice(gateStart, gateEnd + gateEndMarker.length);
ok("netcraft gate: the panel gate extracts",
  gateSrc.indexOf("var ncOk") !== -1);
function gateFor(pd) {
  return vm.runInNewContext(gateSrc + "\n;ncOk;",
    { SA: SA, a: ncA, pd: pd });
}
ok("netcraft gate: present on a normal payload row",
  gateFor(ncRow()) === true);
ok("netcraft gate: absent on a furniture-only row",
  gateFor(ncRow({
    furnitureOnly: true,
    url: "https://www.docusign.com/logo.png",
    urls: ["https://www.docusign.com/logo.png"]
  })) === false);
ok("netcraft gate: absent on a bystander row without " +
  "the lead link",
  gateFor(ncRow({
    domain: "docusign.com", host: "www.docusign.com",
    url: BRAND_PAGE, urls: [BRAND_PAGE], bystander: true
  })) === false);
ok("netcraft gate: present on a bystander row " +
  "carrying the lead link",
  gateFor(ncRow({
    url: LEAD, urls: [BRAND_PAGE, LEAD], bystander: true
  })) === true);

// ---------- (4a) Netcraft: the panel leg's shape ----------
const rowSrc = slice("function payloadRowEl",
  "function renderPayloadSection");
ok("netcraft leg: heading + the one-line explainer",
  rowSrc.indexOf('h("b", null, "Netcraft")') !== -1 &&
  rowSrc.indexOf(
    '"Netcraft blocks reported phish in browser "') !== -1 &&
  rowSrc.indexOf(
    '"with the host and registrar."') !== -1);
ok("netcraft leg: NO evidence box (v1.0.109/RC15 " +
  "item 2 — the box went the way of the email draft " +
  "boxes; the built evidence string rides the stash " +
  "to the guide, whose Report text section carries it)",
  rowSrc.indexOf("sf-payload-netcraft-evidence-") === -1 &&
  rowSrc.indexOf(
    "SA.buildPayloadNetcraftEvidence(a, pd)") !== -1);
ok("netcraft leg: the button is BLUE and carries the " +
  "\u2197 (a form — a new tab is certain)",
  rowSrc.indexOf(
    '"Copy evidence & open the Netcraft report form \\u2197"') !== -1 &&
  rowSrc.indexOf('nBtn = h("button", { "class": "sf-btn-blue",') !== -1);
ok("netcraft leg: the button copies AND stashes-then-" +
  "opens (v1.0.107/RC13: the stash carries the evidence " +
  "to the guide waiting on the form; the copy stays as " +
  "the fallback, so the label stays honest)",
  rowSrc.indexOf("payloadCopyOpen(nBtn, nBtnLabel, nTa,") === -1 &&
  rowSrc.indexOf('nBtn.addEventListener("click"') !== -1 &&
  rowSrc.indexOf(
    'stashThenOpen("https://report.netcraft.com/report",') !== -1 &&
  rowSrc.indexOf("netcraft: {") !== -1 &&
  rowSrc.indexOf("evidence: ncEvidence") !== -1);

// ---------- (4b) the forward gains Netcraft ----------
ok("forward: SF_FWD_TO carries all three intakes",
  contentSrc.indexOf(
    'var SF_FWD_TO = ["reportphishing@apwg.org", ' +
    '"contact@cisa.dhs.gov",') !== -1 &&
  contentSrc.indexOf('"scam@netcraft.com"];') !== -1);
ok("forward: the button names all three (creation " +
  "label and re-arm label alike)",
  contentSrc.indexOf(
    '"Forward phish to APWG + CISA + Netcraft",') !== -1 &&
  contentSrc.indexOf(
    'setLabel("Forward phish to APWG + CISA + Netcraft")') !== -1);
ok("forward: the two-destination label is gone",
  contentSrc.indexOf('"Forward phish to APWG + CISA"') === -1 &&
  contentSrc.indexOf(
    'setLabel("Forward phish to APWG + CISA")') === -1);
ok("forward: the launched-history desk string names " +
  "all three",
  contentSrc.indexOf(
    '"reportphishing@apwg.org + contact@cisa.dhs.gov ' +
    '+ scam@netcraft.com"') !== -1);
ok("forward: the row stays GREEN with no glyph (an " +
  "email; no tab promise)",
  contentSrc.indexOf(
    'acc.actionRow("sf-sec-fwd", "sf-btn-green",') !== -1 &&
  contentSrc.indexOf('"sf-fwd-phish", "")') !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
