/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import App from "../../src/App.js";
import { ResearchService } from "../../src/application/research/ResearchService.js";
import type { HistoryPersistencePort } from "../../src/application/comparison-history/historyPersistence.js";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";
import type { VerseRequest } from "../../src/core/repository/VerseRequest.js";
import type { VerseResolution } from "../../src/core/repository/VerseResolution.js";
import type { BibleWork } from "../../src/core/scripture/BibleWork.js";
import type { Book } from "../../src/core/scripture/Book.js";
import type { Chapter } from "../../src/core/scripture/Chapter.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import { absoluteChapterToBookChapter, bookChapterToAbsoluteChapter } from "../../src/core/scripture/chapterCoordinates.js";
import { loadAbFingerprintOverlayPreview } from "../../src/dev/abFingerprintOverlayPreview.js";
import { passageFingerprintModel } from "./passageFingerprintFixture.js";
import { parseCrossWorkFingerprintGuide, projectCrossWorkFingerprint } from "../../src/application/fingerprint/crossWorkFingerprintProjection.js";

class OverlayTestRepository implements BibleRepository {
  readonly works: readonly BibleWork[];
  constructor(projected = false) {
    this.works = (projected ? ["CUVS", "KJV", "OTHER"] : ["CUVS", "OTHER"]).map((code) => ({
    code, name: code, locale: "zh-Hans", charset: "utf-8", version: "synthetic",
    bookCount: 66, chapterCount: 1189, sectionCount: 0, verseCount: 32, compatibility: "66/1189",
    }));
  }
  async getWorks() { return this.works; }
  async getWork(code: string) { return this.works.find((item) => item.code === code) ?? null; }
  async getBooks(workCode: string): Promise<readonly Book[]> {
    return CANONICAL_BOOKS.map((book) => ({ ...book, workCode, sectionCount: 0, verseCount: 32 }));
  }
  async getBook(code: string, number: number) {
    return (await this.getBooks(code)).find((book) => book.bookNumber === number) ?? null;
  }
  async getChapter(workCode: string, bookNumber: number, chapterNumber: number): Promise<Chapter | null> {
    const coordinate = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
    const book = await this.getBook(workCode, bookNumber);
    if (!coordinate.valid || !book) return null;
    return {
      workCode, bookNumber, chapterNumber, absoluteChapterNumber: coordinate.value,
      sectionCount: 0, verseCount: 32,
      reference: { workCode, bookNumber, osisId: book.osisId, chapterNumber },
    };
  }
  async getChapterByAbsoluteNumber(code: string, number: number) {
    const location = absoluteChapterToBookChapter(number);
    return location.valid ? this.getChapter(code, location.value.bookNumber, location.value.chapterNumber) : null;
  }
  async getVerses(workCode: string, bookNumber: number, chapterNumber: number): Promise<readonly Verse[]> {
    const chapter = await this.getChapter(workCode, bookNumber, chapterNumber);
    if (!chapter) return [];
    return Array.from({ length: 32 }, (_, index) => ({
      workCode, bookNumber, chapterNumber, verseNumber: index + 1,
      reference: { ...chapter.reference, verseNumber: index + 1 },
      text: `${workCode} ${chapter.reference.osisId} ${chapterNumber}:${index + 1} synthetic text`,
    }));
  }
  async getVerse(code: string, book: number, chapter: number, number: number) {
    return (await this.getVerses(code, book, chapter)).find((verse) => verse.verseNumber === number) ?? null;
  }
  async resolveVerse(request: VerseRequest): Promise<VerseResolution> {
    const chapter = await this.getChapterByAbsoluteNumber(request.workCode, request.absoluteChapterNumber);
    if (!chapter) return { status: "chapter-unavailable", request, requestedVerseNumber: request.requestedVerseNumber };
    const verse = await this.getVerse(request.workCode, chapter.bookNumber, chapter.chapterNumber, request.requestedVerseNumber);
    return verse ? { status: "available", request, chapter, verse } :
      { status: "verse-unavailable", request, chapter, requestedVerseNumber: request.requestedVerseNumber };
  }
}

afterEach(cleanup);
const preview = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab")!;
type Side = "left" | "right";
function passage(side: Side) { return screen.getByLabelText(`${side} Scripture passage`); }
function row(side: Side, number: number) {
  return within(passage(side)).getByRole("button", { name: new RegExp(`^Verse ${number}:`) });
}
async function setup(enabled = true, production = false, projected = false, failProjection = false, nativeKjv = false) {
  const repository = new OverlayTestRepository(projected);
  const getVerses = vi.spyOn(repository, "getVerses");
  const getChapter = vi.spyOn(repository, "getChapter");
  const getBooks = vi.spyOn(repository, "getBooks");
  const resolveVerse = vi.spyOn(repository, "resolveVerse");
  const history: HistoryPersistencePort = { load: async () => ({ status: "missing" }), save: vi.fn(async () => {}) };
  const saveResearch = vi.fn(async () => ({ status: "saved" as const }));
  const researchService = new ResearchService({
    load: async () => ({ status: "no-data" }), save: saveResearch,
  }, () => crypto.randomUUID());
  const guide = projected ? parseCrossWorkFingerprintGuide(JSON.parse(readFileSync(
    "assets\\fingerprint-projection\\cuvs-to-kjv\\CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json",
    "utf8",
  ))) : null;
  render(<App repository={repository} historyPersistence={history} researchService={researchService}
    fingerprintOverlayPreview={enabled ? preview : undefined}
    fingerprintCapability={production ? { getForPassage: async (query, targetVerses) => {
      if (query.workCode === "KJV" && failProjection) throw new Error("Fingerprint projection guide unavailable.");
      if (query.passage.bookCode !== "Luke" || (projected && !["CUVS", "KJV"].includes(query.workCode)))
        return { ...query, fingerprints: [] };
      const source = passageFingerprintModel({
        ...query, workCode: nativeKjv && query.workCode === "KJV" ? "KJV" : "CUVS",
      });
      return query.workCode === "KJV" && guide && targetVerses && !nativeKjv
        ? projectCrossWorkFingerprint(source, "KJV", targetVerses, guide) : source;
    },
    } : undefined} />);
  await waitFor(() => expect(passage("left").querySelectorAll("button.verse")).toHaveLength(32));
  await waitFor(() => expect(history.save).toHaveBeenCalled());
  return { repository, history, saveResearch, getVerses, getChapter, getBooks, resolveVerse };
}
async function navigate(side: Side, book: number, chapter: number, workCode = "CUVS") {
  const absolute = bookChapterToAbsoluteChapter(book, chapter);
  if (!absolute.valid) throw new Error(absolute.error);
  fireEvent.change(screen.getByLabelText(`${side} Absolute chapter`), { target: { value: String(absolute.value) } });
  const osis = CANONICAL_BOOKS.find((item) => item.bookNumber === book)!.osisId;
  await waitFor(() => expect(row(side, 1)).toHaveAccessibleName(`Verse 1: ${workCode} ${osis} ${chapter}:1 synthetic text`));
}
function mode(side: Side, value: string) {
  fireEvent.click(screen.getByRole("radio", { name: `${side} overlay ${value}` }));
}

describe("Scripture-first A/B development overlay integration", () => {
  it("renders native KJV structure and English observations without projected provenance", async () => {
    await setup(false, true, true, false, true);
    await navigate("right", 42, 15, "KJV");
    await waitFor(() => expect(passage("right").querySelectorAll("[data-structure-step]")).toHaveLength(6));
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    const right = screen.getByRole("region", { name: "right Fingerprint analysis panel" });
    expect(right).toHaveTextContent("Structure source: native KJV Fingerprint.");
    expect(right).toHaveTextContent("Exact synthetic actor observation");
    expect(right).not.toHaveTextContent("Projected onto KJV");
  });
  it("keeps CUVS native and KJV projected Structure independent without presentation History writes", async () => {
    const { history, saveResearch } = await setup(false, true, true);
    await navigate("left", 42, 15);
    await navigate("right", 42, 15, "KJV");
    await waitFor(() => expect(passage("left").querySelectorAll("[data-structure-step]")).toHaveLength(6));
    await waitFor(() => expect(passage("right").querySelectorAll("[data-structure-step]")).toHaveLength(6));
    expect(row("right", 1)).toHaveAccessibleName("Verse 1: KJV Luke 15:1 synthetic text");
    expect(row("right", 7).closest(".structure-verse")).toBeNull();
    const writes = vi.mocked(history.save).mock.calls.length;
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    const right = screen.getByRole("region", { name: "right Fingerprint analysis panel" });
    expect(right).toHaveTextContent("Structure source: CUVS Fingerprint");
    expect(right).toHaveTextContent("not a native KJV Fingerprint");
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
      .not.toHaveTextContent("Projected onto KJV");
    fireEvent.click(screen.getByRole("button", { name: "Close right Fingerprint analysis" }));
    expect(vi.mocked(history.save).mock.calls.length).toBe(writes);
    expect(saveResearch).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("right Work"), { target: { value: "OTHER" } });
    await waitFor(() => expect(row("right", 1)).toHaveAccessibleName("Verse 1: OTHER Luke 15:1 synthetic text"));
    await waitFor(() => expect(passage("right").querySelector("[data-structure-step]")).toBeNull());
  });
  it("keeps KJV Scripture readable and uncolored when the reviewed guide cannot load", async () => {
    await setup(false, true, true, true);
    await navigate("right", 42, 15, "KJV");
    expect(row("right", 1)).toHaveAccessibleName("Verse 1: KJV Luke 15:1 synthetic text");
    expect(await screen.findByRole("alert")).toHaveTextContent("Fingerprint projection guide unavailable");
    expect(passage("right").querySelector("[data-structure-step]")).toBeNull();
  });
  it("suspends historical decoration only while production Structure is effective, independently of Analysis", async () => {
    await setup(true, true);
    await navigate("left", 42, 15);
    await navigate("right", 9, 24);
    await waitFor(() => expect(passage("left").querySelectorAll("[data-structure-step]")).toHaveLength(6));
    expect(screen.queryByRole("region", { name: "left Fingerprint analysis panel" })).not.toBeInTheDocument();
    expect(passage("left").querySelector("[data-fp-step]")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    expect(passage("left").querySelector("[data-fp-step]")).toBeNull();
    expect(passage("right").querySelector("[data-fp-step]")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(passage("left").querySelector("[data-fp-step]")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Structure" }));
    expect(passage("left").querySelector("[data-fp-step]")).not.toBeNull();
    expect(passage("left").querySelector("[data-structure-step]")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    expect(passage("left").querySelector("[data-fp-step]")).toBeNull();
    await within(screen.getByRole("region", { name: "right Fingerprint analysis panel" }))
      .findByText("No Fingerprint available for this Work and passage.");
    expect(passage("right").querySelector("[data-fp-step]")).not.toBeNull();
  });
  it("normal development startup has no preview, cues or decoration", async () => {
    await setup(false);
    await navigate("left", 42, 15);
    expect(screen.queryByText("Development structure preview")).not.toBeInTheDocument();
    expect(passage("left").querySelectorAll("[data-fp-step]")).toHaveLength(0);
  });
  it.each([
    ["left", 42, 15, 8, 11, 32, 28],
    ["right", 9, 24, 5, 1, 22, 22],
  ] as const)("decorates %s with exact canonical boundaries, unchanged text and verse count", async (side, book, chapter, count, start, end, single) => {
    await setup();
    await navigate(side, book, chapter);
    const rows = Array.from(passage(side).querySelectorAll<HTMLButtonElement>("button.verse"));
    const text = rows.map((button) => button.querySelector("span")!.textContent);
    expect(rows).toHaveLength(32);
    expect(passage(side).querySelectorAll("[data-fp-step]")).toHaveLength(22);
    expect(passage(side).querySelectorAll("[data-fp-start]")).toHaveLength(count);
    expect(passage(side).querySelectorAll("[data-fp-end]")).toHaveLength(count);
    expect(row(side, single)).toHaveAttribute("data-fp-start", "true");
    expect(row(side, single)).toHaveAttribute("data-fp-end", "true");
    rows.forEach((button, index) => expect(button.hasAttribute("data-fp-step")).toBe(index + 1 >= start && index + 1 <= end));
    mode(side, "OFF");
    expect(passage(side).querySelectorAll("[data-fp-step]")).toHaveLength(0);
    expect(rows.map((button) => button.querySelector("span")!.textContent)).toEqual(text);
  });
  it("preserves verse click/aria-pressed while selecting Step details and temporary hover/focus emphasis", async () => {
    await setup();
    await navigate("left", 42, 15);
    fireEvent.mouseEnter(row("left", 13));
    expect(row("left", 16)).toHaveClass("fp-emphasis");
    fireEvent.mouseLeave(row("left", 13));
    expect(row("left", 16)).not.toHaveClass("fp-emphasis");
    fireEvent.focus(row("left", 28));
    expect(row("left", 28)).toHaveClass("fp-emphasis");
    expect(row("left", 28)).toHaveAttribute("aria-pressed", "false");
    fireEvent.blur(row("left", 28));
    fireEvent.click(row("left", 28));
    await waitFor(() => expect(row("left", 28)).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText("left Fingerprint preview")).toHaveTextContent(preview.passages[0].steps[5].sourceSummary);
    expect(row("left", 27)).toHaveAttribute("aria-pressed", "false");
    mode("left", "FOCUS");
    expect(row("left", 28).querySelector(".fp-step-cue")).toHaveTextContent("S06 · Luke 15:28");
    expect(row("left", 28)).toHaveClass("active", "fp-focus");
    mode("left", "OFF");
    expect(row("left", 28)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("left Fingerprint preview")).not.toHaveTextContent(preview.passages[0].steps[5].sourceSummary);
  });
  it("overlay-only changes preserve scroll, History, selected verse and all Repository calls", async () => {
    const context = await setup();
    await navigate("left", 42, 15);
    fireEvent.click(row("left", 13));
    await waitFor(() => expect(row("left", 13)).toHaveAttribute("aria-pressed", "true"));
    await waitFor(() => expect(screen.queryByText("Saving comparison History…")).not.toBeInTheDocument());
    const calls = [context.getVerses, context.getChapter, context.getBooks, context.resolveVerse, context.history.save];
    const before = calls.map((spy) => vi.mocked(spy).mock.calls.length);
    passage("left").scrollTop = 137;
    for (const value of ["FOCUS", "OFF", "SUBTLE"]) {
      mode("left", value);
      expect(passage("left").scrollTop).toBe(137);
    }
    fireEvent.mouseEnter(row("left", 28));
    fireEvent.mouseLeave(row("left", 28));
    fireEvent.focus(row("left", 28));
    fireEvent.blur(row("left", 28));
    await waitFor(() => expect(calls.map((spy) => vi.mocked(spy).mock.calls.length)).toEqual(before));
    expect(row("left", 13)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("left Chapter")).toHaveValue("15");
  });
  it("keeps physical modes and Step selections independent across Swap, navigation and History replay", async () => {
    await setup();
    await navigate("left", 42, 15);
    await navigate("right", 9, 24);
    fireEvent.click(row("left", 28));
    await waitFor(() => expect(row("left", 28)).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(row("right", 22));
    await waitFor(() => expect(row("right", 22)).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByLabelText("left Fingerprint preview")).toHaveTextContent("S06");
    expect(screen.getByLabelText("right Fingerprint preview")).toHaveTextContent("B5");
    mode("left", "FOCUS");
    mode("right", "OFF");
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() => expect(row("left", 1)).toHaveAccessibleName("Verse 1: CUVS 1Sam 24:1 synthetic text"));
    expect(row("left", 22)).toHaveClass("fp-focus");
    expect(row("right", 28)).not.toHaveAttribute("data-fp-step");
    expect(screen.getByLabelText("left Fingerprint preview")).not.toHaveTextContent("S06");
    await waitFor(() => expect(screen.getByRole("button", { name: "Back in comparison history" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() => expect(row("left", 1)).toHaveAccessibleName("Verse 1: CUVS Luke 15:1 synthetic text"));
    expect(row("left", 28)).toHaveClass("fp-focus");
    expect(row("left", 28)).toHaveAttribute("aria-pressed", "true");
    mode("right", "SUBTLE");
    expect(row("right", 22)).toHaveClass("fp-subtle");
    await navigate("left", 43, 15);
    expect(passage("left").querySelectorAll("[data-fp-step]")).toHaveLength(0);
  });
  it("does not decorate the same canonical passage in another Work", async () => {
    await setup();
    await navigate("left", 42, 15);
    fireEvent.change(screen.getByLabelText("left Work"), { target: { value: "OTHER" } });
    await waitFor(() => expect(row("left", 11)).toHaveAccessibleName("Verse 11: OTHER Luke 15:11 synthetic text"));
    expect(passage("left").querySelectorAll("[data-fp-step]")).toHaveLength(0);
  });
});
