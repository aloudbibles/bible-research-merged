import { describe, expect, it } from "vitest";
import {
  createEmptyEvidenceDataset,
  getEffectiveEvidenceAdmissionDecision,
  proposeEvidenceAdmissionDecision,
  validateEvidenceDataset,
  validateEvidenceDatasetEvolution,
} from "../../../src/core/evidence/index.js";
import type {
  EvidenceAdmissionDecision,
  EvidenceDataset,
} from "../../../src/core/evidence/index.js";
import type { ResearchState } from "../../../src/core/research/index.js";

const researchState: ResearchState = {
  runs: [{ id: "run-1" }, { id: "run-2" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Researcher-authored observation",
      anchors: [],
    },
    {
      id: "observation-2",
      researchRunId: "run-2",
      content: "A distinct observation",
      anchors: [],
    },
  ],
};

function decision(
  overrides: Partial<EvidenceAdmissionDecision> = {},
): EvidenceAdmissionDecision {
  return {
    id: "decision-1",
    observationId: "observation-1",
    actorAttribution: "researcher",
    outcome: "ACCEPTED",
    ...overrides,
  };
}

function dataset(
  decisions: readonly EvidenceAdmissionDecision[] = [],
  evidence: EvidenceDataset["evidence"] = [],
): EvidenceDataset {
  return { decisions, evidence };
}

function proposal(
  current: EvidenceDataset,
  overrides: Partial<{
    decisionId: string;
    observationId: string;
    actorAttribution: string;
    outcome: "ACCEPTED" | "REJECTED";
    evidenceId?: string;
  }> = {},
) {
  return proposeEvidenceAdmissionDecision(researchState, current, {
    decisionId: "decision-next",
    observationId: "observation-1",
    actorAttribution: "reviewer",
    outcome: "REJECTED",
    ...overrides,
  });
}

describe("V0.5-E Evidence semantic model", () => {
  it("accepts a genuinely empty semantic dataset", () => {
    expect(
      validateEvidenceDataset(createEmptyEvidenceDataset(), researchState),
    ).toMatchObject({ valid: true, value: { decisions: [], evidence: [] } });
  });

  it("keeps decision and Evidence identities distinct from source identities", () => {
    expect(
      validateEvidenceDataset(
        dataset(
          [decision()],
          [
            {
              id: "evidence-1",
              observationId: "observation-1",
              establishingDecisionId: "decision-1",
            },
          ],
        ),
        researchState,
      ).valid,
    ).toBe(true);

    for (const id of ["run-1", "observation-1", "decision-1"]) {
      expect(
        validateEvidenceDataset(
          dataset([decision({ id })]),
          researchState,
        ).valid,
      ).toBe(false);
    }
    expect(
      validateEvidenceDataset(
        dataset(
          [decision()],
          [
            {
              id: "decision-1",
              observationId: "observation-1",
              establishingDecisionId: "decision-1",
            },
          ],
        ),
        researchState,
      ).valid,
    ).toBe(false);
  });

  it("requires a durable eligible Observation identity and its inherited ResearchRun scope", () => {
    expect(
      validateEvidenceDataset(
        dataset([decision({ observationId: "missing-observation" })]),
        researchState,
      ),
    ).toMatchObject({ valid: false });

    const invalidResearch = {
      ...researchState,
      observations: [
        {
          ...researchState.observations[0]!,
          researchRunId: "missing-run",
        },
      ],
    };
    expect(
      validateEvidenceDataset(dataset(), invalidResearch),
    ).toMatchObject({ valid: false });
  });

  it("rejects malformed, extra, missing, and unsupported semantic fields", () => {
    const validDecision = decision();
    const cases: unknown[] = [
      { decisions: [], evidence: [], history: [] },
      { decisions: [validDecision] },
      {
        decisions: [
          {
            id: "decision-1",
            observationId: "observation-1",
            outcome: "REJECTED",
          },
        ],
        evidence: [],
      },
      dataset([{ ...validDecision, outcome: "PENDING" } as unknown as EvidenceAdmissionDecision]),
      dataset([{ ...validDecision, actorAttribution: " \t" }]),
      dataset([{ ...validDecision, supersedesDecisionId: undefined }]),
      dataset([{ ...validDecision, createdAt: "timestamp" } as unknown as EvidenceAdmissionDecision]),
      { decisions: [], evidence: [{ id: "evidence-1", observationId: "observation-1" }] },
      {
        decisions: [{ ...validDecision, researchRunId: "run-1" }],
        evidence: [],
      },
      {
        decisions: [validDecision],
        evidence: [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-1",
            researchRunId: "run-1",
          },
        ],
      },
    ];
    for (const value of cases) {
      expect(validateEvidenceDataset(value, researchState).valid).toBe(false);
    }
  });

  it("ignores inherited optional fields rather than treating them as semantic records", () => {
    const rootDecision = Object.assign(
      Object.create({ supersedesDecisionId: "missing-decision" }) as object,
      {
        id: "decision-1",
        observationId: "observation-1",
        actorAttribution: "researcher",
        outcome: "REJECTED",
      },
    );
    expect(
      validateEvidenceDataset(
        { decisions: [rootDecision], evidence: [] },
        researchState,
      ),
    ).toMatchObject({
      valid: true,
      value: {
        decisions: [{ id: "decision-1", outcome: "REJECTED" }],
        evidence: [],
      },
    });
  });

  it("rejects duplicate decision identities and invalid outcomes", () => {
    expect(
      validateEvidenceDataset(
        dataset([decision(), decision({ id: "decision-1", outcome: "REJECTED" })]),
        researchState,
      ),
    ).toMatchObject({ valid: false, error: expect.stringContaining("duplicate Decision") });
    expect(
      validateEvidenceDataset(
        dataset([{ ...decision(), outcome: "PENDING" } as unknown as EvidenceAdmissionDecision]),
        researchState,
      ).valid,
    ).toBe(false);
  });

  it("validates an explicit connected linear chain independent of array ordering", () => {
    const decisions = [
      decision({ id: "decision-3", outcome: "ACCEPTED", supersedesDecisionId: "decision-2" }),
      decision({ id: "decision-1", outcome: "ACCEPTED" }),
      decision({ id: "decision-2", outcome: "REJECTED", supersedesDecisionId: "decision-1" }),
    ];
    const value = dataset(decisions, [
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
    expect(validateEvidenceDataset(value, researchState).valid).toBe(true);
    expect(
      getEffectiveEvidenceAdmissionDecision(
        value,
        researchState,
        "observation-1",
      ),
    ).toMatchObject({ valid: true, value: { id: "decision-3" } });
  });

  it.each([
    [
      "cross-source predecessor",
      [
        decision(),
        decision({
          id: "decision-2",
          observationId: "observation-2",
          supersedesDecisionId: "decision-1",
        }),
      ],
    ],
    [
      "missing predecessor",
      [decision({ supersedesDecisionId: "missing-decision" })],
    ],
    [
      "branch",
      [
        decision(),
        decision({ id: "decision-2", supersedesDecisionId: "decision-1" }),
        decision({ id: "decision-3", supersedesDecisionId: "decision-1" }),
      ],
    ],
    [
      "cycle",
      [
        decision({ supersedesDecisionId: "decision-2" }),
        decision({ id: "decision-2", supersedesDecisionId: "decision-1" }),
      ],
    ],
    [
      "disconnected roots",
      [decision(), decision({ id: "decision-2" })],
    ],
  ])("rejects a malformed %s chain", (_name, decisions) => {
    expect(
      validateEvidenceDataset(dataset(decisions), researchState).valid,
    ).toBe(false);
  });

  it("rejects duplicate Evidence identity and multiple Evidence for one Observation", () => {
    const first = {
      id: "evidence-1",
      observationId: "observation-1",
      establishingDecisionId: "decision-1",
    };
    expect(
      validateEvidenceDataset(
        dataset([decision()], [first, { ...first, observationId: "observation-1" }]),
        researchState,
      ).valid,
    ).toBe(false);
    expect(
      validateEvidenceDataset(
        dataset(
          [
            decision(),
            decision({
              id: "decision-2",
              observationId: "observation-2",
              outcome: "ACCEPTED",
            }),
          ],
          [
            first,
            {
              id: "evidence-2",
              observationId: "observation-2",
              establishingDecisionId: "decision-2",
            },
            {
              id: "evidence-3",
              observationId: "observation-1",
              establishingDecisionId: "decision-1",
            },
          ],
        ),
        researchState,
      ).valid,
    ).toBe(false);
  });

  it("requires one accepted establishing decision for each Evidence and none for rejection-only history", () => {
    expect(
      validateEvidenceDataset(
        dataset([decision({ outcome: "REJECTED" })]),
        researchState,
      ).valid,
    ).toBe(true);
    expect(
      validateEvidenceDataset(
        dataset(
          [decision({ outcome: "REJECTED" })],
          [
            {
              id: "evidence-1",
              observationId: "observation-1",
              establishingDecisionId: "decision-1",
            },
          ],
        ),
        researchState,
      ).valid,
    ).toBe(false);
    expect(
      validateEvidenceDataset(
        dataset(
          [decision()],
          [
            {
              id: "evidence-1",
              observationId: "observation-2",
              establishingDecisionId: "decision-1",
            },
          ],
        ),
        researchState,
      ).valid,
    ).toBe(false);
    expect(
      validateEvidenceDataset(
        dataset([decision()], [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "missing",
          },
        ]),
        researchState,
      ).valid,
    ).toBe(false);
    expect(
      validateEvidenceDataset(
        dataset([], [
          {
            id: "evidence-1",
            observationId: "missing-observation",
            establishingDecisionId: "decision-1",
          },
        ]),
        researchState,
      ).valid,
    ).toBe(false);
  });

  it("rejects Evidence established by a later acceptance instead of the first accepted decision", () => {
    const decisions = [
      decision({ outcome: "ACCEPTED" }),
      decision({
        id: "decision-2",
        outcome: "REJECTED",
        supersedesDecisionId: "decision-1",
      }),
      decision({
        id: "decision-3",
        outcome: "ACCEPTED",
        supersedesDecisionId: "decision-2",
      }),
    ];
    expect(
      validateEvidenceDataset(
        dataset(decisions, [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-3",
          },
        ]),
        researchState,
      ).valid,
    ).toBe(false);
  });

  it("proposes the first ACCEPTED decision and Evidence together without mutating inputs", () => {
    const empty = createEmptyEvidenceDataset();
    const result = proposal(empty, {
      decisionId: "decision-1",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    expect(result).toMatchObject({
      valid: true,
      value: {
        decisions: [{ id: "decision-1", outcome: "ACCEPTED" }],
        evidence: [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-1",
          },
        ],
      },
    });
    expect(empty).toEqual({ decisions: [], evidence: [] });
  });

  it("proposes a first REJECTED decision without Evidence and does not infer a rejection from absence", () => {
    const result = proposal(createEmptyEvidenceDataset(), {
      decisionId: "decision-1",
      outcome: "REJECTED",
    });
    expect(result).toMatchObject({
      valid: true,
      value: {
        decisions: [{ outcome: "REJECTED" }],
        evidence: [],
      },
    });
    expect(
      getEffectiveEvidenceAdmissionDecision(
        createEmptyEvidenceDataset(),
        researchState,
        "observation-1",
      ),
    ).toEqual({ valid: true, value: undefined });
    expect(
      getEffectiveEvidenceAdmissionDecision(
        createEmptyEvidenceDataset(),
        researchState,
        "missing-observation",
      ),
    ).toMatchObject({ valid: false });
  });

  it("establishes Evidence only when a rejected-only history is later accepted", () => {
    const rejected = proposal(createEmptyEvidenceDataset(), {
      decisionId: "decision-1",
      outcome: "REJECTED",
    });
    if (!rejected.valid) throw new Error(rejected.error);
    const accepted = proposal(rejected.value, {
      decisionId: "decision-2",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    expect(accepted).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-1", outcome: "REJECTED" },
          {
            id: "decision-2",
            outcome: "ACCEPTED",
            supersedesDecisionId: "decision-1",
          },
        ],
        evidence: [
          { id: "evidence-1", establishingDecisionId: "decision-2" },
        ],
      },
    });
  });

  it("retains Evidence through rejection and restores the same identity on reacceptance", () => {
    const firstAccepted = proposal(createEmptyEvidenceDataset(), {
      decisionId: "decision-1",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    if (!firstAccepted.valid) throw new Error(firstAccepted.error);
    const rejected = proposal(firstAccepted.value, {
      decisionId: "decision-2",
      outcome: "REJECTED",
    });
    expect(rejected).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-1", outcome: "ACCEPTED" },
          {
            id: "decision-2",
            outcome: "REJECTED",
            supersedesDecisionId: "decision-1",
          },
        ],
        evidence: [{ id: "evidence-1", establishingDecisionId: "decision-1" }],
      },
    });
    if (!rejected.valid) throw new Error(rejected.error);
    expect(
      getEffectiveEvidenceAdmissionDecision(
        rejected.value,
        researchState,
        "observation-1",
      ),
    ).toMatchObject({ valid: true, value: { outcome: "REJECTED" } });

    const reaccepted = proposal(rejected.value, {
      decisionId: "decision-3",
      outcome: "ACCEPTED",
    });
    expect(reaccepted).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-1", outcome: "ACCEPTED" },
          { id: "decision-2", outcome: "REJECTED" },
          { id: "decision-3", outcome: "ACCEPTED" },
        ],
        evidence: [{ id: "evidence-1", establishingDecisionId: "decision-1" }],
      },
    });
  });

  it("reuses established Evidence on a later ACCEPTED judgment without rejection", () => {
    const accepted = proposal(createEmptyEvidenceDataset(), {
      decisionId: "decision-1",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    if (!accepted.valid) throw new Error(accepted.error);
    const acceptedAgain = proposal(accepted.value, {
      decisionId: "decision-2",
      outcome: "ACCEPTED",
    });
    expect(acceptedAgain).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-1", outcome: "ACCEPTED" },
          {
            id: "decision-2",
            outcome: "ACCEPTED",
            supersedesDecisionId: "decision-1",
          },
        ],
        evidence: [{ id: "evidence-1", establishingDecisionId: "decision-1" }],
      },
    });
  });

  it("does not mutate non-empty acknowledged input while proposing a decision", () => {
    const current = dataset([decision()], [
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
    const before = structuredClone(current);
    const result = proposal(current, {
      decisionId: "decision-2",
      outcome: "REJECTED",
    });
    expect(result).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-1", outcome: "ACCEPTED" },
          {
            id: "decision-2",
            outcome: "REJECTED",
            supersedesDecisionId: "decision-1",
          },
        ],
        evidence: [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-1",
          },
        ],
      },
    });
    expect(current).toEqual(before);
  });

  it("requires exact identities and actor attribution for each explicit proposal", () => {
    const empty = createEmptyEvidenceDataset();
    for (const judgment of [
      { decisionId: " ", observationId: "observation-1", actorAttribution: "actor", outcome: "REJECTED" },
      { decisionId: "decision-1", observationId: "missing", actorAttribution: "actor", outcome: "REJECTED" },
      { decisionId: "decision-1", observationId: "observation-1", actorAttribution: " ", outcome: "REJECTED" },
      { decisionId: "decision-1", observationId: "observation-1", actorAttribution: "actor", outcome: "PENDING" },
      { decisionId: "decision-1", observationId: "observation-1", actorAttribution: "actor", outcome: "ACCEPTED" },
      { decisionId: "decision-1", observationId: "observation-1", actorAttribution: "actor", outcome: "REJECTED", evidenceId: "evidence-1" },
    ]) {
      expect(
        proposeEvidenceAdmissionDecision(researchState, empty, judgment).valid,
      ).toBe(false);
    }
  });

  it("derives the predecessor from the terminal decision, not array order", () => {
    const existing = dataset(
      [
        decision({ id: "decision-2", outcome: "REJECTED", supersedesDecisionId: "decision-1" }),
        decision({ id: "decision-1", outcome: "ACCEPTED" }),
      ],
      [
        {
          id: "evidence-1",
          observationId: "observation-1",
          establishingDecisionId: "decision-1",
        },
      ],
    );
    const result = proposal(existing, {
      decisionId: "decision-3",
      outcome: "REJECTED",
    });
    expect(result).toMatchObject({
      valid: true,
      value: {
        decisions: [
          { id: "decision-2", supersedesDecisionId: "decision-1" },
          { id: "decision-1" },
          { id: "decision-3", supersedesDecisionId: "decision-2" },
        ],
      },
    });
  });

  it("rejects invalid complete proposals without changing acknowledged inputs", () => {
    const current = dataset([decision()], [
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
    const before = structuredClone(current);
    expect(
      proposal(current, {
        decisionId: "decision-2",
        actorAttribution: " ",
      }),
    ).toMatchObject({ valid: false });
    expect(current).toEqual(before);
  });

  it("enforces append-only preservation of decisions and established Evidence", () => {
    const acknowledged = dataset([decision()], [
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
    const validAppend = dataset(
      [
        decision(),
        decision({
          id: "decision-2",
          outcome: "REJECTED",
          supersedesDecisionId: "decision-1",
        }),
      ],
      acknowledged.evidence,
    );
    expect(
      validateEvidenceDatasetEvolution(
        acknowledged,
        validAppend,
        researchState,
      ).valid,
    ).toBe(true);

    const invalidProposals: EvidenceDataset[] = [
      dataset([], acknowledged.evidence),
      dataset([decision({ actorAttribution: "changed" })], acknowledged.evidence),
      dataset([decision({ outcome: "REJECTED" })], acknowledged.evidence),
      dataset([decision({ observationId: "observation-2" })], acknowledged.evidence),
      dataset([decision({ supersedesDecisionId: "missing" })], acknowledged.evidence),
      dataset([decision()], []),
      dataset(
        acknowledged.decisions,
        [{ ...acknowledged.evidence[0]!, id: "evidence-2" }],
      ),
      dataset(
        acknowledged.decisions,
        [{ ...acknowledged.evidence[0]!, observationId: "observation-2" }],
      ),
      dataset(
        acknowledged.decisions,
        [{ ...acknowledged.evidence[0]!, establishingDecisionId: "other-decision" }],
      ),
    ];
    for (const invalidProposal of invalidProposals) {
      expect(
        validateEvidenceDatasetEvolution(
          acknowledged,
          invalidProposal,
          researchState,
        ).valid,
      ).toBe(false);
    }
  });

  it("rejects a new proposal that reuses a semantic identity", () => {
    const current = dataset([decision()], [
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
    expect(
      proposal(current, {
        decisionId: "decision-1",
        outcome: "REJECTED",
      }).valid,
    ).toBe(false);
  });
});
