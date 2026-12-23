import type { ResearchState } from "../../core/research/ResearchTypes.js";

export type ResearchLoadSuccess =
  | { readonly status: "no-data" }
  | { readonly status: "loaded-empty"; readonly state: ResearchState }
  | { readonly status: "loaded-non-empty"; readonly state: ResearchState };

export type ResearchLoadFailure =
  | {
      readonly status: "storage-unavailable";
      readonly error: string;
    }
  | {
      readonly status: "read-failure";
      readonly error: string;
    }
  | {
      readonly status: "malformed-or-invalid";
      readonly error: string;
    }
  | {
      readonly status: "unsupported-format";
      readonly error: string;
    };

export type ResearchLoadResult = ResearchLoadSuccess | ResearchLoadFailure;

export type ResearchSaveResult =
  | { readonly status: "saved" }
  | {
      readonly status: "failed";
      readonly certainty: "not-committed";
      readonly kind: "storage-unavailable" | "write-failure";
      readonly error: string;
    }
  | {
      readonly status: "failed";
      readonly certainty: "unknown";
      readonly kind: "write-outcome-unknown";
      readonly error: string;
    };

export interface ResearchPersistencePort {
  load(): Promise<ResearchLoadResult>;
  save(state: ResearchState): Promise<ResearchSaveResult>;
}
