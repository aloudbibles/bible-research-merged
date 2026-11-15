import assetUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import { getFingerprintsForPassage } from "../../application/fingerprint/getFingerprintsForPassage.js";
import type { PassageFingerprintCapability } from "../../components/PassageFingerprintPanel.js";
import { FingerprintPersistenceError } from "../../core/fingerprint/FingerprintPersistence.js";
import { validateFingerprintPassageQuery } from "../../core/fingerprint/fingerprintPersistenceValidation.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import type { SqliteFingerprintRepository } from "../sqlite/SqliteFingerprintRepository.js";

export interface BrowserPassageFingerprintRuntime {
  readonly capability: PassageFingerprintCapability;
  dispose(): Promise<void>;
}

export function createBrowserPassageFingerprintRuntime(): BrowserPassageFingerprintRuntime {
  let initialization: Promise<SqliteFingerprintRepository> | undefined;
  let disposed = false;

  function assertOpen() {
    if (disposed) {
      throw new FingerprintPersistenceError("disposed", "Fingerprint capability is unavailable after disposal.");
    }
  }

  async function initialize(): Promise<SqliteFingerprintRepository> {
    const response = await fetch(assetUrl);
    if (!response.ok) {
      throw new Error(`Fingerprint asset could not be loaded (HTTP ${response.status}).`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== 289927168 ||
        await new WebCryptoSha256Provider().digest(bytes) !==
          "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f") {
      throw new Error("Fingerprint asset integrity verification failed.");
    }
    const { SqliteFingerprintRepository } = await import("../sqlite/SqliteFingerprintRepository.js");
    return SqliteFingerprintRepository.open({ databaseBytes: bytes });
  }

  return Object.freeze({
    capability: Object.freeze({
      async getForPassage(input) {
        assertOpen();
        const query = validateFingerprintPassageQuery(input);
        if (query.workCode !== "CUVS") {
          return Object.freeze({ ...query, fingerprints: Object.freeze([]) });
        }
        initialization ??= initialize().catch((error: unknown) => {
          initialization = undefined;
          throw error;
        });
        const reader = await initialization;
        assertOpen();
        return getFingerprintsForPassage(reader, query);
      },
    } satisfies PassageFingerprintCapability),
    async dispose() {
      disposed = true;
      await (await initialization)?.dispose();
    },
  });
}
