import sqliteUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.sqlite?url";
import manifestUrl from "../../../assets/reviewed-theme-chain/mark-2kings-1-16/brm-reviewed-theme-chain.manifest.json?url&no-inline";
import lukeSamuelSqliteUrl from "../../../assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.sqlite?url";
import lukeSamuelManifestUrl from "../../../assets/reviewed-theme-chain/luke-1samuel-1-21/brm-reviewed-theme-chain.manifest.json?url&no-inline";

export interface ReviewedThemeChainAsset {
  readonly sqliteUrl: string;
  readonly manifestUrl: string;
}

export const reviewedThemeChainAsset: ReviewedThemeChainAsset = Object.freeze({
  sqliteUrl,
  manifestUrl,
});

export const reviewedThemeChainAssets: readonly ReviewedThemeChainAsset[] = Object.freeze([
  reviewedThemeChainAsset,
  Object.freeze({
    sqliteUrl: lukeSamuelSqliteUrl,
    manifestUrl: lukeSamuelManifestUrl,
  }),
]);
