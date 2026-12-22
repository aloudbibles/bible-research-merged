import { createHash } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

const ROOT = resolve("dist-bible-bundled-candidate");
const forbiddenName = /(JND|\.xlsx$|C:\\BibleResearch|C:\/BibleResearch)/i;

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function walk(directory: string): Promise<string[]> {
  const result: string[] = [];
  for (const entry of await readdir(directory)) {
    const path = join(directory, entry);
    const info = await stat(path);
    if (info.isDirectory()) result.push(...await walk(path));
    else result.push(path);
  }
  return result.sort();
}

export async function auditBundledBibleCandidate(): Promise<void> {
  const files = await walk(ROOT);
  const forbidden = files.filter((file) => forbiddenName.test(file));
  if (forbidden.length) throw new Error(`FORBIDDEN_BUNDLED_RESOURCE:${forbidden.join(",")}`);
  for (const file of files) {
    if (!/\.(js|html|json|txt|css)$/.test(file)) continue;
    const bytes = await readFile(file);
    const text = bytes.toString("utf8");
    if (/C:\\BibleResearch|C:\/BibleResearch/i.test(text)) {
      throw new Error(`FORBIDDEN_BROWSER_TEXT:${file}`);
    }
  }
  const indexBytes = await readFile(join(ROOT, "assets/bible/bundled-library-index.json"));
  const index = JSON.parse(indexBytes.toString("utf8")) as {
    format: string;
    version: number;
    works: Record<string, unknown>;
  };
  if (index.format !== "BRMBundledBibleLibrary" ||
      index.version !== 1 ||
      JSON.stringify(Object.keys(index.works).sort()) !== JSON.stringify(["CUVS", "KJV"])) {
    throw new Error("BUNDLED_INDEX_INVALID");
  }
  const cuvsDb = await readFile(join(ROOT, "assets/bible/CUVS/CUVS.db"));
  const cuvsTxt = await readFile(join(ROOT, "assets/bible/CUVS/CUVS.txt"));
  const kjvDb = await readFile(join(ROOT, "assets/bible/KJV/KJV.db"));
  const kjvTxt = await readFile(join(ROOT, "assets/bible/KJV/KJV.txt"));
  const cuvsDbHash = sha256(cuvsDb);
  const cuvsTxtHash = sha256(cuvsTxt);
  const kjvDbHash = sha256(kjvDb);
  const kjvTxtHash = sha256(kjvTxt);
  if (cuvsDb.length !== 844800 || cuvsDbHash !== "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3" ||
      cuvsTxt.length !== 3159350 || cuvsTxtHash !== "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3" ||
      kjvDb.length !== 866304 || kjvDbHash !== "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873" ||
      kjvTxt.length !== 4106803 || kjvTxtHash !== "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715") {
    throw new Error("BUNDLED_RESOURCE_HASH_MISMATCH");
  }
  const report = {
    status: "PASS",
    fileCount: files.length,
    cuvsDb: { byteLength: cuvsDb.length, sha256: cuvsDbHash },
    cuvsTxt: { byteLength: cuvsTxt.length, sha256: cuvsTxtHash },
    kjvDb: { byteLength: kjvDb.length, sha256: kjvDbHash },
    kjvTxt: { byteLength: kjvTxt.length, sha256: kjvTxtHash },
  };
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[1]?.endsWith("auditBundledBibleCandidate.ts")) {
  await auditBundledBibleCandidate();
}
