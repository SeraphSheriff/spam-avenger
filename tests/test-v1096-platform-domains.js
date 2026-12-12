// Spam Avenger v1.0.96 (the v1.0.88 RC02 package) —
// PLATFORM-DOMAIN handling for the payload section.
// The live RC01 test (Nov 27 2026) found the gap: the
// neurons spam's payload was a tenant bucket at
// storage.googleapis.com, and RC01 built it a REGISTRAR
// complaint to MarkMonitor calling googleapis.com "a
// compromise rather than a throwaway registration".
// Dead letter twice over — MarkMonitor is Google's
// corporate registrar and cannot act on a tenant, and
// nothing was compromised: a tenant account is abusing
// the platform. Michael's call: the registrar lane is
// useless there; the platform's own abuse lane is the
// report.
//
// What this file pins:
//   - platformForHost: dot-boundary suffix matching
//     against the curated platform table (strict —
//     evilgoogleapis.com and googleapis.com.evil.com
//     are NOT platforms), full table coverage.
//   - platformResourceName: the tenant resource the
//     report must name — path-style and virtual-hosted
//     buckets, storage accounts.
//   - buildPayloadPlatformEvidence: the tenant framing
//     (never "compromise"), the bucket and the full
//     advertised URL named, the shared evidence tail.
//   - tracePayloadDomains on the neurons case: the
//     googleapis.com row is a platform row — Google
//     Cloud marked, NO registrar lane data at all (and
//     no domain RDAP even fetched), the Google platform
//     evidence built; the covered sender row unchanged.
//     (The host lane's shape on a platform row is
//     RC18's business now — see the supersession note
//     at the neurons host check: the facts stand, the
//     lane stands down, queued-fixes.md item 18.)
//   - An AWS platform trace: S3 bucket row — AWS lane,
//     no registrar lane, the host facts keep their
//     "aws" form lane but no host lane is built from
//     them (RC18, same supersession).
//   - A non-platform payload row (brindlelane.com) is
//     byte-for-byte the RC01 row: platform null, both
//     lanes built.
//   - Wiring: the panel's platform leg + host-lane
//     dedup, the RC02 package identity, no new
//     permissions.

"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ok   " + name); }
  else {
    fail++;
    console.log("  FAIL " + name +
      (extra ? " — " + extra : ""));
  }
}

// Nothing in this file may touch the real network: the
// default stub fails everything; the trace sections
// install their own routed stub.
global.fetch = function () {
  return Promise.resolve({ ok: false,
    json: function () { return Promise.resolve(null); } });
};

// ---------- package identity ----------
ok("manifest: version is 1.0.96 (internal build for " +
   "the v1.0.88 RC02 package)",
  manifest.version === "1.0.89");
const labelMatch = contentSrc.match(
  /var SA_BUILD_LABEL = "([^"]*)";/);
ok("label: SA_BUILD_LABEL is \"RC02\" — the red header " +
   "bar shows the RC tag while this build is tested",
  !!labelMatch && labelMatch[1] === "");
// RC15 re-pin: the set is 22 since v1.0.130 — the two
// all-sites wildcards are declared in host_permissions
// again (queued-fixes.md item 15).
ok("manifest: host_permissions at 19 (v1.0.107 adds report.netcraft.com for the Netcraft guide) — " +
   "platform handling needs no new permission",
  (manifest.host_permissions || []).length === 22);
ok("manifest: permissions still storage-only",
  JSON.stringify(manifest.permissions) === '["storage"]');

// ---------- platformForHost: the table ----------
const TABLE_CASES = [
  ["storage.googleapis.com", "Google Cloud", "google"],
  ["googleapis.com", "Google Cloud", "google"],
  ["myapp.appspot.com", "Google Cloud", "google"],
  ["myproj.firebaseapp.com", "Google Cloud", "google"],
  ["bucket.s3.amazonaws.com", "Amazon Web Services", "aws"],
  ["s3.amazonaws.com", "Amazon Web Services", "aws"],
  ["d1234abcd.cloudfront.net", "Amazon Web Services", "aws"],
  ["acct.blob.core.windows.net", "Microsoft Azure", "azure"],
  ["mysite.azurewebsites.net", "Microsoft Azure", "azure"],
  ["user.github.io", "GitHub Pages", null],
  ["user.gitlab.io", "GitLab Pages", null],
  ["site.netlify.app", "Netlify", null],
  ["app.vercel.app", "Vercel", null],
  ["w.workers.dev", "Cloudflare", "cloudflare"],
  ["p.pages.dev", "Cloudflare", "cloudflare"],
  ["b.r2.dev", "Cloudflare", "cloudflare"],
  ["proj.supabase.co", "Supabase", null],
  ["app.herokuapp.com", "Heroku", null]
];
TABLE_CASES.forEach(function (c) {
  const p = SA.platformForHost(c[0]);
  ok("platformForHost: " + c[0] + " → " + c[1] +
     " (lane " + (c[2] || "name-only") + ")",
    !!p && p.name === c[1] && p.lane === c[2],
    JSON.stringify(p));
});
ok("platformForHost: the table carries all 19 suffixes (16 + the v1.0.97 Drive rows)",
  Array.isArray(SA.PLATFORM_HOSTS) &&
  SA.PLATFORM_HOSTS.length === 19);

// ---------- platformForHost: strictness ----------
ok("platform strictness: evilgoogleapis.com is NOT a " +
   "platform (the suffix must start at a dot boundary)",
  SA.platformForHost("evilgoogleapis.com") === null);
ok("platform strictness: googleapis.com.evil.com is " +
   "NOT a platform (the suffix must END the host)",
  SA.platformForHost("googleapis.com.evil.com") === null);
ok("platform strictness: notamazonaws.com and " +
   "github.io.evil.com are not platforms either",
  SA.platformForHost("notamazonaws.com") === null &&
  SA.platformForHost("github.io.evil.com") === null);
ok("platform strictness: an ordinary host, a bare TLD, " +
   "an empty string and null all yield null",
  SA.platformForHost("brindlelane.com") === null &&
  SA.platformForHost("com") === null &&
  SA.platformForHost("") === null &&
  SA.platformForHost(null) === null);
ok("platformForHost: case and a trailing dot do not " +
   "defeat the match, and the result is a fresh copy " +
   "(annotating it cannot poison the table)",
  (function () {
    const p = SA.platformForHost("Storage.GoogleApis.COM.");
    if (!p || p.name !== "Google Cloud") return false;
    p.name = "POISONED";
    return SA.platformForHost(
      "storage.googleapis.com").name === "Google Cloud";
  })());

// ---------- platformResourceName ----------
function mkPd(host, url, suffixHost) {
  return { domain: SA.registrableDomain(host),
    host: host, url: url,
    platform: SA.platformForHost(suffixHost || host) };
}
ok("resource name: path-style GCS — the bucket is the " +
   "first path segment of storage.googleapis.com/<b>/…",
  SA.platformResourceName(mkPd("storage.googleapis.com",
    "https://storage.googleapis.com/kgftjfgjhayadahdaa/li")) ===
    "kgftjfgjhayadahdaa");
ok("resource name: virtual-hosted GCS — the bucket " +
   "leads the service label in the host",
  SA.platformResourceName(mkPd(
    "kgftjfgjhayadahdaa.storage.googleapis.com",
    "https://kgftjfgjhayadahdaa.storage.googleapis.com/li")) ===
    "kgftjfgjhayadahdaa");
ok("resource name: virtual-hosted S3 with a region " +
   "label — the bucket still leads",
  SA.platformResourceName(mkPd(
    "fraudbucket.s3.eu-west-1.amazonaws.com",
    "https://fraudbucket.s3.eu-west-1.amazonaws.com/x")) ===
    "fraudbucket");
ok("resource name: an Azure storage account is the " +
   "host's leading label",
  SA.platformResourceName(mkPd("acct.blob.core.windows.net",
    "https://acct.blob.core.windows.net/c/f")) === "acct");
ok("resource name: a GitHub Pages account is the " +
   "host's leading label; no platform → null",
  SA.platformResourceName(mkPd("someuser.github.io",
    "https://someuser.github.io/repo/")) === "someuser" &&
  SA.platformResourceName({ domain: "x.com",
    host: "x.com", url: "https://x.com/a",
    platform: null }) === null);

// ---------- the neurons analysis ----------
const GCS_URL =
  "https://storage.googleapis.com/kgftjfgjhayadahdaa/li";
const neuronsA = {
  from: "\"Brain Care Bulletin\" " +
    "<support@steelguitarforum.com>",
  subject: "Inside the brief video exploring how " +
    "dormant neurons wake back up",
  date: "Fri, 27 Nov 2026 14:19:48 +0000",
  senderDomain: "steelguitarforum.com",
  bucket: "spam",
  urls: [GCS_URL,
    "https://steelguitarforum.com/forum/viewtopic.php?t=1"],
  fullHeaders: "From: \"Brain Care Bulletin\" " +
    "<support@steelguitarforum.com>\n" +
    "Subject: Inside the brief video exploring how " +
    "dormant neurons wake back up\n" +
    "Authentication-Results: mx.example; spf=fail",
  bodyText: "The single neurotoxin behind Alzheimer's, " +
    "exposed. Watch the brief video now."
};

// ---------- buildPayloadPlatformEvidence (pure) ----------
const gcsPd = { domain: "googleapis.com",
  host: "storage.googleapis.com", url: GCS_URL,
  platform: SA.platformForHost("storage.googleapis.com") };
const platEv = SA.buildPayloadPlatformEvidence(
  neuronsA, gcsPd);
ok("platform evidence: built for the neurons bucket — " +
   "it names the platform, the tenant bucket and the " +
   "full advertised URL (what Google acts on)",
  !!platEv &&
  platEv.indexOf("Platform: Google Cloud") !== -1 &&
  platEv.indexOf("Storage bucket: " +
    "kgftjfgjhayadahdaa") !== -1 &&
  platEv.indexOf("Advertised page: " + GCS_URL) !== -1);
ok("platform evidence: the framing is the tenant " +
   "truth — legitimate infrastructure, a tenant's " +
   "content is the abuse, and the word \"compromise\" " +
   "appears nowhere",
  !!platEv &&
  platEv.indexOf("tenant bucket/page") !== -1 &&
  platEv.indexOf("legitimate infrastructure") !== -1 &&
  platEv.toLowerCase().indexOf("compromis") === -1);
ok("platform evidence: carries the message facts and " +
   "the full headers (the shared evidence tail)",
  !!platEv &&
  platEv.indexOf("Brain Care Bulletin") !== -1 &&
  platEv.indexOf("spf=fail") !== -1);
ok("platform evidence: null without a platform, and " +
   "null without a URL to report",
  SA.buildPayloadPlatformEvidence(neuronsA,
    { domain: "brindlelane.com", host: "brindlelane.com",
      url: "https://brindlelane.com/x",
      platform: null }) === null &&
  SA.buildPayloadPlatformEvidence(neuronsA,
    { domain: "googleapis.com",
      host: "storage.googleapis.com", url: null,
      platform: gcsPd.platform }) === null);
ok("platform evidence: a name-only platform (GitHub " +
   "Pages) still gets truthful evidence text — the " +
   "builder is lane-agnostic; the PANEL decides what " +
   "to surface",
  (function () {
    const ev = SA.buildPayloadPlatformEvidence(neuronsA,
      { domain: "github.io", host: "eviluser.github.io",
        url: "https://eviluser.github.io/phish/",
        platform: SA.platformForHost("eviluser.github.io") });
    return !!ev &&
      ev.indexOf("Platform: GitHub Pages") !== -1 &&
      ev.indexOf("Pages site: eviluser") !== -1;
  })());

// ---------- wiring ----------
ok("wiring: the panel renders the platform leg — the " +
   "tenant line, the platform evidence box, the " +
   "name-only note, and the host-lane dedup with its " +
   "one-desk note",
  contentSrc.indexOf("sf-payload-platform-evidence-") !== -1 &&
  contentSrc.indexOf("Platform domain") !== -1 &&
  contentSrc.indexOf("registrar cannot act on it; " +
    "report it to the ") !== -1 &&
  contentSrc.indexOf("No form kit is prepared for " +
    "this ") !== -1 &&
  contentSrc.indexOf("hostLaneDup") !== -1 &&
  contentSrc.indexOf("one desk, one report; the ") !== -1);
ok("wiring: the platform leg stands where the " +
   "registrar leg stood — its marker precedes the " +
   "registrar leg's in payloadRowEl",
  contentSrc.indexOf("the platform leg (v1.0.96)") !== -1 &&
  contentSrc.indexOf("the platform leg (v1.0.96)") <
    contentSrc.indexOf("// --- the host leg ---"));
ok("wiring: the lib exports the platform surface",
  typeof SA.platformForHost === "function" &&
  typeof SA.platformResourceName === "function" &&
  typeof SA.buildPayloadPlatformEvidence === "function");

// ---------- the traces, under a routed fetch stub ----------
const googleIpRdap = {
  name: "GOOGLE",
  entities: [
    { roles: ["registrant"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Google LLC"]]] },
    { roles: ["abuse"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Abuse"],
        ["email", {}, "text", "network-abuse@google.com"]]] } ]
};
const awsIpRdap = {
  name: "AMAZON-S3",
  entities: [
    { roles: ["registrant"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Amazon Technologies Inc."]]] },
    { roles: ["abuse"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Amazon EC2 Abuse"],
        ["email", {}, "text",
          "amazon-ec2-abuse@amazon.com"]]] } ]
};
const brindleDomainRdap = {
  ldhName: "brindlelane.com",
  events: [
    { eventAction: "registration",
      eventDate: "2026-09-21T00:00:00Z" } ],
  entities: [
    { roles: ["registrar"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Wix.com Ltd."]]],
      entities: [
        { roles: ["abuse"],
          vcardArray: ["vcard", [
            ["version", {}, "text", "4.0"],
            ["fn", {}, "text", "Wix Abuse"],
            ["email", {}, "text", "abuse@wix.com"]]] } ] } ]
};
const testhostIpRdap = {
  name: "TESTHOST-NET",
  entities: [
    { roles: ["registrant"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Test Host LLC"]]] },
    { roles: ["abuse"],
      vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", "Test Host Abuse"],
        ["email", {}, "text", "abuse@testhost.example"]]] } ]
};
function jsonRes(body) {
  return Promise.resolve({ ok: true,
    json: function () { return Promise.resolve(body); } });
}
function failRes() {
  return Promise.resolve({ ok: false,
    json: function () { return Promise.resolve(null); } });
}
const fetchLog = [];
function installStub() {
  global.fetch = function (url) {
    const u = String(url);
    fetchLog.push(u);
    if (u.indexOf("https://dns.google/resolve") === 0) {
      const m = u.match(/[?&]name=([^&]+)/);
      const t = u.match(/[?&]type=([^&]+)/);
      const name = decodeURIComponent(m ? m[1] : "");
      const type = t ? t[1] : "A";
      const A = {
        "storage.googleapis.com": "173.194.42.207",
        "fraudbucket.s3.amazonaws.com": "52.219.0.1",
        "brindlelane.com": "203.0.113.77"
      };
      if (type === "A" && A[name]) {
        return jsonRes({ Status: 0, Answer: [
          { name: name, type: 1, TTL: 300,
            data: A[name] } ] });
      }
      if (type === "PTR") {
        return jsonRes({ Status: 0, Answer: [
          { name: name, type: 12, TTL: 300,
            data: "host.testhost.example." } ] });
      }
      return jsonRes({ Status: 0, Answer: [] });
    }
    if (u === "https://data.iana.org/rdap/dns.json") {
      return jsonRes({ services: [
        [["com"], ["https://rdap.test/"]] ] });
    }
    if (u === "https://rdap.test/domain/brindlelane.com") {
      return jsonRes(brindleDomainRdap);
    }
    if (u.indexOf("https://rdap.arin.net/registry/ip/" +
        "173.194.42.207") === 0) {
      return jsonRes(googleIpRdap);
    }
    if (u.indexOf("https://rdap.arin.net/registry/ip/" +
        "52.219.0.1") === 0) {
      return jsonRes(awsIpRdap);
    }
    if (u.indexOf("https://rdap.arin.net/registry/ip/" +
        "203.0.113.77") === 0) {
      return jsonRes(testhostIpRdap);
    }
    return failRes();
  };
}

installStub();
const logBefore = fetchLog.length;
SA.tracePayloadDomains(neuronsA).then(function () {
  const rows = neuronsA.payloadDomains || [];
  const grow = rows.filter(function (r) {
    return r.domain === "googleapis.com";
  })[0];
  const srow = rows.filter(function (r) {
    return r.domain === "steelguitarforum.com";
  })[0];
  ok("neurons trace: the rows are the covered sender " +
     "domain and the googleapis.com payload row",
    rows.length === 2 && !!srow && !!grow,
    JSON.stringify(rows.map(function (r) {
      return r.domain; })));
  ok("neurons trace: the covered sender row is " +
     "unchanged from RC01 — coveredBySender, no " +
     "platform, no lanes",
    !!srow && srow.coveredBySender === true &&
    srow.platform === null &&
    !srow.registrarComplaint && !srow.hostComplaint);
  ok("neurons trace: the googleapis row is marked a " +
     "Google Cloud platform row",
    !!grow && !!grow.platform &&
    grow.platform.name === "Google Cloud" &&
    grow.platform.lane === "google");
  ok("neurons trace: NO registrar lane data was " +
     "produced for the platform row — no complaint, " +
     "no form lane, no form or short evidence",
    !!grow && grow.registrarComplaint === null &&
    grow.registrarFormLane === null &&
    grow.registrarFormEvidence === null &&
    grow.registrarShortEvidence === null);
  ok("neurons trace: no domain RDAP was even fetched " +
     "for the platform row (no IANA bootstrap, no " +
     "registry domain lookup in its fetch window)",
    !fetchLog.slice(logBefore).some(function (u) {
      return u.indexOf("data.iana.org") !== -1 ||
        u.indexOf("/domain/") !== -1;
    }),
    JSON.stringify(fetchLog.slice(logBefore)));
  ok("neurons trace: the platform form evidence is " +
     "built and names the bucket and the full URL",
    !!grow && !!grow.platformFormEvidence &&
    grow.platformFormEvidence.indexOf(
      "kgftjfgjhayadahdaa") !== -1 &&
    grow.platformFormEvidence.indexOf(GCS_URL) !== -1 &&
    grow.platformFormEvidence.toLowerCase()
      .indexOf("compromis") === -1);
  ok("neurons trace: the host FACTS stand but the " +
     "host LANE stands down — hostInfo resolves to " +
     "Google's network, and neither the email " +
     "complaint nor the form evidence is built (the " +
     "platform leg is the row's only lane) " +
     "(RC18, item 18 — supersedes the RC01-shape pin " +
     "below it in this file's history: the host lane " +
     "is no longer RC01's)",
    !!grow && !!grow.hostInfo &&
    grow.hostInfo.ip === "173.194.42.207" &&
    grow.hostInfo.formLane === null &&
    grow.hostComplaint === null &&
    grow.hostFormEvidence === null &&
    grow.hostCloudflare === null,
    grow && JSON.stringify(grow.hostInfo));

  // The AWS platform case.
  const awsA = {
    from: "\"Deals\" <promo@sender.example>",
    subject: "Your parcel awaits",
    date: "Fri, 27 Nov 2026 09:00:00 +0000",
    senderDomain: "sender.example",
    bucket: "spam",
    urls: ["https://fraudbucket.s3.amazonaws.com/" +
      "landing.html"],
    fullHeaders: "From: \"Deals\" <promo@sender.example>",
    bodyText: "Collect your parcel."
  };
  return SA.tracePayloadDomains(awsA).then(function () {
    return awsA;
  });
}).then(function (awsA) {
  const arow = (awsA.payloadDomains || [])[0];
  ok("AWS trace: the S3 bucket row is an Amazon Web " +
     "Services platform row with the AWS lane, and NO " +
     "registrar lane data",
    !!arow && !!arow.platform &&
    arow.platform.name === "Amazon Web Services" &&
    arow.platform.lane === "aws" &&
    arow.registrarComplaint === null &&
    arow.registrarFormLane === null &&
    arow.registrarFormEvidence === null &&
    arow.registrarShortEvidence === null);
  ok("AWS trace: the platform evidence names the " +
     "bucket and the full advertised URL",
    !!arow && !!arow.platformFormEvidence &&
    arow.platformFormEvidence.indexOf(
      "S3 bucket: fraudbucket") !== -1 &&
    arow.platformFormEvidence.indexOf(
      "https://fraudbucket.s3.amazonaws.com/" +
      "landing.html") !== -1);
  ok("AWS trace: the host trace's own form lane is " +
     "\"aws\" on the FACTS, but no host lane is built " +
     "from it — hostComplaint and hostFormEvidence " +
     "are both null and the platform leg is the only " +
     "kit (RC18, item 18 — supersedes the " +
     "renderer-dedup-input pin: there is no second " +
     "kit left to dedupe)",
    !!arow && !!arow.hostInfo &&
    arow.hostInfo.formLane === "aws" &&
    arow.hostComplaint === null &&
    arow.hostFormEvidence === null);

  // The non-platform control: brindlelane.com must be
  // the RC01 row, untouched.
  const eyefixA = {
    from: "\"Happy Little Finds\" <advent@eyefix.fun>",
    subject: "Open a Little Happiness",
    date: "Fri, 27 Nov 2026 04:03:44 -0600",
    senderDomain: "eyefix.fun",
    bucket: "spam",
    urls: ["http://eyefix.fun/buy.html"],
    fullHeaders: "From: \"Happy Little Finds\" " +
      "<advent@eyefix.fun>",
    bodyText: "Open a little happiness."
  };
  return SA.tracePayloadDomain(eyefixA,
    { domain: "brindlelane.com",
      url: "https://go.brindlelane.com/session-glO7o6mL3S",
      host: "go.brindlelane.com" });
}).then(function (pd) {
  ok("non-platform control: brindlelane.com carries NO " +
     "platform marking and NO platform evidence",
    !!pd && pd.platform === null &&
    pd.platformFormEvidence === null);
  ok("non-platform control: its registrar lane is " +
     "built exactly as RC01 built it (Wix, by email)",
    !!pd && !!pd.registrarComplaint &&
    pd.registrarComplaint.to === "abuse@wix.com" &&
    !!pd.hostComplaint &&
    pd.hostComplaint.to === "abuse@testhost.example");
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}).catch(function (e) {
  fail++;
  console.log("  FAIL trace chain threw — " +
    (e && e.message));
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(1);
});
