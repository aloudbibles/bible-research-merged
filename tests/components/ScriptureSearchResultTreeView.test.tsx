/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import type { ScriptureSearchResult } from "../../src/core/search/index.js";
import {
  ScriptureSearchResultTreeView,
} from "../../src/components/ScriptureSearchResultTreeView.js";
import {
  INTERFACE_LANGUAGE_STORAGE_KEY,
  InterfaceLanguageProvider,
} from "../../src/i18n/InterfaceLanguageProvider.js";

afterEach(cleanup);

function result(
  bookNumber: number,
  chapterNumber: number,
  verseNumber: number,
  matchCount = 1,
): ScriptureSearchResult {
  const book = CANONICAL_BOOKS[bookNumber - 1];
  if (!book) throw new Error(`Unknown canonical Book ${bookNumber}.`);
  return {
    span: {
      workCode: "KJV",
      storageId: `KJV-${bookNumber}-${chapterNumber}-${verseNumber}`,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber: book.chaptersOffset + chapterNumber,
      verseNumber,
      osisId: `${book.osisId}.${chapterNumber}.${verseNumber}`,
      characterStart: 0,
      characterLength: 10,
    },
    verseText: "abcdefghij",
    matches: Array.from({ length: matchCount }, (_, index) => ({
      characterStart: index,
      characterLength: 1,
      characterEnd: index + 1,
      matchedText: "a",
      captureGroups: [],
    })),
  };
}

describe("ScriptureSearchResultTreeView", () => {
  it("renders canon labels and counts, keeps testaments open, and selects leaves", () => {
    const results = [
      result(1, 1, 1, 2),
      result(2, 1, 2),
      result(40, 1, 1),
    ];
    const unchanged = structuredClone(results);
    const onSelectResult = vi.fn();
    const resolveBookLabel = vi.fn((_workCode, book) =>
      book.bookNumber === 1 ? "创世记" :
        book.bookNumber === 2 ? "出埃及记" : "马太福音"
    );
    render(
      <ScriptureSearchResultTreeView
        results={results}
        workCode="KJV"
        resolveBookLabel={resolveBookLabel}
        selectedResultKey="KJV-1-1"
        onSelectResult={onSelectResult}
      />,
    );

    expect(screen.getByText("旧约 · 2个经节 · 3个匹配")).toBeInTheDocument();
    expect(screen.getByText("新约 · 1个经节 · 1个匹配")).toBeInTheDocument();
    expect(screen.getByText("五经 · 2个经节 · 3个匹配")).toBeInTheDocument();
    expect(resolveBookLabel).toHaveBeenCalledWith(
      "KJV",
      expect.objectContaining({ title: "Genesis" }),
    );
    expect(screen.getByText("创世记 · 1个经节 · 2个匹配")).toBeInTheDocument();

    const testamentDetails = screen.getByText("旧约 · 2个经节 · 3个匹配").closest("details");
    const categorySummary = screen.getByText("五经 · 2个经节 · 3个匹配");
    expect(testamentDetails).toHaveAttribute("open");
    expect(categorySummary.closest("details")).not.toHaveAttribute("open");

    fireEvent.click(categorySummary);
    const genesisSummary = screen.getByText("创世记 · 1个经节 · 2个匹配");
    fireEvent.click(genesisSummary);
    const leaf = screen.getByRole("listitem", { name: "创世记 1:1" });
    expect(leaf).toHaveAttribute("aria-current", "true");
    expect(leaf).toHaveClass("selected");
    expect(screen.getAllByRole("listitem", { name: /创世记/ })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /在左侧打开/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /在右侧打开/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /创世记 1:1/ }));
    expect(onSelectResult).toHaveBeenCalledWith(results[0]);

    expect(results).toEqual(unchanged);
    expect(results[0]).toBeDefined();
  });

  it("shows exactly one Verse with the actual repeated-match count and shared highlighting", () => {
    const results = [{
      ...result(5, 10, 14, 3),
      verseText: "a-b-c",
      matches: [
        { characterStart: 0, characterLength: 1, characterEnd: 1, matchedText: "a", captureGroups: [] },
        { characterStart: 2, characterLength: 1, characterEnd: 3, matchedText: "b", captureGroups: [] },
        { characterStart: 4, characterLength: 1, characterEnd: 5, matchedText: "c", captureGroups: [] },
      ],
    }] satisfies ScriptureSearchResult[];

    render(
      <ScriptureSearchResultTreeView
        results={results}
        workCode="KJV"
        resolveBookLabel={(_workCode, book) =>
          book.bookNumber === 5 ? "申命记" : book.title
        }
      />,
    );

    expect(screen.getByText("申命记 · 1个经节 · 3个匹配")).toBeInTheDocument();
    fireEvent.click(screen.getByText("申命记 · 1个经节 · 3个匹配"));
    expect(screen.getByRole("listitem", { name: "申命记 10:14" })).toBeInTheDocument();
    const verseText = document.querySelector(".search-verse-text");
    expect(verseText?.textContent).toBe("a-b-c");
    expect(verseText?.querySelectorAll("mark")).toHaveLength(3);
  });

  it("renders English canon and count labels", () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "en");
    render(
      <InterfaceLanguageProvider>
        <ScriptureSearchResultTreeView
          results={[result(1, 1, 1, 2)]}
          workCode="KJV"
          resolveBookLabel={(_workCode, book) => book.title}
        />
      </InterfaceLanguageProvider>,
    );
    expect(screen.getByText("Old Testament · 1 verses · 2 matches")).toBeInTheDocument();
    expect(screen.getByText("Pentateuch · 1 verses · 2 matches")).toBeInTheDocument();
  });
});
