/// <reference types="node" />
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export const JOHN46_CANDIDATE_PACKAGE_ID = "brm.analysis.cuvs.john.4-6";

export async function assertNoJohn46ProductionRegistration(
  productionSourceRoot: string,
): Promise<void> {
  const textFiles: { readonly path: string; readonly text: string }[] = [];
  const visit = async (directory: string): Promise<void> => {
    let entries: readonly import("node:fs").Dirent[];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(path);
      } else if (/\.(?:ts|tsx|js|jsx|json)$/u.test(entry.name)) {
        try {
          textFiles.push({ path, text: await readFile(path, "utf8") });
        } catch {
          // Production-root scan reports reachable source files; unreadable files are not accepted source.
        }
      }
    }
  };
  await visit(productionSourceRoot);

  for (const file of textFiles) {
    const compact = file.text.replace(/\s+/gu, "");
    if (
      file.text.includes(JOHN46_CANDIDATE_PACKAGE_ID) ||
      file.text.includes("john-4-6-l3-candidate") ||
      /john-[456]\.l2\.candidate\.json/u.test(file.text)
    ) {
      throw new Error(`JOHN_4_6_CANDIDATE_PRODUCTION_EXPOSURE_VIOLATION: ${file.path}`);
    }
  }
}
