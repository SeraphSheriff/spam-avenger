// Spam Avenger for Gmail v1.0.131 (the 1.0.89-RC17
// package) — the IP line comes OUT of the Netcraft
// text (queued-fixes.md item 17, Michael's RC16
// live-test ruling, Dec 8 2026). SUPERSEDES item
// 16's defang.
//
// RC16 defanged the host IP in the Netcraft report
// text (169[.]58[.]37[.]69) so the form's URL
// extractor would not list it as a second "Filtered
// URL". The live test killed it: Netcraft's
// extractor refangs bracket-defanged text by
// design, and the Filtered URLs list STILL held
// the address — now in the uglier bracketed form.
// Michael: "The defanging the IP address is just
// stupid."
//
// RC17: the "Host IP address:" fact is REMOVED
// from buildPayloadNetcraftEvidence entirely, and
// RC16's defang pass (defangIpTokens and its
// application at the builder's return) is reverted
// with it — no defanged tokens anywhere in the
// Netcraft text. Netcraft resolves the URL itself;
// the host IP added nothing and only polluted the
// extraction. The "Host organization:" fact STAYS,
// standing on its own line when known — the branch
// is restructured so the org fact no longer nests
// under the host IP (an org known without an IP
// now yields its fact too). Every other fact
// (brand, registrar, registered date, the
// Cloudflare note) is untouched; the payload URL
// line stays live, alone, and byte-untouched.
// Non-Netcraft texts keep the IP in normal form —
// item 16's scope pin stands for them.
//
// Coverage: identity (1.0.131 / RC20.89, the driven
// header); the specimen driven end to end with a
// modeled Netcraft extraction (URLs + bare IPs +
// refanged defanged IPs) yielding the payload URL
// and NOTHING else; the org fact standing alone,
// with and without an IP beside it; an IP with no
// org leaving no host fact at all; the Cloudflare
// branch unchanged; the source shape (no helper,
// no pass, no IP line); and the scope pin.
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
  ok("drive: the header composes name + RC17.89 tag " +
    "(this file's own RC17-era example values; " +
    "the internal version absent)",
    sb.saHeaderText("RC17.89", "1.0.128") ===
      "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC17.89" &&
    sb.saHeaderText("RC17.89", "1.0.128")
      .indexOf("1.0.128") === -1);
})();

// ---------- the specimen ----------
// The same ibtv.shop shape as the RC15/RC16 live
// tests: the sending box and the payload host the
// same IP, 169.58.37.69 — the address Netcraft's
// extractor listed as a second filtered URL, bare
// in RC15's build and bracketed in RC16's.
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
// Netcraft's Filtered URLs extraction, modeled on
// BOTH live catches: it lists every http(s) URL,
// every bare IPv4 token, and every bracket-defanged
// IPv4 — refanged back to dotted form before the
// harvest (the RC16 lesson). An IP inside a listed
// URL is part of that URL, not a second entry.
function filteredUrls(text) {
  const out = [];
  (text.match(/https?:\/\/[^\s]+/g) || [])
    .forEach(function (u) { out.push(u); });
  const refanged = text.replace(/\[.\]/g, ".");
  (refanged.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) || [])
    .forEach(function (ip) {
      const inside = out.some(function (u) {
        return u.indexOf(ip) !== -1;
      });
      if (!inside) out.push(ip);
    });
  return out;
}

// ---------- the IP line is out, driven ----------
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow());
  ok("netcraft no-IP: the specimen builds the report",
    typeof ev === "string" && ev.length > 0);
  ok("netcraft no-IP: Filtered-URL extraction over " +
    "the built text yields the payload URL and " +
    "NOTHING else",
    JSON.stringify(filteredUrls(ev)) ===
      JSON.stringify([PAYLOAD]),
    filteredUrls(ev).join(" | "));
  ok("netcraft no-IP: no IP line, no bare IP, no " +
    "defanged token anywhere in the text",
    ev.indexOf("Host IP address:") === -1 &&
    ev.indexOf("169.58.37.69") === -1 &&
    ev.indexOf("169[.]58[.]37[.]69") === -1 &&
    ev.indexOf("[.]") === -1);
  ok("netcraft no-IP: the payload URL line stands " +
    "alone, exactly itself, byte-untouched",
    ev.split("\n").indexOf(PAYLOAD) !== -1);
  ok("netcraft no-IP: the ask and the other facts " +
    "ride unchanged (registrar, date, org)",
    ev.indexOf("I ask Netcraft to review it, block " +
      "it in its anti-phishing feeds, and pursue " +
      "takedown") !== -1 &&
    ev.indexOf("Registrar: Example Registrar LLC") !== -1 &&
    ev.indexOf("Domain registered: 2026-11-01") !== -1 &&
    ev.indexOf("Host organization: Example Host Ltd") !== -1);
})();

// ---------- the org fact stands alone ----------
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow());
  ok("host org: the organization fact stands on its " +
    "own facts line, no IP line beside it",
    ev.indexOf("\n  Host organization: " +
      "Example Host Ltd") !== -1 &&
    ev.indexOf("Host IP address:") === -1);
  const evOrgOnly = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow({
      hostInfo: { ip: null, org: "Example Host Ltd" }
    }));
  ok("host org: an org known WITHOUT an IP yields " +
    "its fact too (the branch keys on the org now)",
    evOrgOnly.indexOf("Host organization: " +
      "Example Host Ltd") !== -1 &&
    JSON.stringify(filteredUrls(evOrgOnly)) ===
      JSON.stringify([PAYLOAD]));
  const evIpOnly = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow({
      hostInfo: { ip: "169.58.37.69", org: null }
    }));
  ok("host org: an IP with NO org leaves no host " +
    "fact at all — and no phantom extraction",
    evIpOnly.indexOf("Host IP address:") === -1 &&
    evIpOnly.indexOf("Host organization:") === -1 &&
    evIpOnly.indexOf("169.58.37.69") === -1 &&
    JSON.stringify(filteredUrls(evIpOnly)) ===
      JSON.stringify([PAYLOAD]));
})();

// ---------- the Cloudflare branch is unchanged ----------
(function () {
  const ev = SA.buildPayloadNetcraftEvidence(
    SPEC_A, specRow({
      hostInfo: null, hostCloudflare: true
    }));
  ok("cloudflare: the behind-Cloudflare fact rides " +
    "as before, no host facts beside it, extraction " +
    "still yields the payload URL alone",
    ev.indexOf("Hosting: behind Cloudflare \u2014 the " +
      "origin host is not visible from outside.") !== -1 &&
    ev.indexOf("Host IP address:") === -1 &&
    ev.indexOf("Host organization:") === -1 &&
    JSON.stringify(filteredUrls(ev)) ===
      JSON.stringify([PAYLOAD]));
})();

// ---------- the source shape ----------
(function () {
  const builder = extractFn(libSrc,
    "buildPayloadNetcraftEvidence");
  ok("source: the defang helper is fully gone from " +
    "the Netcraft path — no function, no call, no " +
    "bracket form anywhere in the lib",
    extractFn(libSrc, "defangIpTokens") === "" &&
    count(libSrc, "defangIpTokens") === 0 &&
    libSrc.indexOf("[.]$2[.]$3[.]$4") === -1 &&
    contentSrc.indexOf("defangIpTokens") === -1);
  ok("source: the builder pushes no IP fact and " +
    "returns the built lines as-is",
    builder.indexOf('facts.push("Host IP address:') === -1 &&
    builder.indexOf("defangIpTokens") === -1 &&
    builder.indexOf("return L.join(") !== -1);
})();

// ---------- scope: Netcraft-bound text ONLY ----------
(function () {
  const ev = SA.buildPayloadCloudflareEvidence(
    SPEC_A, specRow());
  ok("scope: a non-Netcraft report text (the payload " +
    "Cloudflare evidence) keeps the sending IP in " +
    "its normal form (item 16's scope pin stands)",
    typeof ev === "string" &&
    ev.indexOf("Sending IP: 169.58.37.69") !== -1 &&
    ev.indexOf("169[.]") === -1);
})();

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
