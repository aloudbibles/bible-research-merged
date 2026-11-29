import { canonicalBookCatalog, type CanonicalBookCatalog } from "./canonicalBookCatalog.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type {
  L2ObservationReadRepository,
  L3RelationshipReadRepository,
} from "./ruthL2L3ReadModel.js";

export interface CanonicalStepAddress {
  readonly workCode: string;
  readonly bookCode: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface ApprovedAnalysisPackageIdentity {
  readonly packageId: string;
  readonly sourceWorkCode: string;
  readonly osisBookCode: string;
  readonly bookNumber: number;
  readonly contractVersion: string;
}

export interface ApprovedAnalysisChapterRange {
  readonly startChapter: number;
  readonly endChapter: number;
}

export type ApprovedAnalysisRuntimeStatus = "LOADING" | "READY" | "FAILED";

export interface ApprovedAnalysisApplicabilityScope {
  readonly native: readonly {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly chapterRange?: ApprovedAnalysisChapterRange;
  }[];
  readonly projected: readonly {
    readonly targetWorkCode: string;
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly chapterRange?: ApprovedAnalysisChapterRange;
  }[];
}

export type ApprovedAnalysisProjectionLookupResult =
  | {
      readonly kind: "AVAILABLE";
      readonly sourceWorkCode: string;
      readonly sourceAddress: CanonicalStepAddress;
    }
  | { readonly kind: "NOT_AVAILABLE" };

export interface ApprovedAnalysisStepIdentity {
  readonly sourceWorkCode: string;
  readonly osisBookCode: string;
  readonly chapter: number;
  readonly stepOrder: number;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly l2RecordId: string;
}

export interface ApprovedAnalysisStepCatalog {
  readonly entries: readonly ApprovedAnalysisStepIdentity[];
  findExact(address: CanonicalStepAddress): ApprovedAnalysisStepIdentity | null;
  hasExact(address: CanonicalStepAddress): boolean;
  findByL2RecordId(recordId: string): ApprovedAnalysisStepIdentity | null;
}

export interface ApprovedAnalysisPackage {
  readonly identity: ApprovedAnalysisPackageIdentity;
  readonly chapterRange?: ApprovedAnalysisChapterRange;
  readonly stepCatalog: ApprovedAnalysisStepCatalog;
  readonly l2: L2ObservationReadRepository;
  readonly l3: L3RelationshipReadRepository;
  readonly approvedEmptyRecordIds?: readonly string[];
  readonly runtimeStatus?: ApprovedAnalysisRuntimeStatus;
  readonly projectAddress?: (address: CanonicalStepAddress) => ApprovedAnalysisProjectionLookupResult;
}

export interface ApprovedAnalysisPackageRegistry {
  findPackage(input: {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly chapter?: number;
  }): ApprovedAnalysisPackage | null;
  listPackages(): readonly ApprovedAnalysisPackageIdentity[];
  getRuntimeStatus(): ApprovedAnalysisRuntimeStatus;
  getApplicabilityScope(): ApprovedAnalysisApplicabilityScope;
  getStatusForScope(input: {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly targetWorkCode?: string;
    readonly chapter?: number;
  }): ApprovedAnalysisRuntimeStatus | null;
  subscribeRuntimeStatus(listener: (status: ApprovedAnalysisRuntimeStatus) => void): () => void;
  subscribePackages(listener: (packages: readonly ApprovedAnalysisPackage[]) => void): () => void;
  replacePackages(packages: readonly ApprovedAnalysisPackage[]): void;
}

export function createApprovedAnalysisStepCatalog(input: {
  readonly identity: ApprovedAnalysisPackageIdentity;
  readonly entries: readonly ApprovedAnalysisStepIdentity[];
  readonly catalog?: CanonicalBookCatalog;
}): ApprovedAnalysisStepCatalog {
  const catalog = input.catalog ?? canonicalBookCatalog;
  if (!input.identity.packageId.trim() ||
      !input.identity.sourceWorkCode.trim() ||
      !input.identity.osisBookCode.trim() ||
      !input.identity.contractVersion.trim()) {
    throw new Error("Approved analysis package: invalid package identity.");
  }
  const canonical = catalog.findByOsisId(input.identity.osisBookCode);
  if (!canonical || canonical.bookNumber !== input.identity.bookNumber) {
    throw new Error("Approved analysis package: unknown or mismatched canonical Book.");
  }
  const addressKeys = new Set<string>();
  const recordIds = new Set<string>();
  const recordRanges = new Map<string, string>();
  const entries: ApprovedAnalysisStepIdentity[] = [];
  for (const entry of input.entries) {
    if (entry.sourceWorkCode !== input.identity.sourceWorkCode ||
        entry.osisBookCode !== input.identity.osisBookCode ||
        !entry.l2RecordId.trim()) {
      throw new Error("Approved analysis package: mismatched catalog identity.");
    }
    if (!Number.isSafeInteger(entry.chapter) || entry.chapter < 1 ||
        !Number.isSafeInteger(entry.stepOrder) || entry.stepOrder < 1 ||
        !Number.isSafeInteger(entry.startVerse) || entry.startVerse < 1 ||
        !Number.isSafeInteger(entry.endVerse) || entry.endVerse < entry.startVerse) {
      throw new Error("Approved analysis package: invalid Step coordinate.");
    }
    const book = catalog.findByOsisId(entry.osisBookCode);
    if (!book || book.bookNumber !== input.identity.bookNumber ||
        !Number.isSafeInteger(entry.chapter)) {
      throw new Error("Approved analysis package: unknown canonical Book.");
    }
    const canonicalBook = CANONICAL_BOOKS.find((item) => item.osisId === entry.osisBookCode);
    if (!canonicalBook || entry.chapter > canonicalBook.chapterCount) {
      throw new Error("Approved analysis package: chapter outside canonical Book.");
    }
    const addressKey = `${entry.sourceWorkCode}|${entry.osisBookCode}|${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`;
    if (addressKeys.has(addressKey)) {
      throw new Error("Approved analysis package: duplicate Step address.");
    }
    if (recordIds.has(entry.l2RecordId)) {
      const previousRange = recordRanges.get(entry.l2RecordId);
      const range = `${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`;
      if (previousRange !== range) {
        throw new Error("Approved analysis package: conflicting L2 record ID.");
      }
    }
    addressKeys.add(addressKey);
    recordIds.add(entry.l2RecordId);
    recordRanges.set(entry.l2RecordId, `${entry.chapter}|${entry.stepOrder}|${entry.startVerse}|${entry.endVerse}`);
    entries.push(Object.freeze({ ...entry }));
  }
  const sorted = Object.freeze([...entries].sort((a, b) =>
    a.chapter - b.chapter ||
    a.stepOrder - b.stepOrder ||
    a.startVerse - b.startVerse ||
    a.endVerse - b.endVerse ||
    a.l2RecordId.localeCompare(b.l2RecordId)));
  const result: ApprovedAnalysisStepCatalog = Object.freeze({
    entries: sorted,
    findExact(address: CanonicalStepAddress) {
      if (address.workCode !== input.identity.sourceWorkCode ||
          address.bookCode !== input.identity.osisBookCode) return null;
      return sorted.find((entry) =>
        entry.chapter === address.chapter &&
        entry.stepOrder === address.stepOrder &&
        entry.startVerse === address.startVerse &&
        entry.endVerse === address.endVerse) ?? null;
    },
    hasExact(address: CanonicalStepAddress) {
      return result.findExact(address) !== null;
    },
    findByL2RecordId(recordId: string) {
      return sorted.find((entry) => entry.l2RecordId === recordId) ?? null;
    },
  });
  return result;
}

export function createApprovedAnalysisPackageRegistry(
  packages: readonly ApprovedAnalysisPackage[],
  runtimeStatusInput?: {
    readonly getStatus: () => ApprovedAnalysisRuntimeStatus;
    readonly subscribe?: (listener: (status: ApprovedAnalysisRuntimeStatus) => void) => () => void;
    readonly applicabilityScope?: ApprovedAnalysisApplicabilityScope;
    readonly getStatusForScope?: (input: {
      readonly sourceWorkCode: string;
      readonly osisBookCode: string;
      readonly targetWorkCode?: string;
      readonly chapter?: number;
    }) => ApprovedAnalysisRuntimeStatus | null;
    readonly subscribePackages?: (listener: (packages: readonly ApprovedAnalysisPackage[]) => void) => () => void;
  },
): ApprovedAnalysisPackageRegistry {
  let applicability = new Map<string, readonly ApprovedAnalysisPackage[]>();
  let identities = new Map<string, ApprovedAnalysisPackageIdentity>();
  let publishedPackages: readonly ApprovedAnalysisPackage[] = Object.freeze([]);
  const listeners = new Set<(status: ApprovedAnalysisRuntimeStatus) => void>();
  const packageListeners = new Set<(packages: readonly ApprovedAnalysisPackage[]) => void>();
  const notifyPackageListeners = () => {
    for (const listener of packageListeners) listener(publishedPackages);
  };
  const isIdenticalPackageSet = (
    current: readonly ApprovedAnalysisPackage[],
    next: readonly ApprovedAnalysisPackage[],
  ): boolean => {
    if (current.length !== next.length) return false;
    const currentKeys = new Map(current.map((packageValue) => [
      packageValue.identity.packageId,
      `${packageValue.identity.sourceWorkCode}|${packageValue.identity.osisBookCode}|${packageValue.identity.contractVersion}|${packageValue.chapterRange ? `${packageValue.chapterRange.startChapter}-${packageValue.chapterRange.endChapter}` : "all"}`,
    ]));
    if (currentKeys.size !== current.length) return false;
    for (const packageValue of next) {
      const currentKey = currentKeys.get(packageValue.identity.packageId);
      if (currentKey !==
          `${packageValue.identity.sourceWorkCode}|${packageValue.identity.osisBookCode}|${packageValue.identity.contractVersion}|${packageValue.chapterRange ? `${packageValue.chapterRange.startChapter}-${packageValue.chapterRange.endChapter}` : "all"}`) {
        return false;
      }
    }
    return true;
  };

  const replacePackages = (nextPackages: readonly ApprovedAnalysisPackage[]): void => {
    const nextApplicability = new Map<string, readonly ApprovedAnalysisPackage[]>();
    const nextIdentities = new Map<string, ApprovedAnalysisPackageIdentity>();
    for (const packageValue of nextPackages) {
      const identity = packageValue.identity;
      if (!identity.packageId.trim() ||
          !identity.sourceWorkCode.trim() ||
          !identity.osisBookCode.trim()) {
        throw new Error("Approved analysis registry: invalid package identity.");
      }
      const key = `${identity.sourceWorkCode}|${identity.osisBookCode}`;
      const existing = nextIdentities.get(identity.packageId);
      if (existing &&
          (existing.sourceWorkCode !== identity.sourceWorkCode ||
           existing.osisBookCode !== identity.osisBookCode ||
           existing.contractVersion !== identity.contractVersion)) {
        throw new Error("Approved analysis registry: conflicting duplicate packageId.");
      }
      if (existing) {
        throw new Error("Approved analysis registry: duplicate packageId.");
      }
      const range = packageValue.chapterRange;
      if (range) {
        if (!Number.isSafeInteger(range.startChapter) ||
            !Number.isSafeInteger(range.endChapter) ||
            range.startChapter < 1 ||
            range.endChapter < range.startChapter) {
          throw new Error("Approved analysis registry: invalid chapter range.");
        }
        for (const entry of packageValue.stepCatalog.entries) {
          if (entry.chapter < range.startChapter || entry.chapter > range.endChapter) {
            throw new Error("Approved analysis registry: catalog chapter outside package range.");
          }
        }
      }
      const siblingPackages = nextApplicability.get(key) ?? [];
      if (range) {
        for (const sibling of siblingPackages) {
          const siblingRange = sibling.chapterRange;
          if (!siblingRange) {
            throw new Error("Approved analysis registry: unbounded and ranged package applicability collision.");
          }
          if (range.startChapter <= siblingRange.endChapter &&
              siblingRange.startChapter <= range.endChapter) {
            throw new Error("Approved analysis registry: overlapping package chapter ranges.");
          }
        }
      } else if (siblingPackages.length > 0) {
        if (siblingPackages.some((sibling) => sibling.chapterRange)) {
          throw new Error("Approved analysis registry: unbounded and ranged package applicability collision.");
        }
        throw new Error("Approved analysis registry: duplicate package applicability.");
      }
      nextApplicability.set(key, Object.freeze([...siblingPackages, packageValue]));
      nextIdentities.set(identity.packageId, Object.freeze({ ...identity }));
    }
    if (isIdenticalPackageSet(publishedPackages, nextPackages)) {
      return;
    }
    applicability = nextApplicability;
    identities = nextIdentities;
    publishedPackages = Object.freeze([...nextPackages]);
    notifyPackageListeners();
  };

  replacePackages(packages);
  if (runtimeStatusInput?.subscribe) {
    runtimeStatusInput.subscribe((status) => {
      for (const listener of listeners) listener(status);
    });
  }
  const result: ApprovedAnalysisPackageRegistry = Object.freeze({
    findPackage(input: { readonly sourceWorkCode: string; readonly osisBookCode: string; readonly chapter?: number }) {
      const packages = applicability.get(`${input.sourceWorkCode}|${input.osisBookCode}`) ?? [];
      if (input.chapter === undefined) {
        return packages.length === 1 ? packages[0]! : null;
      }
      if (!Number.isSafeInteger(input.chapter) || input.chapter < 1) return null;
      let match: ApprovedAnalysisPackage | null = null;
      for (const packageValue of packages) {
        const range = packageValue.chapterRange;
        if (range && input.chapter >= range.startChapter && input.chapter <= range.endChapter) {
          if (match) throw new Error("Approved analysis registry: ambiguous chapter applicability.");
          match = packageValue;
        } else if (!range) {
          if (match) throw new Error("Approved analysis registry: ambiguous chapter applicability.");
          match = packageValue;
        }
      }
      return match;
    },
    listPackages() {
      return Object.freeze(
        [...identities.values()].sort((a, b) =>
          a.sourceWorkCode.localeCompare(b.sourceWorkCode) ||
          a.osisBookCode.localeCompare(b.osisBookCode) ||
          a.packageId.localeCompare(b.packageId)),
      );
    },
    getRuntimeStatus() {
      return runtimeStatusInput?.getStatus() ??
        "READY";
    },
    getApplicabilityScope() {
      return runtimeStatusInput?.applicabilityScope ??
        Object.freeze({ native: Object.freeze([]), projected: Object.freeze([]) });
    },
    getStatusForScope(input: {
      readonly sourceWorkCode: string;
      readonly osisBookCode: string;
      readonly targetWorkCode?: string;
      readonly chapter?: number;
    }) {
      return runtimeStatusInput?.getStatusForScope?.(input) ?? null;
    },
    subscribeRuntimeStatus(listener: (status: ApprovedAnalysisRuntimeStatus) => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    subscribePackages(listener: (packages: readonly ApprovedAnalysisPackage[]) => void) {
      packageListeners.add(listener);
      return () => { packageListeners.delete(listener); };
    },
    replacePackages,
  });
  return result;
}

export async function createApprovedAnalysisPackage(input: {
  readonly identity: ApprovedAnalysisPackageIdentity;
  readonly chapterRange?: ApprovedAnalysisChapterRange;
  readonly stepCatalog: ApprovedAnalysisStepCatalog;
  readonly l2: L2ObservationReadRepository;
  readonly l3: L3RelationshipReadRepository;
  readonly approvedEmptyRecordIds?: readonly string[];
  readonly runtimeStatus?: ApprovedAnalysisRuntimeStatus;
  readonly projectAddress?: (address: CanonicalStepAddress) => ApprovedAnalysisProjectionLookupResult;
  readonly catalog?: CanonicalBookCatalog;
}): Promise<ApprovedAnalysisPackage> {
  const canonical = (input.catalog ?? canonicalBookCatalog).findByOsisId(input.identity.osisBookCode);
  if (!canonical || canonical.bookNumber !== input.identity.bookNumber) {
    throw new Error("Approved analysis package: mismatched package identity.");
  }
  for (const entry of input.stepCatalog.entries) {
    if (entry.sourceWorkCode !== input.identity.sourceWorkCode ||
        entry.osisBookCode !== input.identity.osisBookCode ||
        entry.l2RecordId.length === 0) {
      throw new Error("Approved analysis package: mismatched Step catalog.");
    }
    const l3 = await input.l3.readForL2Record({
      workCode: input.identity.sourceWorkCode,
      bookCode: input.identity.osisBookCode,
      chapter: entry.chapter,
      l2RecordId: entry.l2RecordId,
    });
    if (!l3 ||
        l3.supportingL2RecordId !== entry.l2RecordId ||
        !input.stepCatalog.findByL2RecordId(l3.supportingL2RecordId)) {
      throw new Error("Approved analysis package: L3 is bound to an unknown L2 record.");
    }
  }
  if (input.chapterRange) {
    if (!Number.isSafeInteger(input.chapterRange.startChapter) ||
        !Number.isSafeInteger(input.chapterRange.endChapter) ||
        input.chapterRange.startChapter < 1 ||
        input.chapterRange.endChapter < input.chapterRange.startChapter) {
      throw new Error("Approved analysis package: invalid chapter range.");
    }
    for (const entry of input.stepCatalog.entries) {
      if (entry.chapter < input.chapterRange.startChapter ||
          entry.chapter > input.chapterRange.endChapter) {
        throw new Error("Approved analysis package: catalog chapter outside package range.");
      }
    }
  }
  return Object.freeze({
    identity: Object.freeze({ ...input.identity }),
    chapterRange: input.chapterRange ? Object.freeze({ ...input.chapterRange }) : undefined,
    stepCatalog: input.stepCatalog,
    l2: input.l2,
    l3: input.l3,
    approvedEmptyRecordIds: input.approvedEmptyRecordIds
      ? Object.freeze([...new Set(input.approvedEmptyRecordIds)])
      : undefined,
    runtimeStatus: input.runtimeStatus,
    projectAddress: input.projectAddress,
  });
}
