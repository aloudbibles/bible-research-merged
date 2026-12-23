/// <reference types="node" />
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import type {
  FutureThemeChainJournalEvidenceV1,
  FutureThemeChainJournalStateV1,
} from "../../src/core/futureThemeChainPublication/index.js";
import { validateFutureThemeChainJournalTransitionV1 } from "../../src/core/futureThemeChainPublication/index.js";
import { DisposablePublicationError, atomicReplaceBytes, ensureRealDirectory, optionalBytes } from "./disposablePublicationFilesystem.js";

export interface DisposablePublicationJournalEntryV1 {
  readonly publicationId: string;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly currentState: FutureThemeChainJournalStateV1;
  readonly previousState: FutureThemeChainJournalStateV1;
  readonly evidence: FutureThemeChainJournalEvidenceV1;
  readonly operationId: string;
  readonly timestamp: string;
  readonly assetIdentity: string;
  readonly assetHash: string;
}

export interface DisposablePublicationJournalV1 {
  readonly format: "BRMFutureThemeChainDisposablePublicationJournal";
  readonly version: 1;
  readonly publicationId: string;
  readonly entries: readonly DisposablePublicationJournalEntryV1[];
}

export class DisposablePublicationJournal {
  constructor(readonly root: string) {}

  async start(
    identity: { publicationId: string; datasetId: string; revisionId: string },
    assetIdentity: string,
    assetHash: string,
  ): Promise<DisposablePublicationJournalV1> {
    await ensureRealDirectory(join(this.root, "journal"));
    const entry: DisposablePublicationJournalEntryV1 = Object.freeze({
      publicationId: identity.publicationId,
      datasetId: identity.datasetId,
      revisionId: identity.revisionId,
      currentState: "PREPARED",
      previousState: "PREPARED",
      evidence: "PREPARATION_CONFIRMED",
      operationId: randomUUID(),
      timestamp: new Date().toISOString(),
      assetIdentity,
      assetHash: assetHash,
    });
    const journal: DisposablePublicationJournalV1 = Object.freeze({
      format: "BRMFutureThemeChainDisposablePublicationJournal",
      version: 1,
      publicationId: identity.publicationId,
      entries: Object.freeze([entry]),
    });
    const path = join(this.root, "journal", `${encodeURIComponent(identity.publicationId)}.json`);
    await atomicReplaceBytes(path, Buffer.from(JSON.stringify(journal, null, 2) + "\n"));
    const reopened = await this.read(identity.publicationId);
    if (!reopened || JSON.stringify(reopened) !== JSON.stringify(journal)) {
      throw new DisposablePublicationError("JOURNAL_WRITE_FAILED", "Journal durable reopen verification failed.", identity.publicationId);
    }
    return reopened;
  }

  async read(publicationId: string): Promise<DisposablePublicationJournalV1 | null> {
    const bytes = await optionalBytes(join(this.root, "journal", `${encodeURIComponent(publicationId)}.json`));
    if (!bytes) return null;
    try {
      return JSON.parse(Buffer.from(bytes).toString("utf8")) as DisposablePublicationJournalV1;
    } catch {
      throw new DisposablePublicationError("JOURNAL_WRITE_FAILED", "Journal reopen failed.", publicationId);
    }
  }

  async transition(
    journal: DisposablePublicationJournalV1 | null,
    identity: { publicationId: string; datasetId: string; revisionId: string },
    to: FutureThemeChainJournalStateV1,
    evidence: FutureThemeChainJournalEvidenceV1,
    assetIdentity: string,
    assetHash: string,
  ): Promise<DisposablePublicationJournalV1> {
    const previous = journal?.entries.at(-1)?.currentState ?? "PREPARED";
    const validation = validateFutureThemeChainJournalTransitionV1(previous, to, evidence);
    if (!validation.valid) {
      throw new DisposablePublicationError("INVALID_JOURNAL_TRANSITION", "Illegal Journal transition.", validation.errors);
    }
    await ensureRealDirectory(join(this.root, "journal"));
    const entry: DisposablePublicationJournalEntryV1 = Object.freeze({
      publicationId: identity.publicationId,
      datasetId: identity.datasetId,
      revisionId: identity.revisionId,
      currentState: to,
      previousState: previous,
      evidence,
      operationId: randomUUID(),
      timestamp: new Date().toISOString(),
      assetIdentity,
      assetHash,
    });
    const next: DisposablePublicationJournalV1 = Object.freeze({
      format: "BRMFutureThemeChainDisposablePublicationJournal",
      version: 1,
      publicationId: identity.publicationId,
      entries: Object.freeze([...(journal?.entries ?? []), entry]),
    });
    const path = join(this.root, "journal", `${encodeURIComponent(identity.publicationId)}.json`);
    await atomicReplaceBytes(path, Buffer.from(JSON.stringify(next, null, 2) + "\n"));
    const reopened = await this.read(identity.publicationId);
    if (!reopened || JSON.stringify(reopened) !== JSON.stringify(next)) {
      throw new DisposablePublicationError("JOURNAL_WRITE_FAILED", "Journal durable reopen verification failed.", identity.publicationId);
    }
    return reopened;
  }
}
