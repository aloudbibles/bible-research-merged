import type { PassageFingerprintStep } from "./fingerprint/getFingerprintsForPassage.js";
import type { StructureStepResearchResult } from "./reviewedThemeChain/resolveStructureStepResearch.js";

export type StepInsightSource =
  | {
      readonly kind: "LEGACY_FINGERPRINT";
      readonly step: PassageFingerprintStep;
    }
  | {
      readonly kind: "THEME_CHAIN_RESEARCH";
      readonly result: StructureStepResearchResult;
    }
  | {
      readonly kind: "L3_RELATIONSHIP_SEMANTIC";
      readonly status: "NOT_AVAILABLE";
      readonly reason: "PROVIDER_NOT_IMPLEMENTED";
    };

export function buildStepInsightSources(input: {
  readonly themeChainResult: StructureStepResearchResult | null;
  readonly fingerprintStep: PassageFingerprintStep | null;
}): readonly StepInsightSource[] {
  const sources: StepInsightSource[] = [];
  if (input.themeChainResult) {
    sources.push(Object.freeze({
      kind: "THEME_CHAIN_RESEARCH",
      result: input.themeChainResult,
    }));
  }
  if (input.fingerprintStep) {
    sources.push(Object.freeze({
      kind: "LEGACY_FINGERPRINT",
      step: input.fingerprintStep,
    }));
  }
  return Object.freeze(sources);
}
