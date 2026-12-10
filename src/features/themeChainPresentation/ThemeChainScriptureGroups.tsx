import { createContext, useContext, useState } from "react";
import type { ThemeChainScriptureGroupPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type {
  HistoryPaneSide,
  HistoryPaneSnapshot,
} from "../../core/comparison-history/HistoryTypes.js";
import { ThemeChainProvenanceDisclosure } from "./ThemeChainPresentationContent.js";

export type ThemeChainScriptureNavigationHandler = (
  side: HistoryPaneSide,
  target: HistoryPaneSnapshot,
) => void;

interface NavigationFeedbackScope {
  readonly scope: object;
  readonly onFeedback: (message: string) => void;
}

export const ThemeChainScriptureNavigationFeedbackContext =
  createContext<NavigationFeedbackScope | null>(null);

type PassageNavigationAssessment =
  | {
      readonly kind: "supported";
      readonly target: HistoryPaneSnapshot;
      readonly verseRange: { readonly verseStart: number; readonly verseEnd: number } | null;
    }
  | {
      readonly kind: "unsupported";
      readonly message: string;
    };

function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function assessPassageNavigation(
  passage: ThemeChainScriptureGroupPresentation["passages"][number],
): PassageNavigationAssessment {
  if (
    typeof passage.workCode !== "string" ||
    passage.workCode.trim().length === 0 ||
    !isPositiveSafeInteger(passage.bookNumber) ||
    !isPositiveSafeInteger(passage.chapterNumber) ||
    !isPositiveSafeInteger(passage.absoluteChapterNumber) ||
    passage.absoluteChapterNumber > 1189
  ) {
    return {
      kind: "unsupported",
      message: "This reference cannot be opened in Scripture.",
    };
  }

  if (passage.verseStart === null && passage.verseEnd === null) {
    return {
      kind: "supported",
      target: {
        workCode: passage.workCode,
        absoluteChapterNumber: passage.absoluteChapterNumber,
        requestedVerseRange: null,
      },
      verseRange: null,
    };
  }

  if (passage.verseStart === null || passage.verseEnd === null) {
    return {
      kind: "unsupported",
      message: "This reference cannot be opened in Scripture because the Verse range is incomplete.",
    };
  }

  if (
    !isPositiveSafeInteger(passage.verseStart) ||
    !isPositiveSafeInteger(passage.verseEnd) ||
    passage.verseEnd < passage.verseStart
  ) {
    return {
      kind: "unsupported",
      message: "This reference cannot be opened in Scripture.",
    };
  }

  const verseRange = {
    verseStart: passage.verseStart,
    verseEnd: passage.verseEnd,
  };
  return {
    kind: "supported",
    target: {
      workCode: passage.workCode,
      absoluteChapterNumber: passage.absoluteChapterNumber,
      requestedVerseRange: verseRange,
    },
    verseRange,
  };
}

export function ThemeChainScriptureGroups({
  groups,
  onOpenScriptureReference,
}: {
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  const feedbackContext = useContext(ThemeChainScriptureNavigationFeedbackContext);
  const [localFeedback, setLocalFeedback] = useState<{
    readonly sequence: number;
    readonly message: string;
  } | null>(null);

  if (groups.length === 0) return null;
  return (
    <section className="theme-chain-presentation-scripture" aria-label="Scripture references">
      <h3>经文引用</h3>
      {groups.map((group) => (
        <section key={group.id} aria-label={group.label ?? "Scripture group"}>
          {group.label && <h4>{group.label}</h4>}
          <ul>
            {group.passages.map((passage) => {
              const assessment = assessPassageNavigation(passage);
              return (
                <li key={passage.id}>
                  <strong>{passage.displayReference}</strong>
                  {assessment.kind === "unsupported" ? (
                    <p className="theme-chain-presentation-scripture-unsupported">
                      {assessment.message}
                    </p>
                  ) : onOpenScriptureReference ? (
                    <>
                      <p className="theme-chain-presentation-scripture-target">
                        Navigation target: {passage.workCode}, Book {passage.bookNumber},
                        {" "}Chapter {passage.chapterNumber}
                        {assessment.verseRange &&
                          `, Verses ${assessment.verseRange.verseStart}–${assessment.verseRange.verseEnd}`}
                      </p>
                      <div
                        className="theme-chain-presentation-scripture-actions"
                        role="group"
                        aria-label={`${passage.displayReference} Scripture navigation actions`}
                      >
                        {(["left", "right"] as const).map((side) => (
                          <button
                            key={side}
                            type="button"
                            aria-label={`Open ${passage.displayReference} in ${side} Scripture pane`}
                            onClick={() => {
                              onOpenScriptureReference(side, assessment.target);
                              const message =
                                `Sent ${passage.displayReference} to the ${side} Scripture pane.`;
                              if (feedbackContext) {
                                feedbackContext.onFeedback(message);
                              } else {
                                setLocalFeedback((current) => ({
                                  sequence: (current?.sequence ?? 0) + 1,
                                  message,
                                }));
                              }
                            }}
                          >
                            {side === "left" ? "在左侧经文中打开" : "在右侧经文中打开"}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : null}
                  <dl>
                    <div><dt>Work</dt><dd>{passage.workCode}</dd></div>
                    {isPositiveSafeInteger(passage.bookNumber) && (
                      <div><dt>Book</dt><dd>{passage.bookNumber}</dd></div>
                    )}
                    {isPositiveSafeInteger(passage.chapterNumber) && (
                      <div><dt>Chapter</dt><dd>{passage.chapterNumber}</dd></div>
                    )}
                    {assessment.kind === "supported" && assessment.verseRange && (
                      <>
                        <div><dt>Verse start</dt><dd>{passage.verseStart}</dd></div>
                        <div><dt>Verse end</dt><dd>{passage.verseEnd}</dd></div>
                      </>
                    )}
                  </dl>
                  <ThemeChainProvenanceDisclosure
                    provenance={passage.provenance}
                    label="Passage provenance"
                  />
                </li>
              );
            })}
          </ul>
          <ThemeChainProvenanceDisclosure
            provenance={group.provenance}
            label="Scripture group provenance"
          />
        </section>
      ))}
      {!feedbackContext && localFeedback && (
        <p
          key={localFeedback.sequence}
          className="theme-chain-presentation-scripture-feedback"
          role="status"
        >
          {localFeedback.message}
        </p>
      )}
    </section>
  );
}

