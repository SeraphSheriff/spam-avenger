// Spam Avenger — the RC14 test. Born with v1.0.108
// (the v1.0.88 RC14 package, Michael's live-test notes
// on RC13, Dec 5 2026):
//   (1) SEND-AS NOTE ONCE, AT THE TOP — the recipient-
//       mismatch note rendered under every flattened
//       sender row and inside the payload sections
//       (three-plus copies in one panel). It renders
//       ONCE per panel, at the top of the lanes area,
//       when the mismatch applies, and nowhere when it
//       doesn't.
//   (2) PAYLOAD EMAIL LAUNCHED TREATMENT — the payload
//       rows' email buttons (registrar leg, host leg)
//       gain the sender rows' treatment: the ✓ + time
//       badge on the button and the "Launched …" line
//       after a click, persisted for the render.
//   (3) PAYLOAD EMAIL LEGS LOSE THEIR DRAFT BOXES —
//       the To/Subject/body preview box inside
//       payloadEmailBlock is gone (the user reads the
//       draft in the compose); the form-lane evidence
//       boxes (Cloudflare, Netcraft, registrar kits)
//       stay.
//   (4) CLOUDFLARE FILL RELIABILITY — root cause: the
//       payload Cloudflare buttons copied and opened
//       but never STASHED, so the guide on the form
//       had no case to fill from. The buttons stash
//       now (the Netcraft pattern); reportfill polls
//       for a late stash (1s, up to 2 min); and the
//       watcher verifies fills against the live page,
//       settling "failed" — never claiming a fill that
//       didn't land — when the form won't keep the
//       text, and waiting out a 15-second grace before
//       calling a box missing (the boxes appear only
//       once the user picks the report category).
//   (5) NETCRAFT — (a) the evidence is the SHORT
//       report only: exactly one http(s) URL (the
//       payload URL), no headers, no source, no
//       bystander strings for Extract URLs to harvest.
//       (b) The watcher waits and retries for two
//       minutes before declaring failure (RC13 gave up
//       at five seconds), says which step it is on
//       while trying, and simply fills when the
//       switches are already on.
//   (6) ONE PERMISSION, ONE ASK — a grant learned
//       through any relay path runs ONE refresh: both
//       asks clear in the live render, the website
//       check runs against the open message, and the
//       "next message you open" deferral is gone.
// Run: node tests/test-v1108-rc14.js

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
  manifest.version === "1.0.88", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build \u2014 the relabel emptied the RC17.88 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC14.88', internal version absent",
  hdrSandbox.saHeaderText("RC14.88", "1.0.108") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC14.88" &&
  hdrSandbox.saHeaderText("RC14.88", "1.0.108")
    .indexOf("1.0.108") === -1);

// ---------- a small fake DOM (the RC13 pattern) ----------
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
FakeEl.prototype.remove = function () {
  if (this.parent) {
    const i = this.parent.children.indexOf(this);
    if (i !== -1) this.parent.children.splice(i, 1);
    this.parent = null;
  }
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
FakeEl.prototype.querySelectorAll = function (sel) {
  const out = [];
  const cls = sel.charAt(0) === "." ? sel.slice(1) : null;
  (function walk(n) {
    n.children.forEach(function (c) {
      if (c.nodeType === 3) return;
      if (cls && (" " + (c.className || "") + " ")
          .indexOf(" " + cls + " ") !== -1) out.push(c);
      if (!cls && c.id === sel.replace(/^#/, "")) out.push(c);
      walk(c);
    });
  })(this);
  return out;
};
FakeEl.prototype.querySelector = function (sel) {
  return this.querySelectorAll(sel)[0] || null;
};
function textNode(t) {
  return { nodeType: 3, text: String(t), parent: null };
}
function h(tag, attrs) {
  const el = new FakeEl(tag);
  if (attrs) {
    for (const k in attrs) {
      if (k === "class") el.className = attrs[k];
      else if (k === "id") el.id = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
  }
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null) continue;
    el.appendChild(typeof c === "string" ? textNode(c) : c);
  }
  return el;
}
function findAll(root, pred) {
  const out = [];
  (function walk(n) {
    (n.children || []).forEach(function (c) {
      if (c.nodeType === 3) return;
      if (pred(c)) out.push(c);
      walk(c);
    });
  })(root);
  return out;
}

// ---------- (1) the send-as note: once, at the top ----------
// Drive the real wiring segment — the address read, the
// factory, and the top append — against a fake stack.
function driveSendAs(recipient, accountEmail) {
  const start = contentSrc.indexOf(
    "var sendAsAddr = window.SpamAvenger.sendAsHintFor");
  const endMark = "stack.appendChild(sendAsTopNote);";
  const end = contentSrc.indexOf(endMark, start);
  const seg = (start === -1 || end === -1) ? ""
    : contentSrc.slice(start, end + endMark.length);
  const stack = new FakeEl("div");
  const sandbox = {
    window: { SpamAvenger: SA },
    signedInAccountEmail: function () { return accountEmail; },
    h: h,
    stack: stack,
    a: { recipient: recipient }
  };
  vm.runInNewContext(seg, sandbox);
  return stack;
}
(function () {
  const stack = driveSendAs("mjf@colorami.com",
    "spamdodger@gmail.com");
  const notes = stack.children.filter(function (c) {
    return (" " + (c.className || "") + " ")
      .indexOf(" sf-sendas-hint ") !== -1;
  });
  ok("send-as drive: a mismatched recipient renders the " +
    "note EXACTLY ONCE, as the stack's first child",
    stack.children.length === 1 && notes.length === 1 &&
    stack.children[0] === notes[0] &&
    notes[0].textContent.indexOf("mjf@colorami.com") !== -1,
    "children=" + stack.children.length);
  const stack2 = driveSendAs("spamdodger@gmail.com",
    "spamdodger@gmail.com");
  ok("send-as drive: no mismatch renders the note " +
    "NOWHERE (the stack stays empty)",
    stack2.children.length === 0);
  ok("send-as source: exactly one sendAsHintEl() call " +
    "survives in content.js — the top note",
    count(contentSrc, "= sendAsHintEl();") === 1 &&
    count(contentSrc, 'sendAsHintEl("letter")') === 0);
})();
(function () {
  // The note is a non-lane child with no .sf-status
  // travel tag: the regroup must leave it in the top
  // slot while the lanes sort beneath it.
  const api = vm.runInNewContext(
    extractFn(contentSrc, "saLaneGroupOf") + "\n" +
    extractFn(contentSrc, "saRegroupStack") +
    "\n;({ regroup: saRegroupStack });", {});
  const stack = new FakeEl("div");
  const note = h("p", { "class": "sf-fine sf-sendas-hint" },
    "This spam was addressed to mjf@colorami.com.");
  stack.appendChild(note);
  function lane(id, cls) {
    const t = h("button",
      { "class": "sf-acc-toggle " + cls, "id": id + "-toggle" });
    const p = h("div",
      { "class": "sf-acc-panel", "id": id + "-panel" });
    stack.appendChild(t); stack.appendChild(p);
  }
  lane("sf-sec-ftc", "sf-btn-blue");
  lane("sf-sec-complaint", "sf-btn-green");
  api.regroup(stack);
  ok("send-as regroup: the note keeps the top slot " +
    "while the lanes sort beneath it",
    stack.children[0] === note &&
    stack.children[1].id === "sf-sec-complaint-toggle" &&
    stack.children[3].id === "sf-sec-ftc-toggle",
    stack.children.map(function (c) {
      return c.id || c.className;
    }).join(","));
})();

// ---------- (2)+(3) payload email blocks, driven ----------
// The real payloadCompose + payloadEmailBlock over the
// real badge helpers, with a stubbed compose fit.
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
  const btns = findAll(w, function (e) {
    return e.tagName === "BUTTON";
  });
  const tas = findAll(w, function (e) {
    return e.tagName === "TEXTAREA";
  });
  ok("payload block: NO draft preview box renders — " +
    "the block is the action button alone (item 3)",
    tas.length === 0 && btns.length === 1 &&
    btns[0].textContent.indexOf(
      "Open in Gmail \u2014 just click Send") !== -1);
  const btn = btns[0];
  const statusOf = function () {
    return findAll(w, function (e) {
      return (" " + (e.className || "") + " ")
        .indexOf(" sf-status ") !== -1;
    })[0];
  };
  // v1.0.109 (RC15, item 1): the launched LINE under
  // the button is gone — the block carries no .sf-status
  // element at all, before or after the click; the
  // on-button chip is the whole stamp.
  ok("payload block: before the click there is no " +
    "badge and NO launched line element exists",
    findAll(btn, function (e) {
      return e.className === "sf-done-badge";
    }).length === 0 && statusOf() === undefined);
  btn.click();
  const badges = findAll(btn, function (e) {
    return e.className === "sf-done-badge";
  });
  ok("payload click: the compose opened, the ✓ + time " +
    "badge rides the button, and NO line renders " +
    "under it (RC15 item 1 supersedes RC14 item 2's " +
    "line)",
    d.opened.length === 1 && badges.length === 1 &&
    /^\u2713 \d/.test(badges[0].textContent || "") &&
    statusOf() === undefined,
    JSON.stringify({
      opened: d.opened.length,
      badge: badges.length &&
        badges[0].textContent }));
  const w2 = d.api.block(PD_COMPLAINT, "x.example|registrar");
  const btn2 = findAll(w2, function (e) {
    return e.tagName === "BUTTON";
  })[0];
  const status2 = findAll(w2, function (e) {
    return (" " + (e.className || "") + " ")
      .indexOf(" sf-status ") !== -1;
  })[0];
  ok("payload block: a re-render of the same row in " +
    "the same panel shows the chip it earned " +
    "(persisted for the render) — still no line",
    findAll(btn2, function (e) {
      return e.className === "sf-done-badge";
    }).length === 1 && status2 === undefined);
  const w3 = d.api.block(PD_COMPLAINT, "x.example|host");
  const btn3 = findAll(w3, function (e) {
    return e.tagName === "BUTTON";
  })[0];
  ok("payload block: the stamp is per leg — the host " +
    "leg of the same domain starts unstamped",
    findAll(btn3, function (e) {
      return e.className === "sf-done-badge";
    }).length === 0);
})();
(function () {
  const d = drivePayloadBlock(null);
  const w = d.api.block(PD_COMPLAINT, "y.example|registrar");
  const btn = findAll(w, function (e) {
    return e.tagName === "BUTTON";
  })[0];
  btn.click();
  ok("payload click: a failed fit stamps NOTHING and " +
    "opens nothing",
    d.opened.length === 0 &&
    findAll(btn, function (e) {
      return e.className === "sf-done-badge";
    }).length === 0 &&
    Object.keys(d.launched).length === 0);
})();
ok("payload source: payloadEmailBlock renders no " +
  "textarea and no send-as call; the Cloudflare and " +
  "Netcraft evidence boxes are GONE from the payload " +
  "rows (v1.0.109/RC15 item 2); the registrar kit's " +
  "box remains",
  (function () {
    const seg = contentSrc.slice(
      contentSrc.indexOf("function payloadEmailBlock"),
      contentSrc.indexOf("function payloadRowEl"));
    return seg.indexOf("textarea") === -1 &&
      seg.indexOf("sendAsHintEl") === -1 &&
      contentSrc.indexOf("sf-payload-cf-evidence-") === -1 &&
      contentSrc.indexOf(
        "sf-payload-netcraft-evidence-") === -1 &&
      contentSrc.indexOf("sf-payload-reg-evidence-") !== -1;
  })());

// ---------- (4) Cloudflare: the stash, the poll, the verify ----------
// Panel side, by source shape: both payload Cloudflare
// buttons route through the stashing opener now.
ok("cf panel: both payload Cloudflare buttons stash " +
  "before opening (the RC13 live-test root cause: " +
  "they only copied, so the guide had no case; " +
  "v1.0.109/RC15: the helper takes the evidence " +
  "STRING — the legs' textareas are gone)",
  contentSrc.indexOf("function payloadCfCopyOpen(") !== -1 &&
  contentSrc.indexOf(
    "payloadCfCopyOpen(pcfBtn, pcfBtnLabel, pcfEvidence, pd);") !== -1 &&
  contentSrc.indexOf(
    "payloadCfCopyOpen(cBtn, cBtnLabel, cfEvidence2, pd);") !== -1 &&
  contentSrc.indexOf("payloadCopyOpen(pcfBtn") === -1 &&
  contentSrc.indexOf("payloadCopyOpen(cBtn") === -1 &&
  contentSrc.indexOf("evidence: evidence,") !== -1 &&
  contentSrc.indexOf("category: cfPhish") !== -1 &&
  contentSrc.indexOf("urls: pd.url ? [pd.url] : []") !== -1);
// reportfill side, by source shape: the read is
// factored and the poll exists with its discipline.
ok("cf reportfill: the stash read is factored " +
  "(dispatchStash / handleStashRead) and the poll " +
  "re-checks every second for up to two minutes",
  reportfillSrc.indexOf("function dispatchStash(") !== -1 &&
  reportfillSrc.indexOf("function handleStashRead(") !== -1 &&
  reportfillSrc.indexOf("function watchForStash()") !== -1 &&
  reportfillSrc.indexOf(
    "Date.now() + 2 * 60 * 1000") !== -1 &&
  reportfillSrc.indexOf("}, 1000);") !== -1 &&
  reportfillSrc.indexOf("handleStashRead(res);") !== -1);

// The watcher drive, on the RC05 harness shape: a
// minimal fake form whose boxes can arrive late or
// refuse to keep a fill.
class CfEl {
  constructor(tag, text) {
    this.tagName = String(tag).toUpperCase();
    this._text = text || "";
    this.children = [];
    this.parentElement = null;
    this.attrs = {}; this.style = {};
    this.value = ""; this.checked = false;
    this.clicked = false; this.disabled = false;
    this.readOnly = false;
  }
  get textContent() {
    return this._text + this.children.map(function (c) {
      return c.textContent;
    }).join("");
  }
  set textContent(v) { this._text = v; this.children = []; }
  append(c) {
    c.parentElement = this; this.children.push(c);
    return c;
  }
  appendChild(c) { return this.append(c); }
  getAttribute(n) {
    return n in this.attrs ? this.attrs[n] : null;
  }
  setAttribute(n, v) { this.attrs[n] = v; }
  closest(sel) {
    let n = this;
    while (n) {
      if (sel === "label" && n.tagName === "LABEL") return n;
      n = n.parentElement;
    }
    return null;
  }
  contains(o) {
    let n = o;
    while (n) { if (n === this) return true; n = n.parentElement; }
    return false;
  }
  querySelectorAll(sel) { return cfQueryAll(this, sel); }
  querySelector(sel) {
    return cfQueryAll(this, sel)[0] || null;
  }
  getBoundingClientRect() {
    return { width: 100, height: 20 };
  }
  addEventListener() {}
  dispatchEvent() { return true; }
  focus() {}
  select() {}
  click() { this.clicked = true; }
}
function cfMatchPart(el, part) {
  part = part.trim();
  const m = part.match(
    /^([a-zA-Z]+)?(?:\[([\w-]+)(\*?=)'([^']*)'\])?$/);
  if (!m) return false;
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  if (m[2]) {
    const v = el.getAttribute(m[2]);
    if (v === null) return false;
    if (m[3] === "*=" ? v.indexOf(m[4]) === -1 : v !== m[4]) {
      return false;
    }
  }
  return true;
}
function cfQueryAll(root, sel) {
  const parts = sel.split(",");
  const out = [];
  (function walk(node) {
    node.children.forEach(function (c) {
      if (parts.some(function (p) {
        return cfMatchPart(c, p);
      })) out.push(c);
      walk(c);
    });
  })(root);
  return out;
}
function cfLabeled(labelText, el) {
  const lab = new CfEl("label", labelText);
  if (el) lab.append(el);
  return lab;
}
const CF_FNS = ["isVisible", "controlLabel",
  "setNativeValue", "setVerified", "cloudflarePlan",
  "cfScanFields", "cfFindEvidenceBox", "cfFindField",
  "cfLiveOutcome", "cloudflareOutcomeLines",
  "cfConfirmationPresent", "watchCloudflare"];
function cfLoad(doc) {
  const lines = {};
  let clears = 0, tickFn = null;
  const src = CF_FNS.map(function (n) {
    return extractFn(reportfillSrc, n);
  }).join("\n");
  const factory = new Function(
    "document", "window", "Diag", "clearStash",
    "HTMLTextAreaElement", "HTMLInputElement",
    "HTMLSelectElement", "Event", "setTimeout",
    "setInterval", "clearInterval",
    src + "; return { plan: cloudflarePlan," +
    " outcomeLines: cloudflareOutcomeLines," +
    " watch: watchCloudflare };");
  function FakeTextarea() {}
  function FakeInput() {}
  function FakeSelect() {}
  const api = factory(doc, {
    getComputedStyle: function () {
      return { display: "block", visibility: "visible" };
    }
  }, {
    debug: function () {},
    set: function (k, v) { lines[k] = v; },
    setHeader: function () {},
    setExtra: function (fn) { fn(); }
  }, function () { clears++; },
  FakeTextarea, FakeInput, FakeSelect, Event,
  function (fn) { fn(); return 0; },
  function (fn) { tickFn = fn; return 1; },
  function () {});
  return { api: api, lines: lines,
    tick: function () { if (tickFn) tickFn(); },
    clears: function () { return clears; } };
}
function cfDoc() {
  const body = new CfEl("body");
  const main = body.append(new CfEl("div"));
  const doc = {
    body: body,
    querySelectorAll: function (sel) {
      return cfQueryAll(body, sel);
    },
    querySelector: function (sel) {
      return cfQueryAll(body, sel)[0] || null;
    },
    getElementById: function () { return null; },
    createElement: function (tag) { return new CfEl(tag); }
  };
  return { doc: doc, main: main };
}
const CF_STASH = {
  from: "\"LV\" <x@jiuzhicui.example>",
  subject: "Bags",
  urls: ["https://v2.hocnfl.example/56revv2/fvew26fg.html"],
  cloudflare: {
    urls: ["https://v2.hocnfl.example/56revv2/fvew26fg.html"],
    comments: "",
    evidence: "URLs in the message:\n" +
      "https://v2.hocnfl.example/56revv2/fvew26fg.html\n\n" +
      "Facts narrative.",
    category: "phishing",
    domain: "v2.hocnfl.example"
  }
};
(function () {
  // The boxes arrive late — the user is still picking
  // the report category, which is what reveals them.
  const f = cfDoc();
  const L = cfLoad(f.doc);
  const p = L.api.plan(CF_STASH);
  L.api.watch(p);
  for (let i = 0; i < 5; i++) L.tick();
  ok("cf drive: five ticks with no boxes on the form " +
    "— the watcher has declared NOTHING (the grace: " +
    "no 'couldn't find' lines while the category pick " +
    "is still the user's move)",
    L.lines.lead === undefined);
  const urls = new CfEl("textarea");
  f.main.append(cfLabeled("Evidence URLs", urls));
  const logs = new CfEl("textarea");
  logs.attrs = { placeholder: "Provide a detailed " +
    "description of the infringement" };
  f.main.append(cfLabeled(
    "Logs or other evidence of abuse", logs));
  L.tick(); L.tick(); L.tick();
  ok("cf drive: once the boxes appear the fills land " +
    "and verify against the live page — the settled " +
    "line claims exactly what the boxes hold, and " +
    "the stash clears",
    urls.value === p.urlsText &&
    logs.value === p.evidenceText &&
    L.lines.lead === "I filled the form's URLs box " +
      "and logs/evidence box with the evidence." &&
    L.clears() >= 1,
    L.lines.lead);
})();
(function () {
  // The form's framework wipes every fill: the boxes
  // exist but never keep the text.
  const f = cfDoc();
  function hostile(label, placeholder) {
    const el = new CfEl("textarea");
    if (placeholder) el.attrs = { placeholder: placeholder };
    Object.defineProperty(el, "value", {
      get: function () { return ""; },
      set: function () {}
    });
    f.main.append(cfLabeled(label, el));
    return el;
  }
  hostile("Evidence URLs");
  hostile("Logs or other evidence of abuse",
    "Provide a detailed description of the infringement");
  const L = cfLoad(f.doc);
  const p = L.api.plan(CF_STASH);
  L.api.watch(p);
  for (let i = 0; i < 6; i++) L.tick();
  ok("cf drive: a form that won't keep the text gets " +
    "the plain failure line — the paste path named, " +
    "no fill ever claimed",
    typeof L.lines.lead === "string" &&
    L.lines.lead.indexOf("I tried to fill the URLs " +
      "box, but the form wouldn't keep the text") !== -1 &&
    L.lines.lead.indexOf("I filled") === -1,
    L.lines.lead);
  const lines = L.api.outcomeLines(p,
    { urls: "failed", evidence: "failed" });
  ok("cf outcomes: the failed state is a pure-lines " +
    "branch of its own (blockers first, paste path " +
    "named for both boxes)",
    lines.lead.indexOf("wouldn't keep the text") !== -1 &&
    lines.sub1.indexOf("logs-or-evidence box, but " +
      "the form wouldn't keep the text") !== -1);
})();

// ---------- (5a) Netcraft evidence: exactly one URL ----------
// Fixtures carry the bystanders the RC13 live test
// harvested: the user's own domain and addresses and
// Google message-ID strings, all inside the headers
// the old builder appended.
const NC5_A = {
  from: "\"Adobe Systems\" <deals@mgrousert.example>",
  subject: "Your Adobe document is ready",
  recipient: "mjf@colorami.com",
  ip: "203.0.113.9",
  urls: ["https://mgrousert.example/?d=Adobe"],
  fullHeaders: "From: \"Adobe Systems\" " +
    "<deals@mgrousert.example>\n" +
    "Message-ID: <CAKabc123@mail.gmail.com>\n" +
    "Received: from mx.google.com by colorami.com\n" +
    "To: spamdodger@gmail.com\n" +
    "Return-Path: <bounce@mgrousert.example>",
  bodyText: "Open your document."
};
function nc5Row(over) {
  return Object.assign({
    domain: "mgrousert.example",
    host: "mgrousert.example",
    url: "https://mgrousert.example/?d=Adobe",
    urls: ["https://mgrousert.example/?d=Adobe"],
    furnitureOnly: false, bystander: false,
    viaRedirect: null,
    registrarInfo: {
      registrar: "NICENIC INTERNATIONAL GROUP CO., LIMITED",
      registered: "2026-11-30T08:15:00Z",
      registrarAbuse: "abuse@nicenic.example"
    },
    hostInfo: { ip: "46.151.182.209",
      org: "Example Host Ltd" }
  }, over || {});
}
function urlTokens(text) {
  return String(text).match(/https?:\/\/[^\s]+/g) || [];
}
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    NC5_A, nc5Row());
  ok("netcraft evidence: the mgrousert shape builds " +
    "the short report — exactly ONE http(s) URL in " +
    "it, and it is the payload URL",
    typeof ev === "string" &&
    urlTokens(ev).length === 1 &&
    urlTokens(ev)[0] === "https://mgrousert.example/?d=Adobe",
    ev && urlTokens(ev).join(","));
  ok("netcraft evidence: no bystander strings survive " +
    "— no colorami, no gmail message-ID host, no user " +
    "addresses, no abuse-desk address, no @ anywhere",
    ev.indexOf("colorami") === -1 &&
    ev.indexOf("gmail.com") === -1 &&
    ev.indexOf("spamdodger") === -1 &&
    ev.indexOf("Message-ID") === -1 &&
    ev.indexOf("Full headers") === -1 &&
    ev.indexOf("@") === -1);
  ok("netcraft evidence: the ask and the compact facts " +
    "block ride — review / block in feeds / takedown, " +
    "brand, registrar, registration date, host IP/org",
    ev.indexOf("I ask Netcraft to review it, block " +
      "it in its anti-phishing feeds, and pursue " +
      "takedown") !== -1 &&
    ev.indexOf("Adobe Systems") !== -1 &&
    ev.indexOf("NICENIC INTERNATIONAL GROUP CO., " +
      "LIMITED") !== -1 &&
    ev.indexOf("2026-11-30") !== -1 &&
    ev.indexOf("46.151.182.209") !== -1 &&
    ev.indexOf("Example Host Ltd") !== -1);
  const evCf = SA.buildPayloadNetcraftEvidence(
    NC5_A, nc5Row({ hostInfo: null, hostCloudflare: true }));
  ok("netcraft evidence: a Cloudflare-fronted row " +
    "says so in the facts and still holds one URL",
    evCf.indexOf("behind Cloudflare") !== -1 &&
    urlTokens(evCf).length === 1);
  const evChain = SA.buildPayloadNetcraftEvidence(
    NC5_A, nc5Row({ viaRedirect: {
      parentDomain: "hocnfl.example",
      chain: ["https://hocnfl.example/a",
        "https://mgrousert.example/?d=Adobe"]
    } }));
  ok("netcraft evidence: a redirect chain contributes " +
    "NOTHING — its URLs are other URLs and stay out",
    evChain.indexOf("hocnfl.example") === -1 &&
    urlTokens(evChain).length === 1);
})();

// ---------- (5b) Netcraft watcher: patience + pre-on switches ----------
// The RC13 harness shape, self-contained.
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
  return {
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
}
function ncText(parent, text) {
  parent.appendChild({ nodeType: 3, text: text,
    parentNode: parent });
  return parent;
}
function ncToggle(doc, labelText, preOn) {
  const lab = new NcEl("label");
  ncText(lab, labelText + " ");
  const input = new NcEl("input");
  input.setAttribute("type", "checkbox");
  if (preOn) input.checked = true;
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
    "plan: netcraftPlan });", sandbox);
  return { api: api, tick: function () { tickFn(); } };
}
const NC_STASH = {
  from: "Phish <x@phish.example>", subject: "Verify now",
  urls: ["https://phish.example/login"],
  netcraft: {
    evidence: "I am reporting a phishing / fraud page: " +
      "https://phish.example/login — facts follow.",
    url: "https://phish.example/login",
    domain: "phish.example"
  },
  savedAt: Date.now()
};
function extraTexts(node, out) {
  out = out || [];
  if (!node) return out;
  if (node.nodeType !== 3 && node.textContent) {
    out.push(node.textContent);
  }
  (node.children || []).forEach(function (c) {
    extraTexts(c, out);
  });
  return out;
}
(function () {
  // The box arrives LATE — long past RC13's five-second
  // give-up. The watcher keeps waiting, says so, and
  // fills when the box lands. (v1.0.109/RC15: it waits
  // on the USER's click now — the switches stay exactly
  // as they were; the box materializing here stands in
  // for the form answering that click.)
  const doc = makeNcDoc();
  const ex = ncToggle(doc, "Extract URLs", false);
  const bk = ncToggle(doc, "Report in bulk", false);
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  for (let i = 0; i < 12; i++) env.tick();
  ok("netcraft drive: twelve ticks in — past RC13's " +
    "give-up — the lead still asks for the user's " +
    "click, the filled section says it is waiting, " +
    "and neither switch has been touched",
    diag.lead === "Click \u201CExtract URLs\u201D on " +
      "the form \u2014 I'll paste your report text " +
      "into the box as soon as it appears." &&
    extraTexts(diag.extra).some(function (t) {
      return t.indexOf("Waiting for the form's URLs " +
        "box") !== -1;
    }) &&
    ex.checked === false && bk.checked === false &&
    ex.clicked === false && bk.clicked === false,
    diag.lead);
  const ta = ncTextBox(doc, "The text containing URLs:");
  env.tick(); env.tick();
  ok("netcraft drive: when the box finally appears " +
    "the evidence lands and the settled lines say so",
    ta.value === NC_STASH.netcraft.evidence &&
    /I pasted your report text/.test(diag.lead || ""),
    diag.lead);
})();
(function () {
  // The switches are already on when the watcher
  // arrives: it simply fills, and never clicks them.
  const doc = makeNcDoc();
  const ex = ncToggle(doc, "Extract URLs", true);
  const bk = ncToggle(doc, "Report in bulk", true);
  const ta = ncTextBox(doc, "The text containing URLs:");
  const diag = {};
  const env = ncLoad(doc, diag);
  env.api.guideNetcraft(NC_STASH);
  env.tick(); env.tick();
  ok("netcraft drive: switches already on — the box " +
    "fills and neither switch is ever clicked",
    ta.value === NC_STASH.netcraft.evidence &&
    ex.clicked === false && bk.clicked === false &&
    ex.checked === true && bk.checked === true);
})();

// ---------- (6) one permission, one ask ----------
(function () {
  const start = contentSrc.indexOf("var saGrantListeners");
  const fireSrc = extractFn(contentSrc, "saFireHostGranted");
  const seg = (start === -1 || !fireSrc) ? ""
    : contentSrc.slice(start,
        contentSrc.indexOf(fireSrc) + fireSrc.length);
  const api = vm.runInNewContext(seg +
    "\n;({ on: saOnHostGranted, fire: saFireHostGranted });",
    {});
  const ran = [];
  // One render's two asks register under the SAME key —
  // the shape the panel actually builds.
  api.on("msg-A", function () { ran.push("probe"); });
  api.on("msg-A", function () { ran.push("walk"); });
  api.fire("msg-A");
  ok("grant registry: firing one render's key runs " +
    "BOTH its asks' hooks, once each",
    JSON.stringify(ran) === JSON.stringify(
      ["probe", "walk"]),
    ran.join(","));
  api.fire("msg-A");
  ok("grant registry: the hooks are one-shot — a " +
    "second fire runs nothing",
    ran.length === 2);
  api.on("msg-B", function () { ran.push("other"); });
  api.on("msg-C", function () { ran.push("cee"); });
  api.fire("msg-B");
  ok("grant registry: registering a newer render " +
    "supersedes the older renders' listeners (msg-B's " +
    "hook was dropped when msg-C registered)",
    ran.indexOf("other") === -1 && ran.length === 2);
  api.fire("msg-C");
  ok("grant registry: the newest render's hook is " +
    "the one that survives to fire",
    JSON.stringify(ran) === JSON.stringify(
      ["probe", "walk", "cee"]),
    ran.join(","));
})();
(function () {
  const refresh = extractFn(contentSrc,
    "refreshAfterHostGrant");
  ok("grant refresh: one coordinator — it records the " +
    "grant, fires the asks' hooks, re-runs the lane " +
    "gating against the open message, and re-settles " +
    "the classification",
    refresh.indexOf("a.hostAccess = true;") !== -1 &&
    refresh.indexOf("saFireHostGranted(msgKey);") !== -1 &&
    refresh.indexOf("runLaneGating()") !== -1 &&
    refresh.indexOf("applyClassification(true)") !== -1 &&
    refresh.indexOf("applyGrantGatingDelta();") !== -1);
  ok("grant refresh: the deferral is GONE — the old " +
    "'will run on the next message you open' line " +
    "exists nowhere in content.js",
    contentSrc.indexOf("will run on the next message " +
      "you open") === -1 &&
    contentSrc.indexOf("Permission granted \u2014 the " +
      "website checks will run") === -1);
  const probeAt = contentSrc.indexOf(
    "probeGrantBtn.addEventListener");
  const probeSeg = probeAt === -1 ? "" :
    contentSrc.slice(probeAt, probeAt + 700);
  ok("grant refresh: the website-check box registers " +
    "its own removal and its grant runs the refresh",
    contentSrc.indexOf("blockedNotes.indexOf(probeBox)") !== -1 &&
    probeSeg.indexOf("refreshAfterHostGrant();") !== -1);
  const ask = extractFn(contentSrc, "askThenWalk");
  ok("grant refresh: the walk's grant runs the same " +
    "refresh (then walks, as it always did)",
    ask.indexOf("refreshAfterHostGrant();") !== -1 &&
    ask.indexOf("refreshAfterHostGrant();") <
      ask.indexOf("runWalk();"));
  ok("grant refresh: the walk's ask also clears on a " +
    "grant it didn't start, and a focus re-check is " +
    "registered for this render",
    contentSrc.indexOf("saOnHostGranted(msgKey, function () {\n" +
      "        walkPermNote.style.display") !== -1 &&
    contentSrc.indexOf('window.addEventListener("focus", ' +
      "saGrantFocusRecheck);") !== -1);
  ok("grant refresh: the ungranted behavior is " +
    "unchanged — the probe box still renders only on " +
    "an explicit not-granted answer, and the walk gate " +
    "still asks first",
    contentSrc.indexOf("if (a.hostAccess === false && " +
      "a.senderDomain &&") !== -1 &&
    extractFn(contentSrc, "saWalkGate").indexOf(
      'granted === false ? "ask" : "run"') !== -1);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
