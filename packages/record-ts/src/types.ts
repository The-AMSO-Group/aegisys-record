// Typed mirrors of the v1.0.0 schema. Optional; the core API uses plain objects.

export type ActorType =
  | "ai_agent"
  | "automated_system"
  | "iot_device"
  | "robotic_system"
  | "algorithmic_trader"
  | "clinical_ai"
  | "human"
  | "other";

export type DecisionOutcome = "ALLOWED" | "DENIED" | "GATED";

export interface Actor {
  type: ActorType;
  id?: string;
  name?: string;
  version?: number | string;
}

export interface Decision {
  outcome: DecisionOutcome;
  reason?: string;
  checks?: Record<string, { passed: boolean; reason?: string; evidence?: Record<string, unknown> }>;
  latency_ms?: number;
}

export interface Action {
  tool: string;
  operation: string;
  request_data?: Record<string, unknown> | null;
  response_data?: Record<string, unknown> | null;
  response_filtered?: boolean;
}

export interface Change {
  entity_type: string;
  entity_id: string;
  action: string;
  actor_type?: string;
  actor_id?: string | null;
  details?: Record<string, unknown> | null;
}

export interface Chain {
  previous_hash?: string | null;
  entry_hash?: string | null;
}

export interface Signature {
  algorithm: "ed25519";
  public_key: string;
  key_id?: string;
  value: string;
  signed_at: string;
  message_hash?: string;
}

export interface InclusionProofStep {
  hash: string;
  position: "left" | "right";
}

export interface InclusionProof {
  root_hash: string;
  leaf_index_hint?: number;
  leaf_count: number;
  published_at: string;
  publication_url?: string | null;
  path: InclusionProofStep[];
}

export interface Trace {
  trace_id?: string;
  span_id?: string;
  parent_span_id?: string;
}

export interface DecisionRecord {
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
