/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  ResearchService,
} from "../../src/application/research/ResearchService.js";
import type {
  ResearchHistoryReadCapability,
  ResearchHistoryReadResult,
  ResearchHistoryReadView,
} from "../../src/application/research/ResearchHistoryReadService.js";
import type {
  ResearchLoadResult,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "../../src/application/research/researchPersistence.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../src/core/research/index.js";
import { ResearchWorkbench } from "../../src/components/ResearchWorkbench.js";

class UiResearchPersistence implements ResearchPersistencePort {
  durable: ResearchState | null = null;
  loadResult: ResearchLoadResult = { status: "no-data" };
  saves: ResearchState[] = [];
  saveResults: ResearchSaveResult[] = [];

  async load(): Promise<ResearchLoadResult> {
    if (this.durable !== null) {
      return this.durable.runs.length + this.durable.observations.length === 0
        ? { status: "loaded-empty", state: this.durable }
        : { status: "loaded-non-empty", state: this.durable };
    }
    return this.loadResult;
  }

  async save(state: ResearchState): Promise<ResearchSaveResult> {
    this.saves.push(state);
    const result = this.saveResults.shift() ?? { status: "saved" };
    if (result.status === "saved") this.durable = state;
    return result;
  }
}

function renderWorkbench(
  persistence = new UiResearchPersistence(),
  createId: () => string = (() => {
    let counter = 0;
    return () => `generated-${++counter}`;
  })(),
  historyRead?: ResearchHistoryReadCapability,
) {
  const service = new ResearchService(persistence, createId);
  render(
    <ResearchWorkbench
      researchService={service}
      historyRead={historyRead}
      leftPosition={{
        workCode: "LEFT-WORK",
        bookNumber: 43,
        chapterNumber: 1,
      }}
      rightPosition={{
        workCode: "RIGHT-WORK",
        bookNumber: 6,
        chapterNumber: 3,
      }}
    />,
  );
  return { persistence, service };
}

class FixedHistoryRead implements ResearchHistoryReadCapability {
  readonly reloads: ResearchState[] = [];
  readonly view: ResearchHistoryReadView;

  constructor(view: ResearchHistoryReadView) {
    this.view = view;
  }

  subscribe = (): (() => void) => {
    return () => undefined;
  };

  getSnapshot = (): ResearchHistoryReadView => this.view;

  async reload(context: ResearchState): Promise<ResearchHistoryReadResult> {
    this.reloads.push(context);
    return this.view.status === "failed"
      ? { status: this.view.outcome ?? "read-failure", error: this.view.error ?? "" }
      : {
          status: "loaded",
          dataset: {
            format: "BibleResearchEvaluationAssessment",
            version: 2,
            evaluations: this.view.evaluations,
            assessments: this.view.assessments,
          },
        };
  }
}

describe("ResearchWorkbench", () => {
  afterEach(cleanup);

  it("creates and selects ResearchRuns only through explicit user action", async () => {
    const { persistence } = renderWorkbench();
    await screen.findByText("No persisted Research dataset was found.");
    expect(persistence.saves).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Create ResearchRun" }));

    await screen.findByRole("button", { name: "generated-1" });
    expect(persistence.durable).toEqual({
      runs: [{ id: "generated-1" }],
      observations: [],
    });
    expect(screen.getByText("Selected ResearchRun")).toBeInTheDocument();
  });

  it("preserves exact content and persists an explicitly selected Scripture anchor", async () => {
    const { persistence } = renderWorkbench();
    await screen.findByText("No persisted Research dataset was found.");
    fireEvent.click(screen.getByRole("button", { name: "Create ResearchRun" }));
    await screen.findByRole("button", { name: "generated-1" });

    const content = "  observation text \nwith exact spacing  ";
    fireEvent.change(screen.getByLabelText("Observation content"), {
      target: { value: content },
    });
    fireEvent.change(screen.getByLabelText("Scripture location anchor"), {
      target: { value: "left" },
    });
    fireEvent.change(screen.getByLabelText("Verse (optional)"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText("Inclusive range end (optional)"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Observation" }));

    await waitFor(() =>
      expect(persistence.durable?.observations).toHaveLength(1),
    );
    expect(persistence.durable?.observations).toEqual([
      {
        id: "generated-2",
        researchRunId: "generated-1",
        content,
        anchors: [
          {
            variant: "scripture-location",
            workCode: "LEFT-WORK",
            bookNumber: 43,
            chapterNumber: 1,
            verseNumber: 3,
            endVerseNumber: 5,
          },
        ],
      },
    ]);
  });

  it("does not trim whitespace-only Observation text or persist invalid content", async () => {
    const { persistence } = renderWorkbench();
    await screen.findByText("No persisted Research dataset was found.");
    fireEvent.click(screen.getByRole("button", { name: "Create ResearchRun" }));
    await screen.findByRole("button", { name: "generated-1" });
    fireEvent.change(screen.getByLabelText("Observation content"), {
      target: { value: " \t\n" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create Observation" }));

    await screen.findByText(/Observation requires/);
    expect(persistence.saves).toHaveLength(1);
    expect(persistence.durable?.observations).toHaveLength(0);
    expect(screen.getByLabelText("Observation content")).toHaveValue(" \t\n");
  });

  it("exposes retained Evaluation and Assessment distinctions without inferring a current Assessment", async () => {
    const evaluation: Evaluation = {
      id: "evaluation-closed",
      researchRunId: "run-a",
      purpose: { statement: "Purpose." },
      targetSet: { targets: [] },
      scope: { statement: "Scope." },
      inputSet: { inputs: [] },
      plan: null,
      planAmendments: [],
      executionRecord: null,
      executionHistory: {
        operations: [
          {
            kind: "researcher-operation",
            localId: "operation",
            description: "Retained operation.",
            planning: { status: "planned" },
            execution: { status: "executed", details: "Retained." },
          },
        ],
        results: [],
        ambiguities: [],
        stops: [],
      },
      completion: { status: "incomplete" },
      outcomePackage: { outcomes: [{ statement: "Retained outcome." }] },
      formalClosure: {
        executionDisposition: "finished",
        noFurtherExecution: true,
        materialHistory: {
          complete: true,
          localIds: ["operation"],
          outcomeStatements: ["Retained outcome."],
        },
      },
    };
    const { formalClosure: _closed, ...openEvaluation } = {
      ...evaluation,
      id: "evaluation-open",
    };
    const prior: Assessment = {
      id: "assessment-prior",
      researchRunId: "run-b",
      subject: { references: [{ kind: "subject", id: "shared" }] },
      evaluationBasis: { evaluations: [{ evaluationId: evaluation.id }] },
      epistemicStatement: { statement: "Prior statement." },
      boundarySet: { kind: "boundary-set", items: ["Boundary retained."] },
      materialUnresolvedSet: {
        kind: "material-unresolved-set",
        items: ["Unresolved retained."],
      },
      completion: { status: "completed" },
    };
    const later: Assessment = {
      ...prior,
      id: "assessment-later",
      epistemicStatement: { statement: "Later statement." },
      reconsiders: ["assessment-prior"],
    };
    const history = new FixedHistoryRead({
      status: "ready",
      error: null,
      evaluations: [evaluation, openEvaluation],
      assessments: [prior, later],
    });
    renderWorkbench(new UiResearchPersistence(), () => "generated-1", history);
    await screen.findByText("No persisted Research dataset was found.");
    expect(history.reloads).toHaveLength(1);
    expect(screen.getByText("Formally closed: finished")).toBeInTheDocument();
    expect(screen.getByText("Not formally closed")).toBeInTheDocument();
    expect(screen.getAllByText("OutcomePackage Retained outcome.")).toHaveLength(2);
    expect(screen.getAllByText("Retained operations 1")).toHaveLength(2);
    expect(screen.getAllByText("Completed")).toHaveLength(2);
    expect(screen.getAllByText("EvaluationBasis evaluation-closed")).toHaveLength(2);
    expect(screen.getAllByText("BoundarySet Boundary retained.")).toHaveLength(2);
    expect(
      screen.getAllByText("MaterialUnresolvedSet Unresolved retained."),
    ).toHaveLength(2);
    expect(screen.getByText("Reconsiders assessment-prior")).toBeInTheDocument();
    expect(screen.getByText("No reconsideration relation")).toBeInTheDocument();
    expect(screen.queryByText(/current Assessment/i)).not.toBeInTheDocument();
  });

  it("reports a failed research-history load instead of empty success", async () => {
    renderWorkbench(
      new UiResearchPersistence(),
      () => "generated-1",
      new FixedHistoryRead({
        status: "failed",
        outcome: "malformed-or-invalid",
        error: "dataset is malformed",
        evaluations: [],
        assessments: [],
      }),
    );
    expect(
      await screen.findByText(
        "Research history is not ready (malformed-or-invalid): dataset is malformed",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("No retained Evaluations.")).not.toBeInTheDocument();
  });

  it("reports known write failure and retries the same proposal explicitly", async () => {
    const persistence = new UiResearchPersistence();
    persistence.saveResults.push(
      {
        status: "failed",
        certainty: "not-committed",
        kind: "write-failure",
        error: "capacity reached",
      },
      { status: "saved" },
    );
    const { service } = renderWorkbench(persistence, () => "stable-run");
    await screen.findByText("No persisted Research dataset was found.");
    fireEvent.click(screen.getByRole("button", { name: "Create ResearchRun" }));
    await screen.findByText(/complete write failed: capacity reached/);

    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: { runs: [] },
      writeStatus: "unsaved",
      retryAvailable: true,
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Retry the same Research write" }),
    );

    await screen.findByRole("button", { name: "stable-run" });
    expect(persistence.saves).toHaveLength(2);
    expect(persistence.saves[0]).toEqual(persistence.saves[1]);
  });

  it("requires a fresh load after an uncertain write outcome", async () => {
    const persistence = new UiResearchPersistence();
    persistence.saveResults.push({
      status: "failed",
      certainty: "unknown",
      kind: "write-outcome-unknown",
      error: "commit interrupted",
    });
    const { service } = renderWorkbench(persistence, () => "uncertain-run");
    await screen.findByText("No persisted Research dataset was found.");
    fireEvent.click(screen.getByRole("button", { name: "Create ResearchRun" }));

    await screen.findByText(/write-outcome-unknown/);
    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      recoveryRequired: true,
    });
    expect(
      screen.getByRole("button", { name: "Retry complete Research load" }),
    ).toBeInTheDocument();
    expect(persistence.saves).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Retry complete Research load" }),
    );
    await waitFor(() =>
      expect(service.getSnapshot()).toMatchObject({
        status: "ready",
        outcome: "no-data",
        state: { runs: [], observations: [] },
      }),
    );
  });

  it("keeps failed initial hydration unavailable and offers complete-load recovery", async () => {
    const persistence = new UiResearchPersistence();
    persistence.loadResult = {
      status: "unsupported-format",
      error: "future version",
    };
    const { service } = renderWorkbench(persistence);
    await screen.findByText(/Research is not ready \(unsupported-format\)/);
    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "unsupported-format",
    });
    expect(persistence.saves).toHaveLength(0);

    persistence.loadResult = { status: "no-data" };
    fireEvent.click(
      screen.getByRole("button", { name: "Retry complete Research load" }),
    );
    await screen.findByText("No persisted Research dataset was found.");
    expect(persistence.saves).toHaveLength(0);
  });
});
