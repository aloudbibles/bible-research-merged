import type { FutureThemeChainInputV1 } from "../../src/core/futureThemeChain/FutureThemeChainInputV1.js";

export class DisposableFutureThemeChainCandidateError extends Error {
  readonly code: string;
  readonly details?: unknown;

  constructor(code: string, message: string, details?: unknown) {
    super(message);
    this.name = "DisposableFutureThemeChainCandidateError";
    this.code = code;
    this.details = details;
  }
}

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) =>
      `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function specificJson(value: unknown): string {
  return value && typeof value === "object" ? canonicalJson(value) : "{}";
}

export function fail(code: string, message: string, details?: unknown): never {
  throw new DisposableFutureThemeChainCandidateError(code, message, details);
}

export function validateDisposableRevisionScope(input: FutureThemeChainInputV1): void {
  const revisions = input.revisions ?? [input.revision];
  if (revisions.length !== 1) {
    fail("DISPOSABLE_REVISION_SCOPE_INVALID", "UNIT-D2 accepts exactly one Revision.");
  }
  if (revisions[0]?.revisionId !== input.revision.revisionId) {
    fail("DISPOSABLE_REVISION_SCOPE_INVALID", "The top-level Revision must match the sole Revision.");
  }
  if (input.revision.revisionNumber !== revisions[0]?.revisionNumber) {
    fail("DISPOSABLE_REVISION_SCOPE_INVALID", "Revision Number is inconsistent.");
  }
  if (input.revision.parentRevisionId !== null || input.revision.supersedesRevisionId !== null) {
    fail("DISPOSABLE_REVISION_SCOPE_INVALID", "One disposable Revision must have no parent or supersedes link.");
  }
  if (input.revision.publicationStatus === "PUBLISHED" || input.revision.publicationStatus === "SUPERSEDED") {
    fail("REVISION_PUBLICATION_NOT_ALLOWED", "UNIT-D2 must not create a Published or Superseded Revision.");
  }
}

