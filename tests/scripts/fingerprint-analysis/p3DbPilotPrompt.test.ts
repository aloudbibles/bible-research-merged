import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  generateP3ModelPrompt,
  extractP3ResultContext,
  P3_BASE_INPUT_FILES,
  P3_HASH_FILE_NAME,
  P3_PROMPT_FILE_NAME,
} from "../../../scripts/fingerprint-analysis/p3DbPilotPrompt.js";

const proof = {
  format: "BRMP3DatabaseReadOnlyProof",
  version: 1,
  databases: [
    {
      fileName: "assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite",
      byteLengthBefore: 100,
      byteLengthAfter: 100,
      mtimeMsBefore: 1,
      mtimeMsAfter: 2,
      sha256Before: "a".repeat(64),
      sha256After: "a".repeat(64),
      bytesUnchanged: true,
      hashUnchanged: true,
    },
    {
      fileName: "local-input/bible/bibles.sqlite",
      byteLengthBefore: 200,
      byteLengthAfter: 200,
      mtimeMsBefore: 3,
      mtimeMsAfter: 4,
      sha256Before: "b".repeat(64),
      sha256After: "b".repeat(64),
      bytesUnchanged: true,
      hashUnchanged: true,
    },
  ],
  result: "PASS",
};

function stableJson(value: unknown): Uint8Array {
  const normalize = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(normalize);
    if (entry && typeof entry === "object") {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(entry).sort()) {
        sorted[key] = normalize((entry as Record<string, unknown>)[key]);
      }
      return sorted;
    }
    return entry;
  };
  return new TextEncoder().encode(`${JSON.stringify(normalize(value), null, 2)}\n`);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function makeInputs(): Record<string, Uint8Array> {
  const manifest = {
    runId: "p3-gca-db-v1",
    workCode: "KJV",
    chapterA: { bookCode: "Ezek", chapter: 12, absoluteChapter: 814 },
    chapterB: { bookCode: "2Thess", chapter: 2, absoluteChapter: 1118 },
    mapping: {
      formula: "(1932-n)%1189",
      inputAbsoluteChapter: 814,
      expectedMappedChapter: 1118,
      resultZeroPolicy: "MAP_ZERO_TO_1189",
    },
    protocolVersion: "V3.1+P2-C01-C06-PATCH-01",
    modelRequested: "GPT 6 Luna",
    modelActual: "MUST_BE_RECORDED_BY_RUNNER",
    mode: "READ_ONLY_BOUNDED_PILOT",
    revisionSelection: {
      strategy: "SINGLE_OR_EXPLICIT_ID",
      chapterARevisionId: null,
      chapterBRevisionId: null,
    },
    selectedRevisionIds: {
      chapterA: "revision-a",
      chapterB: "revision-b",
    },
  };
  const makeFingerprint = (
    bookCode: "Ezek" | "2Thess",
    chapter: 12 | 2,
    absoluteChapter: number,
    revisionId: string,
    stepPrefix: string,
  ) => ({
    identity: { workCode: "KJV", bookCode, chapter, absoluteChapter },
    passage: { canonicalLabel: `${bookCode}.${chapter}` },
    witness: { workCode: "KJV", languageCode: "en", sourceVersion: null, contentHash: null },
    artifacts: [{
      artifactId: `${revisionId}-artifact`,
      revisions: [{
        revisionId,
        revisionNumber: 1,
        steps: [
          { stepId: `${stepPrefix}1`, stepOrder: 1, sourceRange: `${bookCode} ${chapter}:1`, summary: "first step" },
          { stepId: `${stepPrefix}2`, stepOrder: 2, sourceRange: `${bookCode} ${chapter}:2`, summary: "second step" },
        ],
      }],
    }],
  });
  const payloads: Record<string, unknown> = {
    "chapter-a-fingerprint.json": makeFingerprint("Ezek", 12, 814, "revision-a", "A"),
    "chapter-b-fingerprint.json": makeFingerprint("2Thess", 2, 1118, "revision-b", "B"),
    "chapter-a-kjv.json": {
      bookCode: "Ezek",
      chapter: 12,
      verses: [{ verse: 1, text: "Chapter A synthetic text." }, { verse: 2, text: "Second A verse." }],
    },
    "chapter-b-kjv.json": {
      bookCode: "2Thess",
      chapter: 2,
      verses: [{ verse: 1, text: "Chapter B synthetic text." }, { verse: 2, text: "Second B verse." }],
    },
    "run-manifest.normalized.json": manifest,
  };
  const files: Record<string, Uint8Array> = {};
  for (const name of P3_BASE_INPUT_FILES) files[name] = stableJson(payloads[name]);
  files[P3_HASH_FILE_NAME] = stableJson({
    algorithm: "SHA-256",
    files: P3_BASE_INPUT_FILES.map((fileName) => ({
      fileName,
      byteLength: files[fileName]!.byteLength,
      sha256: sha256(files[fileName]!),
    })),
  });
  return files;
}

function refreshHashFor(files: Record<string, Uint8Array>, fileName: string): void {
  const previous = JSON.parse(new TextDecoder().decode(files[P3_HASH_FILE_NAME]!)) as {
    algorithm: string;
    files: { fileName: string; byteLength: number; sha256: string }[];
  };
  previous.files = previous.files.map((entry) => entry.fileName === fileName ? {
    fileName,
    byteLength: files[fileName]!.byteLength,
    sha256: sha256(files[fileName]!),
  } : entry);
  files[P3_HASH_FILE_NAME] = stableJson(previous);
}

describe("P3 deterministic model prompt", () => {
  it("generates stable prompt bytes, embeds the supplied data, and hashes the prompt", () => {
    const files = makeInputs();
    const entries = Object.keys(files);
    const first = generateP3ModelPrompt(files, proof, entries);
    const second = generateP3ModelPrompt(files, proof, entries);

    expect(first.prompt).toEqual(second.prompt);
    expect(first.inputHashes).toEqual(second.inputHashes);
    expect(first.hashes[P3_PROMPT_FILE_NAME]).toBe(sha256(first.prompt));
    const hashManifest = JSON.parse(new TextDecoder().decode(first.inputHashes)) as {
      files: { fileName: string; byteLength: number; sha256: string }[];
    };
    expect(hashManifest.files).toContainEqual({
      fileName: P3_PROMPT_FILE_NAME,
      byteLength: first.prompt.byteLength,
      sha256: sha256(first.prompt),
    });

    const prompt = new TextDecoder().decode(first.prompt);
    for (const heading of [
      "## 1. Execution identity",
      "## 20. Stop statuses",
      "Chapter A synthetic text.",
      "Chapter B synthetic text.",
      "A1",
      "B2",
    ]) {
      expect(prompt).toContain(heading);
    }
    expect(prompt).not.toMatch(/[A-Za-z]:\\/u);
    expect(prompt).not.toMatch(/(?:\/Users\/|\/home\/|\\Users\\)/u);
    expect(prompt).not.toMatch(/\d{4}-\d\d-\d\dT\d\d:\d\d/u);
  });

  it("regenerates byte-identically after recording the prompt hash and changes when one input changes", () => {
    const firstInputs = makeInputs();
    const first = generateP3ModelPrompt(firstInputs, proof, Object.keys(firstInputs));
    const persisted: Record<string, Uint8Array> = {
      ...firstInputs,
      [P3_PROMPT_FILE_NAME]: first.prompt,
      [P3_HASH_FILE_NAME]: first.inputHashes,
    };
    const rerun = generateP3ModelPrompt(persisted, proof, Object.keys(persisted));
    expect(rerun.prompt).toEqual(first.prompt);
    expect(rerun.inputHashes).toEqual(first.inputHashes);

    const changed = makeInputs();
    const changedChapter = JSON.parse(new TextDecoder().decode(changed["chapter-a-kjv.json"]!)) as {
      verses: { verse: number; text: string }[];
    };
    changedChapter.verses[0]!.text = "Changed synthetic text.";
    changed["chapter-a-kjv.json"] = stableJson(changedChapter);
    refreshHashFor(changed, "chapter-a-kjv.json");
    const changedPrompt = generateP3ModelPrompt(changed, proof, Object.keys(changed));
    expect(changedPrompt.prompt).not.toEqual(first.prompt);
    expect(changedPrompt.hashes[P3_PROMPT_FILE_NAME]).not.toBe(first.hashes[P3_PROMPT_FILE_NAME]);
  });

  it("extracts result identity only from hash-verified input and its frozen prompt", () => {
    const files = makeInputs();
    const generated = generateP3ModelPrompt(files, proof, Object.keys(files));
    const frozenInputs = {
      ...files,
      [P3_PROMPT_FILE_NAME]: generated.prompt,
      [P3_HASH_FILE_NAME]: generated.inputHashes,
    };
    const context = extractP3ResultContext(frozenInputs);

    expect(context.selectedRevisionIds).toEqual({
      chapterA: "revision-a",
      chapterB: "revision-b",
    });
    expect(context.chapterASteps.map((step) => step.stepId)).toEqual(["A1", "A2"]);
    expect(context.chapterBSteps.map((step) => step.stepId)).toEqual(["B1", "B2"]);
    const withoutPrompt = {
      ...files,
      [P3_HASH_FILE_NAME]: files[P3_HASH_FILE_NAME]!,
    };
    expect(() => extractP3ResultContext(withoutPrompt))
      .toThrow(/model-prompt.md must be present and hash-verified/u);
    expect(() => extractP3ResultContext({
      ...frozenInputs,
      "chapter-a-fingerprint.json": new TextEncoder().encode("{}"),
    })).toThrow(/does not match input-hashes.json/u);
    expect(() => extractP3ResultContext({
      ...frozenInputs,
      [P3_PROMPT_FILE_NAME]: new TextEncoder().encode("changed prompt"),
    })).toThrow(/does not match input-hashes.json/u);
    expect(() => generateP3ModelPrompt(
      frozenInputs,
      {
        ...proof,
        databases: proof.databases.map((database, index) => index === 0
          ? { ...database, bytesUnchanged: false }
          : database),
      },
      Object.keys(frozenInputs),
    )).toThrow(/source databases remained byte- and hash-identical/u);
  });

  it("fails closed on database-proof, stale input hash, and unexpected model-context files", () => {
    const inputs = makeInputs();
    const badProof = structuredClone(proof);
    badProof.databases[0]!.bytesUnchanged = false;
    expect(() => generateP3ModelPrompt(inputs, badProof, Object.keys(inputs)))
      .toThrow(/source databases remained byte- and hash-identical/u);

    const stale = { ...inputs, "unexpected.txt": new TextEncoder().encode("not model context") };
    expect(() => generateP3ModelPrompt(stale, proof, Object.keys(stale)))
      .toThrow(/missing or unexpected files/u);

    const wrongEntries = [...Object.keys(inputs), "unlisted.json"];
    expect(() => generateP3ModelPrompt(inputs, proof, wrongEntries))
      .toThrow(/Input directory contains missing or unexpected files/u);
  });
});
