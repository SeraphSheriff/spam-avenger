// Spam Avenger for Gmail — v1.0.109 (RC15) pins.
// Born with v1.0.109. The RC14 live test (Dec 5, 2026)
// came back "nearly there" on the mechanics and left
// four items:
//   (1) LAUNCHED LINES REMOVED, CHIP ONLY — the gray
//       "✓ Complaint opened …" / "✓ Launched …" lines
//       under the flattened sender rows and the payload
//       email buttons duplicated the on-button ✓ + time
//       chip. The lines are gone everywhere; the chip
//       and its persistence are untouched.
//   (2) PAYLOAD FORM LANES LOSE THEIR EVIDENCE BOXES —
//       the payload Cloudflare and Netcraft legs (and,
//       same shape, the sender-side link-host
//       Cloudflare lane) no longer render a big evidence
//       textarea: explainer + button stay, and the
//       guide on the form page carries the full report
//       text in its Report text section.
//   (3) NETCRAFT GUIDE: THE USER CLICKS, THE ADD-ON
//       PASTES — the form fills the moment the user
//       clicks "Extract URLs"; there was never a timing
//       fault. reportfill's watcher no longer flips the
//       "Extract URLs" / "Report in bulk" switches: the
//       guide's lead asks for the click, the watcher
//       waits for the box, pastes the moment it exists
//       (at once when it was already showing), and never
//       fills the email box, never submits, never
//       overwrites the user's text.
//   (4) NETCRAFT EVIDENCE: KILL THE BARE-DOMAIN VECTOR —
//       colorami.com STILL landed in Netcraft's
//       Filtered URLs off the RC14 build: the brand
//       fact printed "Anthem Blue Cross | colorami.com
//       - Eft Settlement" — the analysis's brand value
//       glued the lure fragment onto the brand. The
//       brand extraction is fixed at the source (the
//       display name alone, cleaned), and the Netcraft
//       evidence builder sanitizes every fact value so
//       the ONLY domain-shaped token in the evidence is
//       the payload URL's own domain.
// Run: node tests/test-v1109-rc15.js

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
function findAll(root, pred) {
  const out = [];
  (function walk(n) {
    if (!n || n.nodeType === 3) return;
    if (n.tagName && pred(n)) out.push(n);
    (n.children || []).forEach(walk);
  })(root);
  return out;
}

// ---------- identity ----------
ok("manifest version is 1.0.88",
  manifest.version === "1.0.88", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC17.88 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC15.88', internal version absent",
  hdrSandbox.saHeaderText("RC15.88", "1.0.109") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC15.88" &&
  hdrSandbox.saHeaderText("RC15.88", "1.0.109")
    .indexOf("1.0.109") === -1);

// ---------- a small fake DOM (the RC13/RC14 pattern) ----------
function FakeEl(tag) {
  this.tagName = String(tag).toUpperCase();
  this.children = [];
  this.className = ""; this.id = ""; this.style = {};
  this.parent = null; this.attrs = {};
  this._listeners = {};
}
Object.defineProperty(FakeEl.prototype, "childNodes", {
  get: function () { return this.children; }
});
Object.defineProperty(FakeEl.prototype, "textContent", {
  get: function () {
    return this.children.map(function (c) {
      return c.nodeType === 3 ? c.text : (c.textContent || "");
    }).join("");
  },
  set: function (v) {
    this.children = v ? [{ nodeType: 3, text: String(v),
      parent: this }] : [];
  }
});
FakeEl.prototype.appendChild = function (c) {
  if (c.parent) {
    const i = c.parent.children.indexOf(c);
    if (i !== -1) c.parent.children.splice(i, 1);
  }
  c.parent = this; this.children.push(c); return c;
};
FakeEl.prototype.setAttribute = function (k, v) {
  this.attrs[k] = String(v);
  if (k === "id") this.id = String(v);
  if (k === "class") this.className = String(v);
};
FakeEl.prototype.getAttribute = function (k) {
  return Object.prototype.hasOwnProperty.call(this.attrs, k)
    ? this.attrs[k] : null;
};
FakeEl.prototype.addEventListener = function (ev, fn) {
  (this._listeners[ev] = this._listeners[ev] || []).push(fn);
};
FakeEl.prototype.click = function () {
  (this._listeners.click || []).forEach(function (fn) {
    fn({});
  });
};
function h(tag, attrs) {
  const e = new FakeEl(tag);
  if (attrs) Object.keys(attrs).forEach(function (k) {
    if (k === "class") e.className = attrs[k];
    else e.setAttribute(k, attrs[k]);
  });
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null) continue;
    if (typeof c === "string") {
      e.appendChild({ nodeType: 3, text: c, parent: e });
    } else e.appendChild(c);
  }
  return e;
}

// ---------- (1) launched lines: source pins ----------
ok("item 1: no sf-complaint-status anywhere in content.js",
  contentSrc.indexOf("sf-complaint-status") === -1);
ok("item 1: the forward's status element is never " +
  "created or written (comment mentions aside)",
  contentSrc.indexOf('mkStashStatus("sf-fwd-status")') === -1 &&
  contentSrc.indexOf('getElementById("sf-fwd-status")') === -1);
ok("item 1: the payload email block carries no " +
  ".sf-status element at all",
  (function () {
    const seg = contentSrc.slice(
      contentSrc.indexOf("function payloadEmailBlock"),
      contentSrc.indexOf("function payloadRowEl"));
    return seg.indexOf("sf-status") === -1 &&
      seg.indexOf("saLaunchedText") === -1;
  })());
ok("item 1: the Google lane KEEPS its status element — " +
  "it carries Gmail's own 'Already reported' state, " +
  "not a launched line",
  contentSrc.indexOf('"id": "sf-google-status"') !== -1 &&
  contentSrc.indexOf(
    '"Already reported to Google \\u2713"') !== -1);
ok("item 1: the forward's done() still records and " +
  "badges — only the line write is gone",
  (function () {
    const start = contentSrc.indexOf(
      "function gmailForwardPhish()");
    const done = contentSrc.indexOf("function done()", start);
    const seg = contentSrc.slice(done, done + 900);
    return seg.indexOf('recordLaunched("fwd")') !== -1 &&
      seg.indexOf('getElementById("sf-fwd-phish")') !== -1 &&
      seg.indexOf("textContent = saLaunchedText") === -1;
  })());

// ---------- (1) launched lines: the payload drive ----------
function drivePayloadBlock(fitPlan) {
  const helpers = contentSrc.slice(
    contentSrc.indexOf("// [sa-history-helpers-begin]"),
    contentSrc.indexOf("// [sa-history-helpers-end]"));
  const opened = [];
  const launched = {};
  const sandbox = {
    window: {
      SpamAvenger: {
        fitGivenComplaint: function () { return fitPlan; }
      },
      open: function (url) { opened.push(url); }
    },
    document: {
      createElement: function (tag) { return new FakeEl(tag); }
    },
    h: h,
    pasteWarnEl: function () { return null; },
    payloadLaunched: launched,
    accountIndex: function () { return "0"; },
    navigator: {},
    setTimeout: function () { return 0; }
  };
  const api = vm.runInNewContext(helpers + "\n" +
    extractFn(contentSrc, "payloadCompose") + "\n" +
    extractFn(contentSrc, "payloadEmailBlock") +
    "\n;({ block: payloadEmailBlock });", sandbox);
  return { api: api, opened: opened, launched: launched };
}
const PD_COMPLAINT = {
  to: "abuse@registrar.example",
  subject: "DNS abuse report — x.example",
  body: "Hello Registrar Abuse Team,…"
};
(function () {
  const plan = { mode: "direct", complaint: PD_COMPLAINT,
    url: "https://mail.google.com/mail/?view=cm&fs=1" };
  const d = drivePayloadBlock(plan);
  const w = d.api.block(PD_COMPLAINT, "x.example|registrar");
  const btn = findAll(w, function (e) {
    return e.tagName === "BUTTON";
  })[0];
  btn.click();
  const badges = findAll(btn, function (e) {
    return e.className === "sf-done-badge";
  });
  const lines = findAll(w, function (e) {
    return (" " + (e.className || "") + " ")
      .indexOf(" sf-status ") !== -1;
  });
  ok("item 1 drive: after the click the chip is on the " +
    "button and NO launched line exists in the block",
    d.opened.length === 1 && badges.length === 1 &&
    /^\u2713 \d/.test(badges[0].textContent || "") &&
    lines.length === 0,
    JSON.stringify({ opened: d.opened.length,
      badges: badges.length, lines: lines.length }));
  const w2 = d.api.block(PD_COMPLAINT, "x.example|registrar");
  ok("item 1 drive: a re-render re-stamps the chip " +
    "from the render's map — still no line",
    findAll(w2, function (e) {
      return e.className === "sf-done-badge";
    }).length === 1 &&
    findAll(w2, function (e) {
      return (" " + (e.className || "") + " ")
        .indexOf(" sf-status ") !== -1;
    }).length === 0);
})();

// ---------- (2) evidence boxes: source pins ----------
ok("item 2: the payload Cloudflare evidence id is gone",
  contentSrc.indexOf("sf-payload-cf-evidence-") === -1);
ok("item 2: the payload Netcraft evidence id is gone",
  contentSrc.indexOf("sf-payload-netcraft-evidence-") === -1);
ok("item 2: the sender-side Cloudflare evidence id " +
  "is gone",
  contentSrc.indexOf("sf-cf-evidence") === -1);
ok("item 2: the buttons remain — payload Cloudflare, " +
  "payload Netcraft, sender-side Cloudflare",
  contentSrc.indexOf(
    '"Copy evidence & open the Cloudflare abuse form"') !== -1 &&
  contentSrc.indexOf(
    '"Copy evidence & open the Netcraft report form \\u2197"') !== -1 &&
  contentSrc.indexOf(
    'id: "sf-open-cf-form"') !== -1);
ok("item 2: the explainers remain — payload Cloudflare " +
  "one-liner, Netcraft one-liner, sender-side note",
  contentSrc.indexOf(
    '"Cloudflare hides the real host, so this goes "') !== -1 &&
  contentSrc.indexOf(
    '"Netcraft blocks reported phish in browser "') !== -1 &&
  contentSrc.indexOf(
    "sits behind Cloudflare. Cloudflare hides ") !== -1);
ok("item 2: the registrar form kit's evidence box " +
  "REMAINS (out of scope, untouched)",
  contentSrc.indexOf("sf-payload-reg-evidence-") !== -1);
ok("item 2: the stash/copy mechanics are unchanged in " +
  "shape — the Cloudflare helper stashes the evidence " +
  "string, Netcraft stashes its built string, the " +
  "sender lane copies its built string",
  contentSrc.indexOf("evidence: evidence,") !== -1 &&
  contentSrc.indexOf("category: cfPhish") !== -1 &&
  contentSrc.indexOf("evidence: ncEvidence") !== -1 &&
  contentSrc.indexOf(
    "navigator.clipboard.writeText(cfEvidence)") !== -1);

// ---------- the Netcraft fake form (the RC13 pattern) ----------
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
  "buildNetcraftExtra", "cloudflareGuideLines",
  "buildCloudflareExtra", "ncFindTextBox", "ncLiveOutcome",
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
    "plan: netcraftPlan, cfExtra: buildCloudflareExtra, " +
    "ncExtra: buildNetcraftExtra });", sandbox);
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
function extraTextareas(root) {
  return findAll(root, function (e) {
    return e.tagName === "TEXTAREA";
  });
}

// ---------- (2) the guides carry the full report text ----------
(function () {
  const doc = makeNcDoc();
  const env = ncLoad(doc, {});
  const cfText = "CF REPORT TEXT — the full evidence, " +
    "every line of it, carried by the guide now.";
  const wrap = env.api.cfExtra({
    evidenceText: cfText,
    urls: ["https://phish.example/login"],
    domain: "phish.example", category: "phishing"
  });
  const tas = extraTextareas(wrap);
  ok("item 2 drive: the Cloudflare guide's Report text " +
    "section carries the FULL stashed evidence",
    tas.length === 1 && tas[0].value === cfText &&
    (wrap.textContent || "").indexOf(
      "Report text (the evidence") !== -1);
  const plan = env.api.plan(NC_STASH);
  const nwrap = env.api.ncExtra(plan, {});
  const ntas = extraTextareas(nwrap);
  ok("item 2 drive: the Netcraft guide's Report text " +
    "section carries the FULL stashed evidence",
    ntas.length === 1 &&
    ntas[0].value === NC_STASH.netcraft.evidence &&
    (nwrap.textContent || "").indexOf("Report text") !== -1);
})();

// ---------- (3) Netcraft: the user clicks, the add-on pastes ----------
ok("item 3: the toggle finders are deleted from " +
  "reportfill outright",
  reportfillSrc.indexOf("function ncFindToggle") === -1 &&
  reportfillSrc.indexOf("function ncToggleOn") === -1 &&
  reportfillSrc.indexOf("function ncFlipToggle") === -1);
ok("item 3: watchNetcraft clicks nothing, ever",
  extractFn(reportfillSrc, "watchNetcraft")
    .indexOf(".click()") === -1);
ok("item 3: the guide's lead is the click instruction",
  reportfillSrc.indexOf(
    '"Click \\u201CExtract " +') !== -1 &&
  reportfillSrc.indexOf(
    "your report text into the box as soon as it ") !== -1);
ok("item 3: the filled section describes the flow " +
  "truthfully — pastes after your click, flips nothing",
  reportfillSrc.indexOf(
    "the box your click on ") !== -1 &&
  reportfillSrc.indexOf(
    "no switch on the form was touched.") !== -1 &&
  reportfillSrc.indexOf(
    "Spam Avenger doesn't flip the form's ") !== -1);
(function () {
  // The box is absent; the user clicks; the paste lands.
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
  for (let i = 0; i < 6; i++) env.tick();
  ok("item 3 drive: while the box is absent the watcher " +
    "touches NEITHER switch (no flip, no click)",
    ex.checked === false && bk.checked === false &&
    ex.clicked === false && bk.clicked === false);
  ok("item 3 drive: the lead keeps asking for the click",
    diag.lead === "Click \u201CExtract URLs\u201D on " +
      "the form \u2014 I'll paste your report text " +
      "into the box as soon as it appears.",
    diag.lead);
  ex.click(); // the user's own click on the form
  const ta = ncTextBox(doc, "The text containing URLs:");
  env.tick();
  ok("item 3 drive: once the box appears after the " +
    "user's click, the evidence is pasted and verified",
    ta.value === NC_STASH.netcraft.evidence);
  env.tick();
  ok("item 3 drive: the email box is never filled and " +
    "submit is never clicked",
    emailIn.value === "" && emailIn.clicked === false &&
    submit.clicked === false);
})();
(function () {
  // The box is already showing on arrival: paste at
  // once, and the lead never asks for a click.
  const doc = makeNcDoc();
  ncToggle(doc, "Extract URLs");
  ncToggle(doc, "Report in bulk");
  const ta = ncTextBox(doc, "The text containing URLs:");
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  ok("item 3 drive: a pre-existing box swaps the lead " +
    "to 'already showing' at once",
    /already showing/.test(diag.lead || ""), diag.lead);
  env.tick();
  ok("item 3 drive: a pre-existing box is pasted on " +
    "the first tick, no click asked or needed",
    ta.value === NC_STASH.netcraft.evidence);
})();
(function () {
  // The box already holds the user's words.
  const doc = makeNcDoc();
  ncToggle(doc, "Extract URLs");
  ncToggle(doc, "Report in bulk");
  const ta = ncTextBox(doc, "The text containing URLs:",
    "the user's own words");
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  env.tick(); env.tick();
  ok("item 3 drive: the user's own text is never " +
    "overwritten",
    ta.value === "the user's own words" &&
    /already holds your words/.test(diag.lead || ""));
})();

// ---------- (4) the brand fix + evidence hygiene ----------
const POLLUTED_FROM =
  "\"Anthem Blue Cross | colorami.com - Eft Settlement\" " +
  "<dse_NA4_mjf@secure.net>";
const FIELDCASE_FROM =
  "\"Anthem Blue Cross\" colorami.com - Eft Settlement " +
  "<dse_NA4_mjf@secure.net>";
ok("item 4: the panel-facing brand is the brand alone " +
  "for the polluted quoted display name",
  SA.buildFormFieldEvidence({ from: POLLUTED_FROM },
    "brand") === "Anthem Blue Cross",
  SA.buildFormFieldEvidence({ from: POLLUTED_FROM },
    "brand"));
ok("item 4: the brand is clean for the Oct 20 field-case " +
  "From shape too (quoted name, lure tail after it)",
  SA.buildFormFieldEvidence({ from: FIELDCASE_FROM },
    "brand") === "Anthem Blue Cross",
  SA.buildFormFieldEvidence({ from: FIELDCASE_FROM },
    "brand"));
ok("item 4: an honest brand survives whole; a bare " +
  "domain or bare address yields no brand",
  SA.buildFormFieldEvidence(
    { from: "\"Louis Vuitton\" <x@lv.example>" },
    "brand") === "Louis Vuitton" &&
  SA.buildFormFieldEvidence(
    { from: "colorami.com <x@secure.net>" },
    "brand") === null &&
  SA.buildFormFieldEvidence(
    { from: "x@secure.net" }, "brand") === null);
ok("item 4: reportfill's mirror of the brand cleanup " +
  "(the FTC/GoDaddy claimed-company fills) agrees",
  (function () {
    const sb = {};
    vm.runInNewContext(
      extractFn(reportfillSrc, "claimedDisplayName") + "\n" +
      extractFn(reportfillSrc, "claimedCleanName") + "\n" +
      extractFn(reportfillSrc, "claimedCompany"), sb);
    return sb.claimedCompany({ from: POLLUTED_FROM }) ===
      "Anthem Blue Cross" &&
      sb.claimedCompany({ from: FIELDCASE_FROM }) ===
      "Anthem Blue Cross";
  })());
const DOMAIN_RE = /\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b/gi;
function domainTokens(text) {
  return Array.from(new Set(
    (String(text).match(DOMAIN_RE) || [])
      .map(function (t) { return t.toLowerCase(); })))
    .sort();
}
function evidenceIsClean(a, pd) {
  const ev = SA.buildPayloadNetcraftEvidence(a, pd);
  const rest = ev.split(pd.url).join("");
  return domainTokens(rest).length === 0 &&
    JSON.stringify(domainTokens(ev)) ===
      JSON.stringify(domainTokens(pd.url));
}
const MG_URL = "https://mgrousert.com/seye/" +
  "0la024znld5csnd89sbs6shs7sh6ahn3f9el0kugcaikyahvghajdbg" +
  "r7w63gdfivcV77.html";
const mgA = {
  from: POLLUTED_FROM,
  subject: "You have received an encrypted message",
  urls: [MG_URL], ip: "161.58.2.116"
};
const mgPd = {
  domain: "mgrousert.com", url: MG_URL, urls: [MG_URL],
  registrarInfo: {
    registrar: "NICENIC INTERNATIONAL GROUP CO., LIMITED",
    registered: "2026-07-27"
  },
  hostCloudflare: true
};
ok("item 4: the mgrousert-shaped evidence's domain " +
  "tokens are exactly the payload URL's own",
  evidenceIsClean(mgA, mgPd));
ok("item 4: colorami.com appears NOWHERE in the " +
  "mgrousert-shaped evidence",
  SA.buildPayloadNetcraftEvidence(mgA, mgPd)
    .indexOf("colorami.com") === -1);
ok("item 4: a host org / abuse contact carrying " +
  "foreign domains is stripped from the facts",
  (function () {
    const a = { from: POLLUTED_FROM, urls: [MG_URL] };
    const pd = {
      domain: "mgrousert.com", url: MG_URL, urls: [MG_URL],
      hostInfo: {
        org: "Evil Host evil.example LLC",
        abuseEmail: "abuse@evil.example"
      }
    };
    const ev = SA.buildPayloadNetcraftEvidence(a, pd);
    return ev.indexOf("evil.example") === -1 &&
      evidenceIsClean(a, pd);
  })());
ok("item 4: a registrar string carrying its own " +
  "domain is stripped too",
  (function () {
    const a = { from: "\"PayPal\" <x@phish.example>",
      urls: ["https://phish.example/login"] };
    const pd = {
      domain: "phish.example",
      url: "https://phish.example/login",
      urls: ["https://phish.example/login"],
      registrarInfo: {
        registrar: "NameSilo, namesilo.example",
        registered: "2026-12-01"
      }
    };
    const ev = SA.buildPayloadNetcraftEvidence(a, pd);
    return ev.indexOf("namesilo.example") === -1 &&
      evidenceIsClean(a, pd);
  })());
ok("item 4: a plain fixture's evidence is clean and " +
  "the payload URL stands whole on its own line",
  (function () {
    const a = { from: "\"PayPal\" <x@phish.example>",
      urls: ["https://phish.example/login"] };
    const pd = {
      domain: "phish.example",
      url: "https://phish.example/login",
      urls: ["https://phish.example/login"],
      registrarInfo: { registrar: "NameSilo, LLC",
        registered: "2026-12-01" }
    };
    const ev = SA.buildPayloadNetcraftEvidence(a, pd);
    return evidenceIsClean(a, pd) &&
      ev.indexOf("\nhttps://phish.example/login\n") !== -1;
  })());

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
