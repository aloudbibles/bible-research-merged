import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import { parseCandidateThemeChainWorkbook } from "../../application/themeChainExcel/parseCandidateThemeChainWorkbook.js";
import type { CandidateThemeChainParseError, CandidateThemeChainWorkbookMetadata } from "../../application/themeChainExcel/parseCandidateThemeChainWorkbook.js";
import { presentCandidateDatasetForThemeChainPreview } from "../../application/themeChainExcel/presentCandidateDatasetForThemeChainPreview.js";
import { validateThemeChainAbsoluteChapterPairs, type ThemeChainAbsoluteChapterValidation } from "../../application/themeChainExcel/validateThemeChainAbsoluteChapterPairs.js";
import type { ThemeChainPresentationModel } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type {
  CandidateDataset,
  FormulaImportCapability,
  FormulaImportSavedMetadata,
} from "../../application/themeChainExcel/FormulaImportCapability.js";
import { FormulaImportCapabilityError } from "../../application/themeChainExcel/FormulaImportCapability.js";
import type { ThemeChainScriptureNavigationHandler } from "./ThemeChainScriptureGroups.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";
import "./themeChainPresentation.css";

export interface N447ExcelImportViewProps {
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly formulaImportCapability?: FormulaImportCapability;
  readonly sha256Provider?: (bytes: Uint8Array) => Promise<string>;
  readonly open?: boolean;
  readonly onClose?: () => void;
  readonly onCandidateModel?: (model: ThemeChainPresentationModel, dataset: CandidateDataset) => void;
  readonly onSaveAvailabilityChange?: (available: boolean) => void;
  readonly showSaveButton?: boolean;
  readonly targetFormulaExpression?: string;
}

export interface N447ExcelImportViewHandle {
  saveSavedSqlite(): Promise<void>;
}

type ImportStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "parsing"; readonly fileName: string }
  | { readonly kind: "importing"; readonly fileName: string }
  | { readonly kind: "preview"; readonly fileName: string; readonly sourceHash: string; readonly revisionId: string; readonly dataset: CandidateDataset; readonly model: ThemeChainPresentationModel; readonly metadata: CandidateThemeChainWorkbookMetadata; readonly sessionId: string | null }
  | { readonly kind: "error"; readonly fileName: string | null; readonly message: string; readonly errors: readonly CandidateThemeChainParseError[]; readonly absoluteChapterValidation?: ThemeChainAbsoluteChapterValidation };

async function defaultSha256(bytes: Uint8Array): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

interface ImportOperation {
  readonly id: number;
  readonly abortController: AbortController;
  sessionId: string | null;
  cleanupRequested: boolean;
  cleanupPromise: Promise<void> | null;
  confirmPending: boolean;
}

interface OpenedSavedPreview {
  readonly fileName: string;
  readonly dataset: CandidateDataset;
  readonly metadata: FormulaImportSavedMetadata | null;
  readonly model: ThemeChainPresentationModel;
}

type SavedBusy = "idle" | "saving" | "opening";

interface SavedUiError {
  readonly code: string;
  readonly message: string;
}

export const N447ExcelImportView = forwardRef<N447ExcelImportViewHandle, N447ExcelImportViewProps>(function N447ExcelImportView({
  onOpenScriptureReference,
  formulaImportCapability,
  sha256Provider = defaultSha256,
  open = true,
  onClose,
  onCandidateModel,
  onSaveAvailabilityChange,
  showSaveButton = true,
  targetFormulaExpression: _targetFormulaExpression = "n+447",
}: N447ExcelImportViewProps, ref) {
  const { t } = useInterfaceLanguage();
  const [status, setStatus] = useState<ImportStatus>({ kind: "idle" });
  const [format, setFormat] = useState<"excel" | "saved-sqlite" | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const generation = useRef(0);
  const activeOperationRef = useRef<ImportOperation | null>(null);
  const savedGeneration = useRef(0);
  const savedFileInputRef = useRef<HTMLInputElement | null>(null);
  const openedPreviewUrls = useRef(new Set<string>());
  const [savedBusy, setSavedBusy] = useState<SavedBusy>("idle");
  const [openedPreview, setOpenedPreview] = useState<OpenedSavedPreview | null>(null);
  const [savedError, setSavedError] = useState<SavedUiError | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const effectiveTargetFormulaExpression = "n+447";

  const cleanupOperation = (operation: ImportOperation): Promise<void> => {
    operation.cleanupRequested = true;
    operation.abortController.abort();
    if (operation.cleanupPromise) return operation.cleanupPromise;
    if (!operation.sessionId) return Promise.resolve();
    operation.cleanupPromise = (async () => {
      const sessionId = operation.sessionId;
      operation.sessionId = null;
      if (activeOperationRef.current === operation) {
        activeOperationRef.current = null;
      }
      if (sessionId) await formulaImportCapability?.disposeSession(sessionId).catch(() => undefined);
    })();
    return operation.cleanupPromise;
  };

  useEffect(() => () => {
    generation.current += 1;
    savedGeneration.current += 1;
    const operation = activeOperationRef.current;
    for (const url of openedPreviewUrls.current) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Best-effort cleanup.
      }
    }
    openedPreviewUrls.current.clear();
    if (operation) void cleanupOperation(operation);
  }, []);

  useEffect(() => {
    onSaveAvailabilityChange?.(status.kind === "preview");
  }, [status.kind, onSaveAvailabilityChange]);

  useEffect(() => {
    if (!open) return;
    const previousActiveElement = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const dialog = dialogRef.current;
    dialog?.focus();
    const getFocusableElements = (): HTMLElement[] => {
      if (!dialog) return [];
      const candidates = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ));
      return candidates.filter((element) =>
        element.getAttribute("aria-hidden") !== "true" &&
        element.closest("[hidden]") === null &&
        element.tabIndex >= 0);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelImport();
        return;
      }
      if (event.key === "Tab") {
        const focusable = getFocusableElements();
        if (focusable.length === 0) {
          event.preventDefault();
          dialog?.focus();
          return;
        }
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === dialog || !dialog?.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || active === dialog || !dialog?.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    dialog?.addEventListener("keydown", handleKeyDown);
    return () => {
      dialog?.removeEventListener("keydown", handleKeyDown);
      previousActiveElement?.focus();
    };
  }, [open]);

  const selectFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    generation.current += 1;
    savedGeneration.current += 1;
    setSavedBusy("idle");
    setSavedError(null);
    setOpenedPreview(null);
    const operation = activeOperationRef.current;
    if (operation) void cleanupOperation(operation);
    setSelectedFile(file);
    setStatus({ kind: "idle" });
  };

  const cancelImport = () => {
    generation.current += 1;
    savedGeneration.current += 1;
    setSavedBusy("idle");
    setSavedError(null);
    setOpenedPreview(null);
    const operation = activeOperationRef.current;
    if (operation) void cleanupOperation(operation);
    setSelectedFile(null);
    setFormat(null);
    setStatus({ kind: "idle" });
    onClose?.();
  };

  const reselectFile = () => {
    cancelImport();
  };

  const readableSavedError = (error: unknown, fallback: string): SavedUiError => {
    if (error instanceof FormulaImportCapabilityError) {
      return { code: error.code, message: error.message };
    }
    if (error instanceof Error) {
      return { code: "INVALID_SQLITE_FILE", message: error.message };
    }
    return { code: "INVALID_SQLITE_FILE", message: fallback };
  };

  const saveSavedSqlite = async () => {
    if (status.kind !== "preview" || savedBusy !== "idle") return;
    if (!status.sessionId || !formulaImportCapability) return;
    const operationGeneration = ++savedGeneration.current;
    setSavedBusy("saving");
    setSavedError(null);

    try {
      const saved = await formulaImportCapability.save(status.dataset);
      const bytes = saved.bytes;
      if (savedGeneration.current !== operationGeneration) return;
      if (bytes.byteLength === 0) {
        throw new FormulaImportCapabilityError("INVALID_SQLITE_FILE", "导出的 SQLite 字节为空。");
      }

      if (typeof URL.createObjectURL !== "function") {
        throw new Error("当前浏览器不支持 SQLite 下载。");
      }
      const blob = new Blob([new Uint8Array(bytes)], { type: "application/vnd.sqlite3" });
      const url = URL.createObjectURL(blob);
      openedPreviewUrls.current.add(url);
      if (savedGeneration.current !== operationGeneration) {
        URL.revokeObjectURL(url);
        openedPreviewUrls.current.delete(url);
        return;
      }
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "brm-theme-chain-v1.sqlite";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      globalThis.setTimeout(() => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Best-effort cleanup.
        }
        openedPreviewUrls.current.delete(url);
      }, 0);
      setSavedBusy("idle");
    } catch (error: unknown) {
      if (savedGeneration.current !== operationGeneration) return;
      setSavedError(readableSavedError(error, "Saved SQLite 导出失败。"));
      setSavedBusy("idle");
    }
  };

  useImperativeHandle(ref, () => ({
    saveSavedSqlite,
  }), [status, savedBusy]);

  const openSavedSqlite = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    const operationGeneration = ++savedGeneration.current;
    setSavedBusy("opening");
    setSavedError(null);
    setOpenedPreview(null);

    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (savedGeneration.current !== operationGeneration) return;
      if (!formulaImportCapability) {
        throw new FormulaImportCapabilityError("DISPOSED", "Formula import capability is unavailable.");
      }
      const opened = await formulaImportCapability.open(bytes);
      const dataset = opened.dataset;
      const metadata = opened.metadata;
      if (savedGeneration.current !== operationGeneration) return;
      const candidateRevision = dataset.candidates.find(
        (candidate) => typeof candidate.provenance?.revisionId === "string",
      )?.provenance.revisionId;
      const revisionId = candidateRevision ?? `revision:saved-sqlite:${dataset.datasetId}`;
      const model = presentCandidateDatasetForThemeChainPreview(dataset, revisionId);
      if (savedGeneration.current !== operationGeneration) return;
      setOpenedPreview({
        fileName: file.name,
        dataset,
        metadata,
        model,
      });
      onCandidateModel?.(model, dataset);
      setSavedBusy("idle");
      onClose?.();
    } catch (error: unknown) {
      if (savedGeneration.current !== operationGeneration) return;
      setSavedError(readableSavedError(error, "Saved SQLite 打开失败。"));
      setSavedBusy("idle");
    }
  };

  const importFile = async () => {
    if (!selectedFile) return;
    const fileName = selectedFile.name;
    const currentGeneration = ++generation.current;
    const previousOperation = activeOperationRef.current;
    if (previousOperation) void cleanupOperation(previousOperation);
    const operation: ImportOperation = {
      id: currentGeneration,
      abortController: new AbortController(),
      sessionId: null,
      cleanupRequested: false,
      cleanupPromise: null,
      confirmPending: false,
    };
    activeOperationRef.current = operation;
    if (generation.current !== operation.id) return;
    setStatus({ kind: "parsing", fileName });

    let workbook: XLSX.WorkBook | null = null;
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
      workbook = XLSX.read(bytes, {
        type: "array",
        cellText: true,
        cellFormula: true,
        raw: true,
      });
      const parsed = parseCandidateThemeChainWorkbook({
        workbook,
        sourceFileName: fileName,
        sourceHash,
        targetFormulaExpression: effectiveTargetFormulaExpression,
      });
      if (generation.current !== operation.id || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const model = presentCandidateDatasetForThemeChainPreview(parsed.dataset, parsed.metadata.revisionId);
      if (generation.current !== operation.id || activeOperationRef.current !== operation) return;
      setStatus({
        kind: "preview",
        fileName,
        sourceHash,
        revisionId: parsed.metadata.revisionId,
        dataset: parsed.dataset,
        model,
        metadata: parsed.metadata,
        sessionId: null,
      });
    } catch (error: unknown) {
      const isCurrent = generation.current === operation.id && activeOperationRef.current === operation;
      await cleanupOperation(operation);
      if (!isCurrent) return;
      if (error instanceof Object && "errors" in error) {
        const parseError = error as { errors: readonly CandidateThemeChainParseError[] };
        const validationCodes = new Set<CandidateThemeChainParseError["code"]>([
          "ABSOLUTE_CHAPTER_VALIDATION",
          "MISSING_PAIR",
          "DUPLICATE_PAIR",
          "UNKNOWN_BOOK",
          "INVALID_CHAPTER",
          "DIFFERENCE_MISMATCH",
          "FORMULA_MISMATCH",
        ]);
        const hasValidationFailure = parseError.errors.some((item) => validationCodes.has(item.code));
        let absoluteChapterValidation: ThemeChainAbsoluteChapterValidation | undefined;
        if (hasValidationFailure && workbook) {
          const sheet = workbook.Sheets["01_主题总表"];
          if (sheet) {
            const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
              header: 1,
              defval: null,
              raw: false,
            });
            const pairs = rows.slice(1).flatMap((row, index) => {
              const chapterSequence = typeof row[0] === "number"
                ? row[0]
                : typeof row[0] === "string" && /^\d+$/u.test(row[0])
                  ? Number(row[0])
                  : null;
              if (chapterSequence === null) return [];
              return [{
                sourceRow: index + 2,
                chapterSequence,
                referenceA: typeof row[1] === "string" ? row[1] : null,
                referenceB: typeof row[2] === "string" ? row[2] : null,
              }];
            });
            if (pairs.length === 4) {
              absoluteChapterValidation = validateThemeChainAbsoluteChapterPairs({
                targetFormulaExpression: effectiveTargetFormulaExpression,
                pairs,
              });
            }
          }
        }
        setStatus({
          kind: "error",
          fileName,
          message: "Excel 解析失败。",
          errors: parseError.errors,
          absoluteChapterValidation,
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

  const confirmImport = async () => {
    if (status.kind !== "preview") return;
    if (status.metadata.absoluteChapterValidation?.passed !== true) return;
    if (!formulaImportCapability) {
      setStatus({
        kind: "error",
        fileName: status.fileName,
        message: "Formula import capability is unavailable.",
        errors: [],
        absoluteChapterValidation: status.metadata.absoluteChapterValidation,
      });
      return;
    }
    const operation = activeOperationRef.current;
    if (!operation || operation.cleanupRequested) return;
    if (operation.confirmPending) return;
    operation.confirmPending = true;
    const operationGeneration = generation.current;
    setStatus({ kind: "importing", fileName: status.fileName });
    try {
      const confirmed = await formulaImportCapability.confirm({
        dataset: status.dataset,
        sourceFileName: status.fileName,
        sourceHash: status.sourceHash,
        signal: operation.abortController.signal,
      });
      operation.sessionId = confirmed.sessionId;
      if (generation.current !== operationGeneration || activeOperationRef.current !== operation) {
        await cleanupOperation(operation);
        return;
      }
      const model = presentCandidateDatasetForThemeChainPreview(confirmed.dataset, status.revisionId);
      if (generation.current !== operationGeneration ||
          activeOperationRef.current !== operation ||
          operation.cleanupRequested) {
        await cleanupOperation(operation);
        return;
      }
      setStatus({
        ...status,
        kind: "preview",
        dataset: confirmed.dataset,
        model,
        sessionId: confirmed.sessionId,
      });
      onCandidateModel?.(model, confirmed.dataset);
      onClose?.();
    } catch (error: unknown) {
      if (generation.current !== operationGeneration ||
          activeOperationRef.current !== operation ||
          operation.cleanupRequested) {
        operation.sessionId ??= formulaImportCapability.getActiveSessionId();
        await cleanupOperation(operation);
        return;
      }
      await cleanupOperation(operation);
      setStatus({
        kind: "error",
        fileName: status.fileName,
        message: error instanceof Error ? error.message : "Excel 导入失败。",
        errors: [],
        absoluteChapterValidation: status.metadata.absoluteChapterValidation,
      });
    } finally {
      operation.confirmPending = false;
    }
  };

  const preview = status.kind === "preview";

  if (!open) return null;

  return (
    <div className="theme-chain-import-modal-backdrop" role="presentation">
      <div
        ref={dialogRef}
        className="n447-excel-import"
        role="dialog"
        aria-modal="true"
        aria-labelledby="theme-chain-import-title"
        tabIndex={-1}
      >
      <h2 id="theme-chain-import-title">{t("themeChain.import.title")}</h2>
      <p aria-label={t("themeChain.import.targetFormulaAria")}>{t("themeChain.import.targetFormula")}：<strong>{effectiveTargetFormulaExpression}</strong></p>
      <div className="n447-excel-import-format" role="radiogroup" aria-label={t("themeChain.import.formatAria")}>
        <button type="button" role="radio" aria-checked={format === "excel"} onClick={() => setFormat("excel")}>
          Excel (.xlsx)
        </button>
        <button type="button" role="radio" aria-checked={format === "saved-sqlite"} onClick={() => setFormat("saved-sqlite")}>
          Saved SQLite (.sqlite / .db)
        </button>
      </div>
      {format === null && (
        <p role="status">{t("themeChain.import.selectFormat")}</p>
      )}
      <div className="n447-excel-import-actions">
        {format === "excel" && (
          <>
            <label>
              {t("themeChain.import.selectExcel")}
              <input
                aria-label={t("themeChain.import.selectExcel")}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={selectFile}
              />
            </label>
            <button type="button" onClick={() => void importFile()} disabled={!selectedFile || status.kind === "parsing" || status.kind === "importing"}>
              {t("themeChain.import.import")}
            </button>
            <button
              type="button"
              onClick={() => void confirmImport()}
              disabled={status.kind !== "preview" ||
                status.metadata.absoluteChapterValidation?.passed !== true}
            >
              {t("themeChain.import.confirm")}
            </button>
          </>
        )}
        {format === "saved-sqlite" && (
          <>
            <button type="button" onClick={() => savedFileInputRef.current?.click()} disabled={savedBusy === "saving" || savedBusy === "opening"}>
              {t("themeChain.import.openSqlite")}
            </button>
            <input
              ref={savedFileInputRef}
              aria-label={t("themeChain.import.selectSavedSqlite")}
              type="file"
              accept=".sqlite,.db,application/vnd.sqlite3"
              onChange={(event) => void openSavedSqlite(event)}
              style={{ display: "none" }}
            />
          </>
        )}
        {preview && showSaveButton && (
          <button type="button" onClick={() => void saveSavedSqlite()} disabled={status.kind !== "preview" || !status.sessionId || !formulaImportCapability || savedBusy !== "idle"}>
            {t("themeChain.import.saveSqlite")}
          </button>
        )}
        <button type="button" onClick={cancelImport}>{t("themeChain.import.cancel")}</button>
        <button type="button" onClick={reselectFile}>{t("themeChain.import.reselect")}</button>
        {onClose && <button type="button" onClick={cancelImport}>{t("themeChain.import.close")}</button>}
      </div>
      {selectedFile && status.kind !== "preview" && <p role="status">{t("themeChain.import.selected", { fileName: selectedFile.name })}</p>}
      {status.kind === "parsing" && <p role="status">{t("themeChain.import.parsing", { fileName: status.fileName })}</p>}
      {status.kind === "importing" && <p role="status">{t("themeChain.import.importing", { fileName: status.fileName })}</p>}
      {savedBusy === "saving" && <p role="status">{t("themeChain.import.saving")}</p>}
      {savedBusy === "opening" && <p role="status">{t("themeChain.import.opening")}</p>}
      {savedError && (
        <section className="n447-excel-import-error" role="alert" aria-label={t("themeChain.import.savedErrorAria")}>
          <h3>{t("themeChain.import.savedErrorTitle")}</h3>
          <p>{savedError.code}</p>
          <p>{savedError.message}</p>
        </section>
      )}
      {status.kind === "error" && (
        <section className="n447-excel-import-error" role="alert" aria-label={t("themeChain.import.errorAria")}>
          <h3>{t("themeChain.import.parseFailed")}</h3>
          <p>{status.message}</p>
          {status.errors.length > 0 && (
            <table>
              <thead><tr><th>{t("themeChain.import.sheet")}</th><th>{t("themeChain.import.row")}</th><th>{t("themeChain.import.column")}</th><th>{t("themeChain.import.errorCode")}</th><th>{t("themeChain.import.errorMessage")}</th></tr></thead>
              <tbody>
                {status.errors.map((error, index) => (
                  <tr key={`${error.sheet}:${error.row ?? "none"}:${error.column ?? "none"}:${index}`}>
                    <td>{error.sheet}</td><td>{error.row ?? ""}</td><td>{error.column ?? ""}</td>
                    <td>{error.code}</td><td>{error.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
      {status.kind === "idle" && format === null && <p role="status">{t("themeChain.import.selectFormatStatus")}</p>}
      {(status.kind === "preview" || status.kind === "error") &&
       (status.kind === "preview"
         ? status.metadata.absoluteChapterValidation
         : status.absoluteChapterValidation) && (
        <section aria-label={t("themeChain.import.validationAria")}>
          <h3>{t("themeChain.import.validationTitle")}</h3>
          <p role="status">
            {t("themeChain.import.targetDifference")}：{status.kind === "preview"
              ? status.metadata.absoluteChapterValidation?.targetDifference
              : status.absoluteChapterValidation?.targetDifference}；
            {(status.kind === "preview"
              ? status.metadata.absoluteChapterValidation?.passed
              : status.absoluteChapterValidation?.passed) ? t("themeChain.import.allPassed") : t("themeChain.import.hasFailure")}
          </p>
          <table>
            <thead>
              <tr>
                <th>{t("themeChain.import.sourceRow")}</th><th>{t("themeChain.import.scriptureA")}</th><th>{t("themeChain.import.scriptureB")}</th>
                <th>{t("themeChain.import.absoluteA")}</th><th>{t("themeChain.import.absoluteB")}</th><th>{t("themeChain.import.actualDifference")}</th>
                <th>{t("themeChain.import.targetDifferenceColumn")}</th><th>{t("themeChain.import.result")}</th><th>{t("themeChain.import.errorReason")}</th>
              </tr>
            </thead>
            <tbody>
              {(status.kind === "preview"
                ? status.metadata.absoluteChapterValidation?.pairs
                : status.absoluteChapterValidation?.pairs)?.map((pair) => (
                <tr key={`${pair.sourceRow}:${pair.chapterSequence ?? "none"}`}>
                  <td>{pair.sourceRow}</td>
                  <td>{pair.bookA ?? ""} {pair.chapterA ?? ""}</td>
                  <td>{pair.bookB ?? ""} {pair.chapterB ?? ""}</td>
                  <td>{pair.absoluteA ?? ""}</td>
                  <td>{pair.absoluteB ?? ""}</td>
                  <td>{pair.absoluteDifference ?? ""}</td>
                  <td>{pair.targetDifference}</td>
                  <td>{pair.passed ? "PASS" : "FAIL"}</td>
                  <td>{pair.errorReason ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {!onCandidateModel && openedPreview && (
        <section aria-label={t("themeChain.import.openedSummaryAria")}>
          <h3>{t("themeChain.import.openedSummary")}</h3>
          <dl>
            <div><dt>{t("themeChain.import.fileName")}</dt><dd>{openedPreview.fileName}</dd></div>
            {openedPreview.metadata && (
              <>
                <div><dt>{t("themeChain.import.formulaId")}</dt><dd>{openedPreview.metadata.formulaId}</dd></div>
                <div><dt>{t("themeChain.import.datasetId")}</dt><dd>{openedPreview.metadata.datasetId}</dd></div>
                <div><dt>{t("themeChain.import.chapterCount")}</dt><dd>{openedPreview.metadata.chapterCount}</dd></div>
                <div><dt>{t("themeChain.import.candidateCount")}</dt><dd>{openedPreview.metadata.candidateCount}</dd></div>
                <div><dt>{t("themeChain.import.formalStepCount")}</dt><dd>{openedPreview.metadata.formalStepCount}</dd></div>
                <div><dt>{t("themeChain.import.sourceSha")}</dt><dd>{openedPreview.metadata.sourceHash}</dd></div>
              </>
            )}
          </dl>
        </section>
      )}
      {!onCandidateModel && preview && (
        <section aria-label={t("themeChain.import.previewSummaryAria")}>
          <h3>{t("themeChain.import.previewSummary")}</h3>
          <dl>
            <div><dt>{t("themeChain.import.fileName")}</dt><dd>{status.fileName}</dd></div>
            <div><dt>{t("themeChain.import.formulaIdentity")}</dt><dd>{status.dataset.formulaId}</dd></div>
            <div><dt>{t("themeChain.import.datasetId")}</dt><dd>{status.dataset.datasetId}</dd></div>
            <div><dt>{t("themeChain.import.chapterCount")}</dt><dd>{status.dataset.chapters.length}</dd></div>
            <div><dt>{t("themeChain.import.candidateCount")}</dt><dd>{status.dataset.candidates.length}</dd></div>
            <div><dt>{t("themeChain.import.formalStepCount")}</dt><dd>{status.dataset.formalStepCount}</dd></div>
            <div><dt>{t("themeChain.import.revision")}</dt><dd>{status.revisionId}</dd></div>
            <div><dt>{t("themeChain.import.tempStatus")}</dt><dd>{t("themeChain.import.tempStatusValue")}</dd></div>
            <div><dt>{t("themeChain.import.fileSha")}</dt><dd>{status.sourceHash}</dd></div>
          </dl>
        </section>
      )}
      </div>
    </div>
  );
});

export const ThemeChainImportView = N447ExcelImportView;
