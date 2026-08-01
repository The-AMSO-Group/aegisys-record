// Merkle tree — v1. See spec's merkle.md.

import { sha256 } from "@noble/hashes/sha256";
import { fromHex, toHex } from "./canonical.js";

export const EMPTY_TREE_ROOT = sha256(new Uint8Array(0));

/** Copy into a freshly-allocated ArrayBuffer-backed Uint8Array. */
function copyOf(a: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(new ArrayBuffer(a.length));
  out.set(a);
  return out;
}

export function merkleRoot(leaves: Uint8Array[]): Uint8Array {
  if (leaves.length === 0) return EMPTY_TREE_ROOT;
  let level: Uint8Array[] = leaves.map(copyOf);
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    const next: Uint8Array[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const concat = new Uint8Array(new ArrayBuffer(level[i].length + level[i + 1].length));
      concat.set(level[i], 0);
      concat.set(level[i + 1], level[i].length);
      next.push(copyOf(sha256(concat)));
    }
    level = next;
  }
  return level[0];
}

export interface MerkleProofStep {
  hash: string;
  position: "left" | "right";
}

function eq(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function merkleProof(
  leaves: Uint8Array[],
  target: Uint8Array
): MerkleProofStep[] | null {
  let idx = leaves.findIndex((l) => eq(l, target));
  if (idx < 0) return null;

  const proof: MerkleProofStep[] = [];
  let level: Uint8Array[] = leaves.map(copyOf);
  while (level.length > 1) {
    if (level.length % 2 === 1) level.push(level[level.length - 1]);
    if (idx % 2 === 0) {
      proof.push({ hash: toHex(level[idx + 1]), position: "right" });
    } else {
      proof.push({ hash: toHex(level[idx - 1]), position: "left" });
    }
    const next: Uint8Array[] = [];
    for (let i = 0; i < level.length; i += 2) {
      const concat = new Uint8Array(new ArrayBuffer(level[i].length + level[i + 1].length));
      concat.set(level[i], 0);
      concat.set(level[i + 1], level[i].length);
      next.push(copyOf(sha256(concat)));
    }
    level = next;
    idx = Math.floor(idx / 2);
  }
  return proof;
}

export function applyMerkleProof(leaf: Uint8Array, proof: MerkleProofStep[]): Uint8Array {
  let node: Uint8Array = copyOf(leaf);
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
    node = copyOf(sha256(concat));
  }
  return node;
}
