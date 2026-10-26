import { useMemo, useState } from "react";
import { ArrowLeftRight, EyeOff, Link2, Plus, X } from "lucide-react";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
  type LocatedChapter,
} from "./core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS } from "./core/scripture/standardBookStructure.js";
import {
  buildCandidateRows,
  getCandidateNavigationForLabel,
  type CandidateLabel,
  type CandidatePanelRow,
  type PaneSide,
} from "./components/candidateChapterPanelModel.js";
import "./styles.css";

type Verse = { v: number; text: string };
type Note = { id: string; pair: string; text: string };
type PaneState = {
  title: string;
  selectedVerse: number | null;
  absoluteChapterInput: string;
  location: LocatedChapter;
  validationError: string | null;
};

const TEXTS: Record<string, Verse[]> = {
  "约翰福音 3": Array.from({ length: 5 }, (_, i) => ({
    v: i + 1,
    text: `这里显示约翰福音第3章第${i + 1}节经文。`,
  })),
  "约书亚记 3": Array.from({ length: 5 }, (_, i) => ({
    v: i + 1,
    text: `这里显示约书亚记第3章第${i + 1}节经文。`,
  })),
};

function createPane(
  title: string,
  absoluteChapterNumber: number,
  selectedVerse: number | null,
): PaneState {
  const result = absoluteChapterToBookChapter(absoluteChapterNumber);
  if (!result.valid) {
    throw new Error(result.error);
  }

  return {
    title,
    selectedVerse,
    absoluteChapterInput: String(absoluteChapterNumber),
    location: result.value,
    validationError: null,
  };
}

function updateAbsoluteChapter(pane: PaneState, input: string): PaneState {
  const value = input.trim() === "" ? Number.NaN : Number(input);
  const result = absoluteChapterToBookChapter(value);
  if (!result.valid) {
    return {
      ...pane,
      absoluteChapterInput: input,
      validationError: result.error,
    };
  }

  return {
    ...pane,
    absoluteChapterInput: input,
    location: result.value,
    validationError: null,
  };
}

function updateBook(pane: PaneState, bookNumber: number): PaneState {
  const result = bookChapterToAbsoluteChapter(bookNumber, 1);
  if (!result.valid) {
    return pane;
  }
  const location = absoluteChapterToBookChapter(result.value);
  if (!location.valid) {
    return pane;
  }
  return {
    ...pane,
    absoluteChapterInput: String(result.value),
    location: location.value,
    validationError: null,
  };
}

function updateChapter(pane: PaneState, chapterNumber: number): PaneState {
  const result = bookChapterToAbsoluteChapter(
    pane.location.bookNumber,
    chapterNumber,
  );
  if (!result.valid) {
    return pane;
  }
  const location = absoluteChapterToBookChapter(result.value);
  if (!location.valid) {
    return pane;
  }
  return {
    ...pane,
    absoluteChapterInput: String(result.value),
    location: location.value,
    validationError: null,
  };
}

function Passage({
  pane,
  side,
  isBase,
  onAbsoluteChange,
  onBookChange,
  onChapterChange,
  onVerseSelect,
}: {
  pane: PaneState;
  side: PaneSide;
  isBase: boolean;
  onAbsoluteChange: (input: string) => void;
  onBookChange: (bookNumber: number) => void;
  onChapterChange: (chapterNumber: number) => void;
  onVerseSelect: (verse: number | null) => void;
}) {
  const verses = TEXTS[pane.title] ?? [];

  return (
    <section className={isBase ? "pane base-pane" : "pane"}>
      <h2>{pane.title}</h2>
      <div className="locator" aria-label="Chapter locator">
        <label>
          Absolute chapter
          <input
            type="number"
            min="1"
            max="1189"
            step="1"
            value={pane.absoluteChapterInput}
            aria-invalid={pane.validationError !== null}
            aria-describedby={
              pane.validationError ? `chapter-error-${side}` : undefined
            }
            onChange={(event) => onAbsoluteChange(event.target.value)}
          />
        </label>
        <label>
          Book
          <select
            value={pane.location.bookNumber}
            onChange={(event) => onBookChange(Number(event.target.value))}
          >
            {CANONICAL_BOOKS.map((book) => (
              <option key={book.bookNumber} value={book.bookNumber}>
                {book.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Chapter
          <select
            value={pane.location.chapterNumber}
            onChange={(event) => onChapterChange(Number(event.target.value))}
          >
            {Array.from(
              { length: pane.location.book.chapterCount },
              (_, index) => index + 1,
            ).map((chapterNumber) => (
              <option key={chapterNumber} value={chapterNumber}>
                {chapterNumber}
              </option>
            ))}
          </select>
        </label>
        <p className="locator-reference">
          Resolved: {pane.location.book.title} {pane.location.chapterNumber}
        </p>
        {pane.validationError && (
          <p
            id={`chapter-error-${side}`}
            className="validation-error"
            role="alert"
          >
            {pane.validationError}
          </p>
        )}
      </div>
      <div className="verses">
        {verses.map((verse) => (
          <button
            key={verse.v}
            className={
              pane.selectedVerse === verse.v ? "verse active" : "verse"
            }
            onClick={() =>
              onVerseSelect(
                pane.selectedVerse === verse.v ? null : verse.v,
              )
            }
          >
            <b>{verse.v}</b>
            <span>{verse.text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [leftPane, setLeftPane] = useState(() =>
    createPane("约翰福音 3", 1000, 3),
  );
  const [rightPane, setRightPane] = useState(() =>
    createPane("约书亚记 3", 190, 3),
  );
  const [blind, setBlind] = useState(false);
  const [draft, setDraft] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [baseSide, setBaseSide] = useState<PaneSide>("left");
  const [selectedCandidate, setSelectedCandidate] =
    useState<CandidateLabel | null>(null);

  const pair = useMemo(
    () =>
      `${leftPane.title}:${leftPane.selectedVerse ?? "-"} ↔ ${rightPane.title}:${rightPane.selectedVerse ?? "-"}`,
    [leftPane, rightPane],
  );
  const basePane = baseSide === "left" ? leftPane : rightPane;
  const targetPane = baseSide === "left" ? rightPane : leftPane;
  const baseAbsoluteChapterNumber =
    basePane.validationError === null
      ? basePane.location.absoluteChapterNumber
      : null;
  const candidateResult = useMemo(
    () => buildCandidateRows(baseAbsoluteChapterNumber ?? Number.NaN),
    [baseSide, baseAbsoluteChapterNumber],
  );
  const candidateRows = candidateResult.valid ? candidateResult.value : [];

  const swap = () => {
    setLeftPane(rightPane);
    setRightPane(leftPane);
  };
  const add = () => {
    const text = draft.trim();
    if (text) {
      setNotes((current) => [
        ...current,
        { id: crypto.randomUUID(), pair, text },
      ]);
      setDraft("");
    }
  };
  const selectCandidate = (candidate: CandidatePanelRow) => {
    const navigationResult = getCandidateNavigationForLabel(
      baseSide,
      candidateResult,
      candidate.label,
      basePane.selectedVerse,
    );
    if (!navigationResult.valid) {
      return;
    }
    const navigation = navigationResult.value;
    const targetLocation = absoluteChapterToBookChapter(
      navigation.targetAbsoluteChapter,
    );
    if (!targetLocation.valid) {
      return;
    }

    const updateTarget = (pane: PaneState): PaneState => ({
      ...pane,
      absoluteChapterInput: String(navigation.targetAbsoluteChapter),
      location: targetLocation.value,
      selectedVerse: navigation.requestedVerseNumber,
      validationError: null,
    });

    if (navigation.targetSide === "left") {
      setLeftPane(updateTarget);
    } else {
      setRightPane(updateTarget);
    }
    setSelectedCandidate(candidate.label);
  };

  return (
    <main>
      <header>
        <div>
          <small>RESEARCH WORKSPACE</small>
          <h1>经文双栏比较</h1>
        </div>
        <nav>
          <button onClick={swap}>
            <ArrowLeftRight size={16} />
            交换
          </button>
          <button
            className={blind ? "dark" : ""}
            onClick={() => setBlind(!blind)}
          >
            <EyeOff size={16} />
            Blind {blind ? "ON" : "OFF"}
          </button>
        </nav>
      </header>
      <div className="layout">
        <Passage
          pane={leftPane}
          side="left"
          isBase={baseSide === "left"}
          onAbsoluteChange={(input) =>
            setLeftPane((pane) => updateAbsoluteChapter(pane, input))
          }
          onBookChange={(bookNumber) =>
            setLeftPane((pane) => updateBook(pane, bookNumber))
          }
          onChapterChange={(chapterNumber) =>
            setLeftPane((pane) => updateChapter(pane, chapterNumber))
          }
          onVerseSelect={(verse) =>
            setLeftPane((pane) => ({ ...pane, selectedVerse: verse }))
          }
        />
        <Passage
          pane={rightPane}
          side="right"
          isBase={baseSide === "right"}
          onAbsoluteChange={(input) =>
            setRightPane((pane) => updateAbsoluteChapter(pane, input))
          }
          onBookChange={(bookNumber) =>
            setRightPane((pane) => updateBook(pane, bookNumber))
          }
          onChapterChange={(chapterNumber) =>
            setRightPane((pane) => updateChapter(pane, chapterNumber))
          }
          onVerseSelect={(verse) =>
            setRightPane((pane) => ({ ...pane, selectedVerse: verse }))
          }
        />
        <aside>
          <h3>
            <Link2 size={15} />
            当前比较
          </h3>
          <p>{pair}</p>
          <section
            className="candidate-panel"
            aria-labelledby="candidate-heading"
          >
            <h3 id="candidate-heading">Candidate chapter panel</h3>
            <fieldset className="base-side">
              <legend>Comparison base</legend>
              {(["left", "right"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={baseSide === side}
                  onClick={() => setBaseSide(side)}
                >
                  {side === "left" ? "Left" : "Right"}
                </button>
              ))}
            </fieldset>
            <div className="base-chapter">
              <strong>Base chapter</strong>
              <span>
                {candidateResult.valid
                  ? `${basePane.location.book.title} ${basePane.location.chapterNumber}`
                  : "Invalid chapter"}
              </span>
              <small>
                Absolute{" "}
                {baseAbsoluteChapterNumber ??
                  (basePane.absoluteChapterInput || "—")}
              </small>
              {!candidateResult.valid && (
                <span className="validation-error" role="status">
                  {candidateResult.error}
                </span>
              )}
            </div>
            <div
              className="candidate-list"
              role="group"
              aria-label="Chapter candidates"
            >
              {candidateRows.map((candidate) => {
                const selected = selectedCandidate === candidate.label;
                const shown =
                  targetPane.validationError === null &&
                  candidate.targetAbsoluteChapter ===
                    targetPane.location.absoluteChapterNumber;
                const isInPlace = candidate.label === "原位";
                return (
                  <button
                    key={candidate.label}
                    type="button"
                    className={[
                      "candidate-row",
                      selected ? "selected" : "",
                      shown ? "shown" : "",
                      isInPlace ? "in-place" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={selected}
                    aria-label={`${candidate.label}: absolute ${candidate.targetAbsoluteChapter}, ${candidate.bookTitle} ${candidate.chapterNumber}, verse ${basePane.selectedVerse ?? "not selected"} requested${shown ? ", currently shown in target pane" : ""}`}
                    onClick={() => selectCandidate(candidate)}
                  >
                    <strong>{candidate.label}</strong>
                    <span>Absolute {candidate.targetAbsoluteChapter}</span>
                    <span>
                      {candidate.bookTitle} {candidate.chapterNumber}
                    </span>
                    <small>
                      Verse {basePane.selectedVerse ?? "—"} requested
                    </small>
                    {shown && (
                      <small className="candidate-shown">Shown in target</small>
                    )}
                  </button>
                );
              })}
            </div>
            {!candidateResult.valid && (
              <p className="candidate-invalid">
                Candidates are unavailable until the base chapter is valid.
              </p>
            )}
          </section>
          <label htmlFor="observation">Observation</label>
          <textarea
            id="observation"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="只记录当前观察，不先解释……"
          />
          <button className="save" onClick={add}>
            <Plus size={17} />
            保存观察
          </button>
          <hr />
          {notes.map((note) => (
            <article key={note.id}>
              <small>{note.pair}</small>
              <div>{note.text}</div>
              <button
                aria-label="删除"
                onClick={() =>
                  setNotes((current) =>
                    current.filter((item) => item.id !== note.id),
                  )
                }
              >
                <X size={14} />
              </button>
            </article>
          ))}
        </aside>
      </div>
    </main>
  );
}
