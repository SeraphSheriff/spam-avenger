# 🛡 Spam Avenger for Thunderbird

One click traces who **really** sent a spam or phishing email and writes the abuse complaint — or statutory data-deletion demand — right inside Thunderbird. Free, open source, and no account required.

## The 10-Second Version

1. Open or select a spam email in **Thunderbird** (115.0 or newer).
2. Click the **Spam Avenger** button in the message header toolbar (or main toolbar, or right-click the message → **Spam Avenger**).
3. Review who really sent it. Click to open a pre-addressed abuse complaint in Thunderbird's compose window (or copy the prepared blocks for cloud provider abuse forms), review it, and hit **Send**.

No accounts. No passwords. No configuration. Nothing is ever sent automatically — you review and send every message yourself.

## Install

### From Thunderbird Add-ons (ATN)
1. Open **Tools → Add-ons and Themes** (`Ctrl+Shift+A`) in Thunderbird.
2. Search for **Spam Avenger for Thunderbird** and click **Add to Thunderbird**.

### From `.xpi` Release File
1. Download `spam-avenger-v1.0.91.xpi` from the [Releases](https://github.com) page.
2. In Thunderbird, open **Tools → Add-ons and Themes** (`Ctrl+Shift+A`).
3. Click the gear icon (⚙) → **Install Add-on From File…** and select the `.xpi` file.

## What It Does When You Click

- **Reads full message headers locally:** Uses Thunderbird's `messages.getRaw` API to inspect the complete routing headers and authentication results (`SPF`, `DKIM`, `DMARC`) without uploading your email anywhere.
- **Traces the originating server:** Walks the `Received` chain to find the originating IP address — the server that actually injected the message — and looks up its network owner and published abuse contact via public DNS-over-HTTPS and RDAP registries.
- **Drafts ready-to-send abuse complaints:** Opens a pre-addressed message in Thunderbird's compose window (`compose.beginNew`) naming the source IP, claimed sender, subject, defanged links (`hxxps://example[.]com/...`), routing chain, and authentication verdicts.
- **Traces website host & domain registrar:** Resolves the sender domain's web host and RDAP registration record, flagging freshly registered domains (< 30 days old) and preparing separate hosting or registrar DNS-abuse complaints when applicable.
- **Provides field-by-field form kits for cloud hosts:** Automatically detects hosts that ignore emailed complaints (AWS, Google Cloud, Microsoft Azure, OVHcloud) and prepares exact, character-capped paste blocks for their web abuse forms.
- **Detects real Microsoft 365 compromised accounts:** When a message originates from `*.outbound.protection.outlook.com` with passing `SPF`, `DKIM`, and `DMARC`, targets Microsoft's phishing desk (`phish@office365.microsoft.com`) rather than Microsoft's shared infrastructure IP.
- **Drafts data-deletion demands:** Generates a formal statutory deletion and opt-out demand citing applicable state privacy laws (CA, CO, CT, MT, OR, TX, VA) based on your optional local ZIP code setting.

## Privacy

Everything runs locally inside Thunderbird. Your emails, folders, and address book are never uploaded or transmitted. The only outbound network requests are encrypted (`HTTPS`) lookups about the spammer's sending IP and domain against public DNS (`dns.google`), IANA/RIR RDAP registries, and Certificate Transparency logs (`crt.sh`). See [PRIVACY.md](PRIVACY.md) for full details.

## Files

- `manifest.json` — Thunderbird WebExtension manifest (Manifest V2)
- `background.js` — Toolbar/context-menu entry points, raw message reader, HTTPS-only RDAP/DNS/redirect lookups, and compose launcher
- `panel.html` / `panel.js` / `panel.css` — Investigation results tab UI
- `lib/analyze.js` — Header parser, IP/domain trace engine, and abuse complaint builder
- `lib/demand.js` — Statutory data-deletion demand generator
- `reportfill.js` — Helper for provider abuse form kits
- `icons/` — Add-on icons

## License

MIT License — see [LICENSE](LICENSE).
