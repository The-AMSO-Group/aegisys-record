declare const CANONICAL_VERSION = 1;
declare class CanonicalVersionMismatch extends Error {
}
type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonArray;
interface JsonObject {
    [k: string]: JsonValue;
}
interface JsonArray extends Array<JsonValue> {
}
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
declare function canonicalize(record: JsonObject): Uint8Array;
declare function hashRecord(record: JsonObject, stripSignature?: boolean): Uint8Array;
declare function toHex(bytes: Uint8Array): string;
declare function fromHex(hex: string): Uint8Array;
declare function toBase64(bytes: Uint8Array): string;
declare function fromBase64(b64: string): Uint8Array;

declare const EMPTY_TREE_ROOT: Uint8Array<ArrayBufferLike>;
declare function merkleRoot(leaves: Uint8Array[]): Uint8Array;
interface MerkleProofStep {
    hash: string;
    position: "left" | "right";
}
declare function merkleProof(leaves: Uint8Array[], target: Uint8Array): MerkleProofStep[] | null;
declare function applyMerkleProof(leaf: Uint8Array, proof: MerkleProofStep[]): Uint8Array;

declare class SignatureError extends Error {
}
interface Ed25519Signer {
    keyId: string;
    publicKey: Uint8Array;
    publicKeyBase64: string;
    signBytes(message: Uint8Array): Promise<Uint8Array>;
}
declare function signerFromSeed(seed: Uint8Array, keyId: string): Promise<Ed25519Signer>;
declare function signerFromSeedHex(seedHex: string, keyId: string): Promise<Ed25519Signer>;
declare function sign(record: JsonObject, signer: Ed25519Signer): Promise<JsonObject>;
declare function verify(record: JsonObject): Promise<boolean>;
declare function verifyStrict(record: JsonObject): Promise<void>;

declare const SCHEMA_VERSION = "1.0.0";
declare const SCHEMA_URI = "https://spec.aegisys.io/record/v1.0.0/schema.json";
declare const SCHEMA: {
    $schema: string;
    $id: string;
    title: string;
    description: string;
    type: string;
    required: string[];
    additionalProperties: boolean;
    properties: {
        _spec: {
            description: string;
            type: string;
            format: string;
            pattern: string;
        };
        _canonical_version: {
            description: string;
            type: string;
            enum: number[];
        };
        _kind: {
            description: string;
            type: string;
            pattern: string;
        };
        id: {
            description: string;
            type: string;
            pattern: string;
        };
        tenant_id: {
            description: string;
            type: string;
            minLength: number;
            maxLength: number;
        };
        created_at: {
            description: string;
            type: string;
            pattern: string;
        };
        actor: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                type: {
                    description: string;
                    type: string;
                    enum: string[];
                };
                id: {
                    description: string;
                    type: string;
                    maxLength: number;
                };
                name: {
                    description: string;
                    type: string;
                    maxLength: number;
                };
                version: {
                    description: string;
                    type: string[];
                };
            };
        };
        decision: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                outcome: {
                    description: string;
                    type: string;
                    enum: string[];
                };
                reason: {
                    description: string;
                    type: string;
                };
                checks: {
                    description: string;
                    type: string;
                    additionalProperties: {
                        type: string;
                        properties: {
                            passed: {
                                type: string;
                            };
                            reason: {
                                type: string;
                            };
                            evidence: {
                                type: string;
                                additionalProperties: boolean;
                            };
                        };
                        required: string[];
                        additionalProperties: boolean;
                    };
                };
                latency_ms: {
                    description: string;
                    type: string;
                    minimum: number;
                };
            };
        };
        action: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                tool: {
                    type: string;
                    maxLength: number;
                };
                operation: {
                    type: string;
                    maxLength: number;
                };
                request_data: {
                    type: string[];
                    additionalProperties: boolean;
                };
                response_data: {
                    type: string[];
                    additionalProperties: boolean;
                };
                response_filtered: {
                    type: string;
                };
            };
        };
        change: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                entity_type: {
                    type: string;
                    maxLength: number;
                };
                entity_id: {
                    type: string;
                    maxLength: number;
                };
                action: {
                    type: string;
                    maxLength: number;
                };
                actor_type: {
                    type: string;
                };
                actor_id: {
                    type: string[];
                };
                details: {
                    type: string[];
                    additionalProperties: boolean;
                };
            };
        };
        chain: {
            description: string;
            type: string;
            additionalProperties: boolean;
            properties: {
                previous_hash: {
                    type: string[];
                    pattern: string;
                };
                entry_hash: {
                    type: string[];
                    pattern: string;
                };
            };
        };
        signature: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                algorithm: {
                    type: string;
                    enum: string[];
                };
                public_key: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                key_id: {
                    description: string;
                    type: string;
                    maxLength: number;
                };
                value: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                signed_at: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                message_hash: {
                    description: string;
                    type: string;
                    pattern: string;
                };
            };
        };
        inclusion_proof: {
            description: string;
            type: string;
            required: string[];
            additionalProperties: boolean;
            properties: {
                root_hash: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                leaf_index_hint: {
                    description: string;
                    type: string;
                    minimum: number;
                };
                leaf_count: {
                    description: string;
                    type: string;
                    minimum: number;
                };
                published_at: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                publication_url: {
                    description: string;
                    type: string[];
                    format: string;
                };
                path: {
                    description: string;
                    type: string;
                    items: {
                        type: string;
                        required: string[];
                        additionalProperties: boolean;
                        properties: {
                            hash: {
                                type: string;
                                pattern: string;
                            };
                            position: {
                                type: string;
                                enum: string[];
                            };
                        };
                    };
                    minItems: number;
                };
            };
        };
        trace: {
            description: string;
            type: string;
            additionalProperties: boolean;
            properties: {
                trace_id: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                span_id: {
                    description: string;
                    type: string;
                    pattern: string;
                };
                parent_span_id: {
                    type: string;
                    pattern: string;
                };
            };
        };
        extensions: {
            description: string;
            type: string;
            additionalProperties: boolean;
        };
    };
    allOf: {
        if: {
            properties: {
                _kind: {
                    const: string;
                };
            };
        };
        then: {
            required: string[];
        };
    }[];
};
declare class ValidationError extends Error {
    readonly errors: unknown[];
    constructor(message: string, errors: unknown[]);
}
declare function validate(record: unknown): void;

type ActorType = "ai_agent" | "automated_system" | "iot_device" | "robotic_system" | "algorithmic_trader" | "clinical_ai" | "human" | "other";
type DecisionOutcome = "ALLOWED" | "DENIED" | "GATED";
interface Actor {
    type: ActorType;
    id?: string;
    name?: string;
    version?: number | string;
}
interface Decision {
    outcome: DecisionOutcome;
    reason?: string;
    checks?: Record<string, {
        passed: boolean;
        reason?: string;
        evidence?: Record<string, unknown>;
    }>;
    latency_ms?: number;
}
interface Action {
    tool: string;
    operation: string;
    request_data?: Record<string, unknown> | null;
    response_data?: Record<string, unknown> | null;
    response_filtered?: boolean;
}
interface Change {
    entity_type: string;
    entity_id: string;
    action: string;
    actor_type?: string;
    actor_id?: string | null;
    details?: Record<string, unknown> | null;
}
interface Chain {
    previous_hash?: string | null;
    entry_hash?: string | null;
}
interface Signature {
    algorithm: "ed25519";
    public_key: string;
    key_id?: string;
    value: string;
    signed_at: string;
    message_hash?: string;
}
interface InclusionProofStep {
    hash: string;
    position: "left" | "right";
}
interface InclusionProof {
    root_hash: string;
    leaf_index_hint?: number;
    leaf_count: number;
    published_at: string;
    publication_url?: string | null;
    path: InclusionProofStep[];
}
interface Trace {
    trace_id?: string;
    span_id?: string;
    parent_span_id?: string;
}
interface DecisionRecord {
    _spec: string;
    _canonical_version: 1;
    _kind: "gateway_action" | "audit_log" | `custom_${string}`;
    id: string;
    tenant_id: string;
    created_at: string;
    actor?: Actor;
    action?: Action;
    decision?: Decision;
    change?: Change;
    chain?: Chain;
    signature?: Signature;
    inclusion_proof?: InclusionProof;
    trace?: Trace;
    extensions?: Record<string, unknown>;
    [key: string]: unknown;
}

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

declare const SPEC_URI = "https://spec.aegisys.io/record/v1.0.0/schema.json";
/** Local tenant sentinel — Lite records are single-tenant by definition. */
declare const LOCAL_TENANT = "00000000-0000-0000-0000-000000000000";
interface WitnessInit {
    /** Ledger file path. Default `.aegisys/ledger.jsonl`. */
    ledgerPath?: string;
    /** Key file path. Default `.aegisys/keys.json`. */
    keyPath?: string;
}
interface CallMeta {
    /** LLM model id, token counts, cost, latency — anything worth proving later. */
    [key: string]: unknown;
}
interface Witness {
    /** Append a signed record for one consequential action. */
    record(actor: string, action: {
        tool: string;
        operation: string;
    }, outcome: "ALLOWED" | "DENIED", meta?: CallMeta): Promise<JsonObject>;
    /** Wrap a function so every call is recorded (DENIED on throw; re-throws). */
    wrap<Args extends unknown[], Ret>(actor: string, action: {
        tool: string;
        operation: string;
    }, fn: (...args: Args) => Ret, meta?: CallMeta | ((result: Ret) => CallMeta)): (...args: Args) => Ret;
    /** Convenience wrapper for LLM calls — records model, tokens, cost, latency. */
    wrapLLM<Ret>(actor: string, model: string, fn: () => Promise<Ret>, extract?: (result: Ret) => {
        tokensIn?: number;
        tokensOut?: number;
        costUSD?: number;
    }): Promise<Ret>;
    /** Public key (base64) of the local signing key — share so others can verify. */
    publicKeyBase64(): string;
}
/** Create a Witness bound to a local ledger + keypair. */
declare function createWitness(init?: WitnessInit): Promise<Witness>;

declare const VERSION = "1.0.0";

export { type Action, type Actor, type ActorType, CANONICAL_VERSION, type CallMeta, CanonicalVersionMismatch, type Chain, type Change, type Decision, type DecisionOutcome, type DecisionRecord, EMPTY_TREE_ROOT, type Ed25519Signer, type InclusionProof, type InclusionProofStep, type JsonArray, type JsonObject, type JsonPrimitive, type JsonValue, LOCAL_TENANT, type MerkleProofStep, SCHEMA, SCHEMA_URI, SCHEMA_VERSION, type Signature, SignatureError, type Trace, VERSION, ValidationError, SPEC_URI as WITNESS_SPEC_URI, type Witness, type WitnessInit, applyMerkleProof, canonicalize, createWitness, fromBase64, fromHex, hashRecord, merkleProof, merkleRoot, sign, signerFromSeed, signerFromSeedHex, toBase64, toHex, validate, verify, verifyStrict };
