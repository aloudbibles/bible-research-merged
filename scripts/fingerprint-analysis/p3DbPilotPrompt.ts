import { createHash } from "node:crypto";
import { P3PilotError } from "./p3DbPilotValidation.js";

export const P3_BASE_INPUT_FILES = Object.freeze([
  "chapter-a-fingerprint.json",
  "chapter-b-fingerprint.json",
  "chapter-a-kjv.json",
  "chapter-b-kjv.json",
  "run-manifest.normalized.json",
] as const);

export const P3_PROMPT_FILE_NAME = "model-prompt.md";
export const P3_HASH_FILE_NAME = "input-hashes.json";
export const P3_PROMPT_INPUT_FILES = Object.freeze([
  ...P3_BASE_INPUT_FILES,
  P3_PROMPT_FILE_NAME,
] as const);

type JsonRecord = Record<string, unknown>;

export interface P3PromptGeneration {
  readonly prompt: Uint8Array;
  readonly inputHashes: Uint8Array;
  readonly hashes: Readonly<Record<string, string>>;
}

function fail(message: string): never {
  throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", message);
}

function object(value: unknown, field: string): JsonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      Object.getPrototypeOf(value) !== Object.prototype) {
    return fail(`${field} must be a plain JSON object.`);
  }
  return value as JsonRecord;
}

function exactKeys(value: JsonRecord, keys: readonly string[], field: string): void {
  if (Object.keys(value).length !== keys.length ||
      keys.some((key) => !Object.hasOwn(value, key))) {
    fail(`${field} must contain exactly: ${keys.join(", ")}.`);
  }
}

function text(bytes: Uint8Array, name: string): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", `${name} is not valid UTF-8.`, { cause: error });
  }
}

function parseJson(bytes: Uint8Array, name: string): unknown {
  try {
    return JSON.parse(text(bytes, name)) as unknown;
  } catch (error) {
    if (error instanceof P3PilotError) throw error;
    throw new P3PilotError("INPUT_BOUNDARY_CONTAMINATION", `${name} is not valid JSON.`, { cause: error });
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function stableJson(value: unknown): Uint8Array {
  const normalize = (entry: unknown): unknown => {
    if (Array.isArray(entry)) return entry.map(normalize);
    if (entry && typeof entry === "object") {
      const sorted: JsonRecord = {};
      for (const key of Object.keys(entry).sort()) {
        sorted[key] = normalize((entry as JsonRecord)[key]);
      }
      return sorted;
    }
    if (entry === null || typeof entry === "string" || typeof entry === "boolean" ||
        (typeof entry === "number" && Number.isFinite(entry))) return entry;
    return fail("Input package contains a non-JSON value.");
  };
  return new TextEncoder().encode(`${JSON.stringify(normalize(value), null, 2)}\n`);
}

function chapterIdentity(value: unknown, field: string): {
  readonly workCode: "KJV";
  readonly bookCode: "Ezek" | "2Thess";
  readonly chapter: 12 | 2;
  readonly absoluteChapter: number;
} {
  const identity = object(value, field);
  exactKeys(identity, ["bookCode", "chapter", "absoluteChapter"], field);
  if (identity.bookCode === "Ezek") {
    if (identity.chapter !== 12 ||
        typeof identity.absoluteChapter !== "number" ||
        !Number.isSafeInteger(identity.absoluteChapter)) {
      fail(`${field} does not match the fixed P3 chapter identities.`);
    }
    return {
      workCode: "KJV",
      bookCode: "Ezek",
      chapter: 12,
      absoluteChapter: identity.absoluteChapter,
    };
  }
  if (identity.bookCode === "2Thess") {
    if (identity.chapter !== 2 ||
        typeof identity.absoluteChapter !== "number" ||
        !Number.isSafeInteger(identity.absoluteChapter)) {
      fail(`${field} does not match the fixed P3 chapter identities.`);
    }
    return {
      workCode: "KJV",
      bookCode: "2Thess",
      chapter: 2,
      absoluteChapter: identity.absoluteChapter,
    };
  }
  fail(`${field} does not match the fixed P3 chapter identities.`);
}

function validateInputHashes(
  files: Readonly<Record<string, Uint8Array>>,
): Readonly<Record<string, string>> {
  const hashBytes = files[P3_HASH_FILE_NAME];
  if (!hashBytes) fail("input-hashes.json is missing.");
  const document = object(parseJson(hashBytes, P3_HASH_FILE_NAME), P3_HASH_FILE_NAME);
  exactKeys(document, ["algorithm", "files"], P3_HASH_FILE_NAME);
  if (document.algorithm !== "SHA-256" || !Array.isArray(document.files)) {
    fail("input-hashes.json must declare SHA-256 and a files array.");
  }
  const entries = document.files.map((entry, index) => {
    const item = object(entry, `${P3_HASH_FILE_NAME}.files[${index}]`);
    exactKeys(item, ["fileName", "byteLength", "sha256"], `${P3_HASH_FILE_NAME}.files[${index}]`);
    if (typeof item.fileName !== "string" ||
        typeof item.byteLength !== "number" || !Number.isSafeInteger(item.byteLength) || item.byteLength < 0 ||
        typeof item.sha256 !== "string" || !/^[0-9a-f]{64}$/u.test(item.sha256)) {
      fail(`${P3_HASH_FILE_NAME}.files[${index}] has invalid identity fields.`);
    }
    return {
      fileName: item.fileName,
      byteLength: item.byteLength,
      sha256: item.sha256,
    };
  });
  const names = entries.map((entry) => entry.fileName);
  const allowedHashNames = [
    ...P3_BASE_INPUT_FILES,
    ...(files[P3_PROMPT_FILE_NAME] ? [P3_PROMPT_FILE_NAME] : []),
  ];
  if (new Set(names).size !== names.length ||
      names.length !== allowedHashNames.length ||
      allowedHashNames.some((name) => !names.includes(name))) {
    fail("input-hashes.json must list exactly the current Slice A inputs and optional generated prompt.");
  }
  const hashes: Record<string, string> = {};
  for (const entry of entries) {
    const bytes = files[entry.fileName];
    if (!bytes || bytes.byteLength !== entry.byteLength || sha256(bytes) !== entry.sha256) {
      throw new P3PilotError("INPUT_IDENTITY_MISMATCH", `${entry.fileName} does not match input-hashes.json.`);
    }
    hashes[entry.fileName] = entry.sha256;
  }
  return Object.freeze(hashes);
}

function validatePackageIdentities(files: Readonly<Record<string, Uint8Array>>): {
  readonly manifest: JsonRecord;
  readonly chapterAFingerprint: JsonRecord;
  readonly chapterBFingerprint: JsonRecord;
  readonly chapterAKjv: JsonRecord;
  readonly chapterBKjv: JsonRecord;
  readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
  readonly selectedStepIds: Readonly<{ chapterA: readonly string[]; chapterB: readonly string[] }>;
} {
  const manifest = object(parseJson(files["run-manifest.normalized.json"]!, "run-manifest.normalized.json"), "run-manifest.normalized.json");
  if (manifest.runId !== "p3-gca-db-v1" || manifest.workCode !== "KJV" ||
      manifest.protocolVersion !== "V3.1+P2-C01-C06-PATCH-01" ||
      manifest.modelRequested !== "GPT 6 Luna" ||
      manifest.modelActual !== "MUST_BE_RECORDED_BY_RUNNER" ||
      manifest.mode !== "READ_ONLY_BOUNDED_PILOT") {
    fail("Normalized Slice A manifest identity is unsupported or records that a model has run.");
  }
  const chapterA = chapterIdentity(manifest.chapterA, "run-manifest.normalized.json.chapterA");
  const chapterB = chapterIdentity(manifest.chapterB, "run-manifest.normalized.json.chapterB");
  if (chapterA.bookCode !== "Ezek" || chapterA.chapter !== 12 || chapterA.absoluteChapter !== 814 ||
      chapterB.bookCode !== "2Thess" || chapterB.chapter !== 2 || chapterB.absoluteChapter !== 1118) {
    fail("Normalized Slice A manifest does not describe the fixed P3 pair.");
  }
  const mapping = object(manifest.mapping, "run-manifest.normalized.json.mapping");
  if (mapping.formula !== "(1932-n)%1189" || mapping.inputAbsoluteChapter !== 814 ||
      mapping.expectedMappedChapter !== 1118 ||
      (mapping.resultZeroPolicy !== "MAP_ZERO_TO_1189" && mapping.resultZeroPolicy !== "REJECT_ZERO")) {
    fail("Normalized Slice A mapping does not match the fixed P3 identity.");
  }
  const selectedIds = object(manifest.selectedRevisionIds, "run-manifest.normalized.json.selectedRevisionIds");
  exactKeys(selectedIds, ["chapterA", "chapterB"], "run-manifest.normalized.json.selectedRevisionIds");
  if (typeof selectedIds.chapterA !== "string" || !selectedIds.chapterA ||
      typeof selectedIds.chapterB !== "string" || !selectedIds.chapterB) {
    fail("Normalized manifest must contain both selected Revision IDs.");
  }
  const chapterAFingerprint = object(parseJson(files["chapter-a-fingerprint.json"]!, "chapter-a-fingerprint.json"), "chapter-a-fingerprint.json");
  const chapterBFingerprint = object(parseJson(files["chapter-b-fingerprint.json"]!, "chapter-b-fingerprint.json"), "chapter-b-fingerprint.json");
  const chapterAKjv = object(parseJson(files["chapter-a-kjv.json"]!, "chapter-a-kjv.json"), "chapter-a-kjv.json");
  const chapterBKjv = object(parseJson(files["chapter-b-kjv.json"]!, "chapter-b-kjv.json"), "chapter-b-kjv.json");

  const verifyChapter = (
    fingerprint: JsonRecord,
    scripture: JsonRecord,
    expected: ReturnType<typeof chapterIdentity>,
    selectedRevisionId: string,
    fingerprintName: string,
    scriptureName: string,
  ): readonly string[] => {
    const identity = object(fingerprint.identity, `${fingerprintName}.identity`);
    if (identity.workCode !== expected.workCode || identity.bookCode !== expected.bookCode ||
        identity.chapter !== expected.chapter || identity.absoluteChapter !== expected.absoluteChapter ||
        scripture.bookCode !== expected.bookCode || scripture.chapter !== expected.chapter ||
        !Array.isArray(scripture.verses) || !Array.isArray(fingerprint.artifacts)) {
      fail(`${fingerprintName} and ${scriptureName} identities disagree with the normalized manifest.`);
    }
    const revisions: JsonRecord[] = [];
    for (const artifactValue of fingerprint.artifacts) {
      const artifact = object(artifactValue, `${fingerprintName}.artifacts`);
      if (!Array.isArray(artifact.revisions)) fail(`${fingerprintName} artifact revisions must be an array.`);
      for (const revision of artifact.revisions) revisions.push(object(revision, `${fingerprintName}.artifacts.revisions`));
    }
    const selected = revisions.filter((revision) => revision.revisionId === selectedRevisionId);
    if (selected.length !== 1 || !Array.isArray(selected[0]!.steps)) {
      fail(`${fingerprintName} does not contain the uniquely selected Revision ID.`);
    }
    const steps = selected[0]!.steps.map((stepValue, index) => {
      const step = object(stepValue, `${fingerprintName}.selected.steps[${index}]`);
      if (typeof step.stepId !== "string" || !step.stepId ||
          typeof step.stepOrder !== "number" || !Number.isSafeInteger(step.stepOrder) || step.stepOrder < 1 ||
          typeof step.sourceRange !== "string" || !step.sourceRange) {
        fail(`${fingerprintName}.selected.steps[${index}] has an invalid Step identity.`);
      }
      return { stepId: step.stepId, stepOrder: step.stepOrder };
    });
    if (steps.length === 0 || new Set(steps.map((step) => step.stepId)).size !== steps.length ||
        new Set(steps.map((step) => step.stepOrder)).size !== steps.length ||
        steps.some((step, index) => step.stepOrder !== index + 1)) {
      fail(`${fingerprintName} selected Steps must be uniquely identified and ordered.`);
    }
    const verses = scripture.verses.map((verseValue, index) => {
      const verse = object(verseValue, `${scriptureName}.verses[${index}]`);
      if (verse.verse !== index + 1 || typeof verse.text !== "string") {
        fail(`${scriptureName} verses must be contiguous and contain text.`);
      }
      return verse;
    });
    if (verses.length === 0) fail(`${scriptureName} must contain the exported KJV chapter text.`);
    return Object.freeze(steps.map((step) => step.stepId));
  };

  const selectedRevisionIds = Object.freeze({
    chapterA: selectedIds.chapterA,
    chapterB: selectedIds.chapterB,
  });
  const selectedStepIds = Object.freeze({
    chapterA: verifyChapter(chapterAFingerprint, chapterAKjv, chapterA, selectedRevisionIds.chapterA, "chapter-a-fingerprint.json", "chapter-a-kjv.json"),
    chapterB: verifyChapter(chapterBFingerprint, chapterBKjv, chapterB, selectedRevisionIds.chapterB, "chapter-b-fingerprint.json", "chapter-b-kjv.json"),
  });
  return Object.freeze({
    manifest,
    chapterAFingerprint,
    chapterBFingerprint,
    chapterAKjv,
    chapterBKjv,
    selectedRevisionIds,
    selectedStepIds,
  });
}

function validateDatabaseProof(value: unknown): string {
  const proof = object(value, "database-proof.json");
  exactKeys(proof, ["format", "version", "databases", "result"], "database-proof.json");
  if (proof.format !== "BRMP3DatabaseReadOnlyProof" || proof.version !== 1 ||
      proof.result !== "PASS" || !Array.isArray(proof.databases) || proof.databases.length !== 2) {
    fail("database-proof.json does not report a passing read-only source proof.");
  }
  const expectedNames = new Set([
    "assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite",
    "local-input/bible/bibles.sqlite",
  ]);
  for (const [index, databaseValue] of proof.databases.entries()) {
    const database = object(databaseValue, `database-proof.json.databases[${index}]`);
    exactKeys(database, [
      "fileName", "byteLengthBefore", "byteLengthAfter", "mtimeMsBefore", "mtimeMsAfter",
      "sha256Before", "sha256After", "bytesUnchanged", "hashUnchanged",
    ], `database-proof.json.databases[${index}]`);
    if (typeof database.fileName !== "string" || !expectedNames.delete(database.fileName) ||
        database.byteLengthBefore !== database.byteLengthAfter ||
        database.sha256Before !== database.sha256After ||
        database.bytesUnchanged !== true || database.hashUnchanged !== true) {
      fail("database-proof.json does not prove both expected source databases remained byte- and hash-identical.");
    }
  }
  if (expectedNames.size !== 0) fail("database-proof.json is missing a source database.");
  return "PASS";
}

function renderPrompt(
  files: Readonly<Record<string, Uint8Array>>,
  hashes: Readonly<Record<string, string>>,
  proofStatus: string,
  identities: ReturnType<typeof validatePackageIdentities>,
): Uint8Array {
  const asJson = (bytes: Uint8Array, name: string): string =>
    JSON.stringify(JSON.parse(text(bytes, name)) as unknown, null, 2);
  const sourceManifest = P3_BASE_INPUT_FILES.map((name) =>
    `- ${name}: SHA-256 ${hashes[name]}`,
  ).join("\n");
  const manifest = identities.manifest;
  const mapping = object(manifest.mapping, "run-manifest.normalized.json.mapping");
  const sections = [
    `# BRM P3 database-driven analysis task\n\nThis is a bounded offline analysis task. Use only the embedded Slice A package below. Do not execute a model, search the repository, access external sources, or infer missing data.`,
    `## 1. Execution identity\n\n- runId: ${manifest.runId}\n- protocolVersion: ${manifest.protocolVersion}\n- workCode: ${manifest.workCode}\n- modelRequested: ${manifest.modelRequested}\n- modelActual: ${manifest.modelActual}\n- mode: ${manifest.mode}\n- database proof: ${proofStatus}`,
    `## 2. Immutable source-file manifest\n\n${sourceManifest}\n\nDo not add files, consult other repository content, or use old Pilot answers, P1/P2 answers, assessments, expected findings, or pricing assumptions.`,
    `## 3. Chapter identity and mapping\n\nNormalized run manifest:\n\n\`\`\`json\n${asJson(files["run-manifest.normalized.json"]!, "run-manifest.normalized.json")}\n\`\`\`\n\nMapping formula: ${mapping.formula}. Use only its declared input, expected result, and explicit zero policy.`,
    `## 4. Chapter A Fingerprint\n\n\`\`\`json\n${asJson(files["chapter-a-fingerprint.json"]!, "chapter-a-fingerprint.json")}\n\`\`\`\n\nSelected Revision ID: ${identities.selectedRevisionIds.chapterA}.`,
    `## 5. Chapter B Fingerprint\n\n\`\`\`json\n${asJson(files["chapter-b-fingerprint.json"]!, "chapter-b-fingerprint.json")}\n\`\`\`\n\nSelected Revision ID: ${identities.selectedRevisionIds.chapterB}.`,
    `## 6. Fingerprint-only execution rules\n\nUse only this embedded package. Do not search the repository or use old Pilot results, P1/P2 answers, assessments, expected findings, or model memory as evidence. Analyze the two exported Fingerprints independently and preserve their authored distinctions. Do not infer a current, winning, accepted, or preferred Revision.`,
    `## 7. Complete directed-matrix contract\n\nConstruct the complete directed matrix first. Include every Chapter A Step × Chapter B Step pair in both directions. Use actual exported Step IDs and source ranges. Classify every row RETAIN, WEAK_RETAIN, or REJECT and provide concrete interfaces for retained rows. Reconcile matrixRowCount = 2 × chapterAStepCount × chapterBStepCount and retained + weakRetained + rejected = matrixRowCount.`,
    `## 8. Candidate-specificity contract\n\nEvery retained or weak-retained matrix row must have at least one directional candidate. Name the source- and target-specific elements in the question. State whether the question would still fit an unrelated pair; a passing candidate must be genuinely pair-specific.`,
    `## 9. Actual-Step counterfactual contract\n\nFor each candidate, substitute real Step IDs from this package. At least one substituted Step must differ from the original pair. Do not use abstract substitutes such as “an unrelated step.” State the substituted question, whether it still works, and why. A passing specificity test sets questionStillWorks to false.`,
    `## 10. Candidate normalization contract\n\nNormalize directional candidates into canonical candidates without losing distinctions. Explicitly choose a permitted directionalDifference and normalizationDecision. Keep direction-specific records distinct where substantive evidence differs. Preserve an auditable account of every candidate that is canonicalized or dropped.`,
    `## 11. Fingerprint-only freeze contract\n\nSet canonicalCandidatesFrozen.status to FINGERPRINT_EXTRACTION_FROZEN before using KJV text. Pre-text canonical questions, answer functions, evidence units, and conclusion strength must be determined only from the Fingerprints. Do not insert post-text evidence into the frozen candidates.`,
    `## 12. Chapter A KJV text\n\n\`\`\`json\n${asJson(files["chapter-a-kjv.json"]!, "chapter-a-kjv.json")}\n\`\`\``,
    `## 13. Chapter B KJV text\n\n\`\`\`json\n${asJson(files["chapter-b-kjv.json"]!, "chapter-b-kjv.json")}\n\`\`\``,
    `## 14. Text support, limitation, contradiction and missing-evidence review\n\nReview every frozen canonical candidate exactly once. Cite actual KJV verse numbers and exact text excerpts. Record support, limiting text, contradiction, missing expected text, post-text claim, changed fields, and the reason. Do not treat absence as proof. Include an explicit all-pass warning and explanation if every candidate remains unchanged.`,
    `## 15. Authority and conclusion-strength rules\n\nOrdinary-person speech is usable evidence but is not automatically divine authority. Only classify a relation as FINAL_VERDICT or DIVINE_PRINCIPLE when its authority is explicit in the text. Every DIVINE_PRINCIPLE requires a concrete subtype, specific scope, and generalizationAllowed value. Use ANALOGICAL_ONLY for cross-category application when appropriate. Include both whatItShows and whatItDoesNotShow.`,
    `## 16. Responsibility and resource-field rules\n\nFor each canonical candidate surviving text review, provide exactly one row for dutyBearer, dutyBeneficiary, resourceSource, resourceRecipient, burdenBearer, and finalController. Use a specific text-grounded role or exactly NONE_EXPLICIT, UNCERTAIN_FROM_TEXT, or NOT_APPLICABLE. Do not infer unstated labor, material, cost, execution responsibility, or resource ownership. Do not use placeholders.`,
    `## 17. Semantic-cluster audit\n\nGroup canonical candidates into semantic clusters. Audit overlap references reciprocally, distinguish shared evidence and parent/child views, and do not double-count parent/child views as independent findings. Keep semanticClusterCount separate from independentProductFindingCount. Assign a permitted tier and conclusion strength to every cluster.`,
    `## 18. Required JSON output contract\n\nReturn exactly one JSON object with format BRMP3ModelResult and version 1. Include exactly these top-level fields: format, version, runIdentity, identityCheck, extraction, directedMatrix, directionalCandidates, canonicalCandidatesFrozen, textReviewDecisions, responsibilityAudit, lossAudit, semanticClusters, strongestFindings, counts, completion. Include exact run identity and all supplied input hashes. Use the field names, enums, and required fields defined in the accompanying contract. Do not use Markdown fences, prose, extra fields, or multiple JSON values.`,
    `## 19. Count equations\n\nCalculate counts from the output, not from assumptions. Enforce matrixRowCount = 2 × chapterAStepCount × chapterBStepCount; matrixRowCount = retainedDirectionalRecordCount + weakRetainedDirectionalRecordCount + rejectedMatrixRowCount; preTextCanonicalCandidateCount = confirmedUnchangedCount + confirmedNarrowedCount + confirmedReframedCount + downgradedByTextCount + mergedAfterTextCount + rejectedAfterTextCount; semanticClusterCount = semanticClusters.length; independentProductFindingCount = number of clusters with independentFinding true. Report the required conclusion-strength and tier counts.`,
    `## 20. Stop statuses\n\nStop rather than repair or guess on INPUT_IDENTITY_MISMATCH, INPUT_BOUNDARY_CONTAMINATION, DATABASE_INTEGRITY_FAILURE, REVISION_SELECTION_REQUIRED, SCRIPTURE_TEXT_UNAVAILABLE, MATRIX_COUNT_MISMATCH, GENERIC_TEMPLATE_EXCESS, PLACEHOLDER_FIELD_FOUND, CLUSTER_OVERLAP_NOT_AUDITED, MODEL_ACTUAL_NOT_RECORDED, COST_DATA_UNAVAILABLE, or P3_DB_PILOT_INCOMPLETE. Never claim that input databases were modified. Do not invent token, billing, or currency values.\n\nOutput no prose before or after the single JSON object.`,
  ];
  const prompt = `${sections.join("\n\n")}\n`;
  if (/[A-Za-z]:\\|\\\\[^\\]+\\|\/(?:Users|home|tmp|private|var)\/|(?:^|\n)\s*\d{4}-\d\d-\d\dT\d\d:\d\d/imu.test(prompt)) {
    fail("Generated prompt contains an absolute path or timestamp.");
  }
  return new TextEncoder().encode(prompt);
}

export function generateP3ModelPrompt(
  files: Readonly<Record<string, Uint8Array>>,
  databaseProof: unknown,
  inputDirectoryEntries: readonly string[],
): P3PromptGeneration {
  const expectedFiles = [
    ...P3_BASE_INPUT_FILES,
    P3_HASH_FILE_NAME,
    ...(files[P3_PROMPT_FILE_NAME] ? [P3_PROMPT_FILE_NAME] : []),
  ].sort();
  const actualFiles = Object.keys(files).sort();
  if (actualFiles.length !== expectedFiles.length ||
      actualFiles.some((name, index) => name !== expectedFiles[index])) {
    fail("Input package has missing or unexpected files; no extra content may enter model context.");
  }
  const expectedEntries = [...expectedFiles].sort();
  if (inputDirectoryEntries.length !== expectedEntries.length ||
      [...inputDirectoryEntries].sort().some((name, index) => name !== expectedEntries[index])) {
    fail("Input directory contains missing or unexpected files.");
  }
  const currentHashes = validateInputHashes(files);
  const identities = validatePackageIdentities(files);
  const proofStatus = validateDatabaseProof(databaseProof);
  const prompt = renderPrompt(files, currentHashes, proofStatus, identities);
  const promptHash = sha256(prompt);
  if (files[P3_PROMPT_FILE_NAME] &&
      !Buffer.from(files[P3_PROMPT_FILE_NAME]!).equals(Buffer.from(prompt))) {
    throw new P3PilotError("INPUT_IDENTITY_MISMATCH", "Existing model-prompt.md differs from its deterministic regeneration.");
  }
  const hashes: Record<string, string> = {};
  for (const name of [...P3_BASE_INPUT_FILES, P3_PROMPT_FILE_NAME]) {
    if (name === P3_PROMPT_FILE_NAME || files[name]) hashes[name] = name === P3_PROMPT_FILE_NAME
      ? promptHash
      : currentHashes[name]!;
  }
  const hashEntries = Object.entries(hashes).map(([fileName, sha256Value]) => ({
    fileName,
    byteLength: fileName === P3_PROMPT_FILE_NAME ? prompt.byteLength : files[fileName]!.byteLength,
    sha256: sha256Value,
  }));
  return Object.freeze({
    prompt,
    inputHashes: stableJson({ algorithm: "SHA-256", files: hashEntries }),
    hashes: Object.freeze(hashes),
  });
}

export function validateP3DatabaseProof(value: unknown): void {
  validateDatabaseProof(value);
}

export function extractP3ResultContext(
  files: Readonly<Record<string, Uint8Array>>,
): {
  readonly inputHashes: Readonly<Record<string, string>>;
  readonly chapterASteps: readonly { readonly stepId: string; readonly sourceRange: string }[];
  readonly chapterBSteps: readonly { readonly stepId: string; readonly sourceRange: string }[];
  readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
  readonly chapterAVerses: readonly { readonly verse: number; readonly text: string }[];
  readonly chapterBVerses: readonly { readonly verse: number; readonly text: string }[];
} {
  const hashes = validateInputHashes(files);
  if (!files[P3_PROMPT_FILE_NAME] || !Object.hasOwn(hashes, P3_PROMPT_FILE_NAME)) {
    fail("model-prompt.md must be present and hash-verified before result validation.");
  }
  const identities = validatePackageIdentities(files);
  const context = (fingerprint: JsonRecord, revisionId: string) => {
    const artifacts = fingerprint.artifacts as unknown[];
    const revisions = artifacts.flatMap((artifactValue) => {
      const artifact = object(artifactValue, "Fingerprint artifact");
      return Array.isArray(artifact.revisions) ? artifact.revisions.map((revision) => object(revision, "Fingerprint revision")) : [];
    });
    const selected = revisions.find((revision) => revision.revisionId === revisionId);
    if (!selected || !Array.isArray(selected.steps)) fail("Selected Revision disappeared while preparing result validation.");
    return Object.freeze(selected.steps.map((stepValue, index) => {
      const step = object(stepValue, `selected.steps[${index}]`);
      return Object.freeze({
        stepId: step.stepId as string,
        sourceRange: step.sourceRange as string,
      });
    }));
  };
  const verses = (scripture: JsonRecord) => Object.freeze((scripture.verses as unknown[]).map((verseValue, index) => {
    const verse = object(verseValue, `verses[${index}]`);
    return Object.freeze({ verse: verse.verse as number, text: verse.text as string });
  }));
  return Object.freeze({
    inputHashes: hashes,
    chapterASteps: context(identities.chapterAFingerprint, identities.selectedRevisionIds.chapterA),
    chapterBSteps: context(identities.chapterBFingerprint, identities.selectedRevisionIds.chapterB),
    selectedRevisionIds: identities.selectedRevisionIds,
    chapterAVerses: verses(identities.chapterAKjv),
    chapterBVerses: verses(identities.chapterBKjv),
  });
}
