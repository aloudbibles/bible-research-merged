import {
  isFixedCustomCandidateFormula,
  parseCustomCandidateFormula,
} from "../../core/scripture/candidateChapterTransforms.js";

export type SaveCustomCandidateRoutesResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export interface CustomCandidateRouteStore {
  readonly load: () => readonly string[];
  readonly save: (
    formulas: readonly string[],
  ) => SaveCustomCandidateRoutesResult;
}

export type StoredCustomCandidateRoutesLoadResult =
  | { readonly status: "loaded"; readonly formulas: readonly string[] }
  | { readonly status: "empty" }
  | { readonly status: "unknown-version"; readonly version: number };

export function loadStoredCustomCandidateRoutes(
  raw: unknown,
): StoredCustomCandidateRoutesLoadResult {
  if (typeof raw !== "object" || raw === null) {
    return { status: "empty" };
  }
  const record = raw as { format?: unknown; version?: unknown; formulas?: unknown };
  if (record.format !== "BibleResearchCustomCandidateRoutes") {
    return { status: "empty" };
  }
  if (record.version !== 1) {
    return typeof record.version === "number"
      ? { status: "unknown-version", version: record.version }
      : { status: "empty" };
  }
  if (!Array.isArray(record.formulas)) {
    return { status: "empty" };
  }

  const formulas: string[] = [];
  const seen = new Set<string>();
  for (const item of record.formulas) {
    if (typeof item !== "string") continue;
    const parsed = parseCustomCandidateFormula(item);
    if (!parsed.valid) continue;
    if (isFixedCustomCandidateFormula(parsed.normalized)) continue;
    if (seen.has(parsed.normalized)) continue;
    seen.add(parsed.normalized);
    formulas.push(parsed.normalized);
    if (formulas.length === 6) break;
  }
  return { status: "loaded", formulas };
}

export function loadCustomCandidateRoutes(
  store: CustomCandidateRouteStore | undefined,
): readonly string[] {
  if (!store) return [];
  let formulas: readonly string[];
  try {
    formulas = store.load();
  } catch {
    return [];
  }
  const loaded = loadStoredCustomCandidateRoutes({
    format: "BibleResearchCustomCandidateRoutes",
    version: 1,
    formulas,
  });
  return loaded.status === "loaded" ? loaded.formulas : [];
}
