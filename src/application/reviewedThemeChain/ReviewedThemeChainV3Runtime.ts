import type {
  ReviewedThemeChainV3ProfileId,
  ReviewedThemeChainV3Snapshot,
} from "../../core/reviewedThemeChainV3/index.js";

export interface ReviewedThemeChainV3RuntimeCapability {
  readonly listProfiles: () => readonly ReviewedThemeChainV3ProfileId[];
  readonly load: (
    profileId: ReviewedThemeChainV3ProfileId,
  ) => Promise<ReviewedThemeChainV3Snapshot>;
  dispose(): Promise<void>;
}
