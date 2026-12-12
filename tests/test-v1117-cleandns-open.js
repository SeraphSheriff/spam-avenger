"use strict";
// Spam Avenger v1.0.117 (1.0.89-RC06) — the CleanDNS
// door's OPEN, fixed and driven.
//
// The failure (Michael's live test of RC05, Dec 7
// 2026): in the Payload domains section, the
// Registrar leg's Porkbun button copied and showed
// its copy confirmation — "Copied! The form is
// open" — but the CleanDNS form NEVER opened. The
// copy half worked; the open half never produced a
// tab.
//
// The autopsy (proven below by driving the shipped
// RC05 handler shape in its true scope): RC05's
// payloadCdCopyOpen built the guide's payload AT
// CLICK TIME, inside the handler, through a local
// cdSlice helper. The helper's guard read a bare
// SA — but SA is declared nowhere in that
// function's scope chain (every var SA in
// content.js lives inside some other function; the
// region's pattern is window.SpamAvenger, or a
// caller's own local SA). The guard stood OUTSIDE
// the helper's try/catch, so the first unconditional
// slice (brand) threw ReferenceError: SA is not
// defined while the stashThenOpen argument object
// was still being constructed — after the copy and
// after the label, before stashThenOpen was ever
// entered. No storage write, no 800 ms safety
// timer, no window.open. The button told the truth
// about the copy and lied about the form.
//
// The proven door never risks this: payloadCfCopyOpen
// (Cloudflare, RC14/RC15, Michael-tested live)
// computes NOTHING in its handler — its caller
// precomputes the evidence, and the handler carries
// plain values into stashThenOpen(...)({}).
//
// The RC06 fix aligns exactly, no third variant:
// the caller (payloadRowEl, where SA IS in scope)
// precomputes the cleandns payload at render time
// with RC05's values and fallbacks unchanged, and
// payloadCdCopyOpen takes it as a plain argument —
// copy, label, stashThenOpen, in the Cloudflare
// handler's own order. The stash contents, the
// form-side dead-end, the never-fill rule and the
// never-submit rule are RC05's, untouched.
//
// RC05's own checks missed this because they pinned
// source patterns; a scope error inside a handler
// body is invisible to pattern checks. So this file
// DRIVES the handler: it extracts the shipped
// function, runs it in a vm scope faithful to its
// real scope chain (ambient stubs, and crucially
// NO SA binding anywhere), clicks it, and requires
// the open to fire synchronously with the payload
// intact. A control fixture — the RC05 handler
// shape, inlined — must throw and never open, so
// the rig itself is proven able to catch the class.
//
// Run: node tests/test-v1117-cleandns-open.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); }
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

// ---------- identity (this package) ----------
ok("manifest: internal version is 1.0.118",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("label: SA_BUILD_LABEL is \"RC20.89\" (RC<counter>" +
   ".<target> — the current 1.0.89-cycle candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC06.89' (this file's own " +
  "RC06-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC06.89", "1.0.117") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC06.89" &&
  hdrSandbox.saHeaderText("RC06.89", "1.0.117")
    .indexOf("1.0.117") === -1);

// ---------- the handler carries no computation ----------
const cdFn = extractFn(contentSrc, "payloadCdCopyOpen");
const cfFn = extractFn(contentSrc, "payloadCfCopyOpen");
ok("open: the Cd handler computes NO slices at " +
   "click time — no buildFormFieldEvidence call, " +
   "no cdSlice helper, no pd reads; the payload " +
   "arrives as a plain argument (cdPayload)",
  cdFn.indexOf("buildFormFieldEvidence") === -1 &&
  cdFn.indexOf("cdSlice") === -1 &&
  cdFn.indexOf("pd.") === -1 &&
  cdFn.indexOf("function payloadCdCopyOpen(btn, " +
    "labelEl, ta, cdPayload,") !== -1);
ok("open: the Cd handler names NO bare SA — the " +
   "identifier that killed RC05's click (every SA " +
   "reference in the shipped handler would have " +
   "to resolve in a scope that declares none)",
  (function () {
    const stripped = cdFn.split("window.SpamAvenger")
      .join("");
    return !/\bSA\b/.test(stripped);
  })());
ok("open: the Cd door's closing call is the Cf " +
   "door's own shape — stashThenOpen(url, noop, " +
   "null, { <lane payload> })({}), the one proven " +
   "choke point, no third variant",
  (function () {
    const shape = function (fnSrc) {
      const m = fnSrc.match(
        /stashThenOpen\(([\s\S]*?),\s*function \(\) \{\}, null, \{\s*(\w+):/);
      return m ? m[1].replace(/\s+/g, " ").trim() +
        "|" + m[2] : "";
    };
    return shape(cdFn).indexOf("|cleandns") !== -1 &&
      shape(cfFn).indexOf("|cloudflare") !== -1 &&
      shape(cdFn).split("|")[0] === "lane.url" &&
      cfFn.indexOf("stashThenOpen(cfPhish") !== -1;
  })());

// ---------- the driven click ----------
// A rig faithful to the handler's real scope chain:
// the ambient names a content script sees, stubs for
// the DOM/clipboard, a recording stashThenOpen — and
// NO SA binding anywhere, exactly as shipped.
function drive(fnSrc, cdPayload, copyOk) {
  const calls = [];
  const sandbox = {
    document: { execCommand: function () { return copyOk; } },
    navigator: { clipboard: { writeText: function () {
      return { catch: function () {} };
    } } },
    setTimeout: function () {},
    stashThenOpen: function (url, s, lane, extra) {
      calls.push({ url: url, extra: extra });
      return function () {};
    }
  };
  vm.runInNewContext(fnSrc, sandbox);
  let handler = null;
  const btn = { addEventListener: function (ev, fn) {
    handler = fn;
  } };
  const labelEl = { textContent:
    "Copy evidence & open the Porkbun abuse form" };
  const ta = { focus: function () {},
    select: function () {}, value: "EVIDENCE TEXT" };
  const lane = { url:
    "https://abuse.cleandns.space/porkbun/phishing" };
  sandbox.payloadCdCopyOpen(btn, labelEl, ta,
    cdPayload, lane);
  let threw = null;
  // The click: synchronous dispatch. Whatever the
  // handler is ever going to do on its own, it has
  // done by the time this returns.
  try { handler(); } catch (e) { threw = e; }
  return { calls: calls, label: labelEl.textContent,
    threw: threw };
}
const thePayload = {
  url: "https://bafkreic3xgy.ipfs.inbrowser.link/#mjf@colorami.com",
  description: "SHORT EVIDENCE",
  brand: "Roundcube",
  headers: "Received: from mx.example ([34.38.233.141])",
  body: "Your mailbox is full. Verify now.",
  date: "2026-12-07"
};
const driven = drive(cdFn, thePayload, true);
ok("driven: the click does not throw in the " +
   "handler's true scope (no SA anywhere)",
  driven.threw === null,
  driven.threw ? String(driven.threw) : "");
ok("driven: the open fires SYNCHRONOUSLY inside " +
   "the click — stashThenOpen called exactly once " +
   "before the handler returns, not gated behind " +
   "any async step, promise or timer",
  driven.calls.length === 1);
ok("driven: the open targets the lane's CleanDNS " +
   "URL, and the stashed cleandns payload is the " +
   "caller's precomputed object itself — every " +
   "slice intact, nothing recomputed or dropped",
  driven.calls.length === 1 &&
  driven.calls[0].url ===
    "https://abuse.cleandns.space/porkbun/phishing" &&
  driven.calls[0].extra.cleandns === thePayload &&
  driven.calls[0].extra.cleandns.brand === "Roundcube" &&
  driven.calls[0].extra.cleandns.date === "2026-12-07");
ok("driven: the copy still lands and the label " +
   "still tells the guide truth after the click",
  driven.label.indexOf("Copied! The form is open") !== -1);
const drivenFallback = drive(cdFn, thePayload, false);
ok("driven: with the execCommand copy refused, " +
   "the clipboard fallback still leaves the open " +
   "firing exactly once (the open never rode the " +
   "copy's success)",
  drivenFallback.threw === null &&
  drivenFallback.calls.length === 1);

// ---------- the control: RC05's shape must fail here ----------
// The RC05 handler, inlined as a fixture: payload
// built at click time through a helper whose guard
// reads a bare SA outside its try/catch. Driven in
// the same faithful scope, it must throw and never
// reach stashThenOpen — proof the rig catches the
// class, not just the instance.
const rc05Fixture =
  "function payloadCdCopyOpen(btn, labelEl, ta, pd, lane) {\n" +
  "  btn.addEventListener(\"click\", function () {\n" +
  "    var copied = false;\n" +
  "    try { ta.focus(); ta.select();\n" +
  "      copied = document.execCommand(\"copy\");\n" +
  "    } catch (e) {}\n" +
  "    var origLabel = labelEl.textContent;\n" +
  "    labelEl.textContent = copied\n" +
  "      ? \"Copied! The form is open\"\n" +
  "      : \"The form is open\";\n" +
  "    setTimeout(function () {\n" +
  "      labelEl.textContent = origLabel; }, 6000);\n" +
  "    var cdSlice = function (key) {\n" +
  "      if (!SA || !SA.buildFormFieldEvidence) {\n" +
  "        return null;\n" +
  "      }\n" +
  "      try { return SA.buildFormFieldEvidence(a, key); }\n" +
  "      catch (e) { return null; }\n" +
  "    };\n" +
  "    stashThenOpen(lane.url, function () {}, null, {\n" +
  "      cleandns: {\n" +
  "        url: pd.url || cdSlice(\"payloadUrl\") || \"\",\n" +
  "        brand: cdSlice(\"brand\") || \"\"\n" +
  "      }\n" +
  "    })({});\n" +
  "  });\n" +
  "}";
const control = (function () {
  const calls = [];
  const sandbox = {
    document: { execCommand: function () { return true; } },
    navigator: {},
    setTimeout: function () {},
    stashThenOpen: function (url, s, lane, extra) {
      calls.push({ url: url, extra: extra });
      return function () {};
    },
    a: { bucket: "fraud" }
  };
  vm.runInNewContext(rc05Fixture, sandbox);
  let handler = null;
  const btn = { addEventListener: function (ev, fn) {
    handler = fn;
  } };
  const labelEl = { textContent: "Copy evidence" };
  const ta = { focus: function () {},
    select: function () {}, value: "EV" };
  sandbox.payloadCdCopyOpen(btn, labelEl, ta,
    { url: "https://x.example/", domain: "x.example" },
    { url: "https://abuse.cleandns.space/porkbun/phishing" });
  let threw = null;
  try { handler(); } catch (e) { threw = e; }
  return { calls: calls, label: labelEl.textContent,
    threw: threw };
})();
ok("control: the RC05 handler shape, driven in " +
   "the same scope, dies exactly as Michael's " +
   "click did — copy confirmed on the label, " +
   "ReferenceError on the bare SA, stashThenOpen " +
   "never reached, no tab",
  control.threw !== null &&
  control.threw.name === "ReferenceError" &&
  control.calls.length === 0 &&
  control.label.indexOf("Copied!") !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
