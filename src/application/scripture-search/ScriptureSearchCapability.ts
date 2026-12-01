import type {
  ScriptureSearchResult,
  ScriptureSearchSnapshot,
} from "../../core/search/index.js";
import {
  searchVersesByRegex,
  searchWholeCorpusLiteral,
  ScriptureSearchRegexError,
  validateScriptureSearchSnapshot,
} from "../../core/search/index.js";

export interface ScriptureSearchWork {
  readonly code: string;
  readonly name: string;
  readonly compatibility: "66/1189" | "unsupported";
}

export interface ScriptureSearchRequest {
  readonly workCode: string;
  readonly mode: "literal" | "regex";
  readonly query: string;
  readonly caseSensitive: boolean;
  readonly regexFlags: string;
}

export type ScriptureSearchFailure =
  | { readonly kind: "invalid-request"; readonly message: string }
  | { readonly kind: "work-not-found"; readonly workCode: string }
  | { readonly kind: "invalid-regex"; readonly message: string }
  | { readonly kind: "runtime-unavailable"; readonly message: string }
  | { readonly kind: "work-read-failure"; readonly workCode: string; readonly message: string }
  | { readonly kind: "aborted"; readonly message: string };

export type ScriptureSearchResponse =
  | { readonly kind: "success"; readonly results: readonly ScriptureSearchResult[] }
  | ScriptureSearchFailure;

export interface ScriptureSearchRuntime {
  readonly repository: {
    getWorks(): Promise<readonly { readonly code: string; readonly name: string; readonly compatibility: "66/1189" | "unsupported" }[]>;
  };
  getSearchSnapshot(workCode: string): Promise<ScriptureSearchSnapshot | null>;
}

export interface ScriptureSearchCapability {
  listWorks(): Promise<readonly ScriptureSearchWork[]>;
  search(
    request: ScriptureSearchRequest,
    signal?: AbortSignal,
  ): Promise<ScriptureSearchResponse>;
}

export function normalizeRegexFlags(
  flags: string,
  caseSensitive: boolean,
): string {
  const supported = new Set(["i", "m", "u", "s"]);
  const selected = new Set<string>();
  for (const flag of flags) {
    if (supported.has(flag) && flag !== "g") selected.add(flag);
  }
  if (!caseSensitive) selected.add("i");
  if (caseSensitive) selected.delete("i");
  return ["i", "m", "u", "s"].filter((flag) => selected.has(flag)).join("");
}

export function createScriptureSearchCapability(
  runtime: ScriptureSearchRuntime,
): ScriptureSearchCapability {
  const assertActive = (signal?: AbortSignal) => {
    if (signal?.aborted) {
      throw new Error("Scripture search aborted.");
    }
  };

  return {
    async listWorks() {
      try {
        const works = await runtime.repository.getWorks();
        return Object.freeze(
          works
            .filter((work) => work.compatibility === "66/1189")
            .map((work) => Object.freeze({
              code: work.code,
              name: work.name,
              compatibility: "66/1189" as const,
            })),
        );
      } catch (error) {
        throw error;
      }
    },

    async search(request, signal) {
      assertActive(signal);
      if (
        typeof request.workCode !== "string" ||
        request.workCode.trim() === "" ||
        typeof request.query !== "string" ||
        request.query.trim() === ""
      ) {
        return { kind: "invalid-request", message: "Enter a non-empty search query." };
      }

      let snapshot: ScriptureSearchSnapshot | null;
      try {
        snapshot = await runtime.getSearchSnapshot(request.workCode);
      } catch (error) {
        assertActive(signal);
        return {
          kind: "work-read-failure",
          workCode: request.workCode,
          message: error instanceof Error ? error.message : String(error),
        };
      }
      assertActive(signal);

      if (!snapshot) {
        return { kind: "work-not-found", workCode: request.workCode };
      }
      const validation = validateScriptureSearchSnapshot(snapshot);
      if (!validation.valid) {
        return {
          kind: "work-read-failure",
          workCode: request.workCode,
          message: validation.reason ?? "The search snapshot is invalid.",
        };
      }

      try {
        const results =
          request.mode === "literal"
            ? request.caseSensitive
              ? searchWholeCorpusLiteral(snapshot, request.query)
              : searchWholeCorpusLiteral(
                  {
                    workCode: snapshot.workCode,
                    wholeText: snapshot.wholeText.toLowerCase(),
                    verseSpans: snapshot.verseSpans,
                  },
                  request.query.toLowerCase(),
                ).map((result) => ({
                  span: result.span,
                  verseText: snapshot.wholeText.slice(
                    result.span.characterStart,
                    result.span.characterStart + result.span.characterLength,
                  ),
                  matches: result.matches,
                }))
            : searchVersesByRegex(
                snapshot,
                request.query,
                normalizeRegexFlags(request.regexFlags, request.caseSensitive),
              );
        assertActive(signal);
        return { kind: "success", results: Object.freeze(results) };
      } catch (error) {
        assertActive(signal);
        if (error instanceof ScriptureSearchRegexError) {
          return {
            kind: "invalid-regex",
            message: error.message,
          };
        }
        return {
          kind: "work-read-failure",
          workCode: request.workCode,
          message: error instanceof Error ? error.message : String(error),
        };
      }
    },
  };
}
