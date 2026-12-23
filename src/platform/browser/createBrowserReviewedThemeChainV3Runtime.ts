import type {
  ReviewedThemeChainV3ProfileId,
  ReviewedThemeChainV3Snapshot,
} from "../../core/reviewedThemeChainV3/index.js";
import { SqliteReviewedThemeChainV3Reader } from "../sqlite/SqliteReviewedThemeChainV3Reader.js";
import { reviewedThemeChainV3Assets } from "./reviewedThemeChainV3Assets.js";

export interface BrowserReviewedThemeChainV3Runtime {
  readonly listProfiles: () => readonly ReviewedThemeChainV3ProfileId[];
  readonly load: (profileId: ReviewedThemeChainV3ProfileId) => Promise<ReviewedThemeChainV3Snapshot>;
  dispose(): Promise<void>;
}

export function createBrowserReviewedThemeChainV3Runtime(): BrowserReviewedThemeChainV3Runtime {
  const readers = new Map<ReviewedThemeChainV3ProfileId, Promise<SqliteReviewedThemeChainV3Reader>>();
  let disposed = false;

  function load(profileId: ReviewedThemeChainV3ProfileId): Promise<ReviewedThemeChainV3Snapshot> {
    if (disposed) return Promise.reject(new Error("Reviewed Theme Chain v3 runtime is disposed."));
    const existing = readers.get(profileId);
    if (existing) {
      return existing.then((reader) => reader.read());
    }
    const asset = reviewedThemeChainV3Assets.find((item) => item.profileId === profileId);
    if (!asset) return Promise.reject(new Error("Reviewed Theme Chain v3 Candidate is unavailable."));
    const opening = (async () => {
      const manifestResponse = await fetch(asset.manifestUrl);
      if (!manifestResponse.ok) throw new Error("Reviewed Theme Chain v3 Candidate Manifest is unavailable.");
      const manifestBytes = new Uint8Array(await manifestResponse.arrayBuffer());
      const sqliteResponse = await fetch(asset.sqliteUrl);
      if (!sqliteResponse.ok) throw new Error("Reviewed Theme Chain v3 Candidate SQLite is unavailable.");
      const databaseBytes = new Uint8Array(await sqliteResponse.arrayBuffer());
      return SqliteReviewedThemeChainV3Reader.open({
        expectedProfileId: profileId,
        manifestBytes,
        databaseBytes,
      });
    })().catch((error) => {
      readers.delete(profileId);
      throw error;
    });
    readers.set(profileId, opening);
    return opening.then((reader) => reader.read());
  }

  return Object.freeze({
    listProfiles: () => reviewedThemeChainV3Assets.map((asset) => asset.profileId),
    load,
    async dispose() {
      disposed = true;
      const opened = await Promise.allSettled(readers.values());
      for (const result of opened) {
        if (result.status === "fulfilled") result.value.dispose();
      }
      readers.clear();
    },
  });
}
