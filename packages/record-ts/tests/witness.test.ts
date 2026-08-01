import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

import { createWitness, verify, verifyStrict, validate, merkleRoot, fromHex } from "../src/index.js";

const dir = mkdtempSync(join(tmpdir(), "aegis-test-"));
const ledgerPath = join(dir, "ledger.jsonl");
const keyPath = join(dir, "keys.json");

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("witness — the receipts loop", () => {
  it("records a wrapped call, signs it, and the record verifies offline", async () => {
    const w = await createWitness({ ledgerPath, keyPath });

    const sendEmail = w.wrap("outreach-agent", { tool: "send_email", operation: "create" },
      (to: string) => ({ sent: true, to }));

    const out = sendEmail("cto@example.com");
    expect(out).toEqual({ sent: true, to: "cto@example.com" });
    await new Promise((r) => setTimeout(r, 50)); // fire-and-forget append

    const lines = readFileSync(ledgerPath, "utf8").trim().split("\n");
    expect(lines.length).toBe(1);

    const record = JSON.parse(lines[0]);
    expect(record._spec).toBe("https://spec.aegisys.io/record/v1.0.0/schema.json");
    expect(record._kind).toBe("gateway_action");
    expect(record.actor).toEqual({ type: "ai_agent", name: "outreach-agent" });
    expect(record.action).toEqual({ tool: "send_email", operation: "create" });
    expect(record.decision.outcome).toBe("ALLOWED");
    expect(record.signature.algorithm).toBe("ed25519");
    expect(record.signature.public_key).toBe(w.publicKeyBase64());

    // The receipts promise: verify offline + validate against the spec schema.
    await verifyStrict(record);
    expect(await verify(record)).toBe(true);
    validate(record);
  });

  it("records DENIED on throw and re-throws", async () => {
    const w = await createWitness({ ledgerPath, keyPath });
    const boom = w.wrap("agent", { tool: "charge_card", operation: "create" }, () => {
      throw new Error("card declined");
    });
    expect(() => boom()).toThrow("card declined");
    await new Promise((r) => setTimeout(r, 50));

    const lines = readFileSync(ledgerPath, "utf8").trim().split("\n");
    const record = JSON.parse(lines[lines.length - 1]);
    expect(record.decision.outcome).toBe("DENIED");
    expect(record.extensions.aegisys.usage.error).toContain("card declined");
    await verifyStrict(record);
  });

  it("wrapLLM records model, tokens, cost, latency", async () => {
    const w = await createWitness({ ledgerPath, keyPath });
    const result = await w.wrapLLM("copy-agent", "claude-sonnet-4",
      async () => ({ text: "hello", usage: { input_tokens: 120, output_tokens: 40 } }),
      (r) => ({ tokensIn: r.usage.input_tokens, tokensOut: r.usage.output_tokens, costUSD: 0.0012 }));
    expect(result.text).toBe("hello");

    const lines = readFileSync(ledgerPath, "utf8").trim().split("\n");
    const record = JSON.parse(lines[lines.length - 1]);
    expect(record.action).toEqual({ tool: "llm_call", operation: "claude-sonnet-4" });
    expect(record.extensions.aegisys.usage.tokensIn).toBe(120);
    expect(record.extensions.aegisys.usage.costUSD).toBe(0.0012);
    expect(typeof record.decision.latency_ms).toBe("number");
    await verifyStrict(record);
    validate(record);
  });

  it("keypair persists across Witness instances (receipts verify across restarts)", async () => {
    const w1 = await createWitness({ ledgerPath, keyPath });
    const w2 = await createWitness({ ledgerPath, keyPath });
    expect(w1.publicKeyBase64()).toBe(w2.publicKeyBase64());
  });

  it("tampering with a record breaks verification", async () => {
    const lines = readFileSync(ledgerPath, "utf8").trim().split("\n");
    const record = JSON.parse(lines[0]);
    record.decision.outcome = "DENIED"; // attacker edits history
    expect(await verify(record)).toBe(false);
  });

  it("ledger entries merkle-anchor deterministically", async () => {
    const lines = readFileSync(ledgerPath, "utf8").trim().split("\n");
    const leaves = lines.map((l) => fromHex(JSON.parse(l).signature.message_hash));
    const root = merkleRoot(leaves);
    expect(root.length).toBe(32);
    // same leaves, same root — determinism is the anchor contract
    expect(merkleRoot(leaves)).toEqual(root);
  });
});
