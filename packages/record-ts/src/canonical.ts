// Canonicalisation — v1 (_canonical_version = 1)
// See https://spec.aegisys.io/record/v1.0.0/canonicalization.md

import { sha256 } from "@noble/hashes/sha256";

export const CANONICAL_VERSION = 1;

export class CanonicalVersionMismatch extends Error {}

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject { [k: string]: JsonValue; }
export interface JsonArray extends Array<JsonValue> {}

/**
 * Return the canonical UTF-8 bytes of `record`.
 *
 * Implementation rules (frozen at canonical-version 1):
 *   - keys sorted lexicographically at every nesting level
 *   - separators are comma and colon (no whitespace)
 *   - Unicode emitted as UTF-8 without `\uXXXX` escapes
 *   - bytes (Uint8Array) encoded to base64 (RFC 4648 standard alphabet)
 *
 * The caller is responsible for stripping `signature` when hashing
 * for a signature — `hashRecord` does that for you.
 */
export function canonicalize(record: JsonObject): Uint8Array {
  const version = record._canonical_version;
  if (version === undefined) {
    throw new CanonicalVersionMismatch(
      "Record is missing '_canonical_version' — refusing to serialise."
    );
  }
  if (version !== CANONICAL_VERSION) {
    throw new CanonicalVersionMismatch(
      `Record declares canonical version ${String(version)}; this ` +
        `implementation supports only version ${CANONICAL_VERSION}.`
    );
  }
  const json = stringifyCanonical(record);
  return new TextEncoder().encode(json);
}

/**
 * Top-level keys that are **informational** — attached by publishers
 * after signing, and therefore NOT part of the signed canonical bytes.
 * Verifiers must strip these alongside `signature` when recomputing
 * the signed hash.
 */
const NON_SIGNED_KEYS = ["signature", "inclusion_proof"] as const;

export function hashRecord(record: JsonObject, stripSignature = true): Uint8Array {
  if (!stripSignature) return sha256(canonicalize(record));
  let input: JsonObject = record;
  for (const key of NON_SIGNED_KEYS) {
    if (key in input) input = omitKey(input, key);
  }
  return sha256(canonicalize(input));
}

export function toHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i].toString(16);
    out += b.length === 1 ? "0" + b : b;
  }
  return out;
}

export function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) throw new Error("hex length must be even");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function toBase64(bytes: Uint8Array): string {
  // Node supports Buffer, browsers use btoa with binary string.
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export function fromBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function omitKey(obj: JsonObject, key: string): JsonObject {
  const out: JsonObject = {};
  for (const k of Object.keys(obj)) if (k !== key) out[k] = obj[k];
  return out;
}

function stringifyCanonical(v: JsonValue): string {
  if (v === null) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) {
      throw new TypeError(`Non-finite numbers are not representable in canonical JSON: ${v}`);
    }
    return jsNumberToString(v);
  }
  if (typeof v === "string") return escapeString(v);
  if (Array.isArray(v)) {
    return "[" + v.map(stringifyCanonical).join(",") + "]";
  }
  if (typeof v === "object") {
    const keys = Object.keys(v).sort();
    const parts: string[] = new Array(keys.length);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      parts[i] = escapeString(k) + ":" + stringifyCanonical((v as JsonObject)[k]);
    }
    return "{" + parts.join(",") + "}";
  }
  throw new TypeError(`Unsupported JSON value: ${typeof v}`);
}

function jsNumberToString(n: number): string {
  // Integers (including negative zero handled as zero) serialise without a
  // decimal point; other finite numbers use JS's default shortest-roundtrip
  // representation.
  if (Number.isInteger(n) && Object.is(n, 0) === false) return n.toFixed(0);
  if (Object.is(n, 0) || Object.is(n, -0)) return "0";
  return String(n);
}

function escapeString(s: string): string {
  // JSON string with Unicode emitted as UTF-8 (ensure_ascii=false).
  // We only escape what JSON requires: quote, backslash, and the
  // mandatory control chars (< U+0020). Everything else goes through
  // unchanged and is encoded by TextEncoder later.
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    switch (c) {
      case 0x22: out += '\\"'; break;
      case 0x5c: out += "\\\\"; break;
      case 0x08: out += "\\b"; break;
      case 0x0c: out += "\\f"; break;
      case 0x0a: out += "\\n"; break;
      case 0x0d: out += "\\r"; break;
      case 0x09: out += "\\t"; break;
      default:
        if (c < 0x20) {
          out += "\\u" + c.toString(16).padStart(4, "0");
        } else {
          out += s[i];
        }
    }
  }
  out += '"';
  return out;
}
