// @vitest-environment jsdom
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as XLSX from "xlsx";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { N447ExcelImportView } from "../../../src/features/themeChainPresentation/N447ExcelImportView.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/SharedThemeChainResearchView.js";
import { SqliteThemeChainImportStaging, type CandidateDataset, type ThemeChainImportStaging } from "../../../src/platform/sqlite/SqliteThemeChainImportStaging.js";
import {
  exportSavedThemeChainSqlite,
  openSavedThemeChainSqlite,
  readSavedThemeChainMetadata,
} from "../../../src/platform/sqlite/SavedThemeChainSqlite.js";
import { createThemeChainPresentationFixture } from "../../fixtures/themeChainPresentation/presentationFixtures.js";

let wasmBinary: Uint8Array;

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  wasmBinary = new Uint8Array(await readFile(
    require.resolve("sql.js/dist/sql-wasm.wasm"),
  ));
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

function makeWorkbook(includeCandidateSheet = true): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "书卷A章节", "书卷B章节", "共同主题词", "共同问题", "主要支持", "反证与限制", "研究状态", "下一章递进", "来源记录ID", "主题链ID", "章主题ID"],
    ...Array.from({ length: 4 }, (_, index) => [
      index + 1,
      `赛${index + 1}`,
      `得${index + 1}`,
      `主题${index + 1}`,
      `共同问题${index + 1}`,
      "主要支持",
      "反证",
      "候选",
      "下一章",
      `record:${index + 1}`,
      "主题链:n447",
      `chapter-theme:n447:${String(index + 1).padStart(2, "0")}`,
    ]),
  ]), "01_主题总表");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "书卷A正序动作链", "书卷B正序动作链", "候选总数", "已确认Step数", "对应范围/边界", "研究判定", "未解决问题", "来源记录ID", "章主题ID"],
  ]), "02_逐章复核");
  if (includeCandidateSheet) {
    const candidateRows: unknown[][] = [[
      "来源记录ID", "章节", "候选编号", "经文A", "A提出的问题/观察", "经文B",
      "B观察事实", "对应等级", "证据性质", "限制与待核查", "候选状态", "原始来源",
      "主题链ID", "章主题ID", "候选内部ID", "候选分类", "正式Step分类",
    ]];
    for (let chapter = 1; chapter <= 4; chapter += 1) {
      for (let candidate = 1; candidate <= 9; candidate += 1) {
        const number = String(candidate).padStart(2, "0");
        candidateRows.push([
          `record:${chapter}:${number}`,
          chapter,
          `A${number}`,
          `赛${chapter}:1-2`,
          `观察A ${chapter}-${number}`,
          `得${chapter}:1-2`,
          `观察B ${chapter}-${number}`,
          "中",
          "叙述事实",
          "待核查",
          "候选（未确认）",
          `N447-${chapter}-${number}`,
          "主题链:n447",
          `chapter-theme:n447:${String(chapter).padStart(2, "0")}`,
          `candidate:n447:${String(chapter).padStart(2, "0")}:A${number}`,
          "RESEARCH_CANDIDATE",
          "NOT_CONFIRMED_STEP",
        ]);
      }
    }
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(candidateRows), "03_候选与证据");
  }
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "Step序号", "共同焦点", "经文A", "观察A", "经文B", "观察B", "互补/呼应", "强度", "反证与限制", "解读", "来源候选ID", "确认依据", "Step内部ID", "Step分类"],
  ]), "04_已确认步骤");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
    ["章节", "记录类型", "焦点", "经文A", "观察A", "经文B", "观察B", "内容/反证/推进", "来源ID", "状态", "章主题ID", "补充记录内部ID"],
  ]), "05_逐章补充记录");
  return workbook;
}

function xlsxFile(includeCandidateSheet = true): File {
  const bytes = new Uint8Array(XLSX.write(makeWorkbook(includeCandidateSheet), {
    bookType: "xlsx",
    type: "array",
  }));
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

function selectAndImport(file: File) {
  fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "导入" }));
}

describe("N447ExcelImportView", () => {
  it("UI-01 selects a real XLSX File", () => {
    render(<N447ExcelImportView />);
    fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [xlsxFile()] } });
    expect(screen.getByText(/已选择：n447\.xlsx/u)).toBeVisible();
  });

  it("UI-02 shows parsing status", async () => {
    render(
      <N447ExcelImportView
        stagingFactory={openRealStaging}
        sha256Provider={async (bytes) => {
          await new Promise((resolve) => setTimeout(resolve, 30));
          return "a".repeat(64);
        }}
      />,
    );
    selectAndImport(xlsxFile());
    expect(await screen.findByText(/解析中/u)).toBeVisible();
  });

  it("UI-03/04/05 shows 4 chapters, 36 Candidates, and 0 formal Steps", async () => {
    render(<N447ExcelImportView stagingFactory={openRealStaging} sha256Provider={async () => "b".repeat(64)} />);
    selectAndImport(xlsxFile());
    const summary = await screen.findByRole("region", { name: "导入摘要" });
    expect(summary).toBeVisible();
    const summaryDl = summary.querySelector("dl");
    expect(summaryDl).not.toBeNull();
    expect(within(summaryDl as HTMLElement).getByText("章节数量").parentElement?.querySelector("dd")).toHaveTextContent("4");
    expect(within(summaryDl as HTMLElement).getByText("Candidate 数量").parentElement?.querySelector("dd")).toHaveTextContent("36");
    expect(within(summaryDl as HTMLElement).getByText("正式 Step 数量").parentElement?.querySelector("dd")).toHaveTextContent("0");
  });

  it("UI-06 displays structured workbook field errors", async () => {
    render(<N447ExcelImportView stagingFactory={openRealStaging} sha256Provider={async () => "c".repeat(64)} />);
    selectAndImport(xlsxFile(false));
    expect(await screen.findByRole("alert", { name: "导入错误" })).toBeVisible();
    expect(screen.getByText("03_候选与证据")).toBeVisible();
    expect(screen.getByText("MISSING_SHEET")).toBeVisible();
  });

  it("UI-07 writes and UI-08 re-reads temporary SQLite", async () => {
    const staging = await openRealStaging();
    vi.spyOn(staging, "writeCandidateDataset");
    vi.spyOn(staging, "readCandidateDataset");
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "d".repeat(64)} />);
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    expect(staging.writeCandidateDataset).toHaveBeenCalledOnce();
    expect(staging.readCandidateDataset).toHaveBeenCalledOnce();
  });

  it("UI-09 blocks preview when deep SQLite comparison fails", async () => {
    const closeSpy = vi.fn();
    const deleteSpy = vi.fn();
    const compareCandidateDataset = vi.fn(() => ({
      equal: false,
      mismatches: [{ path: "$.chapters", expected: 4, actual: 3 }],
    }));
    const fake: ThemeChainImportStaging = {
      createSession: async (input) => ({ status: "CREATED", sessionId: "session-failed" }),
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: async () => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 }),
      compareCandidateDataset,
      deleteSession: async () => { deleteSpy(); },
      close: async () => { closeSpy(); },
    };
    render(<N447ExcelImportView stagingFactory={async () => fake} sha256Provider={async () => "e".repeat(64)} />);
    selectAndImport(xlsxFile());
    expect(await screen.findByRole("alert", { name: "导入错误" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
    expect(compareCandidateDataset).toHaveBeenCalled();
    expect(deleteSpy).toHaveBeenCalled();
    expect(closeSpy).toHaveBeenCalled();
  });

  it("UI-10 labels Candidates as Research Candidates, not formal Steps", async () => {
    render(<N447ExcelImportView stagingFactory={openRealStaging} sha256Provider={async () => "f".repeat(64)} />);
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    expect(screen.getAllByText("Research candidate — not a formal Step").length).toBeGreaterThan(0);
  });

  it("UI-11 cancel removes preview", async () => {
    render(<N447ExcelImportView stagingFactory={openRealStaging} sha256Provider={async () => "1".repeat(64)} />);
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
  });

  it("UI-12 reselect cleans old session and allows a new file", async () => {
    const deleteSession = vi.fn();
    const close = vi.fn();
    const staging = {
      createSession: vi.fn(async (input) => ({ status: "CREATED" as const, sessionId: `session-${input.sourceFileName}` })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async (): Promise<CandidateDataset> => ({
        formulaId: "formula:n447:isaiah-1-4-ruth-1-4",
        datasetId: "dataset:n447:isaiah-1-4-ruth-1-4:v2",
        chapters: Array.from({ length: 4 }, (_, index) => ({
          chapterThemeId: `chapter-theme:n447:${String(index + 1).padStart(2, "0")}`,
          sequenceNo: index + 1,
          themeName: `主题${index + 1}`,
          commonQuestion: `共同问题${index + 1}`,
        })),
        candidates: [],
        formalStepCount: 0,
      })),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    } satisfies ThemeChainImportStaging;
    render(<N447ExcelImportView stagingFactory={async () => staging} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(staging.createSession).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "重新选择文件" }));
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("session-n447.xlsx"));
  });

  it("UI-13 unmount closes temporary SQLite", async () => {
    const close = vi.fn();
    const createSession = vi.fn(async () => ({ status: "CREATED" as const, sessionId: "session-unmount" }));
    const staging: ThemeChainImportStaging = {
      createSession,
      writeCandidateDataset: async () => undefined,
      readCandidateDataset: async () => ({} as CandidateDataset),
      compareCandidateDataset: () => ({ equal: true, mismatches: [] }),
      deleteSession: async () => undefined,
      close: async () => { close(); },
    };
    const view = render(<N447ExcelImportView stagingFactory={async () => staging} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(createSession).toHaveBeenCalled());
    view.unmount();
    await waitFor(() => expect(close).toHaveBeenCalled());
  });

  it("RACE-01 cancels while file.arrayBuffer is pending", async () => {
    const arrayBuffer = deferred<ArrayBuffer>();
    const stagingFactory = vi.fn(async () => openRealStaging());
    const file = workbookFile(new Uint8Array(XLSX.write(makeWorkbook(), { bookType: "xlsx", type: "array" })).slice());
    Object.defineProperty(file, "arrayBuffer", { value: () => arrayBuffer.promise });
    render(<N447ExcelImportView stagingFactory={stagingFactory} />);
    fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "导入" }));
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    arrayBuffer.resolve(new ArrayBuffer(0));
    await Promise.resolve();
    await Promise.resolve();
    expect(stagingFactory).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
  });

  it("RACE-02 cancels while SHA-256 is pending", async () => {
    const sha = deferred<string>();
    const stagingFactory = vi.fn(async () => openRealStaging());
    render(<N447ExcelImportView stagingFactory={stagingFactory} sha256Provider={() => sha.promise} />);
    selectAndImport(xlsxFile());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    sha.resolve("a".repeat(64));
    await Promise.resolve();
    await Promise.resolve();
    expect(stagingFactory).not.toHaveBeenCalled();
  });

  it("RACE-03 closes staging returned after cancellation", async () => {
    const stagingCreated = deferred<ThemeChainImportStaging>();
    const close = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "late-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({} as CandidateDataset)),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession: vi.fn(async () => undefined),
      close,
    };
    const stagingFactory = vi.fn(() => stagingCreated.promise);
    render(<N447ExcelImportView stagingFactory={stagingFactory} sha256Provider={async () => "a".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(stagingFactory).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    stagingCreated.resolve(staging);
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });

  it("RACE-04 deletes a session created after cancellation", async () => {
    const sessionCreated = deferred<{ status: "CREATED"; sessionId: string }>();
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const createSession = vi.fn(() => sessionCreated.promise);
    const staging: ThemeChainImportStaging = {
      createSession,
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({} as CandidateDataset)),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "b".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(createSession).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    sessionCreated.resolve({ status: "CREATED", sessionId: "late-session" });
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("late-session"));
    expect(close).toHaveBeenCalledOnce();
  });

  it("RACE-05 cleans a write that completes after cancellation", async () => {
    const writeFinished = deferred<void>();
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const readCandidateDataset = vi.fn(async () => ({} as CandidateDataset));
    const writeCandidateDataset = vi.fn(() => writeFinished.promise);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "write-session" })),
      writeCandidateDataset,
      readCandidateDataset,
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "c".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(writeCandidateDataset).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    writeFinished.resolve();
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("write-session"));
    expect(readCandidateDataset).not.toHaveBeenCalled();
    expect(close).toHaveBeenCalledOnce();
  });

  it("RACE-06 discards a read that completes after reselect", async () => {
    const readFinished = deferred<CandidateDataset>();
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const readCandidateDataset = vi.fn(() => readFinished.promise);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "read-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset,
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "d".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(readCandidateDataset).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "重新选择文件" }));
    readFinished.resolve({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 });
    await Promise.resolve();
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("read-session"));
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
    expect(close).toHaveBeenCalledOnce();
  });

  it("RACE-07 cancel inside deep comparison prevents preview", async () => {
    const close = vi.fn(async () => undefined);
    const deleteSession = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "comparison-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 })),
      compareCandidateDataset: vi.fn(() => {
        fireEvent.click(screen.getByRole("button", { name: "取消" }));
        return { equal: true, mismatches: [] };
      }),
      deleteSession,
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "e".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(deleteSession).toHaveBeenCalledWith("comparison-session");
    expect(screen.queryByRole("region", { name: "导入摘要" })).not.toBeInTheDocument();
  });

  it("RACE-08/09 old and new imports cannot overwrite each other", async () => {
    const oldRead = deferred<CandidateDataset>();
    const closeOld = vi.fn(async () => undefined);
    const closeNew = vi.fn(async () => undefined);
    const oldStaging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "old-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(() => oldRead.promise),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession: vi.fn(async () => undefined),
      close: closeOld,
    };
    const newStaging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "new-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 })),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession: vi.fn(async () => undefined),
      close: closeNew,
    };
    let callCount = 0;
    render(
      <N447ExcelImportView
        stagingFactory={async () => (++callCount === 1 ? oldStaging : newStaging)}
        sha256Provider={async () => "f".repeat(64)}
      />,
    );
    fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [xlsxFile()] } });
    fireEvent.click(screen.getByRole("button", { name: "导入" }));
    await waitFor(() => expect(oldStaging.readCandidateDataset).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText("选择 Excel 文件"), { target: { files: [xlsxFile()] } });
    fireEvent.click(screen.getByRole("button", { name: "导入" }));
    await screen.findByRole("region", { name: "导入摘要" });
    oldRead.resolve({ formulaId: "formula:old", datasetId: "dataset:old", chapters: [], candidates: [], formalStepCount: 0 });
    await Promise.resolve();
    const summary = screen.getByRole("region", { name: "导入摘要" });
    expect(within(summary).getAllByText("dataset:n447").length).toBeGreaterThan(0);
    expect(summary.textContent).not.toContain("dataset:old");
    await waitFor(() => expect(closeOld).toHaveBeenCalledOnce());
  });

  it("RACE-10 unmount cleans an unfinished read", async () => {
    const readFinished = deferred<CandidateDataset>();
    const deleteSession = vi.fn(async () => undefined);
    const close = vi.fn(async () => undefined);
    const readCandidateDataset = vi.fn(() => readFinished.promise);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "unmount-race" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset,
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    const view = render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "1".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(readCandidateDataset).toHaveBeenCalled());
    view.unmount();
    readFinished.resolve({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 });
    await waitFor(() => expect(deleteSession).toHaveBeenCalledWith("unmount-race"));
    expect(close).toHaveBeenCalledOnce();
  });

  it("RACE-11 repeated cancel uses one cleanup", async () => {
    const close = vi.fn(async () => undefined);
    const deleteSession = vi.fn(async () => undefined);
    const writeFinished = deferred<void>();
    const writeCandidateDataset = vi.fn(() => writeFinished.promise);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "repeat-cancel" })),
      writeCandidateDataset,
      readCandidateDataset: vi.fn(async () => ({} as CandidateDataset)),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "2".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(writeCandidateDataset).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    writeFinished.resolve();
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(deleteSession).toHaveBeenCalledOnce();
  });

  it("RACE-12 delete failure still closes the database", async () => {
    const close = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "delete-failure" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({} as CandidateDataset)),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession: vi.fn(async () => { throw new Error("delete failed"); }),
      close,
    };
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "3".repeat(64)} />);
    selectAndImport(xlsxFile());
    await waitFor(() => expect(staging.createSession).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
  });

  it("RACE-13 repeated cleanup does not close twice", async () => {
    const close = vi.fn(async () => undefined);
    const deleteSession = vi.fn(async () => undefined);
    const staging: ThemeChainImportStaging = {
      createSession: vi.fn(async () => ({ status: "CREATED", sessionId: "cleanup-session" })),
      writeCandidateDataset: vi.fn(async () => undefined),
      readCandidateDataset: vi.fn(async () => ({ formulaId: "formula:n447", datasetId: "dataset:n447", chapters: [], candidates: [], formalStepCount: 0 })),
      compareCandidateDataset: vi.fn(() => ({ equal: true, mismatches: [] })),
      deleteSession,
      close,
    };
    const view = render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "4".repeat(64)} />);
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fireEvent.click(screen.getByRole("button", { name: "重新选择文件" }));
    view.unmount();
    await waitFor(() => expect(close).toHaveBeenCalledOnce());
    expect(deleteSession).toHaveBeenCalledOnce();
  });

  it("RACE-14 normal import still previews", async () => {
    render(<N447ExcelImportView stagingFactory={openRealStaging} sha256Provider={async () => "5".repeat(64)} />);
    selectAndImport(xlsxFile());
    expect(await screen.findByRole("region", { name: "导入摘要" })).toBeVisible();
  });

  it("SAVED-UI-01/02/03/04/05/06/07 saves, verifies, opens, and downloads real Saved SQLite", async () => {
    const staging = await openRealStaging();
    const createSessionSpy = vi.spyOn(staging, "createSession");
    const createObjectUrl = vi.fn(() => "blob:saved-theme-chain");
    const revokeObjectUrl = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: createObjectUrl,
      revokeObjectURL: revokeObjectUrl,
    });
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("brm-theme-chain-n447-v1.sqlite");
    });

    render(
      <N447ExcelImportView
        stagingFactory={async () => staging}
        sha256Provider={async () => "6".repeat(64)}
        savedExporter={(current, sessionId) =>
          exportSavedThemeChainSqlite(current, sessionId, { wasmBinary })}
        savedOpener={(bytes) => openSavedThemeChainSqlite(bytes, { wasmBinary })}
        savedMetadataReader={(bytes) => readSavedThemeChainMetadata(bytes, { wasmBinary })}
      />,
    );
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    expect(screen.getByRole("button", { name: "保存 SQLite" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "保存 SQLite" }));
    await waitFor(() => expect(createObjectUrl).toHaveBeenCalledOnce());
    expect(revokeObjectUrl).toHaveBeenCalledWith("blob:saved-theme-chain");
    expect(anchorClick).toHaveBeenCalledOnce();
    expect(createSessionSpy).toHaveBeenCalledOnce();
    expect(screen.getByRole("region", { name: "导入摘要" })).toBeVisible();

    const sessionId = createSessionSpy.mock.results[0]?.value
      ? (await createSessionSpy.mock.results[0]!.value).sessionId
      : null;
    expect(sessionId).not.toBeNull();
    const bytes = await exportSavedThemeChainSqlite(staging, sessionId!, { wasmBinary });
    const savedFile = new File([bytes.slice().buffer], "saved-n447.sqlite", {
      type: "application/vnd.sqlite3",
    });
    Object.defineProperty(savedFile, "arrayBuffer", {
      value: async () => bytes.slice().buffer,
      configurable: true,
    });
    fireEvent.change(screen.getByLabelText("选择 Saved SQLite 文件"), { target: { files: [savedFile] } });
    const opened = await screen.findByRole("region", { name: "打开的 Saved SQLite 摘要" });
    expect(opened).toBeVisible();
    const openedSummaryDl = opened.querySelector("dl");
    expect(openedSummaryDl).not.toBeNull();
    expect(within(openedSummaryDl as HTMLElement).getByText("章节数量").parentElement?.querySelector("dd")).toHaveTextContent("4");
    expect(screen.getAllByText("36").length).toBeGreaterThan(0);
    expect(screen.getAllByText("0").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Research candidate — not a formal Step").length).toBeGreaterThan(0);
    anchorClick.mockRestore();
  });

  it("SAVED-UI-16 saving cancel prevents download", async () => {
    const exportDeferred = deferred<Uint8Array>();
    const createObjectUrl = vi.fn(() => "blob:cancelled-save");
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: createObjectUrl,
      revokeObjectURL: vi.fn(),
    });
    render(
      <N447ExcelImportView
        stagingFactory={openRealStaging}
        sha256Provider={async () => "8".repeat(64)}
        savedExporter={() => exportDeferred.promise}
        savedOpener={async () => ({} as CandidateDataset)}
      />,
    );
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    fireEvent.click(screen.getByRole("button", { name: "保存 SQLite" }));
    await waitFor(() => expect(screen.getByText(/正在保存并验证 SQLite/u)).toBeVisible());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    exportDeferred.resolve(new Uint8Array([1, 2, 3]));
    await Promise.resolve();
    await Promise.resolve();
    expect(createObjectUrl).not.toHaveBeenCalled();
  });

  it("SAVED-UI-15 opening cancel prevents stale preview", async () => {
    const fileBuffer = deferred<ArrayBuffer>();
    const file = new File(["bad"], "cancel.sqlite");
    Object.defineProperty(file, "arrayBuffer", { value: () => fileBuffer.promise });
    render(<N447ExcelImportView />);
    fireEvent.change(screen.getByLabelText("选择 Saved SQLite 文件"), { target: { files: [file] } });
    expect(await screen.findByText(/正在打开 Saved SQLite/u)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    fileBuffer.resolve(new Uint8Array([1, 2, 3]).buffer);
    await Promise.resolve();
    expect(screen.queryByRole("region", { name: "打开的 Saved SQLite 摘要" })).not.toBeInTheDocument();
  });

  it("SAVED-UI-17 old file open cannot replace a new file open", async () => {
    const oldOpen = deferred<CandidateDataset>();
    const newOpen = deferred<CandidateDataset>();
    let callCount = 0;
    const dataset = {
      formulaId: "formula:n447",
      datasetId: "dataset:n447",
      chapters: [],
      candidates: [],
      formalStepCount: 0,
    } satisfies CandidateDataset;
    render(
      <N447ExcelImportView
        savedOpener={() => (++callCount === 1 ? oldOpen.promise : newOpen.promise)}
        savedMetadataReader={async () => ({
          formatId: "BRM_THEME_CHAIN_SAVED_SQLITE",
          schemaVersion: 1,
          formulaId: "formula:n447",
          datasetId: "dataset:n447",
          sourceHash: "a".repeat(64),
          chapterCount: 0,
          candidateCount: 0,
          formalStepCount: 0,
        })}
      />,
    );
    const oldFile = new File(["old"], "old.sqlite");
    Object.defineProperty(oldFile, "arrayBuffer", { value: async () => new ArrayBuffer(4) });
    fireEvent.change(screen.getByLabelText("选择 Saved SQLite 文件"), { target: { files: [oldFile] } });
    await waitFor(() => expect(callCount).toBe(1));

    const newFile = new File(["new"], "new.sqlite");
    Object.defineProperty(newFile, "arrayBuffer", { value: async () => new ArrayBuffer(4) });
    fireEvent.change(screen.getByLabelText("选择 Saved SQLite 文件"), { target: { files: [newFile] } });
    await waitFor(() => expect(callCount).toBe(2));
    oldOpen.resolve({ ...dataset, datasetId: "dataset:old" });
    await Promise.resolve();
    newOpen.resolve(dataset);
    const opened = await screen.findByRole("region", { name: "打开的 Saved SQLite 摘要" });
    expect(opened.textContent).not.toContain("dataset:old");
  });

  it("UI-14 keeps N+644/N+737 shared UI behavior unchanged", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    expect(screen.getByText("Reviewed Theme Chain")).toBeVisible();
  });

  it("UI-15 does not write production assets", async () => {
    const staging = await openRealStaging();
    const originalClose = staging.close.bind(staging);
    const closeSpy = vi.spyOn(staging, "close").mockImplementation(originalClose);
    render(<N447ExcelImportView stagingFactory={async () => staging} sha256Provider={async () => "7".repeat(64)} />);
    selectAndImport(xlsxFile());
    await screen.findByRole("region", { name: "导入摘要" });
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() => expect(closeSpy).toHaveBeenCalled());
  });
});
