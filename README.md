# Malaysia Scam Shield 🛡️

A localized, multilingual scam-message checker for Malaysians. Paste a suspicious
WhatsApp/SMS message (or upload a screenshot), and get an instant, plain-language
verdict — in the same language you wrote in (Bahasa Malaysia, English, Mandarin,
or Tamil) — on whether it matches a known Malaysian scam pattern, what red flags
were found, and what to do next.

## Why this exists

Malaysians lost RM2.7 billion to scams in the first 11 months of 2025 alone
(PDRM CCID), the largest single category being "Macau scams" (callers
impersonating police/court/bank officers), alongside courier/parcel scams, bank
phishing SMS, fake banking-app (APK) links, part-time job scams, and
investment/romance scams. Official resources exist — the NSRC 997 hotline,
Semak Mule (mule-account checker), BNM/MyCERT advisories — but none of them
give an ordinary person (or their elderly parent) an instant verdict on a
message they just received, in their own language. Commercial tools that come
close (Sago, UncovAI, Whoscall) aren't Malaysia-specific and don't natively
handle Bahasa Malaysia/Manglish/Mandarin/Tamil code-switching or local scam
scripts (JPJ saman, local bank/courier names). That's the gap this fills.

## How it works

- **Offline-first detection**: a curated taxonomy of 7 real Malaysian scam
  categories (`server/data/scam-taxonomy.json`), each with red-flag phrases in
  English, Bahasa Malaysia, Mandarin, and Tamil, sourced from BNM, Maybank/CIMB,
  MyCERT, and PDRM public advisories. A deterministic keyword-matching
  classifier (`server/src/classifier/ruleBased.ts`) works with **zero external
  dependencies or API keys** — this is the core, always-on detection layer.
- **Optional LLM enrichment**: if `ANTHROPIC_API_KEY` is set, each check is also
  sent to Claude for a richer, independent verdict (better at nuanced/novel
  phrasing the fixed taxonomy misses) and this also enables screenshot analysis.
  Without a key, the app still works fully on the rule-based layer.
- No official Malaysian anti-scam database (NSRC, Semak Mule, MyCERT) exposes a
  public API, so real-time number/account blocklist lookups aren't possible
  today — the app instead links directly to Semak Mule and the 997 hotline for
  that.

## Running it

```bash
cd server
npm install
npm run build
npm start          # serves both the API and the web client on http://localhost:3000
```

Copy `.env.example` to `.env` (or export the vars) to optionally enable LLM
enrichment and screenshot analysis:

```
ANTHROPIC_API_KEY=sk-ant-...   # optional — enables richer verdicts + screenshots
PORT=3000
```

### Tests

```bash
cd server
npm test   # runs the offline rule-based classifier test suite (node:test), no API key needed
```

## Privacy (PDPA)

Forwarded messages often contain a third party's personal data. The server
never persists raw message text or images — each request is processed
in-memory and only a category/risk-level is logged, never the message content.

## What's not built yet (by design)

The channel Malaysians would actually use day-to-day is WhatsApp, but the
WhatsApp Business Cloud API requires Meta Business verification, SSM business
registration, a Business Solution Provider, and per-message cost — not
something buildable without a real business identity behind it. The current
web app is the demonstrable core; a Telegram bot (near-zero setup) is the
natural next step for a shareable, real-world-usable version ahead of a real
WhatsApp integration.

## Project layout

```
server/
  src/
    classifier/
      ruleBased.ts       # offline keyword-matching classifier (always on)
      llmClassifier.ts   # optional Claude-based enrichment + screenshot analysis
      verdict.ts         # turns a rule-based match into a plain-language verdict
    taxonomy.ts           # loads the scam taxonomy dataset
    types.ts
    index.ts              # Express server: API + serves the client
  data/
    scam-taxonomy.json    # the curated Malaysian scam taxonomy (en/ms/zh/ta)
  test/
    classifier.test.ts
client/
  index.html / style.css / app.js   # vanilla web UI, served by the Express server
```
