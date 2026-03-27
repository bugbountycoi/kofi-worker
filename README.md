# ☕ Ko‑fi → Slack Event Relay

The Ko‑fi to Slack Event Relay is a serverless integration that listens for real‑time Ko‑fi webhook events, securely verifies them, and posts beautifully formatted notifications into Slack using Block Kit. Built on Cloudflare Workers, it decodes Ko‑fi’s form‑encoded payloads and supports every event type—donations, shop orders with item details, subscriptions with tier information, shipping addresses, Discord metadata, and supporter messages—transforming each into a clear, structured Slack message that’s easy for teams to read and act on.

---

## 🚀 Features

- Supports **Donations**, **Shop Orders**, and **Subscriptions**
- Full parsing of Ko‑fi’s form‑encoded `data=` payload
- Secure verification using Ko‑fi’s verification token
- Rich Slack Block Kit formatting
- Includes shop items, shipping addresses, Discord info, and supporter messages
- Zero‑infrastructure, globally deployed Cloudflare Worker
- Test‑event support for easy debugging

---

## 🛠 Setup

See [`SETUP.md`](./SETUP.md) for full installation instructions.

---

## 📦 Worker Code

The full Cloudflare Worker implementation is located in:

```
/worker.js
```

This Worker:

- Accepts Ko‑fi webhook events
- Decodes and parses the payload
- Verifies authenticity
- Formats a Slack Block Kit message
- Sends it to your Slack webhook

---

## 🧪 Testing

Use Ko‑fi’s **Send Test Notification** button.  
Test events bypass verification and send a labeled test message to Slack.

You can also test manually:

```bash
curl -X POST https://YOUR_WORKER.workers.dev/kofi \
  -H "Content-Type: application/json" \
  -d '{"test":true}'
```
