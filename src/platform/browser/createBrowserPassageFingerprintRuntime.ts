import { getFingerprintsForPassage } from "../../application/fingerprint/getFingerprintsForPassage.js";
import {
  parseKjvToJndFingerprintProjectionGuide,
  projectKjvToJndFingerprint,
  type KjvToJndFingerprintProjectionGuide,
} from "../../application/fingerprint/kjvToJndFingerprintProjection.js";
import type { PassageFingerprintCapability } from "../../components/PassageFingerprintPanel.js";
import { FingerprintPersistenceError } from "../../core/fingerprint/FingerprintPersistence.js";
import { validateFingerprintPassageQuery } from "../../core/fingerprint/fingerprintPersistenceValidation.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import type { SqliteFingerprintRepository } from "../sqlite/SqliteFingerprintRepository.js";
import { nativeFingerprintAsset } from "./nativeFingerprintAssetsLight.js";
import { KJV_TO_JND_PROJECTION_ASSET } from "./kjvToJndProjectionAsset.js";

export interface BrowserPassageFingerprintRuntime {
  readonly capability: PassageFingerprintCapability;
  dispose(): Promise<void>;
}

export function createBrowserPassageFingerprintRuntime(): BrowserPassageFingerprintRuntime {
  const initialization = new Map<string, Promise<SqliteFingerprintRepository>>();
  let guideInitialization: Promise<KjvToJndFingerprintProjectionGuide> | null = null;
  let disposePromise: Promise<void> | null = null;
  let disposed = false;

  function assertOpen() {
    if (disposed) {
      throw new FingerprintPersistenceError("disposed", "Fingerprint capability is unavailable after disposal.");
    }
  }

  async function initialize(asset: NonNullable<ReturnType<typeof nativeFingerprintAsset>>) {
    const response = await fetch(asset.url);
    if (!response.ok) throw new Error(`Fingerprint asset could not be loaded (HTTP ${response.status}).`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== asset.byteLength ||
        await new WebCryptoSha256Provider().digest(bytes) !== asset.sha256) {
      throw new Error("Fingerprint asset integrity verification failed.");
    }
    const { SqliteFingerprintRepository } = await import("../sqlite/SqliteFingerprintRepository.js");
    return SqliteFingerprintRepository.open({ databaseBytes: bytes });
  }

  async function initializeJndGuide(): Promise<KjvToJndFingerprintProjectionGuide> {
    if (!KJV_TO_JND_PROJECTION_ASSET.url) {
      throw new Error("KJV-to-JND projection is unavailable in production.");
    }
    const response = await fetch(KJV_TO_JND_PROJECTION_ASSET.url);
    if (!response.ok) {
      throw new Error(`KJV-to-JND projection guide could not be loaded (HTTP ${response.status}).`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== KJV_TO_JND_PROJECTION_ASSET.byteLength ||
        await new WebCryptoSha256Provider().digest(bytes) !== KJV_TO_JND_PROJECTION_ASSET.sha256) {
      throw new Error("KJV-to-JND projection guide integrity verification failed.");
    }
    return parseKjvToJndFingerprintProjectionGuide(JSON.parse(new TextDecoder().decode(bytes)));
  }

  function jndGuide(): Promise<KjvToJndFingerprintProjectionGuide> {
    if (!guideInitialization) {
      guideInitialization = initializeJndGuide().catch((error: unknown) => {
        guideInitialization = null;
        throw error;
      });
    }
    return guideInitialization;
  }

  return Object.freeze({
    capability: Object.freeze({
      async getForPassage(input, availableTargetVerses) {
        assertOpen();
        const query = validateFingerprintPassageQuery(input);
        if (query.workCode === "JND") {
          if (!availableTargetVerses) {
            throw new FingerprintPersistenceError(
              "validation", "KJV-to-JND projection requires actual target Verse coordinates.",
            );
          }
          const guide = await jndGuide();
          assertOpen();
          const asset = nativeFingerprintAsset("KJV");
          if (!asset) throw new Error("Native KJV Fingerprint capability is unavailable.");
          let opened = initialization.get("KJV");
          if (!opened) {
            opened = initialize(asset).catch((error: unknown) => {
              initialization.delete("KJV");
              throw error;
            });
            initialization.set("KJV", opened);
          }
          const reader = await opened;
          assertOpen();
          const source = await getFingerprintsForPassage(reader, { ...query, workCode: "KJV" });
          const model = projectKjvToJndFingerprint(source, "JND", availableTargetVerses, guide);
          assertOpen();
          return model;
        }
        const asset = nativeFingerprintAsset(query.workCode);
        if (!asset) return Object.freeze({ ...query, fingerprints: Object.freeze([]) });
        if (query.workCode === "KJV" || query.workCode === "CUVS") {
          console.info("[BRM-FINGERPRINT-RUNTIME]", {
            workCode: query.workCode,
            source: query.workCode === "KJV" ? "KJV_NATIVE" : "CUVS_NATIVE",
            passage: query.passage,
          });
        }
        let opened = initialization.get(query.workCode);
        if (!opened) {
          opened = initialize(asset).catch((error: unknown) => {
            initialization.delete(query.workCode);
            throw error;
          });
          initialization.set(query.workCode, opened);
        }
        const reader = await opened;
        assertOpen();
        const model = await getFingerprintsForPassage(reader, query);
        assertOpen();
        return model;
      },
    } satisfies PassageFingerprintCapability),
    async dispose() {
      if (!disposePromise) {
        disposePromise = (async () => {
          disposed = true;
          await Promise.all([...initialization.values()].map(async (opened) => {
            try {
              await (await opened).dispose();
            } catch {
              // Initialization failures own no reader resource.
            }
          }));
        })();
      }
      await disposePromise;
    },
  });
}
