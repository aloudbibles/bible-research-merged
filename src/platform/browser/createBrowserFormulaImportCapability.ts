import {
  FormulaImportCapabilityError,
  createFormulaImportCapability,
  type CandidateDataset,
  type FormulaImportCapability,
  type FormulaImportConfirmInput,
  type FormulaImportConfirmResult,
  type FormulaImportOpenResult,
  type FormulaImportPlatformPort,
  type FormulaImportSaveResult,
  type FormulaImportSavedMetadata,
} from "../../application/themeChainExcel/FormulaImportCapability.js";
import {
  SqliteThemeChainImportStaging,
  type ThemeChainImportStaging,
} from "../sqlite/SqliteThemeChainImportStaging.js";
import {
  exportSavedThemeChainSqlite,
  openSavedThemeChainSqlite,
  readSavedThemeChainMetadata,
  SavedThemeChainSqliteError,
  type SavedThemeChainMetadata,
} from "../sqlite/SavedThemeChainSqlite.js";

export interface BrowserFormulaImportCapabilityOptions {
  readonly wasmBinary?: Uint8Array;
}

function neutralError(error: unknown, fallbackCode: "INVALID_SQLITE_FILE" = "INVALID_SQLITE_FILE"): FormulaImportCapabilityError {
  if (error instanceof SavedThemeChainSqliteError) {
    return new FormulaImportCapabilityError(error.code, error.message, { cause: error });
  }
  if (error instanceof FormulaImportCapabilityError) return error;
  if (error instanceof Error) {
    return new FormulaImportCapabilityError(fallbackCode, error.message, { cause: error });
  }
  return new FormulaImportCapabilityError(fallbackCode, String(error));
}

function savedMetadata(metadata: SavedThemeChainMetadata): FormulaImportSavedMetadata {
  return {
    formatId: metadata.formatId,
    schemaVersion: metadata.schemaVersion,
    formulaId: metadata.formulaId,
    datasetId: metadata.datasetId,
    sourceFileName: metadata.sourceFileName,
    sourceHash: metadata.sourceHash,
    chapterCount: metadata.chapterCount,
    candidateCount: metadata.candidateCount,
    formalStepCount: metadata.formalStepCount,
  };
}

export function createBrowserFormulaImportCapability(
  options?: BrowserFormulaImportCapabilityOptions,
): FormulaImportCapability {
  const stagingBySession = new Map<string, ThemeChainImportStaging>();
  let disposed = false;

  const port: FormulaImportPlatformPort = {
    async confirm(input: FormulaImportConfirmInput): Promise<FormulaImportConfirmResult> {
      if (disposed) {
        throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      }
      const staging = await SqliteThemeChainImportStaging.open({ wasmBinary: options?.wasmBinary });
      let sessionId: string | null = null;
      let createdSession = false;
      try {
        const session = await staging.createSession({
          formulaId: input.dataset.formulaId,
          datasetId: input.dataset.datasetId,
          sourceFileName: input.sourceFileName,
          sourceHash: input.sourceHash,
        });
        sessionId = session.sessionId;
        if (input.signal?.aborted) {
          throw new FormulaImportCapabilityError("DISPOSED", "Formula import confirmation was cancelled.");
        }
        if (session.status === "CREATED") {
          createdSession = true;
          await staging.writeCandidateDataset(session.sessionId, input.dataset);
        }
        if (input.signal?.aborted) {
          throw new FormulaImportCapabilityError("DISPOSED", "Formula import confirmation was cancelled.");
        }
        const reloaded = await staging.readCandidateDataset(session.sessionId);
        if (input.signal?.aborted) {
          throw new FormulaImportCapabilityError("DISPOSED", "Formula import confirmation was cancelled.");
        }
        const comparison = staging.compareCandidateDataset(input.dataset, reloaded);
        if (!comparison.equal) {
          throw new FormulaImportCapabilityError(
            "INCOMPLETE_CANDIDATE_DATA",
            `SQLite 深度比较失败：${comparison.mismatches.map((item) => item.path).join(", ")}`,
          );
        }
        stagingBySession.set(session.sessionId, staging);
        return {
          status: session.status,
          sessionId: session.sessionId,
          dataset: reloaded,
        };
      } catch (error) {
        if (sessionId && createdSession) {
          try {
            await staging.deleteSession(sessionId);
          } catch {
            // Closing the database remains independent of deletion failure.
          }
        }
        try {
          await staging.close();
        } catch {
          // Preserve the original operation error.
        }
        throw neutralError(error);
      }
    },
    async save(sessionId: string, dataset: CandidateDataset): Promise<FormulaImportSaveResult> {
      if (disposed) {
        throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      }
      const staging = stagingBySession.get(sessionId);
      if (!staging) {
        throw new FormulaImportCapabilityError("NO_ACTIVE_SESSION", "The Formula import session is no longer active.");
      }
      try {
        const bytes = await exportSavedThemeChainSqlite(staging, sessionId, { wasmBinary: options?.wasmBinary });
        if (bytes.byteLength === 0) {
          throw new SavedThemeChainSqliteError("INVALID_SQLITE_FILE", "导出的 SQLite 字节为空。");
        }
        const reopened = await openSavedThemeChainSqlite(bytes, { wasmBinary: options?.wasmBinary });
        const comparison = staging.compareCandidateDataset(dataset, reopened);
        if (!comparison.equal) {
          throw new SavedThemeChainSqliteError(
            "INCOMPLETE_CANDIDATE_DATA",
            `导出验证失败：SQLite 数据与当前 Candidate Dataset 不一致（${comparison.mismatches.map((item) => item.path).join(", ")}）。`,
          );
        }
        const metadata = await readSavedThemeChainMetadata(bytes, { wasmBinary: options?.wasmBinary });
        if (metadata.formulaId !== reopened.formulaId ||
            metadata.datasetId !== reopened.datasetId ||
            metadata.chapterCount !== reopened.chapters.length ||
            metadata.candidateCount !== reopened.candidates.length ||
            metadata.formalStepCount !== reopened.formalStepCount) {
          throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "导出 SQLite 的元数据与恢复的数据不一致。");
        }
        return {
          bytes,
          dataset: reopened,
          metadata: savedMetadata(metadata),
        };
      } catch (error) {
        throw neutralError(error);
      }
    },
    async open(bytes: Uint8Array): Promise<FormulaImportOpenResult> {
      if (disposed) {
        throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is disposed.");
      }
      try {
        const dataset = await openSavedThemeChainSqlite(bytes, { wasmBinary: options?.wasmBinary });
        const metadata = await readSavedThemeChainMetadata(bytes, { wasmBinary: options?.wasmBinary });
        if (!metadata ||
            metadata.formulaId !== dataset.formulaId ||
            metadata.datasetId !== dataset.datasetId ||
            metadata.chapterCount !== dataset.chapters.length ||
            metadata.candidateCount !== dataset.candidates.length ||
            metadata.formalStepCount !== dataset.formalStepCount) {
          throw new SavedThemeChainSqliteError("INVALID_SAVED_METADATA", "打开的 SQLite 元数据与 Candidate Dataset 不一致。");
        }
        return { dataset, metadata: savedMetadata(metadata) };
      } catch (error) {
        throw neutralError(error);
      }
    },
    async disposeSession(sessionId: string): Promise<void> {
      const staging = stagingBySession.get(sessionId);
      stagingBySession.delete(sessionId);
      if (!staging) return;
      try {
        await staging.deleteSession(sessionId);
      } catch {
        // Closing must remain independent of deletion failure.
      }
      try {
        await staging.close();
      } catch {
        // Best-effort lifecycle cleanup.
      }
    },
    async dispose(): Promise<void> {
      if (disposed) return;
      disposed = true;
      const entries = [...stagingBySession.entries()];
      stagingBySession.clear();
      for (const [sessionId, staging] of entries) {
        try {
          await staging.deleteSession(sessionId);
        } catch {
          // Closing must remain independent of deletion failure.
        }
        try {
          await staging.close();
        } catch {
          // Best-effort lifecycle cleanup.
        }
      }
    },
  };

  return createFormulaImportCapability(port);
}
