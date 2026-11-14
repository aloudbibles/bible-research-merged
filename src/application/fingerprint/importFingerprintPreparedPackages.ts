import type {
  FingerprintRevisionDraft, StoredFingerprintRevision,
} from "../../core/fingerprint/FingerprintPersistence.js";
import {
  classifyPreparedFingerprintConflict, comparePreparedFingerprintSemantics, failFingerprintImport,
  projectPreparedFingerprintImport,
  type PreparedFingerprintProjection, type PreparedFingerprintProjectionInput, type PreparedProjectProjectionInput,
} from "../../core/fingerprint/import/projectPreparedFingerprintImport.js";

import {
  FINGERPRINT_IMPORT_PROJECTS, fingerprintProvisioningProject, type FingerprintImportProject,
} from "./fingerprintProvisioningProjects.js";

export type { FingerprintImportProject };
export type FingerprintPackageInput = PreparedFingerprintProjectionInput | PreparedProjectProjectionInput;
export type FingerprintTargetHistory = Parameters<typeof classifyPreparedFingerprintConflict>[1];
export type FingerprintTargetClassification = "NO_TARGET_HISTORY" |
  ReturnType<typeof classifyPreparedFingerprintConflict>;

export interface FingerprintPreparedImportTarget {
  inspectInitialTargets(drafts: readonly FingerprintRevisionDraft[]): Promise<FingerprintTargetHistory>;
  appendInitialRevisionsAtomically(drafts: readonly FingerprintRevisionDraft[]): Promise<
    | { readonly status: "APPENDED"; readonly revisions: readonly StoredFingerprintRevision[] }
    | { readonly status: "TARGET_HISTORY_EXISTS"; readonly existing: FingerprintTargetHistory }
  >;
  loadRevision(revisionId: string): Promise<StoredFingerprintRevision | null>;
}

export interface FingerprintImportCounts {
  readonly artifacts: number;
  readonly initialRevisions: number;
  readonly steps: number;
  readonly resolutions: number;
}

export function selectFingerprintImportProjects(projects: readonly string[]): readonly FingerprintImportProject[] {
  if (!projects.length || projects.some((project) => !(FINGERPRINT_IMPORT_PROJECTS as readonly string[]).includes(project)) ||
      new Set(projects).size !== projects.length) {
    failFingerprintImport("PROJECT_SELECTION_INVALID", "Select fp01 through fp06 explicitly, without duplicates.");
  }
  return Object.freeze(FINGERPRINT_IMPORT_PROJECTS.filter((project) => projects.includes(project)));
}

export function countFingerprintImportDrafts(drafts: readonly FingerprintRevisionDraft[]): FingerprintImportCounts {
  return Object.freeze({
    artifacts: drafts.length, initialRevisions: drafts.length,
    steps: drafts.reduce((sum, draft) => sum + draft.steps.length, 0),
    resolutions: drafts.reduce((sum, draft) =>
      sum + draft.steps.reduce((total, step) => total + step.resolutions.length, 0), 0),
  });
}

export interface FingerprintPackageImportResult extends FingerprintImportCounts {
  readonly projectId: string;
  readonly preparedSha256: string;
  readonly importIdentity: string;
  readonly targetClassification: "NO_TARGET_HISTORY" | "ALREADY_IMPORTED";
  readonly result: "APPENDED" | "ALREADY_IMPORTED";
}

export interface FingerprintPreparedPackagesImport {
  readonly packages: readonly FingerprintPackageImportResult[];
  readonly projectedCounts: FingerprintImportCounts;
  readonly projections: readonly PreparedFingerprintProjection[];
  readonly revisions: readonly StoredFingerprintRevision[];
}

// The target is an isolated working copy. Durable publication belongs to its owner.
export async function importFingerprintPreparedPackages(
  projects: readonly string[],
  loadPackage: (project: FingerprintImportProject) => Promise<FingerprintPackageInput>,
  target: FingerprintPreparedImportTarget,
): Promise<FingerprintPreparedPackagesImport> {
  const selected = selectFingerprintImportProjects(projects);
  const prepared = [];
  const keys = new Set<string>();
  for (const project of selected) {
    const input = await loadPackage(project);
    const definition = fingerprintProvisioningProject(project);
    if (project === "fp01" ? "preparation" in input :
      !("preparation" in input) || input.preparation.projectId !== definition.preparationProjectId) {
      failFingerprintImport("PROJECT_SELECTION_INVALID", "Prepared input does not match the selected project.");
    }
    const projection = await projectPreparedFingerprintImport(input);
    for (const draft of projection.drafts) {
      if (keys.has(draft.artifactKey)) {
        failFingerprintImport("ARTIFACT_KEY_OVERLAP", "Selected packages must have unique, non-overlapping Artifact keys.");
      }
      keys.add(draft.artifactKey);
    }
    prepared.push({
      project, projection,
      preparedSha256: "preparation" in input ? input.preparedPackageSha256 : input.evidence.preparedPackageSha256,
    });
  }

  const inspected: (typeof prepared[number] & {
    readonly existing: FingerprintTargetHistory;
    readonly classification: "NO_TARGET_HISTORY" | "ALREADY_IMPORTED";
  })[] = [];
  for (const entry of prepared) {
    const existing = await target.inspectInitialTargets(entry.projection.drafts);
    const classification = existing.length
      ? classifyPreparedFingerprintConflict(entry.projection.drafts, existing) : "NO_TARGET_HISTORY";
    if (classification !== "NO_TARGET_HISTORY" && classification !== "ALREADY_IMPORTED") {
      failFingerprintImport(classification, `${entry.project}: target history cannot be merged or corrected.`);
    }
    inspected.push({ ...entry, existing, classification });
  }

  const packages: FingerprintPackageImportResult[] = [];
  const revisions: StoredFingerprintRevision[] = [];
  for (const entry of inspected) {
    let stored: readonly StoredFingerprintRevision[];
    if (entry.classification === "ALREADY_IMPORTED") {
      stored = [...entry.existing].sort((a, b) => a.inputIndex - b.inputIndex).map((value) => value.revisions[0]!);
    } else {
      const result = await target.appendInitialRevisionsAtomically(entry.projection.drafts);
      if (result.status !== "APPENDED") {
        failFingerprintImport("TARGET_CHANGED_DURING_IMPORT", "Working-copy history changed after preflight.");
      }
      stored = result.revisions;
    }
    const loaded: StoredFingerprintRevision[] = [];
    for (const original of stored) {
      const value = await target.loadRevision(original.revision.revisionId);
      if (!value) failFingerprintImport("PERSISTED_SEMANTIC_MISMATCH", "Imported Revision is missing.");
      loaded.push(value);
    }
    if (!comparePreparedFingerprintSemantics(entry.projection.drafts, loaded)) {
      failFingerprintImport("PERSISTED_SEMANTIC_MISMATCH", "Prepared/native/provenance semantics differ.");
    }
    revisions.push(...loaded);
    packages.push(Object.freeze({
      projectId: fingerprintProvisioningProject(entry.project).resultProjectId,
      preparedSha256: entry.preparedSha256, importIdentity: entry.projection.importIdentity,
      ...countFingerprintImportDrafts(entry.projection.drafts),
      targetClassification: entry.classification,
      result: entry.classification === "ALREADY_IMPORTED" ? "ALREADY_IMPORTED" : "APPENDED",
    }));
  }
  return Object.freeze({
    packages: Object.freeze(packages),
    projectedCounts: countFingerprintImportDrafts(prepared.flatMap((entry) => entry.projection.drafts)),
    projections: Object.freeze(prepared.map((entry) => entry.projection)),
    revisions: Object.freeze(revisions),
  });
}
