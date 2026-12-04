import manifestUrl from "../../../assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json?url&no-inline";
import payloadUrl from "../../../assets/formula-theme-chain/v1/brm-formula-index-v1.json?url&no-inline";
import chapterPairManifestUrl from "../../../assets/formula-theme-chain/v1/brm-n644-chapter-pair-evaluation-v1.manifest.json?url&no-inline";
import chapterPairPayloadUrl from "../../../assets/formula-theme-chain/v1/brm-n644-chapter-pair-evaluation-v1.json?url&no-inline";

export interface FormulaThemeChainAssetUrls {
  readonly manifestUrl: string;
  readonly payloadUrl: string;
  readonly chapterPairManifestUrl?: string;
  readonly chapterPairPayloadUrl?: string;
}

export const formulaThemeChainAsset: FormulaThemeChainAssetUrls = Object.freeze({
  manifestUrl,
  payloadUrl,
  chapterPairManifestUrl,
  chapterPairPayloadUrl,
});
