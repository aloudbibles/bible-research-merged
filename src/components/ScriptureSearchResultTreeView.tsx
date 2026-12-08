import {
  buildScriptureSearchResultTree,
  type ScriptureSearchBookLabelResolver,
} from "../application/scripture-search/scriptureSearchResultTree.js";
import {
  getScriptureSearchHighlightSegments,
  type ScriptureSearchResult,
} from "../core/search/index.js";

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

const TESTAMENT_LABEL = {
  OLD_TESTAMENT: "旧约",
  NEW_TESTAMENT: "新约",
} as const;

const CATEGORY_LABEL = {
  PENTATEUCH: "五经",
  HISTORY: "历史书",
  POETRY_WISDOM: "诗歌智慧书",
  PROPHETS: "先知书",
  GOSPELS: "福音书",
  ACTS: "使徒行传",
  PAULINE_EPISTLES: "保罗书信",
  GENERAL_EPISTLES: "普通书信",
  REVELATION: "启示录",
} as const;

function highlightVerse(verseText: string, result: ScriptureSearchResult) {
  return getScriptureSearchHighlightSegments(verseText, result).map((segment, index) =>
    segment.marked
      ? <mark key={index}>{segment.text}</mark>
      : <span key={index}>{segment.text}</span>,
  );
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
        {highlightVerse(result.verseText, result)}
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
  const tree = buildScriptureSearchResultTree(
    results,
    (_resultWorkCode, book) => resolveBookLabel(workCode, book),
  );

  return (
    <div className="search-result-tree" aria-label="搜索结果正典树">
      <ul className="search-result-tree-testaments">
        {tree.testaments.map((testament) => (
          <li key={testament.testament}>
            <details open>
              <summary>
                {TESTAMENT_LABEL[testament.testament]} · {testament.verseCount}个经节 ·{" "}
                {testament.matchCount}个匹配
              </summary>
              <ul>
                {testament.categories.map((category) => (
                  <li key={category.category}>
                    <details>
                      <summary>
                        {CATEGORY_LABEL[category.category]} · {category.verseCount}个经节 ·{" "}
                        {category.matchCount}个匹配
                      </summary>
                      <ul>
                        {category.books.map((book) => (
                          <li key={book.bookNumber}>
                            <details>
                              <summary>
                                {book.bookLabel} · {book.verseCount}个经节 ·{" "}
                                {book.matchCount}个匹配
                              </summary>
                              <ol className="search-result-tree-leaves">
                                {book.verses.map((result) => {
                                  const label =
                                    `${book.bookLabel} ${result.span.chapterNumber}:${result.span.verseNumber}`;
                                  const key =
                                    `${result.span.workCode}-${result.span.absoluteChapterNumber}-${result.span.verseNumber}`;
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
