import { beforeAll, describe, expect, it } from "vitest";
import {
  prepareFingerprintProject, type PreparedFingerprintProjectV1,
} from "../../../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import {
  validateWholeBiblePreparedImportIndex, wholeBiblePreparedIdentity, type WholeBiblePreparedImportIndexV1,
} from "../../../../src/core/fingerprint/preparation/wholeBiblePreparedImportIndex.js";
import { fixture, hash } from "./fixtureFactory.js";

describe("Synthetic whole-Bible index model (no publication)", () => {
  let base: Awaited<ReturnType<typeof fixture>>;
  let projects: PreparedFingerprintProjectV1[];
  let index: WholeBiblePreparedImportIndexV1;
  beforeAll(async () => {
    base = await fixture();
    projects = [];
    for (const input of base.inputs) projects.push(await prepareFingerprintProject(input));
    const first = projects[0]!;
    const payload: Omit<WholeBiblePreparedImportIndexV1, "wholeBibleIdentity"> = {
      format: "BRMWholeBiblePreparedImportIndex", version: 1, workCode: "CUVS",
      inventoryIdentity: first.sourceAuthority.inventoryIdentity,
      selectionContractIdentity: first.sourceAuthority.selectionContractIdentity,
      scriptureEvidenceIdentity: first.scriptureEvidenceIdentity,
      projects: projects.map(({ projectId, packageIdentity }) => ({ projectId, packageIdentity })),
      chapters: projects.flatMap((project) => project.chapters.map(({ bookCode, chapter }) => ({
        bookCode, chapter, projectId: project.projectId,
      }))),
      totals: { books: 66, chapters: 1189, steps: 1189 }, diagnostics: [],
    };
    index = { ...payload, wholeBibleIdentity: await wholeBiblePreparedIdentity(payload, hash) };
  }, 30000);
  const inputs = () => projects.map((project, i) => ({ project, input: base.inputs[i]! }));

  it("validates exact ordered synthetic ownership and complete package identities", async () => {
    await expect(validateWholeBiblePreparedImportIndex(index, inputs(), hash)).resolves.toBeUndefined();
  }, 30000);

  it.each([
    ["missing plus duplicate at unchanged total", (value: WholeBiblePreparedImportIndexV1) => ({
      ...value, chapters: [value.chapters[0], ...value.chapters.slice(0, -1)],
    })],
    ["chapter reorder", (value: WholeBiblePreparedImportIndexV1) => ({ ...value, chapters: [...value.chapters].reverse() })],
    ["package reorder", (value: WholeBiblePreparedImportIndexV1) => ({ ...value, projects: [...value.projects].reverse() })],
    ["incorrect owner", (value: WholeBiblePreparedImportIndexV1) => ({
      ...value, chapters: value.chapters.map((chapter, i) => i ? chapter : { ...chapter, projectId: "OTHER" }),
    })],
    ["same totals but stale identity", (value: WholeBiblePreparedImportIndexV1) => ({ ...value, wholeBibleIdentity: "0".repeat(64) })],
  ])("rejects %s", async (_name, mutate) => {
    await expect(validateWholeBiblePreparedImportIndex(mutate(index), inputs(), hash)).rejects.toThrow();
  }, 30000);

  it("rejects reordered package inputs, Work mismatch and stale packages", async () => {
    await expect(validateWholeBiblePreparedImportIndex(index, [...inputs()].reverse(), hash))
      .rejects.toThrow("CHAPTER_ORDER_MISMATCH");
    const conflicting = inputs();
    conflicting[0] = { ...conflicting[0]!, project: { ...projects[0]!, workCode: "OTHER" } };
    await expect(validateWholeBiblePreparedImportIndex(index, conflicting, hash))
      .rejects.toThrow("PREPARED_PACKAGE_WORK_CODE_CONFLICT");
    const stale = inputs();
    stale[0] = { ...stale[0]!, project: { ...projects[0]!, packageIdentity: "0".repeat(64) } };
    await expect(validateWholeBiblePreparedImportIndex(index, stale, hash)).rejects.toThrow("PREPARED_PACKAGE_STALE");
  }, 30000);
});
