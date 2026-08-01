# Aegisys Record

**The flight recorder for agent-built apps.** Your AI agent just emailed 200 customers garbage at 3am. Or racked up a $400 API bill in a loop. Or touched a row it shouldn't have seen. What do you have — right now — that tells you what happened?

Aegisys Record gives you **receipts**: every consequential action your app takes, cryptographically signed at the moment it happens, verifiable by anyone — without an account, without a server, without trusting us.

Open standard. Apache 2.0. Local-first. Zero config.

## 30-second install

```bash
npx @aegisys/record init
```

That's it. This creates `.aegisys/`, a ready `aegis.ts`, and — most importantly — drops rules into your `.cursorrules` so **your AI assistant wires the witness for you and keeps it wired** as it regenerates your code.

## Use it

```ts
import { witness } from "./aegis";

// wrap anything consequential — one line:
const send = witness.wrap("outreach-agent", { tool: "send_email", operation: "create" }, sendEmail);
await send("cto@example.com");   // signed record appended to .aegisys/ledger.jsonl

// wrap LLM calls — model, tokens, cost, latency, every call:
const out = await witness.wrapLLM("copy-agent", "claude-sonnet-4",
  () => openai.chat.completions.create({ model: "gpt-4o", messages }),
  (r) => ({ tokensIn: r.usage.prompt_tokens, tokensOut: r.usage.completion_tokens }));
```

Every call appends a signed record. Failures record `DENIED` with the error.

## Prove it

```bash
# any single record verifies offline:
npx @aegisys/record verify .aegisys/record.json

# every record conforms to the open spec:
npx @aegisys/record validate .aegisys/record.json
```

Edit one byte of a record and verification fails. That's the point — your receipts can't be quietly rewritten after the incident, by you or anyone else.

## Why this exists

Scanners check your code before it runs. Auditors check it once. **Nobody records what your app actually did.** The next enterprise question, insurance claim, or 3am incident won't ask what your code *could* do — it'll ask what it *did*. Records are Ed25519-signed, spec-conformant ([Decision Record Spec v1.0.0](https://github.com/The-AMSO-Group/aegisys-record-spec)), and Merkle-anchorable.

## What's here

| | |
|---|---|
| `@aegisys/record` | The TS SDK + `aegis-record` CLI (this package) |
| [aegisys-record-spec](https://github.com/The-AMSO-Group/aegisys-record-spec) | The open spec, 4-language verifiers, conformance vectors |
| Aegisys Watch | Hosted tier — alerts, retention, public Merkle anchor (soon) |
| TriadOS | The enterprise authorization-of-record layer — the graduation path |

Your records verify against the same spec at every tier. The receipts you generate today still verify when you graduate.

## The rules (also what `init` tells your AI)

- Records append to `.aegisys/ledger.jsonl` — never edit or delete lines.
- `.aegisys/keys.json` is your signing key — gitignored by `init`; pin `AEGISYS_SIGNING_KEY_SEED_HEX` in deployed environments so receipts verify across deploys.
- Verify any record, anywhere: `npx @aegisys/record verify <file>`.

---

Built by [Aegisys](https://github.com/The-AMSO-Group) — an AMSO Group venture. Apache 2.0.
