import { describe, expect, it } from "vitest";
import { buildStepInsightSources } from "../../src/application/stepInsightSource.js";

describe("StepInsightSource presentation contract", () => {
  it("keeps separate Theme Chain and legacy Fingerprint sources", () => {
    const sources = buildStepInsightSources({
      themeChainResult: {
        kind: "FINGERPRINT_FALLBACK",
        reason: "NO_SAFE_THEME_CHAIN_STEP",
        revision: null,
      },
      fingerprintStep: {
        stepId: "step-1",
        stepLabel: "Step",
        stepOrder: 1,
        sourceRange: "Luke 1:1-1",
        sourceSummary: "Summary",
        actorObservation: null,
        actionObservation: null,
        targetObservation: null,
        resultingStateObservation: null,
        relationOrderObservation: null,
        uncertainty: null,
        resolutions: [],
      },
    });

    expect(sources.map((source) => source.kind)).toEqual([
      "THEME_CHAIN_RESEARCH",
      "LEGACY_FINGERPRINT",
    ]);
  });

  it("returns no placeholder source for missing data", () => {
    expect(buildStepInsightSources({
      themeChainResult: null,
      fingerprintStep: null,
    })).toEqual([]);
  });
});
