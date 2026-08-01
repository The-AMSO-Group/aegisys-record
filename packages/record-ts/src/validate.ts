// JSON Schema validation against v1.0.0.

import Ajv2020 from "ajv/dist/2020.js";
import schema from "./schema.json" with { type: "json" };

export const SCHEMA_VERSION = "1.0.0";
export const SCHEMA_URI = `https://spec.aegisys.io/record/v${SCHEMA_VERSION}/schema.json`;
export const SCHEMA = schema;

export class ValidationError extends Error {
  constructor(message: string, public readonly errors: unknown[]) {
    super(message);
  }
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const compiled = ajv.compile(schema as any);

export function validate(record: unknown): void {
  const ok = compiled(record);
  if (!ok) {
    const errs = compiled.errors ?? [];
    const msg = errs
      .map((e) => `- ${(e as { instancePath: string }).instancePath || "<root>"}: ${(e as { message: string }).message}`)
      .join("\n");
    throw new ValidationError(
      `Record does not conform to v1 schema:\n${msg}`,
      errs
    );
  }
}
