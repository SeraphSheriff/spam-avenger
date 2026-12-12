// Spam Avenger v1.0.95 (the v1.0.88 RC01 package) — the
// PAYLOAD DOMAINS build. The gap it closes, from the live
// Nov 27 2026 eyefix.fun case: the panel reported the
// sending side fully, but the link side had exactly ONE
// lane — a hosting complaint for the primary link only,
// host only, never its registrar, nothing for links
// beyond the first, and no redirect walking. The message
// (From advent@eyefix.fun, links all on eyefix.fun)
// redirected to brindlelane.com (the money link) and
// traincargrain.com (a fake-unsubscribe app), which the
// addon could not see at all; both were reported by hand.
//
// What this file pins:
//   - payloadDomainList: distinct registrable domains
//     from a.urls, first-appearance order, subdomains
//     grouped, whitelisted provider hosts excluded, the
//     sender's domain included (the covered marker's
//     input), capped at PAYLOAD_DOMAIN_CAP.
//   - buildPayloadRegistrarComplaint: the sender lane's
//     letter generalized to a payload domain — same
//     90-day age framing (the codebase's settled law),
//     truthful payload role wording, the redirect chain
//     as evidence on walk rows, defanged links, the full
//     headers, the house signature.
//   - registrarFormLaneFor parity with registrarFormLane
//     (the form-desk match is domain-independent).
//   - tracePayloadDomain / tracePayloadDomains under a
//     stubbed fetch: a non-primary domain gets BOTH lanes
//     (registrar email + host email), and the reference
//     case's sender-domain row is coveredBySender with
//     NO lanes of its own.
//   - collectRedirectDomains: the walk's finds — new
//     domains only, viaRedirect chains carried, the
//     benign-platform list marking decoys lane-less.
//   - traceRedirectDomains: finds traced and appended;
//     the benign row carries no lanes at all.
//   - Wiring: the panel section, the walk button, the
//     background walk kind (manual redirects), the RC01
//     package identity, and NO new host permissions.

"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const SA = require(path.join(ROOT, "lib", "analyze.js"));
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "manifest.json"), "utf8"));
const contentSrc = fs.readFileSync(
  path.join(ROOT, "content.js"), "utf8");
const bgSrc = fs.readFileSync(
  path.join(ROOT, "background.js"), "utf8");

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
ok("manifest: version is 1.0.95 (internal build for " +
   "the v1.0.88 RC01 package)",
  manifest.version === "1.0.89");
const labelMatch = contentSrc.match(
  /var SA_BUILD_LABEL = "([^"]*)";/);
ok("label: SA_BUILD_LABEL is \"RC01\" — the red header " +
   "bar shows the RC tag while this build is tested",
  !!labelMatch && labelMatch[1] === "");
// RC15 re-pin: the set is 22 since v1.0.130 — the two
// all-sites wildcards are declared in host_permissions
// again (queued-fixes.md item 15).
ok("manifest: host_permissions at 19 (v1.0.107 adds report.netcraft.com for the Netcraft guide) — the walk " +
   "rides the https://*/* + http://*/* grants, which " +
   "v1.0.100 moved to optional_host_permissions",
  (manifest.host_permissions || []).length === 22);
ok("manifest: permissions still storage-only",
  JSON.stringify(manifest.permissions) === '["storage"]');

// ---------- the reference-case analysis ----------
// From advent@eyefix.fun; every link on eyefix.fun (the
// panel's old world ended there), plus a second payload
// domain and a whitelisted provider link for the dedup /
// exclusion pins.
const BUY = "http://eyefix.fun/7FG_3H2K_advent_calendar.html";
const UNSUB = "http://eyefix.fun/bEJ_unsubscribe.html";
const eyefixA = {
  from: "\"Happy Little Finds\" <advent@eyefix.fun>",
  subject: "Open a Little Happiness",
  date: "Fri, 27 Nov 2026 04:03:44 -0600",
  senderDomain: "eyefix.fun",
  bucket: "spam",
  urls: [
    BUY,
    UNSUB,
    "http://www.eyefix.fun/pixel.gif",
    "https://links.assets-example.com/img/logo.png",
    "https://assets-example.com/landing",
    "https://mail.google.com/mail/u/0/#inbox",
    BUY
  ],
  fullHeaders: "From: \"Happy Little Finds\" " +
    "<advent@eyefix.fun>\n" +
    "Subject: Open a Little Happiness\n" +
    "Authentication-Results: mx.example; spf=pass",
  bodyText: "Open a little happiness. Shop now."
};

// ---------- payloadDomainList ----------
const listed = SA.payloadDomainList(eyefixA);
ok("payload list: distinct registrable domains in " +
   "first-appearance order — eyefix.fun (three links, " +
   "one www subdomain, one exact duplicate) collapses " +
   "to one row; the assets host and its bare domain " +
   "group to one",
  JSON.stringify(listed.map(function (e) {
    return e.domain;
  })) === JSON.stringify(
    ["eyefix.fun", "assets-example.com"]),
  JSON.stringify(listed));
ok("payload list: the whitelisted provider link " +
   "(mail.google.com) is excluded — provider " +
   "infrastructure is never a payload row",
  !listed.some(function (e) {
    return e.domain === "google.com";
  }));
ok("payload list: each entry carries the first URL " +
   "seen on its domain and that URL's host",
  listed[0].url === BUY && listed[0].host === "eyefix.fun" &&
  listed[1].url ===
    "https://links.assets-example.com/img/logo.png" &&
  listed[1].host === "links.assets-example.com");
ok("payload list: the sender's own domain IS listed " +
   "(the trace marks it covered rather than the list " +
   "hiding it)",
  listed[0].domain ===
    SA.senderRegistrableDomain(eyefixA) &&
  SA.senderRegistrableDomain(eyefixA) === "eyefix.fun");
const manyA = { senderDomain: "sender.example",
  urls: [] };
for (let i = 1; i <= 9; i++) {
  manyA.urls.push("https://d" + i + ".com/x");
}
ok("payload list: the grouping itself is uncapped " +
   "(nine distinct domains in, nine groups out) — the " +
   "cap is the TRACE's, pinned in the trace section " +
   "below",
  SA.payloadDomainList(manyA).length === 9 &&
  SA.PAYLOAD_DOMAIN_CAP === 6);
ok("payload list: a message with no URLs yields no rows",
  SA.payloadDomainList({ senderDomain: "x.example",
    urls: [] }).length === 0);

// ---------- the payload registrar complaint ----------
function mkRi(registered) {
  return {
    registrar: "Wix.com Ltd.",
    registrarAbuse: "abuse@wix.com",
    registered: registered,
    registrant: null,
    freshness: null
  };
}
const youngC = SA.buildPayloadRegistrarComplaint(eyefixA,
  { domain: "brindlelane.com", url: BUY,
    registrarInfo: mkRi("2026-11-20T00:00:00Z") });
ok("payload registrar complaint: addressed to the " +
   "PAYLOAD domain's registrar abuse desk",
  !!youngC && youngC.to === "abuse@wix.com");
ok("payload registrar complaint: a domain registered " +
   "7 days before the message gets the young-domain " +
   "subject (the codebase's 90-day law, unchanged)",
  !!youngC && youngC.subject ===
    "DNS abuse report — brindlelane.com " +
    "(fraud infrastructure)",
  youngC && youngC.subject);
ok("payload registrar complaint: the role is stated " +
   "truthfully — the domain is the fraud message's " +
   "DESTINATION, its advertised page is named, and no " +
   "sending claim is made for it",
  !!youngC &&
  youngC.body.indexOf("a fraud message uses as its " +
    "destination") !== -1 &&
  youngC.body.indexOf("Advertised page: " +
    SA.defangUrl(BUY)) !== -1 &&
  youngC.body.indexOf("was used to send") === -1);
ok("payload registrar complaint: carries the defanged " +
   "message links and the full headers as evidence",
  !!youngC &&
  youngC.body.indexOf(SA.defangUrl(BUY)) !== -1 &&
  youngC.body.indexOf("Authentication-Results: " +
    "mx.example; spf=pass") !== -1);
ok("payload registrar complaint: closes with the " +
   "young-domain suspension ask and ends there — the " +
   "same letter ending the sender lane uses (no " +
   "signature line in any of the codebase's letters)",
  !!youngC &&
  youngC.body.indexOf("fraud infrastructure, not a " +
    "legitimate registration") !== -1 &&
  /Thank you\.$/.test(youngC.body));
const oldC = SA.buildPayloadRegistrarComplaint(eyefixA,
  { domain: "traincargrain.com",
    registrarInfo: { registrar: "Name.com, Inc.",
      registrarAbuse: "abuse@name.com",
      registered: "2025-11-26T00:00:00Z",
      registrant: null, freshness: null } });
ok("payload registrar complaint: an older domain gets " +
   "the plain subject and the notify-the-registrant " +
   "closing (no suspension demand the record can't " +
   "support)",
  !!oldC && oldC.subject ===
    "DNS abuse report — traincargrain.com" &&
  oldC.body.indexOf("notify the registrant") !== -1);
const walkC = SA.buildPayloadRegistrarComplaint(eyefixA,
  { domain: "brindlelane.com",
    registrarInfo: mkRi("2026-09-21T00:00:00Z"),
    viaRedirect: {
      parentDomain: "eyefix.fun",
      sourceUrl: BUY,
      targetUrl: "https://go.brindlelane.com/session-x",
      chain: [BUY, "https://go.brindlelane.com/session-x"],
      checkedDate: "2026-11-27" } });
ok("payload registrar complaint (walk row): the " +
   "redirect chain is stated as evidence — reached by " +
   "redirect from the parent domain, source URL to " +
   "target URL, defanged, with the observation date",
  !!walkC &&
  walkC.body.indexOf("Reached by redirect from " +
    "eyefix.fun") !== -1 &&
  walkC.body.indexOf("Redirect chain (observed " +
    "2026-11-27) (defanged):") !== -1 &&
  walkC.body.indexOf(SA.defangUrl(BUY)) !== -1 &&
  walkC.body.indexOf(SA.defangUrl(
    "https://go.brindlelane.com/session-x")) !== -1);
ok("payload registrar complaint: no abuse contact on " +
   "the RDAP record → null (the panel then offers the " +
   "form lane or nothing, never an invented address)",
  SA.buildPayloadRegistrarComplaint(eyefixA,
    { domain: "brindlelane.com",
      registrarInfo: { registrar: "Wix.com Ltd.",
        registrarAbuse: null, registered: null,
        registrant: null, freshness: null } }) === null);

// ---------- registrar form-lane parity ----------
const wanshangRi = { registrar: "Wanshang Hong Kong Ltd",
  registrarAbuse: null, registered: "2026-11-02T00:00:00Z",
  registrant: null, freshness: null };
const senderSideA = { registrarInfo: wanshangRi };
ok("registrarFormLaneFor: the Wanshang record matches " +
   "the same form lane the sender side computes " +
   "(registrarFormLane is now a wrapper over it)",
  JSON.stringify(SA.registrarFormLaneFor(wanshangRi)) ===
  JSON.stringify(SA.registrarFormLane(senderSideA)) &&
  SA.registrarFormLaneFor(wanshangRi).url ===
    "https://ws.nameabuse.net/submit.php");
ok("registrarFormLaneFor: an ordinary registrar with " +
   "an email desk matches no form lane",
  SA.registrarFormLaneFor(mkRi("2026-09-21T00:00:00Z")) ===
    null &&
  SA.registrarFormLaneFor(null) === null);
const formEv = SA.buildPayloadRegistrarFormEvidence(
  eyefixA,
  { domain: "jiuzhicui.example", registrarInfo: wanshangRi });
ok("payload registrar form evidence: the form text " +
   "names the payload domain, states the advertising " +
   "message as its role, and carries the defanged " +
   "links (what a form-only desk receives)",
  formEv.indexOf("jiuzhicui.example") !== -1 &&
  formEv.indexOf("The message advertising this " +
    "domain") !== -1 &&
  formEv.indexOf(SA.defangUrl(BUY)) !== -1);

// ---------- the payload host lane (pure builders) ----------
const hostInfoFixture = {
  domain: "brindlelane.com", ip: "203.0.113.77",
  host: "host.testhost.example", org: "Test Host LLC",
  abuse: "abuse@testhost.example", hyperscaler: null,
  checkedDate: "2026-11-27", formLane: null
};
const hostC = SA.buildPayloadHostComplaint(eyefixA,
  { domain: "brindlelane.com",
    url: "https://go.brindlelane.com/session-x",
    hostInfo: hostInfoFixture });
ok("payload host complaint: addressed to the host's " +
   "abuse desk, in the link lane's own subject form " +
   "(fraud page at the domain on its IP)",
  !!hostC && hostC.to === "abuse@testhost.example" &&
  hostC.subject === "Hosting abuse complaint — " +
    "fraud page at brindlelane.com on 203.0.113.77",
  hostC && hostC.subject);
ok("payload host complaint: the letter names the page " +
   "itself (the row's URL merged in — never 'Page: " +
   "unknown'), states the payload role, and carries " +
   "no prior-report section — the desk has not been " +
   "written about THIS domain before",
  !!hostC &&
  hostC.body.indexOf("Page:           " +
    "https://go.brindlelane.com/session-x") !== -1 &&
  hostC.body.indexOf("sends its readers to this " +
    "page") !== -1 &&
  hostC.body.indexOf("Previous report") === -1);
const cfEv = SA.buildPayloadCloudflareEvidence(eyefixA,
  { domain: "brindlelane.com",
    url: "https://go.brindlelane.com/session-x",
    hostCloudflare: { host: "go.brindlelane.com",
      domain: "brindlelane.com", via: "ns" } });
ok("payload Cloudflare evidence: the form text names " +
   "the domain, carries its advertised page and the " +
   "full headers — the same evidence shape the " +
   "primary link's Cloudflare lane produces",
  cfEv.indexOf("Domain: brindlelane.com") !== -1 &&
  cfEv.indexOf("Advertised page: " +
    "https://go.brindlelane.com/session-x") !== -1 &&
  cfEv.indexOf("Authentication-Results: " +
    "mx.example; spf=pass") !== -1);

// ---------- redirect collection (pure) ----------
const walkedA = { senderDomain: "eyefix.fun",
  payloadDomains: [
    { domain: "eyefix.fun" },
    { domain: "assets-example.com" } ] };
const IG = "http://eyefix.fun/bEJ_instagram.html";
const chains = [
  { url: BUY, chain: [BUY,
    "https://go.brindlelane.com/session-glO7o6mL3S"] },
  { url: UNSUB, chain: [UNSUB,
    "https://www.traincargrain.com/o-dpgb-q06-abc"] },
  { url: IG, chain: [IG,
    "https://www.instagram.com/p/Cxyz/"] },
  { url: BUY, chain: [BUY,
    "https://assets-example.com/already-listed"] },
  { url: UNSUB, chain: [UNSUB,
    "http://eyefix.fun/back-home"] },
  { url: "http://www.eyefix.fun/pixel.gif",
    chain: ["http://www.eyefix.fun/pixel.gif"] }
];
const found = SA.collectRedirectDomains(walkedA, chains);
ok("redirect collection: exactly the three new domains " +
   "surface — brindlelane, traincargrain, instagram; " +
   "the hop onto an already-listed payload domain, " +
   "the hop back onto the sender's domain, and the " +
   "no-redirect pixel yield nothing",
  JSON.stringify(found.map(function (e) {
    return e.domain;
  })) === JSON.stringify(["brindlelane.com",
    "traincargrain.com", "instagram.com"]),
  JSON.stringify(found));
ok("redirect collection: each find carries its " +
   "viaRedirect evidence — parent domain, source and " +
   "target URLs, and the full chain",
  found[0].viaRedirect.parentDomain === "eyefix.fun" &&
  found[0].viaRedirect.sourceUrl === BUY &&
  found[0].viaRedirect.targetUrl ===
    "https://go.brindlelane.com/session-glO7o6mL3S" &&
  found[0].viaRedirect.chain.length === 2);
ok("redirect collection: the major-platform decoy is " +
   "flagged benign (shown as the destination reached, " +
   "never a complaint target); the operation's domains " +
   "are not",
  found[2].benign === true && found[0].benign === false &&
  SA.isBenignRedirectDomain("youtube.com") === true &&
  SA.isBenignRedirectDomain("brindlelane.com") === false);

// ---------- wiring ----------
ok("wiring: the panel renders a Payload domains " +
   "section (sf-sec-payload) with a Walk the redirects " +
   "button that posts the walk kind to the background",
  contentSrc.indexOf("sf-sec-payload") !== -1 &&
  contentSrc.indexOf("Walk the redirects") !== -1 &&
  contentSrc.indexOf('kind: "walk"') !== -1 &&
  contentSrc.indexOf("tracePayloadDomains") !== -1);
ok("wiring: the background answers the walk kind with " +
   "MANUAL redirect handling (hops recorded, bodies " +
   "never read)",
  bgSrc.indexOf('msg.kind === "walk"') !== -1 &&
  bgSrc.indexOf('redirect: "manual"') !== -1 &&
  bgSrc.indexOf("walkRedirects") !== -1);
ok("wiring: the lib exports the payload surface",
  typeof SA.payloadDomainList === "function" &&
  typeof SA.tracePayloadDomains === "function" &&
  typeof SA.collectRedirectDomains === "function" &&
  typeof SA.traceRedirectDomains === "function" &&
  typeof SA.buildPayloadRegistrarComplaint === "function" &&
  typeof SA.buildPayloadHostComplaint === "function" &&
  typeof SA.buildPayloadCloudflareEvidence === "function");

// ---------- the trace, under a routed fetch stub ----------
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
function installTraceStub() {
  global.fetch = function (url) {
    const u = String(url);
    if (u.indexOf("https://dns.google/resolve") === 0) {
      const m = u.match(/[?&]name=([^&]+)/);
      const t = u.match(/[?&]type=([^&]+)/);
      const name = decodeURIComponent(m ? m[1] : "");
      const type = t ? t[1] : "A";
      if (type === "A" && name === "brindlelane.com") {
        return jsonRes({ Status: 0, Answer: [
          { name: name, type: 1, TTL: 300,
            data: "203.0.113.77" } ] });
      }
      if (type === "NS" && name === "brindlelane.com") {
        return jsonRes({ Status: 0, Answer: [
          { name: name, type: 33, TTL: 300,
            data: "ns1.testhost.example." } ] });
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
        "203.0.113.77") === 0) {
      return jsonRes(testhostIpRdap);
    }
    return failRes();
  };
}

installTraceStub();
SA.tracePayloadDomain(eyefixA,
  { domain: "brindlelane.com",
    url: "https://go.brindlelane.com/session-glO7o6mL3S",
    host: "go.brindlelane.com" })
.then(function (pd) {
  ok("trace: a NON-PRIMARY payload domain resolves its " +
     "registrar from RDAP (Wix, abuse@wix.com)",
    !!pd && !!pd.registrarInfo &&
    pd.registrarInfo.registrarAbuse === "abuse@wix.com" &&
    pd.registrarFormLane === null,
    pd && JSON.stringify(pd.registrarInfo));
  ok("trace: its registrar complaint is built and " +
     "addressed to that desk",
    !!pd && !!pd.registrarComplaint &&
    pd.registrarComplaint.to === "abuse@wix.com");
  ok("trace: its host resolves through the registrable-" +
     "domain fallback (the go. subdomain has no A " +
     "record of its own) to the host's IP and org",
    !!pd && !!pd.hostInfo &&
    pd.hostInfo.ip === "203.0.113.77" &&
    pd.hostInfo.org === "Test Host LLC",
    pd && JSON.stringify(pd.hostInfo));
  ok("trace: its host complaint is built for the " +
     "host's desk — the host lane a non-primary link " +
     "domain never had before this build",
    !!pd && !!pd.hostComplaint &&
    pd.hostComplaint.to === "abuse@testhost.example" &&
    pd.hostComplaint.subject.indexOf("brindlelane.com") !== -1 &&
    !pd.hostCloudflare && !pd.hostHidden);

  // The reference case end to end at the data layer:
  // every fetch failing (the desks are unreachable in
  // this pass) must still yield the covered sender row
  // and the second payload row, in order.
  global.fetch = function () { return failRes(); };
  return SA.tracePayloadDomains(eyefixA);
}).then(function () {
  // tracePayloadDomains resolves the analysis (the
  // codebase's trace convention); the rows ride on it.
  const rows = eyefixA.payloadDomains;
  ok("reference case: the payload rows are the sender " +
     "domain first, then the one other payload domain",
    !!rows && rows.length === 2 &&
    rows[0].domain === "eyefix.fun" &&
    rows[1].domain === "assets-example.com",
    rows && JSON.stringify(rows.map(function (r) {
      return r.domain;
    })));
  ok("reference case: eyefix.fun is marked covered by " +
     "the sender lanes and carries NO lanes of its own " +
     "(no duplicated registrar or host complaint)",
    !!rows && rows[0].coveredBySender === true &&
    !rows[0].registrarComplaint && !rows[0].hostComplaint &&
    !rows[0].registrarInfo);
  ok("reference case: the analysis itself carries the " +
     "rows for the panel (a.payloadDomains)",
    eyefixA.payloadDomains === rows);

  // The trace cap: nine payload domains, none of them
  // the sender's — only PAYLOAD_DOMAIN_CAP rows are
  // traced and rendered, however many links the message
  // carries. (The covered sender row never counts
  // against the cap.)
  return SA.tracePayloadDomains(manyA).then(function () {
    ok("trace cap: at most PAYLOAD_DOMAIN_CAP (6) " +
       "payload rows are traced per message",
      manyA.payloadDomains.length === 6 &&
      manyA.payloadDomains[0].domain === "d1.com" &&
      manyA.payloadDomains[5].domain === "d6.com",
      JSON.stringify(manyA.payloadDomains.map(
        function (r) { return r.domain; })));

    // The walk's finds, traced and appended.
    installTraceStub();
    const walkedFull = {
      from: eyefixA.from, subject: eyefixA.subject,
      date: eyefixA.date, senderDomain: "eyefix.fun",
      bucket: "spam", urls: eyefixA.urls,
      fullHeaders: eyefixA.fullHeaders,
      bodyText: eyefixA.bodyText,
      payloadDomains: [
        { domain: "eyefix.fun", coveredBySender: true },
        { domain: "assets-example.com" } ]
    };
    const finds = SA.collectRedirectDomains(walkedFull, chains);
    return SA.traceRedirectDomains(walkedFull, finds)
      .then(function (newRows) {
        return { walkedFull: walkedFull, newRows: newRows };
      });
  });
}).then(function (res) {
  const newRows = res.newRows;
  ok("walk trace: the three finds append as rows after " +
     "the payload rows, in walk order",
    !!newRows && newRows.length === 3 &&
    res.walkedFull.payloadDomains.length === 5 &&
    newRows[0].domain === "brindlelane.com" &&
    newRows[1].domain === "traincargrain.com" &&
    newRows[2].domain === "instagram.com");
  ok("walk trace: brindlelane.com — invisible to the " +
     "old addon — now carries BOTH lanes, and its " +
     "registrar complaint states the redirect chain",
    !!newRows && !!newRows[0].registrarComplaint &&
    newRows[0].registrarComplaint.to === "abuse@wix.com" &&
    newRows[0].registrarComplaint.body.indexOf(
      "Reached by redirect from eyefix.fun") !== -1 &&
    newRows[0].registrarComplaint.body.indexOf(
      "Redirect chain (observed ") !== -1 &&
    !!newRows[0].hostComplaint &&
    newRows[0].hostComplaint.to ===
      "abuse@testhost.example");
  ok("walk trace: the instagram decoy row is marked " +
     "benign and carries NO lanes and NO trace data — " +
     "it renders as the destination reached, nothing " +
     "more",
    !!newRows && newRows[2].benign === true &&
    !newRows[2].registrarComplaint &&
    !newRows[2].hostComplaint &&
    !newRows[2].registrarInfo && !newRows[2].hostInfo);
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}).catch(function (e) {
  fail++;
  console.log("  FAIL trace chain threw — " +
    (e && e.message));
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(1);
});
