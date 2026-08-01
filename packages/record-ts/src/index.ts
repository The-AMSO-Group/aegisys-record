export {
  CANONICAL_VERSION,
  CanonicalVersionMismatch,
  canonicalize,
  hashRecord,
  toHex,
  fromHex,
  toBase64,
  fromBase64,
} from "./canonical.js";

export type { JsonArray, JsonObject, JsonPrimitive, JsonValue } from "./canonical.js";

export {
  EMPTY_TREE_ROOT,
  applyMerkleProof,
  merkleProof,
  merkleRoot,
} from "./merkle.js";
export type { MerkleProofStep } from "./merkle.js";

export {
  SignatureError,
  sign,
  signerFromSeed,
  signerFromSeedHex,
  verify,
  verifyStrict,
} from "./signing.js";
export type { Ed25519Signer } from "./signing.js";

export {
  SCHEMA,
  SCHEMA_URI,
  SCHEMA_VERSION,
  ValidationError,
  validate,
} from "./validate.js";

export type * from "./types.js";

export {
  createWitness,
  LOCAL_TENANT,
  SPEC_URI as WITNESS_SPEC_URI,
} from "./witness.js";
export type { CallMeta, Witness, WitnessInit } from "./witness.js";

export const VERSION = "1.0.0";
