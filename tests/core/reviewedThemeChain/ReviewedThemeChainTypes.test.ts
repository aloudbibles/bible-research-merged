import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("orientation-neutral Reviewed Theme Chain Core", () => {
  it("contains no persistent left/right member terminology", async () => {
    const files = [
      "src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts",
      "src/core/reviewedThemeChain/ReviewedThemeChainErrors.ts",
    ];
    for (const file of files) {
      const source = await readFile(resolve(file), "utf8");
      expect(source).not.toMatch(/\bleft(?:Member|Observation|Content)?\b|\bright(?:Member|Observation|Content)?\b/u);
    }
  });

  it("keeps memberId/memberKey/memberContent as the public member model", async () => {
    const source = await readFile(resolve("src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts"), "utf8");
    expect(source).toContain("memberId");
    expect(source).toContain("memberKey");
    expect(source).toContain("memberContent");
  });
});
