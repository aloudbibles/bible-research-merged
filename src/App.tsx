import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, EyeOff, Link2, Plus, X } from "lucide-react";
import type { BibleRepository } from "./core/repository/BibleRepository.js";
import type { BibleWork } from "./core/scripture/BibleWork.js";
import type { Book } from "./core/scripture/Book.js";
import type { Chapter } from "./core/scripture/Chapter.js";
import type { Verse } from "./core/scripture/Verse.js";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
  type LocatedChapter,
} from "./core/scripture/chapterCoordinates.js";
import {
  buildCandidateRows,
  getCandidateNavigationForLabel,
  type CandidateLabel,
  type CandidatePanelRow,
  type PaneSide,
} from "./components/candidateChapterPanelModel.js";
import "./styles.css";

type Availability =
  | "idle"
  | "available"
  | "verse-unavailable"
  | "chapter-unavailable"
  | "work-unavailable"
  | "invalid-request";

interface PaneState {
  readonly workCode: string | null;
  readonly books: readonly Book[];
  readonly location: LocatedChapter;
  readonly absoluteChapterInput: string;
  readonly requestedVerseNumber: number | null;
  readonly selectedVerseNumber: number | null;
  readonly chapter: Chapter | null;
  readonly verses: readonly Verse[];
  readonly loading: boolean;
  readonly availability: Availability;
  readonly readError: string | null;
  readonly validationError: string | null;
}

interface Observation {
  readonly id: string;
  readonly pair: string;
  readonly text: string;
}

type StartupState = "loading" | "ready" | "failed" | "no-compatible-work";

const INITIAL_ABSOLUTE_CHAPTER = 998;

function initialPane(): PaneState {
  const result = absoluteChapterToBookChapter(INITIAL_ABSOLUTE_CHAPTER);
  if (!result.valid) {
    throw new Error(result.error);
  }
  return {
    workCode: null,
    books: [],
    location: result.value,
    absoluteChapterInput: String(INITIAL_ABSOLUTE_CHAPTER),
    requestedVerseNumber: null,
    selectedVerseNumber: null,
    chapter: null,
    verses: [],
    loading: false,
    availability: "idle",
    readError: null,
    validationError: null,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function selectedBook(pane: PaneState): Book | undefined {
  return pane.books.find(
    (book) => book.bookNumber === pane.location.bookNumber,
  );
}

function selectedReference(pane: PaneState): string {
  const book = selectedBook(pane);
  return book
    ? `${book.title} ${pane.location.chapterNumber}`
    : `Book ${pane.location.bookNumber} ${pane.location.chapterNumber}`;
}

function Passage({
  pane,
  side,
  isBase,
  works,
  onWorkChange,
  onAbsoluteChange,
  onBookChange,
  onChapterChange,
  onVerseSelect,
}: {
  readonly pane: PaneState;
  readonly side: PaneSide;
  readonly isBase: boolean;
  readonly works: readonly BibleWork[];
  readonly onWorkChange: (workCode: string) => void;
  readonly onAbsoluteChange: (input: string) => void;
  readonly onBookChange: (bookNumber: number) => void;
  readonly onChapterChange: (chapterNumber: number) => void;
  readonly onVerseSelect: (verseNumber: number) => void;
}) {
  const book = selectedBook(pane);

  return (
    <section className={isBase ? "pane base-pane" : "pane target-pane"}>
      <h2>{pane.workCode ?? "Select a Work"} — {selectedReference(pane)}</h2>
      <div className="locator" aria-label={`${side} chapter locator`}>
        <label>
          Work
          <select
            aria-label={`${side} Work`}
            value={pane.workCode ?? ""}
            onChange={(event) => onWorkChange(event.target.value)}
          >
            {works.map((work) => (
              <option key={work.code} value={work.code}>
                {work.name} ({work.code})
              </option>
            ))}
          </select>
        </label>
        <label>
          Absolute chapter
          <input
            aria-label={`${side} Absolute chapter`}
            type="number"
            min="1"
            max="1189"
            step="1"
            value={pane.absoluteChapterInput}
            aria-invalid={pane.validationError !== null}
            onChange={(event) => onAbsoluteChange(event.target.value)}
          />
        </label>
        <label>
          Book
          <select
            aria-label={`${side} Book`}
            value={pane.location.bookNumber}
            onChange={(event) => onBookChange(Number(event.target.value))}
          >
            {pane.books.map((item) => (
              <option key={item.bookNumber} value={item.bookNumber}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Chapter
          <select
            aria-label={`${side} Chapter`}
            value={pane.location.chapterNumber}
            onChange={(event) => onChapterChange(Number(event.target.value))}
          >
            {Array.from({ length: book?.chapterCount ?? 0 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {index + 1}
              </option>
            ))}
          </select>
        </label>
        <p className="locator-reference">
          Resolved: {selectedReference(pane)}
        </p>
        {pane.validationError && (
          <p className="validation-error" role="alert">
            {pane.validationError}
          </p>
        )}
      </div>
      <div className="verses" aria-label={`${side} Scripture passage`}>
        {pane.loading && <p role="status">Loading Scripture…</p>}
        {pane.readError && (
          <p className="read-error" role="alert">
            Scripture read failed: {pane.readError}
          </p>
        )}
        {!pane.loading && !pane.readError && (
          <>
            {pane.availability === "work-unavailable" && (
              <p role="status">This Work is unavailable.</p>
            )}
            {pane.availability === "chapter-unavailable" && (
              <p role="status">This Chapter is unavailable.</p>
            )}
            {pane.availability === "verse-unavailable" && (
              <p role="status">
                Verse {pane.requestedVerseNumber} is unavailable in this Chapter.
              </p>
            )}
            {pane.availability === "invalid-request" && (
              <p role="alert">The requested Scripture position is invalid.</p>
            )}
            {(pane.availability === "available" ||
              pane.availability === "verse-unavailable") &&
              pane.chapter && (
              <>
                {pane.verses.map((verse) => (
                  <button
                    key={verse.verseNumber}
                    type="button"
                    className={
                      pane.selectedVerseNumber === verse.verseNumber
                        ? "verse active"
                        : "verse"
                    }
                    aria-pressed={
                      pane.selectedVerseNumber === verse.verseNumber
                    }
                    aria-label={`Verse ${verse.verseNumber}: ${verse.text}`}
                    onClick={() => onVerseSelect(verse.verseNumber)}
                  >
                    <b>{verse.verseNumber}</b>
                    <span>{verse.text}</span>
                  </button>
                ))}
                {pane.verses.length === 0 && (
                  <p role="status">No Verses are recorded for this Chapter.</p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

export default function App({ repository }: { readonly repository: BibleRepository }) {
  const [startup, setStartup] = useState<StartupState>("loading");
  const [startupError, setStartupError] = useState<string | null>(null);
  const [works, setWorks] = useState<readonly BibleWork[]>([]);
  const [leftPane, setLeftPane] = useState<PaneState>(initialPane);
  const [rightPane, setRightPane] = useState<PaneState>(initialPane);
  const requestVersions = useRef<Record<PaneSide, number>>({
    left: 0,
    right: 0,
  });
  const resolutionVersions = useRef<Record<PaneSide, number>>({
    left: 0,
    right: 0,
  });
  const [blind, setBlind] = useState(false);
  const [draft, setDraft] = useState("");
  const [observations, setObservations] = useState<Observation[]>([]);
  const [baseSide, setBaseSide] = useState<PaneSide>("left");
  const [selectedTransform, setSelectedTransform] =
    useState<CandidateLabel | null>(null);

  const setPane = useCallback(
    (side: PaneSide, update: (pane: PaneState) => PaneState) => {
      (side === "left" ? setLeftPane : setRightPane)(update);
    },
    [],
  );

  const loadPane = useCallback(
    async (
      side: PaneSide,
      workCode: string,
      location: LocatedChapter,
      requestedVerseNumber: number | null,
      books?: readonly Book[],
    ) => {
      const requestVersion = ++requestVersions.current[side];
      resolutionVersions.current[side] += 1;
      setPane(side, (pane) => ({
        ...pane,
        workCode,
        books:
          books ??
          (pane.workCode === workCode ? pane.books : []),
        location,
        absoluteChapterInput: String(location.absoluteChapterNumber),
        requestedVerseNumber,
        selectedVerseNumber: null,
        chapter: null,
        verses: [],
        loading: true,
        availability: "idle",
        readError: null,
        validationError: null,
      }));

      const isCurrent = () =>
        requestVersions.current[side] === requestVersion;

      try {
        const work = await repository.getWork(workCode);
        if (!isCurrent()) return;
        if (!work) {
          setPane(side, (pane) => ({
            ...pane,
            loading: false,
            availability: "work-unavailable",
            books: books ?? pane.books,
          }));
          return;
        }

        const loadedBooks = books ?? (await repository.getBooks(workCode));
        if (!isCurrent()) return;
        const [chapter, verses, resolution] = await Promise.all([
          repository.getChapter(
            workCode,
            location.bookNumber,
            location.chapterNumber,
          ),
          repository.getVerses(
            workCode,
            location.bookNumber,
            location.chapterNumber,
          ),
          requestedVerseNumber === null
            ? Promise.resolve(null)
            : repository.resolveVerse({
                workCode,
                absoluteChapterNumber: location.absoluteChapterNumber,
                requestedVerseNumber,
              }),
        ]);
        if (!isCurrent()) return;

        if (!chapter) {
          setPane(side, (pane) => ({
            ...pane,
            books: loadedBooks,
            chapter: null,
            verses: [],
            loading: false,
            availability: "chapter-unavailable",
          }));
          return;
        }

        let availability: Availability = "available";
        let selectedVerseNumber: number | null = null;
        if (resolution) {
          switch (resolution.status) {
            case "available":
              if (
                resolution.verse.verseNumber !== requestedVerseNumber ||
                !verses.some(
                  (verse) =>
                    verse.verseNumber === resolution.verse.verseNumber,
                )
              ) {
                throw new Error(
                  "VerseResolution did not match the requested Verse in the loaded Chapter.",
                );
              }
              availability = "available";
              selectedVerseNumber = resolution.verse.verseNumber;
              break;
            case "verse-unavailable":
              availability = "verse-unavailable";
              break;
            case "chapter-unavailable":
              availability = "chapter-unavailable";
              break;
            case "work-unavailable":
              availability = "work-unavailable";
              break;
            case "invalid-request":
              availability = "invalid-request";
              break;
          }
        }

        setPane(side, (pane) => ({
          ...pane,
          books: loadedBooks,
          chapter:
            availability === "chapter-unavailable" ||
            availability === "work-unavailable"
              ? null
              : chapter,
          verses:
            availability === "chapter-unavailable" ||
            availability === "work-unavailable"
              ? []
              : verses,
          loading: false,
          availability,
          selectedVerseNumber,
          readError: null,
          requestedVerseNumber,
        }));
      } catch (error) {
        if (!isCurrent()) return;
        setPane(side, (pane) => ({
          ...pane,
          chapter: null,
          verses: [],
          loading: false,
          availability: "idle",
          readError: errorMessage(error),
        }));
      }
    },
    [repository, setPane],
  );

  const resolvePaneVerse = useCallback(
    async (
      side: PaneSide,
      workCode: string,
      absoluteChapterNumber: number,
      requestedVerseNumber: number | null,
    ) => {
      const resolutionVersion = ++resolutionVersions.current[side];
      setPane(side, (pane) => ({
        ...pane,
        requestedVerseNumber,
        selectedVerseNumber: null,
        availability: requestedVerseNumber === null ? "available" : pane.availability,
        readError: null,
      }));
      if (requestedVerseNumber === null) return;

      try {
        const resolution = await repository.resolveVerse({
          workCode,
          absoluteChapterNumber,
          requestedVerseNumber,
        });
        if (resolutionVersions.current[side] !== resolutionVersion) return;
        const pane = side === "left" ? leftPane : rightPane;
        if (
          pane.workCode !== workCode ||
          pane.location.absoluteChapterNumber !== absoluteChapterNumber
        ) {
          return;
        }

        switch (resolution.status) {
          case "available":
            if (
              resolution.verse.verseNumber !== requestedVerseNumber ||
              !pane.verses.some(
                (verse) =>
                  verse.verseNumber === resolution.verse.verseNumber,
              )
            ) {
              throw new Error(
                "VerseResolution did not match the requested Verse in the loaded Chapter.",
              );
            }
            setPane(side, (current) => ({
              ...current,
              availability: "available",
              selectedVerseNumber: resolution.verse.verseNumber,
              readError: null,
            }));
            break;
          case "verse-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "verse-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "chapter-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "chapter-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "work-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "work-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "invalid-request":
            setPane(side, (current) => ({
              ...current,
              availability: "invalid-request",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
        }
      } catch (error) {
        if (resolutionVersions.current[side] !== resolutionVersion) return;
        setPane(side, (current) => ({
          ...current,
          selectedVerseNumber: null,
          readError: errorMessage(error),
        }));
      }
    },
    [leftPane, repository, rightPane, setPane],
  );

  useEffect(() => {
    let active = true;
    setStartup("loading");
    setStartupError(null);
    repository
      .getWorks()
      .then((availableWorks) => {
        if (!active) return;
        const compatibleWorks = availableWorks.filter(
          (work) => work.compatibility === "66/1189",
        );
        if (compatibleWorks.length === 0) {
          setWorks([]);
          setStartup("no-compatible-work");
          return;
        }
        setWorks(compatibleWorks);
        setStartup("ready");
        const initialWork = compatibleWorks[0];
        const locationResult = absoluteChapterToBookChapter(
          INITIAL_ABSOLUTE_CHAPTER,
        );
        if (!locationResult.valid) {
          throw new Error(locationResult.error);
        }
        void loadPane(
          "left",
          initialWork.code,
          locationResult.value,
          null,
        );
        void loadPane(
          "right",
          initialWork.code,
          locationResult.value,
          null,
        );
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStartupError(errorMessage(error));
        setStartup("failed");
      });
    return () => {
      active = false;
      requestVersions.current.left += 1;
      requestVersions.current.right += 1;
    };
  }, [loadPane, repository]);

  const pair = useMemo(
    () =>
      `${selectedReference(leftPane)}:${leftPane.requestedVerseNumber ?? "-"} ↔ ${selectedReference(rightPane)}:${rightPane.requestedVerseNumber ?? "-"}`,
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
    [baseAbsoluteChapterNumber],
  );
  const candidateRows = candidateResult.valid ? candidateResult.value : [];

  const targetSide = baseSide === "left" ? "right" : "left";
  const syncSelectedTransform = (
    baseAbsoluteChapter: number,
    requestedVerseNumber: number | null,
    targetSnapshot?: PaneState,
  ) => {
    if (!selectedTransform) return;
    const candidates = buildCandidateRows(baseAbsoluteChapter);
    if (!candidates.valid) return;
    const row = candidates.value.find(
      (candidate) => candidate.label === selectedTransform,
    );
    if (!row) return;
    const location = absoluteChapterToBookChapter(
      row.targetAbsoluteChapter,
    );
    if (!location.valid) return;

    const currentTarget = targetSnapshot ??
      (targetSide === "left" ? leftPane : rightPane);
    const workCode = currentTarget.workCode ?? works[0]?.code;
    if (!workCode) return;

    if (
      currentTarget.workCode === workCode &&
      currentTarget.location.absoluteChapterNumber ===
        location.value.absoluteChapterNumber &&
      currentTarget.chapter
    ) {
      void resolvePaneVerse(
        targetSide,
        workCode,
        location.value.absoluteChapterNumber,
        requestedVerseNumber,
      );
      return;
    }

    void loadPane(
      targetSide,
      workCode,
      location.value,
      requestedVerseNumber,
      currentTarget.books,
    );
  };

  const navigateToLocation = (
    side: PaneSide,
    location: LocatedChapter,
  ) => {
    const pane = side === "left" ? leftPane : rightPane;
    let followsSelectedTransform = false;
    if (side === targetSide && selectedTransform) {
      const selectedRow = candidateRows.find(
        (candidate) => candidate.label === selectedTransform,
      );
      followsSelectedTransform =
        selectedRow?.targetAbsoluteChapter ===
        location.absoluteChapterNumber;
      if (!followsSelectedTransform) {
        setSelectedTransform(null);
      }
    }

    const requestedVerseNumber =
      followsSelectedTransform
        ? basePane.requestedVerseNumber
        : pane.requestedVerseNumber;
    void loadPane(
      side,
      pane.workCode ?? works[0].code,
      location,
      requestedVerseNumber,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        location.absoluteChapterNumber,
        pane.requestedVerseNumber,
      );
    }
  };

  const updateAbsoluteChapter = (side: PaneSide, input: string) => {
    const pane = side === "left" ? leftPane : rightPane;
    const number = input.trim() === "" ? Number.NaN : Number(input);
    const result = absoluteChapterToBookChapter(number);
    if (!result.valid) {
      requestVersions.current[side] += 1;
      setPane(side, (current) => ({
        ...current,
        absoluteChapterInput: input,
        selectedVerseNumber: null,
        loading: false,
        chapter: null,
        verses: [],
        validationError: result.error,
        readError: null,
      }));
      return;
    }
    navigateToLocation(side, result.value);
  };

  const updateBook = (side: PaneSide, bookNumber: number) => {
    const result = bookChapterToAbsoluteChapter(bookNumber, 1);
    if (!result.valid) return;
    const location = absoluteChapterToBookChapter(result.value);
    if (!location.valid) return;
    navigateToLocation(side, location.value);
  };

  const updateChapter = (side: PaneSide, chapterNumber: number) => {
    const pane = side === "left" ? leftPane : rightPane;
    const result = bookChapterToAbsoluteChapter(
      pane.location.bookNumber,
      chapterNumber,
    );
    if (!result.valid) return;
    const location = absoluteChapterToBookChapter(result.value);
    if (!location.valid) return;
    navigateToLocation(side, location.value);
  };

  const changeWork = (side: PaneSide, workCode: string) => {
    const pane = side === "left" ? leftPane : rightPane;
    const requestedVerseNumber =
      side === targetSide && selectedTransform
        ? basePane.requestedVerseNumber
        : pane.requestedVerseNumber;
    void loadPane(
      side,
      workCode,
      pane.location,
      requestedVerseNumber,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        pane.location.absoluteChapterNumber,
        pane.requestedVerseNumber,
      );
    }
  };

  const selectVerse = (side: PaneSide, verseNumber: number) => {
    const pane = side === "left" ? leftPane : rightPane;
    setPane(side, (current) => ({
      ...current,
      requestedVerseNumber: verseNumber,
      selectedVerseNumber: verseNumber,
      availability: "available",
      readError: null,
    }));
    if (side === baseSide && selectedTransform && pane.workCode) {
      syncSelectedTransform(
        pane.location.absoluteChapterNumber,
        verseNumber,
      );
    }
  };

  const swap = () => {
    const left = rightPane;
    const right = leftPane;
    requestVersions.current.left += 1;
    requestVersions.current.right += 1;
    resolutionVersions.current.left += 1;
    resolutionVersions.current.right += 1;
    setLeftPane(left);
    setRightPane(right);
    if (selectedTransform) {
      const newBase = baseSide === "left" ? left : right;
      const newTarget = baseSide === "left" ? right : left;
      if (newBase.workCode) {
        void loadPane(
          baseSide,
          newBase.workCode,
          newBase.location,
          newBase.requestedVerseNumber,
          newBase.books,
        );
        syncSelectedTransform(
          newBase.location.absoluteChapterNumber,
          newBase.requestedVerseNumber,
          newTarget,
        );
      }
    } else {
      if (left.workCode) {
        void loadPane(
          "left",
          left.workCode,
          left.location,
          left.requestedVerseNumber,
          left.books,
        );
      }
      if (right.workCode) {
        void loadPane(
          "right",
          right.workCode,
          right.location,
          right.requestedVerseNumber,
          right.books,
        );
      }
    }
  };

  const selectCandidate = (candidate: CandidatePanelRow) => {
    const navigationResult = getCandidateNavigationForLabel(
      baseSide,
      candidateResult,
      candidate.label,
      basePane.requestedVerseNumber,
    );
    if (!navigationResult.valid) return;
    const navigation = navigationResult.value;
    const targetLocation = absoluteChapterToBookChapter(
      navigation.targetAbsoluteChapter,
    );
    if (!targetLocation.valid) return;

    const targetWorkCode = targetPane.workCode ?? works[0]?.code;
    if (!targetWorkCode) return;
    void loadPane(
      navigation.targetSide,
      targetWorkCode,
      targetLocation.value,
      navigation.requestedVerseNumber,
    );
    setSelectedTransform(candidate.label);
  };

  const addObservation = () => {
    const text = draft.trim();
    if (!text) return;
    setObservations((current) => [
      ...current,
      { id: crypto.randomUUID(), pair, text },
    ]);
    setDraft("");
  };

  if (startup !== "ready") {
    return (
      <main>
        <header>
          <div>
            <small>RESEARCH WORKSPACE</small>
            <h1>经文双栏比较</h1>
          </div>
        </header>
        <p role={startup === "failed" ? "alert" : "status"}>
          {startup === "loading" && "Loading Bible Works…"}
          {startup === "failed" && `Repository initialization failed: ${startupError}`}
          {startup === "no-compatible-work" &&
            "No compatible 66-book / 1189-chapter Work is available."}
        </p>
      </main>
    );
  }

  return (
    <main>
      <header>
        <div>
          <small>RESEARCH WORKSPACE</small>
          <h1>经文双栏比较</h1>
        </div>
        <nav>
          <button type="button" onClick={swap}>
            <ArrowLeftRight size={16} />
            交换
          </button>
          <button
            type="button"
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
          works={works}
          isBase={baseSide === "left"}
          onWorkChange={(code) => changeWork("left", code)}
          onAbsoluteChange={(input) => updateAbsoluteChapter("left", input)}
          onBookChange={(number) => updateBook("left", number)}
          onChapterChange={(number) => updateChapter("left", number)}
          onVerseSelect={(number) => selectVerse("left", number)}
        />
        <Passage
          pane={rightPane}
          side="right"
          works={works}
          isBase={baseSide === "right"}
          onWorkChange={(code) => changeWork("right", code)}
          onAbsoluteChange={(input) => updateAbsoluteChapter("right", input)}
          onBookChange={(number) => updateBook("right", number)}
          onChapterChange={(number) => updateChapter("right", number)}
          onVerseSelect={(number) => selectVerse("right", number)}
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
                  aria-label={`${side} comparison base`}
                  aria-pressed={baseSide === side}
                  onClick={() => setBaseSide(side)}
                >
                  {side === "left" ? "Left" : "Right"}
                </button>
              ))}
            </fieldset>
            <div className="base-chapter">
              <strong>Base chapter</strong>
              <span>{selectedReference(basePane)}</span>
              <small>
                Absolute{" "}
                {baseAbsoluteChapterNumber ??
                  (basePane.absoluteChapterInput || "—")}
              </small>
              {basePane.readError && (
                <span className="validation-error" role="alert">
                  Base Scripture read failed.
                </span>
              )}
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
                const selected =
                  selectedTransform === candidate.label &&
                  targetPane.validationError === null &&
                  candidate.targetAbsoluteChapter ===
                    targetPane.location.absoluteChapterNumber;
                const shown =
                  targetPane.validationError === null &&
                  candidate.targetAbsoluteChapter ===
                    targetPane.location.absoluteChapterNumber;
                const title =
                  targetPane.books.find(
                    (book) => book.bookNumber === candidate.bookNumber,
                  )?.title ?? `Book ${candidate.bookNumber}`;
                return (
                  <button
                    key={candidate.label}
                    type="button"
                    className={[
                      "candidate-row",
                      selected ? "selected" : "",
                      shown ? "shown" : "",
                      candidate.label === "原位" ? "in-place" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={selected}
                    aria-label={`${candidate.label}: absolute ${candidate.targetAbsoluteChapter}, ${title} ${candidate.chapterNumber}, verse ${basePane.requestedVerseNumber ?? "not selected"} requested${shown ? ", currently shown in target pane" : ""}`}
                    onClick={() => selectCandidate(candidate)}
                  >
                    <strong>{candidate.label}</strong>
                    <span>Absolute {candidate.targetAbsoluteChapter}</span>
                    <span>
                      {title} {candidate.chapterNumber}
                    </span>
                    <small>
                      Verse {basePane.requestedVerseNumber ?? "—"} requested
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
          <button className="save" type="button" onClick={addObservation}>
            <Plus size={17} />
            保存观察
          </button>
          <hr />
          {observations.map((observation) => (
            <article key={observation.id}>
              <small>{observation.pair}</small>
              <div>{observation.text}</div>
              <button
                type="button"
                aria-label="删除"
                onClick={() =>
                  setObservations((current) =>
                    current.filter((item) => item.id !== observation.id),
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
