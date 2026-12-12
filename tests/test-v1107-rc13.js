// Spam Avenger — the RC13 test. Born with v1.0.107
// (the v1.0.88 RC13 package, Michael's live-test rulings
// on RC12, Dec 5 2026):
//   (1) FLAT EMAIL LANES — the Website host complaint,
//       Registrar report, and Abuse complaint lanes are
//       one-click green action rows now, not accordions:
//       the fact rows, explainer boxes, draft preview
//       boxes, and standing paste warnings inside them
//       are gone; the drafts still open in the compose
//       through the same wiring the inner buttons used;
//       the launched badge rides the row; the send-as
//       note survives under the row when (and only when)
//       the recipient mismatches. Payload domains is
//       untouched. A registrar form lane keeps its
//       section; an emailStays lane (Alibaba) keeps the
//       kit AND gains the flat row under it.
//   (2) NETCRAFT GUIDE — the payload Netcraft button
//       stashes the evidence as well as copying it, and
//       reportfill's guide pane meets the user on
//       report.netcraft.com: it flips the form's
//       "Extract URLs" and "Report in bulk" switches on
//       and pastes the evidence into "The text
//       containing URLs:" box. The email box is never
//       filled, the submit button is never clicked, and
//       a form whose box never appears degrades to hand
//       instructions.
//   (3) THE WALK PERMISSION SURPRISE — the walk's
//       pre-click state line names the new tab the ask
//       opens in; the grant page (?sa-grant=hosts)
//       renders ONLY the permission ask (popup main
//       content and the Gmail-access slot are removed,
//       the details form and permission check never
//       run); the popup's Button colors legend speaks
//       the panel's RC11 grammar, and the retired orange
//       line is gone (no orange control exists anywhere
//       in the panel's JS — panel.css's dead rules are
//       CSS only, enumerated in the RC13 report).
// Run: node tests/test-v1107-rc13.js

"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const reportfillSrc = fs.readFileSync(
  path.join(ROOT, "reportfill.js"), "utf8");
const popupSrc = fs.readFileSync(
  path.join(ROOT, "popup.html"), "utf8");
const demandSrc = fs.readFileSync(
  path.join(ROOT, "lib", "demand.js"), "utf8");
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

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC13.88', internal version absent",
  hdrSandbox.saHeaderText("RC13.88", "1.0.107") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC13.88" &&
  hdrSandbox.saHeaderText("RC13.88", "1.0.107")
    .indexOf("1.0.107") === -1);

// ---------- (1) the flat lanes: source shape ----------
ok("flat: the complaint lane is an actionRow, green, " +
  "one label pattern, no glyph",
  contentSrc.indexOf('acc.actionRow("sf-sec-complaint",') !== -1 &&
  contentSrc.indexOf(
    '"Abuse complaint \\u2014 open in Gmail, just click Send"') !== -1 &&
  contentSrc.indexOf('"sf-compose", ""') !== -1);
ok("flat: the website lane is an actionRow with the same " +
  "label pattern",
  contentSrc.indexOf('acc.actionRow("sf-sec-website",') !== -1 &&
  contentSrc.indexOf(
    '"Website host complaint \\u2014 open in Gmail, just click Send"') !== -1);
ok("flat: the registrar email door is an actionRow with " +
  "the same label pattern",
  contentSrc.indexOf('acc.actionRow("sf-sec-registrar",') !== -1 &&
  contentSrc.indexOf(
    '"Registrar report \\u2014 open in Gmail, just click Send"') !== -1);
ok("flat: no green accordion sections remain for the " +
  "three email lanes",
  contentSrc.indexOf(
    'acc.section("sf-sec-complaint", "sf-btn-green"') === -1 &&
  contentSrc.indexOf(
    'acc.section("sf-sec-website", "sf-btn-green"') === -1 &&
  contentSrc.indexOf(
    'acc.section("sf-sec-registrar", "sf-btn-green"') === -1);
ok("flat: the draft preview boxes are gone (all three " +
  "textarea ids)",
  contentSrc.indexOf("sf-complaint-text") === -1 &&
  contentSrc.indexOf("sf-website-text") === -1 &&
  contentSrc.indexOf("sf-registrar-text") === -1);
ok("flat: the website fact rows and explainer are gone " +
  "from the email render (RC09 re-pin: the words no " +
  "longer survive in Show details either — ruling A " +
  "removed the rows there too; the link lane keeps its own)",
  (function () {
    // The email branch runs from the row to the
    // no-contact else. RC13 sliced to the else's first
    // details row ("Website domain"); RC09 removed that
    // row, so the segment now ends at the link host
    // section that follows the website render.
    const rowAt = contentSrc.indexOf(
      'acc.actionRow("sf-sec-website",');
    const seg = contentSrc.slice(rowAt,
      contentSrc.indexOf("the LINK host section", rowAt));
    return seg.indexOf("Separate from the mail host") === -1 &&
      seg.indexOf("mkRow(") === -1 &&
      seg.indexOf("ww.appendChild") === -1 &&
      seg.indexOf("wireCompose(wRow.toggle,") !== -1;
  })());
ok("flat: the registrar section is built ONLY for a " +
  "form lane (its kit keeps the panel)",
  contentSrc.indexOf("var rSec = null;") !== -1 &&
  contentSrc.indexOf("if (regFormLane) {") !== -1 &&
  contentSrc.indexOf(
    'acc.section("sf-sec-registrar", "sf-btn-blue",') !== -1 &&
  contentSrc.indexOf("if (rSec) rSec.panel.appendChild(rw);") !== -1);
ok("flat: badges ride the rows (single-target for the " +
  "pure email renders; the registrar row joins the els " +
  "array beside a form section)",
  contentSrc.indexOf(
    "badgeTargets.complaint = { el: compRow.toggle }") !== -1 &&
  contentSrc.indexOf(
    "badgeTargets.website = { el: wRow.toggle }") !== -1 &&
  contentSrc.indexOf(
    "badgeTargets.registrar.els.push(rRow.toggle)") !== -1 &&
  contentSrc.indexOf(
    "badgeTargets.registrar = { el: rRow.toggle }") !== -1);
ok("flat: wireCompose's paste swap can find a row's " +
  "label (.sf-acc-label joins the selector)",
  contentSrc.indexOf(
    '".sf-btn-label, .sf-acc-label") || btn;') !== -1);
ok("flat: the mail lane's standing paste warning is " +
  "gone (the click's label swap carries the signal)",
  contentSrc.indexOf("refreshMailPasteWarn") === -1 &&
  contentSrc.indexOf("mailPasteWarnEl") === -1);
ok("flat: the registrar no-complaint stand-in moved to " +
  "the Blocked lanes group, address inside the note",
  contentSrc.indexOf(
    'placeGateNote("Registrar report:",') !== -1 &&
  contentSrc.indexOf(
    'ri.registrarAbuse + " is the desk "') !== -1);
ok("flat: a registrar with no door at all leaves its " +
  "facts in Show details (the v1.0.73 discipline)",
  contentSrc.indexOf(
    'details.appendChild(mkRow("Domain registrar",') !== -1);
ok("flat: payload domains is untouched by the item " +
  "(its section, rows, and paste warnings stand)",
  contentSrc.indexOf('acc.section("sf-sec-payload",') !== -1 &&
  contentSrc.indexOf("function payloadRowEl(") !== -1 &&
  contentSrc.indexOf("var paste = pasteWarnEl(complaint);") !== -1);

// ---------- (1) the click path, driven: wireCompose ----------
// The website and registrar rows open their compose
// through wireCompose — the same routine the accordions'
// inner buttons used. Drive the extracted routine with a
// row-shaped button and prove the click runs the fit,
// records the lane, badges it, and opens the compose URL.
(function () {
  const opened = [], recorded = [], badged = [];
  const labelEl = { textContent: "Website host complaint" };
  const btn = {
    listeners: {},
    addEventListener: function (ev, fn) { this.listeners[ev] = fn; },
    querySelector: function () { return labelEl; }
  };
  const sandbox = {
    window: {
      SpamAvenger: {
        fitGivenComplaint: function (acct, complaint) {
          return { mode: "direct", complaint: complaint,
            url: "https://mail.google.com/mail/?view=cm&to=" +
              complaint.to };
        }
      },
      open: function (url) { opened.push(url); }
    },
    accountIndex: function () { return "0"; },
    recordLaunched: function (lane) { recorded.push(lane); },
    applyLaunchedBadge: function (lane) { badged.push(lane); },
    navigator: {},
    setTimeout: function () { return 0; }
  };
  vm.runInNewContext(
    extractFn(contentSrc, "wireCompose") +
    "\n;wireCompose(btn, { to: \"abuse@host.example\" }, " +
    "\"website\");",
    Object.assign(sandbox, { btn: btn }));
  ok("click path: wireCompose attaches to the row button",
    typeof btn.listeners.click === "function");
  btn.listeners.click();
  ok("click path: the click opens the fitted compose, " +
    "records and badges the lane",
    opened.length === 1 &&
    opened[0].indexOf("abuse@host.example") !== -1 &&
    recorded.join() === "website" &&
    badged.join() === "website",
    JSON.stringify({ opened: opened, recorded: recorded,
      badged: badged }));
})();

// ---------- (1) the badge rides the row, label intact ----------
// saBadgeOnElement on a row-shaped button: the badge is
// appended as a SIBLING of the .sf-acc-label span, so the
// paste-mode label swap can never eat it.
(function () {
  function fakeEl(cls) {
    return { className: cls || "", childNodes: [],
      attrs: {},
      setAttribute: function (k, v) { this.attrs[k] = v; },
      appendChild: function (c) {
        this.childNodes.push(c); return c;
      } };
  }
  const doc = { createElement: function () { return fakeEl(); } };
  const block = contentSrc.slice(
    contentSrc.indexOf("// [sa-history-helpers-begin]"),
    contentSrc.indexOf("// [sa-history-helpers-end]"));
  const H = vm.runInNewContext(block +
    "\n;({ badgeOn: saBadgeOnElement });", { document: doc });
  const label = fakeEl("sf-acc-label");
  label.textContent =
    "Abuse complaint \u2014 open in Gmail, just click Send";
  const row = fakeEl("sf-acc-toggle sf-btn-green");
  row.appendChild(label);
  const ts = new Date(2026, 11, 5, 20, 30).getTime();
  H.badgeOn(row, "complaint", ts, false);
  const badges = row.childNodes.filter(function (n) {
    return n.className === "sf-done-badge";
  });
  ok("badge: lands on the row as the label span's sibling",
    badges.length === 1 && row.childNodes[0] === label &&
    row.childNodes[1] === badges[0]);
  ok("badge: the label text is untouched by the badge",
    label.textContent ===
      "Abuse complaint \u2014 open in Gmail, just click Send" &&
    /^✓/.test(badges[0].textContent || ""));
})();

// ---------- (1) regroup: rows join the green block, ----------
// ---------- lines travel with their row               ----------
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
(function () {
  const api = vm.runInNewContext(
    extractFn(contentSrc, "saLaneGroupOf") + "\n" +
    extractFn(contentSrc, "saRegroupStack") +
    "\n;({ regroup: saRegroupStack });", {});
  const stack = el("div", "sf-stack");
  function row(id) {
    const t = el("button", "sf-acc-toggle sf-btn-green",
      id + "-toggle");
    stack.appendChild(t);
    return t;
  }
  function section(id, cls) {
    const t = el("button", "sf-acc-toggle " + cls,
      id + "-toggle");
    const p = el("div", "sf-acc-panel", id + "-panel");
    stack.appendChild(t); stack.appendChild(p);
    return t;
  }
  // Creation order scrambles the colors the way a real
  // render lands; the complaint row carries two status
  // lines directly under it. (v1.0.108/RC14: the second
  // line here was RC13's per-row send-as note — the note
  // itself no longer rides a row at all. v1.0.109/RC15:
  // the complaint's own status line is gone too — what
  // this drive pins is the regroup's travel rule for
  // .sf-status lines, exercised with a stand-in line;
  // the FTC/SB stash lines still ride this rule.)
  row("sf-sec-registrar");
  section("sf-sec-ftc", "sf-btn-blue");
  const compRow = row("sf-sec-complaint");
  const status = el("p", "sf-fine sf-status",
    "sf-standin-status");
  stack.appendChild(status);
  const sendAs = el("p", "sf-fine sf-status");
  stack.appendChild(sendAs);
  section("sf-sec-sb", "sf-btn-blue");
  row("sf-sec-website");
  row("sf-sec-fwd");
  section("sf-sec-pid", "sf-btn-slate");
  api.regroup(stack);
  const ids = stack.children.map(function (c) { return c.id; });
  const laneIds = ids.filter(function (id) {
    return /-toggle$/.test(id);
  });
  ok("regroup: the flat rows join the green block in " +
    "their relative order, blues after, PID last",
    JSON.stringify(laneIds) === JSON.stringify([
      "sf-sec-registrar-toggle", "sf-sec-complaint-toggle",
      "sf-sec-website-toggle", "sf-sec-fwd-toggle",
      "sf-sec-ftc-toggle", "sf-sec-sb-toggle",
      "sf-sec-pid-toggle"]),
    JSON.stringify(laneIds));
  const compAt = ids.indexOf("sf-sec-complaint-toggle");
  ok("regroup: status lines travel with the row they " +
    "follow (stand-in line — the rule the remaining " +
    "stash lines ride)",
    ids[compAt + 1] === "sf-standin-status" &&
    stack.children[compAt + 2] === sendAs);
})();

// ---------- (1) the send-as note: shown only on mismatch ----------
(function () {
  const a = { recipient: "mjf@colorami.com" };
  const hint = SA.sendAsHintFor(a.recipient,
    "spamdodger@gmail.com");
  ok("send-as: a mismatched recipient earns the note " +
    "(the lib returns the address to name in it)",
    hint === "mjf@colorami.com");
  ok("send-as: the signed-in recipient earns nothing",
    SA.sendAsHintFor(a.recipient, "mjf@colorami.com") === null);
  ok("send-as: v1.0.108 (RC14, item 1) supersedes the " +
    "per-row placement — the note renders once at the " +
    "top of the stack and no flat lane carries a copy",
    contentSrc.indexOf(
      "var sendAsTopNote = sendAsHintEl();") !== -1 &&
    contentSrc.indexOf(
      "stack.appendChild(sendAsTopNote);") !== -1 &&
    contentSrc.indexOf("compSendAs") === -1 &&
    contentSrc.indexOf("placeLineAbovePid(wSendAs)") === -1 &&
    contentSrc.indexOf("placeLineAbovePid(rSendAs)") === -1);
})();

// ---------- (2) Netcraft: plumbing pins ----------
ok("netcraft: the manifest runs reportfill on the form",
  (manifest.content_scripts[1].matches || []).indexOf(
    "https://report.netcraft.com/*") !== -1);
ok("netcraft: the manifest carries the host permission " +
  "(the Cloudflare pattern)",
  (manifest.host_permissions || []).indexOf(
    "https://report.netcraft.com/*") !== -1);
ok("netcraft: the panel's stash carries a netcraft key",
  contentSrc.indexOf(
    "netcraft: (extra && extra.netcraft) || null,") !== -1);
ok("netcraft: the payload button stashes the evidence " +
  "and opens the form (lane null — no launched stamp; " +
  "v1.0.109/RC15: the stashed evidence is the built " +
  "string — the leg's textarea is gone)",
  contentSrc.indexOf(
    'stashThenOpen("https://report.netcraft.com/report",') !== -1 &&
  contentSrc.indexOf("evidence: ncEvidence") !== -1 &&
  contentSrc.indexOf("url: pd.url || \"\"") !== -1);
ok("netcraft: reportfill knows the host, sets the Guide " +
  "header, and dispatches the guide",
  reportfillSrc.indexOf("function isNetcraftHost()") !== -1 &&
  reportfillSrc.indexOf(
    'location.hostname === "report.netcraft.com"') !== -1 &&
  reportfillSrc.indexOf("guideNetcraft(stash);") !== -1);
ok("netcraft: the guide never looks up the email box " +
  "or a submit control — and (v1.0.109/RC15 item 3) " +
  "never looks up the form's switches either: the " +
  "toggle finders are deleted outright",
  reportfillSrc.indexOf("function ncFindToggle") === -1 &&
  reportfillSrc.indexOf("function ncToggleOn") === -1 &&
  reportfillSrc.indexOf("function ncFlipToggle") === -1 &&
  reportfillSrc.indexOf(
    "Malicious URL\\u201D button are yours") !== -1 &&
  extractFn(reportfillSrc, "watchNetcraft").indexOf(
    ".submit(") === -1 &&
  extractFn(reportfillSrc, "watchNetcraft").indexOf(
    ".click()") === -1);

// ---------- (2) Netcraft: the form drive (fake DOM) ----------
// A replica of the walked form: two labelled checkbox
// switches at the top; the bulk text box appears only
// once the page (the test) reacts to the switches; an
// email box and the submit button stand by, untouchable.
function NcEl(tag) {
  this.tagName = String(tag).toUpperCase();
  this.children = []; this.attrs = {}; this.style = {};
  this.parentNode = null; this.value = "";
  this.checked = false; this.clicked = false;
  this.disabled = false; this.readOnly = false;
  this.type = ""; this.id = "";
}
NcEl.prototype.appendChild = function (c) {
  c.parentNode = this; this.children.push(c); return c;
};
NcEl.prototype.append = NcEl.prototype.appendChild;
NcEl.prototype.removeChild = function (c) {
  const i = this.children.indexOf(c);
  if (i !== -1) this.children.splice(i, 1);
  c.parentNode = null; return c;
};
NcEl.prototype.setAttribute = function (k, v) {
  this.attrs[k] = String(v);
  if (k === "id") this.id = String(v);
  if (k === "type") this.type = String(v);
};
NcEl.prototype.getAttribute = function (k) {
  return Object.prototype.hasOwnProperty.call(this.attrs, k)
    ? this.attrs[k] : null;
};
Object.defineProperty(NcEl.prototype, "parentElement", {
  get: function () { return this.parentNode; }
});
Object.defineProperty(NcEl.prototype, "childNodes", {
  get: function () { return this.children; }
});
Object.defineProperty(NcEl.prototype, "textContent", {
  get: function () {
    return this.children.map(function (c) {
      return c.nodeType === 3 ? c.text : (c.textContent || "");
    }).join("");
  },
  set: function (v) {
    this.children = v ? [{ nodeType: 3, text: String(v) }] : [];
  }
});
NcEl.prototype.contains = function (other) {
  let n = other;
  while (n) { if (n === this) return true; n = n.parentNode; }
  return false;
};
NcEl.prototype.closest = function (sel) {
  let n = this;
  while (n) {
    if (n.tagName &&
        n.tagName.toLowerCase() === sel.toLowerCase()) return n;
    n = n.parentNode;
  }
  return null;
};
NcEl.prototype.getBoundingClientRect = function () {
  return { width: 100, height: 20, top: 0, left: 0,
    right: 100, bottom: 20 };
};
NcEl.prototype.focus = function () {};
NcEl.prototype.select = function () {};
NcEl.prototype.dispatchEvent = function () { return true; };
NcEl.prototype.addEventListener = function (ev, fn) {
  (this._listeners = this._listeners || {})[ev] = fn;
};
NcEl.prototype.click = function () {
  this.clicked = true;
  if (this.tagName === "INPUT" && this.type === "checkbox") {
    this.checked = !this.checked;
  }
  if (this._listeners && this._listeners.click) {
    this._listeners.click();
  }
};
function ncMatches(el, sel) {
  return sel.split(",").some(function (part) {
    part = part.trim();
    if (!part) return false;
    let tag = part, attr = null, attrVal = null, attrSub = false;
    const b = part.indexOf("[");
    if (b !== -1) {
      tag = part.slice(0, b);
      const inner = part.slice(b + 1, part.lastIndexOf("]"));
      const eq = inner.indexOf("=");
      let name = inner.slice(0, eq);
      if (name.slice(-1) === "*") {
        attrSub = true; name = name.slice(0, -1);
      }
      attr = name;
      attrVal = inner.slice(eq + 1)
        .replace(/^['"]|['"]$/g, "");
    }
    if (tag && tag !== "*" &&
        el.tagName !== tag.toUpperCase()) return false;
    if (attr) {
      const v = el.getAttribute(attr);
      if (v == null) return false;
      return attrSub ? v.indexOf(attrVal) !== -1 : v === attrVal;
    }
    return true;
  });
}
function ncQueryAll(root, sel) {
  const out = [];
  (function walk(node) {
    (node.children || []).forEach(function (c) {
      if (c.nodeType === 3) return;
      if (ncMatches(c, sel)) out.push(c);
      walk(c);
    });
  })(root);
  return out;
}
NcEl.prototype.querySelectorAll = function (sel) {
  return ncQueryAll(this, sel);
};
NcEl.prototype.querySelector = function (sel) {
  return ncQueryAll(this, sel)[0] || null;
};
function makeNcDoc() {
  const html = new NcEl("html");
  const body = new NcEl("body");
  html.appendChild(body);
  const doc = {
    documentElement: html, body: body,
    createElement: function (tag) { return new NcEl(tag); },
    createTextNode: function (t) {
      return { nodeType: 3, text: String(t) };
    },
    querySelectorAll: function (sel) {
      return ncQueryAll(html, sel);
    },
    querySelector: function (sel) {
      return ncQueryAll(html, sel)[0] || null;
    },
    getElementById: function (id) {
      return ncQueryAll(html, "*").filter(function (e) {
        return e.id === id;
      })[0] || null;
    }
  };
  return doc;
}
function ncText(parent, text) {
  parent.appendChild({ nodeType: 3, text: text,
    parentNode: parent });
  return parent;
}
function ncToggle(doc, labelText) {
  const lab = new NcEl("label");
  ncText(lab, labelText + " ");
  const input = new NcEl("input");
  input.setAttribute("type", "checkbox");
  lab.appendChild(input);
  doc.body.appendChild(lab);
  return input;
}
function ncTextBox(doc, labelText, preset) {
  const lab = new NcEl("label");
  ncText(lab, labelText);
  const ta = new NcEl("textarea");
  if (preset) ta.value = preset;
  lab.appendChild(ta);
  doc.body.appendChild(lab);
  return ta;
}
const NC_FNS = ["isVisible", "controlLabel", "setNativeValue",
  "setVerified", "isNetcraftHost", "netcraftPlan",
  "netcraftGuideLines", "ncDetailsSection",
  "buildNetcraftExtra", "ncFindTextBox", "ncLiveOutcome",
  "netcraftOutcomeLines", "ncConfirmationPresent",
  "guideNetcraft", "watchNetcraft"];
function ncLoad(doc, diagState) {
  let tickFn = null;
  const sandbox = {
    document: doc,
    window: {
      getComputedStyle: function () {
        return { display: "block", visibility: "visible" };
      }
    },
    location: { hostname: "report.netcraft.com" },
    Diag: {
      set: function (k, v) { diagState[k] = v; },
      setHeader: function () {},
      setExtra: function (fn) { diagState.extra = fn(); },
      debug: function () {}
    },
    clearStash: function () { diagState.stashCleared = true; },
    HTMLTextAreaElement: function () {},
    HTMLInputElement: function () {},
    HTMLSelectElement: function () {},
    Event: function () {},
    setTimeout: function (fn) { fn(); return 0; },
    setInterval: function (fn) { tickFn = fn; return 1; },
    clearInterval: function () {},
    navigator: {},
    console: console
  };
  const src = NC_FNS.map(function (n) {
    return extractFn(reportfillSrc, n);
  }).join("\n");
  const api = vm.runInNewContext(src +
    "\n;({ guideNetcraft: guideNetcraft, " +
    "plan: netcraftPlan, lines: netcraftGuideLines, " +
    "outcomeLines: netcraftOutcomeLines });", sandbox);
  return { api: api, tick: function () { tickFn(); } };
}
const NC_STASH = {
  from: "Phish <x@phish.example>", subject: "Verify now",
  urls: ["https://phish.example/login"],
  netcraft: {
    evidence: "Phishing URL: https://phish.example/login\n" +
      "Claimed sender: Phish <x@phish.example>",
    url: "https://phish.example/login",
    domain: "phish.example"
  },
  savedAt: Date.now()
};
(function () {
  // Scenario 1: the box appears once the USER clicks
  // the switch (v1.0.109/RC15 item 3: the watcher flips
  // nothing — it waits, and pastes the moment the box
  // exists).
  const doc = makeNcDoc();
  const ex = ncToggle(doc, "Extract URLs");
  const bk = ncToggle(doc, "Report in bulk");
  const emailLab = new NcEl("label");
  ncText(emailLab, "Your email address");
  const emailIn = new NcEl("input");
  emailIn.setAttribute("type", "email");
  emailLab.appendChild(emailIn);
  doc.body.appendChild(emailLab);
  const submit = new NcEl("button");
  ncText(submit, "Report Malicious URL");
  doc.body.appendChild(submit);
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  ok("netcraft drive: the guide's lead asks for the " +
    "user's click (RC15: the add-on pastes, it does " +
    "not flip)",
    diag.lead === "Click \u201CExtract URLs\u201D on " +
      "the form \u2014 I'll paste your report text " +
      "into the box as soon as it appears.",
    diag.lead);
  env.tick(); env.tick(); env.tick(); env.tick();
  ok("netcraft drive: the watcher flips NOTHING — both " +
    "switches stay off and unclicked while it waits",
    ex.checked === false && bk.checked === false &&
    ex.clicked === false && bk.clicked === false);
  // The user clicks "Extract URLs"; the form answers
  // with the box.
  ex.click();
  const ta = ncTextBox(doc, "The text containing URLs:");
  env.tick();
  ok("netcraft drive: the evidence lands in the box " +
    "once it appears",
    ta.value === NC_STASH.netcraft.evidence);
  env.tick();
  ok("netcraft drive: the settled lines report the fill " +
    "and clear the stash",
    diag.lead === env.api.outcomeLines(
      env.api.plan(NC_STASH), "filled").lead &&
    diag.stashCleared === true);
  ok("netcraft drive: the filled section in the pane " +
    "says what was filled",
    (function () {
      let found = "";
      (function walk(n) {
        (n.children || []).forEach(function (c) {
          if (c.nodeType !== 3 &&
              /The report text is in the form's/.test(
                c.textContent || "")) found = c.textContent;
          walk(c);
        });
      })(diag.extra);
      return !!found;
    })());
  ok("netcraft drive: the email box is never filled and " +
    "the submit button is never clicked",
    emailIn.value === "" && emailIn.clicked === false &&
    submit.clicked === false);
})();
(function () {
  // Scenario 2: the box never appears — hand instructions.
  const doc = makeNcDoc();
  ncToggle(doc, "Extract URLs");
  ncToggle(doc, "Report in bulk");
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  for (let i = 0; i < 12; i++) env.tick();
  // v1.0.108 (RC14) set the horizon: at twelve ticks
  // the watcher has not settled — the RC13 five-second
  // give-up printed failure lines far too early.
  // v1.0.109 (RC15): what it waits ON is the user's
  // click, and the lead keeps asking for it.
  ok("netcraft drive: twelve ticks in, the watcher is " +
    "still waiting on the user's click, not declaring " +
    "failure (RC14's horizon, RC15's flow)",
    diag.lead === "Click \u201CExtract URLs\u201D on " +
      "the form \u2014 I'll paste your report text " +
      "into the box as soon as it appears.",
    diag.lead);
  for (let i = 0; i < 240; i++) env.tick();
  ok("netcraft drive: a box that never appears degrades " +
    "to hand instructions after the full two-minute " +
    "wait, not silence",
    /URLs box never appeared/.test(diag.lead || "") &&
    /Click \u201CExtract URLs\u201D/.test(diag.lead || "") &&
    /paste the report text/.test(diag.lead || ""));
})();
(function () {
  // Scenario 3: the box already holds the user's words.
  const doc = makeNcDoc();
  ncToggle(doc, "Extract URLs");
  ncToggle(doc, "Report in bulk");
  const ta = ncTextBox(doc, "The text containing URLs:",
    "the user's own words");
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  env.tick(); env.tick();
  ok("netcraft drive: the user's own text is never " +
    "overwritten",
    ta.value === "the user's own words" &&
    /already holds your words/.test(diag.lead || ""));
})();
(function () {
  const lines = ncLoad(makeNcDoc(), {}).api.lines(
    { evidence: "x", url: "https://phish.example/login" });
  const joined = lines.join("\n");
  ok("netcraft guide lines: extraction is automatic, " +
    "details optional, email the user's choice, submit " +
    "the user's click",
    /pulls the address out of the pasted text/.test(joined) &&
    /Add further details/.test(joined) &&
    /optional/.test(joined) &&
    /never fills it in/.test(joined) &&
    /never submits the form/.test(joined));
})();

// ---------- (3) the walk line + the grant page ----------
// RC15 re-pins: the walk's pre-click state line and
// the whole grant page are DELETED (item 15) — these
// pin their absence.
ok("walk: NO pre-click state line exists (RC15 deletes " +
  "the RC10 pointer line with the grant itself)",
  contentSrc.indexOf(
    "these links \\u2014 the same single grant the ") === -1 &&
  contentSrc.indexOf(
    "these links. You\\u2019ll be asked in a new tab ") === -1 &&
  contentSrc.indexOf(
    "these links. You\\u2019ll be asked when you click.") === -1);
ok("grant page: popup.html carries NO grant slot and " +
  "NO main wrapper — the ordinary popup stands alone (RC15)",
  popupSrc.indexOf('id="sa-grant-slot"') === -1 &&
  popupSrc.indexOf('id="sa-popup-main"') === -1 &&
  popupSrc.indexOf('id="sa-details-slot"') !== -1);
ok("grant page: demand.js carries NO grant-mode " +
  "machinery (no slimming, no grant branch) (RC15)",
  demandSrc.indexOf("function slimGrantPage()") === -1 &&
  demandSrc.indexOf('"sa-popup-main", "sa-permission-slot"') === -1 &&
  demandSrc.indexOf("if (!grantPage) {") === -1);
(function () {
  function loadDemand(search) {
    const removed = [];
    const els = {
      "sa-popup-main": { remove: function () {
        removed.push("sa-popup-main"); } },
      "sa-permission-slot": { remove: function () {
        removed.push("sa-permission-slot"); } },
      "sa-grant-slot": { remove: function () {
        removed.push("sa-grant-slot"); } }
    };
    const sandbox = {
      module: { exports: {} },
      location: { search: search },
      document: {
        getElementById: function (id) { return els[id] || null; }
      },
      console: console
    };
    vm.runInNewContext(demandSrc, sandbox);
    return { api: sandbox.module.exports, removed: removed };
  }
  // RC15 re-pins: the grant-page API is gone entirely —
  // a ?sa-grant=hosts open is now just a popup open.
  const g = loadDemand("?sa-grant=hosts");
  ok("grant page: demand.js exports no grant-page " +
    "machinery at all (RC15)",
    typeof g.api.isGrantPage === "undefined" &&
    typeof g.api.slimGrantPage === "undefined");
  ok("grant page: a ?sa-grant=hosts open removes " +
    "nothing — there is no grant mode to enter (RC15)",
    g.removed.length === 0);
  const p = loadDemand("");
  ok("grant page: a plain popup open is likewise " +
    "untouched (the machinery is simply absent) (RC15)",
    typeof p.api.isGrantPage === "undefined" &&
    typeof p.api.slimGrantPage === "undefined" &&
    p.removed.length === 0);
})();
ok("popup legend: the four grammar lines, matching the " +
  "panel's RC11 legend word for word",
  popupSrc.indexOf(
    "green &mdash; an email: one click opens it in " +
    "Gmail, ready to send.") !== -1 &&
  popupSrc.indexOf(
    "blue &mdash; a form on a website: the &#8599; " +
    "means it opens in a new tab.") !== -1 &&
  popupSrc.indexOf(
    "green with a blue frame &mdash; both kinds " +
    "inside: an email and a form.") !== -1 &&
  popupSrc.indexOf(
    "slate &mdash; a different road: not a report, " +
    "but a legal demand to have your data deleted.") !== -1 &&
  contentSrc.indexOf(
    "an email: one click opens it in Gmail, ready to send.") !== -1 &&
  contentSrc.indexOf(
    "a form on a website: the \\u2197 means it opens in a new tab.") !== -1);
ok("popup legend: the retired orange line is gone, and " +
  "no orange control exists in the panel's JS",
  popupSrc.indexOf("you're on your own") === -1 &&
  popupSrc.indexOf("#e8710a") === -1 &&
  contentSrc.indexOf('"sf-btn-orange"') === -1 &&
  contentSrc.indexOf("sf-dot-orange") === -1 &&
  reportfillSrc.indexOf("sf-btn-orange") === -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
