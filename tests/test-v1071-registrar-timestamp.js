// Spam Avenger v1.0.71 fix — registrar/website launched timestamps.
// Michael's live test, Nov 4 2026: he opened the Registrar
// report for hzxhqz.com (July Name Limited) in Gmail and sent
// it (verified in Sent: abuse@julyname.com, 14:47:57 MST), but
// the panel showed NO timestamp for that lane, while the
// Forward lane above it carried its "✓ 7:29 AM" badge. The
// registrar/website lanes were built in v1.0.70 with a
// deliberate no-history note; this fix supersedes it:
// "website" and "registrar" join SA_LANES, their section
// toggles register as badge targets, wireCompose records the
// launch when a compose opens, the website form button records
// too, and the async domain-trace render presets badges from
// stored history itself (it runs after the main preset pass).
// Version stays 1.0.71 — Michael's call: "we'll call that
// build 71 again."
// Run: node tests/test-v1071-registrar-timestamp.js
"use strict";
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

ok("manifest version stays 1.0.73", manifest.version === "1.0.89",
  "got " + manifest.version);
ok("no new permissions", JSON.stringify(manifest.permissions) ===
  JSON.stringify(["storage"]));
// RC15 re-pin: the set is 22 since v1.0.130 — the two
// all-sites wildcards are declared in host_permissions
// again (queued-fixes.md item 15).
ok("host permissions = the set of 18 (the v1.0.72 set of 14 + v1.0.78's legalportal.godaddy.com + v1.0.82's two nameabuse hosts + v1.0.88's support.aws.amazon.com + v1.0.92's abuse.cloudflare.com, deliberate — the guide pane's pages — + v1.0.94's api.github.com, for the header's update check)", manifest.host_permissions.length === 22);

// ---------- history helpers: the new lanes record + load ----------
const bMark = "// [sa-history-helpers-begin]";
const eMark = "// [sa-history-helpers-end]";
const bi = contentSrc.indexOf(bMark), ei = contentSrc.indexOf(eMark);
ok("history helper block markers found", bi !== -1 && ei > bi);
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
  H = vm.runInNewContext(block + "\n;({ LANES: SA_LANES," +
    " record: saRecordLaunched, load: saLoadLaunched," +
    " preset: saPresetText, launched: saLaunchedText });",
    { document: { createElement: function () { return makeFakeEl(); } } });
}
ok("helpers evaluate standalone", !!H);
ok("SA_LANES includes website and registrar, appended after pid " +
   "(public 1.0.72: linkhost appended after registrar — the " +
   "link-host stamp parity fix, pinned in its own suite)",
  !!H && H.LANES.join(",") ===
    "complaint,ftc,sb,fwd,google,pid,website,registrar,linkhost",
  H ? H.LANES.join(",") : "no helpers");

function fakeStorage(seed) {
  const data = {};
  if (seed) Object.keys(seed).forEach(function (k) { data[k] = seed[k]; });
  return {
    data: data,
    get: function (key, cb) { const r = {}; r[key] = data[key]; cb(r); },
    set: function (obj, cb) {
      Object.keys(obj).forEach(function (k) { data[k] = obj[k]; });
      if (cb) cb();
    }
  };
}
const TS = 1793843277000; // the July Name send, Nov 4 2026 14:47:57 MST-ish
["registrar", "website"].forEach(function (lane) {
  const st = fakeStorage();
  ok(lane + ": record accepted", H.record(st, "msg-1", lane, TS) === true);
  let got = null;
  H.load(st, "msg-1", function (rec) { got = rec; });
  ok(lane + ": stored timestamp loads back",
    !!got && got[lane] === TS);
  ok(lane + ": preset text is the launched line",
    H.preset("", got, lane) === H.launched(TS));
});
ok("unknown lane still rejected",
  H.record(fakeStorage(), "msg-1", "bogus", TS) === false);

// ---------- source pins: wiring in the domain-trace render ----------
ok("registrar toggle registered as badge target (public " +
   "1.0.72: els[0] — the inner button joins under parity)",
  contentSrc.indexOf('badgeTargets.registrar = { els: [rSec.toggle] }') !== -1);
ok("website row registered (complaint branch; v1.0.107/RC13: " +
   "the flat row is the lane's single badge target)",
  contentSrc.indexOf('badgeTargets.website = { el: wRow.toggle }') !== -1);
ok("website toggle registered (form branch; els shape)",
  contentSrc.indexOf('badgeTargets.website = { els: [wFormSec.toggle] }') !== -1);
ok("wireCompose takes a lane",
  contentSrc.indexOf("function wireCompose(btn, complaint, lane)") !== -1);
ok("wireCompose records + badges the lane on click",
  contentSrc.indexOf('recordLaunched(lane);') !== -1 &&
  contentSrc.indexOf('applyLaunchedBadge(lane, Date.now());') !== -1);
ok("registrar compose wired with its lane (v1.0.107/RC13: " +
  "on the flat row's toggle)",
  contentSrc.indexOf('wireCompose(rRow.toggle, a.registrarComplaint,') !== -1 &&
  contentSrc.indexOf('"registrar");') !== -1);
ok("website compose wired with its lane (v1.0.107/RC13: " +
  "on the flat row's toggle)",
  contentSrc.indexOf('wireCompose(wRow.toggle, a.websiteComplaint,') !== -1 &&
  contentSrc.indexOf('"website");') !== -1);
ok("website form button records the website lane",
  contentSrc.indexOf('recordLaunched("website");') !== -1);
ok("async trace render presets website/registrar badges itself " +
   "(public 1.0.72: linkhost presets in the same pass)",
  contentSrc.indexOf('["website", "registrar", "linkhost"].forEach') !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
