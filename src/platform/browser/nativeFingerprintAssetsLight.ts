import kjvUrl from "../../../macos-build-assets/m2b1-b5-light/assets/brm-fingerprint-kjv.sqlite?url";
import kjvManifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import kjvManifestUrl from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json?url&no-inline";

interface NativeFingerprintAsset {
  readonly url: string;
  readonly byteLength: number;
  readonly sha256: string;
  readonly manifestUrl?: string;
}

const assets: Readonly<Record<string, NativeFingerprintAsset>> = Object.freeze({
  KJV: Object.freeze({
    url: kjvUrl, byteLength: kjvManifest.byteLength, sha256: kjvManifest.sha256,
    manifestUrl: kjvManifestUrl,
  }),
});

export function nativeFingerprintAsset(workCode: string): NativeFingerprintAsset | undefined {
  return Object.hasOwn(assets, workCode) ? assets[workCode] : undefined;
}
