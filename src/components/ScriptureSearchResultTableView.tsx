import type { ScriptureSearchResult } from "../core/search/index.js";
import {
  highlightScriptureSearchResult,
  scriptureSearchResultKey,
} from "./scriptureSearchResultPresentation.js";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

interface ScriptureSearchResultTableViewProps {
  readonly results: readonly ScriptureSearchResult[];
  readonly resolveBookLabel: (workCode: string, bookNumber: number) => string;
  readonly selectedResultKey?: string | null;
  readonly onSelectResult?: (result: ScriptureSearchResult) => void;
}

const CUVS_COMPACT_BOOK_LABELS: Readonly<Record<number, string>> = Object.freeze({
  1: "创",
  2: "出",
  3: "利",
  4: "民",
  5: "申",
  6: "书",
  7: "士",
  8: "得",
  9: "撒上",
  10: "撒下",
  11: "王上",
  12: "王下",
  13: "代上",
  14: "代下",
  15: "拉",
  16: "尼",
  17: "斯",
  18: "伯",
  19: "诗",
  20: "箴",
  21: "传",
  22: "歌",
  23: "赛",
  24: "耶",
  25: "哀",
  26: "结",
  27: "但",
  28: "何",
  29: "珥",
  30: "摩",
  31: "俄",
  32: "拿",
  33: "弥",
  34: "鸿",
  35: "哈",
  36: "番",
  37: "该",
  38: "亚",
  39: "玛",
  40: "太",
  41: "可",
  42: "路",
  43: "约",
  44: "徒",
  45: "罗",
  46: "林前",
  47: "林后",
  48: "加",
  49: "弗",
  50: "腓",
  51: "西",
  52: "帖前",
  53: "帖后",
  54: "提前",
  55: "提后",
  56: "多",
  57: "门",
  58: "来",
  59: "雅",
  60: "彼前",
  61: "彼后",
  62: "约一",
  63: "约二",
  64: "约三",
  65: "犹",
  66: "启",
});

function compactReference(
  result: ScriptureSearchResult,
  fullBookLabel: string,
): string {
  const bookLabel =
    result.span.workCode === "CUVS"
      ? CUVS_COMPACT_BOOK_LABELS[result.span.bookNumber] ?? fullBookLabel
      : fullBookLabel;
  return `${bookLabel}${result.span.chapterNumber}:${result.span.verseNumber}`;
}

export function ScriptureSearchResultTableView({
  results,
  resolveBookLabel,
  selectedResultKey = null,
  onSelectResult,
}: ScriptureSearchResultTableViewProps) {
  const { t } = useInterfaceLanguage();
  if (results.length === 0) return null;

  return (
    <div className="search-result-table-scroll" aria-label={t("search.results.tableAria")}>
      <table className="search-result-table">
        <thead>
          <tr>
            <th scope="col">{t("search.results.verseColumn")}</th>
            <th scope="col">{t("search.results.matchCountColumn")}</th>
            <th scope="col">{t("search.results.verseTextColumn")}</th>
          </tr>
        </thead>
        <tbody>
          {results.map((result) => {
            const key = scriptureSearchResultKey(result);
            const matchCount = result.matches.length;
            const selected = key === selectedResultKey;
            const reference = compactReference(
              result,
              resolveBookLabel(result.span.workCode, result.span.bookNumber),
            );
            return (
              <tr
                key={key}
                className={selected ? "selected" : undefined}
                aria-current={selected ? "true" : undefined}
                onClick={() => onSelectResult?.(result)}
              >
                <th scope="row">
                  <button
                    type="button"
                    className="search-result-table-select"
                    aria-label={reference}
                    aria-pressed={selected}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelectResult?.(result);
                    }}
                  >
                    {reference}
                  </button>
                </th>
                <td
                  className="search-result-table-match-count"
                  aria-label={t("search.results.matchCountAria", { count: matchCount })}
                >
                  {matchCount > 1 ? matchCount : ""}
                </td>
                <td className="search-result-table-verse">
                  {highlightScriptureSearchResult(result)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
