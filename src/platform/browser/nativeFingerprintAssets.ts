import cuvsUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import kjvUrl from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite?url";
import kjvManifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import kjvManifestUrl from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json?url&no-inline";

interface NativeFingerprintAsset {
  readonly url: string;
  readonly byteLength: number;
  readonly sha256: string;
  readonly manifestUrl?: string;
}

const assets: Readonly<Record<string, NativeFingerprintAsset>> = Object.freeze({
  CUVS: Object.freeze({
    url: cuvsUrl, byteLength: 289927168,
    sha256: "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f",
  }),
  KJV: Object.freeze({
    url: kjvUrl, byteLength: kjvManifest.byteLength, sha256: kjvManifest.sha256,
    manifestUrl: kjvManifestUrl,
  }),
});

export function nativeFingerprintAsset(workCode: string): NativeFingerprintAsset | undefined {
  return Object.hasOwn(assets, workCode) ? assets[workCode] : undefined;
}
