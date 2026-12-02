# Privacy Policy for Spam Avenger for Thunderbird

**Last Updated:** December 2026

Spam Avenger for Thunderbird is designed so that all email parsing, header analysis, and complaint drafting run locally on your computer inside Thunderbird. We do not operate any backend servers, analytics, telemetry, tracking cookies, or user accounts, and we never collect, store, sell, or transmit your emails, contacts, or personal information.

## 1. Data Processed Locally in Thunderbird
- **Email Headers and Content:** When you click the Spam Avenger button or context menu item on a selected message, the add-on reads the message's raw source locally via Thunderbird's `messages.getRaw` API to extract routing headers (`Received` lines), authentication verdicts (`SPF`, `DKIM`, `DMARC`), sender domains, and links. Your email content never leaves Thunderbird.
- **Optional User Details for Data-Deletion Demands:** If you choose to generate a statutory data-deletion demand letter, you may optionally enter your name, email address, or ZIP code (used solely to match applicable state privacy laws). This information is stored locally on your device using Thunderbird's `browser.storage.local` API and is only inserted into draft emails that you explicitly open and review in Thunderbird's compose window. You can clear this stored data at any time through the add-on interface or by removing the add-on.

## 2. Network Requests Made by the Add-on
To identify the hosting provider, network owner, and registrar responsible for a spam or phishing message, the add-on makes direct, encrypted (`HTTPS`-only) queries from your computer to public internet infrastructure services using only the spammer's sending IP address, sender domain, or user-clicked URLs — never your personal details or message body:
- **DNS-over-HTTPS (`https://dns.google`):** Resolves reverse DNS (`PTR`), `A`/`AAAA`, `MX`, and `TXT` records for the sending IP address and sender domain.
- **IANA & Regional Internet Registry RDAP Services (`https://iana.org`, `https://rdap.org`, and ARIN, RIPE NCC, APNIC, LACNIC, and AFRINIC RDAP endpoints):** Looks up public IP ownership, ASN, domain registration dates, and published abuse contact addresses.
- **Certificate Transparency Logs (`https://crt.sh`):** Checks public TLS certificate records for the sender's domain.
- **GitHub Releases API (`https://github.com`):** Checks the latest public version number of the add-on without transmitting any user or system identifiers.
- **On-Demand Website & Redirect Checks (Optional Host Permission):** Only when you explicitly click to probe a sender's domain or trace a link's redirect chain, and only if you grant optional host permission, the add-on sends credential-free `HTTPS` requests to inspect HTTP status codes and redirect headers without rendering page content or reading response bodies.

## 3. Email Sending & Third-Party Abuse Forms
Spam Avenger never sends emails or submits web forms automatically. Every abuse report or data-deletion demand opens as a draft in Thunderbird's compose window (via `compose.beginNew`) or prepares text for you to paste into a provider's abuse form, leaving you in full control before anything is sent.

## 4. Changes & Contact
If this policy is updated in a future version, the updated text will be published in the add-on listing and repository at <https://github.com/SeraphSheriff/spam-avenger>.
