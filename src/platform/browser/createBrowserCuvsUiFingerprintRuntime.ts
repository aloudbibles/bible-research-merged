import { getFingerprintsForPassage } from "../../application/fingerprint/getFingerprintsForPassage.js";
import { validateFingerprintPassageQuery } from "../../core/fingerprint/fingerprintPersistenceValidation.js";
import type { FingerprintPassageQuery } from "../../core/fingerprint/FingerprintPersistence.js";
import type { PassageFingerprintCapability } from "../../components/PassageFingerprintPanel.js";
import { CuvsUiFingerprintReader } from "../sqlite/CuvsUiFingerprintReader.js";
import { createBrowserPassageFingerprintRuntime, type BrowserPassageFingerprintRuntime } from "./createBrowserPassageFingerprintRuntime.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";

export interface BrowserCuvsUiFingerprintRuntimeOptions {
  readonly candidateUrl: string;
  readonly byteLength: number;
  readonly sha256: string;
  readonly applicationId: number;
  readonly userVersion: number;
  readonly contract: string;
  readonly counts: Readonly<Record<string, number>>;
}

export function createBrowserCuvsUiFingerprintRuntime(
  options: BrowserCuvsUiFingerprintRuntimeOptions,
): BrowserPassageFingerprintRuntime & { readonly candidateLoaded: true } {
  const native = createBrowserPassageFingerprintRuntime();
  let reader: CuvsUiFingerprintReader | null = null;
  let initialization: Promise<CuvsUiFingerprintReader> | null = null;
  let readGeneration = 0;
  let disposePromise: Promise<void> | null = null;
  let disposed = false;

  function openCandidate(): Promise<CuvsUiFingerprintReader> {
    if (!initialization) {
      initialization = (async () => {
        const response = await fetch(options.candidateUrl);
        if (!response.ok) throw new Error(`CUVS UI candidate could not be loaded (HTTP ${response.status}).`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.byteLength !== options.byteLength) {
          throw new Error("CUVS UI candidate asset length mismatch.");
        }
        const sha256 = await new WebCryptoSha256Provider().digest(bytes);
        if (sha256 !== options.sha256) {
          throw new Error("CUVS UI candidate asset SHA-256 mismatch.");
        }
        const opened = await CuvsUiFingerprintReader.open({
          databaseBytes: bytes,
          expectedSha256: options.sha256,
          expectedSize: options.byteLength,
          expectedApplicationId: options.applicationId,
          expectedUserVersion: options.userVersion,
          expectedContract: options.contract,
          expectedCounts: options.counts,
        });
        reader = opened;
        return opened;
      })().catch((error: unknown) => {
        initialization = null;
        throw error;
      });
    }
    return initialization;
  }

  const capability: PassageFingerprintCapability = Object.freeze({
    async getForPassage(input: FingerprintPassageQuery, availableTargetVerses?: readonly number[]) {
      if (disposed) throw new Error("Fingerprint capability is unavailable after disposal.");
      const query = validateFingerprintPassageQuery(input);
      if (query.workCode !== "CUVS") {
        return native.capability.getForPassage(query, availableTargetVerses);
      }
      const generation = ++readGeneration;
      console.info("[BRM-FINGERPRINT-RUNTIME]", {
        workCode: "CUVS",
        source: "CUVS_UI_V1",
        passage: query.passage,
      });
      const opened = await openCandidate();
      if (disposed) throw new Error("Fingerprint capability is unavailable after disposal.");
      if (generation !== readGeneration) throw new Error("Fingerprint request was superseded.");
      const model = await getFingerprintsForPassage(opened, query);
      if (disposed) throw new Error("Fingerprint capability is unavailable after disposal.");
      if (generation !== readGeneration) throw new Error("Fingerprint request was superseded.");
      return model;
    },
  });

  return Object.freeze({
    candidateLoaded: true,
    capability,
    async dispose() {
      if (!disposePromise) {
        disposePromise = (async () => {
          disposed = true;
          readGeneration++;
          await Promise.all([
            native.dispose(),
            reader ? reader.dispose() : initialization?.then((opened) => opened.dispose()).catch(() => undefined),
          ]);
        })();
      }
      await disposePromise;
    },
  });
}
