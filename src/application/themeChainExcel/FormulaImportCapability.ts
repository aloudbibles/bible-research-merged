import type {
  ThemeChainResearchCandidatePresentation,
} from "../themeChainPresentation/ThemeChainPresentationModel.js";

export interface ThemeChainImportChapter {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly themeName: string;
  readonly commonQuestion: string;
  readonly extensionJson?: unknown;
}

export interface CandidateDataset {
  readonly formulaId: string;
  readonly datasetId: string;
  readonly chapters: readonly ThemeChainImportChapter[];
  readonly candidates: readonly ThemeChainResearchCandidatePresentation[];
  readonly formalStepCount: number;
  readonly extensionJson?: unknown;
}

export interface FormulaImportSavedMetadata {
  readonly formatId: string;
  readonly schemaVersion: number;
  readonly formulaId: string;
  readonly datasetId: string;
  readonly sourceFileName?: string | null;
  readonly sourceHash: string;
  readonly chapterCount: number;
  readonly candidateCount: number;
  readonly formalStepCount: number;
}

export interface FormulaImportConfirmInput {
  readonly dataset: CandidateDataset;
  readonly sourceFileName: string;
  readonly sourceHash: string;
  readonly signal?: AbortSignal;
}

export interface FormulaImportConfirmResult {
  readonly status: "CREATED" | "ALREADY_STAGED";
  readonly sessionId: string;
  readonly dataset: CandidateDataset;
}

export interface FormulaImportSaveResult {
  readonly bytes: Uint8Array;
  readonly dataset: CandidateDataset;
  readonly metadata: FormulaImportSavedMetadata;
}

export interface FormulaImportOpenResult {
  readonly dataset: CandidateDataset;
  readonly metadata: FormulaImportSavedMetadata;
}

export type FormulaImportErrorCode =
  | "BUSY"
  | "NO_ACTIVE_SESSION"
  | "DISPOSED"
  | "INVALID_SQLITE_FILE"
  | "UNSUPPORTED_SCHEMA_VERSION"
  | "MISSING_REQUIRED_TABLE"
  | "INVALID_SAVED_METADATA"
  | "INVALID_DATASET_IDENTITY"
  | "FOREIGN_KEY_VIOLATION"
  | "COUNT_MISMATCH"
  | "INCOMPLETE_CANDIDATE_DATA";

export class FormulaImportCapabilityError extends Error {
  constructor(
    readonly code: FormulaImportErrorCode,
    message: string,
    options?: { readonly cause?: unknown },
  ) {
    super(message, options);
    this.name = "FormulaImportCapabilityError";
  }
}

export interface FormulaImportPlatformPort {
  confirm(input: FormulaImportConfirmInput): Promise<FormulaImportConfirmResult>;
  save(sessionId: string, dataset: CandidateDataset): Promise<FormulaImportSaveResult>;
  open(bytes: Uint8Array): Promise<FormulaImportOpenResult>;
  disposeSession(sessionId: string): Promise<void>;
  dispose(): Promise<void>;
}

export interface FormulaImportCapability {
  confirm(input: FormulaImportConfirmInput): Promise<FormulaImportConfirmResult>;
  save(dataset: CandidateDataset): Promise<FormulaImportSaveResult>;
  open(bytes: Uint8Array): Promise<FormulaImportOpenResult>;
  disposeSession(sessionId?: string): Promise<void>;
  dispose(): Promise<void>;
  getActiveSessionId(): string | null;
}

export function createFormulaImportCapability(
  port: FormulaImportPlatformPort,
): FormulaImportCapability {
  let activeSessionId: string | null = null;
  let disposed = false;
  let confirmPending = false;
  let savePending = false;
  let openPending = false;
  let disposePending: Promise<void> | null = null;

  return {
    getActiveSessionId: () => activeSessionId,
    async confirm(input) {
      if (disposed) throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      if (confirmPending || savePending || openPending) {
        throw new FormulaImportCapabilityError("BUSY", "A Formula import operation is already in progress.");
      }
      confirmPending = true;
      try {
        const result = await port.confirm(input);
        activeSessionId = result.sessionId;
        return result;
      } catch (error) {
        if (activeSessionId) {
          const sessionId = activeSessionId;
          activeSessionId = null;
          await port.disposeSession(sessionId).catch(() => undefined);
        }
        throw error;
      } finally {
        confirmPending = false;
      }
    },
    async save(dataset) {
      if (disposed) throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      if (confirmPending || savePending || openPending) {
        throw new FormulaImportCapabilityError("BUSY", "A Formula import operation is already in progress.");
      }
      if (!activeSessionId) throw new FormulaImportCapabilityError("NO_ACTIVE_SESSION", "No confirmed Formula import session is active.");
      savePending = true;
      try {
        return await port.save(activeSessionId, dataset);
      } finally {
        savePending = false;
      }
    },
    async open(bytes) {
      if (disposed) throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      if (confirmPending || savePending || openPending) {
        throw new FormulaImportCapabilityError("BUSY", "A Formula import operation is already in progress.");
      }
      openPending = true;
      try {
        return await port.open(bytes);
      } finally {
        openPending = false;
      }
    },
    async disposeSession(sessionId) {
      if (disposePending) await disposePending;
      const target = sessionId ?? activeSessionId;
      if (!target) return;
      if (activeSessionId === target) activeSessionId = null;
      await port.disposeSession(target);
    },
    async dispose() {
      if (disposePending) return disposePending;
      disposePending = (async () => {
        disposed = true;
        activeSessionId = null;
        await port.dispose();
      })();
      await disposePending;
    },
  };
}
