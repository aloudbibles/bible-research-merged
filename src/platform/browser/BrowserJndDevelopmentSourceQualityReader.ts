import type {
  JndDevelopmentSourceQuality,
  JndDevelopmentSourceQualityReader,
} from "../../core/repository/JndDevelopmentSourceQuality.js";

export class BrowserJndDevelopmentSourceQualityReader
implements JndDevelopmentSourceQualityReader {
  private readonly request: typeof fetch;

  constructor(request: typeof fetch = fetch) {
    this.request = request.bind(globalThis);
  }

  async read(): Promise<JndDevelopmentSourceQuality> {
    const response = await this.request(
      "/__brm_dev_bible/source-quality.json",
      { cache: "no-store" },
    );
    if (!response.ok) throw new Error("JND source quality is unavailable.");
    const value = await response.json() as {
      readonly format?: unknown;
      readonly version?: unknown;
      readonly workCode?: unknown;
      readonly status?: unknown;
      readonly productEligible?: unknown;
      readonly developmentDisplayEligible?: unknown;
      readonly issues?: readonly unknown[];
    };
    if (
      value.format !== "BibleResearchScriptureSourceQuality" ||
      value.version !== 1 ||
      value.workCode !== "JND" ||
      value.status !== "QUARANTINED_FOR_REVIEW" ||
      value.productEligible !== false ||
      value.developmentDisplayEligible !== true ||
      !Array.isArray(value.issues) ||
      value.issues.some((issue) =>
        typeof issue !== "object" ||
        issue === null ||
        !("kind" in issue) ||
        issue.kind !== "EMPTY_VERSE",
      )
    ) {
      throw new Error("JND source quality identity mismatch.");
    }
    return Object.freeze({
      status: "QUARANTINED_FOR_REVIEW",
      productEligible: false,
      developmentDisplayEligible: true,
      issueCount: value.issues.length,
    });
  }
}
