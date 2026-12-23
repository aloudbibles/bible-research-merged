import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseLegacyContentManifest } from "../../src/platform/aloudbibles/LegacyContentManifestParser.js";
import { initializeNodeSqlJs } from "./initializeNodeSqlJs.js";
import {
  createLibrary,
  installWork,
  manifest,
  sha256,
  validateOwnership,
  installedEntries,
  type SourcePackage,
} from "./mergedLibrary.js";

const CUVS_ROOT = "C:\\BibleResearch\\data\\CUVS Legacy Baseline v1";
const KJV_ROOT = "C:\\BibleResearch\\data\\KJV Legacy Baseline v1";
const ASSET_ROOT = resolve("local-output/b5-2-bundled-bible/assets/bible");
const REPORT_ROOT = resolve("local-output/b5-2-bundled-bible");

const EXPECTED = {
  CUVS: {
    databaseFileName: "CUVS.db",
    contentFileName: "CUVS.txt",
    manifestFileName: "CUVS.manifest.json",
    databaseBytes: 844800,
    databaseSha256: "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3",
    contentBytes: 3159350,
    contentSha256: "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3",
    manifestBytes: 278,
  },
  KJV: {
    databaseFileName: "KJV.db",
    contentFileName: "KJV.txt",
    manifestFileName: "KJV.manifest.json",
    databaseBytes: 866304,
    databaseSha256: "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873",
    contentBytes: 4106803,
    contentSha256: "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715",
    manifestBytes: 276,
  },
} as const;

function hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function loadSource(code: "CUVS" | "KJV"): Promise<{
  package: SourcePackage;
  databaseBytes: Uint8Array;
  contentBytes: Uint8Array;
  manifestBytes: Uint8Array;
  catalogEntry: { BookCount: number; ChapterCount: number; VerseCount: number; Code: string };
}> {
  const root = code === "CUVS" ? CUVS_ROOT : KJV_ROOT;
  const expected = EXPECTED[code];
  const [databaseBytes, contentBytes, manifestBytes, catalogBytes] = await Promise.all([
    readFile(join(root, expected.databaseFileName)),
    readFile(join(root, expected.contentFileName)),
    readFile(join(root, expected.manifestFileName)),
    readFile(join(root, "bibles.json")),
  ]);
  if (databaseBytes.length !== expected.databaseBytes ||
      hex(databaseBytes) !== expected.databaseSha256 ||
      contentBytes.length !== expected.contentBytes ||
      hex(contentBytes) !== expected.contentSha256 ||
      manifestBytes.length !== expected.manifestBytes) {
    throw new Error(`SOURCE_IDENTITY_MISMATCH:${code}`);
  }
  const parsed = parseLegacyContentManifest(manifestBytes);
  if (!parsed.valid) throw new Error(`MANIFEST_INVALID:${code}`);
  const identity = parsed.works.get(expected.contentFileName);
  if (!identity ||
      identity.fileName !== expected.contentFileName ||
      identity.byteLength !== contentBytes.length ||
      identity.sha256 !== hex(contentBytes)) {
    throw new Error(`MANIFEST_IDENTITY_MISMATCH:${code}`);
  }
  const catalogText = catalogBytes.toString("utf8").replace(/^\uFEFF/, "");
  const catalog = JSON.parse(catalogText) as readonly {
    Code: string;
    BookCount: number;
    ChapterCount: number;
    VerseCount: number;
  }[];
  const catalogEntry = catalog.find((entry) => entry.Code === code);
  if (!catalogEntry ||
      catalogEntry.BookCount !== 66 ||
      catalogEntry.ChapterCount !== 1189 ||
      (code === "CUVS" ? catalogEntry.VerseCount !== 31100 : catalogEntry.VerseCount !== 31102)) {
    throw new Error(`WORK_CATALOG_MISMATCH:${code}`);
  }
  return {
    package: {
      code,
      databaseBytes,
      contentBytes,
      databaseSha256: hex(databaseBytes),
      contentSha256: hex(contentBytes),
    },
    databaseBytes,
    contentBytes,
    manifestBytes,
    catalogEntry,
  };
}

async function validateDatabase(databaseBytes: Uint8Array, code: "CUVS" | "KJV", contentBytes: Uint8Array) {
  const sql = await initializeNodeSqlJs();
  const db = new sql.Database(databaseBytes);
  try {
    if (db.exec("PRAGMA quick_check")[0]?.values[0]?.[0] !== "ok") {
      throw new Error(`QUICK_CHECK_FAILED:${code}`);
    }
    if (db.exec("PRAGMA foreign_key_check").length) {
      throw new Error(`FOREIGN_KEY_CHECK_FAILED:${code}`);
    }
    const work = db.exec("SELECT code, bLength, length, bookCount, chapterCount, verseCount FROM works")[0]?.values;
    if (work?.length !== 1 ||
        work[0][0] !== code ||
        work[0][1] !== contentBytes.length ||
        work[0][3] !== 66 ||
        work[0][4] !== 1189 ||
        (code === "CUVS" ? work[0][5] !== 31100 : work[0][5] !== 31102)) {
      throw new Error(`SQLITE_WORK_MISMATCH:${code}`);
    }
  } finally {
    db.close();
  }
}

export async function buildBundledBibleCandidate(): Promise<void> {
  await initializeNodeSqlJs();
  const cuvs = await loadSource("CUVS");
  const kjv = await loadSource("KJV");
  await validateDatabase(cuvs.databaseBytes, "CUVS", cuvs.contentBytes);
  await validateDatabase(kjv.databaseBytes, "KJV", kjv.contentBytes);

  const cuvsRootEntries = await readdir(CUVS_ROOT);
  const kjvRootEntries = await readdir(KJV_ROOT);
  if (!cuvsRootEntries.includes("CUVS.db") || !cuvsRootEntries.includes("CUVS.txt") ||
      cuvsRootEntries.includes("JND.sqlite") || cuvsRootEntries.includes("JND.txt") ||
      cuvsRootEntries.includes("KJV.xlsx")) {
    throw new Error("CUVS_SOURCE_WHITELIST_FAILED");
  }
  if (!kjvRootEntries.includes("KJV.db") || !kjvRootEntries.includes("KJV.txt") ||
      !kjvRootEntries.includes("KJV.xlsx") ||
      kjvRootEntries.includes("JND.sqlite") || kjvRootEntries.includes("JND.txt")) {
    throw new Error("KJV_SOURCE_WHITELIST_FAILED");
  }

  const database = await createLibrary(cuvs.package);
  try {
    const cuvsInstall = installWork(database, cuvs.package);
    const kjvInstall = installWork(database, kjv.package);
    if (cuvsInstall.status !== "installed" || kjvInstall.status !== "installed") {
      throw new Error("MERGED_LIBRARY_INSTALL_FAILED");
    }
    validateOwnership(database);
    const databaseBytes = database.export();
    const comparison = new (await initializeNodeSqlJs()).Database(databaseBytes);
    let libraryManifestBytes: Uint8Array;
    try {
      validateOwnership(comparison);
      libraryManifestBytes = manifest(installedEntries(comparison));
    } finally {
      comparison.close();
    }
    const sql = await initializeNodeSqlJs();
    const reopened = new sql.Database(databaseBytes);
    try {
      validateOwnership(reopened);
      if (reopened.exec("PRAGMA quick_check")[0]?.values[0]?.[0] !== "ok" ||
          reopened.exec("PRAGMA foreign_key_check").length) {
        throw new Error("MERGED_LIBRARY_INTEGRITY_FAILED");
      }
      const works = reopened.exec("SELECT code, bookCount, chapterCount, verseCount FROM works ORDER BY code")[0]?.values;
      if (JSON.stringify(works) !== JSON.stringify([
        ["CUVS", 66, 1189, 31100],
        ["KJV", 66, 1189, 31102],
      ])) {
        throw new Error("MERGED_LIBRARY_WORK_COUNTS_FAILED");
      }
    } finally {
      reopened.close();
    }

    await mkdir(join(ASSET_ROOT, "CUVS"), { recursive: true });
    await mkdir(join(ASSET_ROOT, "KJV"), { recursive: true });
    await mkdir(join(ASSET_ROOT, "bundled"), { recursive: true });
    await writeFile(join(ASSET_ROOT, "CUVS", "CUVS.db"), cuvs.databaseBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "CUVS", "CUVS.txt"), cuvs.contentBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "CUVS", "CUVS.manifest.json"), cuvs.manifestBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "KJV", "KJV.db"), kjv.databaseBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "KJV", "KJV.txt"), kjv.contentBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "KJV", "KJV.manifest.json"), kjv.manifestBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "bundled", "bibles.sqlite"), databaseBytes, { flag: "w" });
    await writeFile(join(ASSET_ROOT, "bundled", "bibles.manifest.json"), libraryManifestBytes, { flag: "w" });

    const worksIndex = {
      CUVS: {
        databaseFileName: "CUVS.db",
        databaseUrl: "assets/bible/CUVS/CUVS.db",
        databaseByteLength: cuvs.databaseBytes.length,
        databaseSha256: hex(cuvs.databaseBytes),
        contentFileName: "CUVS.txt",
        contentUrl: "assets/bible/CUVS/CUVS.txt",
        contentByteLength: cuvs.contentBytes.length,
        contentSha256: hex(cuvs.contentBytes),
        manifestFileName: "CUVS.manifest.json",
        manifestUrl: "assets/bible/CUVS/CUVS.manifest.json",
        manifestByteLength: cuvs.manifestBytes.length,
        manifestSha256: hex(cuvs.manifestBytes),
      },
      KJV: {
        databaseFileName: "KJV.db",
        databaseUrl: "assets/bible/KJV/KJV.db",
        databaseByteLength: kjv.databaseBytes.length,
        databaseSha256: hex(kjv.databaseBytes),
        contentFileName: "KJV.txt",
        contentUrl: "assets/bible/KJV/KJV.txt",
        contentByteLength: kjv.contentBytes.length,
        contentSha256: hex(kjv.contentBytes),
        manifestFileName: "KJV.manifest.json",
        manifestUrl: "assets/bible/KJV/KJV.manifest.json",
        manifestByteLength: kjv.manifestBytes.length,
        manifestSha256: hex(kjv.manifestBytes),
      },
    };
    const index = {
      format: "BRMBundledBibleLibrary",
      version: 1,
      works: worksIndex,
      library: {
        databaseUrl: "assets/bible/bundled/bibles.sqlite",
        databaseByteLength: databaseBytes.length,
        databaseSha256: hex(databaseBytes),
        manifestUrl: "assets/bible/bundled/bibles.manifest.json",
        manifestByteLength: libraryManifestBytes.length,
        manifestSha256: hex(libraryManifestBytes),
      },
    };
    await writeFile(join(ASSET_ROOT, "bundled-library-index.json"),
      JSON.stringify(index, null, 2) + "\n", { encoding: "utf8", flag: "w" });
    await writeFile(join(REPORT_ROOT, "B5_2_B_BUILD_REPORT.json"),
      JSON.stringify({
        status: "PASS",
        cuvs: {
          databaseSize: cuvs.databaseBytes.length,
          databaseSha256: hex(cuvs.databaseBytes),
          contentSize: cuvs.contentBytes.length,
          contentSha256: hex(cuvs.contentBytes),
          workCount: worksIndex.CUVS ? 66 : 0,
        },
        kjv: {
          databaseSize: kjv.databaseBytes.length,
          databaseSha256: hex(kjv.databaseBytes),
          contentSize: kjv.contentBytes.length,
          contentSha256: hex(kjv.contentBytes),
          workCount: 66,
        },
        library: {
          databaseSize: databaseBytes.length,
          databaseSha256: hex(databaseBytes),
          manifestSize: libraryManifestBytes.length,
          manifestSha256: hex(libraryManifestBytes),
        },
        excluded: ["JND.sqlite", "JND.txt", "JND.manifest.json", "JND.source-quality.json", "JND.xlsx", "KJV.xlsx"],
      }, null, 2) + "\n", { encoding: "utf8", flag: "w" });
  } finally {
    database.close();
  }
}

if (process.argv[1]?.endsWith("buildBundledBibleCandidate.ts")) {
  await buildBundledBibleCandidate();
}
