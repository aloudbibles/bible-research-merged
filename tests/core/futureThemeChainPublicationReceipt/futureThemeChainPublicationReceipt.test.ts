import { describe, expect, it } from "vitest";
import {
  FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_FORMAT_V1,
  FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1,
  FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY,
  validateFutureThemeChainPublicationReceiptV1,
} from "../../../src/core/futureThemeChainPublicationReceipt/index.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
} from "../../../src/core/futureThemeChainProductSchema/index.js";
import {
  validateFutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/index.js";

function receipt(overrides: Record<string, unknown> = {}) {
  return {
    receiptFormat: FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_FORMAT_V1,
    receiptVersion: 1,
    receiptId: "receipt:synthetic:publication-1",
    issuerIdentity: FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY,
    publicationId: "publication-1",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset-1",
    revisionId: "revision-1",
    revisionNumber: 1,
    parentRevisionId: null,
    supersedesRevisionId: null,
    sourceIdentity: "synthetic://source-1",
    preparedContentSha256: "a".repeat(64),
    manifestSha256: "b".repeat(64),
    sqliteSha256: "c".repeat(64),
    manifestByteLength: 100,
    sqliteByteLength: 200,
    schemaVersion: FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
    applicationId: FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
    userVersion: FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
    publicationStatus: "PUBLISHED",
    publicationEvidenceMethod: FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1,
    publishedAt: "1970-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("Future Theme Chain synthetic Publication Receipt V1", () => {
  it("accepts n+644 synthetic receipt", () => {
    expect(validateFutureThemeChainPublicationReceiptV1(receipt())).toMatchObject({ valid: true });
  });

  it("accepts n+737 synthetic receipt", () => {
    const n737 = receipt({ formulaId: "formula-translation-n-plus-737" });
    expect(validateFutureThemeChainPublicationReceiptV1(n737)).toMatchObject({ valid: true });
  });

  it("rejects formulaExpression conflicting with formulaId", () => {
    const result = validateFutureThemeChainPublicationReceiptV1(receipt({
      formulaExpression: "n+737",
    }));
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.map((issue) => issue.code)).toContain("FORMULA_MISMATCH");
  });

  it("rejects n+755 formula IDs", () => {
    const result = validateFutureThemeChainPublicationReceiptV1(receipt({
      formulaId: "formula-translation-n-plus-755",
    }));
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.map((issue) => issue.code)).toContain("FORMULA_MISMATCH");
  });

  it("rejects malformed hash claims", () => {
    const result = validateFutureThemeChainPublicationReceiptV1(receipt({
      sqliteSha256: "NOT-A-SHA",
    }));
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.map((issue) => issue.code)).toContain("HASH_MISMATCH");
  });

  it("rejects wrong schema identity", () => {
    const result = validateFutureThemeChainPublicationReceiptV1(receipt({
      applicationId: 0x42544432,
      userVersion: 2,
    }));
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.issues.map((issue) => issue.code)).toContain("SCHEMA_MISMATCH");
  });

  it("keeps synthetic issuer and evidence authority isolated", () => {
    for (const overrides of [
      { issuerIdentity: "REAL_AUTHORITY" },
      { publicationEvidenceMethod: "CALLER_ASSERTION" },
      { publicationStatus: "DRAFT" },
    ]) {
      expect(validateFutureThemeChainPublicationReceiptV1(receipt(overrides)).valid).toBe(false);
    }
  });

  it("rejects both notes and datasetNotes before normalization", () => {
    const result = validateFutureThemeChainInputV1({
      format: "BRMFutureThemeChainInput",
      version: 1,
      formula: { id: "formula-translation-n-plus-644", expression: "n+644" },
      dataset: { datasetId: "dataset-1", datasetCode: "DS1", title: "Dataset" },
      revision: { revisionId: "revision-1", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null },
      members: [],
      chapters: [],
      notes: [],
      datasetNotes: [],
    });
    expect(result.valid).toBe(false);
  });
});
