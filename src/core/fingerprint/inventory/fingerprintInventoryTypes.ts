import type { FingerprintImportSha256 } from "../import/fingerprintImportTypes.js";

export const INVENTORY_VERSION = "1.0.0";
export const DEFAULT_WORK_CODE = "CUVS";
export const INVENTORY_PROJECTS = Object.freeze(
  Array.from({ length: 6 }, (_, index) => `fp-provisioning-${String(index + 1).padStart(2, "0")}`),
);

export type WorkCodeSource = "DEFAULT" | "ARTIFACT" | "MANIFEST";
export type FormatFamily = "FP01_LEGACY" | "V05" | "UNKNOWN";

export interface InventoryDiagnostic {
  readonly code: string;
  readonly severity: "ERROR" | "WARNING";
  readonly projectId: string | null;
  readonly file: string | null;
  readonly line: number | null;
  readonly passageKey: string | null;
  readonly message: string;
}

export interface InventoryFileInput {
  readonly fileName: string;
  readonly bytes: Uint8Array;
}

export interface InventoryProjectInput {
  readonly projectId: string;
  readonly exists: boolean;
  readonly artifactsDirectoryExists: boolean;
  readonly artifacts: readonly InventoryFileInput[];
  readonly manifestBytes?: Uint8Array | null;
}

export interface InventoryBuildInput {
  readonly projects: readonly InventoryProjectInput[];
  readonly sha256: FingerprintImportSha256;
}

export interface InventoryArtifact {
  readonly projectId: string;
  readonly fileName: string;
  readonly relativePath: string;
  readonly sha256: string;
  readonly byteLength: number;
  readonly workCode: string;
  readonly workCodeSource: WorkCodeSource;
  readonly selected: boolean;
  readonly selectedChapterRanges: readonly {
    readonly bookCode: string;
    readonly startChapter: number;
    readonly endChapter: number;
  }[];
  readonly firstPassage: string | null;
  readonly lastPassage: string | null;
  readonly chapterCount: number;
  readonly stepCount: number;
  readonly formatFamily: FormatFamily;
  readonly formatFeatures: Readonly<Record<string, boolean | string>>;
}

export interface InventoryChapter {
  readonly canonicalOrder: number;
  readonly workCode: string;
  readonly workCodeSource: WorkCodeSource;
  readonly bookCode: string;
  readonly chapter: number;
  readonly passageKey: string;
  readonly projectId: string;
  readonly sourceFile: string;
  readonly sourceRelativePath: string;
  readonly sourceSha256: string;
  readonly sourceChapterLineStart: number;
  readonly sourceChapterLineEnd: number;
  readonly status: string | null;
  readonly stepCount: number;
  readonly formatFamily: FormatFamily;
}

export interface WholeBibleFingerprintInventory {
  readonly format: "BRMWholeBibleFingerprintInventory";
  readonly version: typeof INVENTORY_VERSION;
  readonly defaultWorkCode: typeof DEFAULT_WORK_CODE;
  readonly catalog: readonly {
    readonly canonicalOrder: number;
    readonly bookCode: string;
    readonly englishName: string;
    readonly expectedChapterCount: number;
  }[];
  readonly projectsFound: readonly string[];
  readonly manifests: readonly {
    readonly projectId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly artifacts: readonly InventoryArtifact[];
  readonly chapters: readonly InventoryChapter[];
  readonly expectedChapterKeys: readonly string[];
  readonly actualSelectedChapterKeys: readonly string[];
  readonly diagnostics: readonly InventoryDiagnostic[];
}

export interface WholeBibleInventoryValidation {
  readonly format: "BRMWholeBibleFingerprintInventoryValidation";
  readonly version: typeof INVENTORY_VERSION;
  readonly status: "PASS" | "FAIL";
  readonly orderedIdentityEquality: boolean;
  readonly summary: Readonly<Record<string, number | string | null>>;
  readonly diagnostics: readonly InventoryDiagnostic[];
}

export function inventoryDiagnostic(
  code: string,
  message: string,
  context: Partial<Omit<InventoryDiagnostic, "code" | "message" | "severity">> = {},
  severity: InventoryDiagnostic["severity"] = "ERROR",
): InventoryDiagnostic {
  return Object.freeze({
    code, severity, message,
    projectId: context.projectId ?? null,
    file: context.file ?? null,
    line: context.line ?? null,
    passageKey: context.passageKey ?? null,
  });
}

export function compareInventoryText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
