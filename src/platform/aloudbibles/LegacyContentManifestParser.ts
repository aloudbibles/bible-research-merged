import {
  validateLegacyContentIdentity,
  type LegacyContentIdentity,
} from "../../core/legacy/LegacyContentIdentity.js";

const MANIFEST_FORMAT = "AloudBiblesContentIdentity";

export type LegacyContentManifestParseResult =
  | {
      readonly valid: true;
      readonly works: ReadonlyMap<string, LegacyContentIdentity>;
    }
  | {
      readonly valid: false;
      readonly reason: string;
    };

export function parseLegacyContentManifest(
  bytes: Uint8Array,
): LegacyContentManifestParseResult {
  let value: unknown;
  try {
    const text = new TextDecoder("utf-8", {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
    value = JSON.parse(text);
  } catch (error) {
    return {
      valid: false,
      reason: `Manifest must be valid UTF-8 JSON: ${errorMessage(error)}`,
    };
  }

  if (!isRecord(value) || !hasExactKeys(value, ["format", "version", "works"])) {
    return {
      valid: false,
      reason: "Manifest must contain exactly format, version, and works.",
    };
  }
  if (value.format !== MANIFEST_FORMAT || value.version !== 1) {
    return {
      valid: false,
      reason: 'Manifest format/version must be "AloudBiblesContentIdentity"/1.',
    };
  }
  if (!isRecord(value.works)) {
    return { valid: false, reason: "Manifest works must be an object." };
  }

  const works = new Map<string, LegacyContentIdentity>();
  for (const [fileName, entry] of Object.entries(value.works)) {
    if (!isSafeFileName(fileName) || !isRecord(entry)) {
      return {
        valid: false,
        reason: `Manifest entry ${JSON.stringify(fileName)} is invalid.`,
      };
    }
    if (
      !hasExactKeys(entry, [
        "fileName",
        "byteLength",
        "hashAlgorithm",
        "sha256",
      ]) ||
      entry.fileName !== fileName ||
      !isNonNegativeInteger(entry.byteLength) ||
      entry.hashAlgorithm !== "SHA-256" ||
      typeof entry.sha256 !== "string" ||
      !/^[\da-f]{64}$/.test(entry.sha256)
    ) {
      return {
        valid: false,
        reason: `Manifest entry ${JSON.stringify(fileName)} must contain the exact content identity fields.`,
      };
    }

    const identity: LegacyContentIdentity = {
      fileName: entry.fileName,
      byteLength: entry.byteLength,
      hashAlgorithm: "SHA-256",
      sha256: entry.sha256,
    };
    const validation = validateLegacyContentIdentity(identity);
    if (!validation.valid) {
      return { valid: false, reason: validation.reason };
    }
    works.set(fileName, validation.identity);
  }

  return { valid: true, works };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  expectedKeys: readonly string[],
): boolean {
  const actual = Object.keys(value);
  return (
    actual.length === expectedKeys.length &&
    expectedKeys.every((key) => Object.hasOwn(value, key))
  );
}

function isSafeFileName(value: string): boolean {
  return (
    value.length > 0 &&
    value.trim() === value &&
    value !== "." &&
    value !== ".." &&
    !value.includes("/") &&
    !value.includes("\\")
  );
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
