import type { PassageFingerprintReadModel } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";
import type { FingerprintPassageReader } from "../../src/core/fingerprint/FingerprintPersistence.js";

export interface P3ChapterIdentity {
  readonly bookCode: "Ezek" | "2Thess";
  readonly chapter: 12 | 2;
  readonly absoluteChapter: number;
}

export interface P3RunManifest {
  readonly runId: "p3-gca-db-v1";
  readonly workCode: "KJV";
  readonly chapterA: P3ChapterIdentity & { readonly bookCode: "Ezek"; readonly chapter: 12 };
  readonly chapterB: P3ChapterIdentity & { readonly bookCode: "2Thess"; readonly chapter: 2 };
  readonly mapping: {
    readonly formula: "(1932-n)%1189";
    readonly inputAbsoluteChapter: number;
    readonly expectedMappedChapter: number;
    readonly resultZeroPolicy: "MAP_ZERO_TO_1189" | "REJECT_ZERO";
  };
  readonly protocolVersion: "V3.1+P2-C01-C06-PATCH-01";
  readonly modelRequested: "GPT 6 Luna";
  readonly modelActual: "MUST_BE_RECORDED_BY_RUNNER";
  readonly mode: "READ_ONLY_BOUNDED_PILOT";
  readonly revisionSelection: {
    readonly strategy: "SINGLE_OR_EXPLICIT_ID";
    readonly chapterARevisionId: string | null;
    readonly chapterBRevisionId: string | null;
  };
}

export interface P3InputPackage {
  readonly files: Readonly<Record<string, Uint8Array>>;
  readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
  readonly fingerprints: Readonly<{
    chapterA: PassageFingerprintReadModel;
    chapterB: PassageFingerprintReadModel;
  }>;
  readonly scripture: Readonly<{
    chapterA: readonly { readonly verse: number; readonly text: string }[];
    chapterB: readonly { readonly verse: number; readonly text: string }[];
  }>;
}

export interface P3InputPackageDependencies {
  readonly fingerprintReader: FingerprintPassageReader;
  readonly scriptureRepository: BibleRepository;
}
