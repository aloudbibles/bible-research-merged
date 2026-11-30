import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import { canonicalBookCatalog, type CanonicalBookCatalog } from "./canonicalBookCatalog.js";
import type {
  L2ObservationReadRepository,
  L3RelationshipReadRepository,
  L2StepObservationReadModel,
  L3StepRelationshipReadModel,
  PilotStepAddress,
  RuthL2L3PilotCapability,
} from "./ruthL2L3ReadModel.js";
import type {
  ApprovedAnalysisPackageRegistry,
  ApprovedAnalysisStepCatalog,
} from "./approvedAnalysisPackage.js";

export type AnalysisProjectionMode = "NATIVE_EXACT" | "PROJECTED_CANONICAL";
export type AnalysisProjectionKind = "NATIVE_EXACT" | "SAME_CANONICAL_RANGE" | "EXPLICIT_VERSE_MAPPING";
export type StepAnalysisAvailability =
  | "AVAILABLE"
  | "NO_APPROVED_SOURCE"
  | "UNPROJECTABLE_RANGE"
  | "IDENTITY_FAILURE";

export interface CanonicalRuntimeAddress {
  readonly displayedWorkCode: string;
  readonly osisBookCode: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

export function createCanonicalRuntimeAddress(
  input: {
    readonly workCode: string;
    readonly bookCode: string;
    readonly chapter: number;
    readonly stepOrder: number;
    readonly startVerse: number;
    readonly endVerse: number;
  },
  catalog: CanonicalBookCatalog = canonicalBookCatalog,
): CanonicalRuntimeAddress | null {
  if (!input || typeof input.workCode !== "string" || input.workCode.length === 0) return null;
  const identity = catalog.findByOsisId(input.bookCode);
  if (!identity) return null;
  const positive = [input.chapter, input.stepOrder, input.startVerse, input.endVerse];
  if (!positive.every((value) => Number.isSafeInteger(value) && value >= 1)) return null;
  if (input.endVerse < input.startVerse) return null;
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === identity.osisBookCode);
  if (!book || input.chapter > book.chapterCount) return null;
  return Object.freeze({
    displayedWorkCode: input.workCode,
    osisBookCode: identity.osisBookCode,
    chapter: input.chapter,
    stepOrder: input.stepOrder,
    startVerse: input.startVerse,
    endVerse: input.endVerse,
  });
}

export interface AnalysisSourceSelection {
  readonly displayedWorkCode: string;
  readonly sourceWorkCode: string;
  readonly osisBookCode: string;
  readonly chapter: number;
  readonly mode: AnalysisProjectionMode;
  readonly reason: "NATIVE_APPROVED" | "PROJECTED_CUVS_APPROVED";
}

export interface ApprovedAnalysisCatalog {
  hasApprovedSource(input: {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly chapter: number;
  }): boolean;
  hasExactAddress(input: {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly chapter: number;
    readonly stepOrder: number;
    readonly startVerse: number;
    readonly endVerse: number;
  }): boolean;
}

export const approvedRuthAnalysisCatalog: ApprovedAnalysisCatalog = Object.freeze({
  hasApprovedSource() { return false; },
  hasExactAddress() { return false; },
});

export function createApprovedRuthAnalysisCatalog(
  capability: RuthL2L3PilotCapability,
): ApprovedAnalysisCatalog {
  return Object.freeze({
    hasApprovedSource(input: { readonly sourceWorkCode: string; readonly osisBookCode: string; readonly chapter: number }) {
      return input.sourceWorkCode === "CUVS" &&
        input.osisBookCode === "Ruth" &&
        capability.approvedStepCatalog.entries.some((entry) =>
          entry.chapter === input.chapter);
    },
    hasExactAddress(input: {
      readonly sourceWorkCode: string;
      readonly osisBookCode: string;
      readonly chapter: number;
      readonly stepOrder: number;
      readonly startVerse: number;
      readonly endVerse: number;
    }) {
      if (input.sourceWorkCode !== "CUVS" || input.osisBookCode !== "Ruth") return false;
      return capability.approvedStepCatalog.hasExact({
        workCode: "CUVS",
        bookCode: "Ruth",
        chapter: input.chapter,
        stepOrder: input.stepOrder,
        startVerse: input.startVerse,
        endVerse: input.endVerse,
      });
    },
  });
}

export interface AnalysisProjectionPolicyResult {
  readonly kind: "SAME_CANONICAL_RANGE" | "EXPLICIT_VERSE_MAPPING";
  readonly sourceWorkCode: "CUVS";
  readonly targetWorkCode: "KJV";
  readonly osisBookCode: string;
  readonly sourceChapter: number;
  readonly targetChapter: number;
  readonly source: { readonly startVerse: number; readonly endVerse: number };
  readonly target: { readonly startVerse: number; readonly endVerse: number };
}

export interface AnalysisProjectionGuideShape {
  readonly valid?: boolean;
  readonly mappings: readonly {
    readonly bookCode: string;
    readonly chapterNumber: number;
    readonly source: { readonly startVerse: number; readonly endVerse: number };
    readonly target: readonly { readonly startVerse: number; readonly endVerse: number }[];
  }[];
  readonly uncolored: readonly { readonly bookCode: string; readonly chapterNumber: number; readonly verse: number }[];
}

export function createAnalysisProjectionPolicy(
  guide: AnalysisProjectionGuideShape,
): {
  readonly projectRange: (input: {
    readonly sourceWorkCode: string;
    readonly targetWorkCode: string;
    readonly osisBookCode: string;
    readonly chapter: number;
    readonly startVerse: number;
    readonly endVerse: number;
  }) => AnalysisProjectionPolicyResult | null;
} {
  return Object.freeze({
    projectRange(input) {
      if (guide.valid === false) return null;
      if (input.sourceWorkCode !== "CUVS" || input.targetWorkCode !== "KJV") return null;
      if (input.startVerse < 1 || input.endVerse < input.startVerse) return null;
      const mapping = guide.mappings.find((item) =>
        item.bookCode === input.osisBookCode &&
        item.chapterNumber === input.chapter &&
        ((input.startVerse <= item.source.endVerse && input.endVerse >= item.source.startVerse)));
      if (mapping) {
        if (input.startVerse < mapping.source.startVerse || input.endVerse > mapping.source.endVerse) return null;
        if (mapping.target.length !== 1) return null;
        return Object.freeze({
          kind: "EXPLICIT_VERSE_MAPPING",
          sourceWorkCode: "CUVS",
          targetWorkCode: "KJV",
          osisBookCode: input.osisBookCode,
          sourceChapter: input.chapter,
          targetChapter: input.chapter,
          source: Object.freeze({ startVerse: input.startVerse, endVerse: input.endVerse }),
          target: Object.freeze({
            startVerse: mapping.target[0]!.startVerse,
            endVerse: mapping.target[0]!.endVerse,
          }),
        });
      }
      if (guide.uncolored.some((item) =>
        item.bookCode === input.osisBookCode &&
        item.chapterNumber === input.chapter &&
        item.verse >= input.startVerse &&
        item.verse <= input.endVerse)) return null;
      return Object.freeze({
        kind: "SAME_CANONICAL_RANGE",
        sourceWorkCode: "CUVS",
        targetWorkCode: "KJV",
        osisBookCode: input.osisBookCode,
        sourceChapter: input.chapter,
        targetChapter: input.chapter,
        source: Object.freeze({ startVerse: input.startVerse, endVerse: input.endVerse }),
        target: Object.freeze({ startVerse: input.startVerse, endVerse: input.endVerse }),
      });
    },
  });
}

export function selectAnalysisSource(input: {
  readonly displayedWorkCode: string;
  readonly osisBookCode: string;
  readonly chapter: number;
  readonly nativeCatalog?: ApprovedAnalysisCatalog;
  readonly registry?: ApprovedAnalysisPackageRegistry;
}): AnalysisSourceSelection | null {
  if (input.registry) {
    const native = input.registry.findPackage({
      sourceWorkCode: input.displayedWorkCode,
      osisBookCode: input.osisBookCode,
      chapter: input.chapter,
    });
    if (native) {
      const hasChapter = native.stepCatalog.entries.some((entry) =>
        entry.chapter === input.chapter);
      if (hasChapter) {
        return Object.freeze({
          displayedWorkCode: input.displayedWorkCode,
          sourceWorkCode: input.displayedWorkCode,
          osisBookCode: input.osisBookCode,
          chapter: input.chapter,
          mode: "NATIVE_EXACT",
          reason: "NATIVE_APPROVED",
        });
      }
    }
    const projected = input.registry.findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: input.osisBookCode,
      chapter: input.chapter,
    });
    if (input.displayedWorkCode === "KJV" && projected &&
        projected.stepCatalog.entries.some((entry) => entry.chapter === input.chapter)) {
      return Object.freeze({
        displayedWorkCode: "KJV",
        sourceWorkCode: projected.identity.sourceWorkCode,
        osisBookCode: input.osisBookCode,
        chapter: input.chapter,
        mode: "PROJECTED_CANONICAL",
        reason: "PROJECTED_CUVS_APPROVED",
      });
    }
    return null;
  }
  const nativeCatalog = input.nativeCatalog ?? approvedRuthAnalysisCatalog;
  if (nativeCatalog.hasApprovedSource({
    sourceWorkCode: input.displayedWorkCode,
    osisBookCode: input.osisBookCode,
    chapter: input.chapter,
  })) {
    return Object.freeze({
      displayedWorkCode: input.displayedWorkCode,
      sourceWorkCode: input.displayedWorkCode,
      osisBookCode: input.osisBookCode,
      chapter: input.chapter,
      mode: "NATIVE_EXACT",
      reason: "NATIVE_APPROVED",
    });
  }
  if (input.displayedWorkCode === "KJV" &&
      nativeCatalog.hasApprovedSource({
        sourceWorkCode: "CUVS",
        osisBookCode: input.osisBookCode,
        chapter: input.chapter,
      })) {
    return Object.freeze({
      displayedWorkCode: "KJV",
      sourceWorkCode: "CUVS",
      osisBookCode: input.osisBookCode,
      chapter: input.chapter,
      mode: "PROJECTED_CANONICAL",
      reason: "PROJECTED_CUVS_APPROVED",
    });
  }
  return null;
}

export interface StepAnalysisObservation extends L2StepObservationReadModel {
  readonly displayedWorkCode: string;
  readonly sourceWorkCode: string;
  readonly osisBookCode: string;
  readonly bookNumber: number;
  readonly sourceStartVerse: number;
  readonly sourceEndVerse: number;
  readonly displayedStartVerse: number;
  readonly displayedEndVerse: number;
  readonly projectionMode: AnalysisProjectionMode;
  readonly projectionKind: AnalysisProjectionKind;
}

export type StepAnalysisModel =
  | {
      readonly availability: "AVAILABLE";
      readonly displayedWorkCode: string;
      readonly sourceWorkCode: string;
      readonly osisBookCode: string;
      readonly bookNumber: number;
      readonly chapter: number;
      readonly stepOrder: number;
      readonly sourceStartVerse: number;
      readonly sourceEndVerse: number;
      readonly displayedStartVerse: number;
      readonly displayedEndVerse: number;
      readonly projectionMode: AnalysisProjectionMode;
      readonly projectionKind: AnalysisProjectionKind;
      readonly observation: StepAnalysisObservation;
      readonly relationships: L3StepRelationshipReadModel;
    }
  | {
      readonly availability: Exclude<StepAnalysisAvailability, "AVAILABLE">;
      readonly displayedWorkCode: string;
      readonly sourceWorkCode: string | null;
      readonly osisBookCode: string | null;
      readonly reason: string;
    };

export interface StepAnalysisAdapter {
  appliesTo(address: PilotStepAddress): boolean;
  read(address: CanonicalRuntimeAddress): Promise<StepAnalysisModel>;
}

export function createStepAnalysisAdapter(input: {
  readonly l2?: L2ObservationReadRepository;
  readonly l3?: L3RelationshipReadRepository;
  readonly projectionPolicy: {
    readonly projectRange: (input: {
      readonly sourceWorkCode: string;
      readonly targetWorkCode: string;
      readonly osisBookCode: string;
      readonly chapter: number;
      readonly startVerse: number;
      readonly endVerse: number;
    }) => AnalysisProjectionPolicyResult | null;
  };
  readonly catalog?: CanonicalBookCatalog;
  readonly nativeCatalog?: ApprovedAnalysisCatalog;
  readonly registry?: ApprovedAnalysisPackageRegistry;
}): StepAnalysisAdapter {
  const catalog = input.catalog ?? canonicalBookCatalog;
  const nativeCatalog = input.nativeCatalog ?? approvedRuthAnalysisCatalog;
  const read = async (runtimeAddress: CanonicalRuntimeAddress): Promise<StepAnalysisModel> => {
    const validated = createCanonicalRuntimeAddress({
      workCode: runtimeAddress.displayedWorkCode,
      bookCode: runtimeAddress.osisBookCode,
      chapter: runtimeAddress.chapter,
      stepOrder: runtimeAddress.stepOrder,
      startVerse: runtimeAddress.startVerse,
      endVerse: runtimeAddress.endVerse,
    }, catalog);
    if (!validated) return Object.freeze({
      availability: "IDENTITY_FAILURE",
      displayedWorkCode: runtimeAddress.displayedWorkCode,
      sourceWorkCode: null,
      osisBookCode: null,
      reason: "无法确认本段的规范经文地址。",
    });
    const sourceSelection = selectAnalysisSource({
      displayedWorkCode: validated.displayedWorkCode,
      osisBookCode: validated.osisBookCode,
      chapter: validated.chapter,
      nativeCatalog,
      registry: input.registry,
    });
    if (!sourceSelection) return Object.freeze({
      availability: "NO_APPROVED_SOURCE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: null,
      osisBookCode: validated.osisBookCode,
      reason: "本段暂无已批准的分析。",
    });
    const selectedPackage = input.registry?.findPackage({
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      chapter: validated.chapter,
    });
    const exactEntry = selectedPackage?.stepCatalog.findExact({
      workCode: sourceSelection.sourceWorkCode,
      bookCode: validated.osisBookCode,
      chapter: validated.chapter,
      stepOrder: validated.stepOrder,
      startVerse: validated.startVerse,
      endVerse: validated.endVerse,
    });
    const legacyExact = nativeCatalog.hasExactAddress({
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      chapter: validated.chapter,
      stepOrder: validated.stepOrder,
      startVerse: validated.startVerse,
      endVerse: validated.endVerse,
    });
    if ((input.registry && !exactEntry) || (!input.registry && !legacyExact)) return Object.freeze({
      availability: "NO_APPROVED_SOURCE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: null,
      osisBookCode: validated.osisBookCode,
      reason: "本段暂无已批准的分析。",
    });

    let projectionKind: AnalysisProjectionKind =
      sourceSelection.mode === "NATIVE_EXACT" ? "NATIVE_EXACT" : "SAME_CANONICAL_RANGE";
    if (sourceSelection.mode === "PROJECTED_CANONICAL") {
      let projected: AnalysisProjectionPolicyResult | null = null;
      try {
        projected = input.projectionPolicy.projectRange({
          sourceWorkCode: "CUVS",
          targetWorkCode: validated.displayedWorkCode,
          osisBookCode: validated.osisBookCode,
          chapter: validated.chapter,
          startVerse: validated.startVerse,
          endVerse: validated.endVerse,
        });
      } catch {
        projected = null;
      }
      if (!projected) return Object.freeze({
        availability: "UNPROJECTABLE_RANGE",
        displayedWorkCode: validated.displayedWorkCode,
        sourceWorkCode: "CUVS",
        osisBookCode: validated.osisBookCode,
        reason: "本段暂无可安全映射的已批准分析。",
      });
      projectionKind = projected.kind;
      if (projected.sourceChapter !== projected.targetChapter ||
          projected.sourceChapter !== validated.chapter ||
          projected.target.startVerse !== validated.startVerse ||
          projected.target.endVerse !== validated.endVerse) {
        if (projectionKind !== "EXPLICIT_VERSE_MAPPING") return Object.freeze({
          availability: "UNPROJECTABLE_RANGE",
          displayedWorkCode: validated.displayedWorkCode,
          sourceWorkCode: "CUVS",
          osisBookCode: validated.osisBookCode,
          reason: "本段暂无可安全映射的已批准分析。",
        });
      }
    }

    const l2 = selectedPackage?.l2 ?? input.l2;
    const l3 = selectedPackage?.l3 ?? input.l3;
    if (!l2 || !l3) return Object.freeze({
      availability: "NO_APPROVED_SOURCE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      reason: "本段暂无已批准的分析。",
    });
    const observation = await l2.readStep({
      workCode: sourceSelection.sourceWorkCode,
      bookCode: validated.osisBookCode,
      chapter: validated.chapter,
      stepOrder: validated.stepOrder,
    });
    if (!observation ||
        observation.workCode !== sourceSelection.sourceWorkCode ||
        observation.bookCode !== validated.osisBookCode ||
        observation.chapter !== validated.chapter ||
        observation.stepOrder !== validated.stepOrder ||
        observation.startVerse !== validated.startVerse ||
        observation.endVerse !== validated.endVerse) return Object.freeze({
      availability: "NO_APPROVED_SOURCE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      reason: "本段暂无已批准的分析。",
    });
    const identity = catalog.findByOsisId(validated.osisBookCode);
    if (!identity) return Object.freeze({
      availability: "IDENTITY_FAILURE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: null,
      reason: "无法确认本段的规范经文地址。",
    });
    const relationships = await l3.readForL2Record({
      workCode: sourceSelection.sourceWorkCode,
      bookCode: validated.osisBookCode,
      chapter: validated.chapter,
      l2RecordId: observation.recordId,
    });
    const richObservation = Object.freeze({
      ...observation,
      workCode: sourceSelection.sourceWorkCode,
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      bookNumber: identity.bookNumber,
      sourceStartVerse: observation.startVerse,
      sourceEndVerse: observation.endVerse,
      displayedStartVerse: validated.startVerse,
      displayedEndVerse: validated.endVerse,
      projectionMode: sourceSelection.mode,
      projectionKind,
    });
    return Object.freeze({
      availability: "AVAILABLE",
      displayedWorkCode: validated.displayedWorkCode,
      sourceWorkCode: sourceSelection.sourceWorkCode,
      osisBookCode: validated.osisBookCode,
      bookNumber: identity.bookNumber,
      chapter: validated.chapter,
      stepOrder: validated.stepOrder,
      sourceStartVerse: observation.startVerse,
      sourceEndVerse: observation.endVerse,
      displayedStartVerse: validated.startVerse,
      displayedEndVerse: validated.endVerse,
      projectionMode: sourceSelection.mode,
      projectionKind,
      observation: richObservation,
      relationships,
    });
  };
  return Object.freeze({
    appliesTo(address: PilotStepAddress) {
      if (address.workCode !== "CUVS" && address.workCode !== "KJV") return false;
      if (input.registry) {
        const sourceSelection = selectAnalysisSource({
          displayedWorkCode: address.workCode,
          osisBookCode: address.bookCode,
          chapter: address.chapter,
          registry: input.registry,
        });
        if (!sourceSelection) return false;
        const packageValue = input.registry.findPackage({
          sourceWorkCode: sourceSelection.sourceWorkCode,
          osisBookCode: address.bookCode,
          chapter: address.chapter,
        });
        return packageValue?.stepCatalog.hasExact({
          workCode: sourceSelection.sourceWorkCode,
          bookCode: address.bookCode,
          chapter: address.chapter,
          stepOrder: address.stepOrder,
          startVerse: address.startVerse,
          endVerse: address.endVerse,
        }) ?? false;
      }
      return nativeCatalog.hasExactAddress({
        sourceWorkCode: "CUVS",
        osisBookCode: address.bookCode,
        chapter: address.chapter,
        stepOrder: address.stepOrder,
        startVerse: address.startVerse,
        endVerse: address.endVerse,
      });
    },
    read(runtimeAddress: CanonicalRuntimeAddress) {
      return read(runtimeAddress);
    },
  });
}
