import { describe, expect, it } from "vitest";
import {
  readFutureThemeChainSnapshot,
  type FutureThemeChainReaderRequest,
  type FutureThemeChainSnapshotProvider,
  type FutureThemeChainSnapshotProviderOutcome,
  type FutureThemeChainSnapshotReceipt,
} from "../../../src/application/futureThemeChainReader/index.js";
import type { FutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import type { FutureThemeChainPublicationManifestV1 } from "../../../src/core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";

const SQLITE_SHA = "a".repeat(64);
const MANIFEST_SHA = "b".repeat(64);

function payload(): FutureThemeChainInputV1 {
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "Synthetic Reader Formula",
      summary: "Test-only snapshot payload",
    },
    dataset: {
      datasetId: "dataset:reader-synthetic",
      datasetCode: "READER_SYNTHETIC",
      title: "Synthetic Reader Dataset",
    },
    revision: {
      revisionId: "revision:reader-synthetic:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Test-only Published receipt",
    },
    revisions: [{
      revisionId: "revision:reader-synthetic:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
    }],
    members: [{
      memberId: "member:reader-synthetic",
      memberKey: "READER_TEST",
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Synthetic Genesis",
      startChapter: 1,
      endChapter: 1,
      canonicalOrder: 1,
      parentDatasetId: "dataset:reader-synthetic",
    }],
    chapterMembers: [{
      chapterMemberId: "chapter-member:reader-synthetic",
      chapterThemeId: "chapter:reader-synthetic",
      memberId: "member:reader-synthetic",
      chapterNumber: 1,
      summary: "Synthetic chapter summary",
      actionChain: null,
    }],
    chapters: [{
      chapterThemeId: "chapter:reader-synthetic",
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Synthetic Reader Chapter",
      themeShortLabel: "Reader",
      commonQuestion: "Synthetic Reader question",
      compactQuestion: null,
      boundaryCounterevidence: null,
      researchStatus: "DRAFT",
      researchConfidence: "UNCLASSIFIED",
      displayOrder: 1,
    }],
    steps: [{
      themeStepId: "step:reader-synthetic",
      chapterThemeId: "chapter:reader-synthetic",
      stepNo: 1,
      focus: "Synthetic Reader focus",
      correspondence: "Synthetic Reader correspondence",
      displayOrder: 1,
    }],
    stepMembers: [{
      stepMemberId: "step-member:reader-synthetic",
      stepThemeId: "step:reader-synthetic",
      memberId: "member:reader-synthetic",
      sourceReference: "Genesis 1",
      observation: "Synthetic Reader observation",
      referenceKind: "WHOLE_CHAPTER",
      anchors: [{
        anchorId: "anchor:reader-synthetic",
        anchorOrder: 1,
        workCode: "SYNTHETIC",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: null,
        endChapter: 1,
        endVerse: null,
        sourceReference: "Genesis 1",
        parentStepMemberId: "step-member:reader-synthetic",
      }],
    }],
    anchors: [],
    transitions: [],
    notes: [],
  };
}

function manifest(
  overrides: Partial<FutureThemeChainPublicationManifestV1> = {},
): FutureThemeChainPublicationManifestV1 {
  return {
    manifestVersion: 1,
    publicationId: "publication:reader-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:reader-synthetic",
    revisionId: "revision:reader-synthetic:1",
    schemaVersion: 1,
    sqliteSha256: SQLITE_SHA,
    sourceIdentity: "synthetic:test-only-reader",
    createdAt: "2026-12-15T00:00:00Z",
    publicationStatus: "PUBLISHED",
    ...overrides,
  };
}

function snapshot(
  overrides: Partial<FutureThemeChainSnapshotReceipt["identity"]> = {},
  sourceClass: FutureThemeChainSnapshotReceipt["sourceClass"] = "TEST_SYNTHETIC",
): FutureThemeChainSnapshotReceipt {
  return {
    sourceClass,
    identity: {
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:reader-synthetic",
      revisionId: "revision:reader-synthetic:1",
      revisionNumber: 1,
      publicationId: "publication:reader-synthetic",
      sourceIdentity: "synthetic:test-only-reader",
      schemaVersion: 1,
      manifestSha256: MANIFEST_SHA,
      sqliteSha256: SQLITE_SHA,
      publicationStatus: "PUBLISHED",
      ...overrides,
    },
    manifest: manifest(),
    payload: payload(),
    manifestByteLength: 512,
    sqliteByteLength: 4096,
  };
}

function request(
  overrides: Partial<FutureThemeChainReaderRequest> = {},
): FutureThemeChainReaderRequest {
  return {
    kind: "EXACT_REVISION",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:reader-synthetic",
    revisionId: "revision:reader-synthetic:1",
    publicationId: "publication:reader-synthetic",
    ...overrides,
  };
}

class SyntheticSnapshotProvider implements FutureThemeChainSnapshotProvider {
  readCount = 0;

  constructor(
    private readonly outcome: FutureThemeChainSnapshotProviderOutcome,
  ) {}

  async readSnapshot(): Promise<FutureThemeChainSnapshotProviderOutcome> {
    this.readCount += 1;
    return this.outcome;
  }
}

describe("Future Theme Chain U5.1-A Reader boundary", () => {
  it("CASE-U5.1-A01 returns a frozen READY result for an exact synthetic snapshot", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot(),
    });
    const first = await readFutureThemeChainSnapshot(provider, request());
    const second = await readFutureThemeChainSnapshot(provider, request());

    expect(first.status).toBe("READY");
    expect(second.status).toBe("READY");
    expect(second).toEqual(first);
    expect(provider.readCount).toBe(2);
    if (first.status !== "READY") throw new Error("Expected READY.");
    expect(first.snapshot.sourceClass).toBe("TEST_SYNTHETIC");
    expect(first.snapshot.identity.publicationId).toBe("publication:reader-synthetic");
    expect(first.presentation.entryContext).toEqual(expect.objectContaining({
      kind: "FUTURE_THEME_CHAIN",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:reader-synthetic",
      revisionId: "revision:reader-synthetic:1",
      identityStatus: "UNVERIFIED_SOURCE_DATA",
    }));
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.presentation)).toBe(true);
  });

  it("CASE-U5.1-A02 synthetic trust cannot claim verified or synthetic presentation identity", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot(),
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    if (result.status !== "READY") throw new Error("Expected READY.");

    expect(result.presentation.entryContext).toEqual(expect.objectContaining({
      identityStatus: "UNVERIFIED_SOURCE_DATA",
    }));
    expect(JSON.stringify(result.presentation)).not.toContain('"identityStatus":"VERIFIED_SOURCE_DATA"');
    expect(JSON.stringify(result.presentation)).not.toContain('"identityStatus":"SYNTHETIC_TEST_DATA"');
  });

  it("CASE-U5.1-A03 reuses UNIT-C validation and normalization and projects the existing Presentation", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot(),
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    if (result.status !== "READY") throw new Error("Expected READY.");

    expect(result.input.formula.expression).toBe("n+644");
    expect(result.input.revision.revisionId).toBe("revision:reader-synthetic:1");
    expect(result.presentation.sourceKind).toBe("FUTURE_THEME_CHAIN");
    expect(result.presentation.navigationItems).toHaveLength(1);
  });

  it("CASE-U5.1-A04 rejects n+755 as an invalid Reader request", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot(),
    });
    const result = await readFutureThemeChainSnapshot(provider, {
      kind: "EXACT_REVISION",
      formulaId: "formula-translation-n-plus-755",
      datasetId: "dataset:reader-synthetic",
      revisionId: "revision:reader-synthetic:1",
      publicationId: "publication:reader-synthetic",
    });
    expect(result).toEqual(expect.objectContaining({
      status: "INVALID_REQUEST",
      code: "INVALID_REQUEST",
    }));
  });

  it("CASE-U5.1-A05 rejects a snapshot whose identities differ from the exact request", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot({ revisionId: "revision:other" }),
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result).toEqual(expect.objectContaining({
      status: "IDENTITY_CONFLICT",
      code: "IDENTITY_CONFLICT",
    }));
  });

  it("CASE-U5.1-A06 rejects mixed Manifest and SQLite hash claims", async () => {
    const current = snapshot();
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: {
        ...current,
        manifest: manifest({ sqliteSha256: "c".repeat(64) }),
      },
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result).toEqual(expect.objectContaining({
      status: "HASH_MISMATCH",
      code: "HASH_MISMATCH",
    }));
  });

  it("CASE-U5.1-A07 rejects malformed or DRAFT Manifest publication evidence", async () => {
    const current = snapshot();
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: {
        ...current,
        manifest: manifest({ publicationStatus: "DRAFT" }),
      },
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result).toEqual(expect.objectContaining({
      status: "INVALID_MANIFEST",
      code: "INVALID_MANIFEST",
    }));
  });

  it("CASE-U5.1-A08 rejects DRAFT Revision payload without fallback", async () => {
    const current = snapshot();
    const draftPayload = payload();
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: {
        ...current,
        payload: {
          ...draftPayload,
          revision: { ...draftPayload.revision, publicationStatus: "DRAFT" },
          revisions: draftPayload.revisions?.map((revision) => ({
            ...revision,
            publicationStatus: "DRAFT",
          })),
        },
      },
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result.status).toBe("IDENTITY_CONFLICT");
  });

  it("CASE-U5.1-A09 rejects UNIT-C-invalid snapshot payloads as CORRUPT_SNAPSHOT", async () => {
    const current = snapshot();
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: {
        ...current,
        payload: { ...payload(), format: "wrong-format" },
      },
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    expect(result).toEqual(expect.objectContaining({
      status: "CORRUPT_SNAPSHOT",
      code: "CORRUPT_SNAPSHOT",
    }));
  });

  it("CASE-U5.1-A10 preserves NOT_FOUND and SOURCE_UNAVAILABLE as separate structured failures", async () => {
    const missing = new SyntheticSnapshotProvider({ status: "NOT_FOUND" });
    const unavailable = new SyntheticSnapshotProvider({ status: "SOURCE_UNAVAILABLE" });

    expect(await readFutureThemeChainSnapshot(missing, request())).toEqual(expect.objectContaining({
      status: "NOT_FOUND",
    }));
    expect(await readFutureThemeChainSnapshot(unavailable, request())).toEqual(expect.objectContaining({
      status: "SOURCE_UNAVAILABLE",
    }));
  });

  it("CASE-U5.1-A11 returns MANIFEST hash claims and exact identity in READY", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot(),
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    if (result.status !== "READY") throw new Error("Expected READY.");

    expect(result.snapshot.identity).toEqual(expect.objectContaining({
      manifestSha256: MANIFEST_SHA,
      sqliteSha256: SQLITE_SHA,
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:reader-synthetic",
      revisionId: "revision:reader-synthetic:1",
      publicationId: "publication:reader-synthetic",
    }));
  });

  it("CASE-U5.1-A12 does not mutate snapshot receipt or synthetic provider state", async () => {
    const current = snapshot();
    const before = JSON.stringify(current);
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: current,
    });
    await readFutureThemeChainSnapshot(provider, request());
    expect(JSON.stringify(current)).toBe(before);
  });

  it("CASE-U5.1-B01 does not freeze or mutate Provider-owned snapshot identity objects", async () => {
    const current = snapshot();
    const identityBefore = JSON.stringify(current.identity);
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: current,
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    if (result.status !== "READY") throw new Error("Expected READY.");

    expect(Object.isFrozen(current.identity)).toBe(false);
    expect(Object.isFrozen(current)).toBe(false);
    expect(JSON.stringify(current.identity)).toBe(identityBefore);
    expect(result.snapshot.identity).not.toBe(current.identity);
  });

  it("CASE-U5.1-B02 returns deeply immutable Reader output without freezing Provider payloads", async () => {
    const current = snapshot();
    const payloadBefore = JSON.stringify(current.payload);
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: current,
    });
    const result = await readFutureThemeChainSnapshot(provider, request());
    if (result.status !== "READY") throw new Error("Expected READY.");

    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.snapshot)).toBe(true);
    expect(Object.isFrozen(result.snapshot.identity)).toBe(true);
    expect(Object.isFrozen(result.input)).toBe(true);
    expect(Object.isFrozen(result.input.formula)).toBe(true);
    expect(Object.isFrozen(result.presentation)).toBe(true);
    expect(Object.isFrozen(result.presentation.entryContext)).toBe(true);
    expect(Object.isFrozen(current.payload)).toBe(false);
    expect(JSON.stringify(current.payload)).toBe(payloadBefore);
  });

  it("CASE-U5.1-B03 rejects PUBLISHED_RECEIPT as non-independent Provider-only evidence", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot({}, "PUBLISHED_RECEIPT"),
    });
    const result = await readFutureThemeChainSnapshot(provider, request());

    expect(result).toEqual(expect.objectContaining({
      status: "MANUAL_INTERVENTION",
      code: "MANUAL_INTERVENTION",
    }));
  });

  it("CASE-U5.1-B04 rejects malformed SNAPSHOT receipts with a structured failure", async () => {
    const malformed = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: null as unknown as FutureThemeChainSnapshotReceipt,
    });
    const result = await readFutureThemeChainSnapshot(malformed, request());

    expect(result).toEqual(expect.objectContaining({
      status: "CORRUPT_SNAPSHOT",
      code: "CORRUPT_SNAPSHOT",
    }));
  });

  it("CASE-U5.1-B05 rejects malformed Provider outcomes with a structured failure", async () => {
    const malformed = new SyntheticSnapshotProvider(
      null as unknown as FutureThemeChainSnapshotProviderOutcome,
    );
    const result = await readFutureThemeChainSnapshot(malformed, request());

    expect(result).toEqual(expect.objectContaining({
      status: "SOURCE_UNAVAILABLE",
      code: "SOURCE_UNAVAILABLE",
    }));
  });

  it("CASE-U5.1-B06 rejects Option C mutually present notes and datasetNotes", async () => {
    const current = snapshot();
    const currentPayload = payload();
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: {
        ...current,
        payload: {
          ...currentPayload,
          notes: [{
            noteId: "note:canonical",
            chapterThemeId: null,
            noteType: "DATASET",
            title: "Canonical",
            content: "Canonical note",
            displayOrder: 1,
            noteSpecific: null,
          }],
          datasetNotes: [{
            noteId: "note:alias",
            chapterThemeId: null,
            noteType: "DATASET",
            title: "Alias",
            content: "Alias note",
            displayOrder: 2,
            noteSpecific: null,
          }],
        },
      },
    });
    const result = await readFutureThemeChainSnapshot(provider, request());

    expect(result).toEqual(expect.objectContaining({
      status: "CORRUPT_SNAPSHOT",
      code: "CORRUPT_SNAPSHOT",
    }));
  });

  it("CASE-U5.1-B07 does not retry or fall back after exact identity mismatch", async () => {
    const provider = new SyntheticSnapshotProvider({
      status: "SNAPSHOT",
      snapshot: snapshot({ publicationId: "publication:other" }),
    });
    await readFutureThemeChainSnapshot(provider, request());

    expect(provider.readCount).toBe(1);
  });
});
