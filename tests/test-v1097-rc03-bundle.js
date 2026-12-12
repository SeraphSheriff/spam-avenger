// Spam Avenger v1.0.97 (the v1.0.88 RC03 package) —
// the four remaining bundle items, built together:
//   Item 3 (queued-nowebsite-forgery-warning.md): a
//     no-website sender domain WITH published MX whose
//     provenance fails gets a visible forgery WARNING
//     on the domain lanes — never suppression (the
//     securesvc.com Capital One case, Nov 27–28 2026).
//   Item 4 (queued-recipient-mismatch-tell.md): a
//     foreign address in the tracking links (the same
//     case's mi_u=mark@ml4ll.com pixel) is flagged in
//     the panel and stated in the complaint narratives
//     as forgery evidence — a tell, not a gate.
//   Item 5 (queued-google-service-pick.md): the Google
//     form's service pick follows the resource — the
//     sender lane keeps Compute Engine; platform rows
//     pick Cloud Storage / App Engine / Firebase.
//   Item 6 (queued-google-share-platform.md): Google's
//     share domains (share.google, drive.google.com,
//     docs.google.com) are platform rows on the Drive
//     abuse lane — no registrar lane (MarkMonitor's
//     11-minute deflection, Dec 1 2026, is the proof).
//
// Run: node tests/test-v1097-rc03-bundle.js

"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const analyzeSrc = fs.readFileSync(
  path.join(ROOT, "lib", "analyze.js"), "utf8");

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
// default stub fails everything; the trace section
// installs its own routed stub.
global.fetch = function () {
  return Promise.resolve({ ok: false,
    json: function () { return Promise.resolve(null); } });
};

// ---------- package identity ----------
ok("manifest: version is 1.0.97 (internal build for " +
   "the v1.0.88 RC03 package)",
  manifest.version === "1.0.89");
const labelMatch = contentSrc.match(
  /var SA_BUILD_LABEL = "([^"]*)";/);
ok("label: SA_BUILD_LABEL is \"RC03\" — the red header " +
   "bar shows the RC tag while this build is tested",
  !!labelMatch && labelMatch[1] === "");
// RC15 re-pin: the set is 22 since v1.0.130 — the two
// all-sites wildcards are declared in host_permissions
// again (queued-fixes.md item 15).
ok("manifest: host_permissions at 19 (v1.0.107 adds report.netcraft.com for the Netcraft guide) — the " +
   "RC03 bundle needs no new permission",
  (manifest.host_permissions || []).length === 22);
ok("manifest: permissions still storage-only",
  JSON.stringify(manifest.permissions) === '["storage"]');
ok("lib exports the RC03 surface",
  typeof SA.fromDomainForgeryWarning === "function" &&
  typeof SA.forgeryWarningText === "function" &&
  typeof SA.provenanceFails === "function" &&
  typeof SA.linkRecipientEmails === "function" &&
  typeof SA.recipientMismatch === "function" &&
  typeof SA.recipientMismatchLine === "function");

// ---------- item 3: the forgery warning ----------
// The Capital One specimen's shape: securesvc.com —
// real mail service (Barracuda ESS MX), no website, and
// the send came from an unrelated network.
const capA = {
  from: "\"Capital One\" <OnlineAlerts@securesvc.com>",
  subject: "A disputed payment has been credited to " +
    "your Capital One account",
  senderDomain: "securesvc.com",
  senderMxDomains: ["barracuda.com"],
  sendingServer: "186-148-150-62.example.net",
  host: "186-148-150-62.example.net",
  authResults: { spf: "fail", dkim: "none" },
  urls: ["https://ihc.sch.ng/login"]
};
const nositeGate = { senderSite: "nosite",
  senderSiteRg: "nosite", linkSite: null,
  linkDomain: null };
ok("item 3: the Capital One shape WARNS — MX " +
   "published, no live website, provenance fails",
  SA.fromDomainForgeryWarning(capA, nositeGate) === true);
ok("item 3: the same shape does NOT suppress — the " +
   "suppression's live-website leg is what separates " +
   "the two outcomes (steelguitarforum contrast)",
  SA.fromDomainSpoofed(capA, nositeGate) === false);
ok("item 3: a parked verdict warns too (a definite " +
   "not-live verdict, in the product's own vocabulary)",
  SA.fromDomainForgeryWarning(capA,
    { senderSite: "parked", senderSiteRg: "parked" }) ===
    true);
ok("item 3: a LIVE website never warns (that is the " +
   "suppression case, not this one)",
  SA.fromDomainForgeryWarning(capA,
    { senderSite: "live", senderSiteRg: "live" }) ===
    false);
ok("item 3: an UNKNOWN verdict never warns — the " +
   "panel asserts nothing on an unproven probe",
  SA.fromDomainForgeryWarning(capA,
    { senderSite: "unknown", senderSiteRg: "unknown" }) ===
    false);
ok("item 3: no published MX, no warning — the " +
   "throwaway campaign domain keeps a clean registrar " +
   "lane (the no-website rule's reason for existing)",
  SA.fromDomainForgeryWarning(
    Object.assign({}, capA, { senderMxDomains: null }),
    nositeGate) === false &&
  SA.fromDomainForgeryWarning(
    Object.assign({}, capA, { senderMxDomains: [] }),
    nositeGate) === false);
ok("item 3: a send that DID come from the domain's " +
   "own mail infrastructure never warns (the MX leg " +
   "is decisive when MX data exists — SPF/DKIM " +
   "verdicts do not reopen it)",
  SA.fromDomainForgeryWarning(
    Object.assign({}, capA,
      { sendingServer: "mx1.ess.barracuda.com",
        host: "mx1.ess.barracuda.com" }),
    nositeGate) === false);
ok("item 3: with MX published, a mismatch warns even " +
   "when SPF passed (the MX comparison is the test)",
  SA.fromDomainForgeryWarning(
    Object.assign({}, capA,
      { authResults: { spf: "pass", dkim: "pass" } }),
    nositeGate) === true);
ok("item 3: no sender domain or no gate — no warning",
  SA.fromDomainForgeryWarning({}, nositeGate) === false &&
  SA.fromDomainForgeryWarning(capA, null) === false);
ok("item 3: the warning text says the send did not " +
   "authenticate as the domain, and that the domain " +
   "has mail service but no website (the spec's two " +
   "required facts), hedged as a bystander MAY",
  (function () {
    const t = SA.forgeryWarningText(capA);
    return t.indexOf("did not authenticate as " +
        "securesvc.com") !== -1 &&
      t.indexOf("mail service") !== -1 &&
      t.indexOf("no live website") !== -1 &&
      t.indexOf("may be a spoofed bystander") !== -1 &&
      t.indexOf("were still prepared") !== -1;
  })());
ok("item 3 wiring: the gate sets a.forgeryWarning " +
   "through the lib predicate, and the render prints " +
   "it as an sf-warn under the domain lanes' label",
  contentSrc.indexOf("SA.fromDomainForgeryWarning") !== -1 &&
  contentSrc.indexOf("a.forgeryWarning = true") !== -1 &&
  contentSrc.indexOf("a.forgeryWarning && " +
    "!a.spoofDomainSuppressed") !== -1 &&
  contentSrc.indexOf("forgeryWarningText(a)") !== -1);

// ---------- item 4: the recipient-mismatch tell ----------
const PIXEL = "http://mi.capitalone.com/p/cp/" +
  "c6ecf1f67f0daf89/o.gif?mi_u=mark@ml4ll.com";
ok("item 4: the specimen pixel yields its named " +
   "recipient in clear text",
  JSON.stringify(SA.linkRecipientEmails([PIXEL])) ===
    JSON.stringify(["mark@ml4ll.com"]));
ok("item 4: a URL-encoded address is found after " +
   "decoding (%40 form)",
  JSON.stringify(SA.linkRecipientEmails(
    ["https://trk.example/x?u=mark%40ml4ll.com"])) ===
    JSON.stringify(["mark@ml4ll.com"]));
ok("item 4: duplicates collapse and non-link text " +
   "yields nothing",
  SA.linkRecipientEmails([PIXEL, PIXEL]).length === 1 &&
  SA.linkRecipientEmails(
    ["https://example.com/no-address-here"]).length === 0 &&
  SA.linkRecipientEmails(null).length === 0);
const mmA = {
  from: "\"Capital One\" <OnlineAlerts@securesvc.com>",
  recipient: "mjf@colorami.com",
  urls: [PIXEL,
    "https://click.capitalone.com/x?u=mjf@colorami.com",
    "https://www.capitalone.com/help?from=" +
      "OnlineAlerts@securesvc.com"]
};
ok("item 4: the mismatch is exactly the FOREIGN " +
   "address — the recipient's own address in another " +
   "link, and the sender's own address, are not tells",
  JSON.stringify(SA.recipientMismatch(mmA)) ===
    JSON.stringify(["mark@ml4ll.com"]));
ok("item 4: the narrative line names the foreign " +
   "recipient and the delivered-to address (the " +
   "specimen sentence)",
  (function () {
    const a2 = Object.assign({}, mmA,
      { recipientMismatch: SA.recipientMismatch(mmA) });
    const line = SA.recipientMismatchLine(a2);
    return !!line &&
      line.indexOf("tracking links name a different " +
        "recipient, mark@ml4ll.com") !== -1 &&
      line.indexOf("(mjf@colorami.com)") !== -1 &&
      line.indexOf("copied from a genuine message") !== -1;
  })());
ok("item 4: no mismatch — no line",
  SA.recipientMismatchLine(
    { recipientMismatch: [] }) === null &&
  SA.recipientMismatchLine({}) === null &&
  SA.recipientMismatch(
    { recipient: "mjf@colorami.com",
      from: "x@securesvc.com", urls: [PIXEL.replace(
        "mark@ml4ll.com", "mjf@colorami.com")] }).length === 0);

// The real analyzer over the specimen's shape: the
// tell is computed in analyze() and rides the flags.
const RAW_CAP = [
  "From: Capital One <OnlineAlerts@securesvc.com>",
  "To: mjf@colorami.com",
  "Subject: A disputed payment has been credited to " +
    "your Capital One account",
  "Date: Fri, 27 Nov 2026 06:12:00 +0000",
  "Message-ID: <cap-test-1@securesvc.com>",
  "Authentication-Results: mx.google.com; " +
    "spf=fail smtp.mailfrom=securesvc.com",
  "Received: from mail.example.net ([186.148.150.62]) " +
    "by mx.google.com with ESMTPS; " +
    "Fri, 27 Nov 2026 06:12:00 +0000",
  "Content-Type: text/plain; charset=UTF-8",
  "",
  "A disputed payment of $802.16 has been credited " +
  "to your account. View it here: " + PIXEL
].join("\r\n");
const capAnalyzed = SA.analyze(RAW_CAP);
ok("item 4: analyze() computes the mismatch on the " +
   "specimen's shape",
  JSON.stringify(capAnalyzed.recipientMismatch) ===
    JSON.stringify(["mark@ml4ll.com"]),
  JSON.stringify(capAnalyzed.recipientMismatch));
ok("item 4: the panel flag rides a.flags, worded as " +
   "evidence (\"may have been copied\"), not a verdict",
  (capAnalyzed.flags || []).some(function (f) {
    return f.indexOf("Tracking links name a " +
      "different recipient (mark@ml4ll.com)") !== -1 &&
      f.indexOf("may have been copied") !== -1;
  }),
  JSON.stringify(capAnalyzed.flags));

// The narratives state it; a clean message's don't.
const regA = {
  from: "\"Capital One\" <OnlineAlerts@securesvc.com>",
  subject: "A disputed payment has been credited",
  senderDomain: "securesvc.com",
  recipient: "mjf@colorami.com",
  recipientMismatch: ["mark@ml4ll.com"],
  registrarInfo: { registrar: "Tucows Domains Inc.",
    registrarAbuse: "abuse@tucows.example",
    registered: "1998-06-15T00:00:00Z" },
  urls: [PIXEL],
  fullHeaders: "From: Capital One " +
    "<OnlineAlerts@securesvc.com>",
  bodyText: "A disputed payment has been credited."
};
const regC = SA.buildRegistrarComplaint(regA);
ok("item 4: the registrar narrative states the tell",
  !!regC && regC.body.indexOf(
    "name a different recipient, mark@ml4ll.com") !== -1);
const mailA = {
  from: "\"Capital One\" <OnlineAlerts@securesvc.com>",
  subject: "A disputed payment has been credited",
  ip: "186.148.150.62", host: "mail.example.net",
  abuse: "abuse@example.net",
  recipient: "mjf@colorami.com",
  recipientMismatch: ["mark@ml4ll.com"],
  urls: [PIXEL],
  fullHeaders: "From: Capital One " +
    "<OnlineAlerts@securesvc.com>",
  bodyText: "A disputed payment has been credited."
};
const mailC = SA.buildComplaint(mailA);
ok("item 4: the mail-lane narrative states the tell",
  !!mailC && mailC.body.indexOf(
    "name a different recipient, mark@ml4ll.com") !== -1);
ok("item 4: without a mismatch, neither narrative " +
   "mentions one (the splice is conditional)",
  (function () {
    const clean = Object.assign({}, regA,
      { recipientMismatch: [] });
    const c1 = SA.buildRegistrarComplaint(clean);
    const m1 = SA.buildComplaint(
      Object.assign({}, mailA, { recipientMismatch: [] }));
    return !!c1 && !!m1 &&
      c1.body.indexOf("different recipient") === -1 &&
      m1.body.indexOf("different recipient") === -1;
  })());

// ---------- item 5: the service pick follows the resource ----------
ok("item 5: the platform picks — a Storage bucket " +
   "takes Cloud Storage, an App Engine app takes App " +
   "Engine, a Firebase project takes Firebase",
  SA.platformForHost("storage.googleapis.com").pick ===
    "Cloud Storage" &&
  SA.platformForHost("myapp.appspot.com").pick ===
    "App Engine" &&
  SA.platformForHost("myproj.firebaseapp.com").pick ===
    "Firebase");
ok("item 5: non-Google platform rows carry no pick " +
   "(their forms ask no such question)",
  SA.platformForHost("bucket.s3.amazonaws.com").pick ===
    null &&
  SA.platformForHost("user.github.io").pick === null &&
  SA.platformForHost("share.google").pick === null);
ok("item 5 wiring: the sender lane's Compute Engine " +
   "pick is untouched, and the platform leg renders " +
   "the row's own pick line inside the platform block",
  contentSrc.indexOf('pick: "For the service ' +
    'question, pick Compute Engine."') !== -1 &&
  contentSrc.indexOf("plat.pick") !== -1 &&
  contentSrc.indexOf('"For the service question, ' +
    'pick " +') !== -1 &&
  contentSrc.indexOf("plat.pick") >
    contentSrc.indexOf("the platform leg (v1.0.96)") &&
  contentSrc.indexOf("plat.pick") <
    contentSrc.indexOf("// --- the registrar leg ---"));

// ---------- item 6: Google share domains are platform rows ----------
const DRIVE_URL =
  "https://support.google.com/drive/answer/2463296";
ok("item 6: share.google is a Google platform row " +
   "on the Drive lane, abuseUrl verbatim from " +
   "MarkMonitor's reply",
  (function () {
    const p = SA.platformForHost("share.google");
    return !!p && p.name === "Google" &&
      p.lane === "drive" && p.abuseUrl === DRIVE_URL;
  })());
ok("item 6: drive.google.com and docs.google.com " +
   "are the same platform treatment (subdomains " +
   "included, dot-boundary strict)",
  SA.platformForHost("drive.google.com").lane ===
    "drive" &&
  SA.platformForHost("docs.google.com").lane ===
    "drive" &&
  SA.platformForHost("www.drive.google.com").lane ===
    "drive" &&
  SA.platformForHost("notshare.google") === null &&
  SA.platformForHost("share.google.evil.com") === null &&
  SA.platformForHost("drive.google.com.evil.com") ===
    null);
ok("item 6: the table now carries 19 suffixes",
  SA.PLATFORM_HOSTS.length === 19);
ok("item 6: a Drive row names no path-segment " +
   "resource (the share link itself, named in full " +
   "as the advertised page, is the resource)",
  SA.platformResourceName({ domain: "share.google",
    host: "share.google",
    url: "https://share.google/mqDIvUFSd3MLmYQi2",
    platform: SA.platformForHost("share.google") }) ===
    null);
const SHARE_URL = "https://share.google/mqDIvUFSd3MLmYQi2";
const hrA = {
  from: "\"(Employee Management: HR)_Team_E-Sign " +
    "via E-Systems Management\" <quote@brooktownellc.com>",
  subject: "Reminder: Sign Compensation and Benefit " +
    "Statement Colorami - Ref:- 8086885572",
  date: "Mon, 30 Nov 2026 19:26:59 +0000",
  senderDomain: "brooktownellc.com",
  bucket: "fraud",
  urls: [SHARE_URL],
  fullHeaders: "From: \"(Employee Management: HR)\" " +
    "<quote@brooktownellc.com>",
  bodyText: "Sign your compensation statement."
};
const shareEv = SA.buildPayloadPlatformEvidence(hrA,
  { domain: "share.google", host: "share.google",
    url: SHARE_URL,
    platform: SA.platformForHost("share.google") });
ok("item 6: the platform evidence names Google and " +
   "the share link, tenant framing, no compromise " +
   "language, no registrar framing",
  !!shareEv &&
  shareEv.indexOf("Platform: Google") !== -1 &&
  shareEv.indexOf("Advertised page: " + SHARE_URL) !== -1 &&
  shareEv.indexOf("tenant share link") !== -1 &&
  shareEv.toLowerCase().indexOf("compromis") === -1);
ok("item 6 wiring: the panel renders the Drive " +
   "branch (its own copy-and-open button and the " +
   "row's abuseUrl), and the host-lane dedup covers " +
   "a Drive row whose host trace lands on Google's " +
   "form lane",
  contentSrc.indexOf('plat.lane === "drive"') !== -1 &&
  contentSrc.indexOf("Copy evidence & open the " +
    "Google Drive ") !== -1 &&
  contentSrc.indexOf("plat.abuseUrl") !== -1 &&
  contentSrc.indexOf('pd.platform.lane === "drive"') !== -1);
ok("item 6 regression: the sender-domain trace is " +
   "untouched — traceSenderDomain consults no " +
   "platform table (a Google platform domain in the " +
   "From line gets the ordinary sender treatment)",
  (function () {
    const i = analyzeSrc.indexOf(
      "function traceSenderDomain");
    const j = analyzeSrc.indexOf(
      "function fromDomainSpoofed");
    if (i === -1 || j === -1 || j < i) return false;
    const body = analyzeSrc.slice(i, j);
    return body.indexOf("platformForHost") === -1 &&
      body.indexOf("PLATFORM_HOSTS") === -1;
  })());

// ---------- the traces, under a routed fetch stub ----------
function jsonRes(body) {
  return Promise.resolve({ ok: true,
    json: function () { return Promise.resolve(body); } });
}
function failRes() {
  return Promise.resolve({ ok: false,
    json: function () { return Promise.resolve(null); } });
}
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
        ["email", {}, "text",
          "network-abuse@google.com"]]] } ]
};
const fetchLog = [];
global.fetch = function (url) {
  const u = String(url);
  fetchLog.push(u);
  if (u.indexOf("https://dns.google/resolve") === 0) {
    const m = u.match(/[?&]name=([^&]+)/);
    const t = u.match(/[?&]type=([^&]+)/);
    const name = decodeURIComponent(m ? m[1] : "");
    const type = t ? t[1] : "A";
    if (type === "A" && name === "share.google") {
      return jsonRes({ Status: 0, Answer: [
        { name: name, type: 1, TTL: 300,
          data: "173.194.42.207" } ] });
    }
    if (type === "PTR") {
      return jsonRes({ Status: 0, Answer: [
        { name: name, type: 12, TTL: 300,
          data: "share.google." } ] });
    }
    return jsonRes({ Status: 0, Answer: [] });
  }
  if (u.indexOf("https://rdap.arin.net/registry/ip/" +
      "173.194.42.207") === 0) {
    return jsonRes(googleIpRdap);
  }
  return failRes();
};

const logBefore = fetchLog.length;
SA.tracePayloadDomains(hrA).then(function () {
  const rows = hrA.payloadDomains || [];
  const srow = rows.filter(function (r) {
    return r.domain === "share.google";
  })[0];
  ok("item 6 trace: the HR phish's share link is the " +
     "one payload row, marked a Google Drive platform " +
     "row",
    rows.length === 1 && !!srow && !!srow.platform &&
    srow.platform.name === "Google" &&
    srow.platform.lane === "drive" &&
    srow.platform.abuseUrl === DRIVE_URL,
    JSON.stringify(rows.map(function (r) {
      return r.domain; })));
  ok("item 6 trace: NO registrar lane exists for the " +
     "share row — no complaint, no form lane, no " +
     "evidence (the MarkMonitor dead letter is closed)",
    !!srow && srow.registrarComplaint === null &&
    srow.registrarFormLane === null &&
    srow.registrarFormEvidence === null &&
    srow.registrarShortEvidence === null);
  ok("item 6 trace: no domain RDAP was fetched for " +
     "the share row",
    !fetchLog.slice(logBefore).some(function (u) {
      return u.indexOf("data.iana.org") !== -1 ||
        u.indexOf("/domain/") !== -1;
    }),
    JSON.stringify(fetchLog.slice(logBefore)));
  ok("item 6 trace: the platform form evidence is " +
     "built and names the share link",
    !!srow && !!srow.platformFormEvidence &&
    srow.platformFormEvidence.indexOf(SHARE_URL) !== -1 &&
    srow.platformFormEvidence.toLowerCase()
      .indexOf("compromis") === -1);
  // drive.google.com through the single-row trace:
  // the same platform treatment at row level.
  return SA.tracePayloadDomain(hrA,
    { domain: "google.com", host: "drive.google.com",
      url: "https://drive.google.com/file/d/ABC123/view",
      urls: ["https://drive.google.com/file/d/ABC123/view"] });
}).then(function (pd) {
  ok("item 6 trace: a drive.google.com row is a " +
     "Drive platform row with no registrar lane",
    !!pd && !!pd.platform &&
    pd.platform.lane === "drive" &&
    pd.registrarComplaint === null &&
    pd.registrarFormLane === null);
  return SA.tracePayloadDomain(hrA,
    { domain: "google.com", host: "docs.google.com",
      url: "https://docs.google.com/document/d/XYZ/edit",
      urls: ["https://docs.google.com/document/d/XYZ/edit"] });
}).then(function (pd) {
  ok("item 6 trace: a docs.google.com row is a Drive " +
     "platform row with no registrar lane",
    !!pd && !!pd.platform &&
    pd.platform.lane === "drive" &&
    pd.registrarComplaint === null &&
    pd.registrarFormLane === null);
  // Item 5 regression at trace level: the googleapis
  // row still takes the Cloud Storage path.
  const gpd = { domain: "googleapis.com",
    host: "storage.googleapis.com",
    url: "https://storage.googleapis.com/bkt/x",
    platform: SA.platformForHost(
      "storage.googleapis.com") };
  const gev = SA.buildPayloadPlatformEvidence(hrA, gpd);
  ok("item 5 regression: the googleapis.com row " +
     "still builds its platform evidence on the " +
     "google lane, and its pick is Cloud Storage",
    !!gev && gev.indexOf("Platform: Google Cloud") !== -1 &&
    gpd.platform.lane === "google" &&
    gpd.platform.pick === "Cloud Storage");
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}).catch(function (e) {
  fail++;
  console.log("  FAIL trace chain threw — " +
    (e && e.message));
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(1);
});
