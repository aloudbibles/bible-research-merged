/// <reference types="node" />
import { open, lstat, readFile, realpath, mkdir, rename, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { Database } from "sql.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";
import { normalizeFutureThemeChainInputV1 } from "../../src/core/futureThemeChain/index.js";
import {
  createFutureThemeChainSafePathIdentityV1,
  validateFutureThemeChainPublicationIdentityV1,
  validateFutureThemeChainPublicationManifestV1,
  validateFutureThemeChainPublicationUniquenessV1,
  validateFutureThemeChainCurrentPointerV1,
  type FutureThemeChainPublicationIdentityV1,
  type FutureThemeChainPublicationManifestV1,
  type FutureThemeChainCurrentPointerV1,
} from "../../src/core/futureThemeChainPublication/index.js";
import { verifyDisposableCandidateFile } from "./createDisposableCandidate.js";
import {
  FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID,
  FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION,
} from "./disposableCandidateSchema.js";
import { DisposablePublicationJournal } from "./disposablePublicationJournal.js";
import { DisposablePublicationError, assertDisposableRoot, assertNoSymlinksBelow, durableWriteExclusive, ensureRealDirectory, isExists, isMissing, optionalBytes, disposableSha256, atomicReplaceBytes } from "./disposablePublicationFilesystem.js";

export interface DisposablePublicationOptionsV1 {
  readonly disposableRoot: string;
  readonly repositoryRoot?: string;
  readonly candidatePath: string;
  readonly input: unknown;
  readonly publicationId: string;
  readonly formulaCode: "n+644" | "n+737";
  readonly datasetId: string;
  readonly revisionId: string;
  readonly sourceIdentity: string;
  readonly switchCurrent?: boolean;
  readonly testHooks?: {
    readonly afterManifestBeforeStaging?: () => void | Promise<void>;
    readonly afterStaging?: () => void | Promise<void>;
    readonly beforePublishedDirectory?: () => void | Promise<void>;
    readonly afterPublishedDirectory?: () => void | Promise<void>;
    readonly beforeCurrentSwitch?: () => void | Promise<void>;
    readonly afterCurrentSwitch?: () => void | Promise<void>;
    readonly duringJournalWrite?: () => void | Promise<void>;
    readonly duringReopen?: () => void | Promise<void>;
  };
}

export interface DisposablePublicationResultV1 {
  readonly status: "PUBLISHED" | "IDEMPOTENT";
  readonly publicationId: string;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly formulaId: string;
  readonly revisionPath: string;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly currentPointer: FutureThemeChainCurrentPointerV1 | null;
  readonly lockMode: "COOPERATIVE_WRITER_SAFETY_ONLY";
}

async function pathKind(path: string): Promise<"absent" | "file" | "directory" | "other"> {
  try {
    const value = await lstat(path);
    if (value.isSymbolicLink()) return "other";
    if (value.isFile()) return "file";
    if (value.isDirectory()) return "directory";
    return "other";
  } catch (error) {
    if (isMissing(error)) return "absent";
    throw error;
  }
}

export interface DisposableWriterLockV1 {
  readonly format: "BRMFutureThemeChainDisposableWriterLock";
  readonly version: 1;
  readonly ownerToken: string;
  readonly publicationId: string;
  readonly pid: number;
  readonly mode: "COOPERATIVE_WRITER_SAFETY_ONLY";
}

export interface DisposablePublicationHookContextV1 {
  readonly phase: "MANIFEST" | "STAGING" | "PUBLISHED_DIRECTORY" | "CURRENT" | "JOURNAL" | "REOPEN";
  readonly publicationId: string;
  readonly candidatePath: string;
  readonly disposableRoot: string;
}

async function acquireWriterLock(root: string, publicationId: string): Promise<{
  readonly path: string;
  readonly release: () => Promise<void>;
}> {
  await ensureRealDirectory(root);
  const path = join(root, ".brm-future-theme-chain.lock");
  const ownerToken = cryptoRandomId();
  const lock: DisposableWriterLockV1 = Object.freeze({
    format: "BRMFutureThemeChainDisposableWriterLock",
    version: 1,
    ownerToken,
    publicationId,
    pid: process.pid,
    mode: "COOPERATIVE_WRITER_SAFETY_ONLY",
  });
  try {
    await durableWriteExclusive(path, Buffer.from(JSON.stringify(lock) + "\n"));
  } catch (error) {
    if (isExists(error)) {
      throw new DisposablePublicationError("LOCK_CONFLICT", "Another Disposable Publication Writer owns the lock.", await optionalBytes(path));
    }
    throw error;
  }
  return {
    path,
    release: async () => {
      try {
        const bytes = await optionalBytes(path);
        if (!bytes) return;
        const current = JSON.parse(Buffer.from(bytes).toString("utf8")) as Partial<DisposableWriterLockV1>;
        if (current.ownerToken === ownerToken && current.publicationId === publicationId) {
          await rm(path, { force: true });
        }
      } catch {
        // Never remove an unverified or other Writer lock.
      }
    },
  };
}

function cryptoRandomId(): string {
  return `${process.pid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function formulaId(code: "n+644" | "n+737"): "formula-translation-n-plus-644" | "formula-translation-n-plus-737" {
  return code === "n+644" ? "formula-translation-n-plus-644" : "formula-translation-n-plus-737";
}

async function validateCandidate(
  candidatePath: string,
  input: unknown,
  expectedFormula: "n+644" | "n+737",
  datasetId: string,
  revisionId: string,
): Promise<{ readonly bytes: Uint8Array; readonly sha256: string; readonly database: Database }> {
  if (await pathKind(candidatePath) !== "file") {
    throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate file is absent.", candidatePath);
  }
  const normalized = normalizeFutureThemeChainInputV1(input);
  try {
    await verifyDisposableCandidateFile(candidatePath, normalized);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error) {
      const code = String((error as { code: unknown }).code);
      if (code === "SCHEMA_APPLICATION_ID_MISMATCH" || code === "SCHEMA_USER_VERSION_MISMATCH" ||
          code === "SQLITE_INTEGRITY_FAILURE" || code === "SQLITE_FOREIGN_KEY_FAILURE") {
        throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate D2 validation failed.", code);
      }
    }
    throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate D2 validation failed.", candidatePath);
  }
  const bytes = await readFile(candidatePath);
  const sqlJs = await initializeNodeSqlJs();
  const database = new sqlJs.Database(bytes);
  try {
    if (database.exec("PRAGMA application_id")[0]?.values[0]?.[0] !== FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID ||
        database.exec("PRAGMA user_version")[0]?.values[0]?.[0] !== FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION) {
      throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate SQLite identity is incorrect.", candidatePath);
    }
    if (database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0] !== "ok" ||
        (database.exec("PRAGMA foreign_key_check")[0]?.values.length ?? 0) !== 0) {
      throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate SQLite integrity/foreign-key validation failed.", candidatePath);
    }
    const formulaRows = database.exec("SELECT formula_id,expression FROM future_theme_formula")[0]?.values ?? [];
    const datasetRows = database.exec("SELECT dataset_id,formula_id FROM future_theme_dataset")[0]?.values ?? [];
    const revisionRows = database.exec("SELECT revision_id,dataset_id FROM future_theme_revision")[0]?.values ?? [];
    if (formulaRows.length !== 1 ||
        formulaRows[0]?.[0] !== formulaId(expectedFormula) ||
        formulaRows[0]?.[1] !== expectedFormula ||
        normalized.formula.id !== formulaRows[0]?.[0] ||
        normalized.formula.expression !== formulaRows[0]?.[1]) {
      throw new DisposablePublicationError("FORMULA_MISMATCH", "Formula identity is incorrect.", candidatePath);
    }
    if (datasetRows.length !== 1 ||
        datasetRows[0]?.[0] !== datasetId ||
        normalized.dataset.datasetId !== datasetId ||
        datasetRows[0]?.[1] !== formulaRows[0]?.[0]) {
      throw new DisposablePublicationError("DATASET_MISMATCH", "Dataset identity is incorrect.", candidatePath);
    }
    if (revisionRows.length !== 1 ||
        revisionRows[0]?.[0] !== revisionId ||
        revisionRows[0]?.[1] !== datasetId ||
        normalized.revision.revisionId !== revisionId) {
      throw new DisposablePublicationError("REVISION_MISMATCH", "Revision identity is incorrect.", candidatePath);
    }
  } catch (error) {
    database.close();
    if (error instanceof DisposablePublicationError) throw error;
    throw new DisposablePublicationError("INVALID_CANDIDATE", "Candidate reopen failed.", candidatePath);
  }
  return { bytes, sha256: disposableSha256(bytes), database };
}

function parseExistingIdentity(manifestBytes: Uint8Array): FutureThemeChainPublicationManifestV1 {
  try { return JSON.parse(Buffer.from(manifestBytes).toString("utf8")) as FutureThemeChainPublicationManifestV1; }
  catch { throw new DisposablePublicationError("MANIFEST_MISMATCH", "Published Manifest is malformed.", "<manifest>"); }
}

export async function publishDisposableFutureThemeChainPrototype(
  options: DisposablePublicationOptionsV1,
): Promise<DisposablePublicationResultV1> {
  const repositoryRoot = resolve(options.repositoryRoot ?? process.cwd());
  const disposableRoot = await assertDisposableRoot(options.disposableRoot, repositoryRoot);
  await ensureRealDirectory(join(disposableRoot, "publications"));
  await ensureRealDirectory(join(disposableRoot, "staging"));
  await ensureRealDirectory(join(disposableRoot, "current"));
  await ensureRealDirectory(join(disposableRoot, "journal"));

  const lock = await acquireWriterLock(disposableRoot, options.publicationId);
  try {
    const normalized = normalizeFutureThemeChainInputV1(options.input);
    const candidate = await validateCandidate(
      resolve(options.candidatePath),
      normalized,
      options.formulaCode,
      options.datasetId,
      options.revisionId,
    );
    try {
      const identity: FutureThemeChainPublicationIdentityV1 = Object.freeze({
        publicationId: options.publicationId,
        formulaId: formulaId(options.formulaCode),
        datasetId: options.datasetId,
        revisionId: options.revisionId,
        candidateSha256: candidate.sha256,
        schemaVersion: FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION,
        sourceIdentity: options.sourceIdentity,
      });
      const identityValidation = validateFutureThemeChainPublicationIdentityV1(identity);
      if (!identityValidation.valid) {
        throw new DisposablePublicationError("INVALID_CANDIDATE", "Publication identity validation failed.", identityValidation.errors);
      }

      const journal = new DisposablePublicationJournal(disposableRoot);
      let durableJournal = await journal.read(options.publicationId);
      if (!durableJournal) {
        durableJournal = await journal.start(
          { publicationId: identity.publicationId, datasetId: identity.datasetId, revisionId: identity.revisionId },
          resolve(options.candidatePath),
          candidate.sha256,
        );
      }
      if (durableJournal.entries.at(-1)?.currentState === "PUBLISHED") {
        const pathIdentity = createFutureThemeChainSafePathIdentityV1(identity);
        if (pathIdentity.valid && pathIdentity.path) {
          const revisionDir = join(disposableRoot, "publications",
            "datasets", pathIdentity.path.datasetKey, "revisions", pathIdentity.path.revisionKey);
          const existingManifestBytes = await optionalBytes(join(revisionDir, "manifest.json"));
          const existingCandidateBytes = await optionalBytes(join(revisionDir, "candidate.sqlite"));
          if (existingManifestBytes && existingCandidateBytes) {
            const existingManifest = parseExistingIdentity(existingManifestBytes);
            if (existingManifest.publicationId === identity.publicationId &&
                existingManifest.formulaId === identity.formulaId &&
                existingManifest.datasetId === identity.datasetId &&
                existingManifest.revisionId === identity.revisionId &&
                existingManifest.sqliteSha256 === candidate.sha256 &&
                existingManifest.publicationStatus === "PUBLISHED" &&
                disposableSha256(existingCandidateBytes) === candidate.sha256) {
              return {
                status: "IDEMPOTENT",
                publicationId: identity.publicationId,
                datasetId: identity.datasetId,
                revisionId: identity.revisionId,
                formulaId: identity.formulaId,
                revisionPath: revisionDir,
                manifestSha256: disposableSha256(existingManifestBytes),
                sqliteSha256: candidate.sha256,
                currentPointer: await readCurrentPointer(disposableRoot, identity.datasetId),
                lockMode: "COOPERATIVE_WRITER_SAFETY_ONLY",
              };
            }
          }
        }
      }

      const manifestDraft: FutureThemeChainPublicationManifestV1 = Object.freeze({
        manifestVersion: 1,
        publicationId: identity.publicationId,
        formulaId: identity.formulaId,
        datasetId: identity.datasetId,
        revisionId: identity.revisionId,
        schemaVersion: identity.schemaVersion,
        sqliteSha256: identity.candidateSha256,
        sourceIdentity: identity.sourceIdentity,
        createdAt: new Date().toISOString(),
        publicationStatus: "VALIDATED",
      });
      const manifestValidation = validateFutureThemeChainPublicationManifestV1(manifestDraft, identity);
      if (!manifestValidation.valid) {
        throw new DisposablePublicationError("MANIFEST_MISMATCH", "Manifest is not bound to the Candidate.", manifestValidation.errors);
      }
      const manifestDraftBytes = Buffer.from(JSON.stringify(manifestDraft, null, 2) + "\n");

      durableJournal = await journal.transition(durableJournal,
        identity, "STAGING", "PREPARATION_CONFIRMED", resolve(options.candidatePath), candidate.sha256);

      const stagingKey = `p-${disposableSha256(Buffer.from(identity.publicationId)).slice(0, 16)}`;
      const stagingRoot = join(disposableRoot, "staging", stagingKey);
      await ensureRealDirectory(stagingRoot);
      await options.testHooks?.afterManifestBeforeStaging?.();
      await durableWriteExclusive(join(stagingRoot, "candidate.sqlite"), candidate.bytes);
      await durableWriteExclusive(join(stagingRoot, "manifest.json"), manifestDraftBytes);
      await options.testHooks?.afterStaging?.();

      durableJournal = await journal.transition(durableJournal,
        identity, "STAGED", "CANDIDATE_LINK_CONFIRMED", stagingRoot, candidate.sha256);
      durableJournal = await journal.transition(durableJournal,
        identity, "VERIFYING", "STAGING_CONFIRMED", stagingRoot, candidate.sha256);

      const stagedCandidate = await readFile(join(stagingRoot, "candidate.sqlite"));
      const stagedManifestBytes = await readFile(join(stagingRoot, "manifest.json"));
      if (disposableSha256(stagedCandidate) !== candidate.sha256 ||
          disposableSha256(stagedManifestBytes) !== disposableSha256(manifestDraftBytes)) {
        throw new DisposablePublicationError("HASH_MISMATCH", "Staged Candidate or Manifest hash mismatch.", identity.publicationId);
      }
      await validateCandidate(join(stagingRoot, "candidate.sqlite"), normalized, options.formulaCode, options.datasetId, options.revisionId);
      const stagedManifest = parseExistingIdentity(stagedManifestBytes);
      const stagedManifestValidation = validateFutureThemeChainPublicationManifestV1(stagedManifest, identity);
      if (!stagedManifestValidation.valid) {
        throw new DisposablePublicationError("MANIFEST_MISMATCH", "Staged Manifest mismatch.", stagedManifestValidation.errors);
      }

      durableJournal = await journal.transition(durableJournal,
        identity, "VERIFIED", "MANIFEST_AND_CANDIDATE_VERIFIED", stagingRoot, candidate.sha256);
      durableJournal = await journal.transition(durableJournal,
        identity, "PUBLISHING", "PUBLISHING_AUTHORIZED", stagingRoot, candidate.sha256);

      const pathIdentity = createFutureThemeChainSafePathIdentityV1(identity);
      if (!pathIdentity.valid || !pathIdentity.path) {
        throw new DisposablePublicationError("INVALID_CANDIDATE", "Safe Revision path could not be created.", identity.publicationId);
      }
      const revisionRoot = join(disposableRoot, "publications", ...pathIdentity.path.candidateRelativePath.slice(0, 4));
      const revisionDir = join(disposableRoot, "publications",
        "datasets", pathIdentity.path.datasetKey, "revisions", pathIdentity.path.revisionKey);
      await ensureRealDirectory(join(disposableRoot, "publications"));
      await ensureRealDirectory(join(disposableRoot, "publications", "datasets", pathIdentity.path.datasetKey));
      await ensureRealDirectory(join(disposableRoot, "publications", "datasets", pathIdentity.path.datasetKey, "revisions"));

      const existingKind = await pathKind(revisionDir);
      if (existingKind !== "absent") {
        const existingManifestBytes = await optionalBytes(join(revisionDir, "manifest.json"));
        const existingCandidateBytes = await optionalBytes(join(revisionDir, "candidate.sqlite"));
        if (!existingManifestBytes || !existingCandidateBytes) {
          throw new DisposablePublicationError("PUBLICATION_CONFLICT", "Existing Revision is incomplete.", identity.publicationId);
        }
        const existingManifest = parseExistingIdentity(existingManifestBytes);
        const existingIdentityValidation = validateFutureThemeChainPublicationUniquenessV1(identity,
          [{ ...identity }]);
        if (!existingIdentityValidation.valid) throw existingIdentityValidation.errors;
        if (disposableSha256(existingCandidateBytes) !== candidate.sha256 ||
            existingManifest.publicationId !== identity.publicationId ||
            existingManifest.formulaId !== identity.formulaId ||
            existingManifest.datasetId !== identity.datasetId ||
            existingManifest.revisionId !== identity.revisionId ||
            existingManifest.sqliteSha256 !== candidate.sha256 ||
            existingManifest.publicationStatus !== "PUBLISHED") {
          throw new DisposablePublicationError("PUBLICATION_CONFLICT", "Existing Revision identity differs.", identity.publicationId);
        }
        return { status: "IDEMPOTENT", publicationId: identity.publicationId, datasetId: identity.datasetId,
          revisionId: identity.revisionId, formulaId: identity.formulaId, revisionPath: revisionDir,
          manifestSha256: disposableSha256(existingManifestBytes), sqliteSha256: candidate.sha256,
          currentPointer: await readCurrentPointer(disposableRoot, identity.datasetId), lockMode: "COOPERATIVE_WRITER_SAFETY_ONLY" };
      }

      await options.testHooks?.beforePublishedDirectory?.();
      await mkdir(revisionDir, { recursive: false });
      await options.testHooks?.afterPublishedDirectory?.();
      await assertNoSymlinksBelow(disposableRoot, revisionDir);

      const publishedManifest: FutureThemeChainPublicationManifestV1 = Object.freeze({
        ...manifestDraft,
        publicationStatus: "PUBLISHED",
      });
      const publishedManifestBytes = Buffer.from(JSON.stringify(publishedManifest, null, 2) + "\n");
      const manifestHash = disposableSha256(publishedManifestBytes);
      await durableWriteExclusive(join(revisionDir, "candidate.sqlite"), candidate.bytes);
      await durableWriteExclusive(join(revisionDir, "manifest.json"), publishedManifestBytes);
      await validateCandidate(join(revisionDir, "candidate.sqlite"), normalized, options.formulaCode, options.datasetId, options.revisionId);
      const reopenedManifestBytes = await readFile(join(revisionDir, "manifest.json"));
      const reopenedManifest = parseExistingIdentity(reopenedManifestBytes);
      if (disposableSha256(reopenedManifestBytes) !== manifestHash ||
          !validateFutureThemeChainPublicationManifestV1(reopenedManifest, identity).valid ||
          reopenedManifest.publicationStatus !== "PUBLISHED") {
        throw new DisposablePublicationError("PUBLICATION_INTERRUPTED", "Post-publish reopen verification failed.", identity.publicationId);
      }

      durableJournal = await journal.transition(durableJournal,
        identity, "PUBLISHED", "PUBLICATION_CONFIRMED", revisionDir, candidate.sha256);

      let pointer: FutureThemeChainCurrentPointerV1 | null = null;
      if (options.switchCurrent) {
        await options.testHooks?.beforeCurrentSwitch?.();
        durableJournal = await journal.transition(durableJournal,
          identity, "CURRENT_SWITCH_PENDING", "CURRENT_SWITCH_AUTHORIZED", revisionDir, candidate.sha256);
        pointer = await switchDisposableCurrent(disposableRoot, publishedManifest, manifestHash);
        await options.testHooks?.afterCurrentSwitch?.();
        await journal.transition(durableJournal,
          identity, "CURRENT_SELECTED", "CURRENT_POINTER_CONFIRMED", revisionDir, candidate.sha256);
      }

      return { status: "PUBLISHED", publicationId: identity.publicationId, datasetId: identity.datasetId,
        revisionId: identity.revisionId, formulaId: identity.formulaId, revisionPath: revisionDir,
        manifestSha256: manifestHash, sqliteSha256: candidate.sha256, currentPointer: pointer,
        lockMode: "COOPERATIVE_WRITER_SAFETY_ONLY" };
    } finally {
      candidate.database.close();
    }
  } finally {
    await lock.release();
  }
}

async function readCurrentPointer(root: string, datasetId: string): Promise<FutureThemeChainCurrentPointerV1 | null> {
  const bytes = await optionalBytes(join(root, "current", `${encodeURIComponent(datasetId)}.json`));
  if (!bytes) return null;
  try { return JSON.parse(Buffer.from(bytes).toString("utf8")) as FutureThemeChainCurrentPointerV1; }
  catch { throw new DisposablePublicationError("INVALID_CURRENT_POINTER", "Current Pointer is malformed.", datasetId); }
}

async function switchDisposableCurrent(
  root: string,
  manifest: FutureThemeChainPublicationManifestV1,
  manifestSha256: string,
): Promise<FutureThemeChainCurrentPointerV1> {
  const pointer: FutureThemeChainCurrentPointerV1 = Object.freeze({
    pointerVersion: 1,
    datasetId: manifest.datasetId,
    revisionId: manifest.revisionId,
    publicationId: manifest.publicationId,
    manifestSha256,
  });
  const pointerValidation = validateFutureThemeChainCurrentPointerV1(pointer, manifest, manifestSha256);
  if (!pointerValidation.valid) {
    throw new DisposablePublicationError("INVALID_CURRENT_POINTER", "Current Pointer validation failed.", pointerValidation.errors);
  }
  const path = join(root, "current", `${encodeURIComponent(manifest.datasetId)}.json`);
  const existing = await optionalBytes(path);
  if (existing) {
    const old = JSON.parse(Buffer.from(existing).toString("utf8")) as FutureThemeChainCurrentPointerV1;
    if (old.pointerVersion === pointer.pointerVersion &&
        old.datasetId === pointer.datasetId &&
        old.revisionId === pointer.revisionId &&
        old.publicationId === pointer.publicationId &&
        old.manifestSha256 === pointer.manifestSha256) return pointer;
    throw new DisposablePublicationError("CURRENT_ATOMICITY_NOT_PROVEN",
      "Replacing an existing Current Pointer is not atomicity-proven on this platform.", manifest.datasetId);
  }
  try {
    await durableWriteExclusive(path, Buffer.from(JSON.stringify(pointer, null, 2) + "\n"));
  } catch (error) {
    if (isExists(error)) {
      throw new DisposablePublicationError("CURRENT_ATOMICITY_NOT_PROVEN",
        "Current Pointer changed concurrently; old pointer was preserved.", manifest.datasetId);
    }
    throw new DisposablePublicationError("PUBLICATION_INTERRUPTED", "Current Pointer write failed; old pointer state was preserved.", manifest.datasetId);
  }
  const reopened = await optionalBytes(path);
  if (!reopened || disposableSha256(reopened) !== disposableSha256(Buffer.from(JSON.stringify(pointer, null, 2) + "\n"))) {
    throw new DisposablePublicationError("PUBLICATION_INTERRUPTED", "Current Pointer reopen verification failed.", manifest.datasetId);
  }
  return pointer;
}
