import { readFile } from "node:fs/promises";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import {
  FingerprintPersistenceError,
  type FingerprintPassageQuery, type FingerprintPassageRange, type FingerprintPassageReader,
  type FingerprintRevisionDraft,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { fingerprintFixture, historicalAmbiguityFixture } from "../../platform/sqlite/fingerprintFixture.js";

const genesis: FingerprintPassageRange = {
  bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 31,
};
const query = (passage = genesis, workCode = "CUVS"): FingerprintPassageQuery => ({ workCode, passage });
const repositories: SqliteFingerprintRepository[] = [];

beforeAll(async () => {
  await initializeSqlJs(new Uint8Array(await readFile(
    new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url),
  )));
});
afterEach(async () => {
  await Promise.all(repositories.splice(0).map((repository) => repository.dispose()));
});
async function open() {
  const repository = await SqliteFingerprintRepository.open();
  repositories.push(repository);
  return repository;
}
function draft(suffix: string, passage = genesis, workCode = "CUVS", artifactKey = suffix): FingerprintRevisionDraft {
  const fixture = fingerprintFixture(suffix);
  return {
    ...fixture, artifactKey,
    passage: {
      ...fixture.passage, ...passage,
      canonicalLabel: `${passage.bookCode}.${passage.startChapter}.${passage.startVerse}-${passage.bookCode}.${passage.endChapter}.${passage.endVerse}`,
    },
    witness: { ...fixture.witness, workCode },
    steps: fixture.steps.map((step) => ({
      ...step, sourceRange: `${passage.bookCode} ${passage.startChapter}:${step.stepOrder}`,
    })),
  };
}

describe("Passage Fingerprint application read model", () => {
  it.each(["Gen", "Num"])("projects %s Artifact, Revision, Steps and typed Resolutions", async (bookCode) => {
    const repository = await open();
    const passage = { ...genesis, bookCode };
    const saved = (await repository.appendRevision(draft(bookCode, passage))).revision;
    const result = await getFingerprintsForPassage(repository, query({ ...passage, endVerse: 1 }));
    expect(result.workCode).toBe("CUVS");
    expect(result.fingerprints).toHaveLength(1);
    const fingerprint = result.fingerprints[0]!;
    expect(fingerprint).toMatchObject({
      artifactId: saved.artifact.artifactId, artifactKey: bookCode, artifactType: "PASSAGE_FINGERPRINT",
      passage: { ...passage, canonicalLabel: saved.passage.canonicalLabel },
    });
    expect(fingerprint.revisions).toHaveLength(1);
    const revision = fingerprint.revisions[0]!;
    expect(revision).toMatchObject({
      revisionId: saved.revisionId, revisionNumber: 1, methodCode: "METHOD_B",
      witness: { witnessRefId: saved.witness.witnessRefId, workCode: "CUVS" },
      vocabulary: { snapshotId: saved.vocabulary.snapshotId },
    });
    expect(revision.steps.map((step) => step.stepOrder)).toEqual([1, 2, 3]);
    expect(revision.steps[0]!.sourceSummary).toBe(saved.steps[0]!.sourceSummary);
    expect(revision.steps[0]!.actorObservation).toBe(saved.steps[0]!.actorObservation);
    expect(revision.steps[0]!.resolutions).toEqual(saved.steps[0]!.resolutions.map((resolution) => {
      const { extension: unused, proposal, ...details } = resolution;
      return { ...details, proposalId: proposal?.proposalId ?? null };
    }));
    expect(revision.steps[0]!.resolutions.map((resolution) => resolution.fieldCode)).toEqual(["ACTION", "TARGET_ROLE"]);
    expect(revision.steps[2]!.resolutions[0]).toHaveProperty("proposalId", `proposal:synthetic:${bookCode}`);
    expect(revision).not.toHaveProperty("createdAt");
    expect(revision.steps[0]).not.toHaveProperty("extension");
    expect(revision.steps[0]).not.toHaveProperty("multiActionPressure");
    expect(fingerprint.passage).not.toHaveProperty("passageId");
    expect(revision.witness).not.toHaveProperty("contentHash");
    expect(Object.isFrozen(revision.steps[0]!.resolutions)).toBe(true);
  });

  it("returns successful empty collections for valid uncovered passages or Works", async () => {
    const repository = await open();
    await repository.appendRevision(draft("covered"));
    for (const request of [
      query({ ...genesis, startChapter: 2, endChapter: 2 }),
      query({ ...genesis, bookCode: "Ps" }), query(genesis, "ANOTHER_WORK"),
    ]) {
      expect(await getFingerprintsForPassage(repository, request)).toEqual({ ...request, fingerprints: [] });
    }
  });

  it("preserves the historical Resolution variant rather than presenting it as an ordinary modern Resolution", async () => {
    const repository = await open();
    const fixture = historicalAmbiguityFixture();
    await repository.appendHistoricalAmbiguityCompatibilityRevision(fixture.prepared, fixture.draft);
    const model = await getFingerprintsForPassage(repository, query({
      bookCode: "Luke", startChapter: 15, startVerse: 28, endChapter: 15, endVerse: 28,
    }, fixture.draft.witness.workCode));
    const resolution = model.fingerprints[0]!.revisions[0]!.steps[5]!.resolutions[0]!;
    const { proposal: unused, ...expected } = fixture.command.resolution;
    expect(resolution).toEqual(expected);
    expect(resolution).not.toHaveProperty("resolutionOutcome");
    expect(resolution).not.toHaveProperty("extension");
  });

  it("isolates each Revision by its exact witness WorkCode, not by Artifact or latest Revision", async () => {
    const repository = await open();
    const first = (await repository.appendRevision(draft("cuvs-1", genesis, "CUVS", "shared"))).revision;
    await repository.appendRevision(draft("other-2", genesis, "OTHER", "shared"));
    const third = (await repository.appendRevision(draft("cuvs-3", genesis, "CUVS", "shared"))).revision;
    await repository.appendRevision(draft("foreign-artifact", genesis, "OTHER"));
    const result = await getFingerprintsForPassage(repository, query());
    expect(result.fingerprints).toHaveLength(1);
    expect(result.fingerprints[0]!.revisions.map((revision) => revision.revisionId))
      .toEqual([first.revisionId, third.revisionId]);
    expect(result.fingerprints[0]!.revisions.map((revision) => revision.revisionNumber)).toEqual([1, 3]);
    for (const workCode of ["cuvs", " CUVS "]) {
      expect((await getFingerprintsForPassage(repository, query(genesis, workCode))).fingerprints).toEqual([]);
    }
  });

  it("orders ranges, independent Artifact keys, Revisions and Steps regardless of reader result order", async () => {
    const repository = await open();
    const z1 = (await repository.appendRevision(draft("z-1", genesis, "CUVS", "z"))).revision;
    const z2 = (await repository.appendRevision(draft("z-2", genesis, "CUVS", "z"))).revision;
    const a = (await repository.appendRevision(draft("a"))).revision;
    const earlier = (await repository.appendRevision(draft("earlier", { ...genesis, endVerse: 10 }))).revision;
    const later = (await repository.appendRevision(draft("later", {
      ...genesis, startChapter: 10, endChapter: 10,
    }))).revision;
    const supplied = [later, { ...z2, steps: [...z2.steps].reverse() }, a, earlier, z1];
    const reader: FingerprintPassageReader = {
      listRevisionsForPassage: vi.fn(async () => [...supplied]),
    };
    const request = query({ ...genesis, endChapter: 10 });
    const first = await getFingerprintsForPassage(reader, request);
    supplied.reverse();
    expect(await getFingerprintsForPassage(reader, request)).toEqual(first);
    expect(first.fingerprints.map((fingerprint) => fingerprint.artifactKey)).toEqual(["earlier", "a", "z", "later"]);
    expect(first.fingerprints[2]!.revisions.map((revision) => revision.revisionNumber)).toEqual([1, 2]);
    expect(first.fingerprints[2]!.revisions[1]!.steps.map((step) => step.stepOrder)).toEqual([1, 2, 3]);
    expect(reader.listRevisionsForPassage).toHaveBeenCalledWith(request);
  });

  it("does not mutate repository bytes, create records, or expose mutable repository/input references", async () => {
    const repository = await open();
    const saved = (await repository.appendRevision(draft("read-only"))).revision;
    const before = await repository.exportDatabase();
    const request = query({ ...genesis });
    const result = await getFingerprintsForPassage(repository, request);
    expect(result.passage).not.toBe(request.passage);
    expect(result.fingerprints[0]!.revisions[0]!.steps).not.toBe(saved.steps);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.fingerprints[0]!.revisions[0]!.steps[0])).toBe(true);
    expect(Object.isFrozen(result.fingerprints[0]!.revisions[0]!.steps[0]!.resolutions[0])).toBe(true);
    const after = await repository.exportDatabase();
    expect(Buffer.from(after).equals(Buffer.from(before))).toBe(true);
    expect(await repository.listRevisions(saved.artifact.artifactId)).toEqual([saved]);
    expect(await repository.listReviewDecisions(saved.revisionId)).toEqual([]);
  });

  it.each([
    null, { workCode: "", passage: genesis }, { workCode: " \t", passage: genesis },
    query({ ...genesis, bookCode: "Genesis" }),
    query({ ...genesis, startChapter: 0 }), query({ ...genesis, endChapter: 51 }),
    query({ ...genesis, startVerse: 0 }), query({ ...genesis, endVerse: 1.5 }),
    query({ ...genesis, startVerse: Number.MAX_SAFE_INTEGER + 1 }),
    query({ ...genesis, startVerse: 10, endVerse: 9 }),
    query({ ...genesis, startChapter: 2 }),
    { workCode: "CUVS", passage: "Gen.1.1" },
  ])("rejects malformed queries before reading persistence (%j)", async (value: unknown) => {
    const reader: FingerprintPassageReader = { listRevisionsForPassage: vi.fn(async () => []) };
    // @ts-expect-error Deliberate untyped caller input exercises runtime validation.
    await expect(getFingerprintsForPassage(reader, value)).rejects.toMatchObject({ kind: "validation" });
    expect(reader.listRevisionsForPassage).not.toHaveBeenCalled();
  });

  it.each(["disposed", "corrupt-data"] as const)("propagates %s rather than a successful empty result", async (kind) => {
    const failure = new FingerprintPersistenceError(kind, "Synthetic read failure.");
    const reader: FingerprintPassageReader = {
      listRevisionsForPassage: vi.fn(async () => { throw failure; }),
    };
    await expect(getFingerprintsForPassage(reader, query())).rejects.toBe(failure);
  });
});
