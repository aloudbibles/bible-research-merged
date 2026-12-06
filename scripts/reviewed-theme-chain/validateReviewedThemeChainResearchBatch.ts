/// <reference types="node" />
import { resolve } from "node:path";
import { validateReviewedThemeChainResearchBatchTemporarily } from "./importReviewedThemeChainWorkbook.js";

function parseInput(arguments_: readonly string[]): string {
  for (let index = 0; index < arguments_.length; index += 1) {
    if (arguments_[index] === "--" || arguments_[index] === "validate") continue;
    if (arguments_[index] === "--input") {
      const input = arguments_[index + 1];
      if (!input) throw new Error("--input requires a value.");
      return resolve(input);
    }
    if (!arguments_[index].startsWith("--")) {
      return resolve(arguments_[index]);
    }
  }
  throw new Error("--input is required.");
}

if (process.argv[1]) {
  const input = parseInput(process.argv.slice(2));
  const result = await validateReviewedThemeChainResearchBatchTemporarily(input);
  console.log(JSON.stringify({
    status: "PASS",
    datasetCode: result.model.dataset.datasetCode,
    revisionId: result.model.revision.revisionId,
    chapterCount: result.model.chapters.length,
    stepCount: result.model.chapters.reduce((count, chapter) => count + chapter.steps.length, 0),
    contentHash: result.model.revision.contentHash,
    sqliteSha256: result.sqliteSha256,
    deterministicRerun: result.deterministicRerun,
    counts: result.counts,
    deferredTransitionIds: result.deferredTransitionIds,
  }, null, 2));
}
