import type { EvidenceDataset } from "../../core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../core/research/ResearchTypes.js";

export type EvidencePersistenceLoadResult =
  | { readonly status: "never-created" }
  | {
      readonly status: "decoded";
      readonly dataset: EvidenceDataset;
    }
  | { readonly status: "previously-acknowledged-but-missing" }
  | {
      readonly status: "malformed";
      readonly error: string;
    }
  | {
      readonly status: "unsupported-format";
      readonly error: string;
    }
  | {
      readonly status: "storage-unavailable";
      readonly error: string;
    }
  | {
      readonly status: "read-failure";
      readonly error: string;
    };

export type EvidencePersistenceWriteFailureKind =
  | "invalid-dataset"
  | "previously-acknowledged-but-missing"
  | "invalid-stored-state"
  | "storage-unavailable"
  | "write-failure";

export type EvidencePersistenceSaveResult =
  | { readonly status: "acknowledged" }
  | {
      readonly status: "known-non-commit";
      readonly kind: EvidencePersistenceWriteFailureKind;
      readonly error: string;
    }
  | {
      readonly status: "uncertain-outcome";
      readonly error: string;
    };

export interface EvidencePersistencePort {
  load(): Promise<EvidencePersistenceLoadResult>;
  save(
    dataset: unknown,
    researchState: ResearchState,
  ): Promise<EvidencePersistenceSaveResult>;
}
