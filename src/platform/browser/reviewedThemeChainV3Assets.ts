import type { ReviewedThemeChainV3ProfileId } from "../../core/reviewedThemeChainV3/index.js";

export interface ReviewedThemeChainV3Asset {
  readonly profileId: ReviewedThemeChainV3ProfileId;
  readonly sqliteUrl: string;
  readonly manifestUrl: string;
}

export const reviewedThemeChainV3Assets: readonly ReviewedThemeChainV3Asset[] = Object.freeze([
  Object.freeze({
    profileId: "MARK_2KINGS_LEGACY_V2",
    sqliteUrl: "/__brm_theme_chain_v3/MARK_2KINGS_LEGACY_V2/candidate.sqlite",
    manifestUrl: "/__brm_theme_chain_v3/MARK_2KINGS_LEGACY_V2/candidate.manifest.json",
  }),
  Object.freeze({
    profileId: "LUKE_1SAMUEL_V2",
    sqliteUrl: "/__brm_theme_chain_v3/LUKE_1SAMUEL_V2/candidate.sqlite",
    manifestUrl: "/__brm_theme_chain_v3/LUKE_1SAMUEL_V2/candidate.manifest.json",
  }),
]);
