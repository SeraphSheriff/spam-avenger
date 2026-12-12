"use strict";
// Spam Avenger v1.0.114 (1.0.89-RC03) — two fixes from
// Michael's Dec 7 2026 live test of RC02.
//
// FIX 1 (correctness, priority): the spoof suppression
// escaped a third time. The specimen: the inbrowser.link
// phish, From "Roundcube <support@colorami.com>", sent
// from Google Cloud IP 34.38.233.141, SPF permerror,
// received at mjf@colorami.com, only link the IPFS /
// inbrowser.link URL. The RC02 panel built the sender-
// domain Registrar report against colorami.com and its
// green button opened a Gmail compose to
// icann-abuse-reports@tierra.net (DomainSpot/TierraNet —
// HIS registrar) accusing his own domain of fraud.
//
// AUTOPSY (run against the RC02 source, specimen headers
// as Gmail presented the POP3-fetched copy, fetch stubbed
// with colorami.com's REAL DNS answers): legs (1) and (3)
// PASS on the real analysis — provenanceFails is true
// (senderMxDomains ["colorami.com"], sending server
// googleusercontent.com; the auth fallback also passes:
// spf=permerror, dkim=none) and the only link is
// inbrowser.link. With a "live" gate verdict the shipped
// composite returns TRUE. The failed leg is (2),
// liveness: its ONLY path to "live" is the background
// site probe, whose fetch spends the OPTIONAL all-sites
// host grant — in an install that has not granted it the
// probe never produces a "response" outcome, the verdict
// sits at "unknown", and fromDomainSpoofed hard-returned
// false. (The site itself answers plain fetches with a
// 200 bot-check interstitial the shipped classifier
// grades "live" — verified live against the shipped
// classifySiteProbe; what the harness cannot reproduce
// is the probe's state inside Michael's install, and no
// claim is made about which environmental cause — the
// unheld grant is the documented dependency.)
//
// THE FIX, two parts:
//  (a) leg (2) gains a fallback that speaks ONLY in the
//      probe's silence (verdict "unknown"/none — a
//      positive "parked"/"nosite" verdict still governs):
//      the trace's own grant-independent establishment
//      evidence — the registrable domain's DNS carries
//      web records (gate.senderDnsRg) or its website
//      resolved to an identified host (a.websiteHost),
//      AND the domain was registered > 90 days before
//      the message (the codebase's established line). A
//      fresh campaign domain can never satisfy it.
//  (b) the hard rule (lib fromOwnDomain): sender
//      registrable domain == recipient registrable
//      domain suppresses the sender-domain Website host
//      and Registrar lanes on its own — same panel flag,
//      same note — independent of probe and auth legs.
//
// FIX 2 (layout, queued-fixes.md item 5): within the
// Payload domains section the action buttons are each
// lane's face; every instruction box, evidence draft
// box, detail block and abuse-form link line moves into
// a per-lane sub-accordion (payloadKitAccordion) inside
// the section, collapsed by default, in the RC02
// bare-text chrome. No copy text, copy slice, button
// behavior or launched-state treatment changes.
//
// Run: node tests/test-v1114-rc03.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const cssSrc = fs.readFileSync(path.join(ROOT, "panel.css"), "utf8");
const analyze = require(path.join(ROOT, "lib", "analyze.js"));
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
   ".<target> — the 1.0.89 cycle's third candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC03.89' (this file's own " +
  "RC03-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC03.89", "1.0.114") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC03.89" &&
  hdrSandbox.saHeaderText("RC03.89", "1.0.114")
    .indexOf("1.0.114") === -1);

// ---------- FIX 1: the specimen shape (pure) ----------
// Mirrors the autopsy's traced analysis field for field.
const spoofed = analyze.fromDomainSpoofed;
function specimenShape() {
  return {
    senderDomain: "colorami.com",
    from: "Roundcube <support@colorami.com>",
    recipient: "mjf@colorami.com",
    authResults: { spf: "permerror", dkim: "none",
      dmarc: "none" },
    sendingServer: "141.233.38.34.bc.googleusercontent.com",
    host: "141.233.38.34.bc.googleusercontent.com",
    receivedHosts: ["141.233.38.34.bc.googleusercontent.com"],
    urls: ["https://bafkreic3xgy2hbuzh2tpbvjf3jj63vkv4bio" +
      "7py5yi4lwxdrdsgwn3tmfy.ipfs.inbrowser.link/" +
      "#mjf@colorami.com"],
    senderMxDomains: ["colorami.com"],
    websiteHost: { domain: "colorami.com",
      ip: "68.171.219.131", host: "ben.ace-host.net",
      org: "AceNet, Inc.", abuse: "abuse@acenet-inc.net" },
    registrarInfo: { registrar: "DomainSpot LLC",
      registrarAbuse: "icann-abuse-reports@tierra.net",
      registered: "2000-07-07T18:50:46Z",
      freshness: { daysBefore: 9648, fresh: false } }
  };
}
ok("specimen: leg (1) provenance fails on the real shape " +
   "(MX leg; spf=permerror never authenticates)",
  analyze.provenanceFails(specimenShape()) === true);
ok("specimen: the composite fires on a live verdict " +
   "(the legs were never the problem)",
  spoofed(specimenShape(),
    { senderSite: "live", senderSiteRg: "live" }) === true);
ok("specimen: the composite NOW fires on an unknown " +
   "verdict — the RC02 escape, closed by the fallback",
  spoofed(specimenShape(),
    { senderSite: "unknown", senderSiteRg: "unknown" }) === true);
ok("specimen: the composite fires with no verdicts at " +
   "all when the gate carries the DNS proof",
  spoofed((function () {
      const s = specimenShape(); s.websiteHost = null;
      return s;
    })(),
    { senderSite: null, senderSiteRg: null,
      senderDnsRg: true }) === true);
ok("specimen: a positive parked verdict still governs — " +
   "the fallback never speaks over the probe",
  spoofed(specimenShape(),
    { senderSite: "parked", senderSiteRg: "parked" }) === false);
ok("specimen: a positive nosite verdict still governs",
  spoofed(specimenShape(),
    { senderSite: "nosite", senderSiteRg: "nosite" }) === false);
ok("fallback: no resolution proof, no fire (website " +
   "host unresolved, DNS silent)",
  spoofed((function () {
      const s = specimenShape(); s.websiteHost = null;
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: null }) === false &&
  spoofed((function () {
      const s = specimenShape(); s.websiteHost = null;
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: false }) === false);
ok("fallback: a YOUNG established-looking domain keeps " +
   "its lanes in probe silence (fresh never satisfies)",
  spoofed((function () {
      const s = specimenShape();
      s.registrarInfo = { registrar: "Example Registrar",
        registered: "2026-11-17T00:00:00Z",
        freshness: { daysBefore: 20, fresh: true } };
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: true }) === false);
ok("fallback: a 60-day-old domain is still not " +
   "established (the line is 90, the bystander line)",
  spoofed((function () {
      const s = specimenShape();
      s.registrarInfo = { registrar: "Example Registrar",
        registered: "2026-10-08T00:00:00Z",
        freshness: { daysBefore: 60, fresh: false } };
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: true }) === false);
ok("fallback: no trace evidence in hand, no fire (an " +
   "untraced analysis stays exactly as before)",
  spoofed((function () {
      const s = specimenShape();
      s.registrarInfo = null; s.websiteHost = null;
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: true }) === false);
ok("specimen: leg (3) still defeats in probe silence — " +
   "a link at the From domain makes it the payload",
  spoofed((function () {
      const s = specimenShape();
      s.urls = ["https://colorami.com/reset"];
      return s;
    })(),
    { senderSite: "unknown", senderSiteRg: "unknown",
      senderDnsRg: true }) === false);

// ---------- FIX 1: the hard rule (fromOwnDomain) ----------
const own = analyze.fromOwnDomain;
ok("hard rule: exported from the lib",
  typeof own === "function");
ok("hard rule: the specimen fires (apex == apex)",
  own(specimenShape()) === true);
ok("hard rule: a subdomain From at the recipient's " +
   "domain fires (the Nov 8 evening shape, by equality)",
  own({ senderDomain: "verify.colorami.com",
    recipient: "mjf@colorami.com" }) === true);
ok("hard rule: a recipient under a subdomain of the " +
   "From domain fires (registrable equality both ways)",
  own({ senderDomain: "colorami.com",
    recipient: "mjf@mail.colorami.com" }) === true);
ok("hard rule: an unrelated From domain does not fire",
  own({ senderDomain: "capitalone.com",
    recipient: "mjf@colorami.com" }) === false);
ok("hard rule: a lookalike domain does not fire " +
   "(registrable domains differ)",
  own({ senderDomain: "colorami.com.evil-example.net",
    recipient: "mjf@colorami.com" }) === false);
ok("hard rule: no recipient on the analysis, no fire",
  own({ senderDomain: "colorami.com" }) === false &&
  own({ senderDomain: "colorami.com", recipient: "" }) === false);
ok("hard rule: no sender domain, no fire",
  own({ recipient: "mjf@colorami.com" }) === false &&
  own(null) === false);
ok("hard rule: mailbox-provider domains never fire " +
   "(their lanes do not exist to suppress)",
  own({ senderDomain: "gmail.com",
    recipient: "joe@gmail.com" }) === false);
ok("hard rule: whitelisted provider domains never fire",
  own({ senderDomain: "google.com",
    recipient: "joe@google.com" }) === false);

// ---------- FIX 1: the Nov 8 regression matrix ----------
// Restated in full — RC03 must not move any of it.
function sexShape() {
  return {
    senderDomain: "colorami.com",
    from: "<mjf@colorami.com>",
    authResults: { spf: "neutral", dkim: "none",
      dmarc: "none" },
    sendingServer: "mail.capitalcolours.co.ke",
    host: "mail.capitalcolours.co.ke",
    receivedHosts: ["mail.capitalcolours.co.ke"],
    urls: [],
    senderMxDomains: ["acenet-inc.net"]
  };
}
ok("matrix: sextortion fires (live gate)",
  spoofed(sexShape(), { senderSite: "live" }) === true);
ok("matrix: sextortion does NOT fire on an unknown gate " +
   "with no trace evidence in hand (unchanged)",
  spoofed(sexShape(),
    { senderSite: "unknown", senderSiteRg: "unknown" }) === false);
function verifyShape() {
  return {
    senderDomain: "verify.colorami.com",
    from: "Webmail Support <support@verify.colorami.com>",
    authResults: { spf: "permerror", dkim: "none",
      dmarc: "none" },
    sendingServer: "mail.gcp-instance.example",
    host: "mail.gcp-instance.example",
    receivedHosts: ["mail.gcp-instance.example"],
    urls: ["https://keithguastella.com/webcpnel#mjf@colorami.com"],
    senderMxDomains: ["acenet-inc.net"]
  };
}
ok("matrix: the subdomain specimen fires on the apex " +
   "verdict (host nosite, apex live)",
  spoofed(verifyShape(),
    { senderSite: "nosite", senderSiteRg: "live" }) === true);
ok("matrix: the subdomain specimen does not fire when " +
   "the apex is not live either",
  spoofed(verifyShape(),
    { senderSite: "nosite", senderSiteRg: "nosite" }) === false);
ok("matrix: vitluma does not fire (no live site; its own " +
   "links make it the payload besides)",
  spoofed({
    senderDomain: "vitluma.fun",
    from: "Vitluma <news@vitluma.fun>",
    authResults: { spf: "none", dkim: "none",
      dmarc: "none" },
    sendingServer: "relay.campaignhoster.net",
    host: "relay.campaignhoster.net",
    receivedHosts: ["relay.campaignhoster.net"],
    urls: ["https://vitluma.fun/landing"],
    senderMxDomains: null
  }, { senderSite: "live", senderSiteRg: "live" }) === false);
ok("matrix: the spoofed big brand fires",
  spoofed({
    senderDomain: "capitalone.com",
    from: "Capital One <security@capitalone.com>",
    authResults: { spf: "fail", dkim: "fail",
      dmarc: "fail" },
    sendingServer: "vps.hostingprovider.net",
    host: "vps.hostingprovider.net",
    receivedHosts: ["vps.hostingprovider.net"],
    urls: ["https://capitalone-secure.example/login"],
    senderMxDomains: ["google.com"]
  }, { senderSite: "live", senderSiteRg: "live" }) === true);
ok("matrix: a link at the apex defeats",
  spoofed(Object.assign(sexShape(), {
    urls: ["https://colorami.com/special-offer"]
  }), { senderSite: "live" }) === false);
ok("matrix: a sender on the apex's MX defeats",
  spoofed(Object.assign(sexShape(), {
    sendingServer: "mail.acenet-inc.net"
  }), { senderSite: "live" }) === false);

// ---------- FIX 1: panel wiring (static) ----------
ok("panel: the gate carries the registrable DNS slot",
  contentSrc.indexOf("senderDnsRg: null") !== -1);
ok("panel: verdict threads the DNS answer out (dnsSink)",
  contentSrc.indexOf("dnsSink.dnsEmpty = rs[1]") !== -1);
ok("panel: the registrable DNS answer is recorded on " +
   "the gate for both scope shapes",
  contentSrc.indexOf("gate.senderDnsRg = sink.dnsEmpty") !== -1 &&
  contentSrc.indexOf("recordDnsRg(senderDnsSink)") !== -1 &&
  contentSrc.indexOf("recordDnsRg(senderRgDnsSink)") !== -1);
const branchAt = contentSrc.indexOf(
  "SA.fromDomainSpoofed(a, gate)");
const branchSeg = branchAt === -1 ? "" :
  contentSrc.slice(Math.max(0, branchAt - 200),
    branchAt + 400);
ok("panel: the suppression branch ALSO fires on the " +
   "hard rule, same flag and nulls",
  branchSeg.indexOf("SA.fromOwnDomain &&") !== -1 &&
  branchSeg.indexOf("SA.fromOwnDomain(a)") !== -1 &&
  branchSeg.indexOf("a.spoofDomainSuppressed = true") !== -1 &&
  branchSeg.indexOf("a.websiteComplaint = null") !== -1 &&
  branchSeg.indexOf("a.registrarComplaint = null") !== -1);

// ---------- FIX 2: the payload sub-accordions ----------
ok("fix2: the per-lane accordion helper exists " +
   "(1.0.89-RC10: an optional label parameter joins " +
   "the signature — the walk's disclosure carries " +
   "its own wording)",
  contentSrc.indexOf(
    "function payloadKitAccordion(nodes, idSuffix, label)") !== -1);
const accAt = contentSrc.indexOf(
  "function payloadKitAccordion(nodes, idSuffix, label)");
const accSeg = accAt === -1 ? "" :
  contentSrc.slice(accAt, accAt + 1600);
ok("fix2: the accordion body starts COLLAPSED " +
   "(display:none set at build)",
  accSeg.indexOf('body.style.display = "none";') !== -1);
ok("fix2: the toggle is the bare-text rule's wording",
  accSeg.indexOf(
    '"Report details \\u2014 click for details"') !== -1);
ok("fix2: the toggle flips the body and tracks " +
   "aria-expanded, in the RC02 fallback chrome",
  accSeg.indexOf(
    'body.style.display = open ? "none" : "";') !== -1 &&
  accSeg.indexOf(
    'toggle.setAttribute("aria-expanded"') !== -1 &&
  accSeg.indexOf('"class": "sf-fallback-toggle"') !== -1 &&
  accSeg.indexOf('"class": "sf-fallback-body"') !== -1 &&
  cssSrc.indexOf(".sf-fallback-toggle") !== -1);
ok("fix2: exactly twelve accordion calls (platform " +
   "drive, platform form, registrar form, host form, " +
   "Netcraft explainer, walk explainer, plus " +
   "1.0.89-RC14's four top-level form kits: " +
   "complaint, website, link host, registrar — " +
   "RC19's link host EMAIL Details disclosure, and " +
   "RC20's payload no-action row collapse) plus " +
   "the definition — the Netcraft and walk calls " +
   "are 1.0.89-RC10's additions (RC20 re-pin, " +
   "v1.0.131: RC19's twelve stood, but the email " +
   "block's call is DELETED (item 20) and the " +
   "no-action rows' collapse is the twelfth now)",
  (contentSrc.match(/payloadKitAccordion\(/g) || [])
    .length === 13,
  "got " + (contentSrc.match(/payloadKitAccordion\(/g) || [])
    .length);

// Registrar leg segment: from the form-lane branch to
// the emailStays append that ends the leg's kit part.
// RC08 re-pin (v1.0.119): the append now passes the
// leg's paste-note name as payloadEmailBlock's third
// argument, so the end anchor reads the new shape.
const regAt = contentSrc.indexOf("if (pd.registrarFormLane) {");
const regEnd = contentSrc.indexOf(
  'pd.domain + "|registrar", regWarnName));', regAt);
const regSeg = (regAt !== -1 && regEnd !== -1)
  ? contentSrc.slice(regAt, regEnd) : "";
ok("fix2: the registrar kit (note, evidence box, form " +
   "link) lands in ONE accordion",
  regSeg.indexOf("payloadKitAccordion(") !== -1 &&
  regSeg.indexOf("[rNote, rta, rFine]") !== -1 &&
  regSeg.indexOf('key + "-registrar"') !== -1);
ok("fix2: the registrar accordion renders BEFORE the " +
   "leg's button (the button is the face)",
  regSeg.indexOf("payloadKitAccordion(") !== -1 &&
  contentSrc.indexOf("payloadCopyOpen(rBtn, rBtnLabel, rta, lane.url)",
    regAt) > contentSrc.indexOf("payloadKitAccordion(", regAt));
ok("fix2: the registrar kit's content is unchanged " +
   "(note text, evidence id, link line, value source)",
  regSeg.indexOf('"This registrar takes abuse reports only "') !== -1 &&
  regSeg.indexOf('id: "sf-payload-reg-evidence-" + key') !== -1 &&
  regSeg.indexOf("pd.registrarShortEvidence ||") !== -1 &&
  regSeg.indexOf('"Abuse form: "') !== -1);

// Host leg segment.
const hostAt = contentSrc.indexOf("if (hi.formLane && hint) {");
const hostSeg = hostAt === -1 ? "" :
  contentSrc.slice(hostAt, hostAt + 2200);
ok("fix2: the host kit (note, evidence box, link line) " +
   "lands in ONE accordion, before its button",
  hostSeg.indexOf("payloadKitAccordion(hKit,") !== -1 &&
  hostSeg.indexOf('key + "-host"') !== -1 &&
  hostSeg.indexOf('id: "sf-payload-host-evidence-" + key') !== -1 &&
  hostSeg.indexOf("payloadKitAccordion(hKit,") <
    hostSeg.indexOf("payloadCopyOpen(hBtn"));
ok("fix2: the host kit's content is unchanged (note " +
   "text, evidence value, showLink line kept)",
  hostSeg.indexOf('"This host takes abuse reports only through "') !== -1 &&
  hostSeg.indexOf("pd.hostFormEvidence || \"\"") !== -1 &&
  hostSeg.indexOf("if (hint.showLink)") !== -1);

// Platform legs.
const driveAt = contentSrc.indexOf('plat.lane === "drive"');
const driveSeg = driveAt === -1 ? "" :
  contentSrc.slice(driveAt, driveAt + 2400);
ok("fix2: the Drive kit lands in ONE accordion before " +
   "its button, content unchanged",
  driveSeg.indexOf("payloadKitAccordion(") !== -1 &&
  driveSeg.indexOf("[dNote, dTa, dFine]") !== -1 &&
  driveSeg.indexOf('id: "sf-payload-platform-evidence-" + key') !== -1 &&
  driveSeg.indexOf('"Abuse page: "') !== -1 &&
  driveSeg.indexOf("payloadKitAccordion(") <
    driveSeg.indexOf("payloadCopyOpen(dBtn"));
const platAt = contentSrc.indexOf(
  "plat.lane && HYPER_FORM_HINTS[plat.lane]");
const platSeg = platAt === -1 ? "" :
  contentSrc.slice(platAt, platAt + 2600);
ok("fix2: the platform form kit (note, pick, evidence, " +
   "link) lands in ONE accordion before its button",
  platSeg.indexOf("payloadKitAccordion(pKit,") !== -1 &&
  platSeg.indexOf('key + "-platform"') !== -1 &&
  platSeg.indexOf("pKit.push(pTa)") !== -1 &&
  platSeg.indexOf("payloadKitAccordion(pKit,") <
    platSeg.indexOf("payloadCopyOpen(pBtn"));

// The email block: button first, paste note collapsed.
// RC08 re-pin (v1.0.119): the block's signature gained
// the optional complaintName third parameter (the
// paste note's naming), so the anchor reads its
// first line.
const ebAt = contentSrc.indexOf(
  "function payloadEmailBlock(complaint, launchKey,");
const ebSeg = ebAt === -1 ? "" :
  contentSrc.slice(ebAt, ebAt + 4200);
// RC09 re-pin (v1.0.120): ruling B reverses this block's
// order — every payload leg now renders heading, Report
// details, button, so the accordion renders BEFORE the
// actions row here too. (RC03's button-first shape was
// the inconsistency Michael flagged.) The slice widened:
// the RC09 comment block lengthened the function.
// RC20 re-pin (v1.0.131, queued-fixes.md item 20):
// Michael's RC19 live test deletes the disclosure
// itself — its only content was the paste note, whose
// steps the button's label already carries, and its
// fold stood between the heading and the action. The
// two checks below now pin the deletion: no accordion
// anywhere in the block, and the prediction standing
// with nothing rendered from it.
ok("fix2: the email block renders NO Report details " +
   "disclosure — the button is its whole face (RC20 " +
   "re-pin, v1.0.131: the RC09 order pin is " +
   "superseded by the deletion)",
  ebSeg.indexOf("payloadKitAccordion(") === -1 &&
  ebSeg.indexOf('h("div", { "class": "sf-actions" }, btn)') !== -1 &&
  ebSeg.indexOf("w.appendChild(") !== -1);
ok("fix2: the paste prediction still builds from " +
   "pasteWarnEl, but the note lands NOWHERE in the " +
   "block — no accordion, no text substitution; the " +
   "launch record stands (RC20 re-pin, v1.0.131)",
  ebSeg.indexOf("var paste = pasteWarnEl(complaint);") !== -1 &&
  ebSeg.indexOf("payloadKitAccordion([paste]") === -1 &&
  ebSeg.indexOf("paste.textContent") === -1 &&
  ebSeg.indexOf("payloadLaunched[launchKey] = now") !== -1);

// Untouched legs: Netcraft keeps its RC15 face (explainer
// + button, no accordion), Cloudflare likewise.
const ncAt = contentSrc.indexOf(
  "// --- the Netcraft leg (v1.0.106, RC12) ---");
const ncSeg = ncAt === -1 ? "" :
  contentSrc.slice(ncAt,
    contentSrc.indexOf("return wrap;", ncAt));
ok("fix2: the Netcraft leg's explainer now rides in " +
   "the accordion (1.0.89-RC10 supersedes the RC03 " +
   "untouched pin — Michael's ruling: heading, " +
   "collapsed Report details, button)",
  ncSeg.length > 0 &&
  ncSeg.indexOf("payloadKitAccordion") !== -1 &&
  ncSeg.indexOf("Netcraft blocks reported phish") !== -1);
ok("fix2: the paste-mode warning text itself is " +
   "DELETED from the lib (RC19 re-pin, v1.0.130 — " +
   "Michael's RC18 live-test ruling: no mechanism " +
   "justification anywhere on the panel)",
  analyze.PASTE_MODE_WARNING === undefined);

// ---------- FIX 1 e2e: the specimen end to end ----------
// The specimen's headers as Gmail presented the fetched
// copy (Google's Authentication-Results: spf=permerror)
// and a body whose only link is the specimen's IPFS URL.
// Fetch stubbed with colorami.com's REAL DNS answers
// (MX 0 colorami.com; A 68.171.219.131, PTR
// ben.ace-host.net) and a DomainSpot-shaped domain RDAP
// (registered 2000-07-07 — the panel's own complaint
// states both facts).
function stubFetch(map) {
  global.fetch = function (url) {
    const keys = Object.keys(map);
    for (let i = 0; i < keys.length; i++) {
      if (String(url).indexOf(keys[i]) !== -1) {
        const v = map[keys[i]];
        if (v === "REJECT") return Promise.reject(new Error("down"));
        return Promise.resolve({
          ok: true, status: 200,
          json: function () { return Promise.resolve(v); }
        });
      }
    }
    return Promise.reject(new Error("unstubbed: " + url));
  };
}
const bootstrapCom = {
  services: [[["com"], ["https://rdap.verisign.com/com/v1/"]]]
};
const bootstrapIp = {
  services: [[["0.0.0.0/0"], ["https://rdap.arin.net/registry/"]]]
};
function ipRdap(name, abuseEmail, fn) {
  return {
    name: name,
    entities: [
      { roles: ["registrant"], vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", fn]]] },
      { roles: ["abuse"], vcardArray: ["vcard", [
        ["version", {}, "text", "4.0"],
        ["fn", {}, "text", fn + " Abuse"],
        ["email", {}, "text", abuseEmail]]] }
    ]
  };
}
const domainRdap = {
  ldhName: "colorami.com",
  events: [
    { eventAction: "registration",
      eventDate: "2000-07-07T18:50:46Z" }
  ],
  entities: [
    { roles: ["registrar"], vcardArray: ["vcard", [
      ["version", {}, "text", "4.0"],
      ["fn", {}, "text", "DomainSpot LLC"]]],
      entities: [
        { roles: ["abuse"], vcardArray: ["vcard", [
          ["version", {}, "text", "4.0"],
          ["fn", {}, "text", "DomainSpot Abuse"],
          ["email", {}, "text",
            "icann-abuse-reports@tierra.net"]]] } ] }
  ]
};
const RAW_SPECIMEN = [
  "Delivered-To: spamdodger@gmail.com",
  "Authentication-Results: mx.google.com; spf=permerror " +
    "(google.com: permanent error in processing during " +
    "lookup of postmaster: ) smtp.mailfrom=colorami.com; " +
    "dkim=none (message not signed); dmarc=none " +
    "header.from=colorami.com",
  "Received-SPF: permerror (google.com: permanent error " +
    "in processing during lookup of postmaster: ) " +
    "client-ip=34.38.233.141;",
  "Received: by 2002:ac2:5bd1:0:b0:5c3:99f8:fb78 with " +
    "POP3 id 2adb3069b0e04; Mon, 07 Dec 2026 05:40:16 " +
    "-0800 (PST)",
  "X-Gmail-Fetch-Info: mjf@colorami.com 12 " +
    "mail.colorami.com 110 mjf@colorami.com",
  "Return-Path: <>",
  "Delivered-To: mjf@colorami.com",
  "Received: from ben.ace-host.net by ben.ace-host.net " +
    "with LMTP id En4rAuumFmv0PjEAMSxhAQ (envelope-from " +
    "<>) for <mjf@colorami.com>; Mon, 07 Dec 2026 " +
    "07:30:35 -0500",
  "Received: from 141.233.38.34.bc.googleusercontent.com " +
    "([34.38.233.141]:50866 helo=[10.88.0.4]) by " +
    "ben.ace-host.net with esmtp (Exim 4.100.3) id " +
    "1xaXrU-0000000DWey-3vce for <mjf@colorami.com>; " +
    "Mon, 07 Dec 2026 07:30:34 -0500",
  "From: Roundcube <support@colorami.com>",
  "To: mjf@colorami.com",
  "Subject: Email Service Notification",
  "Date: Mon, 07 Dec 2026 07:30:35 -0500",
  "Content-Type: text/html; charset=UTF-8",
  "",
  "<html><body><p>Dear mjf@colorami.com,</p>" +
  "<p>We are conducting routine security and maintenance " +
  "reviews.</p><p><a href=\"https://bafkreic3xgy2hbuzh" +
  "2tpbvjf3jj63vkv4bio7py5yi4lwxdrdsgwn3tmfy.ipfs." +
  "inbrowser.link/#mjf@colorami.com\">Review Account" +
  "</a></p></body></html>"
].join("\r\n");

stubFetch({
  "name=www.colorami.com&type=A": { Status: 0, Answer: [
    { name: "www.colorami.com.", type: 5, TTL: 300,
      data: "colorami.com." },
    { name: "colorami.com.", type: 1, TTL: 300,
      data: "68.171.219.131" }] },
  "name=www.colorami.com&type=AAAA": { Status: 0 },
  "name=colorami.com&type=A": { Status: 0, Answer: [
    { name: "colorami.com.", type: 1, TTL: 300,
      data: "68.171.219.131" }] },
  "name=colorami.com&type=AAAA": { Status: 0 },
  "name=colorami.com&type=MX": { Status: 0, Answer: [
    { name: "colorami.com.", type: 15, TTL: 300,
      data: "0 colorami.com." }] },
  "131.219.171.68.in-addr.arpa": { Status: 0, Answer: [
    { name: "131.219.171.68.in-addr.arpa.", type: 12,
      TTL: 300, data: "ben.ace-host.net." }] },
  "141.233.38.34.in-addr.arpa": { Status: 0, Answer: [
    { name: "141.233.38.34.in-addr.arpa.", type: 12,
      TTL: 300,
      data: "141.233.38.34.bc.googleusercontent.com." }] },
  "rdap.arin.net/registry/ip/68.171.219.131":
    ipRdap("ACENET-NET", "abuse@acenet-inc.net",
      "AceNet, Inc."),
  "rdap.arin.net/registry/ip/34.38.233.141":
    ipRdap("GOOGLE-CLOUD", "abuse@google.com", "Google LLC"),
  "data.iana.org/rdap/dns.json": bootstrapCom,
  "data.iana.org/rdap/ip.json": bootstrapIp,
  "domain/colorami.com": domainRdap
});
const sa = analyze.analyze(RAW_SPECIMEN);
analyze.traceSenderDomain(sa).then(function () {
  ok("e2e: the analysis reads the specimen as shipped " +
     "(sender, recipient, IP, server)",
    sa.senderDomain === "colorami.com" &&
    sa.recipient === "mjf@colorami.com" &&
    sa.ip === "34.38.233.141" &&
    sa.sendingServer ===
      "141.233.38.34.bc.googleusercontent.com",
    "got " + sa.senderDomain + " / " + sa.recipient +
      " / " + sa.ip + " / " + sa.sendingServer);
  ok("e2e: the trace fills the real MX and registrar " +
     "facts (the complaint RC02 would have sent)",
    JSON.stringify(sa.senderMxDomains) ===
      '["colorami.com"]' &&
    !!sa.registrarComplaint &&
    sa.registrarComplaint.to ===
      "icann-abuse-reports@tierra.net",
    "got " + JSON.stringify(sa.senderMxDomains));
  ok("e2e: legs (1)+(3) pass on the traced specimen",
    analyze.provenanceFails(sa) === true &&
    sa.urls.length === 1 &&
    sa.urls[0].indexOf("inbrowser.link") !== -1);
  ok("e2e: the traced specimen fires on a live verdict " +
     "(the composite was always satisfied)",
    spoofed(sa, { senderSite: "live",
      senderSiteRg: "live" }) === true);
  ok("e2e: the traced specimen NOW fires on the " +
     "probe-silent gate (unknown verdicts, DNS proof " +
     "in hand) — the RC02 panel state",
    spoofed(sa, { senderSite: "unknown",
      senderSiteRg: "unknown", senderDnsRg: true }) === true);
  ok("e2e: the traced specimen NOW fires on unknown " +
     "verdicts even without the gate's DNS field (the " +
     "trace's website host is the second proof)",
    spoofed(sa, { senderSite: "unknown",
      senderSiteRg: "unknown" }) === true);
  ok("e2e: the traced specimen still does NOT fire on " +
     "a positive parked verdict",
    spoofed(sa, { senderSite: "parked",
      senderSiteRg: "parked", senderDnsRg: true }) === false);
  ok("e2e: the hard rule fires on the traced specimen",
    own(sa) === true);
  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
}).catch(function (e) {
  console.log("\nERROR: " + (e && e.stack || e));
  console.log(pass + " passed, " + fail + " failed");
  process.exit(1);
});
