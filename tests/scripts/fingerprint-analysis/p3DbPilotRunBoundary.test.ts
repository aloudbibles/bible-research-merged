import { mkdtemp, mkdir, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it } from "vitest";
import {
  readExistingP3RunInputs,
  resolveP3ModelResultFilePath,
} from "../../../scripts/fingerprint-analysis/p3DbPilot.js";
import {
  P3_HASH_FILE_NAME,
  P3_PROMPT_FILE_NAME,
  P3_BASE_INPUT_FILES,
} from "../../../scripts/fingerprint-analysis/p3DbPilotPrompt.js";

const temporaryRoots: string[] = [];
const outputFileNames = [
  "model-result.raw.json",
  "raw-model-response.txt",
  "result-validation.json",
  "run-metrics.json",
  "slice-c-database-proof.json",
];

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

async function createRunRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "p3-run-boundary-"));
  temporaryRoots.push(root);
  const input = join(root, "input");
  const output = join(root, "output");
  await mkdir(input);
  await mkdir(output);
  await writeFile(join(root, "database-proof.json"), "{}");
  for (const name of [...P3_BASE_INPUT_FILES, P3_HASH_FILE_NAME, P3_PROMPT_FILE_NAME]) {
    await writeFile(join(input, name), `input:${name}`);
  }
  await writeFile(join(root, "slice-b-acceptance.json"), "{}");
  await writeFile(join(root, "slice-c-acceptance.json"), "{}");
  for (const name of outputFileNames) await writeFile(join(output, name), `output:${name}`);
  return root;
}

it("accepts the Slice C root and reads model context only from input/", async () => {
  const root = await createRunRoot();
  const existing = await readExistingP3RunInputs(root, "result-validation");

  expect(Object.keys(existing.files).sort()).toEqual([
    ...P3_BASE_INPUT_FILES,
    P3_HASH_FILE_NAME,
    P3_PROMPT_FILE_NAME,
  ].sort());
  expect(existing.inputDirectoryEntries).toEqual(expect.arrayContaining([
    ...P3_BASE_INPUT_FILES,
    P3_HASH_FILE_NAME,
    P3_PROMPT_FILE_NAME,
  ]));
  expect((await readdir(join(root, "output"))).sort()).toEqual([...outputFileNames].sort());
});

it("does not require either optional acceptance file for Slice C validation", async () => {
  const root = await createRunRoot();
  await rm(join(root, "slice-b-acceptance.json"));
  await rm(join(root, "slice-c-acceptance.json"));

  await expect(readExistingP3RunInputs(root, "result-validation")).resolves.toBeDefined();
});

it("keeps prompt preparation strict about unexpected run-root entries", async () => {
  const root = await createRunRoot();
  await expect(readExistingP3RunInputs(root, "prompt-preparation"))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });
});

it("rejects unexpected files inside input/ during result validation", async () => {
  const root = await createRunRoot();
  await writeFile(join(root, "input", "unexpected.txt"), "not trusted model context");

  await expect(readExistingP3RunInputs(root, "result-validation"))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });
});

it("rejects result paths outside output/ and directory result paths", async () => {
  const root = await createRunRoot();
  await expect(resolveP3ModelResultFilePath(root, join(root, "database-proof.json")))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });
  await expect(resolveP3ModelResultFilePath(root, join(root, "output")))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });
});

it("rejects traversal segments and symlink result files", async () => {
  const root = await createRunRoot();
  const output = join(root, "output");
  await expect(resolveP3ModelResultFilePath(root, join(output, "..", "database-proof.json")))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });

  const target = join(output, "target.json");
  const link = join(output, "linked-result.json");
  try {
    await symlink(target, link, "file");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EPERM" || code === "EACCES" || code === "ENOSYS" || code === "ENOTSUP") return;
    throw error;
  }
  await writeFile(target, "{}");
  await expect(resolveP3ModelResultFilePath(root, link))
    .rejects.toMatchObject({ code: "INPUT_BOUNDARY_CONTAMINATION" });
});
