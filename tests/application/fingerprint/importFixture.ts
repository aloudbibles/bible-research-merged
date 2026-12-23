import { projectionFixture } from "../../core/fingerprint/import/fixtureFactory";
import { fixture, encode, hash } from "../../core/fingerprint/preparation/fixtureFactory";
import {
  prepareFingerprintProject, serializePreparedFingerprintProject,
} from "../../../src/core/fingerprint/preparation/prepareFingerprintProject";
import type { ScriptureEvidenceChapter, ScriptureVerseText } from "../../../src/core/fingerprint/preparation/scriptureEvidence";
import type { FingerprintPackageInput, FingerprintImportProject } from "../../../src/application/fingerprint/importFingerprintPreparedPackages";
import type { PreparedProjectProjectionInput } from "../../../src/core/fingerprint/import/projectPreparedFingerprintImport";

export async function importerFixture() {
  let chapterIndex = 0;
  const base = await fixture({ index: 1, transform: (source) =>
    source.replace(/S01\nsourceRange: ([^\n]+):1-2\n([\s\S]*?)(?=CHAPTER_FIDELITY_RESULT: PASS)/gu,
      (_block, reference: string, fields: string) => {
        const count = chapterIndex++ < 9 ? 8 : 7;
        return Array.from({ length: count }, (_, index) =>
          `S${String(index + 1).padStart(2, "0")}\nsourceRange: ${reference}:${index + 1}\n` +
          fields.replace("relationToPrevious: START", `relationToPrevious: ${index === 0 ? "START" : "CONTINUATION"}`),
        ).join("");
      }),
  });
  const readChapter = (bookCode: string, chapter: number): ScriptureEvidenceChapter => {
    if (bookCode !== "Num" && bookCode !== "Deut") return base.evidence.readChapter(bookCode, chapter);
    const count = bookCode === "Num" && chapter <= 9 ? 8 : 7;
    return {
      identity: { workCode: "CUVS", bookCode, chapter, verseCount: count },
      verses: Array.from({ length: count }, (_, index): ScriptureVerseText => ({
        identity: { workCode: "CUVS", bookCode, chapter, verse: index + 1 },
        state: "PRESENT_TEXT", text: `Synthetic verse ${index + 1}`,
      })),
      rawChapterContentHash: hash(encode(`synthetic ${bookCode}.${chapter}`)),
    };
  };
  const preparation = {
    ...base.inputs[1]!,
    evidence: { ...base.evidence, readChapter,
      chapterContentHash: (book: string, chapter: number) => readChapter(book, chapter).rawChapterContentHash },
  };
  const project = await prepareFingerprintProject(preparation);
  const serialized = await serializePreparedFingerprintProject(project, hash);
  const fp02: PreparedProjectProjectionInput = {
    preparedBytes: serialized.bytes, preparedPackageSha256: serialized.contentHash, preparation,
    generator: { generatorType: "AI", generatorIdentity: "SYNTHETIC_GENERATOR" }, languageCode: "zh-Hans",
    sha256: hash, clock: () => "2026-11-13T00:00:00Z",
  };
  const fp01 = projectionFixture().input;
  const load = async (project: FingerprintImportProject): Promise<FingerprintPackageInput> =>
    project === "fp01" ? fp01 : fp02;
  return { fp01, fp02, load, fp02ArtifactKey: project.chapters[0]!.artifactKey };
}
