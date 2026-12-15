import {
  FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_FORMAT_V1,
  FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_VERSION_V1,
  FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1,
  FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY,
  type FutureThemeChainPublicationReceiptIssue,
  type FutureThemeChainPublicationReceiptValidationResult,
  type FutureThemeChainPublicationReceiptV1,
  type FutureThemeChainProductManifestV1,
} from "./FutureThemeChainPublicationReceiptV1.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
} from "../futureThemeChainProductSchema/FutureThemeChainProductSchemaV1.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const FORMULA_IDS = new Set([
  "formula-translation-n-plus-644",
  "formula-translation-n-plus-737",
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateFutureThemeChainPublicationReceiptV1(
  value: unknown,
): FutureThemeChainPublicationReceiptValidationResult {
  const issues: FutureThemeChainPublicationReceiptIssue[] = [];
  const add = (code: FutureThemeChainPublicationReceiptIssue["code"], message: string, path: string): void => {
    issues.push(Object.freeze({ code, message, path }));
  };
  if (!isObject(value)) {
    add("RECEIPT_FORMAT_INVALID", "Receipt must be an object.", "$");
    return { valid: false, issues: Object.freeze(issues) };
  }
  if (value.receiptFormat !== FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_FORMAT_V1) {
    add("RECEIPT_FORMAT_INVALID", "Receipt format is invalid.", "receiptFormat");
  }
  if (value.receiptVersion !== FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_VERSION_V1) {
    add("RECEIPT_VERSION_INVALID", "Receipt version must be 1.", "receiptVersion");
  }
  for (const [field, code] of [
    ["receiptId", "RECEIPT_IDENTITY_INVALID"],
    ["publicationId", "PUBLICATION_MISMATCH"],
    ["datasetId", "DATASET_MISMATCH"],
    ["revisionId", "REVISION_MISMATCH"],
    ["sourceIdentity", "SOURCE_MISMATCH"],
  ] as const) {
    if (!isNonEmpty(value[field])) add(code, `${field} must be non-empty.`, field);
  }
  if (!isNonEmpty(value.issuerIdentity) ||
      value.issuerIdentity !== FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY) {
    add("ISSUER_NOT_SYNTHETIC", "Issuer must be explicitly SYNTHETIC_ONLY.", "issuerIdentity");
  }
  if (!isNonEmpty(value.formulaId) || !FORMULA_IDS.has(value.formulaId as string)) {
    add("FORMULA_MISMATCH", "Formula must be n+644 or n+737.", "formulaId");
  }
  if (value.formulaExpression !== undefined) {
    const expectedExpression =
      value.formulaId === "formula-translation-n-plus-644" ? "n+644" :
      value.formulaId === "formula-translation-n-plus-737" ? "n+737" :
      null;
    if (value.formulaExpression !== expectedExpression) {
      add("FORMULA_MISMATCH", "formulaExpression conflicts with formulaId.", "formulaExpression");
    }
  }
  if (!Number.isSafeInteger(value.revisionNumber) || (value.revisionNumber as number) <= 0) {
    add("REVISION_MISMATCH", "revisionNumber must be a positive safe integer.", "revisionNumber");
  }
  if (value.parentRevisionId !== null && !isNonEmpty(value.parentRevisionId)) {
    add("REVISION_MISMATCH", "parentRevisionId must be null or non-empty.", "parentRevisionId");
  }
  if (value.supersedesRevisionId !== null && !isNonEmpty(value.supersedesRevisionId)) {
    add("REVISION_MISMATCH", "supersedesRevisionId must be null or non-empty.", "supersedesRevisionId");
  }
  for (const field of ["preparedContentSha256", "manifestSha256", "sqliteSha256"] as const) {
    if (typeof value[field] !== "string" || !SHA256_PATTERN.test(value[field])) {
      add("HASH_MISMATCH", `${field} must be a lowercase SHA-256 hash.`, field);
    }
  }
  for (const field of ["manifestByteLength", "sqliteByteLength"] as const) {
    if (!Number.isSafeInteger(value[field]) || (value[field] as number) < 0) {
      add("BYTE_LENGTH_MISMATCH", `${field} must be a non-negative safe integer.`, field);
    }
  }
  if (value.schemaVersion !== FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION ||
      value.applicationId !== FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID ||
      value.userVersion !== FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION) {
    add("SCHEMA_MISMATCH", "Receipt schema identity is incorrect.", "schemaVersion");
  }
  if (value.publicationStatus !== "PUBLISHED") {
    add("PUBLICATION_STATUS_INVALID", "Synthetic Receipt status must be PUBLISHED.", "publicationStatus");
  }
  if (value.publicationEvidenceMethod !== FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1) {
    add("EVIDENCE_METHOD_INVALID", "Receipt evidence method is not isolated SQL.js verification.", "publicationEvidenceMethod");
  }
  if (!isNonEmpty(value.publishedAt)) {
    add("RECEIPT_IDENTITY_INVALID", "publishedAt must be non-empty.", "publishedAt");
  }
  if (issues.length !== 0) return { valid: false, issues: Object.freeze(issues) };
  return { valid: true, issues: Object.freeze([]) };
}

export function validateFutureThemeChainProductManifestV1(
  value: unknown,
  receipt: FutureThemeChainPublicationReceiptV1,
): FutureThemeChainPublicationReceiptValidationResult {
  const issues: FutureThemeChainPublicationReceiptIssue[] = [];
  const add = (code: FutureThemeChainPublicationReceiptIssue["code"], message: string, path: string): void => {
    issues.push(Object.freeze({ code, message, path }));
  };
  if (!isObject(value) ||
      value.manifestFormat !== "BRMFutureThemeChainProductManifest" ||
      value.manifestVersion !== 1) {
    add("RECEIPT_FORMAT_INVALID", "Product Manifest format or version is invalid.", "manifestFormat");
  } else {
    const manifest = value as unknown as FutureThemeChainProductManifestV1;
    if (manifest.publicationId !== receipt.publicationId) add("PUBLICATION_MISMATCH", "Manifest publication identity differs.", "publicationId");
    if (manifest.formulaId !== receipt.formulaId) add("FORMULA_MISMATCH", "Manifest formula identity differs.", "formulaId");
    if (manifest.datasetId !== receipt.datasetId) add("DATASET_MISMATCH", "Manifest dataset identity differs.", "datasetId");
    if (manifest.revisionId !== receipt.revisionId) add("REVISION_MISMATCH", "Manifest revision identity differs.", "revisionId");
    if (manifest.revisionNumber !== receipt.revisionNumber) add("REVISION_MISMATCH", "Manifest revision number differs.", "revisionNumber");
    if (manifest.parentRevisionId !== receipt.parentRevisionId) add("REVISION_MISMATCH", "Manifest parent revision differs.", "parentRevisionId");
    if (manifest.supersedesRevisionId !== receipt.supersedesRevisionId) add("REVISION_MISMATCH", "Manifest supersedes revision differs.", "supersedesRevisionId");
    if (manifest.sourceIdentity !== receipt.sourceIdentity) add("SOURCE_MISMATCH", "Manifest source identity differs.", "sourceIdentity");
    if (manifest.preparedContentSha256 !== receipt.preparedContentSha256) add("HASH_MISMATCH", "Manifest prepared-content hash differs.", "preparedContentSha256");
    if (manifest.sqliteSha256 !== receipt.sqliteSha256) add("HASH_MISMATCH", "Manifest SQLite hash differs.", "sqliteSha256");
    if (manifest.sqliteByteLength !== receipt.sqliteByteLength) add("BYTE_LENGTH_MISMATCH", "Manifest SQLite byte length differs.", "sqliteByteLength");
    if (manifest.schemaVersion !== receipt.schemaVersion ||
        manifest.applicationId !== receipt.applicationId ||
        manifest.userVersion !== receipt.userVersion) {
      add("SCHEMA_MISMATCH", "Manifest schema identity differs.", "schemaVersion");
    }
    if (manifest.publicationStatus !== "PUBLISHED") add("PUBLICATION_STATUS_INVALID", "Manifest must be PUBLISHED.", "publicationStatus");
    if (manifest.publishedAt !== receipt.publishedAt) add("RECEIPT_IDENTITY_INVALID", "Manifest publication time differs.", "publishedAt");
  }
  if (issues.length !== 0) return { valid: false, issues: Object.freeze(issues) };
  return { valid: true, issues: Object.freeze([]) };
}
