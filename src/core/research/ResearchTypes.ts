export interface ResearchRun {
  readonly id: string;
}

export interface ScriptureLocationResearchAnchor {
  readonly variant: "scripture-location";
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly verseNumber?: number;
  readonly endVerseNumber?: number;
}

export type ResearchAnchor = ScriptureLocationResearchAnchor;

export interface Observation {
  readonly id: string;
  readonly researchRunId: string;
  readonly content: string;
  readonly anchors: readonly ResearchAnchor[];
}

export interface ResearchState {
  readonly runs: readonly ResearchRun[];
  readonly observations: readonly Observation[];
}

export type ResearchValidationResult<T> =
  | { readonly valid: true; readonly value: T }
  | { readonly valid: false; readonly error: string };
