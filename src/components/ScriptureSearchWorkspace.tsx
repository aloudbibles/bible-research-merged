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
  type ScriptureSearchResult,
} from "../core/search/index.js";
import {
  ScriptureSearchResultItem,
  ScriptureSearchResultTreeView,
} from "./ScriptureSearchResultTreeView.js";
import { ScriptureSearchResultTableView } from "./ScriptureSearchResultTableView.js";
import { scriptureSearchResultKey } from "./scriptureSearchResultPresentation.js";
import type { PaneSide } from "./candidateChapterPanelModel.js";
import type { BibleRepository } from "../core/repository/BibleRepository.js";
import type { Verse } from "../core/scripture/Verse.js";
import type { Book } from "../core/scripture/Book.js";
import { CANONICAL_BOOKS } from "../core/scripture/standardBookStructure.js";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

type SearchResultView = "list" | "tree" | "table";

type SearchResultViewPreference =
  | { readonly kind: "automatic" }
  | { readonly kind: "manual"; readonly view: SearchResultView };

function resolveSearchResultView(
  preference: SearchResultViewPreference,
  verseCount: number,
): SearchResultView {
  if (preference.kind === "manual") return preference.view;
  return verseCount > 30 ? "tree" : "list";
}

export interface ScriptureSearchSession {
  readonly workCode: string;
  readonly mode: "literal" | "regex";
  readonly query: string;
  readonly caseSensitive: boolean;
  readonly regexFlags: string;
  readonly results: readonly ScriptureSearchResult[];
  readonly viewPreference?: SearchResultViewPreference;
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
  const { t } = useInterfaceLanguage();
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
  const [viewPreference, setViewPreference] =
    useState<SearchResultViewPreference>(
      session?.viewPreference ?? { kind: "automatic" },
    );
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

  const resultKey = scriptureSearchResultKey;

  useEffect(() => {
    onSessionChange?.({
      workCode,
      mode,
      query,
      caseSensitive,
      regexFlags,
      results,
      viewPreference,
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
    viewPreference,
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
        setHistoryWarning(t("search.historySaveWarning"));
      } else {
        setHistoryWarning(null);
      }
    } catch {
      setHistoryWarning(t("search.historySaveWarning"));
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
      setError(t("search.emptyQuery"));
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
        setError(t("search.invalidRegex"));
        setResults([]);
        setSelectedResultKey(null);
      } else if (response.kind === "invalid-request") {
        setError(t("search.invalidRequest"));
        setResults([]);
        setSelectedResultKey(null);
      } else if (response.kind === "work-not-found") {
        setError(t("search.workUnavailable", { workCode: response.workCode }));
        setResults([]);
        setSelectedResultKey(null);
      } else if (response.kind === "work-read-failure") {
        setError(t("search.workReadFailure", { message: response.message }));
        setResults([]);
        setSelectedResultKey(null);
      } else {
        setError(t("search.runtimeUnavailable"));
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
    return book?.title ||
      book?.abbreviation ||
      CANONICAL_BOOKS.find((candidate) => candidate.bookNumber === bookNumber)?.title ||
      String(bookNumber);
  };

  const matchCount = countScriptureSearchMatches(results);
  const resolvedView = resolveSearchResultView(viewPreference, results.length);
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
      setPreviewError(repository ? null : t("search.previewUnavailable"));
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
    <section className="scripture-search-workspace" aria-label={t("workspace.search")}>
      <div className="search-top-row">
        <div className="search-controls-panel">
          <form className="search-form" onSubmit={submit} noValidate>
        <div className="search-control-row search-work-row">
          <label htmlFor="search-work">{t("search.version")}</label>
          <select
            id="search-work"
            aria-label={t("search.version")}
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
          <legend>{t("search.mode")}</legend>
          <div className="search-mode-segmented" role="radiogroup" aria-label={t("search.mode")}>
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
          <label htmlFor="search-query">{t("search.query")}</label>
          <div className="search-query-options">
            <input
              id="search-query"
              ref={queryRef}
              type="search"
              aria-label={t("search.query")}
              placeholder={t("search.queryPlaceholder")}
              title={t("search.queryPlaceholder")}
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
                {t("search.caseSensitive")}
              </label>
            ) : (
              <fieldset className="regex-flags" aria-label={t("search.regexFlagsAria")}>
                <legend>{t("search.regexFlagsAria")}</legend>
                {[
                  ["i", t("search.regexIgnoreCase")],
                  ["s", t("search.regexDotAll")],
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
                <small id="regex-help">{t("search.regexGlobalNote")}</small>
              </fieldset>
            )}
          </div>
        </div>

            <div className="search-form-actions">
              <button type="submit" disabled={works.length === 0 || searching}>
                {searching ? t("search.searching") : t("search.submit")}
              </button>
              <button type="button" onClick={clearResults}>{t("search.clearResults")}</button>
              <fieldset
                className="scripture-search-result-view"
                aria-label={t("search.viewAria")}
              >
                <legend>{t("search.viewLegend")}</legend>
                <label>
                  <input
                    type="radio"
                    name="scripture-search-result-view"
                    value="list"
                    checked={resolvedView === "list"}
                    onChange={() =>
                      setViewPreference({ kind: "manual", view: "list" })
                    }
                  />
                  {t("search.viewList")}
                </label>
                <label>
                  <input
                    type="radio"
                    name="scripture-search-result-view"
                    value="tree"
                    checked={resolvedView === "tree"}
                    onChange={() =>
                      setViewPreference({ kind: "manual", view: "tree" })
                    }
                  />
                  {t("search.viewTree")}
                </label>
                <label>
                  <input
                    type="radio"
                    name="scripture-search-result-view"
                    value="table"
                    checked={resolvedView === "table"}
                    onChange={() =>
                      setViewPreference({ kind: "manual", view: "table" })
                    }
                  />
                  {t("search.viewTable")}
                </label>
              </fieldset>
            </div>
          </form>

          {works.length === 0 && (
            <p className="search-status" role="status">
              {t("search.noWorks")}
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
          <h2 id="recent-searches-heading">{t("search.history.title")}</h2>
          {history.length > 0 && (
            <button type="button" onClick={clearHistory}>{t("search.history.clearAll")}</button>
          )}
        </div>
        {history.length === 0 ? (
          <p>{t("search.history.empty")}</p>
        ) : (
          <ul
            className="recent-searches-list"
            tabIndex={0}
            aria-label={t("search.history.listAria")}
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
                  aria-label={t("search.history.restoreAria", { query: entry.query })}
                  title={t("search.history.restoreAria", { query: entry.query })}
                >
                  {entry.query} · {entry.workCode} · {entry.mode === "literal"
                    ? t("search.history.literal")
                    : t("search.history.regex")}
                </button>
                <button
                  type="button"
                  aria-label={t("search.history.deleteAria", { query: entry.query })}
                  onClick={() => deleteHistoryEntry(entry)}
                >
                  {t("search.history.delete")}
                </button>
              </li>
            ))}
          </ul>
        )}
        </aside>
      </div>

      {query.trim() && !searching && !error && results.length === 0 && (
        <p className="search-status" role="status">
          {t("search.results.empty")}
        </p>
      )}
      {searching && (
        <p className="search-status" role="status">
          {t("search.searchingStatus")}
        </p>
      )}
      {results.length > 0 && (
        <div className="search-main-split">
          <section className="search-results-column" aria-label={t("search.results.columnAria")}>
            <div className="search-summary" aria-live="polite">
              {t("search.results.count", { verses: results.length, matches: matchCount })}
            </div>
            {resolvedView === "list" ? (
              <ol className="search-results">
                {results.map((result) => {
                  const label =
                    `${bookLabel(result.span.workCode, result.span.bookNumber)} ${result.span.chapterNumber}:${result.span.verseNumber}`;
                  const key = resultKey(result);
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
                        buttonRef={(element) => {
                          if (element) resultRefs.current.set(key, element);
                          else resultRefs.current.delete(key);
                        }}
                        onSelect={() => setSelectedResultKey(key)}
                      />
                    </li>
                  );
                })}
              </ol>
            ) : resolvedView === "tree" ? (
              <ScriptureSearchResultTreeView
                results={results}
                workCode={workCode}
                resolveBookLabel={(_workCode, canonicalBook) =>
                  bookLabel(_workCode, canonicalBook.bookNumber)
                }
                selectedResultKey={selectedResultKey}
                onSelectResult={(result) =>
                  setSelectedResultKey(resultKey(result))
                }
              />
            ) : (
              <ScriptureSearchResultTableView
                results={results}
                resolveBookLabel={bookLabel}
                selectedResultKey={selectedResultKey}
                onSelectResult={(result) =>
                  setSelectedResultKey(resultKey(result))
                }
              />
            )}
          </section>

          <aside className="search-chapter-preview" aria-label={t("search.results.previewAria")}>
            {selectedResult ? (
              <>
                <header className="search-chapter-preview-header">
                  <h2>
                    {bookLabel(
                      selectedResult.span.workCode,
                      selectedResult.span.bookNumber,
                    )}
                    {" "}
                    {selectedResult.span.chapterNumber}
                  </h2>
                  <div
                    className="search-chapter-preview-actions"
                    aria-label={t("search.results.actionsAria")}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenResult("left", selectedResult)}
                    >
                      {t("search.results.openLeft")}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenResult("right", selectedResult)}
                    >
                      {t("search.results.openRight")}
                    </button>
                  </div>
                </header>
                {previewLoading && <p role="status">{t("search.results.loading")}</p>}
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
              <p>{t("search.results.selectPreview")}</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
