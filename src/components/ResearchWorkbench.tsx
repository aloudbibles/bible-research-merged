import { useEffect, useState, useSyncExternalStore } from "react";
import type {
  ResearchHistoryReadCapability,
  ResearchHistoryReadView,
} from "../application/research/ResearchHistoryReadService.js";
import type { ResearchService } from "../application/research/ResearchService.js";
import type { ResearchAnchor } from "../core/research/ResearchTypes.js";
import type { ResearchServiceSnapshot } from "../application/research/ResearchService.js";

interface ScripturePosition {
  readonly workCode: string | null;
  readonly bookNumber: number;
  readonly chapterNumber: number;
}

interface ResearchWorkbenchProps {
  readonly researchService: ResearchService;
  readonly leftPosition: ScripturePosition;
  readonly rightPosition: ScripturePosition;
  readonly historyRead?: ResearchHistoryReadCapability;
}

const LOAD_OUTCOME_LABELS = {
  "no-data": "No persisted Research dataset was found.",
  "loaded-empty": "A valid empty Research dataset was loaded.",
  "loaded-non-empty": "The complete Research dataset was loaded.",
} as const;

export function ResearchWorkbench({
  researchService,
  leftPosition,
  rightPosition,
  historyRead,
}: ResearchWorkbenchProps) {
  const snapshot = useSyncExternalStore(
    researchService.subscribe,
    researchService.getSnapshot,
    researchService.getSnapshot,
  );
  const history = useSyncExternalStore(
    historyRead?.subscribe ?? subscribeNothing,
    historyRead?.getSnapshot ?? emptyHistoryView,
    historyRead?.getSnapshot ?? emptyHistoryView,
  );
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [anchorSide, setAnchorSide] = useState<"none" | "left" | "right">(
    "none",
  );
  const [verseNumber, setVerseNumber] = useState("");
  const [endVerseNumber, setEndVerseNumber] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void researchService.hydrate();
  }, [researchService]);

  useEffect(() => {
    if (!historyRead || snapshot.status !== "ready") return;
    void historyRead.reload(snapshot.state);
  }, [historyRead, snapshot]);

  if (snapshot.status === "loading") {
    return (
      <section aria-labelledby="research-heading">
        <h3 id="research-heading">Research</h3>
        <p role="status">Loading and validating Research…</p>
      </section>
    );
  }

  if (snapshot.status === "failed") {
    return (
      <section aria-labelledby="research-heading">
        <h3 id="research-heading">Research</h3>
        <p role="alert">
          Research is not ready ({snapshot.outcome}): {snapshot.error}
        </p>
        <button
          type="button"
          onClick={() => void researchService.recover()}
        >
          Retry complete Research load
        </button>
      </section>
    );
  }

  const runs = [...snapshot.state.runs].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const activeRunId =
    selectedRunId && runs.some((run) => run.id === selectedRunId)
      ? selectedRunId
      : (runs[0]?.id ?? null);
  const observations = snapshot.state.observations
    .filter((observation) => observation.researchRunId === activeRunId)
    .sort((left, right) => left.id.localeCompare(right.id));
  const saving = snapshot.writeStatus === "saving";

  const setCreationNotice = (
    result: Awaited<ReturnType<typeof researchService.createResearchRun>>,
  ) => {
    if (result.status === "created") {
      setSelectedRunId(result.value.id);
      setNotice("ResearchRun created and durably saved.");
    } else {
      setNotice(result.error);
    }
  };

  const retryPendingWrite = async () => {
    const result = await researchService.retryPendingWrite();
    if (result.status === "created") {
      if ("researchRunId" in result.value) {
        setDraft("");
        setAnchorSide("none");
        setVerseNumber("");
        setEndVerseNumber("");
      } else {
        setSelectedRunId(result.value.id);
      }
      setNotice("Research creation was durably saved.");
    } else {
      setNotice(result.error);
    }
  };

  const createObservation = async () => {
    if (!activeRunId) {
      setNotice("Create and select a ResearchRun before creating an Observation.");
      return;
    }

    const anchors: ResearchAnchor[] = [];
    if (anchorSide !== "none") {
      const position = anchorSide === "left" ? leftPosition : rightPosition;
      if (position.workCode === null) {
        setNotice("The selected pane has no Work to anchor.");
        return;
      }
      const verse = parseOptionalInteger(verseNumber);
      const endVerse = parseOptionalInteger(endVerseNumber);
      if (verse.status === "invalid" || endVerse.status === "invalid") {
        setNotice("Anchor Verse values must be positive safe integers.");
        return;
      }
      anchors.push({
        variant: "scripture-location",
        workCode: position.workCode,
        bookNumber: position.bookNumber,
        chapterNumber: position.chapterNumber,
        ...(verse.status === "value" ? { verseNumber: verse.value } : {}),
        ...(endVerse.status === "value"
          ? { endVerseNumber: endVerse.value }
          : {}),
      });
    }

    const result = await researchService.createObservation({
      researchRunId: activeRunId,
      content: draft,
      anchors,
    });
    if (result.status === "created") {
      setDraft("");
      setAnchorSide("none");
      setVerseNumber("");
      setEndVerseNumber("");
      setNotice("Observation created and durably saved.");
    } else {
      setNotice(result.error);
    }
  };

  return (
    <section aria-labelledby="research-heading">
      <h3 id="research-heading">Research</h3>
      <p role="status">{LOAD_OUTCOME_LABELS[snapshot.outcome]}</p>
      {snapshot.writeStatus === "saving" && (
        <p role="status">Saving the complete Research dataset…</p>
      )}
      {snapshot.writeStatus === "unsaved" && (
        <div role="alert">
          <p>
            Research creation was not accepted because the complete write
            failed: {snapshot.writeError}
          </p>
          {snapshot.retryAvailable && (
            <button type="button" onClick={() => void retryPendingWrite()}>
              Retry the same Research write
            </button>
          )}
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {historyRead && <ResearchHistoryReadPanel history={history} />}

      <div aria-label="ResearchRuns">
        <h4>ResearchRuns</h4>
        {runs.map((run) => (
          <button
            key={run.id}
            type="button"
            aria-pressed={activeRunId === run.id}
            onClick={() => setSelectedRunId(run.id)}
          >
            {run.id}
          </button>
        ))}
        <button
          type="button"
          disabled={saving || snapshot.retryAvailable}
          onClick={() => {
            setNotice(null);
            void researchService.createResearchRun().then(setCreationNotice);
          }}
        >
          Create ResearchRun
        </button>
      </div>

      {activeRunId ? (
        <div>
          <h4>Selected ResearchRun</h4>
          <p>{activeRunId}</p>
          <h4>Observations</h4>
          {observations.map((observation) => (
            <article key={observation.id}>
              <small>{observation.id}</small>
              <pre>{observation.content}</pre>
              {observation.anchors.map((anchor, index) => (
                <p key={`${anchorKey(anchor)}-${index}`}>
                  {formatAnchor(anchor)}
                </p>
              ))}
            </article>
          ))}
          <label htmlFor="research-observation">Observation content</label>
          <textarea
            id="research-observation"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <label htmlFor="research-anchor-side">Scripture location anchor</label>
          <select
            id="research-anchor-side"
            value={anchorSide}
            onChange={(event) =>
              setAnchorSide(event.target.value as "none" | "left" | "right")
            }
          >
            <option value="none">No anchor</option>
            <option value="left" disabled={leftPosition.workCode === null}>
              Left pane: {formatPosition(leftPosition)}
            </option>
            <option value="right" disabled={rightPosition.workCode === null}>
              Right pane: {formatPosition(rightPosition)}
            </option>
          </select>
          {anchorSide !== "none" && (
            <>
              <label htmlFor="research-anchor-verse">Verse (optional)</label>
              <input
                id="research-anchor-verse"
                inputMode="numeric"
                value={verseNumber}
                onChange={(event) => setVerseNumber(event.target.value)}
              />
              <label htmlFor="research-anchor-end-verse">
                Inclusive range end (optional)
              </label>
              <input
                id="research-anchor-end-verse"
                inputMode="numeric"
                value={endVerseNumber}
                onChange={(event) => setEndVerseNumber(event.target.value)}
              />
            </>
          )}
          <button
            type="button"
            disabled={saving || snapshot.retryAvailable}
            onClick={() => void createObservation()}
          >
            Create Observation
          </button>
        </div>
      ) : (
        <p>Create a ResearchRun to begin recording Observations.</p>
      )}
    </section>
  );
}

function parseOptionalInteger(
  value: string,
): { readonly status: "empty" } | { readonly status: "value"; readonly value: number } | { readonly status: "invalid" } {
  if (value === "") return { status: "empty" };
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0
    ? { status: "value", value: number }
    : { status: "invalid" };
}

function formatPosition(position: ScripturePosition): string {
  return position.workCode === null
    ? "Unavailable"
    : `${position.workCode} ${position.bookNumber}:${position.chapterNumber}`;
}

function formatAnchor(anchor: ResearchAnchor): string {
  const location = `${anchor.workCode} ${anchor.bookNumber}:${anchor.chapterNumber}`;
  if (anchor.verseNumber === undefined) return location;
  return anchor.endVerseNumber === undefined
    ? `${location}:${anchor.verseNumber}`
    : `${location}:${anchor.verseNumber}-${anchor.endVerseNumber}`;
}

function anchorKey(anchor: ResearchAnchor): string {
  return `${anchor.workCode}:${anchor.bookNumber}:${anchor.chapterNumber}:${anchor.verseNumber ?? ""}:${anchor.endVerseNumber ?? ""}`;
}

function subscribeNothing(): () => void {
  return () => undefined;
}

const EMPTY_HISTORY_VIEW: ResearchHistoryReadView = Object.freeze({
  status: "not-ready",
  error: null,
  evaluations: Object.freeze([]),
  assessments: Object.freeze([]),
});

function emptyHistoryView(): ResearchHistoryReadView {
  return EMPTY_HISTORY_VIEW;
}

function ResearchHistoryReadPanel({
  history,
}: {
  readonly history: ResearchHistoryReadView;
}) {
  return (
    <section aria-label="Retained Evaluation and Assessment history">
      <h4>Retained Evaluation and Assessment history</h4>
      {history.status === "not-ready" && (
        <p role="status">Research history is not ready.</p>
      )}
      {history.status === "failed" && (
        <p role="alert">
          Research history is not ready ({history.outcome}): {history.error}
        </p>
      )}
      {history.status === "ready" && (
        <>
          <div aria-label="Retained Evaluations">
            {history.evaluations.length === 0 && (
              <p>No retained Evaluations.</p>
            )}
            {history.evaluations.map((evaluation) => (
              <article key={evaluation.id} aria-label={`Evaluation ${evaluation.id}`}>
                <p>Evaluation {evaluation.id}</p>
                <p>Owner {evaluation.researchRunId}</p>
                <p>
                  {evaluation.formalClosure === undefined
                    ? "Not formally closed"
                    : `Formally closed: ${evaluation.formalClosure.executionDisposition}`}
                </p>
                <p>
                  OutcomePackage{" "}
                  {evaluation.outcomePackage === null
                    ? "absent"
                    : evaluation.outcomePackage.outcomes
                        .map((outcome) => outcome.statement)
                        .join(" | ")}
                </p>
                <p>Retained operations {evaluation.executionHistory.operations.length}</p>
              </article>
            ))}
          </div>
          <div aria-label="Retained Assessments">
            {history.assessments.length === 0 && (
              <p>No retained Assessments.</p>
            )}
            {history.assessments.map((assessment) => (
              <article key={assessment.id} aria-label={`Assessment ${assessment.id}`}>
                <p>Assessment {assessment.id}</p>
                <p>Owner {assessment.researchRunId}</p>
                <p>
                  {assessment.completion === undefined
                    ? "Not completed"
                    : "Completed"}
                </p>
                <p>
                  Subject{" "}
                  {assessment.subject.references
                    .map((reference) => `${reference.kind}:${reference.id}`)
                    .join(", ") || "none"}
                </p>
                <p>
                  EvaluationBasis{" "}
                  {assessment.evaluationBasis.evaluations
                    .map((reference) => reference.evaluationId)
                    .join(", ")}
                </p>
                <p>EpistemicStatement {assessment.epistemicStatement.statement}</p>
                <p>BoundarySet {assessment.boundarySet.items.join(" | ")}</p>
                <p>
                  MaterialUnresolvedSet{" "}
                  {assessment.materialUnresolvedSet.items.join(" | ")}
                </p>
                <p>
                  {assessment.reconsiders === undefined
                    ? "No reconsideration relation"
                    : `Reconsiders ${assessment.reconsiders.join(", ") || "none"}`}
                </p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
