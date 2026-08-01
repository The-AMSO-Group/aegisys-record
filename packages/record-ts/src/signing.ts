// Ed25519 signing / verification. See spec's signing.md.

import * as ed from "@noble/ed25519";
import { sha512 } from "@noble/hashes/sha512";
import {
  fromBase64,
  fromHex,
  hashRecord,
  toBase64,
  toHex,
  type JsonObject,
} from "./canonical.js";

// @noble/ed25519 v2 expects sha512 to be provided explicitly.
// Some bundlers freeze the module namespace object; mutate the
// existing `etc` sub-object rather than reassigning the property.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(ed as any).etc.sha512Sync = (...m: Uint8Array[]) => {
  const joined = new Uint8Array(m.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of m) { joined.set(a, o); o += a.length; }
  return sha512(joined);
};

export class SignatureError extends Error {}

export interface Ed25519Signer {
  keyId: string;
  publicKey: Uint8Array;
  publicKeyBase64: string;
  signBytes(message: Uint8Array): Promise<Uint8Array>;
}

export async function signerFromSeed(seed: Uint8Array, keyId: string): Promise<Ed25519Signer> {
  if (seed.length !== 32) throw new Error(`Ed25519 seed must be 32 bytes; got ${seed.length}.`);
  const publicKey = await ed.getPublicKey(seed);
  return {
    keyId,
    publicKey,
    publicKeyBase64: toBase64(publicKey),
    async signBytes(message: Uint8Array): Promise<Uint8Array> {
      return ed.sign(message, seed);
    },
  };
}

export function signerFromSeedHex(seedHex: string, keyId: string): Promise<Ed25519Signer> {
  return signerFromSeed(fromHex(seedHex), keyId);
}

export async function sign(record: JsonObject, signer: Ed25519Signer): Promise<JsonObject> {
  const digest = hashRecord(record, true);
  const sig = await signer.signBytes(digest);
  record.signature = {
    algorithm: "ed25519",
    public_key: signer.publicKeyBase64,
    key_id: signer.keyId,
    value: toBase64(sig),
    signed_at: new Date().toISOString().replace(/\.\d{3}Z$/, (m) => m),
    message_hash: toHex(digest),
  };
  return record;
}

export async function verify(record: JsonObject): Promise<boolean> {
  try {
    await verifyStrict(record);
    return true;
  } catch {
    return false;
  }
}

export async function verifyStrict(record: JsonObject): Promise<void> {
  const sigBlock = record.signature as JsonObject | undefined;
  if (!sigBlock || typeof sigBlock !== "object") {
    throw new SignatureError("Record has no 'signature' block.");
  }
  if (sigBlock.algorithm !== "ed25519") {
    throw new SignatureError(`Unsupported signature algorithm: ${String(sigBlock.algorithm)}`);
  }

  const publicKey = fromBase64(String(sigBlock.public_key ?? ""));
  if (publicKey.length !== 32) {
    throw new SignatureError(`signature.public_key must decode to 32 bytes; got ${publicKey.length}.`);
  }
  const sig = fromBase64(String(sigBlock.value ?? ""));
  if (sig.length !== 64) {
    throw new SignatureError(`signature.value must decode to 64 bytes; got ${sig.length}.`);
  }

  const digest = hashRecord(record, true);
  const declared = sigBlock.message_hash;
  if (typeof declared === "string" && declared !== toHex(digest)) {
    throw new SignatureError(
      "signature.message_hash does not match recomputed hash — record was modified after signing."
    );
  }

  const ok = await ed.verify(sig, digest, publicKey);
  if (!ok) throw new SignatureError("Ed25519 signature does not verify.");
}
