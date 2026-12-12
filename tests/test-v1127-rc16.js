// Spam Avenger for Gmail v1.0.131 (the 1.0.89-RC16
// package) — the Netcraft report text defangs the
// sending/host IP (queued-fixes.md item 16, Michael's
// RC15 live-test ruling, Dec 8 2026).
//
// On a fresh specimen (ibtv.shop spam to
// spamdodger@gmail.com) the Netcraft guide pasted the
// report text and Netcraft's own extractor listed TWO
// "Filtered URLs": the payload URL, and 169.58.37.69 —
// the bare IP out of the facts block. Michael: "The
// second URL is not a URL. It's an IP address."
//
// RC16: in the report text built for the Netcraft
// lane, the IP is defanged (169[.]58[.]37[.]69)
// wherever it appears, applied as a final pass at
// the one construction point — the lib's
// buildPayloadNetcraftEvidence return. The sentence
// carrying the IP stays; the payload URL stays live
// and byte-untouched (its own line is exempt from
// the pass). Scope is the Netcraft-bound text ONLY:
// the email lanes and every other report text keep
// the IP in its normal form.
//
// RC17 SUPERSESSION (v1.0.130, queued-fixes.md
// item 17): the defang this suite pinned failed
// its live test — Netcraft's extractor refangs
// bracket-defanged text by design, so the phantom
// entry persisted as "169[.]58[.]37[.]69". The
// "Host IP address:" fact is REMOVED from the
// Netcraft text entirely and the defang helper is
// reverted with it. The checks below that pinned
// the defang now pin its ABSENCE, at the same
// count; the full RC17 audit lives in
// test-v1128-rc17.js.
//
// Coverage: identity (1.0.131 / RC20.89, the driven
// header); the defang driven on the specimen shape
// (payload URL live and intact, the IP defanged, no
// bare-IPv4 token an extractor would catch, the
// carrying lines intact); the IP-literal payload URL
// exemption; an IP riding inside another fact value;
// the source shape (the pass at the builder's
// return, the helper in the lib); and the scope pin
// (a non-Netcraft report text keeps the plain IP).
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(
  fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");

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
ok("manifest version is 1.0.89",
  manifest.version === "1.0.89", "got " + manifest.version);
ok("SA_BUILD_LABEL is \"\" (published build — the relabel emptied the RC20.89 tag)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
(function () {
  const sb = {};
  vm.runInNewContext(extractFn(contentSrc, "saHeaderText"), sb);
  ok("drive: the header composes name + RC16.89 tag " +
    "(this file's own RC16-era example values; " +
    "the internal version absent)",
    sb.saHeaderText("RC16.89", "1.0.127") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC16.89" &&
    sb.saHeaderText("RC16.89", "1.0.127")
      .indexOf("1.0.127") === -1);
})();

// ---------- the specimen ----------
// The RC15 live-test shape: ibtv.shop spam, the
// sending box and the payload host the same IP,
// 169.58.37.69 — the address Netcraft's extractor
// listed as a second filtered URL.
const PAYLOAD = "https://ibtv.shop/unsubscribe?" +
  "s=33&email=spamdodger%40gmail.com&t=ehT5ZFV60W1tdKP_V6BLfA";
const SPEC_A = {
  from: "\"cPanel\" <notice@ibtv.shop>",
  subject: "Your account needs attention",
  date: "Mon, 08 Dec 2026 09:12:00 -0700",
  ip: "169.58.37.69",
  urls: [PAYLOAD],
  fullHeaders: "From: \"cPanel\" <notice@ibtv.shop>\n" +
    "Subject: Your account needs attention",
  bodyText: "Verify your account."
};
function specRow(over) {
  return Object.assign({
    domain: "ibtv.shop",
    host: "ibtv.shop",
    url: PAYLOAD, urls: [PAYLOAD],
    furnitureOnly: false, bystander: false,
    viaRedirect: null,
    registrarInfo: {
      registrar: "Example Registrar LLC",
      registered: "2026-11-01T00:00:00Z"
    },
    hostInfo: { ip: "169.58.37.69",
      org: "Example Host Ltd" }
  }, over || {});
}
const IPV4 = /\b\d{1,3}(?:\.\d{1,3}){3}\b/g;

// ---------- the defang, driven ----------
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow());
  ok("netcraft defang: the specimen builds the report",
    typeof ev === "string" && ev.length > 0);
  ok("netcraft defang: the payload URL rides live and " +
    "byte-untouched, the text's only http(s) URL",
    ev.indexOf(PAYLOAD) !== -1 &&
    (ev.match(/https?:\/\/[^\s]+/g) || []).length === 1 &&
    (ev.match(/https?:\/\/[^\s]+/g) || [])[0] === PAYLOAD);
  // RC17 re-pin: the "Host IP address:" fact is
  // REMOVED — no IP line, no defanged token.
  ok("netcraft defang: the facts block stands with " +
    "NO IP line and no defanged token (RC17)",
    ev.indexOf("Facts about the page:") !== -1 &&
    ev.indexOf("Host IP address:") === -1 &&
    ev.indexOf("169[.]58[.]37[.]69") === -1 &&
    ev.indexOf("[.]") === -1);
  ok("netcraft defang: the bare IP appears NOWHERE in " +
    "the text",
    ev.indexOf("169.58.37.69") === -1);
  ok("netcraft defang: no bare IPv4 token survives " +
    "anywhere an extractor would catch it (the whole " +
    "text, the payload URL carrying none)",
    (ev.match(IPV4) || []).length === 0,
    (ev.match(IPV4) || []).join(","));
  ok("netcraft defang: the ask and the rest of the " +
    "facts ride unchanged (registrar, date, org)",
    ev.indexOf("I ask Netcraft to review it, block " +
      "it in its anti-phishing feeds, and pursue " +
      "takedown") !== -1 &&
    ev.indexOf("Example Registrar LLC") !== -1 &&
    ev.indexOf("2026-11-01") !== -1 &&
    ev.indexOf("Example Host Ltd") !== -1);
})();

// ---------- wherever it appears ----------
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow({
      hostInfo: { ip: "169.58.37.69",
        org: "Example Host 198.51.100.23 Ltd" }
    }));
  // RC17 re-pin: with the pass reverted, nothing in
  // the builder defangs anything — the org value is
  // the fact sanitizer's business (unchanged since
  // RC15) and no IP line stands beside it.
  ok("netcraft defang: an IP riding inside ANOTHER " +
    "fact value is NOT defanged — no pass exists " +
    "(RC17)",
    ev.indexOf("198[.]51[.]100[.]23") === -1 &&
    ev.indexOf("[.]") === -1 &&
    ev.indexOf("Host IP address:") === -1 &&
    ev.indexOf("Host organization:") !== -1);
})();

// ---------- the payload URL line is exempt ----------
(function () {
  const IP_URL = "https://203.0.113.9/phish";
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow({
      domain: "203.0.113.9", host: "203.0.113.9",
      url: IP_URL, urls: [IP_URL],
      registrarInfo: null,
      hostInfo: { ip: "203.0.113.9", org: null }
    }));
  // RC17 re-pin: no facts IP exists to exempt or
  // defang — the URL line simply stands alone.
  ok("netcraft defang: an IP-literal payload URL " +
    "keeps its own line live and byte-untouched, " +
    "and no facts IP line stands beside it (RC17)",
    ev.split("\n").indexOf(IP_URL) !== -1 &&
    ev.indexOf("Host IP address:") === -1 &&
    ev.indexOf("203[.]0[.]113[.]9") === -1 &&
    (ev.replace(IP_URL, "").match(IPV4) ||
      []).length === 0);
})();

// ---------- the source shape ----------
(function () {
  const builder = extractFn(libSrc,
    "buildPayloadNetcraftEvidence");
  // RC17 re-pins: the pass and the helper are
  // reverted out of the lib entirely.
  ok("source: NO defang pass at the builder's " +
    "construction — the built lines return as-is " +
    "(RC17)",
    builder.indexOf("defangIpTokens") === -1 &&
    builder.indexOf("return L.join(") !== -1 &&
    count(libSrc, "defangIpTokens") === 0);
  ok("source: the defang helper is GONE from the " +
    "lib — no function, no bracket form (RC17)",
    extractFn(libSrc, "defangIpTokens") === "" &&
    libSrc.indexOf("[.]$2[.]$3[.]$4") === -1);
  ok("source: content.js does NOT patch the text " +
    "(no defang call on the panel side)",
    contentSrc.indexOf("defangIpTokens") === -1);
})();

// ---------- scope: Netcraft-bound text ONLY ----------
(function () {
  const ev = SA.buildPayloadCloudflareEvidence(
    SPEC_A, specRow());
  ok("scope: a non-Netcraft report text (the payload " +
    "Cloudflare evidence) keeps the sending IP in " +
    "its normal form",
    typeof ev === "string" &&
    ev.indexOf("Sending IP: 169.58.37.69") !== -1 &&
    ev.indexOf("169[.]") === -1);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
