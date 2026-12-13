/// <reference types="node" />
import { lstat, readFile, realpath, stat } from "node:fs/promises";
import { dirname, join, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";
import {
  createFutureThemeChainSafePathIdentityV1,
  decideFutureThemeChainRecoveryV1,
  explainFutureThemeChainRecoveryDecisionV1,
  validateFutureThemeChainCurrentPointerV1,
  validateFutureThemeChainJournalTransitionV1,
  validateFutureThemeChainPublicationIdentityV1,
  validateFutureThemeChainPublicationManifestV1,
  type FutureThemeChainEvidenceStatusV1,
  type FutureThemeChainInterruptionCaseV1,
  type FutureThemeChainJournalStateV1,
  type FutureThemeChainPublicationIdentityV1,
  type FutureThemeChainPublicationManifestV1,
  type FutureThemeChainRecoveryDecisionV1,
  type FutureThemeChainRecoveryDecisionExplanationV1,
  type FutureThemeChainRecoveryInputV1,
  type FutureThemeChainCurrentPointerV1,
  type FutureThemeChainPublicationErrorV1,
} from "../../src/core/futureThemeChainPublication/index.js";

const MAX_FILE_BYTES = 512 * 1024 * 1024;

export interface CollectDisposablePublicationEvidenceOptionsV1 {
  readonly disposableRoot: string;
  readonly repositoryRoot?: string;
  readonly publicationId: string;
  readonly formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  readonly formulaCode: "n+644" | "n+737";
  readonly datasetId: string;
  readonly revisionId: string;
  readonly sourceIdentity: string;
  readonly candidatePath?: string;
  readonly interruptionCase?: FutureThemeChainInterruptionCaseV1;
  readonly testReadFault?: (path: string) => Promise<unknown> | unknown;
}

export interface FutureThemeChainRawFileEvidenceV1 {
  readonly status: "ABSENT" | "PRESENT_UNVERIFIED" | "VALID" | "INVALID" | "UNKNOWN";
  readonly exists: boolean;
  readonly path: string | null;
  readonly sha256: string | null;
  readonly byteLength: number | null;
  readonly error: string | null;
}

export interface FutureThemeChainRecoveryEvidenceResultV1 {
  readonly kind: "FUTURE_THEME_CHAIN_RECOVERY_INPUT_V1";
  readonly normalized: FutureThemeChainRecoveryInputV1;
  readonly raw: {
    readonly candidate: FutureThemeChainRawFileEvidenceV1;
    readonly manifest: FutureThemeChainRawFileEvidenceV1;
    readonly journal: FutureThemeChainRawFileEvidenceV1;
    readonly current: FutureThemeChainRawFileEvidenceV1;
    readonly publishedCandidate: FutureThemeChainRawFileEvidenceV1;
  };
  readonly decision: FutureThemeChainRecoveryDecisionV1;
  readonly explanation: FutureThemeChainRecoveryDecisionExplanationV1;
  readonly identityErrors: readonly FutureThemeChainPublicationErrorV1[];
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

function readErrorCode(error: unknown): string {
  return (error as NodeJS.ErrnoException)?.code ?? "READ_FAILURE";
}

interface BoundedReadResultV1 {
  readonly kind: "ABSENT" | "READ" | "INVALID" | "UNKNOWN";
  readonly bytes?: Uint8Array;
  readonly error?: string;
}

async function assertSafeRoot(rootInput: string, repositoryInput: string): Promise<string> {
  const root = resolve(rootInput);
  const repository = resolve(repositoryInput);
  const rootReal = await realpath(root).catch(() => null);
  const repositoryReal = await realpath(repository).catch(() => null);
  if (!rootReal) throw new Error("COLLECTOR_ROOT_MISSING");
  if (rootReal === repositoryReal || rootReal.startsWith(repositoryReal + sep)) {
    throw new Error("COLLECTOR_REPOSITORY_PATH_REJECTED");
  }
  for (const protectedName of ["assets", "local-input", "local-output", "docs"]) {
    const protectedPath = resolve(repository, protectedName);
    if (rootReal === protectedPath || rootReal.startsWith(protectedPath + sep)) {
      throw new Error("COLLECTOR_PROTECTED_PATH_REJECTED");
    }
  }
  const rootLstat = await lstat(rootReal);
  if (rootLstat.isSymbolicLink() || !rootLstat.isDirectory()) throw new Error("COLLECTOR_SYMLINK_REJECTED");
  return rootReal;
}

async function assertNoSymlinks(root: string, target: string): Promise<void> {
  const relative = resolve(target);
  let current = relative;
  while (true) {
    try {
      const value = await lstat(current);
      if (value.isSymbolicLink()) throw new Error("COLLECTOR_SYMLINK_REJECTED");
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    if (current === dirname(current) || current === root) break;
    current = dirname(current);
  }
  const realTarget = await realpath(dirname(relative)).catch(() => null);
  if (realTarget && realTarget !== root && !realTarget.startsWith(root + sep)) {
    throw new Error("COLLECTOR_PATH_TRAVERSAL_REJECTED");
  }
}

async function readBounded(
  path: string,
  root: string,
  testReadFault?: (path: string) => Promise<unknown> | unknown,
): Promise<BoundedReadResultV1> {
  if (testReadFault) {
    try {
      await testReadFault(path);
    } catch (error) {
      return Object.freeze({ kind: "UNKNOWN", error: readErrorCode(error) });
    }
  }
  try {
    await assertNoSymlinks(root, path);
  } catch (error) {
    if ((error as Error).message === "COLLECTOR_SYMLINK_REJECTED") {
      return Object.freeze({ kind: "INVALID", error: "SYMLINK_REJECTED" });
    }
    return Object.freeze({ kind: "UNKNOWN", error: readErrorCode(error) });
  }
  let value;
  try {
    value = await lstat(path);
  } catch (error) {
    if (isMissing(error)) return Object.freeze({ kind: "ABSENT" });
    return Object.freeze({ kind: "UNKNOWN", error: readErrorCode(error) });
  }
  if (value.isSymbolicLink()) return Object.freeze({ kind: "INVALID", error: "SYMLINK_REJECTED" });
  if (!value.isFile()) return Object.freeze({ kind: "INVALID", error: "NOT_A_REGULAR_FILE" });
  let size;
  try {
    size = await stat(path);
  } catch (error) {
    if (isMissing(error)) return Object.freeze({ kind: "ABSENT" });
    return Object.freeze({ kind: "UNKNOWN", error: readErrorCode(error) });
  }
  if (size.size > MAX_FILE_BYTES) {
    return Object.freeze({ kind: "INVALID", error: "COLLECTOR_FILE_TOO_LARGE" });
  }
  try {
    return Object.freeze({ kind: "READ", bytes: await readFile(path) });
  } catch (error) {
    if (isMissing(error)) return Object.freeze({ kind: "ABSENT" });
    return Object.freeze({ kind: "UNKNOWN", error: readErrorCode(error) });
  }
}

function raw(status: FutureThemeChainRawFileEvidenceV1["status"], path: string | null = null,
  bytes: Uint8Array | null = null, error: string | null = null): FutureThemeChainRawFileEvidenceV1 {
  return Object.freeze({
    status,
    exists: status !== "ABSENT" && status !== "UNKNOWN",
    path,
    sha256: bytes ? sha256(bytes) : null,
    byteLength: bytes ? bytes.length : null,
    error,
  });
}

function parseJson<T>(bytes: Uint8Array): T {
  return JSON.parse(Buffer.from(bytes).toString("utf8")) as T;
}

export async function collectDisposablePublicationEvidence(
  options: CollectDisposablePublicationEvidenceOptionsV1,
): Promise<FutureThemeChainRecoveryEvidenceResultV1> {
  const repositoryRoot = resolve(options.repositoryRoot ?? process.cwd());
  const root = await assertSafeRoot(options.disposableRoot, repositoryRoot);

  const identity: FutureThemeChainPublicationIdentityV1 = Object.freeze({
    publicationId: options.publicationId,
    formulaId: options.formulaId,
    datasetId: options.datasetId,
    revisionId: options.revisionId,
    candidateSha256: "0".repeat(64),
    schemaVersion: 1,
    sourceIdentity: options.sourceIdentity,
  });
  const identityValidation = validateFutureThemeChainPublicationIdentityV1(identity);
  let identityStatus: "VALID" | "INVALID" | "UNKNOWN" =
    identityValidation.valid ? "VALID" : "INVALID";

  const candidatePath = options.candidatePath
    ? resolve(options.candidatePath)
    : join(root, "staging", "candidate.sqlite");
  if (options.candidatePath) {
    const resolvedCandidate = resolve(options.candidatePath);
    const repositoryResolved = resolve(repositoryRoot);
    if (resolvedCandidate === repositoryResolved || resolvedCandidate.startsWith(repositoryResolved + sep)) {
      throw new Error("COLLECTOR_CANDIDATE_REPOSITORY_PATH_REJECTED");
    }
    await assertNoSymlinks(dirname(resolvedCandidate), resolvedCandidate);
  }

  let candidateStatus: FutureThemeChainEvidenceStatusV1 = "ABSENT";
  let candidateSha: string | null = null;
  let candidateRaw: FutureThemeChainRawFileEvidenceV1;
  let candidateRevisionMismatch = false;
  try {
    const read = await readBounded(candidatePath, dirname(candidatePath), options.testReadFault);
    if (read.kind === "ABSENT") candidateRaw = raw("ABSENT", candidatePath);
    else if (read.kind === "INVALID") candidateRaw = raw("INVALID", candidatePath, null, read.error);
    else if (read.kind === "UNKNOWN") {
      candidateStatus = "UNKNOWN";
      candidateRaw = raw("UNKNOWN", candidatePath, null, read.error);
    } else {
      if (!read.bytes) throw new Error("COLLECTOR_READ_RESULT_MISSING");
      candidateSha = sha256(read.bytes);
      candidateRaw = raw("PRESENT_UNVERIFIED", candidatePath, read.bytes);
      candidateStatus = "PRESENT";
      try {
        const sqlJs = await initializeNodeSqlJs();
        const db = new sqlJs.Database(read.bytes);
        const integrity = db.exec("PRAGMA integrity_check")[0]?.values[0]?.[0];
        const fk = db.exec("PRAGMA foreign_key_check")[0]?.values.length ?? 0;
        const formula = db.exec("SELECT formula_id,expression FROM future_theme_formula")[0]?.values ?? [];
        const dataset = db.exec("SELECT dataset_id,formula_id FROM future_theme_dataset")[0]?.values ?? [];
        const revision = db.exec("SELECT revision_id,dataset_id FROM future_theme_revision")[0]?.values ?? [];
        db.close();
        const formulaValid = formula.length === 1 &&
            formula[0]?.[0] === options.formulaId &&
            formula[0]?.[1] === options.formulaCode;
        const datasetValid = dataset.length === 1 &&
            dataset[0]?.[0] === options.datasetId &&
            dataset[0]?.[1] === options.formulaId;
        candidateRevisionMismatch = revision.length !== 1 ||
            revision[0]?.[0] !== options.revisionId ||
            revision[0]?.[1] !== options.datasetId;
        if (integrity === "ok" && fk === 0 && formulaValid && datasetValid && !candidateRevisionMismatch) {
          candidateStatus = "VALID";
          candidateRaw = raw("VALID", candidatePath, read.bytes);
        } else {
          candidateStatus = "INVALID";
          candidateRaw = raw("INVALID", candidatePath, read.bytes,
            candidateRevisionMismatch ? "REVISION_MISMATCH" :
            (!formulaValid ? "FORMULA_MISMATCH" : "DATASET_MISMATCH"));
        }
      } catch (error) {
        candidateStatus = "UNKNOWN";
        candidateRaw = raw("UNKNOWN", candidatePath, read.bytes,
          error instanceof Error ? error.message : String(error));
      }
    }
  } catch (error) {
    candidateStatus = "UNKNOWN";
    candidateRaw = raw("UNKNOWN", candidatePath, null,
      error instanceof Error ? error.message : String(error));
  }

  const pathIdentity = createFutureThemeChainSafePathIdentityV1({
    ...identity,
    candidateSha256: candidateSha ?? "0".repeat(64),
  });
  let manifestPath: string | null = null;
  let publishedCandidatePath: string | null = null;
  let manifestStatus: FutureThemeChainEvidenceStatusV1 = "ABSENT";
  let manifestRaw: FutureThemeChainRawFileEvidenceV1;
  let publishedStatus: FutureThemeChainEvidenceStatusV1 = "ABSENT";
  let publishedRaw: FutureThemeChainRawFileEvidenceV1;
  let hashStatus: "VALID" | "INVALID" | "UNKNOWN" = "UNKNOWN";

  if (pathIdentity.valid && pathIdentity.path) {
    const revisionDir = join(root, "publications",
      "datasets", pathIdentity.path.datasetKey, "revisions", pathIdentity.path.revisionKey);
    manifestPath = join(revisionDir, "manifest.json");
    publishedCandidatePath = join(revisionDir, "candidate.sqlite");

    let manifestBytes: Uint8Array | null = null;
    try {
      const read = await readBounded(manifestPath, root, options.testReadFault);
      if (read.kind === "ABSENT") manifestRaw = raw("ABSENT", manifestPath);
      else if (read.kind === "INVALID") {
        manifestStatus = "INVALID";
        manifestRaw = raw("INVALID", manifestPath, null, read.error);
      } else if (read.kind === "UNKNOWN") {
        manifestStatus = "UNKNOWN";
        manifestRaw = raw("UNKNOWN", manifestPath, null, read.error);
      } else {
        if (!read.bytes) throw new Error("COLLECTOR_READ_RESULT_MISSING");
        manifestBytes = read.bytes;
        manifestRaw = raw("PRESENT_UNVERIFIED", manifestPath, read.bytes);
        try {
          const manifest = parseJson<FutureThemeChainPublicationManifestV1>(read.bytes);
          const validationIdentity: FutureThemeChainPublicationIdentityV1 = {
            ...identity,
            candidateSha256: candidateSha ?? manifest.sqliteSha256,
          };
          const validation = validateFutureThemeChainPublicationManifestV1(manifest, validationIdentity);
          manifestStatus = validation.valid ? "VALID" : "INVALID";
          manifestRaw = raw(validation.valid ? "VALID" : "INVALID", manifestPath, read.bytes);
        } catch (error) {
          manifestStatus = "UNKNOWN";
          manifestRaw = raw("UNKNOWN", manifestPath, read.bytes,
            error instanceof Error ? error.message : String(error));
        }
      }
    } catch (error) {
      manifestStatus = "UNKNOWN";
      manifestRaw = raw("UNKNOWN", manifestPath, null,
        error instanceof Error ? error.message : String(error));
    }

    try {
      const read = await readBounded(publishedCandidatePath, root, options.testReadFault);
      if (read.kind === "ABSENT") publishedRaw = raw("ABSENT", publishedCandidatePath);
      else if (read.kind === "INVALID") {
        publishedStatus = "INVALID";
        publishedRaw = raw("INVALID", publishedCandidatePath, null, read.error);
      } else if (read.kind === "UNKNOWN") {
        publishedStatus = "UNKNOWN";
        publishedRaw = raw("UNKNOWN", publishedCandidatePath, null, read.error);
      } else {
        if (!read.bytes) throw new Error("COLLECTOR_READ_RESULT_MISSING");
        publishedRaw = raw("PRESENT_UNVERIFIED", publishedCandidatePath, read.bytes);
        publishedStatus = "PRESENT";
        if (manifestBytes) {
          try {
            const manifest = parseJson<FutureThemeChainPublicationManifestV1>(manifestBytes);
            if (manifest.publicationStatus === "PUBLISHED" &&
                sha256(read.bytes) === manifest.sqliteSha256) {
              publishedStatus = "PUBLISHED";
              publishedRaw = raw("VALID", publishedCandidatePath, read.bytes);
              hashStatus = "VALID";
            } else {
              publishedStatus = "INVALID";
              publishedRaw = raw("INVALID", publishedCandidatePath, read.bytes);
              hashStatus = "INVALID";
            }
          } catch {
            publishedStatus = "UNKNOWN";
            publishedRaw = raw("UNKNOWN", publishedCandidatePath, read.bytes, "MANIFEST_PARSE_FAILURE");
            hashStatus = "UNKNOWN";
          }
        }
      }
    } catch (error) {
      publishedStatus = "UNKNOWN";
      publishedRaw = raw("UNKNOWN", publishedCandidatePath, null,
        error instanceof Error ? error.message : String(error));
    }
  } else {
    manifestRaw = raw("UNKNOWN", null, null, "SAFE_PATH_UNAVAILABLE");
    publishedRaw = raw("UNKNOWN", null, null, "SAFE_PATH_UNAVAILABLE");
    manifestStatus = "UNKNOWN";
    publishedStatus = "UNKNOWN";
  }

  const journalPath = join(root, "journal", `${encodeURIComponent(options.publicationId)}.json`);
  let journalState: FutureThemeChainJournalStateV1 = "PREPARED";
  let journalRaw: FutureThemeChainRawFileEvidenceV1;
  try {
    const read = await readBounded(journalPath, root, options.testReadFault);
    if (read.kind === "ABSENT") journalRaw = raw("ABSENT", journalPath);
    else if (read.kind === "INVALID") {
      journalRaw = raw("INVALID", journalPath, null, read.error);
    } else if (read.kind === "UNKNOWN") {
      journalRaw = raw("UNKNOWN", journalPath, null, read.error);
    } else {
      if (!read.bytes) throw new Error("COLLECTOR_READ_RESULT_MISSING");
      try {
        const journal = parseJson<{ readonly format: string; readonly version: number; readonly publicationId: string;
          readonly entries: readonly { readonly publicationId: string; readonly datasetId: string;
            readonly revisionId: string; readonly previousState: FutureThemeChainJournalStateV1;
            readonly currentState: FutureThemeChainJournalStateV1; readonly evidence: string }[] }>(read.bytes);
        if (journal.format !== "BRMFutureThemeChainDisposablePublicationJournal" ||
            journal.version !== 1 || journal.publicationId !== options.publicationId ||
            !Array.isArray(journal.entries) || journal.entries.length === 0) {
          throw new Error("JOURNAL_SCHEMA_INVALID");
        }
        let previous: FutureThemeChainJournalStateV1 = "PREPARED";
        let previousEntryState: FutureThemeChainJournalStateV1 | null = null;
        for (const entry of journal.entries) {
          if (entry.publicationId !== options.publicationId ||
              entry.datasetId !== options.datasetId ||
              entry.revisionId !== options.revisionId ||
              (previousEntryState !== null && entry.previousState !== previousEntryState)) {
            throw new Error("JOURNAL_IDENTITY_MISMATCH");
          }
          const to = entry.currentState;
          const evidence = entry.evidence as Parameters<typeof validateFutureThemeChainJournalTransitionV1>[2];
          if (previousEntryState === null) {
            if (to !== "PREPARED") throw new Error("JOURNAL_ILLEGAL_START");
          } else {
            const validation = validateFutureThemeChainJournalTransitionV1(previous, to, evidence);
            if (!validation.valid) throw new Error("JOURNAL_ILLEGAL_TRANSITION");
          }
          previous = to;
          previousEntryState = to;
        }
        journalState = previous;
        journalRaw = raw("VALID", journalPath, read.bytes);
      } catch (error) {
        journalRaw = raw("INVALID", journalPath, read.bytes,
          error instanceof Error ? error.message : String(error));
      }
    }
  } catch (error) {
    journalRaw = raw("UNKNOWN", journalPath, null,
      error instanceof Error ? error.message : String(error));
  }

  const currentPath = join(root, "current", `${encodeURIComponent(options.datasetId)}.json`);
  let currentStatus: FutureThemeChainEvidenceStatusV1 = "ABSENT";
  let currentRaw: FutureThemeChainRawFileEvidenceV1;
  try {
    const read = await readBounded(currentPath, root, options.testReadFault);
    if (read.kind === "ABSENT") currentRaw = raw("ABSENT", currentPath);
    else if (read.kind === "INVALID") {
      currentStatus = "INVALID";
      currentRaw = raw("INVALID", currentPath, null, read.error);
    } else if (read.kind === "UNKNOWN") {
      currentStatus = "UNKNOWN";
      currentRaw = raw("UNKNOWN", currentPath, null, read.error);
    } else {
      if (!read.bytes) throw new Error("COLLECTOR_READ_RESULT_MISSING");
      try {
        const pointer = parseJson<FutureThemeChainCurrentPointerV1>(read.bytes);
        let manifestHash: string | undefined;
        if (manifestPath && manifestRaw.status === "VALID") {
          manifestHash = manifestRaw.sha256 ?? undefined;
        }
        let manifest: FutureThemeChainPublicationManifestV1 | null = null;
        if (manifestPath) {
          const manifestRead = await readBounded(manifestPath, root, options.testReadFault);
          if (manifestRead.kind === "READ" && manifestRead.bytes) {
            manifest = parseJson<FutureThemeChainPublicationManifestV1>(manifestRead.bytes);
          }
        }
        if (!manifest) throw new Error("CURRENT_POINTER_MANIFEST_MISSING");
        const validation = validateFutureThemeChainCurrentPointerV1(pointer, manifest, manifestHash);
        if (validation.valid) {
          currentStatus = "PUBLISHED";
          currentRaw = raw("VALID", currentPath, read.bytes);
        } else {
          currentStatus = "INVALID";
          currentRaw = raw("INVALID", currentPath, read.bytes);
        }
      } catch (error) {
        currentStatus = "UNKNOWN";
        currentRaw = raw("UNKNOWN", currentPath, read.bytes,
          error instanceof Error ? error.message : String(error));
      }
    }
  } catch (error) {
    currentStatus = "UNKNOWN";
    currentRaw = raw("UNKNOWN", currentPath, null,
      error instanceof Error ? error.message : String(error));
  }

  if (candidateStatus === "INVALID" || manifestStatus === "INVALID" ||
      publishedStatus === "INVALID" || currentStatus === "INVALID" ||
      journalRaw.status === "INVALID") {
    identityStatus = "INVALID";
  }
  if (candidateStatus === "UNKNOWN" || manifestStatus === "UNKNOWN" ||
      publishedStatus === "UNKNOWN" || currentStatus === "UNKNOWN" ||
      journalRaw.status === "UNKNOWN") {
    identityStatus = "UNKNOWN";
  }
  if (hashStatus === "UNKNOWN" && publishedStatus === "PUBLISHED") hashStatus = "VALID";

  const normalized: FutureThemeChainRecoveryInputV1 = Object.freeze({
    journalState: journalRaw.status === "INVALID" || journalRaw.status === "UNKNOWN"
      ? "RECOVERY_REQUIRED" : journalState,
    candidateStatus,
    manifestStatus,
    publishedAssetStatus: publishedStatus,
    currentPointerStatus: currentStatus,
    identityValidation: identityStatus,
    hashValidation: hashStatus,
    interruptionCase: options.interruptionCase,
  });
  const decision = decideFutureThemeChainRecoveryV1(normalized);
  const identityErrors: FutureThemeChainPublicationErrorV1[] =
    identityValidation.valid ? [] : [...identityValidation.errors];
  if (candidateRevisionMismatch) {
    identityErrors.push(Object.freeze({
      code: "REVISION_MISMATCH",
      message: "Candidate Revision identity differs from the requested Revision.",
      entityId: options.revisionId,
      severity: "ERROR",
    }));
  }
  return Object.freeze({
    kind: "FUTURE_THEME_CHAIN_RECOVERY_INPUT_V1",
    normalized,
    raw: Object.freeze({
      candidate: candidateRaw,
      manifest: manifestRaw,
      journal: journalRaw,
      current: currentRaw,
      publishedCandidate: publishedRaw,
    }),
    decision,
    explanation: explainFutureThemeChainRecoveryDecisionV1(decision),
    identityErrors: Object.freeze(identityErrors),
  });
}

function argument(name: string): string | undefined {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length);
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/collectDisposablePublicationEvidence.ts")) {
  const disposableRoot = argument("disposable-root");
  const publicationId = argument("publication-id");
  const datasetId = argument("dataset-id");
  const revisionId = argument("revision-id");
  const formulaCode = argument("formula") as "n+644" | "n+737" | undefined;
  if (!disposableRoot || !publicationId || !datasetId || !revisionId ||
      (formulaCode !== "n+644" && formulaCode !== "n+737")) {
    console.error("Required: --disposable-root --publication-id --dataset-id --revision-id --formula=n+644|n+737");
    process.exitCode = 1;
  } else {
    collectDisposablePublicationEvidence({
      disposableRoot,
      publicationId,
      datasetId,
      revisionId,
      formulaCode,
      formulaId: formulaCode === "n+644"
        ? "formula-translation-n-plus-644"
        : "formula-translation-n-plus-737",
      sourceIdentity: argument("source-identity") ?? "source:unknown",
      candidatePath: argument("candidate"),
      interruptionCase: argument("interruption-case") as FutureThemeChainInterruptionCaseV1 | undefined,
    }).then((result) => console.log(JSON.stringify(result, null, 2)))
      .catch((error) => {
        console.error(error instanceof Error ? error.stack ?? error.message : String(error));
        process.exitCode = 1;
      });
  }
}
