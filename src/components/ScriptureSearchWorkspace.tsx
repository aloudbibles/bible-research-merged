import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type {
  ScriptureSearchCapability,
  ScriptureSearchRequest,
  ScriptureSearchWork,
} from "../application/scripture-search/ScriptureSearchCapability.js";
import type {
  ScriptureSearchHistoryEntry,
  ScriptureSearchHistoryStore,
} from "../application/scripture-search/ScriptureSearchHistoryStore.js";
import {
  deduplicateSearchHistory,
  MAX_HISTORY_ENTRIES,
  normalizeSearchRegexFlags,
} from "../application/scripture-search/ScriptureSearchHistoryStore.js";
import type { ScriptureSearchResult } from "../core/search/index.js";
import type { PaneSide } from "./candidateChapterPanelModel.js";
import { CANONICAL_BOOKS } from "../core/scripture/standardBookStructure.js";

export const INITIAL_VISIBLE_RESULTS = 50;

interface ScriptureSearchWorkspaceProps {
  readonly capability: ScriptureSearchCapability;
  readonly historyStore: ScriptureSearchHistoryStore;
  readonly works: readonly ScriptureSearchWork[];
  readonly preferredWorkCode: string | null;
  readonly onOpenResult: (
    side: PaneSide,
    result: ScriptureSearchResult,
  ) => void;
}

function highlightVerse(
  verseText: string,
  result: ScriptureSearchResult,
): ReactNode {
  const sorted = [...result.matches]
    .filter((match) => match.characterLength > 0)
    .sort((left, right) => left.characterStart - right.characterStart);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (let index = 0; index < sorted.length; index += 1) {
    const match = sorted[index];
    const start = Math.max(0, match.characterStart);
    const end = Math.min(verseText.length, start + match.characterLength);
    if (start < cursor) continue;
    if (cursor < start) nodes.push(verseText.slice(cursor, start));
    nodes.push(
      <mark key={`${start}-${end}-${index}`}>
        {verseText.slice(start, end)}
      </mark>,
    );
    cursor = end;
  }
  if (cursor < verseText.length) nodes.push(verseText.slice(cursor));
  return nodes;
}

export function ScriptureSearchWorkspace({
  capability,
  historyStore,
  works,
  preferredWorkCode,
  onOpenResult,
}: ScriptureSearchWorkspaceProps) {
  const initialWorkCode =
    (preferredWorkCode &&
      works.some((work) => work.code === preferredWorkCode)
      ? preferredWorkCode
      : works[0]?.code) ?? "";
  const [workCode, setWorkCode] = useState(initialWorkCode);
  const [mode, setMode] = useState<"literal" | "regex">("literal");
  const [query, setQuery] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [regexFlags, setRegexFlags] = useState("");
  const [results, setResults] = useState<readonly ScriptureSearchResult[]>([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_RESULTS);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidRegex, setInvalidRegex] = useState(false);
  const [history, setHistory] = useState<readonly ScriptureSearchHistoryEntry[]>(
    () => {
      try {
        return historyStore.load().entries;
      } catch {
        return Object.freeze([]);
      }
    },
  );
  const [historyWarning, setHistoryWarning] = useState<string | null>(null);
  const requestGeneration = useRef(0);
  const activeAbort = useRef<AbortController | null>(null);
  const queryRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!workCode && works.length > 0) setWorkCode(works[0].code);
  }, [workCode, works]);

  const persistHistory = (entries: readonly ScriptureSearchHistoryEntry[]) => {
    setHistory(entries);
    try {
      if (!historyStore.save(entries)) {
        setHistoryWarning("Search history could not be saved. Searching remains available.");
      } else {
        setHistoryWarning(null);
      }
    } catch {
      setHistoryWarning("Search history could not be saved. Searching remains available.");
    }
  };

  const runSearch = async (
    override?: Partial<ScriptureSearchRequest>,
  ) => {
    const request: ScriptureSearchRequest = {
      workCode: override?.workCode ?? workCode,
      mode: override?.mode ?? mode,
      query: override?.query ?? query,
      caseSensitive: override?.caseSensitive ?? caseSensitive,
      regexFlags: normalizeSearchRegexFlags(
        override?.regexFlags ?? regexFlags,
      ),
    };
    if (!request.query.trim()) {
      setError("Enter a non-empty search query.");
      setInvalidRegex(false);
      queryRef.current?.focus();
      return;
    }
    const generation = ++requestGeneration.current;
    activeAbort.current?.abort();
    const controller = new AbortController();
    activeAbort.current = controller;
    setSearching(true);
    setError(null);
    setInvalidRegex(false);
    try {
      const response = await capability.search(request, controller.signal);
      if (
        generation !== requestGeneration.current ||
        controller.signal.aborted
      ) {
        return;
      }
      if (response.kind === "success") {
        setResults(response.results);
        setVisibleCount(INITIAL_VISIBLE_RESULTS);
        persistHistory(deduplicateSearchHistory(history, {
          query: request.query,
          mode: request.mode,
          workCode: request.workCode,
          caseSensitive: request.caseSensitive,
          regexFlags: normalizeSearchRegexFlags(request.regexFlags),
        }));
      } else if (response.kind === "invalid-regex") {
        setInvalidRegex(true);
        setError(response.message);
        setResults([]);
      } else if (response.kind === "invalid-request") {
        setError(response.message);
        setResults([]);
      } else if (response.kind === "work-not-found") {
        setError(`The selected Work (${response.workCode}) is not available.`);
        setResults([]);
      } else if (response.kind === "work-read-failure") {
        setError(`Could not read the selected Work: ${response.message}`);
        setResults([]);
      } else {
        setError("The Bible search runtime is unavailable.");
        setResults([]);
      }
    } catch (caught) {
      if (
        generation !== requestGeneration.current ||
        controller.signal.aborted
      ) {
        return;
      }
      setError(caught instanceof Error ? caught.message : String(caught));
      setResults([]);
    } finally {
      if (generation === requestGeneration.current) setSearching(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void runSearch();
  };

  const restoreHistory = (entry: ScriptureSearchHistoryEntry) => {
    setWorkCode(entry.workCode);
    setMode(entry.mode);
    setQuery(entry.query);
    setCaseSensitive(entry.caseSensitive);
    setRegexFlags(normalizeSearchRegexFlags(entry.regexFlags));
    void runSearch({
      workCode: entry.workCode,
      mode: entry.mode,
      query: entry.query,
      caseSensitive: entry.caseSensitive,
      regexFlags: entry.regexFlags,
    });
  };

  const deleteHistoryEntry = (entry: ScriptureSearchHistoryEntry) => {
    persistHistory(history.filter((item) =>
      item.query !== entry.query ||
      item.mode !== entry.mode ||
      item.workCode !== entry.workCode ||
      item.caseSensitive !== entry.caseSensitive ||
      normalizeSearchRegexFlags(item.regexFlags) !==
        normalizeSearchRegexFlags(entry.regexFlags)
    ));
  };

  const clearHistory = () => persistHistory(Object.freeze([]));
  const clearResults = () => {
    requestGeneration.current += 1;
    activeAbort.current?.abort();
    setResults([]);
    setVisibleCount(INITIAL_VISIBLE_RESULTS);
    setError(null);
    setInvalidRegex(false);
  };

  const workName = (code: string) =>
    works.find((work) => work.code === code)?.name ?? code;

  const matchCount = results.reduce(
    (total, result) =>
      total + result.matches.filter((match) => match.characterLength > 0).length,
    0,
  );

  return (
    <section className="scripture-search-workspace" aria-labelledby="scripture-search-heading">
      <div className="search-header">
        <small>RESEARCH WORKSPACE</small>
        <h1 id="scripture-search-heading">全书搜索</h1>
      </div>

      <form className="search-form" onSubmit={submit} noValidate>
        <label>
          圣经版本
          <select
            aria-label="圣经版本"
            value={workCode}
            onChange={(event) => setWorkCode(event.target.value)}
            disabled={works.length === 0}
          >
            {works.map((work) =>
              <option key={work.code} value={work.code}>
                {work.name} ({work.code})
              </option>,
            )}
          </select>
        </label>

        <fieldset className="search-mode">
          <legend>搜索模式</legend>
          <label>
            <input
              type="radio"
              name="search-mode"
              checked={mode === "literal"}
              onChange={() => setMode("literal")}
            />
            Literal
          </label>
          <label>
            <input
              type="radio"
              name="search-mode"
              checked={mode === "regex"}
              onChange={() => setMode("regex")}
            />
            Regex
          </label>
        </fieldset>

        <label className="search-query-label">
          搜索内容
          <input
            ref={queryRef}
            type="search"
            value={query}
            aria-invalid={invalidRegex || (!error ? undefined : true)}
            aria-describedby={mode === "regex" ? "regex-help search-error" : "search-error"}
            onChange={(event) => setQuery(event.target.value)}
            disabled={works.length === 0}
          />
        </label>

        <label className="search-case-sensitive">
          <input
            type="checkbox"
            checked={caseSensitive}
            onChange={(event) => setCaseSensitive(event.target.checked)}
          />
          区分大小写
        </label>

        {mode === "regex" && (
          <fieldset className="regex-flags">
            <legend>Regex flags</legend>
            {[
              ["i", "i（忽略大小写）"],
              ["m", "m（多行）"],
              ["u", "u（Unicode）"],
              ["s", "s（dotAll）"],
            ].map(([flag, label]) => (
              <label key={flag}>
                <input
                  type="checkbox"
                  checked={normalizeSearchRegexFlags(regexFlags).includes(flag)}
                  onChange={(event) => {
                    const next = new Set(normalizeSearchRegexFlags(regexFlags));
                    if (event.target.checked) next.add(flag);
                    else next.delete(flag);
                    setRegexFlags(normalizeSearchRegexFlags(Array.from(next).join("")));
                  }}
                />
                {label}
              </label>
            ))}
            <small id="regex-help">Supported flags exclude duplicate global matching (g).</small>
          </fieldset>
        )}

        <div className="search-form-actions">
          <button type="submit" disabled={works.length === 0 || searching}>
            {searching ? "搜索中…" : "搜索"}
          </button>
          <button type="button" onClick={clearResults}>清除结果</button>
        </div>
      </form>

      {works.length === 0 && (
        <p className="search-status" role="status">
          没有可搜索的经文版本。
        </p>
      )}
      {error && (
        <p id="search-error" className="search-error" role="alert">
          {error}
        </p>
      )}
      {historyWarning && (
        <p className="search-history-warning" role="status">{historyWarning}</p>
      )}

      <aside className="recent-searches" aria-labelledby="recent-searches-heading">
        <div className="recent-searches-heading">
          <h2 id="recent-searches-heading">最近搜索</h2>
          {history.length > 0 && (
            <button type="button" onClick={clearHistory}>清除全部</button>
          )}
        </div>
        {history.length === 0 ? (
          <p>暂无搜索历史。</p>
        ) : (
          <ul>
            {history.map((entry) => (
              <li key={[
                entry.query,
                entry.mode,
                entry.workCode,
                entry.caseSensitive,
                normalizeSearchRegexFlags(entry.regexFlags),
              ].join("\u0000")}>
                <button
                  type="button"
                  className="history-run"
                  onClick={() => restoreHistory(entry)}
                >
                  {entry.query} · {entry.workCode} · {entry.mode}
                </button>
                <button
                  type="button"
                  aria-label={`删除搜索 ${entry.query}`}
                  onClick={() => deleteHistoryEntry(entry)}
                >
                  删除
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      <div className="search-summary" aria-live="polite">
        {results.length > 0
          ? `${results.length} 个经节，${matchCount} 个匹配`
          : searching
            ? "正在搜索…"
            : !error && query.trim() && works.length > 0
              ? "无匹配结果"
              : ""}
      </div>

      {results.length > 0 && (
        <ol className="search-results" aria-label="搜索结果">
          {results.slice(0, visibleCount).map((result) => {
            const book = CANONICAL_BOOKS.find(
              (item) => item.bookNumber === result.span.bookNumber,
            );
            const label =
              `${workName(result.span.workCode)} ${book?.title ?? result.span.bookNumber}.${result.span.chapterNumber}:${result.span.verseNumber}`;
            return (
              <li key={`${result.span.workCode}-${result.span.absoluteChapterNumber}-${result.span.verseNumber}`}>
                <article aria-label={label}>
                  <h3>{label}</h3>
                  <p className="search-verse-text">{highlightVerse(result.verseText, result)}</p>
                  <div className="search-result-actions">
                    <button
                      type="button"
                      aria-label={`${label}，在左侧打开`}
                      onClick={() => onOpenResult("left", result)}
                    >
                      在左侧打开
                    </button>
                    <button
                      type="button"
                      aria-label={`${label}，在右侧打开`}
                      onClick={() => onOpenResult("right", result)}
                    >
                      在右侧打开
                    </button>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}

      {visibleCount < results.length && (
        <button
          type="button"
          className="search-show-more"
          onClick={() => setVisibleCount((count) =>
            count + INITIAL_VISIBLE_RESULTS
          )}
        >
          显示更多
        </button>
      )}
    </section>
  );
}
