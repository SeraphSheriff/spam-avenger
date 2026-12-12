# Privacy Policy — Spam Avenger for Gmail

Last updated: December 8, 2026

**Short version: this extension does not collect, store, transmit, or
sell any of your personal data. Period.**

## What the extension does

When you click the shield button on an open email in Gmail, the
extension:

1. Reads that email's full headers (via Gmail's "show original" view,
   which you are already logged into).
2. Extracts the originating server's IP address from the headers.
3. Looks up public registration records for that IP (RDAP) and its
   reverse-DNS name, to identify the network owner and their published
   abuse contact.
4. Traces the sender's domain in the same public records: resolves
   the address of the website the domain points at and looks that
   address up the same way (to identify the website's hoster), and
   reads the domain's own public registration record (its registrar,
   registration date, and registrant when the record publishes one).
5. Checks whether the sender's domain — and the domain of the
   message's main link — actually has a live website, by fetching
   its home page, and traces whoever hosts the link's page the same
   way as the sender's. When a site's public address belongs to a
   proxy network, it looks for the real host behind it in public DNS
   records and public certificate-transparency records.
6. Generates abuse-complaint drafts that you review, copy, and send
   yourself.

## Pre-filling the FTC and Google Safe Browsing report forms

When you click "FTC fraud report" or "Google Safe Browsing" in the
panel, the extension saves that email's case details — the links it
contained, the claimed sender, the subject, and the sending server's
IP and hostname — in your browser's own local extension storage.
That saved copy exists for one reason only: when the report form
opens in the new tab, the extension uses it to pre-fill the form for
you. It is never sent anywhere by the extension, it is erased as soon
as the form is filled, and it is ignored (and deleted) if it is more
than 30 minutes old. As always, nothing is submitted automatically —
you review the filled form and send the report yourself.

## Remembering senders you have reported

So the panel can warn you when a message comes from a sender you
have reported before, the extension keeps a short local list of
"sightings": the sending server's IP address, the sender's domain,
the date, the abuse desk a report went to, and which report action
you took. Sightings live only in your browser's own local extension
storage (`chrome.storage.local`), on your device only. They are
never transmitted anywhere, they are kept to the newest 500 entries
(older ones are pruned automatically), and removing the extension
removes them. They exist for one purpose: the repeat-sender note in
the panel and the prior-report section added to a complaint you
choose to draft about a repeat sender.

## Data-deletion demands and "your details"

The panel can also draft a formal demand that the company behind an
email delete your personal data. To fill that letter in, the
extension asks for your name, account email, ZIP code, and state
once, and stores them in your browser's own local extension storage
(`chrome.storage.local`), on your device only. They are used for
nothing else: never transmitted by the extension, never included in
anything except a deletion-demand letter that you open in your own
Gmail, review, and choose to send yourself. You can view or change
them any time from the toolbar popup, and removing the extension
removes them. The report-form case details described above behave
exactly as before — a separate, temporary stash that is erased
after use.

## What leaves your browser

Only two kinds of requests, both about the **spammer's** infrastructure,
never about you:

- **RDAP lookups** (`rdap.arin.net`, `rdap.db.ripe.net`,
  `rdap.apnic.net`, `rdap.lacnic.net`, `rdap.afrinic.net`) — public
  internet-number registration records for the originating IP and
  for the IP address the sender domain's website resolves to.
- **DNS lookups** (`dns.google`) — the public hostname of the
  originating IP, and the public address records of the sender's
  domain.
- **Domain RDAP lookups** (the registry RDAP server for the sender
  domain's top-level domain, located via the public IANA bootstrap
  at `data.iana.org`, with `rdap.org` as the fallback directory) —
  the domain's public registration record: registrar, registration
  date, and registrant when published.
- **Website checks** — a plain fetch of the home page of the
  sender's domain and of the message's main link (to tell a live
  site from a parked or dead one). The request carries no cookies
  and no information about you; it is the same request any visitor's
  browser would make.
- **Certificate-transparency lookups** (`crt.sh`) — the public list
  of hostnames that have carried certificates for a domain, used to
  find the real host behind a proxy network.

## What we do NOT do

- No accounts, no sign-ups, no analytics, no tracking pixels.
- Your emails, contacts, and Gmail account are never read beyond the
  single message you click the button on, and never leave your browser.
- Nothing is sent automatically. Every complaint is composed by you
  and sent by you.
- No data is sold, shared, or transmitted to the extension's author or
  any third party. There is no server — there is nowhere for your data
  to go.

## Permissions explained

- **Access to mail.google.com** — required to add the shield button to
  Gmail and read the headers of the message you choose to analyze.
- **Host access to the RDAP and DNS endpoints above** — required for
  the IP-ownership and domain-registration lookups described above.
- **Host access to websites generally** — declared at install,
  for the website checks and the redirect walk described above:
  the panel can only tell whether a spam or phishing domain has a
  live site (and who hosts the page a message links to) by
  fetching that site, and the domains involved are, by
  definition, arbitrary. The section below explains exactly what
  this access is used for — and what it is not used for.
- **Storage** — required to hold the case details locally, in your
  browser only, so the FTC and Google Safe Browsing report forms can
  be pre-filled as described above; and to keep the name, email, ZIP,
  and state you choose to save for drafting data-deletion demands,
  as described above.
- **Access to safebrowsing.google.com and reportfraud.ftc.gov** —
  required to run that pre-filling on the report pages you open. The
  extension never submits those forms for you.

## Why access to all websites?

Firefox describes the websites permission as "access your data
for all websites." That wording is much broader than what this
extension does, so here is the whole truth of it, in both
directions.

**Why it is needed at all.** The domain a spam came from, and the
domains its links point to, are unknown until you open the
message. Tracing them means asking the internet about whatever
domain the spam itself names — there is no fixed list of sites
the extension could ask permission for in advance.

**What the access is actually used for — the complete list:**

- **RDAP lookups** on the sender's domain, the links' domains,
  and the sending server's IP address, to read their public
  registration records.
- **DNS lookups** on those domains, for their public address and
  mail records.
- **Fetching the sender domain's home page**, to check whether a
  real website exists there at all.
- **Following the message's own links through their redirects**,
  to see where they really go. Only the hops are recorded —
  statuses and redirect targets, never page content.

**What is sent, and to whom.** The only things that ever leave
your browser for these lookups are the spam's own domain names
and its sending IP address, sent to the public lookup services
named in "What leaves your browser" above. Those are the
**spammer's** identifiers, not yours. The extension does **not**
send your email address, your name, or any other personally
identifiable information about you to any lookup service.

**What the access is NOT used for:**

- It does not collect, store, or send the content of any page it
  fetches. A website check grades whether the site answered; the
  redirect walk reads nothing at all beyond each hop's status
  and target. No page content leaves your browser, ever.
- It does not track your browsing. It never looks at any site
  you visit — it only fetches the specific addresses a spam
  message itself names, when you click the shield on that
  message.
- It does not touch your other messages. Only the one message
  you click on is analyzed.
- Nothing fetched is sent anywhere else. There is no server, no
  analytics, and no third party receiving any of it.

## Contact

Open an issue at https://github.com/SeraphSheriff/spam-avenger
