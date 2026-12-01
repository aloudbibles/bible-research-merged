export const SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY =
  "brm.scripture-search-history";
export const MAX_HISTORY_ENTRIES = 50;

export interface ScriptureSearchHistoryEntry {
  readonly query: string;
  readonly mode: "literal" | "regex";
  readonly workCode: string;
  readonly caseSensitive: boolean;
  readonly regexFlags: string;
}

export interface ScriptureSearchHistoryDocument {
  readonly schema: "brm.scripture-search-history.v1";
  readonly entries: readonly ScriptureSearchHistoryEntry[];
}

export interface ScriptureSearchHistoryStore {
  load(): ScriptureSearchHistoryDocument;
  save(entries: readonly ScriptureSearchHistoryEntry[]): boolean;
}

export function normalizeSearchRegexFlags(flags: string): string {
  const ordered = ["i", "m", "u", "s"];
  const selected = new Set(Array.from(flags).filter((flag) => ordered.includes(flag)));
  selected.delete("g");
  return ordered.filter((flag) => selected.has(flag)).join("");
}

export function deduplicateSearchHistory(
  entries: readonly ScriptureSearchHistoryEntry[],
  next: ScriptureSearchHistoryEntry,
): readonly ScriptureSearchHistoryEntry[] {
  const normalizedNext = {
    ...next,
    regexFlags: normalizeSearchRegexFlags(next.regexFlags),
  };
  const remaining = entries.filter((entry) =>
    entry.query !== normalizedNext.query ||
    entry.mode !== normalizedNext.mode ||
    entry.workCode !== normalizedNext.workCode ||
    entry.caseSensitive !== normalizedNext.caseSensitive ||
    normalizeSearchRegexFlags(entry.regexFlags) !== normalizedNext.regexFlags
  );
  return Object.freeze([normalizedNext, ...remaining].slice(0, MAX_HISTORY_ENTRIES));
}
