/**
 * witness — the flight-recorder layer.
 *
 * Wrap any function with `witness(...)` and every call appends a signed
 * decision record to the local JSONL ledger (default `.aegisys/ledger.jsonl`).
 * Records conform to the Aegisys Record Spec v1.0.0 (`gateway_action` kind)
 * and verify offline with `aegis-verify` — no network, no account, no trust
 * in us required.
 *
 * The keypair is generated once per project at `.aegisys/keys.json` and
 * reused. Set `AEGISYS_SIGNING_KEY_SEED_HEX` in deployed environments so
 * receipts verify across deploys.
 */

import { randomBytes, randomUUID, createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { sign, signerFromSeedHex, type Ed25519Signer } from "./signing.js";
import type { JsonObject } from "./canonical.js";

export const SPEC_URI = "https://spec.aegisys.io/record/v1.0.0/schema.json";
/** Local tenant sentinel — Lite records are single-tenant by definition. */
export const LOCAL_TENANT = "00000000-0000-0000-0000-000000000000";

export interface WitnessInit {
  /** Ledger file path. Default `.aegisys/ledger.jsonl`. */
  ledgerPath?: string;
  /** Key file path. Default `.aegisys/keys.json`. */
  keyPath?: string;
}

export interface CallMeta {
  /** LLM model id, token counts, cost, latency — anything worth proving later. */
  [key: string]: unknown;
}

interface KeyFile {
  seedHex: string;
  createdAt: string;
}

export interface Witness {
  /** Append a signed record for one consequential action. */
  record(
    actor: string,
    action: { tool: string; operation: string },
    outcome: "ALLOWED" | "DENIED",
    meta?: CallMeta,
  ): Promise<JsonObject>;
  /** Wrap a function so every call is recorded (DENIED on throw; re-throws). */
  wrap<Args extends unknown[], Ret>(
    actor: string,
    action: { tool: string; operation: string },
    fn: (...args: Args) => Ret,
    meta?: CallMeta | ((result: Ret) => CallMeta),
  ): (...args: Args) => Ret;
  /** Convenience wrapper for LLM calls — records model, tokens, cost, latency. */
  wrapLLM<Ret>(
    actor: string,
    model: string,
    fn: () => Promise<Ret>,
    extract?: (result: Ret) => { tokensIn?: number; tokensOut?: number; costUSD?: number },
  ): Promise<Ret>;
  /** Public key (base64) of the local signing key — share so others can verify. */
  publicKeyBase64(): string;
}

async function loadOrCreateSigner(keyPath: string): Promise<Ed25519Signer> {
  const envSeed = process.env.AEGISYS_SIGNING_KEY_SEED_HEX;
  if (envSeed) return signerFromSeedHex(envSeed, "aegisys-env");

  let seedHex: string;
  if (existsSync(keyPath)) {
    seedHex = (JSON.parse(readFileSync(keyPath, "utf8")) as KeyFile).seedHex;
  } else {
    seedHex = randomBytes(32).toString("hex");
    mkdirSync(dirname(keyPath), { recursive: true });
    const kf: KeyFile = { seedHex, createdAt: new Date().toISOString() };
    writeFileSync(keyPath, JSON.stringify(kf, null, 2), { mode: 0o600 });
  }
  return signerFromSeedHex(seedHex, "aegisys-local");
}

/** Create a Witness bound to a local ledger + keypair. */
export async function createWitness(init: WitnessInit = {}): Promise<Witness> {
  const ledgerPath = init.ledgerPath ?? join(".aegisys", "ledger.jsonl");
  const keyPath = init.keyPath ?? join(".aegisys", "keys.json");
  const signer = await loadOrCreateSigner(keyPath);
  mkdirSync(dirname(ledgerPath), { recursive: true });

  async function record(
    actor: string,
    action: { tool: string; operation: string },
    outcome: "ALLOWED" | "DENIED",
    meta?: CallMeta,
  ): Promise<JsonObject> {
    const rec: JsonObject = {
      _spec: SPEC_URI,
      _canonical_version: 1,
      _kind: "gateway_action",
      id: randomUUID(),
      tenant_id: LOCAL_TENANT,
      created_at: new Date().toISOString(),
      actor: { type: "ai_agent", name: actor },
      action: { tool: action.tool, operation: action.operation },
      decision: {
        outcome,
        ...(meta?.reason ? { reason: String(meta.reason) } : {}),
        ...(typeof meta?.latencyMs === "number" ? { latency_ms: meta.latencyMs } : {}),
      },
      // Usage/cost/error metadata — spec-blessed vendor bag, still hash-covered.
      ...(meta ? { extensions: { aegisys: { usage: meta as JsonObject } } } : {}),
    };
    const signed = await sign(rec, signer);
    appendFileSync(ledgerPath, JSON.stringify(signed) + "\n", "utf8");
    return signed;
  }

  function wrap<Args extends unknown[], Ret>(
    actor: string,
    action: { tool: string; operation: string },
    fn: (...args: Args) => Ret,
    meta?: CallMeta | ((result: Ret) => CallMeta),
  ): (...args: Args) => Ret {
    const resolveMeta = (result: Ret): CallMeta | undefined =>
      typeof meta === "function" ? (meta as (r: Ret) => CallMeta)(result) : meta;

    return ((...args: Args): Ret => {
      const finish = (result: Ret): Ret => {
        void record(actor, action, "ALLOWED", resolveMeta(result));
        return result;
      };
      try {
        const out = fn(...args);
        if (out instanceof Promise) {
          return out.then(finish, (err: unknown) => {
            void record(actor, action, "DENIED", { error: String(err) });
            throw err;
          }) as Ret;
        }
        return finish(out);
      } catch (err) {
        void record(actor, action, "DENIED", { error: String(err) });
        throw err;
      }
    }) as (...args: Args) => Ret;
  }

  async function wrapLLM<Ret>(
    actor: string,
    model: string,
    fn: () => Promise<Ret>,
    extract?: (result: Ret) => { tokensIn?: number; tokensOut?: number; costUSD?: number },
  ): Promise<Ret> {
    const t0 = Date.now();
    try {
      const result = await fn();
      const usage = extract?.(result) ?? {};
      await record(actor, { tool: "llm_call", operation: model }, "ALLOWED", {
        model,
        ...usage,
        latencyMs: Date.now() - t0,
        promptHash: createHash("sha256").update(String(fn)).digest("hex").slice(0, 16),
      });
      return result;
    } catch (err) {
      await record(actor, { tool: "llm_call", operation: model }, "DENIED", {
        model,
        error: String(err),
        latencyMs: Date.now() - t0,
      });
      throw err;
    }
  }

  return {
    record,
    wrap,
    wrapLLM,
    publicKeyBase64: () => signer.publicKeyBase64,
  };
}
