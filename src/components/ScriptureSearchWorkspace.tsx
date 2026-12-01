import { useEffect, useRef, useState, type FormEvent } from "react";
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
  normalizeSearchRegexFlags,
} from "../application/scripture-search/ScriptureSearchHistoryStore.js";
import {
  countScriptureSearchMatches,
  getScriptureSearchHighlightSegments,
  type ScriptureSearchResult,
} from "../core/search/index.js";
import type { PaneSide } from "./candidateChapterPanelModel.js";
import type { BibleRepository } from "../core/repository/BibleRepository.js";
import type { Verse } from "../core/scripture/Verse.js";
import type { Book } from "../core/scripture/Book.js";

export interface ScriptureSearchSession {
  readonly workCode: string;
  readonly mode: "literal" | "regex";
  readonly query: string;
  readonly caseSensitive: boolean;
  readonly regexFlags: string;
  readonly results: readonly ScriptureSearchResult[];
  readonly selectedResultKey: string | null;
  readonly previewCacheKey?: string | null;
  readonly previewVerses?: readonly Verse[];
  readonly error: string | null;
  readonly invalidRegex: boolean;
  readonly historyWarning: string | null;
}

interface ScriptureSearchWorkspaceProps {
  readonly capability: ScriptureSearchCapability;
  readonly historyStore: ScriptureSearchHistoryStore;
  readonly works: readonly ScriptureSearchWork[];
  readonly preferredWorkCode: string | null;
  readonly repository?: BibleRepository;
  readonly session?: ScriptureSearchSession;
  readonly onSessionChange?: (session: ScriptureSearchSession) => void;
  readonly onOpenResult: (
    side: PaneSide,
    result: ScriptureSearchResult,
  ) => void;
}

function highlightVerse(
  verseText: string,
  result: ScriptureSearchResult,
) {
  return getScriptureSearchHighlightSegments(verseText, result).map((segment, index) =>
    segment.marked
      ? <mark key={index}>{segment.text}</mark>
      : <span key={index}>{segment.text}</span>,
  );
}

export function ScriptureSearchWorkspace({
  capability,
  historyStore,
  works,
  preferredWorkCode,
  repository,
  session,
  onSessionChange,
  onOpenResult,
}: ScriptureSearchWorkspaceProps) {
  const initialWorkCode =
    (preferredWorkCode &&
      works.some((work) => work.code === preferredWorkCode)
      ? preferredWorkCode
      : works[0]?.code) ?? "";
  const [workCode, setWorkCode] = useState(session?.workCode || initialWorkCode);
  const [mode, setMode] = useState<"literal" | "regex">(session?.mode ?? "literal");
  const [query, setQuery] = useState(session?.query ?? "");
  const [caseSensitive, setCaseSensitive] = useState(session?.caseSensitive ?? true);
  const [regexFlags, setRegexFlags] = useState(session?.regexFlags ?? "");
  const [results, setResults] = useState<readonly ScriptureSearchResult[]>(session?.results ?? []);
  const [selectedResultKey, setSelectedResultKey] = useState<string | null>(
    session?.selectedResultKey ?? null,
  );
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(session?.error ?? null);
  const [invalidRegex, setInvalidRegex] = useState(session?.invalidRegex ?? false);
  const [history, setHistory] = useState<readonly ScriptureSearchHistoryEntry[]>(
    () => {
      try {
        return historyStore.load().entries;
      } catch {
        return Object.freeze([]);
      }
    },
  );
  const [historyWarning, setHistoryWarning] = useState<string | null>(
    session?.historyWarning ?? null,
  );
  const [previewVerses, setPreviewVerses] = useState<readonly Verse[]>(
    session?.previewVerses ?? [],
  );
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewCacheKey, setPreviewCacheKey] = useState<string | null>(
    session?.previewCacheKey ?? null,
  );
  const [workBooks, setWorkBooks] = useState<readonly Book[]>([]);
  const requestGeneration = useRef(0);
  const activeAbort = useRef<AbortController | null>(null);
  const previewGeneration = useRef(0);
  const queryRef = useRef<HTMLInputElement | null>(null);
  const resultRefs = useRef(new Map<string, HTMLButtonElement>());
  const previewVerseRefs = useRef(new Map<number, HTMLParagraphElement>());
  const previewCache = useRef(
    session?.previewCacheKey
      ? new Map([[session.previewCacheKey, session.previewVerses ?? []]])
      : new Map<string, readonly Verse[]>(),
  );

  const resultKey = (result: ScriptureSearchResult) =>
    `${result.span.workCode}-${result.span.absoluteChapterNumber}-${result.span.verseNumber}`;

  useEffect(() => {
    onSessionChange?.({
      workCode,
      mode,
      query,
      caseSensitive,
      regexFlags,
      results,
      selectedResultKey,
      previewCacheKey,
      previewVerses,
      error,
      invalidRegex,
      historyWarning,
    });
  }, [
    workCode,
    mode,
    query,
    caseSensitive,
    regexFlags,
    results,
    selectedResultKey,
    previewCacheKey,
    previewVerses,
    error,
    invalidRegex,
    historyWarning,
    onSessionChange,
  ]);

  useEffect(() => {
    if (!workCode && works.length > 0) setWorkCode(works[0].code);
  }, [workCode, works]);

  useEffect(() => {
    if (!repository || typeof repository.getBooks !== "function" || !workCode) {
      setWorkBooks([]);
      return;
    }
    let active = true;
    void repository.getBooks(workCode)
      .then((books) => {
        if (active) setWorkBooks(books);
      })
      .catch(() => {
        if (active) setWorkBooks([]);
      });
    return () => {
      active = false;
    };
  }, [repository, workCode]);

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
        setSelectedResultKey(
          response.results.length > 0
            ? resultKey(response.results[0])
            : null,
        );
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
        setSelectedResultKey(null);
      } else if (response.kind === "invalid-request") {
        setError(response.message);
        setResults([]);
        setSelectedResultKey(null);
      } else if (response.kind === "work-not-found") {
        setError(`The selected Work (${response.workCode}) is not available.`);
        setResults([]);
        setSelectedResultKey(null);
      } else if (response.kind === "work-read-failure") {
        setError(`Could not read the selected Work: ${response.message}`);
        setResults([]);
        setSelectedResultKey(null);
      } else {
        setError("The Bible search runtime is unavailable.");
        setResults([]);
        setSelectedResultKey(null);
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
      setSelectedResultKey(null);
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
    setSelectedResultKey(null);
    setError(null);
    setInvalidRegex(false);
  };

  const bookLabel = (workCodeForBook: string, bookNumber: number) => {
    const book = workBooks.find((candidate) =>
      candidate.workCode === workCodeForBook &&
      candidate.bookNumber === bookNumber
    );
    return book?.title || book?.abbreviation || String(bookNumber);
  };

  const matchCount = countScriptureSearchMatches(results);
  const selectedResult =
    results.find((result) => resultKey(result) === selectedResultKey) ??
    results[0] ??
    null;
  const previewKey = selectedResult
    ? `${selectedResult.span.workCode}-${selectedResult.span.bookNumber}-${selectedResult.span.chapterNumber}`
    : null;

  useEffect(() => {
    const generation = ++previewGeneration.current;
    if (!selectedResult || !previewKey || !repository) {
      setPreviewVerses([]);
      setPreviewLoading(false);
      setPreviewError(repository ? null : "章预览不可用。");
      setPreviewCacheKey(previewKey);
      return;
    }
    const cached = previewCache.current.get(previewKey);
    if (cached) {
      setPreviewVerses(cached);
      setPreviewLoading(false);
      setPreviewError(null);
      setPreviewCacheKey(previewKey);
      return;
    }
    setPreviewLoading(true);
    setPreviewError(null);
    void repository.getVerses(
      selectedResult.span.workCode,
      selectedResult.span.bookNumber,
      selectedResult.span.chapterNumber,
    ).then((verses) => {
      if (previewGeneration.current !== generation) return;
      previewCache.current.set(previewKey, verses);
      setPreviewVerses(verses);
      setPreviewCacheKey(previewKey);
      setPreviewLoading(false);
    }).catch((caught) => {
      if (previewGeneration.current !== generation) return;
      setPreviewVerses([]);
      setPreviewLoading(false);
      setPreviewError(caught instanceof Error ? caught.message : String(caught));
    });
  }, [repository, previewKey, selectedResult]);

  useEffect(() => {
    if (!selectedResultKey) return;
    const frame = window.requestAnimationFrame(() => {
      resultRefs.current.get(selectedResultKey)?.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [selectedResultKey]);

  useEffect(() => {
    if (!selectedResult || previewLoading) return;
    const frame = window.requestAnimationFrame(() => {
      previewVerseRefs.current
        .get(selectedResult.span.verseNumber)
        ?.scrollIntoView?.({
          block: "nearest",
          inline: "nearest",
        });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [previewLoading, previewVerses, selectedResult]);

  return (
    <section className="scripture-search-workspace" aria-label="全书搜索">
      <div className="search-top-row">
        <div className="search-controls-panel">
          <form className="search-form" onSubmit={submit} noValidate>
        <div className="search-control-row search-work-row">
          <label htmlFor="search-work">圣经版本</label>
          <select
            id="search-work"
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
        </div>

        <fieldset className="search-control-row search-mode">
          <legend>搜索模式</legend>
          <div className="search-mode-segmented" role="radiogroup" aria-label="搜索模式">
            <label>
              <input
                type="radio"
                name="search-mode"
                checked={mode === "literal"}
                onChange={() => setMode("literal")}
              />
              <span>Literal</span>
            </label>
            <label>
              <input
                type="radio"
                name="search-mode"
                checked={mode === "regex"}
                onChange={() => setMode("regex")}
              />
              <span>Regex</span>
            </label>
          </div>
        </fieldset>

        <div className="search-control-row search-query-row">
          <label htmlFor="search-query">搜索内容</label>
          <div className="search-query-options">
            <input
              id="search-query"
              ref={queryRef}
              type="search"
              aria-label="搜索内容"
              value={query}
              aria-invalid={invalidRegex || (!error ? undefined : true)}
              aria-describedby={mode === "regex" ? "regex-help search-error" : "search-error"}
              onChange={(event) => setQuery(event.target.value)}
              disabled={works.length === 0}
            />
            {mode === "literal" ? (
              <label className="search-case-sensitive">
                <input
                  type="checkbox"
                  checked={caseSensitive}
                  onChange={(event) => setCaseSensitive(event.target.checked)}
                />
                区分大小写
              </label>
            ) : (
              <fieldset className="regex-flags" aria-label="Regex flags">
                <legend>Regex flags</legend>
                {[
                  ["i", "忽略大小写"],
                  ["s", "dotAll"],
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
                <small id="regex-help">全局匹配已自动启用</small>
              </fieldset>
            )}
          </div>
        </div>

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
        </div>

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
          <ul
            className="recent-searches-list"
            tabIndex={0}
            aria-label="最近搜索历史列表"
          >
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
      </div>

      {results.length > 0 && (
        <div className="search-main-split">
          <section className="search-results-column" aria-label="完整搜索结果">
            <div className="search-summary" aria-live="polite">
              {results.length} 个经节，{matchCount} 个匹配
            </div>
            <ol className="search-results">
              {results.map((result) => {
                const label =
                  `${bookLabel(result.span.workCode, result.span.bookNumber)} ${result.span.chapterNumber}:${result.span.verseNumber}`;
                const key = resultKey(result);
                return (
                  <li
                    key={key}
                    aria-label={label}
                    aria-current={key === selectedResultKey ? "true" : undefined}
                    className={key === selectedResultKey ? "selected" : undefined}
                  >
                      <button
                        type="button"
                        className="search-result-select"
                        aria-pressed={key === selectedResultKey}
                        ref={(element) => {
                          if (element) resultRefs.current.set(key, element);
                          else resultRefs.current.delete(key);
                        }}
                        onClick={() => setSelectedResultKey(key)}
                      >
                        <h3>{label}</h3>
                        <p className="search-verse-text">{highlightVerse(result.verseText, result)}</p>
                      </button>
                      {key === selectedResultKey && (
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
                      )}
                  </li>
                );
              })}
            </ol>
          </section>

          <aside className="search-chapter-preview" aria-label="所选经节章预览">
            {selectedResult ? (
              <>
                <h2>
                  {bookLabel(
                    selectedResult.span.workCode,
                    selectedResult.span.bookNumber,
                  )}
                  {" "}
                  {selectedResult.span.chapterNumber}
                </h2>
                {previewLoading && <p role="status">正在加载章预览…</p>}
                {previewError && <p className="search-error" role="alert">{previewError}</p>}
                {!previewLoading && !previewError && (
                  <div className="search-preview-verses">
                    {previewVerses.map((verse) => (
                      <p
                        key={verse.verseNumber}
                        ref={(element) => {
                          if (element) {
                            previewVerseRefs.current.set(verse.verseNumber, element);
                          } else {
                            previewVerseRefs.current.delete(verse.verseNumber);
                          }
                        }}
                        aria-current={
                          verse.verseNumber === selectedResult.span.verseNumber
                            ? "true"
                            : undefined
                        }
                        className={
                          verse.verseNumber === selectedResult.span.verseNumber
                            ? "selected-preview-verse"
                            : undefined
                        }
                      >
                        <span>{verse.verseNumber}</span>
                        {verse.text}
                      </p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p>选择搜索结果以预览完整章节。</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
