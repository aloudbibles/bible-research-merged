import type {
  CustomCandidateRouteStore,
  SaveCustomCandidateRoutesResult,
} from "../../application/custom-candidate-routes/CustomCandidateRouteStore.js";
import { loadStoredCustomCandidateRoutes } from "../../application/custom-candidate-routes/CustomCandidateRouteStore.js";

export const CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY =
  "bible-research.custom-candidate-routes";

export class LocalStorageCustomCandidateRouteStore
  implements CustomCandidateRouteStore
{
  constructor(private readonly storage: Storage) {}

  load(): readonly string[] {
    let rawJson: string | null;
    try {
      rawJson = this.storage.getItem(CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY);
    } catch {
      return [];
    }
    if (rawJson === null) return [];

    let raw: unknown;
    try {
      raw = JSON.parse(rawJson);
    } catch {
      return [];
    }
    const loaded = loadStoredCustomCandidateRoutes(raw);
    return loaded.status === "loaded" ? loaded.formulas : [];
  }

  save(formulas: readonly string[]): SaveCustomCandidateRoutesResult {
    const snapshot = {
      format: "BibleResearchCustomCandidateRoutes",
      version: 1,
      formulas,
    };
    try {
      this.storage.setItem(
        CUSTOM_CANDIDATE_ROUTES_STORAGE_KEY,
        JSON.stringify(snapshot),
      );
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
