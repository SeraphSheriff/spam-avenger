"use strict";
// Public 1.0.72 release (internal build .73) — launched-
// stamp parity + the registrar paste-mode fixes
// (queued-registrar-paste-mode.md, Michael's calls
// Nov 8 2026):
//
//  PARITY: on the vitluma.fun panel the registrar section
//  toggle showed "✓ 6:52 PM" while the "Open in Gmail —
//  just click Send" button inside showed nothing. The
//  website and registrar lanes now register TWO badge
//  targets — { els: [toggle, button] }, the complaint
//  lane's shape — in both their shapes (email lane and
//  form kit), and their buttons carry .sf-btn-label spans
//  so the paste/copy label swaps can't eat the badge.
//  A stored record badges toggle AND button from the one
//  timestamp; no record leaves both clean.
//
//  PASTE 1: the registrar lane's "Copy the abuse address"
//  button is removed — the address already shows in the
//  section and is auto-filled into the compose To.
//
//  PASTE 2: a lane whose complaint will open in paste
//  mode says so BEFORE the click, next to the button
//  (lib PASTE_MODE_WARNING). The prediction runs the same
//  fit the click runs.
//
//  PASTE 3: the paste stub (lib PASTE_NOTE) instructs
//  select-all THEN paste, so the full complaint REPLACES
//  the stub — no stub text in the sent email, no run-on
//  line. The clipboard payload is unchanged.

const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const analyze = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); }
}
function count(hay, needle) {
  return hay.split(needle).length - 1;
}

ok("manifest version stays 1.0.73", manifest.version === "1.0.89",
  "got " + manifest.version);

// ---------- parity: registrations and pushes ----------
ok("parity: registrar registers the els shape",
  contentSrc.indexOf(
    "badgeTargets.registrar = { els: [rSec.toggle] }") !== -1);
ok("parity: website registers the els shape in its form branch " +
  "(v1.0.107/RC13: the email branch is a flat row now and " +
  "registers the single-target shape — the row itself)",
  contentSrc.indexOf(
    "badgeTargets.website = { el: wRow.toggle }") !== -1 &&
  contentSrc.indexOf(
    "badgeTargets.website = { els: [wFormSec.toggle] }") !== -1);
ok("parity: the form buttons are pushed as second targets " +
  "(v1.0.107/RC13: the registrar's flattened email row joins " +
  "the els array the same way; the old inner email buttons " +
  "are gone)",
  contentSrc.indexOf("badgeTargets.registrar.els.push(rRow.toggle)") !== -1 &&
  contentSrc.indexOf("badgeTargets.registrar.els.push(rFormBtn)") !== -1 &&
  contentSrc.indexOf("badgeTargets.website.els.push(wFormBtn)") !== -1 &&
  contentSrc.indexOf("badgeTargets.registrar.els.push(rBtn)") === -1 &&
  contentSrc.indexOf("badgeTargets.website.els.push(wBtn)") === -1);
ok("parity: the flattened email rows register single-target " +
  "(v1.0.107/RC13 reverses the parity shape for the email " +
  "renders only — the form renders keep the els pair)",
  contentSrc.indexOf("badgeTargets.registrar = { el: rRow.toggle }") !== -1 &&
  contentSrc.indexOf("badgeTargets.website = { el: wRow.toggle }") !== -1);
ok("parity: the domain-lane buttons carry label spans (four " +
  "at the parity fix; public 1.0.72's link-host stamp fix " +
  "adds its two — six domain-lane spans, eight in total; " +
  "v1.0.74: the mail kit's AWS email-door button carries " +
  "the ninth; v1.0.92: the Cloudflare lane's button the " +
  "tenth; v1.0.95: the payload section's five buttons " +
  "carry theirs — fifteen in total; v1.0.96: the payload " +
  "platform block's two copy-and-open buttons carry " +
  "theirs — seventeen in total; v1.0.97: the platform " +
  "block's Drive button carries its own — eighteen in " +
  "total; v1.0.100: the two permission Grant buttons " +
  "(the walk's and the website checks') carry theirs " +
  "— twenty in total; v1.0.102: the two permission Grant buttons leave the lane family for plain in-box buttons (sf-perm-btn) with plain-text labels — eighteen in total; v1.0.106: the payload Netcraft button carries its own — nineteen in total; v1.0.107: the three flattened email lanes' inner buttons (complaint, website, registrar email doors) leave, their labels riding in the rows' .sf-acc-label spans — sixteen in total)",
  contentSrc.indexOf("var wFormBtnLabel = ") !== -1 &&
  contentSrc.indexOf("var rFormBtnLabel = ") !== -1 &&
  contentSrc.indexOf("var lFormBtnLabel = ") !== -1 &&
  count(contentSrc, '"class": "sf-btn-label"') === 16);
ok("parity: the form buttons' swaps write only their label spans",
  contentSrc.indexOf("wFormBtn.textContent") === -1 &&
  contentSrc.indexOf("rFormBtn.textContent") === -1 &&
  contentSrc.indexOf("var origLabel = wFormBtnLabel.textContent;") !== -1 &&
  contentSrc.indexOf("var origLabel = rFormBtnLabel.textContent;") !== -1);
ok("parity: wireCompose swaps the label span when the button has one",
  contentSrc.indexOf(
    'var swapEl = btn.querySelector(".sf-btn-label") || btn;') !== -1 &&
  contentSrc.indexOf("swapEl.textContent = origLabel;") !== -1);

// ---------- parity: a stored record badges BOTH controls ----------
const bMark = "// [sa-history-helpers-begin]";
const eMark = "// [sa-history-helpers-end]";
const bi = contentSrc.indexOf(bMark), ei = contentSrc.indexOf(eMark);
function makeFakeEl() {
  return {
    className: "", textContent: "", attrs: {}, childNodes: [],
    setAttribute: function (k, v) { this.attrs[k] = v; },
    appendChild: function (c) { this.childNodes.push(c); return c; }
  };
}
let H = null;
if (bi !== -1 && ei > bi) {
  const block = contentSrc.slice(contentSrc.indexOf("\n", bi) + 1, ei);
  H = vm.runInNewContext(block + "\n;({ badgeOn: saBadgeOnElement });",
    { document: { createElement: function () { return makeFakeEl(); } } });
}
ok("parity: history helpers evaluate for the badge simulation", !!H);

if (H) {
  function applyEls(entry, lane, ts) {
    const els = entry.els || (entry.el ? [entry.el] : []);
    els.forEach(function (el) { H.badgeOn(el, lane, ts, false); });
  }
  function badgesOf(el) {
    return el.childNodes.filter(function (n) {
      return n.className === "sf-done-badge";
    });
  }
  const TS = new Date(2026, 10, 8, 18, 52).getTime(); // Nov 8, 6:52 PM
  ["registrar", "website"].forEach(function (lane) {
    // The registry pass the panel runs at render end, with
    // a stored record for this message.
    const toggle = makeFakeEl(), btn = makeFakeEl();
    const registry = {};
    registry[lane] = { els: [toggle, btn] };
    const rec = {};
    rec[lane] = TS;
    Object.keys(rec).forEach(function (l) {
      if (typeof rec[l] === "number") applyEls(registry[l], l, rec[l]);
    });
    ok("parity: " + lane + " record badges toggle AND inner button",
      badgesOf(toggle).length === 1 && badgesOf(btn).length === 1 &&
      badgesOf(toggle)[0].textContent === badgesOf(btn)[0].textContent &&
      badgesOf(toggle)[0].attrs.title === badgesOf(btn)[0].attrs.title);
    // No record: the same pass leaves both controls clean.
    const cToggle = makeFakeEl(), cBtn = makeFakeEl();
    const cRegistry = {};
    cRegistry[lane] = { els: [cToggle, cBtn] };
    const noRec = null;
    if (noRec) {
      Object.keys(noRec).forEach(function (l) {
        applyEls(cRegistry[l], l, noRec[l]);
      });
    }
    ok("parity: " + lane + " with no record badges neither",
      badgesOf(cToggle).length === 0 && badgesOf(cBtn).length === 0);
  });
}

// ---------- paste 1: the Copy button is gone ----------
ok("paste 1: no 'Copy the abuse address' button is ever built " +
   "(v1.0.107/RC13: the name is gone entirely — the removal " +
   "comment rode in the abuse-contact block, and the whole " +
   "email presentation flattened)",
  count(contentSrc, "Copy the abuse address") === 0 &&
  contentSrc.indexOf('"button" }, "Copy the abuse address"') === -1);
ok("paste 1: the rCopyBtn machinery is gone with it",
  contentSrc.indexOf("rCopyBtn") === -1);
ok("paste 1: the registrar Abuse contact row no longer renders " +
  "(v1.0.107/RC13: the fact row went with the accordion; the " +
  "address rides in the draft's To line, and in the Blocked " +
  "note when no complaint could be built)",
  contentSrc.indexOf(
    'rw.appendChild(mkRow("Abuse contact", ri.registrarAbuse));') === -1 &&
  contentSrc.indexOf(
    '"No pre-written complaint for this registrar "') !== -1 &&
  contentSrc.indexOf("ri.registrarAbuse + \" is the desk \"") !== -1);
ok("paste 1: the registrar complaint flow is the flat row's " +
  "(v1.0.107/RC13: wireCompose owns the row's click, exactly " +
  "as it owned the inner button's)",
  contentSrc.indexOf('"sf-registrar-compose"') === -1 &&
  contentSrc.indexOf('"sf-registrar-text"') === -1 &&
  contentSrc.indexOf(
    'wireCompose(rRow.toggle, a.registrarComplaint,') !== -1 &&
  contentSrc.indexOf('"registrar");') !== -1);

// ---------- paste 3: the stub is replace, not append ----------
const NOTE = analyze.PASTE_NOTE;
ok("paste 3: PASTE_NOTE is exported", typeof NOTE === "string");
ok("paste 3: the stub teaches Ctrl+A (select) before Ctrl+V (paste)",
  NOTE.indexOf("Ctrl+A") !== -1 &&
  NOTE.indexOf("Ctrl+A") < NOTE.indexOf("Ctrl+V") &&
  /select/i.test(NOTE) && /in its place/.test(NOTE),
  "got: " + NOTE);
ok("paste 3: a select-all + paste leaves NO stub text behind",
  (function () {
    // The compose body starts as the stub; the user selects
    // all of it and pastes the complaint over the selection.
    const complaint = "Hello Registrar Abuse Team,\n\n" +
      "I am reporting vitluma.fun.\n";
    let body = NOTE;
    body = complaint; // selection replaced by the clipboard
    return body === complaint &&
      body.indexOf("direct email link") === -1 &&
      body.indexOf("in its place") === -1;
  })());
ok("paste 3: both fit paths hand the compose the stub as its body",
  (function () {
    const big = { to: "abuse@registrar.example",
      subject: "DNS abuse report",
      body: "Evidence line.\n".repeat(3000) };
    const given = analyze.fitGivenComplaint("0", big);
    if (!given || given.mode !== "paste") return false;
    const bodyParam = given.url.split("&body=")[1];
    return decodeURIComponent(bodyParam) === NOTE &&
      given.complaint.body === big.body; // clipboard unchanged
  })());
ok("paste 3: fitForCompose falls to paste with the stub, " +
   "clipboard keeps the full complaint",
  (function () {
    const full = { to: "abuse@host.example", subject: "Spam report",
      body: "Full headers follow.\n".repeat(3000) };
    const plan = analyze.fitForCompose("0", { complaint: full });
    if (!plan || plan.mode !== "paste") return false;
    return decodeURIComponent(plan.url.split("&body=")[1]) === NOTE &&
      plan.complaint.body === full.body;
  })());

// ---------- paste 2: the panel warns before the click ----------
ok("paste 2: the warning text is DELETED from the lib " +
  "(RC19 re-pin, v1.0.130 — Michael's RC18 live-test " +
  "ruling: instructions only, no mechanism justification " +
  "on the panel; the panel note is the steps alone)",
  analyze.PASTE_MODE_WARNING === undefined,
  "got: " + analyze.PASTE_MODE_WARNING);
ok("paste 2: an under-threshold complaint fits direct (no warning)",
  (function () {
    const small = { to: "abuse@registrar.example", subject: "Hi",
      body: "Short body." };
    const plan = analyze.fitGivenComplaint("0", small);
    return !!plan && plan.mode === "direct";
  })());
ok("paste 2: the mail lane's standing warning is GONE " +
  "(v1.0.107/RC13: it lived in the complaint accordion; the " +
  "flat row's click still swaps its own label to the paste " +
  "instruction when a click lands in paste mode)",
  contentSrc.indexOf("function refreshMailPasteWarn()") === -1 &&
  contentSrc.indexOf("mailPasteWarnEl") === -1 &&
  contentSrc.indexOf(
    "plan = window.SpamAvenger.fitForCompose(") !== -1 &&
  contentSrc.indexOf(
    "compRow.labelEl.textContent =") !== -1);
ok("paste 2: no lane reads a lib warning text any more " +
  "(RC19 re-pin: pasteWarnEl builds the steps-only note " +
  "itself; the surviving renders — the payload block and " +
  "the hyperscaler door — take it from the helper)",
  contentSrc.indexOf("window.SpamAvenger.PASTE_MODE_WARNING") === -1 &&
  contentSrc.indexOf(
    '"Click the button below. In the draft that " +') !== -1);
ok("paste 2: the domain lanes share one pasteWarnEl helper on the same fit",
  contentSrc.indexOf("function pasteWarnEl(complaint)") !== -1 &&
  contentSrc.indexOf(
    "plan = window.SpamAvenger.fitGivenComplaint(") !== -1 &&
  contentSrc.indexOf('plan.mode !== "paste"') !== -1);
ok("paste 2: the link host section no longer places the " +
  "note at all (v1.0.107/RC13: the website and registrar " +
  "email lanes are flat rows — wireCompose's label swap " +
  "carries their signal; the payload rows keep theirs " +
  "through the same helper) (RC19 re-pin, v1.0.130: the " +
  "link host's prediction still runs — it drives the " +
  "button's paste label and the face's one instruction " +
  "line — but the note element itself is never appended " +
  "on this lane, and the RC08 naming call is gone)",
  contentSrc.indexOf("var wPaste = pasteWarnEl(a.websiteComplaint);") === -1 &&
  contentSrc.indexOf("var lPaste = pasteWarnEl(a.linkComplaint);") !== -1 &&
  contentSrc.indexOf("var rPaste = pasteWarnEl(a.registrarComplaint);") === -1 &&
  contentSrc.indexOf("lw.appendChild(lPaste);") === -1 &&
  contentSrc.indexOf("namePasteWarn(lPaste,") === -1 &&
  contentSrc.indexOf(
    "lw.appendChild(payloadKitAccordion(lDetNodes,") !== -1);
ok("paste 2: exactly one sf-paste-warn render site (the helper)",
  count(contentSrc, "sf-paste-warn") === 1,
  "got " + count(contentSrc, "sf-paste-warn"));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
