/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PassageFingerprintPanel, type PassageFingerprintCapability } from "../../src/components/PassageFingerprintPanel.js";
import { FingerprintPersistenceError, type FingerprintPassageQuery } from "../../src/core/fingerprint/FingerprintPersistence.js";
import type { PassageFingerprintReadModel } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { genesisQuery, passageFingerprintModel } from "./passageFingerprintFixture.js";
import {
  parseCrossWorkFingerprintGuide, projectCrossWorkFingerprint,
  type ProjectedPassageFingerprintReadModel,
} from "../../src/application/fingerprint/crossWorkFingerprintProjection.js";
import {
  parseKjvToJndFingerprintProjectionGuide,
  projectKjvToJndFingerprint,
} from "../../src/application/fingerprint/kjvToJndFingerprintProjection.js";

afterEach(cleanup);
const open = () => fireEvent.click(screen.getByRole("button", { name: "left Fingerprint analysis" }));
function setup(capability?: PassageFingerprintCapability, query: FingerprintPassageQuery | null = genesisQuery) {
  const getForPassage = vi.fn(async (input: FingerprintPassageQuery) => passageFingerprintModel(input));
  const actualCapability = capability ?? { getForPassage };
  const props = { side: "left" as const, workCode: query?.workCode ?? "CUVS", query, requestIdentity: "1", capability: actualCapability };
  const rendered = render(<PassageFingerprintPanel {...props} />);
  return { ...rendered, getForPassage, props };
}
function pendingRead() {
  let resolve!: (model: PassageFingerprintReadModel | ProjectedPassageFingerprintReadModel) => void;
  const promise = new Promise<PassageFingerprintReadModel | ProjectedPassageFingerprintReadModel>(
    (settle) => { resolve = settle; });
  return { promise, resolve };
}

describe("Passage Fingerprint disclosure", () => {
  it("shows only reviewed KJV Steps for JND and identifies the native source", async () => {
    const guide = parseKjvToJndFingerprintProjectionGuide(JSON.parse(readFileSync(
      "assets\\fingerprint-projection\\kjv-to-jnd\\KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json",
      "utf8",
    )));
    const query: FingerprintPassageQuery = {
      workCode: "JND",
      passage: {
        bookCode: "Lev", startChapter: 6, startVerse: 1, endChapter: 6, endVerse: 13,
      },
    };
    const native = passageFingerprintModel({ ...query, workCode: "KJV" });
    const source = {
      ...native,
      fingerprints: native.fingerprints.map((fingerprint) => ({
        ...fingerprint,
        revisions: fingerprint.revisions.map((revision) => ({
          ...revision,
          steps: revision.steps.slice(0, 2).map((step, index) => ({
            ...step, stepId: `lev-6-${index + 1}`, stepOrder: index + 1,
            stepLabel: index === 0 ? "S01" : "S02",
            sourceRange: index === 0 ? "Leviticus 6:1-7" : "Leviticus 6:8-13",
          })),
        })),
      })),
    };
    const projected = projectKjvToJndFingerprint(
      source, "JND", Array.from({ length: 13 }, (_, index) => index + 1), guide,
    );
    render(<PassageFingerprintPanel side="left" workCode="JND" query={query}
      requestIdentity="jnd" targetVerseNumbers={
        Array.from({ length: 13 }, (_, index) => index + 1)
      } capability={{ getForPassage: async () => projected }}>
      {(presentation) => <div data-testid="jnd-markers">
        {presentation.steps.map((step) => <span key={step.key}>{step.stepOrder}</span>)}
      </div>}
    </PassageFingerprintPanel>);
    expect(await screen.findByTestId("jnd-markers")).toHaveTextContent("2");
    expect(screen.getByTestId("jnd-markers")).not.toHaveTextContent("1");
    open();
    const panel = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
    expect(panel).toHaveTextContent("Fingerprint source: KJV");
    expect(panel).toHaveTextContent("Displayed on: JND");
    expect(panel).toHaveTextContent("reviewed display-only");
    expect(panel).toHaveTextContent("Step 2 · S02");
    expect(panel).not.toHaveTextContent("Step 1 · S01");
    expect(panel).not.toHaveTextContent("Native JND Fingerprint");
  });

  it("reads with Analysis closed and reuses that result for ordered summaries, observations and neutral outcomes", async () => {
    const { getForPassage } = setup();
    const button = screen.getByRole("button", { name: "left Fingerprint analysis" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(getForPassage).toHaveBeenCalledExactlyOnceWith(genesisQuery);
    open();
    expect(screen.getByRole("status")).toHaveTextContent("Loading Fingerprint analysis");
    const panel = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
    expect(button).toHaveAttribute("aria-controls", panel.id);
    expect(await within(panel).findByText("Gen.1.1-Gen.1.31")).toBeVisible();
    expect(getForPassage).toHaveBeenCalledExactlyOnceWith(genesisQuery);
    expect(within(panel).getByText("Artifact 1 · Revision 1 technical details")).toBeVisible();
    expect(within(panel).getByRole("heading", { name: "Revision 1", hidden: true })).not.toBeVisible();
    expect(panel).toHaveTextContent("6 Steps · 30 Resolutions");
    expect([...panel.querySelectorAll("summary strong")].map((item) => item.textContent))
      .toEqual([1, 2, 3, 4, 5, 6].map((n) => `Step ${n} · S0${n}`));
    const first = panel.querySelector("details")!;
    expect(first).toHaveTextContent("Synthetic source summary 1");
    expect(first).toHaveTextContent("5 Resolutions · 5 unresolved fields");
    expect(within(first).getByText("Exact synthetic actor observation")).not.toBeVisible();
    fireEvent.click(first.querySelector("summary")!);
    first.open = true;
    expect(within(first).getByText("Exact synthetic actor observation")).toBeVisible();
    for (const value of ["Synthetic action observation", "Synthetic target observation",
      "Synthetic resulting state", "Synthetic order", "Synthetic uncertainty"]) {
      expect(within(first).getByText(value)).toBeVisible();
    }
    expect(first.querySelectorAll("li")).toHaveLength(5);
    expect(first).toHaveTextContent("UNRESOLVED_OBSERVATION");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(panel).not.toHaveTextContent("synthetic-key");
  });

  it("retains all matching revisions in Application order without invented lifecycle emphasis", async () => {
    setup({ getForPassage: async (query) => passageFingerprintModel(query, [1, 3]) });
    open();
    await screen.findByText("Gen.1.1-Gen.1.31");
    expect(screen.getAllByRole("heading", { name: /^Revision /, hidden: true }).map((node) => node.textContent))
      .toEqual(["Revision 1", "Revision 3"]);
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
      .not.toHaveTextContent(/\b(current|accepted|winner|effective|authoritative)\b/i);
  });

  it("shares focus/selection with Scripture markers, keeps repeat activation selected, and clears on close/reopen", async () => {
    render(<PassageFingerprintPanel side="left" workCode="CUVS" query={genesisQuery}
      requestIdentity="1" capability={{ getForPassage: async () => passageFingerprintModel() }}>
      {(state) => <div data-testid="structure-state" data-active={state.activeKey ?? ""}
        data-focus={state.focusedKey ?? ""} data-count={state.steps.length}>
        {state.steps.map((step) => <button key={step.key} onFocus={() => state.focusStep(step.key)}
          onBlur={() => state.focusStep(null)} onClick={() => state.selectStep(step.key)}>
          Scripture marker {step.stepOrder}
        </button>)}
      </div>}
    </PassageFingerprintPanel>);
    open();
    const marker = await screen.findByRole("button", { name: "Scripture marker 1" });
    const summaries = document.querySelectorAll(".passage-fingerprint-step > summary");
    const state = screen.getByTestId("structure-state");
    expect(state).toHaveAttribute("data-count", "6");
    expect(state).toHaveAttribute("data-active", "");
    fireEvent.focus(summaries[0]!);
    expect(state.getAttribute("data-focus")).not.toBe("");
    expect(state).toHaveAttribute("data-active", "");
    fireEvent.mouseEnter(summaries[1]!);
    fireEvent.mouseLeave(summaries[1]!);
    expect(summaries[0]!.parentElement).toHaveClass("structure-focused");
    fireEvent.blur(summaries[0]!);
    fireEvent.click(summaries[0]!);
    expect(summaries[0]).toHaveAttribute("aria-current", "step");
    fireEvent.click(summaries[0]!);
    expect(summaries[0]).toHaveAttribute("aria-current", "step");
    fireEvent.click(summaries[1]!);
    expect(summaries[1]).toHaveAttribute("aria-current", "step");
    expect(summaries[0]).not.toHaveAttribute("aria-current");
    fireEvent.focus(marker);
    expect(summaries[0]!.parentElement).toHaveClass("structure-focused");
    fireEvent.click(marker);
    expect(summaries[0]).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(state).toHaveAttribute("data-count", "6");
    expect(state).toHaveAttribute("data-active", "");
    expect(state).toHaveAttribute("data-focus", "");
    expect(screen.getByRole("button", { name: "left Fingerprint analysis" })).toHaveFocus();
    open();
    await screen.findByRole("button", { name: "Scripture marker 1" });
    expect(state).toHaveAttribute("data-active", "");
    expect(state).toHaveAttribute("data-focus", "");
  });

  it("preserves exact WorkCode and valid empty results distinctly from failures", async () => {
    const getForPassage = vi.fn(async (query: FingerprintPassageQuery) => ({ ...query, fingerprints: [] }));
    setup({ getForPassage }, { ...genesisQuery, workCode: "cuvs" });
    open();
    expect(await screen.findByText("No Fingerprint available for this Work and passage.")).toBeVisible();
    expect(getForPassage).toHaveBeenCalledWith({ ...genesisQuery, workCode: "cuvs" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("never presents a CUVS-only result as native KJV Structure", async () => {
    setup({ getForPassage: async () => passageFingerprintModel() }, { ...genesisQuery, workCode: "KJV" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Fingerprint source does not match");
    open();
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
      .not.toHaveTextContent("Synthetic source summary");
  });

  it.each([
    new Error("synthetic read failure"),
    new FingerprintPersistenceError("validation", "synthetic invalid passage"),
  ])("exposes explicit failure and a fresh retry: %s", async (error) => {
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
      .mockRejectedValueOnce(error).mockResolvedValueOnce(passageFingerprintModel());
    setup({ getForPassage });
    open();
    expect(await screen.findByRole("alert")).toHaveTextContent(error.message);
    expect(screen.queryByText("No Fingerprint available for this Work and passage.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry Fingerprint analysis" }));
    expect(await screen.findByText("Gen.1.1-Gen.1.31")).toBeVisible();
    expect(getForPassage).toHaveBeenCalledTimes(2);
  });

  it("silently ignores a superseded request and exposes no Retry", async () => {
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
      .mockRejectedValueOnce(new FingerprintPersistenceError(
        "superseded", "Fingerprint request was superseded.",
      ))
      .mockResolvedValueOnce(passageFingerprintModel());
    setup({ getForPassage });
    open();
    await act(async () => {});
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Fingerprint analysis" })).not.toBeInTheDocument();
  });

  it("ignores a superseded old request that rejects after a new request starts", async () => {
    let rejectOld!: (error: unknown) => void;
    const old = new Promise<PassageFingerprintReadModel>((_resolve, reject) => {
      rejectOld = reject;
    });
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
      .mockReturnValueOnce(old)
      .mockResolvedValueOnce(passageFingerprintModel());
    const { rerender, props } = setup({ getForPassage });
    open();
    rerender(<PassageFingerprintPanel {...props} requestIdentity="2" />);
    await screen.findByText("Gen.1.1-Gen.1.31");
    await act(async () => {
      rejectOld(new FingerprintPersistenceError("superseded", "Fingerprint request was superseded."));
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry Fingerprint analysis" })).not.toBeInTheDocument();
    expect(screen.getByText("Gen.1.1-Gen.1.31")).toBeVisible();
  });

  it("does not let a late superseded old request replace a new successful result", async () => {
    const old = pendingRead();
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
      .mockReturnValueOnce(old.promise)
      .mockResolvedValueOnce(passageFingerprintModel());
    const { rerender, props } = setup({ getForPassage });
    open();
    rerender(<PassageFingerprintPanel {...props} requestIdentity="2" />);
    await screen.findByText("Gen.1.1-Gen.1.31");
    await act(async () => {
      old.resolve(passageFingerprintModel());
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Gen.1.1-Gen.1.31")).toBeVisible();
  });

  it("closes with focus returned to the native opener while the shared pending read can settle for Structure", async () => {
    const pending = pendingRead();
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
      .mockReturnValueOnce(pending.promise);
    setup({ getForPassage });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(screen.getByRole("button", { name: "left Fingerprint analysis" })).toHaveFocus();
    await act(async () => pending.resolve(passageFingerprintModel()));
    expect(screen.queryByText("Gen.1.1-Gen.1.31")).not.toBeInTheDocument();
    open();
    expect(await screen.findByText("Gen.1.1-Gen.1.31")).toBeVisible();
    expect(getForPassage).toHaveBeenCalledTimes(1);
  });

  it("defaults to neutral Structure, opens exact marker details, closes independently and reuses reads through OFF/ON", async () => {
    const getForPassage = vi.fn(async () => passageFingerprintModel());
    const capability = { getForPassage };
    const renderPanel = () => <PassageFingerprintPanel side="left" workCode="CUVS" query={genesisQuery}
      requestIdentity="1" capability={capability}>
      {(state) => <div data-testid="structure-state" data-active={state.activeKey ?? ""}
        data-focus={state.focusedKey ?? ""} data-visible={state.structureVisible}>
        {state.steps.map((step) => <button key={step.key}
          onFocus={() => state.focusStep(step.key)} onMouseEnter={() => state.hoverStep(step.key)}
          onClick={() => state.selectStep(step.key)}>Marker {step.stepOrder}</button>)}
      </div>}
    </PassageFingerprintPanel>;
    const { unmount } = render(renderPanel());
    const marker = await screen.findByRole("button", { name: "Marker 3" });
    const state = screen.getByTestId("structure-state");
    const toggle = screen.getByRole("button", { name: "left Structure" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(state).toHaveAttribute("data-visible", "true");
    expect(state).toHaveAttribute("data-active", "");
    expect(state).toHaveAttribute("data-focus", "");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    fireEvent.focus(marker);
    fireEvent.mouseEnter(marker);
    fireEvent.click(marker);
    const panel = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
    const detail = panel.querySelectorAll<HTMLDetailsElement>(".passage-fingerprint-step")[2]!;
    expect(detail.open).toBe(true);
    expect(detail.querySelector("summary")).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(state).toHaveAttribute("data-visible", "true");
    expect(state).toHaveAttribute("data-active", "");
    expect(state).toHaveAttribute("data-focus", "");
    expect(document.querySelector("[aria-current]")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("button", { name: "Marker 3" })).not.toBeInTheDocument();
    open();
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" })).toBeVisible();
    expect(state).toHaveAttribute("data-active", "");
    fireEvent.click(screen.getByRole("button", { name: "Marker 1" }));
    fireEvent.click(toggle);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(state).toHaveAttribute("data-active", "");
    expect(state).toHaveAttribute("data-focus", "");
    fireEvent.click(toggle);
    expect(state).toHaveAttribute("data-visible", "true");
    expect(state).toHaveAttribute("data-active", "");
    expect(getForPassage).toHaveBeenCalledTimes(1);
    fireEvent.click(toggle);
    unmount();
    render(renderPanel());
    expect(screen.getByRole("button", { name: "left Structure" })).toHaveAttribute("aria-pressed", "true");
  });

  it("fails closed for competing structures while retaining both factual revisions in Analysis", async () => {
    setup({ getForPassage: async (query) => passageFingerprintModel(query, [1, 2]) });
    expect(await screen.findByRole("alert")).toHaveTextContent("Overlapping Fingerprint structures");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    open();
    expect(screen.getAllByRole("heading", { name: /^Revision /, hidden: true })).toHaveLength(2);
    expect(document.querySelectorAll(".passage-fingerprint-step")).toHaveLength(12);
  });

  it.each(["passage", "work", "verse", "generation"] as const)(
    "never displays an older Genesis result after a newer %s request", async (change) => {
      const old = pendingRead();
      const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
        .mockReturnValueOnce(old.promise).mockImplementation(async (query) => ({ ...query, fingerprints: [] }));
      const { rerender, props } = setup({ getForPassage });
      open();
      const query = change === "passage" ? { ...genesisQuery, passage: { ...genesisQuery.passage, bookCode: "Num" } } :
        change === "work" ? { ...genesisQuery, workCode: "OTHER" } :
        change === "verse" ? { ...genesisQuery, passage: { ...genesisQuery.passage, startVerse: 2, endVerse: 2 } } : genesisQuery;
      rerender(<PassageFingerprintPanel {...props} query={query} workCode={query.workCode}
        requestIdentity={change === "generation" ? "2" : "1"} />);
      await screen.findByText("No Fingerprint available for this Work and passage.");
      await act(async () => old.resolve(passageFingerprintModel()));
      expect(screen.queryByText("Gen.1.1-Gen.1.31")).not.toBeInTheDocument();
      expect(getForPassage).toHaveBeenLastCalledWith(query);
    },
  );

  it.each(["KJV", "CUVS"] as const)(
    "rejects a stale %s result after a physical pane switches Fingerprint source", async (initial) => {
      const old = pendingRead();
      const guide = parseCrossWorkFingerprintGuide({
        format: "BRMFingerprintProjectionGuide", version: "1.0.0",
        sourceWorkCode: "CUVS", targetWorkCode: "KJV",
        policy: {
          defaultRule: "SAME_CHAPTER_SAME_VERSE", nativeChapterIdentityRequired: true,
          crossChapterProjection: false, unmappedTargetVerseRule: "LEAVE_UNCOLORED",
          unmappedSourceVerseRule: "IGNORE_FOR_TARGET_RENDERING",
          fingerprintProvenanceLabelRequired: true,
          fingerprintProvenance: {
            sourceFingerprintWorkCode: "CUVS", displayedScriptureWorkCode: "KJV",
            projectionMode: "VERSE_COORDINATE",
          },
        }, explicitMappings: [], chapterBoundaryVariants: [],
      });
      const projected = projectCrossWorkFingerprint(passageFingerprintModel(), "KJV", [1, 2], guide);
      const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
        .mockReturnValueOnce(old.promise)
        .mockResolvedValueOnce(initial === "KJV" ? passageFingerprintModel() : projected);
      const first = { ...genesisQuery, workCode: initial };
      const { rerender } = setup({ getForPassage }, first);
      open();
      const next = { ...first, workCode: initial === "KJV" ? "CUVS" : "KJV" };
      rerender(<PassageFingerprintPanel side="left" workCode={next.workCode} query={next}
        targetVerseNumbers={[1, 2]} requestIdentity="2" capability={{ getForPassage }} />);
      await screen.findByText("Gen.1.1-Gen.1.31");
      await act(async () => old.resolve(initial === "KJV" ? projected : passageFingerprintModel()));
      const panel = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
      expect(panel.textContent?.includes("Structure source: CUVS Fingerprint"))
        .toBe(initial === "CUVS");
      expect(getForPassage).toHaveBeenCalledTimes(2);
    },
  );

  it("shows neutral selection and capability-unavailable states without querying", async () => {
    const { props, rerender, getForPassage } = setup(undefined, null);
    open();
    expect(screen.getByRole("status")).toHaveTextContent("Select a Verse");
    expect(getForPassage).not.toHaveBeenCalled();
    rerender(<PassageFingerprintPanel {...props} capability={undefined} />);
    expect(screen.getByRole("status")).toHaveTextContent("Fingerprint capability unavailable");
  });

  it("invalidates results when the capability is replaced and reports synchronous read failures", async () => {
    const old = pendingRead();
    const { props, rerender } = setup({ getForPassage: () => old.promise });
    open();
    const replacement: PassageFingerprintCapability = {
      getForPassage: () => { throw new Error("replacement unavailable"); },
    };
    rerender(<PassageFingerprintPanel {...props} capability={replacement} />);
    expect(await screen.findByRole("alert")).toHaveTextContent("replacement unavailable");
    await act(async () => old.resolve(passageFingerprintModel()));
    expect(screen.queryByText("Gen.1.1-Gen.1.31")).not.toBeInTheDocument();
  });
});
