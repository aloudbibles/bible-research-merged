/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScriptureSearchWorkspace } from "../../src/components/ScriptureSearchWorkspace.js";
import type { ScriptureSearchCapability } from "../../src/application/scripture-search/ScriptureSearchCapability.js";
import type { ScriptureSearchHistoryStore } from "../../src/application/scripture-search/ScriptureSearchHistoryStore.js";
import {
  INTERFACE_LANGUAGE_STORAGE_KEY,
  InterfaceLanguageProvider,
  useInterfaceLanguage,
} from "../../src/i18n/InterfaceLanguageProvider.js";

afterEach(cleanup);

const historyStore: ScriptureSearchHistoryStore = {
  load: () => ({
    schema: "brm.scripture-search-history.v1",
    entries: [],
  }),
  save: () => true,
};

function getResultRows(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".search-results > li"));
}

function makeCapability(resultCount = 1): ScriptureSearchCapability {
  return {
    listWorks: vi.fn(async () => [
      { code: "CUVS", name: "中文", compatibility: "66/1189" },
    ]),
    search: vi.fn(async (request) => {
      if (request.query === "[") {
        return { kind: "invalid-regex", message: "Invalid regular expression" };
      }
      return {
        kind: "success",
        results: Array.from({ length: resultCount }, (_, index) => ({
          span: {
            workCode: "CUVS",
            storageId: `verse-${index + 1}`,
            bookNumber: 1,
            chapterNumber: 1,
            absoluteChapterNumber: 1,
            verseNumber: index + 1,
            osisId: `Gen.1.${index + 1}`,
            characterStart: index,
            characterLength: 9,
          },
          verseText: "在起初神造天地",
          matches: [{
            characterStart: 1 + index,
            characterLength: 2,
            characterEnd: 3 + index,
            matchedText: "起初",
            captureGroups: [],
          }],
        })),
      };
    }),
  };
}

async function submitSearch(query = "起初") {
  fireEvent.change(screen.getByLabelText("搜索内容"), {
    target: { value: query },
  });
  fireEvent.click(screen.getByRole("button", { name: "搜索" }));
}

describe("ScriptureSearchWorkspace", () => {
  it("renders the Search command row and split result row as explicit workspace regions", () => {
    const { container } = render(
      <ScriptureSearchWorkspace
        capability={makeCapability()}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );

    expect(container.querySelector(".search-top-row")).toBeInTheDocument();
    expect(container.querySelector(".search-controls-panel")).toBeInTheDocument();
    expect(container.querySelector(".recent-searches")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "列表" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "树" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "表格" })).toBeInTheDocument();
  });

  it("uses the chapter cache and accessible selected markers within one Chapter", async () => {
    const getVerses = vi.fn(async () => [
      {
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        verseNumber: 1,
        reference: {
          workCode: "CUVS",
          bookNumber: 1,
          osisId: "Gen",
          chapterNumber: 1,
          verseNumber: 1,
        },
        text: "第一节",
      },
      {
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        verseNumber: 2,
        reference: {
          workCode: "CUVS",
          bookNumber: 1,
          osisId: "Gen",
          chapterNumber: 1,
          verseNumber: 2,
        },
        text: "第二节",
      },
    ]);
    const capability = makeCapability();
    capability.search = vi.fn(async () => ({
      kind: "success",
      results: [1, 2].map((verseNumber) => ({
        span: {
          workCode: "CUVS",
          storageId: `verse-${verseNumber}`,
          bookNumber: 1,
          chapterNumber: 1,
          absoluteChapterNumber: 1,
          verseNumber,
          osisId: `Gen.1.${verseNumber}`,
          characterStart: verseNumber - 1,
          characterLength: 1,
        },
        verseText: verseNumber === 1 ? "第一节" : "第二节",
        matches: [{
          characterStart: 0,
          characterLength: 1,
          characterEnd: 1,
          matchedText: "节",
          captureGroups: [],
        }],
      })),
    }));
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        repository={{ getVerses } as never}
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("搜索内容"), { target: { value: "节" } });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await waitFor(() => expect(getResultRows()).toHaveLength(2));
    await waitFor(() => expect(getVerses).toHaveBeenCalledTimes(1));

    const resultRows = getResultRows();
    const secondResultButton = resultRows[1].querySelector("button");
    if (!secondResultButton) throw new Error("Second search result button missing.");
    fireEvent.click(secondResultButton);
    await waitFor(() => expect(getVerses).toHaveBeenCalledTimes(1));
    expect(getResultRows()[1]).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("第二节").closest("p")).toHaveAttribute("aria-current", "true");
  });

  it("renders literal results and opens the selected pane", async () => {
    const openResult = vi.fn();
    const capability = makeCapability(2);
    const search = capability.search;
    capability.search = vi.fn(async (request) => {
      const response = await search(request);
      if (response.kind !== "success") return response;
      return {
        ...response,
        results: response.results.map((result, index) =>
          index === 1
            ? {
              ...result,
              span: {
                ...result.span,
                bookNumber: 2,
                chapterNumber: 1,
                absoluteChapterNumber: 51,
                verseNumber: 2,
                osisId: "Exod.1.2",
              },
            }
            : result
        ),
      };
    });
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        repository={{ getVerses: vi.fn(async () => []) } as never}
        onOpenResult={openResult}
      />,
    );
    fireEvent.change(screen.getByLabelText("搜索内容"), {
      target: { value: "起初" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await waitFor(() => {
      expect(screen.getByText("起初")).toBeTruthy();
    });
    await waitFor(() => expect(getResultRows()).toHaveLength(2));
    expect(screen.getAllByRole("button", { name: "在左侧打开" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "在右侧打开" })).toHaveLength(1);
    expect(getResultRows().every((row) =>
      row.querySelector(".search-result-actions") === null
    )).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "在左侧打开" }));
    expect(openResult).toHaveBeenCalledWith(
      "left",
      expect.objectContaining({ span: expect.objectContaining({ verseNumber: 1 }) }),
    );

    const secondResultButton = getResultRows()[1].querySelector("button");
    if (!secondResultButton) throw new Error("Second search result button missing.");
    fireEvent.click(secondResultButton);
    expect(
      screen.getByLabelText("所选经节章预览").querySelector("h2"),
    ).toHaveTextContent("Exodus 1");
    fireEvent.click(screen.getByRole("button", { name: "在右侧打开" }));
    expect(openResult).toHaveBeenLastCalledWith(
      "right",
      expect.objectContaining({
        span: expect.objectContaining({
          absoluteChapterNumber: 51,
          verseNumber: 2,
        }),
      }),
    );

    fireEvent.click(screen.getByRole("radio", { name: "树" }));
    const exodusLeaf = screen.getByRole("listitem", { name: "Exodus 1:2" });
    expect(exodusLeaf).toHaveAttribute("aria-current", "true");
    expect(exodusLeaf).toHaveClass("selected");

    fireEvent.click(screen.getByText("五经 · 2个经节 · 2个匹配"));
    fireEvent.click(screen.getByText("Genesis · 1个经节 · 1个匹配"));
    fireEvent.click(screen.getByRole("button", { name: /Genesis 1:1/ }));
    const genesisLeaf = screen.getByRole("listitem", { name: "Genesis 1:1" });
    expect(genesisLeaf).toHaveAttribute("aria-current", "true");
    expect(genesisLeaf).toHaveClass("selected");
    expect(
      screen.getByLabelText("所选经节章预览").querySelector("h2"),
    ).toHaveTextContent("Genesis 1");
    fireEvent.click(screen.getByRole("button", { name: "在左侧打开" }));
    expect(openResult).toHaveBeenLastCalledWith(
      "left",
      expect.objectContaining({
        span: expect.objectContaining({ absoluteChapterNumber: 1, verseNumber: 1 }),
      }),
    );

    fireEvent.click(screen.getByRole("radio", { name: "列表" }));
    expect(getResultRows()[0]).toHaveAttribute("aria-current", "true");
    expect(getResultRows()[1]).not.toHaveAttribute("aria-current");
  });

  it("renders compact mode and mode-specific query controls", () => {
    render(
      <ScriptureSearchWorkspace
        capability={makeCapability()}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );

    expect(screen.getByRole("radiogroup", { name: "搜索模式" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Literal" })).toBeChecked();
    expect(screen.getByText("区分大小写")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "Regex" }));

    expect(screen.queryByText("区分大小写")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "忽略大小写" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "dotAll" })).toBeInTheDocument();
    expect(screen.queryByText(/多行/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Unicode/)).not.toBeInTheDocument();
  });

  it("associates invalid Regex feedback and renders successful empty state", async () => {
    render(
      <ScriptureSearchWorkspace
        capability={makeCapability()}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Regex" }));
    const input = screen.getByLabelText("搜索内容");
    fireEvent.change(input, { target: { value: "[" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(await screen.findByRole("alert")).toHaveTextContent("无效的正则表达式");
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  it("renders every result without show-more pagination", async () => {
    const capability = makeCapability();
    const many = Array.from({ length: 51 }, (_, index) => ({
      span: {
        workCode: "CUVS",
        storageId: `verse-${index}`,
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseNumber: index + 1,
        osisId: `Gen.1.${index + 1}`,
        characterStart: index,
        characterLength: 1,
      },
      verseText: "文",
      matches: [{
        characterStart: 0,
        characterLength: 1,
        characterEnd: 1,
        matchedText: "文",
        captureGroups: [],
      }],
    }));
    capability.search = vi.fn(async () => ({ kind: "success", results: many }));
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("搜索内容"), { target: { value: "文" } });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await screen.findByLabelText("搜索结果正典树");
    fireEvent.click(screen.getByRole("radio", { name: "列表" }));
    await waitFor(() => {
      expect(getResultRows()).toHaveLength(51);
    });
    expect(screen.queryByRole("button", { name: "显示更多" })).not.toBeInTheDocument();
  });

  it("renders all 29 Verse results without a separate pagination step", async () => {
    const capability = makeCapability();
    const many = Array.from({ length: 29 }, (_, index) => ({
      span: {
        workCode: "CUVS",
        storageId: `verse-${index}`,
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseNumber: index + 1,
        osisId: `Gen.1.${index + 1}`,
        characterStart: index,
        characterLength: 1,
      },
      verseText: "文",
      matches: [{
        characterStart: 0,
        characterLength: 1,
        characterEnd: 1,
        matchedText: "文",
        captureGroups: [],
      }],
    }));
    capability.search = vi.fn(async () => ({ kind: "success", results: many }));
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("搜索内容"), {
      target: { value: "文" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await waitFor(() => {
      expect(getResultRows()).toHaveLength(29);
    });
    expect(screen.queryByRole("button", { name: "显示更多" })).not.toBeInTheDocument();
  });

  it("defaults to list with no results and uses verse-count thresholds", async () => {
    const capability = makeCapability(0);
    const { rerender } = render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "树" })).not.toBeChecked();

    const thirty = makeCapability(30);
    rerender(
      <ScriptureSearchWorkspace
        capability={thirty}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    await submitSearch();
    await waitFor(() => {
      expect(document.querySelectorAll(".search-results > li")).toHaveLength(30);
    });
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();

    const thirtyOne = makeCapability(31);
    rerender(
      <ScriptureSearchWorkspace
        capability={thirtyOne}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    await submitSearch();
    await screen.findByLabelText("搜索结果正典树");
    expect(screen.getByRole("radio", { name: "树" })).toBeChecked();
  });

  it("preserves manual tree preference across small results and clearing", async () => {
    const capability = makeCapability(1);
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "树" }));
    await submitSearch();
    await screen.findByLabelText("搜索结果正典树");
    fireEvent.click(screen.getByRole("button", { name: "清除结果" }));
    expect(screen.queryByLabelText("搜索结果正典树")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "在左侧打开" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "在右侧打开" })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "树" })).toBeChecked();

    await submitSearch();
    await screen.findByLabelText("搜索结果正典树");
    expect(screen.getByRole("button", { name: "在左侧打开" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "在右侧打开" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "树" })).toBeChecked();
  });

  it("preserves manual list preference across large results and query option changes", async () => {
    const capability = makeCapability(31);
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    await submitSearch("起初");
    await screen.findByLabelText("搜索结果正典树");
    fireEvent.click(screen.getByRole("radio", { name: "列表" }));
    expect(getResultRows()).toHaveLength(31);

    fireEvent.click(screen.getByRole("radio", { name: "Regex" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "忽略大小写" }));
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Literal" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "区分大小写" }));
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();
  });

  it("uses the same result presentation and navigation actions in both modes", async () => {
    const capability = makeCapability(1);
    const openResult = vi.fn();
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={openResult}
      />,
    );
    await submitSearch();
    await screen.findByRole("button", { name: /在左侧打开/ });
    expect(screen.getByText("起初").closest("mark")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /在左侧打开/ }));
    expect(openResult).toHaveBeenLastCalledWith("left", expect.any(Object));

    fireEvent.click(screen.getByRole("radio", { name: "树" }));
    expect(screen.getByText("起初").closest("mark")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /在右侧打开/ }));
    expect(openResult).toHaveBeenLastCalledWith("right", expect.any(Object));

    fireEvent.click(screen.getByRole("radio", { name: "Regex" }));
    await submitSearch("起初");
    await screen.findByLabelText("搜索结果正典树");
    expect(capability.search).toHaveBeenCalledWith(
      expect.objectContaining({ mode: "regex", query: "起初" }),
      expect.any(AbortSignal),
    );
  });

  it("keeps a manually selected table for small and large results, clear, and query changes", async () => {
    let resultCount = 1;
    const capability = makeCapability();
    capability.search = vi.fn(async () => ({
      kind: "success",
      results: Array.from({ length: resultCount }, (_, index) => ({
        span: {
          workCode: "CUVS",
          storageId: `verse-${index + 1}`,
          bookNumber: 1,
          chapterNumber: 1,
          absoluteChapterNumber: 1,
          verseNumber: index + 1,
          osisId: `Gen.1.${index + 1}`,
          characterStart: 1,
          characterLength: 2,
        },
        verseText: "在起初神造天地",
        matches: [{
          characterStart: 1,
          characterLength: 2,
          characterEnd: 3,
          matchedText: "起初",
          captureGroups: [],
        }],
      })),
    }));
    const openResult = vi.fn();
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        repository={{ getVerses: vi.fn(async () => []) } as never}
        onOpenResult={openResult}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "表格" }));
    await submitSearch();
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: "创1:1" }));
    await waitFor(() => {
      expect(
        screen.getByLabelText("所选经节章预览").querySelector("h2"),
      ).toHaveTextContent("Genesis 1");
    });
    fireEvent.click(screen.getByRole("button", { name: "在右侧打开" }));
    expect(openResult).toHaveBeenCalledWith(
      "right",
      expect.objectContaining({ span: expect.objectContaining({ verseNumber: 1 }) }),
    );

    fireEvent.click(screen.getByRole("radio", { name: "列表" }));
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();
    expect(screen.getByRole("button", { name: /Genesis 1:1/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "树" }));
    expect(screen.getByRole("listitem", { name: "Genesis 1:1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "表格" }));

    fireEvent.click(screen.getByRole("button", { name: "清除结果" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();
    resultCount = 31;
    await submitSearch();
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(32);
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Regex" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "忽略大小写" }));
    await submitSearch("起初");
    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();
  });

  it("selects table cells to update the chapter preview and open the current result", async () => {
    const openResult = vi.fn();
    const capability = makeCapability(2);
    const search = capability.search;
    capability.search = vi.fn(async (request) => {
      const response = await search(request);
      if (response.kind !== "success") return response;
      return {
        ...response,
        results: response.results.map((result, index) =>
          index === 1
            ? {
              ...result,
              span: {
                ...result.span,
                bookNumber: 2,
                chapterNumber: 1,
                absoluteChapterNumber: 51,
                verseNumber: 2,
                osisId: "Exod.1.2",
              },
            }
            : result
        ),
      };
    });
    const getVerses = vi.fn(async (
      _workCode: string,
      bookNumber: number,
      chapterNumber: number,
    ) => [1, 2].map((verseNumber) => ({
      workCode: "CUVS",
      bookNumber,
      chapterNumber,
      verseNumber,
      reference: {
        workCode: "CUVS",
        bookNumber,
        osisId: bookNumber === 1 ? "Gen" : "Exod",
        chapterNumber,
        verseNumber,
      },
      text: `Verse ${verseNumber} in book ${bookNumber} chapter ${chapterNumber}`,
    })));

    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        repository={{ getVerses } as never}
        onOpenResult={openResult}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "表格" }));
    await submitSearch();
    const table = await screen.findByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    const firstCells = within(rows[0]).getAllByRole("cell");
    const secondCells = within(rows[1]).getAllByRole("cell");

    fireEvent.click(secondCells[1]);
    await waitFor(() => {
      expect(
        screen.getByLabelText("所选经节章预览").querySelector("h2"),
      ).toHaveTextContent("Exodus 1");
    });
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    expect(rows[1]).toHaveClass("selected");
    expect(rows[0]).not.toHaveAttribute("aria-current");
    expect(rows[0]).not.toHaveClass("selected");
    expect(screen.getByRole("button", { name: "出1:2" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByText("Verse 2 in book 2 chapter 1").closest("p"),
    ).toHaveAttribute("aria-current", "true");

    fireEvent.click(secondCells[0]);
    expect(rows[1]).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "在右侧打开" }));
    expect(openResult).toHaveBeenLastCalledWith(
      "right",
      expect.objectContaining({
        span: expect.objectContaining({ absoluteChapterNumber: 51, verseNumber: 2 }),
      }),
    );

    fireEvent.click(firstCells[0]);
    await waitFor(() => {
      expect(
        screen.getByLabelText("所选经节章预览").querySelector("h2"),
      ).toHaveTextContent("Genesis 1");
    });
    expect(rows[0]).toHaveAttribute("aria-current", "true");
    expect(rows[1]).not.toHaveAttribute("aria-current");
    expect(
      screen.getByText("Verse 1 in book 1 chapter 1").closest("p"),
    ).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "在左侧打开" }));
    expect(openResult).toHaveBeenLastCalledWith(
      "left",
      expect.objectContaining({
        span: expect.objectContaining({ absoluteChapterNumber: 1, verseNumber: 1 }),
      }),
    );

    fireEvent.click(screen.getByRole("radio", { name: "树" }));
    expect(screen.getByRole("listitem", { name: "Genesis 1:1" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    fireEvent.click(screen.getByRole("radio", { name: "列表" }));
    expect(screen.getByRole("button", { name: /Genesis 1:1/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows explicit no-Work state", () => {
    render(
      <ScriptureSearchWorkspace
        capability={makeCapability()}
        historyStore={historyStore}
        works={[]}
        preferredWorkCode={null}
        onOpenResult={vi.fn()}
      />,
    );
    expect(screen.getByText("没有可搜索的经文版本。")).toBeTruthy();
    expect(screen.getByRole("button", { name: "搜索" })).toBeDisabled();
  });

  it("keeps more than five retained searches in a scrollable fixed-row list", async () => {
    const entries = Array.from({ length: 6 }, (_, index) => ({
      query: `query-${index + 1}`,
      mode: "literal" as const,
      workCode: "CUVS",
      caseSensitive: true,
      regexFlags: "",
    }));
    const save = vi.fn(() => true);
    const store: ScriptureSearchHistoryStore = {
      load: () => ({
        schema: "brm.scripture-search-history.v1",
        entries,
      }),
      save,
    };
    const capability = makeCapability();
    const { container } = render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={store}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );

    const list = container.querySelector(".recent-searches-list");
    expect(list).toBeInTheDocument();
    expect(list).toHaveAttribute("tabindex", "0");
    expect(list?.querySelectorAll("li")).toHaveLength(6);

    fireEvent.click(screen.getByRole("button", { name: "恢复搜索 query-6" }));
    await waitFor(() => expect(capability.search).toHaveBeenCalledWith(
      expect.objectContaining({
        workCode: "CUVS",
        mode: "literal",
        query: "query-6",
      }),
      expect.any(AbortSignal),
    ));

    fireEvent.click(screen.getByRole("button", { name: "删除搜索 query-6" }));
    expect(save).toHaveBeenCalled();
    expect(save.mock.calls.at(-1)?.[0]).toHaveLength(5);

    fireEvent.click(screen.getByRole("button", { name: "清除全部" }));
    expect(save.mock.calls.at(-1)?.[0]).toEqual([]);
  });

  it("initiates search with Enter", () => {
    const capability = makeCapability();
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        onOpenResult={vi.fn()}
      />,
    );
    const input = screen.getByLabelText("搜索内容");
    fireEvent.change(input, { target: { value: "起初" } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    expect(capability.search).toHaveBeenCalled();
  });

  it("restores a retained search session and selected result", async () => {
    const session = {
      workCode: "CUVS",
      mode: "literal" as const,
      query: "起初",
      caseSensitive: true,
      regexFlags: "",
      results: [{
        span: {
          workCode: "CUVS",
          storageId: "verse-1",
          bookNumber: 1,
          chapterNumber: 1,
          absoluteChapterNumber: 1,
          verseNumber: 1,
          osisId: "Gen.1.1",
          characterStart: 0,
          characterLength: 9,
        },
        verseText: "在起初神造天地",
        matches: [{
          characterStart: 1,
          characterLength: 2,
          characterEnd: 3,
          matchedText: "起初",
          captureGroups: [],
        }],
      }],
      selectedResultKey: "CUVS-1-1",
      error: null,
      invalidRegex: false,
      historyWarning: null,
    };
    const repository = {
      getBooks: vi.fn(async (workCode: string) => [{
        workCode,
        bookNumber: 1,
        osisId: "Gen",
        title: "创世记",
        abbreviation: "创",
        chaptersOffset: 0,
        chapterCount: 50,
        sectionCount: 0,
        verseCount: 1533,
      }]),
      getVerses: vi.fn(async () => []),
    };
    render(
      <ScriptureSearchWorkspace
        capability={makeCapability()}
        historyStore={historyStore}
        works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
        preferredWorkCode="CUVS"
        repository={repository as never}
        session={session}
        onOpenResult={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("搜索内容")).toHaveValue("起初");
    expect(await screen.findByRole("listitem", { name: /创世记 1:1/ })).toBeInTheDocument();
  });

  it("uses KJV Work metadata for result and Chapter-preview labels", async () => {
    const repository = {
      getBooks: vi.fn(async (workCode: string) => [{
        workCode,
        bookNumber: 1,
        osisId: "Gen",
        title: "Genesis",
        abbreviation: "Gen",
        chaptersOffset: 0,
        chapterCount: 50,
        sectionCount: 0,
        verseCount: 1533,
      }]),
      getVerses: vi.fn(async () => [{
        workCode: "KJV",
        bookNumber: 1,
        chapterNumber: 1,
        verseNumber: 1,
        reference: {
          workCode: "KJV",
          bookNumber: 1,
          osisId: "Gen",
          chapterNumber: 1,
          verseNumber: 1,
        },
        text: "In the beginning",
      }]),
    };
    const capability = makeCapability();
    capability.listWorks = vi.fn(async () => [
      { code: "KJV", name: "King James Version", compatibility: "66/1189" },
    ]);
    capability.search = vi.fn(async () => ({
      kind: "success",
      results: [{
        span: {
          workCode: "KJV",
          storageId: "verse-1",
          bookNumber: 1,
          chapterNumber: 1,
          absoluteChapterNumber: 1,
          verseNumber: 1,
          osisId: "Gen.1.1",
          characterStart: 0,
          characterLength: 3,
        },
        verseText: "In the beginning",
        matches: [{
          characterStart: 0,
          characterLength: 3,
          characterEnd: 3,
          matchedText: "In ",
          captureGroups: [],
        }],
      }],
    }));
    render(
      <ScriptureSearchWorkspace
        capability={capability}
        historyStore={historyStore}
        works={[{ code: "KJV", name: "King James Version", compatibility: "66/1189" }]}
        preferredWorkCode="KJV"
        repository={repository as never}
        onOpenResult={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("搜索内容"), { target: { value: "beginning" } });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));

    expect(await screen.findByRole("listitem", { name: "Genesis 1:1" })).toBeInTheDocument();
    expect(screen.queryByText("King James Version Genesis")).not.toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Genesis 1" })).toBeInTheDocument();
  });

  it("renders and switches the real search workspace in zh-CN and en without losing state", async () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "zh-CN");
    const capability = makeCapability(1);
    const historyStoreWithEntry: ScriptureSearchHistoryStore = {
      load: () => ({
        schema: "brm.scripture-search-history.v1",
        entries: [{
          query: "大鹰",
          mode: "literal",
          workCode: "CUVS",
          caseSensitive: true,
          regexFlags: "",
        }],
      }),
      save: () => true,
    };

    function LanguageSwitch() {
      const { setLanguage } = useInterfaceLanguage();
      return (
        <>
          <button type="button" onClick={() => setLanguage("en")}>English</button>
          <button type="button" onClick={() => setLanguage("zh-CN")}>中文</button>
          <ScriptureSearchWorkspace
            capability={capability}
            historyStore={historyStoreWithEntry}
            works={[{ code: "CUVS", name: "中文", compatibility: "66/1189" }]}
            preferredWorkCode="CUVS"
            repository={{ getVerses: vi.fn(async () => [{
              workCode: "CUVS",
              bookNumber: 1,
              chapterNumber: 1,
              verseNumber: 1,
              reference: {
                workCode: "CUVS",
                bookNumber: 1,
                osisId: "Gen",
                chapterNumber: 1,
                verseNumber: 1,
              },
              text: "在起初神造天地",
            }]) } as never}
            onOpenResult={vi.fn()}
          />
        </>
      );
    }

    render(
      <InterfaceLanguageProvider>
        <LanguageSwitch />
      </InterfaceLanguageProvider>,
    );

    expect(screen.getByRole("heading", { name: "最近搜索" })).toBeInTheDocument();
    expect(screen.getByText("圣经版本")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "搜索内容" })).toHaveAttribute(
      "placeholder",
      "输入要搜索的经文...",
    );
    expect(screen.getByRole("radio", { name: "列表" })).toBeChecked();
    expect(screen.getByRole("button", { name: "恢复搜索 大鹰" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "搜索内容" }), {
      target: { value: "大鹰" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await waitFor(() => expect(getResultRows()).toHaveLength(1));
    expect(document.querySelector(".search-verse-text")).toHaveTextContent("在起初神造天地");

    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("heading", { name: "Recent searches" })).toBeInTheDocument();
    expect(screen.getByText("Bible version")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search text" })).toHaveValue("大鹰");
    expect(screen.getByRole("searchbox", { name: "Search text" })).toHaveAttribute(
      "placeholder",
      "Enter text to search...",
    );
    expect(screen.getByRole("radio", { name: "List" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Clear results" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore search 大鹰" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete search 大鹰" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore search 大鹰" })).toBeInTheDocument();
    expect(document.querySelector(".search-verse-text")).toHaveTextContent("在起初神造天地");
    expect(getResultRows()).toHaveLength(1);
    expect(screen.getByText("1 verses, 1 matches")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(screen.getByRole("searchbox", { name: "搜索内容" })).toHaveValue("大鹰");
    expect(document.querySelector(".search-verse-text")).toHaveTextContent("在起初神造天地");
    expect(getResultRows()).toHaveLength(1);
  });
});
