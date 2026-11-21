import sqliteUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite?url";
import manifestUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json?url&no-inline";

export interface ReviewedThemeChainAsset {
  readonly sqliteUrl: string;
  readonly manifestUrl: string;
}

export const reviewedThemeChainAsset: ReviewedThemeChainAsset = Object.freeze({
  sqliteUrl,
  manifestUrl,
});
