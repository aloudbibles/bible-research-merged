/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ResearchService } from "../../src/application/research/ResearchService.js";
import type { ResearchPersistencePort } from "../../src/application/research/researchPersistence.js";
import type {
  EvidencePersistenceLoadResult,
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "../../src/application/evidence/evidencePersistence.js";
import { EvidenceWorkbenchService } from "../../src/application/evidence/EvidenceWorkbenchService.js";
import { EvidenceWorkbench } from "../../src/components/EvidenceWorkbench.js";
import type { ResearchState } from "../../src/core/research/ResearchTypes.js";
import { createEmptyEvidenceDataset } from "../../src/core/evidence/index.js";

const researchState: ResearchState = {
  runs: [{ id: "run-1" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Observed text",
      anchors: [],
    },
  ],
};

class ReadyResearchPersistence implements ResearchPersistencePort {
  async load() {
    return { status: "loaded-non-empty" as const, state: researchState };
  }

  async save() {
    return { status: "saved" as const };
  }
}

class UiEvidencePersistence implements EvidencePersistencePort {
  loadResult: EvidencePersistenceLoadResult = {
    status: "decoded",
    dataset: createEmptyEvidenceDataset(),
  };
  saveResults: EvidencePersistenceSaveResult[] = [];
  saveOperation: (() => Promise<EvidencePersistenceSaveResult>) | null = null;
  saveCalls: Array<{ dataset: unknown; state: ResearchState }> = [];

  async load(): Promise<EvidencePersistenceLoadResult> {
    return this.loadResult;
  }

  async save(
    dataset: unknown,
    state: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    this.saveCalls.push({ dataset, state });
    if (this.saveOperation) return this.saveOperation();
    return this.saveResults.shift() ?? { status: "acknowledged" };
  }
}

function renderWorkbench(persistence = new UiEvidencePersistence()) {
  const researchService = new ResearchService(
    new ReadyResearchPersistence(),
    () => "unused",
  );
  const evidenceService = new EvidenceWorkbenchService(
    researchService,
    persistence,
  );
  render(
    <EvidenceWorkbench
      researchService={researchService}
      evidenceCapability={evidenceService}
    />,
  );
  return { persistence, evidenceService };
}

describe("EvidenceWorkbench", () => {
  afterEach(cleanup);

  it("admits Evidence only through explicit user action", async () => {
    const { persistence } = renderWorkbench();

    await screen.findByRole("button", { name: "Submit Evidence admission" });
    expect(persistence.saveCalls).toHaveLength(0);

    fireEvent.click(
      screen.getByRole("button", { name: "Submit Evidence admission" }),
    );

    await screen.findByText("Evidence admission acknowledged.");
    expect(persistence.saveCalls).toHaveLength(1);
  });

  it("keeps previously acknowledged missing distinct and mutation-blocked", async () => {
    const persistence = new UiEvidencePersistence();
    persistence.loadResult = {
      status: "previously-acknowledged-but-missing",
    };
    renderWorkbench(persistence);

    await screen.findByText(/previously-acknowledged-but-missing/i);
    expect(
      screen.getByRole("button", { name: "Submit Evidence admission" }),
    ).toBeDisabled();
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it("requires retry of pending known non-commit before competing admission", async () => {
    const persistence = new UiEvidencePersistence();
    persistence.saveResults.push(
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "not committed",
      },
      { status: "acknowledged" },
    );
    renderWorkbench(persistence);

    await screen.findByRole("button", { name: "Submit Evidence admission" });
    fireEvent.click(
      screen.getByRole("button", { name: "Submit Evidence admission" }),
    );
    await screen.findByText(/did not commit/i);
    expect(
      screen.getByRole("button", { name: "Retry pending Evidence proposal" }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Submit Evidence admission" }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Retry pending Evidence proposal" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Retry pending Evidence proposal" }),
      ).toBeDisabled(),
    );
    expect(persistence.saveCalls).toHaveLength(2);
  });

  it("reflects recovery unavailability while a save is in flight and while a proposal is pending, mirroring the service guard", async () => {
    const persistence = new UiEvidencePersistence();
    let resolveSave!: (result: EvidencePersistenceSaveResult) => void;
    persistence.saveOperation = () =>
      new Promise<EvidencePersistenceSaveResult>((resolve) => {
        resolveSave = resolve;
      });
    const { evidenceService } = renderWorkbench(persistence);

    await screen.findByRole("button", { name: "Submit Evidence admission" });
    const recover = screen.getByRole("button", {
      name: "Recover Evidence readiness",
    });
    expect(recover).toBeEnabled();

    fireEvent.click(
      screen.getByRole("button", { name: "Submit Evidence admission" }),
    );
    await waitFor(() => expect(recover).toBeDisabled());
    // The UI reflection is not the guard: programmatic recovery fails closed.
    expect(await evidenceService.recover()).toMatchObject({ status: "blocked" });

    resolveSave({
      status: "known-non-commit",
      kind: "write-failure",
      error: "not committed",
    });
    await screen.findByText(/did not commit/i);
    expect(recover).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Retry pending Evidence proposal" }),
    ).toBeEnabled();
    expect(await evidenceService.recover()).toMatchObject({ status: "blocked" });
  });
});
