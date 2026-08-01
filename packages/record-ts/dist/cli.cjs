#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/cli.ts
var import_node_fs2 = require("fs");

// src/canonical.ts
var import_sha256 = require("@noble/hashes/sha256");
var CANONICAL_VERSION = 1;
var CanonicalVersionMismatch = class extends Error {
};
function canonicalize(record) {
  const version = record._canonical_version;
  if (version === void 0) {
    throw new CanonicalVersionMismatch(
      "Record is missing '_canonical_version' \u2014 refusing to serialise."
    );
  }
  if (version !== CANONICAL_VERSION) {
    throw new CanonicalVersionMismatch(
      `Record declares canonical version ${String(version)}; this implementation supports only version ${CANONICAL_VERSION}.`
    );
  }
  const json = stringifyCanonical(record);
  return new TextEncoder().encode(json);
}
var NON_SIGNED_KEYS = ["signature", "inclusion_proof"];
function hashRecord(record, stripSignature = true) {
  if (!stripSignature) return (0, import_sha256.sha256)(canonicalize(record));
  let input = record;
  for (const key of NON_SIGNED_KEYS) {
    if (key in input) input = omitKey(input, key);
  }
  return (0, import_sha256.sha256)(canonicalize(input));
}
function toHex(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i].toString(16);
    out += b.length === 1 ? "0" + b : b;
  }
  return out;
}
function fromHex(hex) {
  if (hex.length % 2 !== 0) throw new Error("hex length must be even");
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}
function fromBase64(b64) {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function omitKey(obj, key) {
  const out = {};
  for (const k of Object.keys(obj)) if (k !== key) out[k] = obj[k];
  return out;
}
function stringifyCanonical(v) {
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
    const parts = new Array(keys.length);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      parts[i] = escapeString(k) + ":" + stringifyCanonical(v[k]);
    }
    return "{" + parts.join(",") + "}";
  }
  throw new TypeError(`Unsupported JSON value: ${typeof v}`);
}
function jsNumberToString(n) {
  if (Number.isInteger(n) && Object.is(n, 0) === false) return n.toFixed(0);
  if (Object.is(n, 0) || Object.is(n, -0)) return "0";
  return String(n);
}
function escapeString(s) {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    switch (c) {
      case 34:
        out += '\\"';
        break;
      case 92:
        out += "\\\\";
        break;
      case 8:
        out += "\\b";
        break;
      case 12:
        out += "\\f";
        break;
      case 10:
        out += "\\n";
        break;
      case 13:
        out += "\\r";
        break;
      case 9:
        out += "\\t";
        break;
      default:
        if (c < 32) {
          out += "\\u" + c.toString(16).padStart(4, "0");
        } else {
          out += s[i];
        }
    }
  }
  out += '"';
  return out;
}

// src/merkle.ts
var import_sha2562 = require("@noble/hashes/sha256");
var EMPTY_TREE_ROOT = (0, import_sha2562.sha256)(new Uint8Array(0));
function copyOf(a) {
  const out = new Uint8Array(new ArrayBuffer(a.length));
  out.set(a);
  return out;
}
function merkleRoot(leaves) {
  if (leaves.length === 0) return EMPTY_TREE_ROOT;
  let level = leaves.map(copyOf);
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const concat = new Uint8Array(new ArrayBuffer(level[i].length + level[i + 1].length));
      concat.set(level[i], 0);
      concat.set(level[i + 1], level[i].length);
      next.push(copyOf((0, import_sha2562.sha256)(concat)));
    }
    level = next;
  }
  return level[0];
}
function applyMerkleProof(leaf, proof) {
  let node = copyOf(leaf);
  for (const step of proof) {
    const sib = fromHex(step.hash);
    const concat = new Uint8Array(new ArrayBuffer(node.length + sib.length));
    if (step.position === "right") {
      concat.set(node, 0);
      concat.set(sib, node.length);
    } else if (step.position === "left") {
      concat.set(sib, 0);
      concat.set(node, sib.length);
    } else {
      throw new Error(`Invalid Merkle proof step position: ${step.position}`);
    }
    node = copyOf((0, import_sha2562.sha256)(concat));
  }
  return node;
}

// src/signing.ts
var ed = __toESM(require("@noble/ed25519"), 1);
var import_sha512 = require("@noble/hashes/sha512");
ed.etc.sha512Sync = (...m) => {
  const joined = new Uint8Array(m.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of m) {
    joined.set(a, o);
    o += a.length;
  }
  return (0, import_sha512.sha512)(joined);
};
var SignatureError = class extends Error {
};
async function verify2(record) {
  try {
    await verifyStrict(record);
    return true;
  } catch {
    return false;
  }
}
async function verifyStrict(record) {
  const sigBlock = record.signature;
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
      "signature.message_hash does not match recomputed hash \u2014 record was modified after signing."
    );
  }
  const ok = await ed.verify(sig, digest, publicKey);
  if (!ok) throw new SignatureError("Ed25519 signature does not verify.");
}

// src/validate.ts
var import__ = __toESM(require("ajv/dist/2020.js"), 1);

// src/schema.json
var schema_default = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://spec.aegisys.io/record/v1.0.0/schema.json",
  title: "Decision Record",
  description: "Open, versioned record of one governed decision made by an autonomous actor. Emitted by any system that wants its actions to be independently auditable. Version 1.0.0 of the Decision Record format. See https://spec.aegisys.io/record/ for the full spec and motivation.",
  type: "object",
  required: [
    "_spec",
    "_canonical_version",
    "_kind",
    "id",
    "tenant_id",
    "created_at"
  ],
  additionalProperties: true,
  properties: {
    _spec: {
      description: "URI of the spec version this record conforms to. MUST match the $id of the schema used for validation.",
      type: "string",
      format: "uri",
      pattern: "^https://spec\\.aegisys\\.io/record/v[0-9]+\\.[0-9]+\\.[0-9]+/schema\\.json$"
    },
    _canonical_version: {
      description: "Canonicalisation algorithm version. v1.0.0 uses canonical_version 1 (RFC 8785-adjacent JCS; see canonicalization.md).",
      type: "integer",
      enum: [1]
    },
    _kind: {
      description: "Record discriminator. gateway_action = one governed tool call; audit_log = one state change; custom_* = reserved for vendor-specific extensions.",
      type: "string",
      pattern: "^(gateway_action|audit_log|custom_[a-z0-9_]{1,64})$"
    },
    id: {
      description: "Globally unique record identifier (UUIDv4 or v7 RECOMMENDED).",
      type: "string",
      pattern: "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-9][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$"
    },
    tenant_id: {
      description: "Identifier of the organization / tenant that owns the record. Opaque string; UUID RECOMMENDED.",
      type: "string",
      minLength: 1,
      maxLength: 255
    },
    created_at: {
      description: "ISO-8601 UTC timestamp of record creation. MUST end with 'Z' or a numeric timezone offset; SHOULD be 'Z'.",
      type: "string",
      pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$"
    },
    actor: {
      description: "The autonomous actor whose behaviour is described by this record.",
      type: "object",
      required: ["type"],
      additionalProperties: false,
      properties: {
        type: {
          description: "Actor taxonomy. Closed enum \u2014 extensions MUST use '_kind: custom_*' records rather than new actor types.",
          type: "string",
          enum: [
            "ai_agent",
            "automated_system",
            "iot_device",
            "robotic_system",
            "algorithmic_trader",
            "clinical_ai",
            "human",
            "other"
          ]
        },
        id: {
          description: "Stable identifier of the actor (package id / account id / device serial).",
          type: "string",
          maxLength: 255
        },
        name: {
          description: "Human-readable label for the actor.",
          type: "string",
          maxLength: 255
        },
        version: {
          description: "Version of the actor at decision time (package version / firmware / model release).",
          type: ["integer", "string"]
        }
      }
    },
    decision: {
      description: "Governance decision payload. REQUIRED for _kind='gateway_action'; optional otherwise.",
      type: "object",
      required: ["outcome"],
      additionalProperties: false,
      properties: {
        outcome: {
          description: "Final decision. Closed enum.",
          type: "string",
          enum: ["ALLOWED", "DENIED", "GATED"]
        },
        reason: {
          description: "Human-readable rationale for the decision.",
          type: "string"
        },
        checks: {
          description: "Named sub-checks that produced the outcome (policy, rate-limit, identity, \u2026).",
          type: "object",
          additionalProperties: {
            type: "object",
            properties: {
              passed: { type: "boolean" },
              reason: { type: "string" },
              evidence: { type: "object", additionalProperties: true }
            },
            required: ["passed"],
            additionalProperties: true
          }
        },
        latency_ms: {
          description: "Wall-clock milliseconds the decision evaluation took.",
          type: "integer",
          minimum: 0
        }
      }
    },
    action: {
      description: "What the actor asked to do. REQUIRED for _kind='gateway_action'.",
      type: "object",
      required: ["tool", "operation"],
      additionalProperties: false,
      properties: {
        tool: { type: "string", maxLength: 255 },
        operation: { type: "string", maxLength: 255 },
        request_data: { type: ["object", "null"], additionalProperties: true },
        response_data: { type: ["object", "null"], additionalProperties: true },
        response_filtered: { type: "boolean" }
      }
    },
    change: {
      description: "State change payload. REQUIRED for _kind='audit_log'; describes the entity that changed.",
      type: "object",
      required: ["entity_type", "entity_id", "action"],
      additionalProperties: false,
      properties: {
        entity_type: { type: "string", maxLength: 128 },
        entity_id: { type: "string", maxLength: 255 },
        action: { type: "string", maxLength: 255 },
        actor_type: { type: "string" },
        actor_id: { type: ["string", "null"] },
        details: { type: ["object", "null"], additionalProperties: true }
      }
    },
    chain: {
      description: "Hash-chain linkage between records. 'previous_hash' is the SHA-256 of the prior record in the tenant's chain; 'entry_hash' is this record's own SHA-256.",
      type: "object",
      additionalProperties: false,
      properties: {
        previous_hash: { type: ["string", "null"], pattern: "^[0-9a-f]{64}$" },
        entry_hash: { type: ["string", "null"], pattern: "^[0-9a-f]{64}$" }
      }
    },
    signature: {
      description: "Cryptographic proof of record authenticity. v1.0.0 supports Ed25519 (RFC 8032) over SHA-256(canonical(record)). Other suites MUST bump the spec version.",
      type: "object",
      required: ["algorithm", "public_key", "value", "signed_at"],
      additionalProperties: false,
      properties: {
        algorithm: {
          type: "string",
          enum: ["ed25519"]
        },
        public_key: {
          description: "32-byte Ed25519 public key, base64 (RFC 4648 standard alphabet, padding REQUIRED).",
          type: "string",
          pattern: "^[A-Za-z0-9+/]{43}=$"
        },
        key_id: {
          description: "Opaque identifier of the signing key (maps to key-rotation registry).",
          type: "string",
          maxLength: 255
        },
        value: {
          description: "64-byte Ed25519 signature, base64 (RFC 4648, padding REQUIRED).",
          type: "string",
          pattern: "^[A-Za-z0-9+/]{86}==$"
        },
        signed_at: {
          description: "ISO-8601 UTC timestamp of signing.",
          type: "string",
          pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$"
        },
        message_hash: {
          description: "SHA-256 digest of the canonicalised record WITHOUT the 'signature' field. Hex-encoded, lowercase, 64 chars. This is what Ed25519 signed.",
          type: "string",
          pattern: "^[0-9a-f]{64}$"
        }
      }
    },
    inclusion_proof: {
      description: "Merkle inclusion proof binding this record to a published root (RFC 6962-adjacent binary Merkle tree; see merkle.md).",
      type: "object",
      required: ["root_hash", "leaf_index_hint", "path", "leaf_count", "published_at"],
      additionalProperties: false,
      properties: {
        root_hash: {
          description: "Published Merkle root (hex, 64 chars, lowercase).",
          type: "string",
          pattern: "^[0-9a-f]{64}$"
        },
        leaf_index_hint: {
          description: "Zero-based index of the leaf at publication time. Advisory \u2014 verifiers MUST rely on 'path' for correctness.",
          type: "integer",
          minimum: 0
        },
        leaf_count: {
          description: "Total number of leaves in the published tree.",
          type: "integer",
          minimum: 0
        },
        published_at: {
          description: "ISO-8601 UTC timestamp the root was published.",
          type: "string",
          pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?(Z|[+-]\\d{2}:\\d{2})$"
        },
        publication_url: {
          description: "Optional public URL (IPFS / S3 / signed git tag) where the root is mirrored for witness-independent retrieval.",
          type: ["string", "null"],
          format: "uri"
        },
        path: {
          description: "Sibling-hash path from the leaf to the root. Order is leaf-to-root; each step's 'position' is the sibling's location relative to the current node.",
          type: "array",
          items: {
            type: "object",
            required: ["hash", "position"],
            additionalProperties: false,
            properties: {
              hash: { type: "string", pattern: "^[0-9a-f]{64}$" },
              position: { type: "string", enum: ["left", "right"] }
            }
          },
          minItems: 0
        }
      }
    },
    trace: {
      description: "Distributed-trace linkage (OpenTelemetry-compatible). Verifiers MAY correlate a record with its emitting trace using these fields.",
      type: "object",
      additionalProperties: false,
      properties: {
        trace_id: {
          description: "W3C Trace Context trace-id (32 hex chars).",
          type: "string",
          pattern: "^[0-9a-f]{32}$"
        },
        span_id: {
          description: "W3C Trace Context span-id (16 hex chars).",
          type: "string",
          pattern: "^[0-9a-f]{16}$"
        },
        parent_span_id: {
          type: "string",
          pattern: "^[0-9a-f]{16}$"
        }
      }
    },
    extensions: {
      description: "Vendor-specific payload bag. Ignored by spec-level verifiers but MUST round-trip through canonicalisation \u2014 changes here alter the record hash.",
      type: "object",
      additionalProperties: true
    }
  },
  allOf: [
    {
      if: { properties: { _kind: { const: "gateway_action" } } },
      then: { required: ["decision", "action"] }
    },
    {
      if: { properties: { _kind: { const: "audit_log" } } },
      then: { required: ["change"] }
    }
  ]
};

// src/validate.ts
var SCHEMA_VERSION = "1.0.0";
var SCHEMA_URI = `https://spec.aegisys.io/record/v${SCHEMA_VERSION}/schema.json`;
var ValidationError = class extends Error {
  constructor(message, errors) {
    super(message);
    this.errors = errors;
  }
  errors;
};
var ajv = new import__.default({ allErrors: true, strict: false });
var compiled = ajv.compile(schema_default);
function validate(record) {
  const ok = compiled(record);
  if (!ok) {
    const errs = compiled.errors ?? [];
    const msg = errs.map((e) => `- ${e.instancePath || "<root>"}: ${e.message}`).join("\n");
    throw new ValidationError(
      `Record does not conform to v1 schema:
${msg}`,
      errs
    );
  }
}

// src/witness.ts
var import_node_crypto = require("crypto");
var import_node_fs = require("fs");
var import_node_path = require("path");

// src/index.ts
var VERSION = "1.0.0";

// src/cli.ts
var INIT_SNIPPET = `
## Aegisys Record \u2014 flight recorder for this app

This project uses Aegisys Record (spec v${SCHEMA_VERSION}). Every consequential
action an agent takes \u2014 LLM calls, outbound email, payments, DB writes,
scheduled jobs \u2014 MUST go through the witness:

    import { witness } from "./aegis";
    // wrap a call:
    const send = witness.wrap("agent-name", { tool: "send_email", operation: "create" }, sendEmail);
    // wrap an LLM call (records model, tokens, cost, latency):
    const out = await witness.wrapLLM("agent-name", model, () => client.chat(...), extractUsage);

Rules:
- Records append to .aegisys/ledger.jsonl \u2014 never edit or delete lines; the
  signatures break and that is the point.
- .aegisys/keys.json is the signing key \u2014 never commit it (it is gitignored).
- Verify any record: npx @aegisys/record verify <record.json>
`;
var INIT_SCAFFOLD = `// Aegisys Record \u2014 project witness. Generated by \`aegis-record init\`.
import { createWitness } from "@aegisys/record";

export const witness = await createWitness();
// public key to share with anyone verifying your receipts:
// console.log(witness.publicKeyBase64());
`;
function runInit() {
  (0, import_node_fs2.mkdirSync)(".aegisys", { recursive: true });
  const gitignore = (0, import_node_fs2.existsSync)(".gitignore") ? (0, import_node_fs2.readFileSync)(".gitignore", "utf8") : "";
  if (!gitignore.includes(".aegisys/keys.json")) {
    (0, import_node_fs2.appendFileSync)(".gitignore", (gitignore.endsWith("\\n") || gitignore === "" ? "" : "\\n") + ".aegisys/keys.json\\n");
  }
  if (!(0, import_node_fs2.existsSync)("aegis.ts")) (0, import_node_fs2.writeFileSync)("aegis.ts", INIT_SCAFFOLD);
  if ((0, import_node_fs2.existsSync)(".cursorrules")) {
    const cur = (0, import_node_fs2.readFileSync)(".cursorrules", "utf8");
    if (!cur.includes("Aegisys Record")) (0, import_node_fs2.appendFileSync)(".cursorrules", "\\n" + INIT_SNIPPET);
  } else {
    (0, import_node_fs2.writeFileSync)(".cursorrules", INIT_SNIPPET.trimStart());
  }
  process.stdout.write(
    "aegisys: created .aegisys/, aegis.ts, and AI rules (.cursorrules).\nThe signing key generates on first witnessed call.\nPaste this to your AI assistant so it keeps your actions witnessed:\n" + INIT_SNIPPET
  );
  return 0;
}
function loadJson(path) {
  const buf = path === "-" ? (0, import_node_fs2.readFileSync)(0, "utf-8") : (0, import_node_fs2.readFileSync)(path, "utf-8");
  return JSON.parse(buf);
}
async function main(argv) {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "init": {
      return runInit();
    }
    case "validate": {
      const record = loadJson(rest[0]);
      try {
        validate(record);
      } catch (err) {
        process.stderr.write(String(err) + "\n");
        return 1;
      }
      process.stdout.write(`ok \u2014 conforms to ${SCHEMA_URI}
`);
      return 0;
    }
    case "hash": {
      const record = loadJson(rest[0]);
      process.stdout.write(toHex(hashRecord(record, true)) + "\n");
      return 0;
    }
    case "canonical": {
      const record = loadJson(rest[0]);
      process.stdout.write(new TextDecoder().decode(canonicalize(record)) + "\n");
      return 0;
    }
    case "verify": {
      const record = loadJson(rest[0]);
      const ok = await verify2(record);
      if (!ok) {
        process.stderr.write("signature did not verify\n");
        return 2;
      }
      process.stdout.write("ok \u2014 signature verifies\n");
      return 0;
    }
    case "merkle-root": {
      const text = (0, import_node_fs2.readFileSync)(0, "utf-8");
      const leaves = text.split("\n").map((l) => l.trim()).filter(Boolean).map(fromHex);
      if (leaves.some((l) => l.length !== 32)) {
        process.stderr.write("every leaf must be 32 bytes (64 hex chars)\n");
        return 1;
      }
      process.stdout.write(toHex(merkleRoot(leaves)) + "\n");
      return 0;
    }
    case "verify-inclusion": {
      const record = loadJson(rest[0]);
      const rootObj = loadJson(rest[1]);
      const proof = record?.inclusion_proof?.path;
      if (!Array.isArray(proof)) {
        process.stderr.write("record has no inclusion_proof.path\n");
        return 1;
      }
      const leaf = hashRecord(record, true);
      const reconstructed = applyMerkleProof(leaf, proof);
      const root = fromHex(String(rootObj.root_hash));
      if (toHex(reconstructed) !== toHex(root)) {
        process.stderr.write(
          `mismatch \u2014 reconstructed root ${toHex(reconstructed)} != declared ${toHex(root)}
`
        );
        return 2;
      }
      process.stdout.write(`ok \u2014 record is a leaf of Merkle root ${toHex(root)}
`);
      return 0;
    }
    case "version": {
      process.stdout.write(`@aegisys/record ${VERSION} (spec v${SCHEMA_VERSION})
`);
      return 0;
    }
    default: {
      process.stderr.write(
        "Usage: aegis-record <init|validate|hash|canonical|verify|merkle-root|verify-inclusion|version> [args]\\n"
      );
      return 64;
    }
  }
}
main(process.argv.slice(2)).then((code) => process.exit(code));
