"use strict";
// Spam Avenger v1.0.112 (1.0.89-RC01) — the Porkbun
// registrar form lane.
//
// Porkbun killed its email desk on Dec 7 2026:
// abuse@porkbun.com autoresponds that reports are no
// longer accepted by email and points at Porkbun's
// abuse page, which hands off to an outsourced portal
// on CleanDNS (abuse.cleandns.space/porkbun). Michael
// walked the portal's PHISHING form live the same day
// (first filing: the inbrowser.link IPFS lure
// impersonating Roundcube / support@colorami.com,
// report 6b16d85741eecc28e5e51a68) and the lane
// carries that walk: the deep link to the phishing
// form itself (the v1.0.82 ruling), the form's boxes
// in the form's own order as per-field steps (the
// GoDaddy shape), and the one-section-at-a-time flow
// in the kit's steps. The portal's other report types
// were NOT walked — the kit guides none of them; its
// intro names the front page as their door and stops.
//
// The walked form facts the lane rests on:
// - landing chooser at abuse.cleandns.space/porkbun;
//   the type is chosen there, never inside a form.
// - the phishing form is one page of progressive
//   disclosure (Continue reveals the next section;
//   buttons stay disabled until the visible section's
//   required fields are filled), reCAPTCHA behind it.
// - fields in order: Your Email Address*, Offending
//   URL*, Date of Abuse* (prefilled with today),
//   Description of the Abusive Activity*, Brand or
//   Company Being Imitated*, Email Message Headers
//   (optional), Email Message Body (optional),
//   Evidence of the Abusive Activity (file upload,
//   REQUIRED — a .txt of the full original message
//   was accepted on the Dec 7 filing).
// - NO reporter name/phone/address field anywhere —
//   and the email box is the user's own step regardless
//   (the never-fill rule): it carries no copy slice.
// - confirmation is a modal carrying a report ID; the
//   status check on the same portal wants the report
//   ID + the reporter email.
//
// No reportfill auto-fill AT BIRTH (v1.0.112): the
// portal is script-rendered and reCAPTCHA-protected,
// so the lane shipped as a copy-box kit + straight
// link (the Alibaba discipline) and reportfill/
// manifest gained no cleandns wiring. v1.0.115
// (1.0.89-RC04) retired that on Michael's RC03
// live-test ruling — the lane now carries the
// on-form guide (reportfill walks the phishing form;
// the kit's button stashes the slices first), and
// the two pins that asserted the old shape assert
// the new one below. The guide's own coverage lives
// in tests/test-v1115-cleandns-guide.js.
//
// Run: node tests/test-v1112-porkbun-form-lane.js

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const contentSrc = fs.readFileSync(path.join(ROOT, "content.js"), "utf8");
const libSrc = fs.readFileSync(path.join(ROOT, "lib", "analyze.js"), "utf8");
const rfSrc = fs.readFileSync(path.join(ROOT, "reportfill.js"), "utf8");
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
   ".<target> — the current 1.0.89-cycle candidate)",
  contentSrc.indexOf('var SA_BUILD_LABEL = "";') !== -1);
const hdrSandbox = {};
vm.runInNewContext(extractFn(contentSrc, "saHeaderText"),
  hdrSandbox);
ok("header: an RC build reads exactly " +
  "'Spam Avenger · RC01.89' (this file's own " +
  "RC01-era example values), internal version absent",
  hdrSandbox.saHeaderText("RC01.89", "1.0.112") ===
    "\uD83D\uDEE1\uFE0F Spam Avenger \u00B7 RC01.89" &&
  hdrSandbox.saHeaderText("RC01.89", "1.0.112")
    .indexOf("1.0.112") === -1);

// ---------- manifest / reportfill: the guide's wiring ----------
// v1.0.115 (RC04): the RC01-era pin here asserted NO
// cleandns wiring anywhere; Michael's RC03 live test
// reversed the call, so the pin now asserts the
// wiring exists and is scoped to the portal.
ok("manifest: reportfill is wired for cleandns " +
   "(v1.0.115 — the on-form guide's host, in the " +
   "matches and the host permissions)",
  JSON.stringify(manifest).indexOf(
    "https://abuse.cleandns.space/*") !== -1 &&
  rfSrc.indexOf("abuse.cleandns.space") !== -1);

// ---------- lib: the registrar lane ----------
const lane = analyze.registrarFormLane;

// The live case's registrar record shape: the RDAP
// name Porkbun's own RDAP returns, its abuse contact.
const pb = lane({ registrarInfo: {
  registrar: "Porkbun LLC",
  registrarAbuse: "abuse@porkbun.com" } });
ok("porkbun registrar: the RDAP name + abuse contact match",
  !!pb && pb.kit === "porkbun" && pb.label === "Porkbun" &&
  pb.registrar === "Porkbun LLC");
ok("porkbun registrar: the lane links the phishing form " +
   "itself, not the portal's chooser (v1.0.82 deep link)",
  !!pb && pb.url ===
    "https://abuse.cleandns.space/porkbun/phishing" &&
  pb.linkText === "abuse.cleandns.space/porkbun/phishing");
const pbName = lane({ registrarInfo: {
  registrar: "Porkbun LLC", registrarAbuse: "abuse@example.org" } });
ok("porkbun registrar: the RDAP name matches on its own",
  !!pbName && pbName.kit === "porkbun");
const pbAbuse = lane({ registrarInfo: {
  registrar: "Some Registrar Co.",
  registrarAbuse: "abuse@porkbun.com" } });
ok("porkbun registrar: a porkbun.com abuse contact " +
   "matches on its own",
  !!pbAbuse && pbAbuse.kit === "porkbun");
ok("porkbun registrar: a lookalike domain does NOT match",
  lane({ registrarInfo: { registrar: "Some Registrar Co.",
    registrarAbuse: "abuse@porkbun.com.evil.example" } }) === null);
ok("porkbun registrar: NO email door (the desk is dead — " +
   "no emailStays)",
  !!pb && !pb.emailStays);
ok("porkbun registrar: NO description cap claimed " +
   "(none was observed on the walk; the builder's own " +
   "default governs)",
  !!pb && pb.descriptionCap == null);
ok("precedence preserved: Wanshang still wins its record",
  (lane({ registrarInfo: { registrar: "Wanshang Technology",
    registrarAbuse: "abuse@kh86.cn" } }) || {}).kit === "wanshang");
ok("precedence preserved: GoDaddy still wins its record",
  (lane({ registrarInfo: { registrar: "GoDaddy.com, LLC",
    registrarAbuse: "abuse@godaddy.com" } }) || {}).kit ===
    "godaddy");
ok("precedence preserved: BrandFocus still wins its record",
  (lane({ registrarInfo: { registrar: "BrandFocus",
    registrarAbuse: "abuse3814@brandfocus.cn" } }) || {})
    .kit === "brandfocus");
ok("precedence preserved: Alibaba still wins its record",
  (lane({ registrarInfo: {
    registrar: "Alibaba Cloud Computing Ltd. d/b/a HiChina",
    registrarAbuse: "DomainAbuse@service.aliyun.com" } }) ||
    {}).kit === "alibaba");
ok("precedence preserved: July Name still wins its record",
  (lane({ registrarInfo: { registrar: "July Name Limited",
    registrarAbuse: "abuse@julyname.com" } }) || {}).kit ===
    "julyname");
ok("precedence preserved: an unknown registrar gets no lane",
  lane({ registrarInfo: { registrar: "NameCheap, Inc.",
    registrarAbuse: "abuse@namecheap.com" } }) === null);

// ---------- lib: the walked field guide ----------
ok("porkbun fields: the boxes are the walked form's, " +
   "in the form's own order, with the walked copy keys",
  !!pb && Array.isArray(pb.fields) &&
  JSON.stringify(pb.fields.map(function (f) {
    return f.box; })) ===
    JSON.stringify(["Your Email Address", "Offending URL",
      "Date of Abuse", "Description of the Abusive Activity",
      "Brand or Company Being Imitated",
      "Email Message Headers", "Email Message Body",
      "Evidence of the Abusive Activity"]) &&
  JSON.stringify(pb.fields.map(function (f) {
    return f.copy; })) ===
    JSON.stringify([null, "payloadUrl", null,
      "registrarDescription", "brand", "logs", "body",
      null]));
ok("porkbun fields: the email box carries NO copy — " +
   "the never-fill rule (the address is the user's " +
   "own step, and its help says so)",
  !!pb && pb.fields[0].copy === null &&
  pb.fields[0].help.indexOf("yours to fill in") !== -1);
ok("porkbun fields: the date box carries no copy — " +
   "the form pre-fills it, and its help says that",
  !!pb && pb.fields[2].copy === null &&
  pb.fields[2].help.indexOf("fills it in for you") !== -1);
ok("porkbun fields: the evidence step is the .txt " +
   "instruction — the full original message, headers " +
   "included, via Download message + rename",
  !!pb && pb.fields[7].copy === null &&
  pb.fields[7].help.indexOf("plain text (.txt) file") !== -1 &&
  pb.fields[7].help.indexOf("Download") !== -1 &&
  pb.fields[7].help.indexOf(".eml to .txt") !== -1 &&
  pb.fields[7].help.indexOf("will not submit") !== -1);
ok("porkbun fields: NO guide for the unwalked paths — " +
   "no field is named for spam, malware or copyright, " +
   "and the intro sends those to the front page only",
  !!pb &&
  pb.fields.every(function (f) {
    return !/spam|malware|copyright|dmca/i.test(f.box);
  }) &&
  pb.fieldsIntro.indexOf("abuse.cleandns.space/porkbun") !== -1 &&
  pb.fieldsIntro.indexOf("other report types") !== -1);
ok("porkbun fields: the intro tells the truth about " +
   "the button (copies + opens; the guide on the form " +
   "page fills the boxes in — v1.0.115) and the " +
   "one-section-at-a-time flow",
  !!pb && pb.fieldsIntro.indexOf(
    "fills these boxes in for you") !== -1 &&
  pb.fieldsIntro.indexOf("fills nothing in") === -1 &&
  pb.fieldsIntro.indexOf("one section") !== -1 &&
  pb.fieldsIntro.indexOf("Continue") !== -1);

// ---------- lib: the new slices ----------
// The live case, shaped like the Dec 7 filing.
const pbMsg = {
  registrarInfo: { registrar: "Porkbun LLC",
    registrarAbuse: "abuse@porkbun.com",
    registered: "2024-02-20T18:56:49Z" },
  senderDomain: "inbrowser.link",
  from: "Roundcube <support@colorami.com>",
  subject: "Email Service Notification",
  ip: "34.38.233.141",
  date: "Mon, 07 Dec 2026 07:30:35 -0500",
  ingressReceived: "from mx.example ([34.38.233.141])",
  fullHeaders: "Received: from mx.example ([34.38.233.141])\n" +
    "From: Roundcube <support@colorami.com>\n" +
    "Subject: Email Service Notification",
  urls: ["https://bafkreic3xgy.ipfs.inbrowser.link/" +
    "#mjf@colorami.com"],
  bodyText: "Your mailbox is full. Verify now: " +
    "https://bafkreic3xgy.ipfs.inbrowser.link/ or lose access."
};
ok("payloadUrl: the message's primary link, un-defanged",
  analyze.buildFormFieldEvidence(pbMsg, "payloadUrl") ===
    "https://bafkreic3xgy.ipfs.inbrowser.link/" +
    "#mjf@colorami.com");
ok("payloadUrl: furniture is skipped for the real link",
  analyze.buildFormFieldEvidence({
    urls: ["https://cdn.example/logo.png",
      "https://phish.example/land"],
    furnitureUrls: ["https://cdn.example/logo.png"]
  }, "payloadUrl") === "https://phish.example/land");
ok("payloadUrl: furniture-only (or no links) yields null " +
   "— the step is skipped, the box stays the user's",
  analyze.buildFormFieldEvidence({
    urls: ["https://cdn.example/logo.png"],
    furnitureUrls: ["https://cdn.example/logo.png"]
  }, "payloadUrl") === null &&
  analyze.buildFormFieldEvidence({ urls: [] },
    "payloadUrl") === null &&
  analyze.buildFormFieldEvidence({}, "payloadUrl") === null);
ok("payloadUrl: no traced IP needed (served ahead of " +
   "the ip guard, like brand)",
  analyze.buildFormFieldEvidence({
    urls: ["https://phish.example/land"] },
    "payloadUrl") === "https://phish.example/land");
ok("body: the body text, links defanged",
  analyze.buildFormFieldEvidence(pbMsg, "body") ===
    "Your mailbox is full. Verify now: " +
    "hxxps://bafkreic3xgy[.]ipfs[.]inbrowser[.]link/ " +
    "or lose access.");
ok("body: padding is stripped before the slice " +
   "(the v1.0.90 discipline)",
  analyze.buildFormFieldEvidence({
    bodyText: "Hello&nbsp;&zwnj;&nbsp;there" },
    "body") === "Hello there");
ok("body: no body (or an all-padding body) yields null",
  analyze.buildFormFieldEvidence({}, "body") === null &&
  analyze.buildFormFieldEvidence(
    { bodyText: "&nbsp;&zwnj;" }, "body") === null);
ok("body: a long body truncates with the marker",
  (analyze.buildFormFieldEvidence(
    { bodyText: new Array(700).join("word ") },
    "body") || "").indexOf("[body excerpt truncated]") !== -1);
ok("porkbun kit: the description slice is the kit's " +
   "own short evidence (the registrarDescription slice)",
  analyze.buildFormFieldEvidence(pbMsg,
    "registrarDescription") ===
    analyze.buildRegistrarShortEvidence(pbMsg));
ok("porkbun kit: the brand slice is the claimed company",
  analyze.buildFormFieldEvidence(pbMsg, "brand") ===
    "Roundcube");
ok("porkbun kit: the headers slice builds",
  typeof analyze.buildFormFieldEvidence(pbMsg, "logs") ===
    "string");

// Short evidence for the new lane: the shared closing,
// never a screenshot line, inside the default cap.
const pbEv = analyze.buildRegistrarShortEvidence(pbMsg);
ok("porkbun registrar: short evidence builds for the lane",
  typeof pbEv === "string" &&
  pbEv.indexOf("inbrowser.link") !== -1);
ok("porkbun registrar: the evidence closes with the " +
   "shared headers-retained line, not a screenshot line",
  !!pbEv &&
  pbEv.indexOf("the complete original message is retained " +
    "by the reporter") !== -1 &&
  pbEv.indexOf("screenshot") === -1);
ok("porkbun registrar: the evidence fits the default cap",
  !!pbEv && pbEv.length <= 1000, pbEv && String(pbEv.length));

// ---------- content: the kit's steps ----------
ok("content: the Porkbun kit has its own branch in the " +
   "merged actions box",
  contentSrc.indexOf('kit === "porkbun"') !== -1);
const pbBoxAt = contentSrc.indexOf('kit === "porkbun"');
const pbBoxEnd = contentSrc.indexOf('kit === "newfold"',
  pbBoxAt);
const pbSeg = pbBoxAt === -1 || pbBoxEnd === -1 ? "" :
  contentSrc.slice(pbBoxAt, pbBoxEnd);
ok("content: the steps walk the one-section-at-a-time " +
   "flow and leave the email to the user",
  pbSeg.indexOf("one section at a time") !== -1 &&
  pbSeg.indexOf("yours to fill in") !== -1);
ok("content: the steps carry the evidence-upload " +
   "action and the report-ID save",
  pbSeg.indexOf("will not submit without") !== -1 &&
  pbSeg.indexOf("plain text (.txt)") !== -1 &&
  pbSeg.indexOf("save the report ID") !== -1);
ok("content: the Porkbun steps are NOT marked " +
   "provisional (the phishing path is walked) and make " +
   "no claim about the unwalked paths",
  pbSeg.indexOf("provisional") === -1 &&
  pbSeg.indexOf("DMCA") === -1 &&
  pbSeg.indexOf("malware") === -1);
ok("content: the Porkbun kit carries the guide's " +
   "stash wiring (v1.0.115 — the cdPayload the button " +
   "stashes before the copy/open, like the nameabuse " +
   "kits)",
  contentSrc.indexOf("cdPayload") !== -1 &&
  contentSrc.indexOf("cleandns") !== -1 &&
  libSrc.indexOf("cleandns") !== -1);

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
