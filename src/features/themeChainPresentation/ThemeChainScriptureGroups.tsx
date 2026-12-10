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

function navigationTarget(
  passage: ThemeChainScriptureGroupPresentation["passages"][number],
): HistoryPaneSnapshot | null {
  if (passage.verseStart === null && passage.verseEnd === null) {
    return {
      workCode: passage.workCode,
      absoluteChapterNumber: passage.absoluteChapterNumber,
      requestedVerseRange: null,
    };
  }
  if (
    passage.verseStart === null ||
    passage.verseEnd === null ||
    !Number.isSafeInteger(passage.verseStart) ||
    !Number.isSafeInteger(passage.verseEnd) ||
    passage.verseStart < 1 ||
    passage.verseEnd < passage.verseStart
  ) {
    return null;
  }
  return {
    workCode: passage.workCode,
    absoluteChapterNumber: passage.absoluteChapterNumber,
    requestedVerseRange: {
      verseStart: passage.verseStart,
      verseEnd: passage.verseEnd,
    },
  };
}

export function ThemeChainScriptureGroups({
  groups,
  onOpenScriptureReference,
}: {
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  if (groups.length === 0) return null;
  return (
    <section className="theme-chain-presentation-scripture" aria-label="Scripture references">
      <h3>经文引用</h3>
      {groups.map((group) => (
        <section key={group.id} aria-label={group.label ?? "Scripture group"}>
          {group.label && <h4>{group.label}</h4>}
          <ul>
            {group.passages.map((passage) => (
              <li key={passage.id}>
                <strong>{passage.displayReference}</strong>
                {onOpenScriptureReference && (() => {
                  const target = navigationTarget(passage);
                  if (!target) return null;
                  return (
                    <div className="theme-chain-presentation-scripture-actions">
                      {(["left", "right"] as const).map((side) => (
                        <button
                          key={side}
                          type="button"
                          aria-label={`Open ${passage.displayReference} in ${side} Scripture pane`}
                          onClick={() => onOpenScriptureReference(side, target)}
                        >
                          {side === "left" ? "在左侧经文中打开" : "在右侧经文中打开"}
                        </button>
                      ))}
                    </div>
                  );
                })()}
                <dl>
                  <div><dt>Work</dt><dd>{passage.workCode}</dd></div>
                  <div><dt>Book</dt><dd>{passage.bookNumber}</dd></div>
                  <div><dt>Chapter</dt><dd>{passage.chapterNumber}</dd></div>
                  {passage.verseStart !== null && (
                    <div><dt>Verse start</dt><dd>{passage.verseStart}</dd></div>
                  )}
                  {passage.verseEnd !== null && (
                    <div><dt>Verse end</dt><dd>{passage.verseEnd}</dd></div>
                  )}
                </dl>
                <ThemeChainProvenanceDisclosure
                  provenance={passage.provenance}
                  label="Passage provenance"
                />
              </li>
            ))}
          </ul>
          <ThemeChainProvenanceDisclosure
            provenance={group.provenance}
            label="Scripture group provenance"
          />
        </section>
      ))}
    </section>
  );
}

