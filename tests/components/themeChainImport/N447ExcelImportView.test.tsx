// @vitest-environment jsdom
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as XLSX from "xlsx";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { N447ExcelImportView } from "../../../src/features/themeChainPresentation/N447ExcelImportView.js";
import { SqliteThemeChainImportStaging, type CandidateDataset, type ThemeChainImportStaging } from "../../../src/platform/sqlite/SqliteThemeChainImportStaging.js";
import { createBrowserFormulaImportCapability } from "../../../src/platform/browser/createBrowserFormulaImportCapability.js";
import type { FormulaImportCapability } from "../../../src/application/themeChainExcel/FormulaImportCapability.js";

let wasmBinary: Uint8Array;
let realFormulaImportCapability: FormulaImportCapability;

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  wasmBinary = new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
  realFormulaImportCapability = createBrowserFormulaImportCapability({ wasmBinary });
});

afterEach(cleanup);

function workbookFile(bytes: Uint8Array, name = "n447.xlsx"): File {
  const file = new File([bytes.slice().buffer], name, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  Object.defineProperty(file, "arrayBuffer", {
    value: async () => bytes.slice().buffer,
    configurable: true,
  });
  return file;
}

function makeWorkbook(includeCandidates = true, absoluteDifferenceMismatch = false): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "书卷A章节", "书卷B章节", "共同主题词", "共同问题", "主要支持", "反证与限制", "研究状态", "下一章递进", "来源记录ID", "主题链ID", "章主题ID"],
    ...Array.from({ length: 4 }, (_, index) => [
      index + 1,
      `赛${index + 1}`,
      `得${absoluteDifferenceMismatch && index === 0 ? index + 2 : index + 1}`,
      `主题${index + 1}`,
      `共同问题${index + 1}`, "主要支持", "反证", "候选", "下一章",
      `record:${index + 1}`, "主题链:n447", `chapter-theme:n447:${String(index + 1).padStart(2, "0")}`,
    ]),
  ]), "01_主题总表");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "书卷A正序动作链", "书卷B正序动作链", "候选总数", "已确认Step数", "对应范围/边界", "研究判定", "未解决问题", "来源记录ID", "章主题ID"],
  ]), "02_逐章复核");
  if (includeCandidates) {
    const rows: unknown[][] = [["来源记录ID", "章节", "候选编号", "经文A", "A提出的问题/观察", "经文B", "B观察事实", "对应等级", "证据性质", "限制与待核查", "候选状态", "原始来源", "主题链ID", "章主题ID", "候选内部ID", "候选分类", "正式Step分类"]];
    for (let chapter = 1; chapter <= 4; chapter += 1) {
      for (let candidate = 1; candidate <= 9; candidate += 1) {
        const number = String(candidate).padStart(2, "0");
        rows.push([
          `record:${chapter}:${number}`, chapter, `A${number}`, `赛${chapter}:1-2`,
          `观察A ${chapter}-${number}`, `得${chapter}:1-2`, `观察B ${chapter}-${number}`,
          "中", "叙述事实", "待核查", "候选（未确认）", `N447-${chapter}-${number}`,
          "主题链:n447", `chapter-theme:n447:${String(chapter).padStart(2, "0")}`,
          `candidate:n447:${String(chapter).padStart(2, "0")}:A${number}`,
          "RESEARCH_CANDIDATE", "NOT_CONFIRMED_STEP",
        ]);
      }
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), "03_候选与证据");
  }
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "Step序号", "共同焦点", "经文A", "观察A", "经文B", "观察B", "互补/呼应", "强度", "反证与限制", "解读", "来源候选ID", "确认依据", "Step内部ID", "Step分类"],
  ]), "04_已确认步骤");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "记录类型", "焦点", "经文A", "观察A", "经文B", "观察B", "内容/反证/推进", "来源ID", "状态", "章主题ID", "补充记录内部ID"],
  ]), "05_逐章补充记录");
  return workbook;
}

function xlsxFile(includeCandidates = true): File {
  const bytes = new Uint8Array(XLSX.write(makeWorkbook(includeCandidates), { bookType: "xlsx", type: "array" }));
  return workbookFile(bytes);
}

function mismatchedXlsxFile(): File {
  const bytes = new Uint8Array(XLSX.write(makeWorkbook(true, true), { bookType: "xlsx", type: "array" }));
  return workbookFile(bytes);
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function openRealStaging(): Promise<SqliteThemeChainImportStaging> {
  return SqliteThemeChainImportStaging.open({ wasmBinary });
}

function capabilityForStaging(staging: ThemeChainImportStaging): FormulaImportCapability {
  let activeSessionId: string | null = null;
  return {
    getActiveSessionId: () => activeSessionId,
    confirm: async (input) => {
      const session = await staging.createSession({
        formulaId: input.dataset.formulaId,
        datasetId: input.dataset.datasetId,
        sourceFileName: input.sourceFileName,
        sourceHash: input.sourceHash,
      });
      activeSessionId = session.sessionId;
      if (session.status === "CREATED") {
        if (input.signal?.aborted) throw new Error("cancelled");
        await staging.writeCandidateDataset(session.sessionId, input.dataset);
      }
      if (input.signal?.aborted) throw new Error("cancelled");
      const dataset = await staging.readCandidateDataset(session.sessionId);
      if (input.signal?.aborted) throw new Error("cancelled");
      const comparison = staging.compareCandidateDataset(input.dataset, dataset);
      if (!comparison.equal) throw new Error(`SQLite 深度比较失败：${comparison.mismatches.map((item) => item.path).join(", ")}`);
      return { status: session.status, sessionId: session.sessionId, dataset };
    },
    save: async () => {
      throw new Error("Synthetic staging capability does not export SQLite.");
    },
    open: async () => {
      throw new Error("Synthetic staging capability does not open SQLite.");
    },
    disposeSession: async (sessionId) => {
      const target = sessionId ?? activeSessionId;
      if (!target) return;
      if (activeSessionId === target) activeSessionId = null;
      await staging.deleteSession(target).catch(() => undefined);
      await staging.close().catch(() => undefined);
    },
    dispose: async () => {
      await staging.close().catch(() => undefined);
    },
  };
}

function selectExcelAndImport(file: File) {
  fireEvent.click(screen.getByRole("radio", { name: "Excel (.xlsx)" }));
  fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "导入" }));
}

describe("N447ExcelImportView unified data operation", () => {
  it("starts with no preselected import format", () => {
    render(<N447ExcelImportView />);
    expect(screen.getByRole("radio", { name: "Excel (.xlsx)" })).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("radio", { name: "Saved SQLite (.sqlite / .db)" })).toHaveAttribute("aria-checked", "false");
  });

  it("imports Excel, validates staging, and passes a candidate model to the shared workspace", async () => {
    const onCandidateModel = vi.fn();
    const onClose = vi.fn();
    render(<N447ExcelImportView formulaImportCapability={realFormulaImportCapability} sha256Provider={async () => "b".repeat(64)} onCandidateModel={onCandidateModel} onClose={onClose} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(onCandidateModel).toHaveBeenCalledOnce());
    const [model, dataset] = onCandidateModel.mock.calls[0]!;
    expect(model.navigationItems).toHaveLength(4);
    expect(model.researchCandidates).toHaveLength(36);
    expect(dataset.formalStepCount).toBe(0);
    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
  });

  it("shows structured Excel errors without publishing the research model", async () => {
    render(<N447ExcelImportView formulaImportCapability={realFormulaImportCapability} sha256Provider={async () => "c".repeat(64)} />);
    selectExcelAndImport(xlsxFile(false));
    expect(await screen.findByRole("alert", { name: "导入错误" })).toBeVisible();
    expect(screen.getByText("03_候选与证据")).toBeVisible();
  });

  it("cancels and cleans a temporary import session", async () => {
    const deleteSession = vi.fn();
    const close = vi.fn();
    const createSession = vi.fn(async () => ({ status: "CREATED" as const, sessionId: "session-cancel" }));
    const staging: ThemeChainImportStaging = {
      createSession,
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: async (): Promise<CandidateDataset> => ({
        formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0,
      }),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession: async (sessionId) => { deleteSession(sessionId); },
      close: async () => { close(); },
    };
    render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(createSession).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("session-cancel"));
  });

  it("closes temporary SQLite on unmount", async () => {
    const close = vi.fn();
    const staging: ThemeChainImportStaging = {
      createSession: async () => ({ status: "CREATED", sessionId: "session-unmount" }),
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: async () => ({} as CandidateDataset),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession: async () => undefined,
      close,
    };
    const rendered = render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(staging.createSession).toBeDefined());
    rendered.unmount();
    await waitFor(() => expect(close).toHaveBeenCalled());
  });

  it("opens Saved SQLite format only after explicit selection", () => {
    render(<N447ExcelImportView />);
    fireEvent.click(screen.getByRole("radio", { name: "Saved SQLite (.sqlite / .db)" }));
    expect(screen.getByRole("button", { name: "打开 SQLite" })).toBeVisible();
  });

  it("does not render any shared research layout internally", () => {
    render(<N447ExcelImportView />);
    expect(screen.queryByRole("heading", { name: "Theme Chain research workspace" })).not.toBeInTheDocument();
  });

  it("DIALOG-01: opens with focus inside the dialog", () => {
    render(<N447ExcelImportView />);
    expect(screen.getByRole("dialog", { name: "导入 Theme Chain" })).toHaveFocus();
  });

  it("DIALOG-02: Tab and Shift+Tab keep focus inside the dialog", () => {
    render(<N447ExcelImportView />);
    const dialog = screen.getByRole("dialog", { name: "导入 Theme Chain" });
    const formatButtons = screen.getAllByRole("radio");
    formatButtons[0]!.focus();
    for (let index = 0; index < 12; index += 1) {
      fireEvent.keyDown(dialog, { key: "Tab", shiftKey: index % 2 === 1 });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });

  it("DIALOG-03: Escape closes and restores focus to the opener", async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>打开导入</button>
          <N447ExcelImportView open={open} onClose={() => setOpen(false)} />
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "打开导入" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog", { name: "导入 Theme Chain" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(opener).toHaveFocus();
  });

  it("DIALOG-04: validation failure preserves four pairs and disables confirmation", async () => {
    render(<N447ExcelImportView formulaImportCapability={realFormulaImportCapability} sha256Provider={async () => "d".repeat(64)} />);
    selectExcelAndImport(mismatchedXlsxFile());
    const alert = await screen.findByRole("alert", { name: "导入错误" });
    expect(alert).toBeVisible();
    expect(screen.getByRole("region", { name: "四组绝对章校验结果" })).toBeVisible();
    const validationRegion = screen.getByRole("region", { name: "四组绝对章校验结果" });
    expect(validationRegion.querySelectorAll("tbody tr")).toHaveLength(4);
    expect(screen.getAllByText("FAIL").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "确认导入" })).toBeDisabled();
  });

  it("DIALOG-05: validation failure never calls stagingFactory", async () => {
    const confirm = vi.fn();
    const capability: FormulaImportCapability = {
      getActiveSessionId: () => null,
      confirm,
      save: vi.fn(),
      open: vi.fn(),
      disposeSession: vi.fn(),
      dispose: vi.fn(),
    };
    render(<N447ExcelImportView formulaImportCapability={capability} sha256Provider={async () => "e".repeat(64)} />);
    selectExcelAndImport(mismatchedXlsxFile());
    await screen.findByRole("alert", { name: "导入错误" });
    expect(confirm).not.toHaveBeenCalled();
  });

  it("DIALOG-06: cancellation during createSession prevents writes", async () => {
    const createSession = deferred<{ readonly status: "CREATED"; readonly sessionId: string }>();
    const writeCandidateDataset = vi.fn(async () => undefined);
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(() => createSession.promise),
      writeCandidateDataset,
      readCandidateDataset: async (): Promise<CandidateDataset> => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 }),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession,
      close,
    };
    const onCandidateModel = vi.fn();
    render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} onCandidateModel={onCandidateModel} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(staging.createSession).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    createSession.resolve({ status: "CREATED", sessionId: "session-create-cancel" });
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("session-create-cancel"));
    expect(writeCandidateDataset).not.toHaveBeenCalled();
    expect(onCandidateModel).not.toHaveBeenCalled();
  });

  it("DIALOG-07: cancellation during write prevents model publication and cleans Session", async () => {
    const writeCandidateDataset = deferred<void>();
    const readCandidateDataset = vi.fn(async (): Promise<CandidateDataset> => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 }));
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: async () => ({ status: "CREATED", sessionId: "session-write-cancel" }),
      writeCandidateDataset: vi.fn(() => writeCandidateDataset.promise),
      readCandidateDataset,
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession,
      close,
    };
    const onCandidateModel = vi.fn();
    render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} onCandidateModel={onCandidateModel} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(staging.writeCandidateDataset).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    writeCandidateDataset.resolve();
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("session-write-cancel"));
    expect(readCandidateDataset).not.toHaveBeenCalled();
    expect(onCandidateModel).not.toHaveBeenCalled();
  });

  it("DIALOG-08: cancellation during read prevents model publication", async () => {
    const readCandidateDataset = deferred<CandidateDataset>();
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: async () => ({ status: "CREATED", sessionId: "session-read-cancel" }),
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: vi.fn(() => readCandidateDataset.promise),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession,
      close,
    };
    const onCandidateModel = vi.fn();
    render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} onCandidateModel={onCandidateModel} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));
    await waitFor(() => expect(staging.readCandidateDataset).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    readCandidateDataset.resolve({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 });
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("session-read-cancel"));
    expect(onCandidateModel).not.toHaveBeenCalled();
  });

  it("DIALOG-09: double confirmation creates only one Session", async () => {
    const createSession = vi.fn(async () => ({ status: "CREATED" as const, sessionId: "session-double" }));
    const staging: ThemeChainImportStaging = {
      createSession,
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: async (): Promise<CandidateDataset> => ({
        formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0,
      }),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession: async () => undefined,
      close: async () => undefined,
    };
    render(<N447ExcelImportView formulaImportCapability={capabilityForStaging(staging)} />);
    selectExcelAndImport(xlsxFile());
    await waitFor(() => expect(screen.getByRole("button", { name: "确认导入" })).toBeEnabled());
    const confirm = screen.getByRole("button", { name: "确认导入" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(createSession).toHaveBeenCalledOnce());
  });
});
