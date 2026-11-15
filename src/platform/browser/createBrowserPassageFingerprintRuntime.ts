import assetUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import guideUrl from "../../../assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json?url";
import { getFingerprintsForPassage } from "../../application/fingerprint/getFingerprintsForPassage.js";
import {
  parseCrossWorkFingerprintGuide, projectCrossWorkFingerprint,
  type CrossWorkFingerprintGuide,
} from "../../application/fingerprint/crossWorkFingerprintProjection.js";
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
  let guideInitialization: Promise<CrossWorkFingerprintGuide> | undefined;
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

  async function loadGuide(): Promise<CrossWorkFingerprintGuide> {
    const response = await fetch(guideUrl);
    if (!response.ok) throw new Error(`Fingerprint projection guide unavailable (HTTP ${response.status}).`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== 4303 ||
        await new WebCryptoSha256Provider().digest(bytes) !==
          "00ab2ca97b6342e34009107b5c77c4b6acf5391a9bee1e10c1d0120aa6e535db") {
      throw new Error("Fingerprint projection guide integrity verification failed.");
    }
    return parseCrossWorkFingerprintGuide(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)));
  }

  return Object.freeze({
    capability: Object.freeze({
      async getForPassage(input, availableTargetVerses) {
        assertOpen();
        const query = validateFingerprintPassageQuery(input);
        if (query.workCode !== "CUVS" && query.workCode !== "KJV") {
          return Object.freeze({ ...query, fingerprints: Object.freeze([]) });
        }
        if (query.workCode === "KJV" && !availableTargetVerses) {
          throw new Error("KJV Fingerprint projection requires actual target Verse availability.");
        }
        initialization ??= initialize().catch((error: unknown) => {
          initialization = undefined;
          throw error;
        });
        if (query.workCode === "CUVS") {
          const reader = await initialization;
          assertOpen();
          return getFingerprintsForPassage(reader, query);
        }
        if (!availableTargetVerses) throw new Error("KJV Fingerprint projection requires actual target Verse availability.");
        const guidePromise = guideInitialization ??= loadGuide().catch((error: unknown) => {
          guideInitialization = undefined;
          throw error;
        });
        const [reader, guide] = await Promise.all([initialization, guidePromise]);
        assertOpen();
        const source = await getFingerprintsForPassage(reader, {
          workCode: "CUVS",
          passage: { ...query.passage, startVerse: 1,
            endVerse: Math.max(query.passage.endVerse, ...availableTargetVerses) },
        });
        assertOpen();
        return projectCrossWorkFingerprint(source, query.workCode, availableTargetVerses, guide);
      },
    } satisfies PassageFingerprintCapability),
    async dispose() {
      disposed = true;
      await (await initialization)?.dispose();
    },
  });
}
