import {
  SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY,
  type ScriptureSearchHistoryDocument,
  type ScriptureSearchHistoryEntry,
  type ScriptureSearchHistoryStore,
  normalizeSearchRegexFlags,
} from "../../application/scripture-search/ScriptureSearchHistoryStore.js";

export class LocalStorageScriptureSearchHistoryStore
  implements ScriptureSearchHistoryStore
{
  constructor(private readonly storage: Storage) {}

  load(): ScriptureSearchHistoryDocument {
    const empty = Object.freeze({
      schema: "brm.scripture-search-history.v1" as const,
      entries: Object.freeze([]),
    });
    try {
      const raw = this.storage.getItem(SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY);
      if (raw === null) return empty;
      const parsed = JSON.parse(raw) as unknown;
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        (parsed as { schema?: unknown }).schema !==
          "brm.scripture-search-history.v1" ||
        !Array.isArray((parsed as { entries?: unknown }).entries)
      ) {
        return empty;
      }
      const entries: ScriptureSearchHistoryEntry[] = [];
      for (const item of (parsed as { entries: unknown[] }).entries) {
        if (typeof item !== "object" || item === null) continue;
        const entry = item as Record<string, unknown>;
        if (
          typeof entry.query !== "string" ||
          !entry.query.trim() ||
          (entry.mode !== "literal" && entry.mode !== "regex") ||
          typeof entry.workCode !== "string" ||
          typeof entry.caseSensitive !== "boolean" ||
          typeof entry.regexFlags !== "string"
        ) {
          continue;
        }
        entries.push(Object.freeze({
          query: entry.query,
          mode: entry.mode,
          workCode: entry.workCode,
          caseSensitive: entry.caseSensitive,
          regexFlags: normalizeSearchRegexFlags(entry.regexFlags),
        }));
        if (entries.length === 50) break;
      }
      return Object.freeze({
        schema: "brm.scripture-search-history.v1",
        entries: Object.freeze(entries),
      });
    } catch {
      return empty;
    }
  }

  save(entries: readonly ScriptureSearchHistoryEntry[]): boolean {
    const document: ScriptureSearchHistoryDocument = Object.freeze({
      schema: "brm.scripture-search-history.v1",
      entries: Object.freeze(
        entries.slice(0, 50).map((entry) => Object.freeze({
          ...entry,
          regexFlags: normalizeSearchRegexFlags(entry.regexFlags),
        })),
      ),
    });
    try {
      this.storage.setItem(
        SCRIPTURE_SEARCH_HISTORY_STORAGE_KEY,
        JSON.stringify(document),
      );
      return true;
    } catch {
      return false;
    }
  }
}

export class MemoryScriptureSearchHistoryStore
  implements ScriptureSearchHistoryStore
{
  private entries: readonly ScriptureSearchHistoryEntry[] = Object.freeze([]);

  load(): ScriptureSearchHistoryDocument {
    return Object.freeze({
      schema: "brm.scripture-search-history.v1",
      entries: this.entries,
    });
  }

  save(entries: readonly ScriptureSearchHistoryEntry[]): boolean {
    this.entries = Object.freeze([...entries]);
    return true;
  }
}
