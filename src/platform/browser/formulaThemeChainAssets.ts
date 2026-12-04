import manifestUrl from "../../../assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json?url&no-inline";
import payloadUrl from "../../../assets/formula-theme-chain/v1/brm-formula-index-v1.json?url&no-inline";

export interface FormulaThemeChainAssetUrls {
  readonly manifestUrl: string;
  readonly payloadUrl: string;
}

export const formulaThemeChainAsset: FormulaThemeChainAssetUrls = Object.freeze({
  manifestUrl,
  payloadUrl,
});
