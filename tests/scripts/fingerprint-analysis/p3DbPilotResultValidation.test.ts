import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  parseP3ModelResult,
  P3ModelResultValidationError,
  validateP3FutureMetrics,
  validateP3ModelResult,
} from "../../../scripts/fingerprint-analysis/p3DbPilotResultValidation.js";
import type { P3ModelResultValidationContext } from "../../../scripts/fingerprint-analysis/p3DbPilotResultTypes.js";

const fixtureDirectory = join(process.cwd(), "tests", "fixtures", "fingerprint-analysis");
const validFixturePath = join(fixtureDirectory, "p3-valid-result.json");
const expectedHashes = {
  "chapter-a-fingerprint.json": "a".repeat(64),
  "chapter-b-fingerprint.json": "b".repeat(64),
  "chapter-a-kjv.json": "c".repeat(64),
  "chapter-b-kjv.json": "d".repeat(64),
  "run-manifest.normalized.json": "e".repeat(64),
  "model-prompt.md": "f".repeat(64),
};
const context: P3ModelResultValidationContext = Object.freeze({
  inputHashes: Object.freeze(expectedHashes),
  chapterASteps: Object.freeze([
    Object.freeze({ stepId: "A1", sourceRange: "Ezek 12:1" }),
    Object.freeze({ stepId: "A2", sourceRange: "Ezek 12:2" }),
  ]),
  chapterBSteps: Object.freeze([
    Object.freeze({ stepId: "B1", sourceRange: "2Thess 2:1" }),
    Object.freeze({ stepId: "B2", sourceRange: "2Thess 2:2" }),
  ]),
  selectedRevisionIds: Object.freeze({
    chapterA: "synthetic-revision-a",
    chapterB: "synthetic-revision-b",
  }),
  chapterAVerses: Object.freeze([
    Object.freeze({ verse: 1, text: "A synthetic KJV sample testimony appears." }),
    Object.freeze({ verse: 2, text: "Second A verse." }),
  ]),
  chapterBVerses: Object.freeze([
    Object.freeze({ verse: 1, text: "B synthetic KJV sample testimony appears." }),
    Object.freeze({ verse: 2, text: "Second B verse." }),
  ]),
});

interface InvalidFixture {
  readonly expectedCode: string;
  readonly operation: string;
  readonly path?: readonly (string | number)[];
  readonly index?: number;
  readonly value?: unknown;
}

async function loadValidResult(): Promise<unknown> {
  return JSON.parse(await readFile(validFixturePath, "utf8")) as unknown;
}

function parentAt(root: unknown, path: readonly (string | number)[]): {
  readonly parent: Record<string, unknown> | unknown[];
  readonly key: string | number;
} {
  if (path.length === 0) throw new Error("Mutation path cannot be empty.");
  let current = root;
  for (const key of path.slice(0, -1)) {
    if (typeof key === "number") {
      if (!Array.isArray(current)) throw new Error("Expected an array in mutation path.");
      current = current[key];
    } else {
      if (!current || typeof current !== "object" || Array.isArray(current)) {
        throw new Error("Expected an object in mutation path.");
      }
      current = (current as Record<string, unknown>)[key];
    }
  }
  const key = path[path.length - 1]!;
  if (!current || typeof current !== "object") throw new Error("Mutation parent must be an object or array.");
  return { parent: current as Record<string, unknown> | unknown[], key };
}

function setAt(root: unknown, path: readonly (string | number)[], value: unknown): void {
  const { parent, key } = parentAt(root, path);
  if (Array.isArray(parent) && typeof key === "number") parent[key] = value;
  else if (!Array.isArray(parent) && typeof key === "string") parent[key] = value;
  else throw new Error("Mutation path key does not match its parent.");
}

function deleteAt(root: unknown, path: readonly (string | number)[]): void {
  const { parent, key } = parentAt(root, path);
  if (Array.isArray(parent) && typeof key === "number") parent.splice(key, 1);
  else if (!Array.isArray(parent) && typeof key === "string") delete parent[key];
  else throw new Error("Mutation path key does not match its parent.");
}

function applyInvalidFixture(value: unknown, fixture: InvalidFixture): string | undefined {
  if (fixture.operation === "set" && fixture.path) {
    setAt(value, fixture.path, fixture.value);
  } else if (fixture.operation === "remove-index" && fixture.path && fixture.index !== undefined) {
    deleteAt(value, [...fixture.path, fixture.index]);
  } else if (fixture.operation === "divine-without-scope") {
    const root = value as Record<string, unknown>;
    const clusters = (root.semanticClusters as Record<string, unknown>[])[0]!;
    clusters.conclusionStrength = "DIVINE_PRINCIPLE";
    clusters.principleSubtype = "DIVINE_PRINCIPLE";
    clusters.generalizationAllowed = "NONE";
  } else if (fixture.operation === "duplicate-independent-finding-cluster") {
    const root = value as Record<string, unknown>;
    const clusters = root.semanticClusters as Record<string, unknown>[];
    clusters.push({ ...structuredClone(clusters[0]!), clusterId: "cluster-duplicate" });
  } else if (fixture.operation === "wrap-markdown") {
    return `\`\`\`json\n${JSON.stringify(value)}\n\`\`\``;
  } else if (fixture.operation === "append-prose") {
    return `${JSON.stringify(value)}\nThis is not JSON.`;
  } else if (fixture.operation === "add-unknown-field") {
    (value as Record<string, unknown>).unexpectedResultField = true;
  } else {
    throw new Error(`Unknown invalid fixture operation: ${fixture.operation}`);
  }
  return undefined;
}

async function invalidFixtures(): Promise<readonly {
  readonly name: string;
  readonly fixture: InvalidFixture;
}[]> {
  const names = (await readdir(fixtureDirectory))
    .filter((name) => name.startsWith("p3-invalid-result-") && name.endsWith(".json"))
    .sort();
  return Promise.all(names.map(async (name) => ({
    name,
    fixture: JSON.parse(await readFile(join(fixtureDirectory, name), "utf8")) as InvalidFixture,
  })));
}

describe("P3 model-result contract validation", () => {
  it("accepts the complete synthetic fixture and derives counts from its content", async () => {
    const input = await loadValidResult();
    const validated = validateP3ModelResult(input, context);
    expect(validated.counts.matrixRowCount).toBe(2 * 2 * 2);
    expect(validated.counts.retainedDirectionalRecordCount +
      validated.counts.weakRetainedDirectionalRecordCount +
      validated.counts.rejectedMatrixRowCount).toBe(validated.directedMatrix.length);
    expect(validated.completion.databaseModified).toBe(false);
    expect(validated.runIdentity.modelActual).toContain("SYNTHETIC");
    expect(parseP3ModelResult(JSON.stringify(input), context).format).toBe("BRMP3ModelResult");
  });

  it("rejects every focused invalid fixture with its typed failure", async () => {
    const fixtures = await invalidFixtures();
    expect(fixtures).toHaveLength(15);
    for (const { name, fixture } of fixtures) {
      const value = await loadValidResult();
      const raw = applyInvalidFixture(value, fixture);
      try {
        if (raw !== undefined) parseP3ModelResult(raw, context);
        else validateP3ModelResult(value, context);
        throw new Error(`${name} unexpectedly passed validation.`);
      } catch (error) {
        if (!(error instanceof P3ModelResultValidationError)) throw error;
        expect(error.code, name).toBe(fixture.expectedCode);
      }
    }
  });

  it("checks candidate specificity, actual-step substitutions, text evidence, and database integrity claims", async () => {
    const result = await loadValidResult() as Record<string, unknown>;
    const candidate = (result.directionalCandidates as Record<string, unknown>[])[0]!;
    candidate.questionWouldStillFitUnrelatedPair = true;
    expect(() => validateP3ModelResult(result, context)).toThrow(/specificity test/u);

    const wrongQuote = await loadValidResult() as Record<string, unknown>;
    const reviews = wrongQuote.textReviewDecisions as { decisions: Record<string, unknown>[] };
    (reviews.decisions[0]!.supportingText as Record<string, unknown>[])[0]!.quote = "not in the source";
    expect(() => validateP3ModelResult(wrongQuote, context)).toThrow(/cited exported KJV verse/u);

    const modified = await loadValidResult() as Record<string, unknown>;
    (modified.completion as Record<string, unknown>).databaseModified = true;
    expect(() => validateP3ModelResult(modified, context)).toThrow(/database was modified/u);
  });

  it("validates future metrics without estimating unavailable tokens or inventing costs", () => {
    const metrics = {
      runStartedAt: null,
      runFinishedAt: null,
      elapsedWallMs: null,
      inputPreparationMs: null,
      agentExecutionMs: null,
      validationMs: null,
      humanReviewMs: null,
      phaseTimings: {
        identity: null,
        matrix: null,
        candidateGeneration: null,
        normalization: null,
        textReview: null,
        clusterAudit: null,
        rendering: null,
      },
      modelRequested: "GPT 6 Luna",
      modelActual: null,
      inputBytes: null,
      outputBytes: null,
      inputCharacters: null,
      outputCharacters: null,
      promptFileCount: null,
      toolCallCount: null,
      modelInvocationCount: null,
      reportedInputTokens: null,
      reportedOutputTokens: null,
      reportedCachedTokens: null,
      reportedCost: null,
      reportedCostCurrency: null,
      costEvidenceSource: null,
      reportedBillingUnitName: null,
      reportedBillingUnitValue: null,
    };
    expect(validateP3FutureMetrics(metrics).reportedInputTokens).toBeNull();
    expect(() => validateP3FutureMetrics({
      ...metrics,
      reportedCost: 1,
      reportedCostCurrency: null,
      costEvidenceSource: null,
    })).toThrow(/requires its actual currency and evidence source/u);
    expect(() => validateP3FutureMetrics({
      ...metrics,
      reportedInputTokens: 17,
      inputCharacters: 17,
    })).toThrow(/actual provider or execution-environment evidence source/u);
    expect(validateP3FutureMetrics({
      ...metrics,
      reportedInputTokens: 17,
      costEvidenceSource: "synthetic validation fixture",
    }).reportedInputTokens).toBe(17);
  });
});
