import {
  buildScriptureSearchResultTree,
  type ScriptureSearchBookLabelResolver,
} from "../application/scripture-search/scriptureSearchResultTree.js";
import {
  type ScriptureSearchResult,
} from "../core/search/index.js";
import {
  highlightScriptureSearchResult,
  scriptureSearchResultKey,
} from "./scriptureSearchResultPresentation.js";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

interface ScriptureSearchResultTreeViewProps {
  readonly results: readonly ScriptureSearchResult[];
  readonly workCode: string;
  readonly resolveBookLabel: ScriptureSearchBookLabelResolver;
  readonly selectedResultKey?: string | null;
  readonly onSelectResult?: (result: ScriptureSearchResult) => void;
}

interface ScriptureSearchResultItemProps {
  readonly result: ScriptureSearchResult;
  readonly label: string;
  readonly selected?: boolean;
  readonly buttonRef?: (element: HTMLButtonElement | null) => void;
  readonly onSelect?: () => void;
}

export function ScriptureSearchResultItem({
  result,
  label,
  selected = false,
  buttonRef,
  onSelect,
}: ScriptureSearchResultItemProps) {
  return (
    <button
      type="button"
      className="search-result-select"
      aria-pressed={onSelect ? selected : undefined}
      ref={buttonRef}
      onClick={onSelect}
    >
      <h3>{label}</h3>
      <p className="search-verse-text">
        {highlightScriptureSearchResult(result)}
      </p>
    </button>
  );
}

export function ScriptureSearchResultTreeView({
  results,
  workCode,
  resolveBookLabel,
  selectedResultKey = null,
  onSelectResult,
}: ScriptureSearchResultTreeViewProps) {
  const { t } = useInterfaceLanguage();
  const tree = buildScriptureSearchResultTree(
    results,
    (_resultWorkCode, book) => resolveBookLabel(workCode, book),
  );

  return (
    <div className="search-result-tree" aria-label={t("search.results.treeAria")}>
      <ul className="search-result-tree-testaments">
        {tree.testaments.map((testament) => (
          <li key={testament.testament}>
            <details open>
              <summary>
                {testament.testament === "OLD_TESTAMENT"
                  ? t("search.tree.oldTestament")
                  : t("search.tree.newTestament")} · {t("search.results.verseCount", { count: testament.verseCount })} ·{" "}
                {t("search.results.matchCount", { count: testament.matchCount })}
              </summary>
              <ul>
                {testament.categories.map((category) => (
                  <li key={category.category}>
                    <details>
                      <summary>
                        {t(category.category === "PENTATEUCH"
                          ? "search.tree.pentateuch"
                          : category.category === "HISTORY"
                            ? "search.tree.history"
                            : category.category === "POETRY_WISDOM"
                              ? "search.tree.poetryWisdom"
                              : category.category === "PROPHETS"
                                ? "search.tree.prophets"
                                : category.category === "GOSPELS"
                                  ? "search.tree.gospels"
                                  : category.category === "ACTS"
                                    ? "search.tree.acts"
                                    : category.category === "PAULINE_EPISTLES"
                                      ? "search.tree.paulineEpistles"
                                      : category.category === "GENERAL_EPISTLES"
                                        ? "search.tree.generalEpistles"
                                        : "search.tree.revelation")} · {t("search.results.verseCount", { count: category.verseCount })} ·{" "}
                        {t("search.results.matchCount", { count: category.matchCount })}
                      </summary>
                      <ul>
                        {category.books.map((book) => (
                          <li key={book.bookNumber}>
                            <details>
                              <summary>
                                {book.bookLabel} · {t("search.results.verseCount", { count: book.verseCount })} ·{" "}
                                {t("search.results.matchCount", { count: book.matchCount })}
                              </summary>
                              <ol className="search-result-tree-leaves">
                                {book.verses.map((result) => {
                                  const label =
                                    `${book.bookLabel} ${result.span.chapterNumber}:${result.span.verseNumber}`;
                                  const key = scriptureSearchResultKey(result);
                                  const selected = key === selectedResultKey;
                                  return (
                                    <li
                                      key={key}
                                      aria-label={label}
                                      aria-current={selected ? "true" : undefined}
                                      className={selected ? "selected" : undefined}
                                    >
                                      <ScriptureSearchResultItem
                                        result={result}
                                        label={label}
                                        selected={selected}
                                        onSelect={onSelectResult
                                          ? () => onSelectResult(result)
                                          : undefined}
                                      />
                                    </li>
                                  );
                                })}
                              </ol>
                            </details>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
