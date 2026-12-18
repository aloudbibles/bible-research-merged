import { useEffect, useRef, useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import { parseCandidateThemeChainWorkbook } from "../../application/themeChainExcel/parseCandidateThemeChainWorkbook.js";
import type { CandidateThemeChainParseError } from "../../application/themeChainExcel/parseCandidateThemeChainWorkbook.js";
import { presentCandidateDatasetForThemeChainPreview } from "../../application/themeChainExcel/presentCandidateDatasetForThemeChainPreview.js";
import type { ThemeChainPresentationModel } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type { CandidateDataset, ThemeChainImportStaging } from "../../platform/sqlite/SqliteThemeChainImportStaging.js";
import { SqliteThemeChainImportStaging } from "../../platform/sqlite/SqliteThemeChainImportStaging.js";
import { SharedThemeChainResearchView } from "./SharedThemeChainResearchView.js";
import type { ThemeChainScriptureNavigationHandler } from "./ThemeChainScriptureGroups.js";
import "./themeChainPresentation.css";

export interface N447ExcelImportViewProps {
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly stagingFactory?: () => Promise<ThemeChainImportStaging>;
  readonly sha256Provider?: (bytes: Uint8Array) => Promise<string>;
}

type ImportStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "parsing"; readonly fileName: string }
  | { readonly kind: "importing"; readonly fileName: string }
  | { readonly kind: "preview"; readonly fileName: string; readonly sourceHash: string; readonly revisionId: string; readonly dataset: CandidateDataset; readonly model: ThemeChainPresentationModel }
  | { readonly kind: "error"; readonly fileName: string | null; readonly message: string; readonly errors: readonly CandidateThemeChainParseError[] };

async function defaultSha256(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

interface ImportOperation {
  readonly id: number;
  staging: ThemeChainImportStaging | null;
  sessionId: string | null;
  cleanupRequested: boolean;
  cleanupPromise: Promise<void> | null;
  createSessionPending: boolean;
  writeCandidatePending: boolean;
  readCandidatePending: boolean;
}

export function N447ExcelImportView({
  onOpenScriptureReference,
  stagingFactory = () => SqliteThemeChainImportStaging.open(),
  sha256Provider = defaultSha256,
}: N447ExcelImportViewProps) {
  const [status, setStatus] = useState<ImportStatus>({ kind: "idle" });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const generation = useRef(0);
  const stagingRef = useRef<ThemeChainImportStaging | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const activeOperationRef = useRef<ImportOperation | null>(null);

  const cleanupOperation = (operation: ImportOperation): Promise<void> => {
    operation.cleanupRequested = true;
    if (operation.cleanupPromise) return operation.cleanupPromise;
    if (!operation.staging ||
        operation.createSessionPending ||
        operation.writeCandidatePending ||
        operation.readCandidatePending) {
      return Promise.resolve();
    }
    operation.cleanupPromise = (async () => {
      const staging = operation.staging;
      const sessionId = operation.sessionId;
      operation.sessionId = null;
      operation.staging = null;
      if (activeOperationRef.current === operation) {
        activeOperationRef.current = null;
        stagingRef.current = null;
        sessionIdRef.current = null;
      }
      if (!staging) return;
      if (sessionId) {
        try {
          await staging.deleteSession(sessionId);
        } catch {
          // Deletion failure must not skip database closure.
        }
      }
      try {
        await staging.close();
      } catch {
        // Cleanup is best-effort and must remain independent of UI state.
      }
    })();
    return operation.cleanupPromise;
  };

  useEffect(() => () => {
    generation.current += 1;
    const operation = activeOperationRef.current;
    if (operation) void cleanupOperation(operation);
  }, []);

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    generation.current += 1;
    const operation = activeOperationRef.current;
    if (operation) void cleanupOperation(operation);
    setSelectedFile(file);
    setStatus({ kind: "idle" });
  };

  const cancelImport = () => {
    generation.current += 1;
    const operation = activeOperationRef.current;
    if (operation) void cleanupOperation(operation);
    setSelectedFile(null);
    setStatus({ kind: "idle" });
  };

  const reselectFile = () => {
    cancelImport();
  };

  const importFile = async () => {
    if (!selectedFile) return;
    const fileName = selectedFile.name;
    const currentGeneration = ++generation.current;
    const previousOperation = activeOperationRef.current;
    if (previousOperation) void cleanupOperation(previousOperation);
    const operation: ImportOperation = {
      id: currentGeneration,
      staging: null,
      sessionId: null,
      cleanupRequested: false,
      cleanupPromise: null,
      createSessionPending: false,
      writeCandidatePending: false,
      readCandidatePending: false,
    };
    activeOperationRef.current = operation;
    if (generation.current !== operation.id) return;
    setStatus({ kind: "parsing", fileName });

    try {
      if (!/\.xlsx$/iu.test(fileName)) {
        throw Object.assign(new Error("仅接受 .xlsx 文件。"), { parseErrors: [] as CandidateThemeChainParseError[] });
      }
      const bytes = new Uint8Array(await selectedFile.arrayBuffer());
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const sourceHash = await sha256Provider(bytes);
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const workbook = XLSX.read(bytes, {
        type: "array",
        cellText: true,
        cellFormula: true,
        raw: true,
      });
      const parsed = parseCandidateThemeChainWorkbook({
        workbook,
        sourceFileName: fileName,
        sourceHash,
      });
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }

      setStatus({ kind: "importing", fileName });
      const staging = await stagingFactory();
      operation.staging = staging;
      if (activeOperationRef.current === operation) {
        stagingRef.current = staging;
      }
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      operation.createSessionPending = true;
      let session: { readonly status: "CREATED" | "ALREADY_STAGED"; readonly sessionId: string };
      try {
        session = await staging.createSession({
          formulaId: parsed.dataset.formulaId,
          datasetId: parsed.dataset.datasetId,
          sourceFileName: fileName,
          sourceHash,
        });
      } finally {
        operation.createSessionPending = false;
      }
      operation.sessionId = session.sessionId;
      if (activeOperationRef.current === operation) {
        sessionIdRef.current = session.sessionId;
      }
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      operation.writeCandidatePending = true;
      try {
        await staging.writeCandidateDataset(session.sessionId, parsed.dataset);
      } finally {
        operation.writeCandidatePending = false;
      }
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      operation.readCandidatePending = true;
      let reloaded: CandidateDataset;
      try {
        reloaded = await staging.readCandidateDataset(session.sessionId);
      } finally {
        operation.readCandidatePending = false;
      }
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const comparison = staging.compareCandidateDataset(parsed.dataset, reloaded);
      if (!comparison.equal) {
        throw new Error(`SQLite 深度比较失败：${comparison.mismatches.map((item) => item.path).join(", ")}`);
      }
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const model = presentCandidateDatasetForThemeChainPreview(reloaded, parsed.metadata.revisionId);
      if (generation.current !== operation.id || activeOperationRef.current !== operation) return;
      setStatus({
        kind: "preview",
        fileName,
        sourceHash,
        revisionId: parsed.metadata.revisionId,
        dataset: reloaded,
        model,
      });
    } catch (error: unknown) {
      const isCurrent = generation.current === operation.id && activeOperationRef.current === operation;
      await cleanupOperation(operation);
      if (!isCurrent) return;
      if (error instanceof Object && "errors" in error) {
        const parseError = error as { errors: readonly CandidateThemeChainParseError[] };
        setStatus({
          kind: "error",
          fileName,
          message: "Excel 解析失败。",
          errors: parseError.errors,
        });
      } else {
        setStatus({
          kind: "error",
          fileName,
          message: error instanceof Error ? error.message : "Excel 导入失败。",
          errors: [],
        });
      }
    }
  };

  const preview = status.kind === "preview";

  return (
    <section className="n447-excel-import" aria-label="N+447 Excel 导入">
      <h2>N+447 Excel 导入与预览</h2>
      <div className="n447-excel-import-actions">
        <label>
          选择 Excel 文件
          <input
            aria-label="选择 Excel 文件"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={selectFile}
          />
        </label>
        <button type="button" onClick={() => void importFile()} disabled={!selectedFile || status.kind === "parsing" || status.kind === "importing"}>
          导入
        </button>
        <button type="button" onClick={cancelImport}>取消</button>
        <button type="button" onClick={reselectFile}>重新选择文件</button>
      </div>

      {selectedFile && status.kind !== "preview" && (
        <p role="status">已选择：{selectedFile.name}</p>
      )}
      {status.kind === "parsing" && <p role="status">解析中：{status.fileName}</p>}
      {status.kind === "importing" && <p role="status">正在写入临时 SQLite：{status.fileName}</p>}
      {status.kind === "error" && (
        <section className="n447-excel-import-error" role="alert" aria-label="导入错误">
          <h3>解析失败</h3>
          <p>{status.message}</p>
          {status.errors.length > 0 && (
            <table>
              <thead><tr><th>工作表</th><th>行号</th><th>列名</th><th>错误代码</th><th>错误说明</th></tr></thead>
              <tbody>
                {status.errors.map((error, index) => (
                  <tr key={`${error.sheet}:${error.row ?? "none"}:${error.column ?? "none"}:${index}`}>
                    <td>{error.sheet}</td>
                    <td>{error.row ?? ""}</td>
                    <td>{error.column ?? ""}</td>
                    <td>{error.code}</td>
                    <td>{error.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {preview && (
        <section aria-label="导入摘要">
          <h3>导入摘要</h3>
          <dl>
            <div><dt>文件名</dt><dd>{status.fileName}</dd></div>
            <div><dt>公式身份</dt><dd>{status.dataset.formulaId}</dd></div>
            <div><dt>Dataset ID</dt><dd>{status.dataset.datasetId}</dd></div>
            <div><dt>章节数量</dt><dd>{status.dataset.chapters.length}</dd></div>
            <div><dt>Candidate 数量</dt><dd>{status.dataset.candidates.length}</dd></div>
            <div><dt>正式 Step 数量</dt><dd>{status.dataset.formalStepCount}</dd></div>
            <div><dt>来源 Revision</dt><dd>{status.revisionId}</dd></div>
            <div><dt>临时导入状态</dt><dd>SQLite 深度比较通过；临时数据已保留</dd></div>
            <div><dt>文件 SHA-256</dt><dd>{status.sourceHash}</dd></div>
          </dl>
          <SharedThemeChainResearchView
            state={{ kind: "ready", model: status.model }}
            selectedNavigationItemId={status.model.navigationItems[0]?.id ?? null}
            selectedStepId={null}
            onOpenScriptureReference={onOpenScriptureReference}
          />
        </section>
      )}
    </section>
  );
}
