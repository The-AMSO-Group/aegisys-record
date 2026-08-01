"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  CANONICAL_VERSION: () => CANONICAL_VERSION,
  CanonicalVersionMismatch: () => CanonicalVersionMismatch,
  EMPTY_TREE_ROOT: () => EMPTY_TREE_ROOT,
  LOCAL_TENANT: () => LOCAL_TENANT,
  SCHEMA: () => SCHEMA,
  SCHEMA_URI: () => SCHEMA_URI,
  SCHEMA_VERSION: () => SCHEMA_VERSION,
  SignatureError: () => SignatureError,
  VERSION: () => VERSION,
  ValidationError: () => ValidationError,
  WITNESS_SPEC_URI: () => SPEC_URI,
  applyMerkleProof: () => applyMerkleProof,
  canonicalize: () => canonicalize,
  createWitness: () => createWitness,
  fromBase64: () => fromBase64,
  fromHex: () => fromHex,
  hashRecord: () => hashRecord,
  merkleProof: () => merkleProof,
  merkleRoot: () => merkleRoot,
  sign: () => sign2,
  signerFromSeed: () => signerFromSeed,
  signerFromSeedHex: () => signerFromSeedHex,
  toBase64: () => toBase64,
  toHex: () => toHex,
  validate: () => validate,
  verify: () => verify2,
  verifyStrict: () => verifyStrict
});
module.exports = __toCommonJS(index_exports);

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
function toBase64(bytes) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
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
function eq(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
function merkleProof(leaves, target) {
  let idx = leaves.findIndex((l) => eq(l, target));
  if (idx < 0) return null;
  const proof = [];
  let level = leaves.map(copyOf);
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    if (idx % 2 === 0) {
      proof.push({ hash: toHex(level[idx + 1]), position: "right" });
    } else {
      proof.push({ hash: toHex(level[idx - 1]), position: "left" });
    }
    const next = [];
    for (let i = 0; i < level.length; i += 2) {
      const concat = new Uint8Array(new ArrayBuffer(level[i].length + level[i + 1].length));
      concat.set(level[i], 0);
      concat.set(level[i + 1], level[i].length);
      next.push(copyOf((0, import_sha2562.sha256)(concat)));
    }
    level = next;
    idx = Math.floor(idx / 2);
  }
  return proof;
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
async function signerFromSeed(seed, keyId) {
  if (seed.length !== 32) throw new Error(`Ed25519 seed must be 32 bytes; got ${seed.length}.`);
  const publicKey = await ed.getPublicKey(seed);
  return {
    keyId,
    publicKey,
    publicKeyBase64: toBase64(publicKey),
    async signBytes(message) {
      return ed.sign(message, seed);
    }
  };
}
function signerFromSeedHex(seedHex, keyId) {
  return signerFromSeed(fromHex(seedHex), keyId);
}
async function sign2(record, signer) {
  const digest = hashRecord(record, true);
  const sig = await signer.signBytes(digest);
  record.signature = {
    algorithm: "ed25519",
    public_key: signer.publicKeyBase64,
    key_id: signer.keyId,
    value: toBase64(sig),
    signed_at: (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d{3}Z$/, (m) => m),
    message_hash: toHex(digest)
  };
  return record;
}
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
var SCHEMA = schema_default;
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
var SPEC_URI = "https://spec.aegisys.io/record/v1.0.0/schema.json";
var LOCAL_TENANT = "00000000-0000-0000-0000-000000000000";
async function loadOrCreateSigner(keyPath) {
  const envSeed = process.env.AEGISYS_SIGNING_KEY_SEED_HEX;
  if (envSeed) return signerFromSeedHex(envSeed, "aegisys-env");
  let seedHex;
  if ((0, import_node_fs.existsSync)(keyPath)) {
    seedHex = JSON.parse((0, import_node_fs.readFileSync)(keyPath, "utf8")).seedHex;
  } else {
    seedHex = (0, import_node_crypto.randomBytes)(32).toString("hex");
    (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(keyPath), { recursive: true });
    const kf = { seedHex, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
    (0, import_node_fs.writeFileSync)(keyPath, JSON.stringify(kf, null, 2), { mode: 384 });
  }
  return signerFromSeedHex(seedHex, "aegisys-local");
}
async function createWitness(init = {}) {
  const ledgerPath = init.ledgerPath ?? (0, import_node_path.join)(".aegisys", "ledger.jsonl");
  const keyPath = init.keyPath ?? (0, import_node_path.join)(".aegisys", "keys.json");
  const signer = await loadOrCreateSigner(keyPath);
  (0, import_node_fs.mkdirSync)((0, import_node_path.dirname)(ledgerPath), { recursive: true });
  async function record(actor, action, outcome, meta) {
    const rec = {
      _spec: SPEC_URI,
      _canonical_version: 1,
      _kind: "gateway_action",
      id: (0, import_node_crypto.randomUUID)(),
      tenant_id: LOCAL_TENANT,
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      actor: { type: "ai_agent", name: actor },
      action: { tool: action.tool, operation: action.operation },
      decision: {
        outcome,
        ...meta?.reason ? { reason: String(meta.reason) } : {},
        ...typeof meta?.latencyMs === "number" ? { latency_ms: meta.latencyMs } : {}
      },
      // Usage/cost/error metadata — spec-blessed vendor bag, still hash-covered.
      ...meta ? { extensions: { aegisys: { usage: meta } } } : {}
    };
    const signed = await sign2(rec, signer);
    (0, import_node_fs.appendFileSync)(ledgerPath, JSON.stringify(signed) + "\n", "utf8");
    return signed;
  }
  function wrap(actor, action, fn, meta) {
    const resolveMeta = (result) => typeof meta === "function" ? meta(result) : meta;
    return ((...args) => {
      const finish = (result) => {
        void record(actor, action, "ALLOWED", resolveMeta(result));
        return result;
      };
      try {
        const out = fn(...args);
        if (out instanceof Promise) {
          return out.then(finish, (err) => {
            void record(actor, action, "DENIED", { error: String(err) });
            throw err;
          });
        }
        return finish(out);
      } catch (err) {
        void record(actor, action, "DENIED", { error: String(err) });
        throw err;
      }
    });
  }
  async function wrapLLM(actor, model, fn, extract) {
    const t0 = Date.now();
    try {
      const result = await fn();
      const usage = extract?.(result) ?? {};
      await record(actor, { tool: "llm_call", operation: model }, "ALLOWED", {
        model,
        ...usage,
        latencyMs: Date.now() - t0,
        promptHash: (0, import_node_crypto.createHash)("sha256").update(String(fn)).digest("hex").slice(0, 16)
      });
      return result;
    } catch (err) {
      await record(actor, { tool: "llm_call", operation: model }, "DENIED", {
        model,
        error: String(err),
        latencyMs: Date.now() - t0
      });
      throw err;
    }
  }
  return {
    record,
    wrap,
    wrapLLM,
    publicKeyBase64: () => signer.publicKeyBase64
  };
}

// src/index.ts
var VERSION = "1.0.0";
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CANONICAL_VERSION,
  CanonicalVersionMismatch,
  EMPTY_TREE_ROOT,
  LOCAL_TENANT,
  SCHEMA,
  SCHEMA_URI,
  SCHEMA_VERSION,
  SignatureError,
  VERSION,
  ValidationError,
  WITNESS_SPEC_URI,
  applyMerkleProof,
  canonicalize,
  createWitness,
  fromBase64,
  fromHex,
  hashRecord,
  merkleProof,
  merkleRoot,
  sign,
  signerFromSeed,
  signerFromSeedHex,
  toBase64,
  toHex,
  validate,
  verify,
  verifyStrict
});
