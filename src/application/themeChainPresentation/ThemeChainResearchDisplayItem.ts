import type {
  ThemeChainFieldProvenance,
  ThemeChainResearchCandidatePresentation,
  ThemeChainScriptureGroupPresentation,
  ThemeChainStepPresentation,
  ThemeChainStructuredContent,
} from "./ThemeChainPresentationModel.js";

export interface ThemeChainResearchDisplayItem {
  readonly id: string;
  readonly kind: "step" | "candidate";
  readonly number: string;
  readonly title: string;
  readonly scriptureSummary: string | null;
  readonly scriptureAObservation: string | null;
  readonly scriptureBObservation: string | null;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly observations: readonly string[];
  readonly evidenceStrength: string | null;
  readonly evidenceNature: string | null;
  readonly researchStatus: string;
  readonly counterevidence: readonly string[];
  readonly limitations: readonly string[];
  readonly provenance: ThemeChainFieldProvenance;
  readonly source:
    | { readonly kind: "step"; readonly step: ThemeChainStepPresentation }
    | { readonly kind: "candidate"; readonly candidate: ThemeChainResearchCandidatePresentation };
}

function flattenStructuredContent(content: ThemeChainStructuredContent): readonly string[] {
  if (content.kind === "paragraphs") return content.paragraphs;
  if (content.kind === "items") return content.items;
  return content.items.map((item) => `${item.label}：${item.value}`);
}

function candidateFields(candidate: ThemeChainResearchCandidatePresentation) {
  const extension = candidate.extensionJson && typeof candidate.extensionJson === "object"
    ? candidate.extensionJson as Record<string, unknown>
    : null;
  const rawFields = extension?.rawFields && typeof extension.rawFields === "object"
    ? extension.rawFields as Record<string, unknown>
    : null;
  const researchQuestion = candidate.researchQuestion
    ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
      ? rawFields["A提出的问题/观察"].trim()
      : candidate.observations[0] ?? "研究焦点未提供");
  const scriptureAObservation = candidate.scriptureAObservation
    ?? (typeof rawFields?.["A提出的问题/观察"] === "string"
      ? rawFields["A提出的问题/观察"].trim()
      : candidate.observations[0] ?? null);
  const scriptureBObservation = candidate.scriptureBObservation
    ?? (typeof rawFields?.["B观察事实"] === "string"
      ? rawFields["B观察事实"].trim()
      : candidate.observations[1] ?? null);
  const referenceA = typeof rawFields?.["经文A"] === "string"
    ? rawFields["经文A"].trim()
    : "";
  const referenceB = typeof rawFields?.["经文B"] === "string"
    ? rawFields["经文B"].trim()
    : "";
  const evidenceNature = candidate.evidenceNature
    ?? (typeof rawFields?.["证据性质"] === "string"
      ? rawFields["证据性质"].trim()
      : null);
  return { researchQuestion, scriptureAObservation, scriptureBObservation, referenceA, referenceB, evidenceNature };
}

export function toResearchDisplayItem(
  step: ThemeChainStepPresentation,
): ThemeChainResearchDisplayItem;
export function toResearchDisplayItem(
  candidate: ThemeChainResearchCandidatePresentation,
): ThemeChainResearchDisplayItem;
export function toResearchDisplayItem(
  item: ThemeChainStepPresentation | ThemeChainResearchCandidatePresentation,
): ThemeChainResearchDisplayItem {
  if ("candidateNumber" in item) {
    const fields = candidateFields(item);
    const observations = item.observations.filter((value, index, values) =>
      typeof value === "string"
      && value.length > 0
      && value !== fields.scriptureAObservation
      && value !== fields.scriptureBObservation
      && values.indexOf(value) === index,
    );
    const scriptureSummary = [
      fields.referenceA && `经文A：${fields.referenceA}`,
      fields.referenceB && `经文B：${fields.referenceB}`,
    ].filter(Boolean).join("；") || null;
    return {
      id: item.id,
      kind: "candidate",
      number: item.candidateNumber,
      title: fields.researchQuestion,
      scriptureSummary,
      scriptureAObservation: fields.scriptureAObservation,
      scriptureBObservation: fields.scriptureBObservation,
      scriptureGroups: item.scriptureGroups,
      observations,
      evidenceStrength: item.evidenceStrength,
      evidenceNature: fields.evidenceNature,
      researchStatus: "候选",
      counterevidence: item.counterevidence,
      limitations: item.limitations,
      provenance: item.provenance,
      source: { kind: "candidate", candidate: item },
    };
  }

  const observations = stepObservations(item);
  const counterevidence = item.disclosures
    .filter((disclosure) => /反证|counter|限制|limit/i.test(disclosure.title))
    .flatMap((disclosure) => flattenStructuredContent(disclosure.body));
  const limitations = item.disclosures
    .filter((disclosure) => /限制|limit|warning/i.test(disclosure.title))
    .flatMap((disclosure) => flattenStructuredContent(disclosure.body));
  const scriptureSummary = item.scriptureGroups.flatMap((group) =>
    group.passages.map((passage) => passage.displayReference),
  ).filter((value, index, values) => values.indexOf(value) === index).join("；") || null;
  return {
    id: item.id,
    kind: "step",
    number: item.number === null ? "正式步骤" : `Step ${item.number}.`,
    title: item.title,
    scriptureSummary,
    scriptureAObservation: null,
    scriptureBObservation: null,
    scriptureGroups: item.scriptureGroups,
    observations,
    evidenceStrength: item.assessment?.evidenceStrength?.value
      ?? item.assessment?.supportAssessment?.value
      ?? null,
    evidenceNature: item.assessment?.supportAssessment?.value ?? null,
    researchStatus: "正式步骤",
    counterevidence,
    limitations,
    provenance: item.provenance,
    source: { kind: "step", step: item },
  };
}

function stepObservations(step: ThemeChainStepPresentation): readonly string[] {
  return step.detailSections.flatMap((section) =>
    flattenStructuredContent(section.body),
  );
}
