### 🛡️ Spam Avenger for Thunderbird

One click traces who **really** sent a spam or phishing email and writes the abuse complaint for you — 100% locally inside Mozilla Thunderbird. The companion to [Spamfighter](https://github.com/SeraphSheriff/spamSentinel/tree/main/spamfighter) for people who live in Thunderbird.

---

#### The 10-second version

1. Open a spam email in **Mozilla Thunderbird** (v128+ ESR or newer).
2. Click the red **Spam Avenger** shield button in the message header toolbar (next to **Reply** and **Forward**).
3. Read who really sent it. Open the pre-addressed complaint in a Thunderbird compose window — or follow the guided web-form kit — review, and hit **Send**.
4. Working through multiple lanes or messages? Click **Open in tab** to dock Spam Avenger next to your active mail tab — it automatically syncs as you select different emails.

No accounts. No passwords. No configuration. Nothing is ever sent automatically — you review and send every complaint yourself.

---

#### Install

##### Option 1: From Thunderbird Add-ons (ATN) *(recommended)*
1. In Thunderbird, open **Tools → Add-ons and Themes** (or press `Ctrl+Shift+A` / `Cmd+Shift+A`).
2. Search for **Spam Avenger for Thunderbird** — or visit its [Thunderbird Add-ons listing](https://addons.thunderbird.net/addon/spam-avenger-for-thunderbird/) *(pending initial ATN review)*.
3. Click **Add to Thunderbird**.

##### Option 2: Manual `.xpi` or Developer Install
1. Download the `.xpi` package from [Releases](https://github.com/SeraphSheriff/spam-avenger/releases) (or zip the root of this repository).
2. In Thunderbird, open **Tools → Add-ons and Themes**, click the **gear icon** (top-right), and select **Install Add-on From File...**.
3. Select the `.xpi` file and approve the permissions prompt.
   * *For live local development:* Open `about:debugging` → **This Thunderbird** → **Load Temporary Add-on...** and select `manifest.json`.

---

#### What it does when you click

* **Reads the email's full headers** directly via Thunderbird's native `messages` WebExtension API — no manual "View Source" copy-pasting required.
* **Walks the `Received` chain to the originating IP** — the server that actually pushed the send button. The `From` address is makeup; the IP is the face underneath.
* **Looks up who owns that IP** via public RDAP and reverse DNS and finds their **abuse contact**.
* **Writes a ready-to-send complaint** naming the IP, the claimed sender, the subject, the links, the **full headers as evidence**, and the message body — desks like AWS Trust & Safety bounce complaints that offer headers "on request," so they're included up front. *(Cryptographic signature blocks — ARC/DKIM — are stripped so kilobytes of base64 don't bury the routing chain and authentication verdicts.)* Links are **defanged** (`hxxps://example[.]com/...`) so receiving abuse desks' spam filters don't eat your report before a human sees it.
* **Flags common scam tells:** throwaway `.shop`-style domains, links that point somewhere different from the sender, urgency/pressure tactics, "verify your account" phishing, gift-card bait, and unfilled `{{date}}` phish-kit placeholders.
* **Two one-click actions for real phish:**
  * **Mark as Junk / Google Safe Browsing:** Flags the message using Thunderbird's native Junk status and provides a guided helper to submit phishing URLs to Google Safe Browsing.
  * **Forward phish to APWG + CISA:** Opens a pre-addressed compose window with the phishing message attached to `reportphishing@apwg.org` and `contact@cisa.dhs.gov` — you review and send.
* **Knows which hosts ignore emailed complaints:** If the sending host is **OVHcloud** or a hyperscaler cloud (**Google Cloud**, **AWS**, **Microsoft Azure / MSRC**), the panel skips email and shows a **field-by-field form kit** instead — walking the host's web form in order with dedicated copy buttons sized to each box's character cap and format rules.
* **Skips big mailbox providers — except real Microsoft 365 accounts:** It will **not** generate a host complaint against major mailbox providers' shared servers (Google, Microsoft, Yahoo, etc.). One exception: if a message was sent through Microsoft's protection servers (`*.outbound.protection.outlook.com`) and **SPF, DKIM, and DMARC all pass**, the complaint targets the **compromised sender account itself** via Microsoft's phishing desk (`phish@office365.microsoft.com`), and flags domains that exist solely to send mail (no website `A`/`AAAA` records).
* **Traces the sender's website host & registrar:** Alongside the mail-server complaint, two additional lanes trace the `From` domain's infrastructure via public DNS-over-HTTPS and RDAP:
  * **Website Host:** Resolves the domain's `A`/`AAAA` records (following `CNAME`s) to identify the web host and draft a hosting suspension complaint (or launch that host's form kit).
  * **Registrar:** Looks up the domain's registration record, surfaces the registrar's abuse contact, and flags domains registered **within 30 days** before the email arrived.
* **Your data in their hands:** Generates a formal **data-deletion demand** to the sender's company — demanding deletion, opt-out of sale/sharing/tracking, backup purges, processor downstream deletion, and written confirmation within 45 days. Cites your state's privacy act (**CO, CA, TX, VA, CT, OR, MT**) based on your ZIP code (asked once and stored only locally in Thunderbird).

---

#### Privacy

Everything runs locally inside Thunderbird. There are no accounts, no backend servers, no analytics, and no telemetry.

The only outbound network requests are public infrastructure lookups **about the spammer** — RDAP ownership records and reverse DNS for the sending IP, and public DNS-over-HTTPS and domain-registration records for the sender's domain. Your emails, attachments, address book, and Thunderbird account credentials are never uploaded or sent anywhere. See [PRIVACY.md](PRIVACY.md) for full details.

---

#### Limits (honest ones)

* **Desktop Thunderbird only** (v128+ ESR or newer). Add-ons aren't supported on Thunderbird for Android — mobile users can use the classic [Spamfighter](https://github.com/SeraphSheriff/spamSentinel/tree/main/spamfighter) tool.
* **Needs a message open in the reading pane** (works on single messages; on multi-message threads it analyzes the selected message).
* If the spammer's IP has no published abuse contact, there's nobody to email — the panel says so and points you to Google Safe Browsing and the domain's registrar/website host instead.

---

#### Files

* `manifest.json` — Thunderbird WebExtension manifest (Manifest V3)
* `background.js` — background service worker, tab sync, and Thunderbird API bridge
* `content.js` — message display action / header toolbar integration
* `panel.html`, `panel.js`, `panel.css` — analysis panel UI, multi-lane cards, and web-form kits
* `popup.html`, `popup.js` — toolbar-icon quick help popup
* `reportfill.js` — guided helper for external reporting forms
* `lib/analyze.js` — analysis engine (header parsing, DNS/RDAP lookups, complaint builder; also runnable under Node for tests)
* `lib/demand.js` — data-deletion demand generator (letter builder, ZIP → state → statute table, local details storage; also runnable under Node for tests)
* `icons/` — shield icons

---

#### For the curious

Same fight, three weapons:

| Tool | Who | How |
| :--- | :--- | :--- |
| **[Spamfighter](https://github.com/SeraphSheriff/spamSentinel/tree/main/spamfighter)** | Anyone with a PC | Save `.eml` files, double-click |
| **Spam Avenger for Thunderbird** | Thunderbird users | One click in Thunderbird |
| **[spamSentinel](https://github.com/SeraphSheriff/spamSentinel)** | cPanel server owners | Automatic server-side |

Built October 2026. Free forever. If it helps you punish a spammer, that's the whole point.

---

#### ⭐ Rate it

If Spam Avenger helps you, please leave a rating or review on [Thunderbird Add-ons](https://addons.thunderbird.net/addon/spam-avenger-for-thunderbird/). It helps other people find it, and word of mouth is the only advertising this add-on has.
