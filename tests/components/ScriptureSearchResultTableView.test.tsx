/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import type { ScriptureSearchResult } from "../../src/core/search/index.js";
import { ScriptureSearchResultTableView } from "../../src/components/ScriptureSearchResultTableView.js";
import {
  INTERFACE_LANGUAGE_STORAGE_KEY,
  InterfaceLanguageProvider,
} from "../../src/i18n/InterfaceLanguageProvider.js";

afterEach(cleanup);

function result(
  workCode: string,
  bookNumber: number,
  chapterNumber: number,
  verseNumber: number,
  starts: readonly number[],
): ScriptureSearchResult {
  const book = CANONICAL_BOOKS[bookNumber - 1];
  if (!book) throw new Error(`Unknown canonical Book ${bookNumber}.`);
  return {
    span: {
      workCode,
      storageId: `${workCode}-${bookNumber}-${chapterNumber}-${verseNumber}`,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber: book.chaptersOffset + chapterNumber,
      verseNumber,
      osisId: `${book.osisId}.${chapterNumber}.${verseNumber}`,
      characterStart: 0,
      characterLength: 12,
    },
    verseText: "在起初，神创造天地。",
    matches: starts.map((characterStart) => ({
      characterStart,
      characterLength: 2,
      characterEnd: characterStart + 2,
      matchedText: "起初",
      captureGroups: [],
    })),
  };
}

describe("ScriptureSearchResultTableView", () => {
  it("renders compact references, exact match counts, complete highlighted text, and selection", () => {
    const results = [
      result("CUVS", 19, 114, 10, [1]),
      result("CUVS", 62, 2, 1, [1, 4, 7]),
      result("KJV", 19, 114, 10, [1, 4]),
    ];
    const before = structuredClone(results);
    const onSelectResult = vi.fn();
    const { container } = render(
      <ScriptureSearchResultTableView
        results={results}
        resolveBookLabel={(_workCode, bookNumber) =>
          bookNumber === 19 ? "Psalms" : "1 John"
        }
        selectedResultKey={`CUVS-${CANONICAL_BOOKS[18].chaptersOffset + 114}-10`}
        onSelectResult={onSelectResult}
      />,
    );

    const table = screen.getByRole("table");
    expect(
      within(table).getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual(["经节", "匹配数", "经文"]);

    const psalmButton = screen.getByRole("button", { name: "诗114:10" });
    const selectedRow = psalmButton.closest("tr");
    expect(selectedRow).toHaveClass("selected");
    expect(selectedRow).toHaveAttribute("aria-current", "true");
    expect(psalmButton).toHaveAttribute("aria-pressed", "true");
    expect(within(selectedRow as HTMLElement).getByLabelText("1 次匹配")).toBeEmptyDOMElement();
    expect(screen.getByRole("button", { name: "约一2:1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Psalms114:10" })).toBeInTheDocument();
    expect(within(table).getByText("3", { selector: "td" })).toBeInTheDocument();
    expect(within(table).getByText("2", { selector: "td" })).toBeInTheDocument();
    const threeMatchRow = screen.getByRole("button", { name: "约一2:1" }).closest("tr");
    expect(threeMatchRow?.querySelectorAll("mark")).toHaveLength(3);

    const verseCell = container.querySelector("tbody tr td.search-result-table-verse");
    expect(verseCell?.textContent).toBe("在起初，神创造天地。");
    expect(verseCell?.querySelectorAll("mark")).toHaveLength(1);
    expect(verseCell).toHaveClass("search-result-table-verse");

    psalmButton.focus();
    expect(psalmButton).toHaveFocus();
    fireEvent.click(psalmButton);
    expect(onSelectResult).toHaveBeenCalledWith(results[0]);
    expect(results).toEqual(before);
  });

  it("does not render a table for empty results", () => {
    const { container } = render(
      <ScriptureSearchResultTableView
        results={[]}
        resolveBookLabel={() => "Book"}
      />,
    );
    expect(container.firstChild).toBeNull();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders English table labels and remains on the same selected result", () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "en");
    const results = [result("CUVS", 19, 114, 10, [1])];
    render(
      <InterfaceLanguageProvider>
        <ScriptureSearchResultTableView
          results={results}
          resolveBookLabel={(_workCode, bookNumber) =>
            bookNumber === 19 ? "Psalms" : "Book"
          }
        />
      </InterfaceLanguageProvider>,
    );
    expect(
      within(screen.getByRole("table")).getAllByRole("columnheader").map(
        (header) => header.textContent,
      ),
    ).toEqual(["Verse", "Matches", "Text"]);
    expect(screen.getByRole("button", { name: "诗114:10" })).toBeInTheDocument();
  });

  it("selects a row from any cell while keeping the reference button as its keyboard entry", () => {
    const results = [
      result("CUVS", 1, 1, 1, [1]),
      result("CUVS", 2, 1, 2, [1, 4]),
    ];
    const onSelectResult = vi.fn();
    const { rerender } = render(
      <ScriptureSearchResultTableView
        results={results}
        resolveBookLabel={(_workCode, bookNumber) =>
          bookNumber === 1 ? "Genesis" : "Exodus"
        }
        onSelectResult={onSelectResult}
      />,
    );

    const secondButton = screen.getByRole("button", { name: "出1:2" });
    const secondRow = secondButton.closest("tr");
    if (!secondRow) throw new Error("Second result row missing.");
    const cells = within(secondRow).getAllByRole("cell");

    fireEvent.click(cells[1]);
    expect(onSelectResult).toHaveBeenLastCalledWith(results[1]);
    fireEvent.click(cells[0]);
    expect(onSelectResult).toHaveBeenLastCalledWith(results[1]);
    fireEvent.click(within(secondRow).getByRole("rowheader"));
    expect(onSelectResult).toHaveBeenLastCalledWith(results[1]);

    fireEvent.click(secondButton);
    expect(onSelectResult).toHaveBeenCalledTimes(4);
    expect(onSelectResult).toHaveBeenLastCalledWith(results[1]);

    rerender(
      <ScriptureSearchResultTableView
        results={results}
        resolveBookLabel={(_workCode, bookNumber) =>
          bookNumber === 1 ? "Genesis" : "Exodus"
        }
        selectedResultKey={`CUVS-${CANONICAL_BOOKS[1].chaptersOffset + 1}-2`}
        onSelectResult={onSelectResult}
      />,
    );

    const firstRow = screen.getByRole("button", { name: "创1:1" }).closest("tr");
    expect(secondRow).toHaveAttribute("aria-current", "true");
    expect(secondRow).toHaveClass("selected");
    expect(secondButton).toHaveAttribute("aria-pressed", "true");
    expect(firstRow).not.toHaveAttribute("aria-current");
    expect(firstRow).not.toHaveClass("selected");

    secondButton.focus();
    expect(secondButton).toHaveFocus();
    expect(secondButton).not.toHaveAttribute("tabindex");
    expect(secondRow).not.toHaveAttribute("role");
  });
});
