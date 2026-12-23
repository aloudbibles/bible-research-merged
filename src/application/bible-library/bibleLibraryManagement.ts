import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { BibleWork } from "../../core/scripture/BibleWork.js";

export type BibleLibraryManagementStatus =
  | "loading" | "healthy" | "locked" | "reconciliation-required"
  | "error" | "transport-unavailable";

export interface BibleLibraryManagementState {
  readonly status: BibleLibraryManagementStatus;
  readonly works: readonly Pick<BibleWork,
    "code" | "name" | "locale" | "bookCount" | "chapterCount" | "verseCount">[];
  readonly reason?: "DATABASE_INTEGRITY_FAILURE" | "INSTALLED_SOURCE_MISSING"
    | "INSTALLED_SOURCE_IDENTITY_MISMATCH" | "LIBRARY_MUTATION_LOCKED";
}

export interface LocalBiblePackage {
  readonly token: string;
  readonly label: string;
}

export type BibleLibraryMutationCode =
  | "INSTALLED" | "ALREADY_INSTALLED" | "REMOVED" | "WORK_NOT_INSTALLED"
  | "LAST_WORK_REMOVAL_NOT_ALLOWED" | "SOURCE_IDENTITY_MISMATCH"
  | "INSTALLED_WORK_CONFLICT" | "LIBRARY_MUTATION_LOCKED"
  | "DATABASE_INTEGRITY_FAILURE" | "INSTALLED_SOURCE_MISSING"
  | "INSTALLED_SOURCE_IDENTITY_MISMATCH" | "SOURCE_CLEANUP_PENDING"
  | "TRANSPORT_UNAVAILABLE" | "LIBRARY_REFRESH_FAILED_AFTER_MUTATION";

export interface BibleLibraryMutationResult {
  readonly code: BibleLibraryMutationCode;
}

export interface BibleLibraryManagementCapability {
  readonly mutationAvailable: boolean;
  inspect(): Promise<BibleLibraryManagementState>;
  verify(): Promise<BibleLibraryManagementState>;
  selectLocalPackage(): Promise<LocalBiblePackage | null>;
  installLocalPackage(
    input: LocalBiblePackage,
    onProgress: (phase: "validating" | "installing") => void,
  ): Promise<BibleLibraryMutationResult>;
  removeWork(workCode: string): Promise<BibleLibraryMutationResult>;
  refresh(): Promise<BibleLibraryManagementState>;
  reopenRuntime(): Promise<BibleRepository>;
}

export function createUnavailableBibleLibraryManagement(
  repository: BibleRepository,
): BibleLibraryManagementCapability {
  const inspect = async (): Promise<BibleLibraryManagementState> => ({
    status: "transport-unavailable",
    works: (await repository.getWorks()).map(
      ({ code, name, locale, bookCount, chapterCount, verseCount }) => ({
        code, name, locale, bookCount, chapterCount, verseCount,
      }),
    ),
  });
  return {
    mutationAvailable: false,
    inspect,
    verify: inspect,
    refresh: inspect,
    selectLocalPackage: async () => null,
    installLocalPackage: async () => ({ code: "TRANSPORT_UNAVAILABLE" }),
    removeWork: async () => ({ code: "TRANSPORT_UNAVAILABLE" }),
    reopenRuntime: async () => {
      throw new Error("Local Bible version management is not available in this runtime.");
    },
  };
}

export const mutationMessages: Record<BibleLibraryMutationCode, string> = {
  INSTALLED: "Bible version installed.",
  ALREADY_INSTALLED: "This Bible version is already installed. No changes were made.",
  REMOVED: "Bible version removed from the installed library.",
  WORK_NOT_INSTALLED: "This Bible version is not installed.",
  LAST_WORK_REMOVAL_NOT_ALLOWED: "The final installed Bible version cannot be removed.",
  SOURCE_IDENTITY_MISMATCH: "The selected Bible package failed content verification.",
  INSTALLED_WORK_CONFLICT: "A different source is already installed for this Bible version.",
  LIBRARY_MUTATION_LOCKED: "The Bible library is busy with another operation.",
  DATABASE_INTEGRITY_FAILURE: "The local Bible library failed its integrity check. No changes were made.",
  INSTALLED_SOURCE_MISSING: "An installed Bible source is missing.",
  INSTALLED_SOURCE_IDENTITY_MISMATCH: "An installed Bible source no longer matches its recorded identity.",
  SOURCE_CLEANUP_PENDING: "The Bible version was removed from the installed library, but local cleanup has not completed.",
  TRANSPORT_UNAVAILABLE: "Local version management is not available in this runtime.",
  LIBRARY_REFRESH_FAILED_AFTER_MUTATION:
    "The Bible library was updated, but the refreshed library could not be opened. Reopen the Bible library and try again.",
};
