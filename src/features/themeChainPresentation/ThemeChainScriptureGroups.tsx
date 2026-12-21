import { createContext, useContext, useEffect, useId, useState } from "react";
import type { ThemeChainScriptureGroupPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { Verse } from "../../core/scripture/Verse.js";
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

function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

export function PassageScriptureText({
  passage,
  repository,
}: {
  readonly passage: ThemeChainScriptureGroupPresentation["passages"][number];
  readonly repository?: BibleRepository;
}) {
  const textId = useId();
  const [state, setState] = useState<
    | { readonly kind: "idle" }
    | { readonly kind: "loading" }
    | {
        readonly kind: "ready";
        readonly works: readonly {
          readonly workCode: string;
          readonly verses: readonly Verse[];
        }[];
      }
    | { readonly kind: "unavailable"; readonly message: string }
    | { readonly kind: "error"; readonly message: string }
  >({ kind: "idle" });

  useEffect(() => {
    let cancelled = false;
    if (!repository) {
      return () => {
        cancelled = true;
      };
    }
    setState({ kind: "loading" });
    void (async () => {
      try {
        const repositoryWorks = await repository.getWorks();
        if (cancelled) return;
        const compatible = new Set(
          repositoryWorks
            .filter((work) => work.compatibility === "66/1189")
            .map((work) => work.code),
        );
        const preferredCodes = passage.workCode === "CUVS"
          ? ["CUVS", "KJV"]
          : passage.workCode === "KJV"
            ? ["KJV", "CUVS"]
            : [passage.workCode];
        const availableCodes = preferredCodes.filter((workCode) => compatible.has(workCode));
        if (availableCodes.length === 0) {
          setState({
            kind: "unavailable",
            message: `${passage.workCode} 及可用的 CUVS/KJV Work 均不可用；未显示经文正文。`,
          });
          return;
        }
        const workVerses = await Promise.all(availableCodes.map(async (workCode) => ({
          workCode,
          verses: await repository.getVerses(
            workCode,
            passage.bookNumber,
            passage.chapterNumber,
          ),
        })));
        if (cancelled) return;
        const start = passage.verseStart;
        const end = passage.verseEnd;
        const worksWithSelectedVerses = workVerses
          .map(({ workCode, verses }) => ({
            workCode,
            verses: verses.filter((verse) =>
              start === null || end === null
                ? true
                : verse.verseNumber >= start && verse.verseNumber <= end,
            ),
          }))
          .filter(({ verses }) => verses.length > 0);
        if (worksWithSelectedVerses.length === 0) {
          setState({
            kind: "unavailable",
            message: `${passage.workCode} 中该经文范围不可用；未显示替代经文。`,
          });
          return;
        }
        setState({ kind: "ready", works: worksWithSelectedVerses });
      } catch (error: unknown) {
        if (cancelled) return;
        setState({
          kind: "error",
          message: error instanceof Error
            ? `经文读取失败：${error.message}`
            : "经文读取失败。",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repository, passage.workCode, passage.bookNumber, passage.chapterNumber, passage.verseStart, passage.verseEnd]);

  if (!repository) {
    return null;
  }
  if (state.kind === "idle") {
    return <p role="status">正在读取经文正文…</p>;
  }
  if (state.kind === "loading") {
    return <p role="status">正在读取经文正文…</p>;
  }
  if (state.kind === "unavailable") {
    return <p role="alert">{state.message}</p>;
  }
  if (state.kind === "error") {
    return <p role="alert">{state.message}</p>;
  }
  return (
    <section className="theme-chain-presentation-scripture-text" aria-labelledby={textId}>
      {state.works.map((work) => (
        <section key={work.workCode} aria-label={`${work.workCode} 经文正文`}>
          <h5>{work.workCode} 经文正文</h5>
          {work.verses.map((verse) => (
            <p key={`${verse.workCode}:${verse.bookNumber}:${verse.chapterNumber}:${verse.verseNumber}`}>
              <sup>{verse.verseNumber}</sup> {verse.text}
            </p>
          ))}
        </section>
      ))}
    </section>
  );
}

export function ThemeChainScriptureGroups({
  groups,
  onOpenScriptureReference,
  repository,
  observationByGroupId,
}: {
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly repository?: BibleRepository;
  readonly observationByGroupId?: Readonly<Record<string, string>>;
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
                const navigation = passage.navigation;
              return (
                <li key={passage.id}>
                  <strong>{passage.displayReference}</strong>
                  <PassageScriptureText passage={passage} repository={repository} />
                    {navigation.kind === "unsupported" ? (
                    <p className="theme-chain-presentation-scripture-unsupported">
                        {navigation.reason === "incomplete-range"
                          ? "This reference cannot be opened in Scripture because the Verse range is incomplete."
                          : "This reference cannot be opened in Scripture."}
                    </p>
                  ) : onOpenScriptureReference ? (
                    <>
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
                              onOpenScriptureReference(side, navigation.target);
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
                  <details className="theme-chain-presentation-disclosure">
                    <summary>来源与导航元数据</summary>
                    {navigation.kind === "supported" && (
                      <p className="theme-chain-presentation-scripture-target">
                        Navigation target: {navigation.target.workCode}, Book {passage.bookNumber},
                        {" "}Chapter {passage.chapterNumber}
                        {navigation.target.requestedVerseRange &&
                          `, Verses ${navigation.target.requestedVerseRange.verseStart}–${navigation.target.requestedVerseRange.verseEnd}`}
                      </p>
                    )}
                    <dl>
                      <div><dt>Work</dt><dd>{passage.workCode}</dd></div>
                      {isPositiveSafeInteger(passage.bookNumber) && (
                        <div><dt>Book</dt><dd>{passage.bookNumber}</dd></div>
                      )}
                      {isPositiveSafeInteger(passage.chapterNumber) && (
                        <div><dt>Chapter</dt><dd>{passage.chapterNumber}</dd></div>
                      )}
                      {navigation.kind === "supported" && navigation.target.requestedVerseRange && (
                        <>
                          <div><dt>Verse start</dt><dd>{navigation.target.requestedVerseRange.verseStart}</dd></div>
                          <div><dt>Verse end</dt><dd>{navigation.target.requestedVerseRange.verseEnd}</dd></div>
                        </>
                      )}
                    </dl>
                  </details>
                  <ThemeChainProvenanceDisclosure
                    provenance={passage.provenance}
                    label="Passage provenance"
                  />
                </li>
              );
            })}
          </ul>
          {observationByGroupId?.[group.id] && (
            <section
              className="theme-chain-presentation-scripture-observation"
              aria-label={`${group.label ?? "经文"}研究观察`}
            >
              <h5>研究观察</h5>
              <p>{observationByGroupId[group.id]}</p>
            </section>
          )}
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

