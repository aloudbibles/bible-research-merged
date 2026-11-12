import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CANONICAL_BOOKS } from "../../../../src/core/scripture/standardBookStructure.js";
import { deterministicJson } from "../../../../src/core/fingerprint/import/deterministicJson.js";
import { buildWholeBibleFingerprintInventory } from "../../../../src/core/fingerprint/inventory/buildWholeBibleFingerprintInventory.js";
import { validateWholeBibleFingerprintInventory } from "../../../../src/core/fingerprint/inventory/validateWholeBibleFingerprintInventory.js";
import {
  INVENTORY_PROJECTS, type InventoryProjectInput,
} from "../../../../src/core/fingerprint/inventory/fingerprintInventoryTypes.js";
import { syntheticInputs } from "../import/fixtureFactory.js";

const encode = (text: string) => new TextEncoder().encode(text);
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function fixture(): InventoryProjectInput[] {
  const base = syntheticInputs();
  const bounds = [[1, 3], [4, 5], [6, 17], [18, 22], [23, 39], [40, 66]] as const;
  return INVENTORY_PROJECTS.map((projectId, index) => {
    const [first, last] = bounds[index]!;
    const text = CANONICAL_BOOKS.filter((book) => book.bookNumber >= first && book.bookNumber <= last)
      .flatMap((book) => Array.from({ length: book.chapterCount }, (_, i) => [
        `PASSAGE: ${book.title} ${i + 1}`,
        "STATUS: COMPLETED",
        "SUMMARY: Synthetic summary",
        "S01",
        "sourceSummary: Synthetic observation<br>continued",
        "BOUNDED_FIDELITY_CHECK: PASS",
      ].join("\n"))).join("\n");
    const bytes = encode(text);
    return {
      projectId, exists: true, artifactsDirectoryExists: true,
      artifacts: [{ fileName: index === 0 ? "synthetic.txt" : `project-${index}.txt`, bytes }],
      manifestBytes: index === 0 ? encode(JSON.stringify({
        ...base.manifest, sources: [{ ...base.manifest.sources[0]!, sha256: sha256(bytes) }],
      })) : null,
    };
  });
}

function changeText(projects: InventoryProjectInput[], index: number, transform: (text: string) => string): void {
  const project = projects[index]!;
  projects[index] = {
    ...project, artifacts: project.artifacts.map((file) => ({
      ...file, bytes: encode(transform(new TextDecoder().decode(file.bytes))),
    })),
  };
}

async function evaluate(projects = fixture()) {
  const inventory = await buildWholeBibleFingerprintInventory({ projects, sha256 });
  return { inventory, validation: validateWholeBibleFingerprintInventory(inventory) };
}

describe("Whole-Bible fingerprint inventory", () => {
  it("proves six projects and complete ordered body identity, without semantic QC requirements", async () => {
    const { inventory, validation } = await evaluate();
    expect(validation.status).toBe("PASS");
    expect(validation.orderedIdentityEquality).toBe(true);
    expect(validation.summary).toMatchObject({
      PROJECTS_FOUND: 6, BOOKS_SELECTED: 66, CHAPTERS_SELECTED: 1189, UNIQUE_CHAPTERS: 1189,
      FIRST_PASSAGE: "Gen.1", LAST_PASSAGE: "Rev.22", TOTAL_STEPS: 1189,
      MISSING_CHAPTERS: 0, CROSS_PROJECT_OVERLAPS: 0, INVALID_STEP_SEQUENCES: 0,
    });
    expect(inventory.chapters[0]?.workCodeSource).toBe("MANIFEST");
    expect(inventory.chapters.at(-1)?.workCodeSource).toBe("DEFAULT");
    expect(inventory.artifacts.every((file) => sha256(
      fixture().find((project) => project.projectId === file.projectId)!.artifacts[0]!.bytes,
    ) === file.sha256)).toBe(true);
  });

  it("selects FP01 only through multiple manifest ranges, never the entire selected files", async () => {
    const projects = fixture();
    const project = projects[0]!;
    const base = syntheticInputs().manifest;
    const bytes = project.artifacts[0]!.bytes;
    const sources = [
      { ...base.sources[0]!, sourceId: "first", path: "artifacts/a.txt",
        sha256: sha256(bytes), include: [{ bookCode: "Gen", startChapter: 1, endChapter: 10 }] },
      { ...base.sources[0]!, sourceId: "rest", path: "artifacts/b.txt", sha256: sha256(bytes),
        include: [{ bookCode: "Gen", startChapter: 11, endChapter: 50 }, ...base.sources[0]!.include.slice(1)] },
    ];
    projects[0] = {
      ...project, artifacts: [
        { fileName: "b.txt", bytes }, { fileName: "unselected.txt", bytes }, { fileName: "a.txt", bytes },
      ], manifestBytes: encode(JSON.stringify({ ...base, sources })),
    };
    const { inventory, validation } = await evaluate(projects);
    expect(validation.status).toBe("PASS");
    expect(inventory.artifacts.filter((file) => file.selected)).toHaveLength(7);
    expect(inventory.chapters.filter((chapter) => chapter.projectId === project.projectId)).toHaveLength(117);
    expect(inventory.chapters[9]?.sourceFile).toBe("a.txt");
    expect(inventory.chapters[10]?.sourceFile).toBe("b.txt");
    expect(inventory.chapters.some((chapter) => chapter.sourceFile === "unselected.txt")).toBe(false);
  });

  it.each([
    ["missing project", "MISSING_PROJECT", (p: InventoryProjectInput[]) => { p.splice(2, 1); }],
    ["missing artifact directory", "MISSING_ARTIFACT_DIRECTORY", (p: InventoryProjectInput[]) => {
      p[2] = { ...p[2]!, artifactsDirectoryExists: false, artifacts: [] };
    }],
    ["zero artifacts", "MISSING_PROJECT_ARTIFACT", (p: InventoryProjectInput[]) => {
      p[2] = { ...p[2]!, artifacts: [] };
    }],
    ["multiple artifacts", "AMBIGUOUS_PROJECT_ARTIFACT_SELECTION", (p: InventoryProjectInput[]) => {
      p[2] = { ...p[2]!, artifacts: [...p[2]!.artifacts, { ...p[2]!.artifacts[0]!, fileName: "FINAL.txt" }] };
    }],
    ["missing manifest", "SOURCE_SELECTION_MANIFEST_MISSING", (p: InventoryProjectInput[]) => {
      p[0] = { ...p[0]!, manifestBytes: null };
    }],
    ["invalid manifest", "SOURCE_SELECTION_MANIFEST_INVALID", (p: InventoryProjectInput[]) => {
      p[0] = { ...p[0]!, manifestBytes: encode("{") };
    }],
    ["missing selected source", "SELECTED_SOURCE_MISSING", (p: InventoryProjectInput[]) => {
      p[0] = { ...p[0]!, artifacts: [] };
    }],
    ["source hash mismatch", "SOURCE_HASH_MISMATCH", (p: InventoryProjectInput[]) => {
      changeText(p, 0, (text) => `${text}\n`);
    }],
    ["missing chapter", "CHAPTER_MISSING", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.slice(0, text.lastIndexOf("PASSAGE: Revelation 22")));
    }],
    ["duplicate chapter and missing chapter with unchanged total", "CHAPTER_DUPLICATE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("PASSAGE: Revelation 22", "PASSAGE: Revelation 21"));
    }],
    ["cross-project overlap", "CROSS_PROJECT_OVERLAP", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("PASSAGE: Revelation 22", "PASSAGE: Numbers 1"));
    }],
    ["unknown book", "UNKNOWN_BOOK_CODE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("PASSAGE: Revelation 22", "PASSAGE: Unknown 22"));
    }],
    ["out of range", "CHAPTER_OUT_OF_RANGE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("PASSAGE: Revelation 22", "PASSAGE: Revelation 23"));
    }],
    ["malformed PASSAGE", "PASSAGE_PARSE_FAILURE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("PASSAGE: Revelation 22", "PASSAGE: Revelation 22-23"));
    }],
    ["non-CUVS", "NON_CUVS_SELECTED_ARTIFACT", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => `WorkCode: OTHER\n${text}`);
    }],
    ["WorkCode conflict", "WORK_CODE_CONFLICT", (p: InventoryProjectInput[]) => {
      changeText(p, 0, (text) => `WORK_CODE: OTHER\n${text}`);
    }],
    ["invalid STATUS", "INVALID_SELECTED_CHAPTER_STATUS", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("STATUS: COMPLETED", "STATUS: INPUT_UNAVAILABLE"));
    }],
    ["duplicate STATUS", "INVALID_SELECTED_CHAPTER_STATUS", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("STATUS: COMPLETED", "STATUS: COMPLETED\nSTATUS: FAILED"));
    }],
    ["missing S01", "INVALID_STEP_SEQUENCE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("S01", "S02"));
    }],
    ["duplicate Step", "INVALID_STEP_SEQUENCE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("S01", "S01\nS01"));
    }],
    ["noncontiguous Step", "INVALID_STEP_SEQUENCE", (p: InventoryProjectInput[]) => {
      changeText(p, 5, (text) => text.replace("S01", "S01\nS03"));
    }],
  ])("fails closed for %s", async (_name, code, mutate) => {
    const projects = fixture();
    mutate(projects);
    const { validation } = await evaluate(projects);
    expect(validation.status).toBe("FAIL");
    expect(validation.diagnostics.map((entry) => entry.code)).toContain(code);
    if (code === "CHAPTER_DUPLICATE") {
      expect(validation.summary).toMatchObject({
        CHAPTERS_SELECTED: 1189, UNIQUE_CHAPTERS: 1188, MISSING_CHAPTERS: 1,
      });
    }
  });

  it("rejects manifest overlaps, gaps and selections outside artifacts", async () => {
    for (const kind of ["overlap", "gap", "outside"]) {
      const projects = fixture();
      const base = syntheticInputs().manifest;
      const source = { ...base.sources[0]!, sha256: sha256(projects[0]!.artifacts[0]!.bytes) };
      const include = kind === "gap" ? source.include.slice(1) : source.include;
      const sources = kind === "overlap"
        ? [source, { ...source, sourceId: "duplicate", path: "artifacts/second.txt" }]
        : [{ ...source, include, path: kind === "outside" ? "audit/synthetic.txt" : source.path }];
      projects[0] = { ...projects[0]!, manifestBytes: encode(JSON.stringify({ ...base, sources })) };
      expect((await evaluate(projects)).validation.diagnostics.map((entry) => entry.code))
        .toContain("SOURCE_SELECTION_MANIFEST_INVALID");
    }
  });

  it("accepts explicit CUVS and catalog-equivalent Song of Songs without changing canonical identity", async () => {
    const projects = fixture();
    changeText(projects, 3, (text) => `WorkCode: CUVS\n${text.replaceAll("Song of Solomon", "Song of Songs")}`);
    const { inventory, validation } = await evaluate(projects);
    expect(validation.status).toBe("PASS");
    expect(inventory.chapters.find((chapter) => chapter.bookCode === "Song")?.workCodeSource).toBe("ARTIFACT");
  });

  it.each([
    "WORK_CODE: CUVS", "WORK_CODE : CUVS", "WORK CODE: CUVS", "Work Code: CUVS",
    "**WORK_CODE:** CUVS", "**WORK\\_CODE:** CUVS", "workcode:\t CUVS \t",
    "*Work Code:* CUVS", "**WORK_CODE**: CUVS",
  ])("accepts artifact-header WorkCode syntax %s without defaulting", async (declaration) => {
    const projects = fixture();
    changeText(projects, 5, (text) => `${declaration}\n${text}`);
    const { inventory, validation } = await evaluate(projects);
    expect(validation.status).toBe("PASS");
    expect(inventory.artifacts.at(-1)).toMatchObject({ workCode: "CUVS", workCodeSource: "ARTIFACT" });
    expect(inventory.chapters.at(-1)).toMatchObject({ workCode: "CUVS", workCodeSource: "ARTIFACT" });
  });

  it.each([
    ["WORK_CODE: OTHER", "OTHER"], ["WORK_CODE : OTHER", "OTHER"],
    ["**WORK\\_CODE:** OTHER", "OTHER"], ["Work Code: KJV", "KJV"], ["WORK_CODE: ESV", "ESV"],
    ["WORK_CODE: cuvs", "cuvs"],
  ])("rejects selected explicit WorkCode %s without changing its identity", async (declaration, workCode) => {
    const projects = fixture();
    changeText(projects, 5, (text) => `${declaration}\n${text}`);
    const { inventory, validation } = await evaluate(projects);
    expect(inventory.artifacts.at(-1)).toMatchObject({ workCode, workCodeSource: "ARTIFACT" });
    expect(inventory.chapters.at(-1)).toMatchObject({ workCode, workCodeSource: "ARTIFACT" });
    expect(validation.summary.NON_CUVS_SELECTED_ARTIFACTS).toBe(1);
    expect(validation.status).toBe("FAIL");
  });

  it("rejects manifest/artifact WorkCode conflict even when the manifest still supplies CUVS", async () => {
    const projects = fixture();
    changeText(projects, 0, (text) => `**WORK\\_CODE:** OTHER\n${text}`);
    const base = syntheticInputs().manifest;
    projects[0] = { ...projects[0]!, manifestBytes: encode(JSON.stringify({
      ...base, sources: [{ ...base.sources[0]!, sha256: sha256(projects[0]!.artifacts[0]!.bytes) }],
    })) };
    const { inventory, validation } = await evaluate(projects);
    expect(inventory.artifacts[0]).toMatchObject({ workCode: "CUVS", workCodeSource: "MANIFEST" });
    expect(validation.orderedIdentityEquality).toBe(true);
    expect(validation.summary).toMatchObject({
      WORK_CODE_CONFLICTS: 1, NON_CUVS_SELECTED_ARTIFACTS: 1, SOURCE_HASH_FAILURES: 0,
    });
    expect(validation.status).toBe("FAIL");
  });

  it.each(["WORK_CODE:\n", "WORK_CODE = CUVS\n", "**WORK\\_CODE: CUVS\n"])(
    "fails closed for a recognizable invalid WorkCode declaration %s", async (declaration) => {
      const projects = fixture();
      changeText(projects, 5, (text) => `${declaration}${text}`);
      const { inventory, validation } = await evaluate(projects);
      expect(validation.status).toBe("FAIL");
      expect(validation.diagnostics.map((entry) => entry.code)).toContain("WORK_CODE_DECLARATION_INVALID");
      expect(inventory.artifacts.at(-1)?.workCodeSource).not.toBe("DEFAULT");
    },
  );

  it("rejects identical repeated artifact WorkCode declarations", async () => {
    const projects = fixture();
    changeText(projects, 5, (text) => `WORK_CODE: CUVS\n**WORK\\_CODE:** CUVS\n${text}`);
    const { validation } = await evaluate(projects);
    expect(validation.status).toBe("FAIL");
    expect(validation.diagnostics.map((entry) => entry.code)).toContain("WORK_CODE_DECLARATION_DUPLICATE");
  });

  it.each(["STATUS: COMPLETED", "S01"])(
    "rejects chapter/Step WorkCode after %s without making it artifact-global", async (marker) => {
      const projects = fixture();
      changeText(projects, 5, (text) => text.replace(marker, `${marker}\nWORK_CODE: OTHER`));
      const { inventory, validation } = await evaluate(projects);
      expect(validation.status).toBe("FAIL");
      expect(validation.orderedIdentityEquality).toBe(true);
      expect(validation.diagnostics.map((entry) => entry.code)).toContain("WORK_CODE_DECLARATION_MISPLACED");
      expect(inventory.artifacts.at(-1)).toMatchObject({ workCode: "CUVS", workCodeSource: "DEFAULT" });
    },
  );

  it.each(["STATUS: COMPLETED", "STATUS : COMPLETED", "**STATUS:** COMPLETED"])(
    "accepts exactly one chapter-header %s", async (declaration) => {
      const projects = fixture();
      changeText(projects, 5, (text) => text.replace("STATUS: COMPLETED", declaration));
      const { validation } = await evaluate(projects);
      expect(validation.summary.INVALID_SELECTED_CHAPTER_STATUSES).toBe(0);
      expect(validation.status).toBe("PASS");
    },
  );

  it.each([
    ["missing", (text: string) => text.replace("STATUS: COMPLETED\n", "")],
    ["invalid", (text: string) => text.replace("STATUS: COMPLETED", "STATUS: FAILED")],
    ["duplicate header", (text: string) => text.replace("STATUS: COMPLETED", "STATUS: COMPLETED\nSTATUS: COMPLETED")],
    ["header plus Step STATUS", (text: string) => text.replace("S01", "S01\nSTATUS: FAILED")],
    ["STATUS only in Step", (text: string) => text.replace("STATUS: COMPLETED\n", "").replace("S01", "S01\nSTATUS: COMPLETED")],
    ["STATUS after S02", (text: string) => text.replace("S01", "S01\nS02\nSTATUS : FAILED")],
    ["malformed", (text: string) => text.replace("STATUS: COMPLETED", "STATUS = COMPLETED")],
    ["malformed duplicate inside Step", (text: string) => text.replace("S01", "S01\n**STATUS: FAILED")],
  ])("rejects %s even with complete ordered chapter identities", async (_name, transform) => {
    const projects = fixture();
    changeText(projects, 5, transform);
    const { validation } = await evaluate(projects);
    expect(validation.orderedIdentityEquality).toBe(true);
    expect(validation.summary.INVALID_SELECTED_CHAPTER_STATUSES).toBe(1);
    expect(validation.diagnostics).toContainEqual(expect.objectContaining({
      code: "INVALID_SELECTED_CHAPTER_STATUS", passageKey: "CUVS:Matt:1",
    }));
    expect(validation.status).toBe("FAIL");
  });

  it("counts affected unique chapter identities rather than repeated fields or chapter records", async () => {
    for (const duplicateIdentity of [false, true]) {
      const projects = fixture();
      changeText(projects, 5, (text) => {
        const start = text.lastIndexOf("PASSAGE: Revelation 21");
        return text.slice(0, start) + text.slice(start)
          .replace("PASSAGE: Revelation 22", duplicateIdentity ? "PASSAGE: Revelation 21" : "PASSAGE: Revelation 22")
          .replaceAll("STATUS: COMPLETED", "STATUS: FAILED\nSTATUS: FAILED");
      });
      const { validation } = await evaluate(projects);
      expect(validation.summary.INVALID_SELECTED_CHAPTER_STATUSES).toBe(duplicateIdentity ? 1 : 2);
      expect(validation.status).toBe("FAIL");
    }
  });

  it("does not let footer STATUS satisfy a missing final chapter-header declaration", async () => {
    const projects = fixture();
    changeText(projects, 5, (text) => {
      const start = text.lastIndexOf("PASSAGE: Revelation 22");
      return text.slice(0, start) + text.slice(start).replace("STATUS: COMPLETED\n", "") +
        "\nGENERATOR FOOTER\nSTATUS: COMPLETED\nPROVISIONING_STATUS: COMPLETED";
    });
    const { validation } = await evaluate(projects);
    expect(validation.orderedIdentityEquality).toBe(true);
    expect(validation.summary.INVALID_SELECTED_CHAPTER_STATUSES).toBe(1);
    expect(validation.status).toBe("FAIL");
  });

  it("matches only STATUS, not footer PROVISIONING_STATUS or SEMANTIC_QC_STATUS", async () => {
    const projects = fixture();
    changeText(projects, 5, (text) => `${text}\nPROVISIONING_STATUS: COMPLETED\nSEMANTIC_QC_STATUS: FAILED`);
    const { validation } = await evaluate(projects);
    expect(validation.summary.INVALID_SELECTED_CHAPTER_STATUSES).toBe(0);
    expect(validation.status).toBe("PASS");
  });

  it("reports filename mismatch but never fills a missing final chapter", async () => {
    const projects = fixture();
    projects[5] = { ...projects[5]!, artifacts: [{
      ...projects[5]!.artifacts[0]!, fileName: "FP-PROVISIONING-06-GROK-GENERATION-MAT001-REV022-V05R.txt",
    }] };
    changeText(projects, 5, (text) => text.slice(0, text.lastIndexOf("PASSAGE: Revelation 22")));
    const { validation } = await evaluate(projects);
    expect(validation.status).toBe("FAIL");
    expect(validation.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "FILENAME_SCOPE_MISMATCH", severity: "WARNING" }),
      expect.objectContaining({ code: "CHAPTER_MISSING", passageKey: "CUVS:Rev:22" }),
    ]));
  });

  it.each(["RUN SUMMARY", "BATCH RUN SUMMARY", "FINAL GATE (computed by script)", "FINAL MECHANICAL GATE", "GENERATOR FOOTER"])(
    "keeps raw hash distinct from BOM/CRLF line views and excludes %s", async (footer) => {
    const projects = fixture();
    changeText(projects, 5, (text) => `\uFEFF${text.replaceAll("\n", "\r\n")}\r\n${footer}\r\nS99\r\nPASSAGE: Unknown 99\r\nEND OF GENERATOR ARTIFACT`);
    const { inventory, validation } = await evaluate(projects);
    expect(validation.status).toBe("PASS");
    const last = inventory.chapters.at(-1)!;
    expect(last.sourceSha256).toBe(sha256(projects[5]!.artifacts[0]!.bytes));
    expect(last.stepCount).toBe(1);
    expect(last.sourceChapterLineEnd - last.sourceChapterLineStart).toBe(5);
  });

  it("rejects manifest non-CUVS and duplicate or empty explicit WorkCode declarations", async () => {
    const projects = fixture();
    const base = syntheticInputs().manifest;
    projects[0] = { ...projects[0]!, manifestBytes: encode(JSON.stringify({
      ...base, scriptureWitness: { ...base.scriptureWitness, workCode: "OTHER" },
      sources: [{ ...base.sources[0]!, sha256: sha256(projects[0]!.artifacts[0]!.bytes) }],
    })) };
    expect((await evaluate(projects)).validation.summary.NON_CUVS_SELECTED_ARTIFACTS).toBe(1);
    for (const [declaration, code] of [
      ["WORK_CODE:\n", "WORK_CODE_DECLARATION_INVALID"],
      ["WorkCode: CUVS\nWORK_CODE: OTHER\n", "WORK_CODE_CONFLICT"],
    ]) {
      const inputs = fixture();
      changeText(inputs, 5, (text) => `${declaration}${text}`);
      const { validation } = await evaluate(inputs);
      expect(validation.status).toBe("FAIL");
      expect(validation.diagnostics.map((entry) => entry.code)).toContain(code);
    }
  });

  it("produces byte-identical JSON despite shuffled project, artifact and manifest source enumeration", async () => {
    const projects = fixture();
    const first = await evaluate(projects);
    const second = await evaluate([...projects].reverse().map((project) => ({
      ...project, artifacts: [...project.artifacts].reverse(),
    })));
    expect(deterministicJson(second)).toBe(deterministicJson(first));
  });
});
