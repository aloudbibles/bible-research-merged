import { describe, expect, it } from "vitest";
import {
  createFrozenPublishedRevision,
  findBranchById,
  findComparisonById,
  findEntityById,
  findNodeById,
  getBranchesForParentNode,
  groupBranchesByParentNode,
  isThemeChainScopeExamined,
  locateComparisonForBranch,
  locateComparisonForNode,
  locateComparisonForSubject,
  summarizeBranchStatuses,
  validateCoverageClaim,
  validateFormulaBookScope,
  validatePublishedThemeChainRevision,
  validateScriptureReference,
  validateThemeChainScope,
  validateThemeChainProject,
  validateThemeFormula,
  type PublishedThemeChainRevision,
  type ScriptureReference,
  type ThemeChainBranch,
  type ThemeChainCoverage,
  type ThemeChainDetail,
  type ThemeChainNode,
  type ThemeChainParallelComparison,
  type ThemeChainProject,
  type ThemeFormula,
} from "../../../src/core/formulaThemeChain/index.js";

function reference(
  overrides: Partial<ScriptureReference> = {},
): ScriptureReference {
  return {
    workCode: "CUVS",
    bookNumber: 1,
    chapterNumber: 1,
    absoluteChapterNumber: 1,
    verseStart: 1,
    verseEnd: 3,
    ...overrides,
  };
}

function node(
  id = "node-1",
  order = 1,
  overrides: Partial<ThemeChainNode> = {},
): ThemeChainNode {
  return {
    id,
    order,
    title: `Node ${id}`,
    explanation: "Node explanation",
    references: [reference()],
    relationToPrevious: null,
    evidenceStatus: "supported",
    ...overrides,
  };
}

function branch(
  id = "branch-1",
  overrides: Partial<ThemeChainBranch> = {},
): ThemeChainBranch {
  return {
    id,
    parentNodeId: "node-1",
    title: `Branch ${id}`,
    references: [reference({ chapterNumber: 2, absoluteChapterNumber: 2 })],
    kind: "branch",
    status: "attached",
    observation: "Branch observation",
    attachmentNote: null,
    targetNodeId: null,
    evidenceStatus: "supported",
    comparisonId: null,
    ...overrides,
  };
}

function comparison(
  id = "comparison-1",
  overrides: Partial<ThemeChainParallelComparison> = {},
): ThemeChainParallelComparison {
  return {
    id,
    subject: { kind: "node", nodeId: "node-1" },
    left: { label: "Left", references: [reference()] },
    right: {
      label: "Right",
      references: [reference({ chapterNumber: 2, absoluteChapterNumber: 2 })],
    },
    detail: {
      sharedQuestion: "Question",
      leftSubject: "Left subject",
      rightSubject: "Right subject",
      leftAction: "Left action",
      rightAction: "Right action",
      leftObject: "Left object",
      rightObject: "Right object",
      leftStateChange: "Left change",
      rightStateChange: "Right change",
      leftGodRelationshipChange: null,
      rightGodRelationshipChange: null,
      relationship: "same-direction",
      conclusion: "Conclusion",
    },
    assessment: "supported",
    evidenceStatus: "supported",
    ...overrides,
  };
}

function detail(overrides: Partial<ThemeChainDetail> = {}): ThemeChainDetail {
  return {
    projectId: "project-1",
    title: "Project detail",
    summary: "Summary",
    nodes: [node()],
    branches: [branch()],
    comparisons: [comparison()],
    ...overrides,
  };
}

function revision(
  overrides: Partial<PublishedThemeChainRevision> = {},
): PublishedThemeChainRevision {
  return {
    id: "revision-1",
    projectId: "project-1",
    revisionNumber: 1,
    detail: detail(),
    coverage: {
      completeness: "partial",
      claims: [
        {
          id: "claim-1",
          scope: {
            workCode: "CUVS",
            bookNumber: 1,
            chapterStart: 1,
            chapterEnd: 3,
          },
          assessment: "link-supported",
          note: "Covered",
        },
      ],
      coverageNote: "Partial pilot",
    },
    attribution: [],
    review: {
      structuralReviewPassed: true,
      editorialReviewPassed: true,
      decision: "accepted-as-partial",
      note: "Accepted",
    },
    contentHash: "sha256:test",
    ...overrides,
  };
}

describe("Formula Index and Theme Chain V1 pure types", () => {
  it("validates canonical Scripture references", () => {
    expect(validateScriptureReference(reference()).valid).toBe(true);
    expect(validateScriptureReference(reference({ workCode: "" })).valid).toBe(false);
    expect(validateScriptureReference(reference({ verseEnd: 0 })).valid).toBe(false);
    expect(validateScriptureReference(reference({ absoluteChapterNumber: 51 })).valid).toBe(false);
    expect(validateScriptureReference(reference({
      bookNumber: 2,
      chapterNumber: 1,
      absoluteChapterNumber: 51,
    })).valid).toBe(true);
  });

  it("validates scopes and formula book scopes", () => {
    expect(validateThemeChainScope({
      workCode: "CUVS",
      bookNumber: 1,
      chapterStart: 1,
      chapterEnd: 50,
    }).valid).toBe(true);
    expect(validateThemeChainScope({
      workCode: "CUVS",
      bookNumber: 1,
      chapterStart: 51,
      chapterEnd: 50,
    }).valid).toBe(false);
    expect(validateFormulaBookScope({
      workCode: "CUVS",
      bookNumbers: [1, 2],
    }).valid).toBe(true);
    expect(validateFormulaBookScope({
      workCode: "CUVS",
      bookNumbers: [1, 1],
    }).valid).toBe(false);
  });

  it("validates a formula entity and coverage claim", () => {
    const formula: ThemeFormula = {
      id: "formula-1",
      expression: "N+644",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [{ workCode: "CUVS", bookNumbers: [1, 2] }],
      targetScopes: [{ workCode: "CUVS", bookNumbers: [40, 43] }],
      status: "active",
      projectIds: ["project-1"],
    };
    expect(validateThemeFormula(formula).valid).toBe(true);
    expect(validateThemeFormula({ ...formula, projectIds: ["project-1", "project-1"] }).valid).toBe(false);
    expect(validateCoverageClaim({
      id: "claim-1",
      scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 50 },
      assessment: "link-supported",
      note: "Supported",
    }).valid).toBe(true);
  });

  it("accepts a minimal valid published revision", () => {
    expect(validatePublishedThemeChainRevision(revision()).valid).toBe(true);
  });

  it("rejects empty revision and project IDs", () => {
    expect(validatePublishedThemeChainRevision(revision({ id: " " })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({ projectId: "" })).valid).toBe(false);
  });

  it("rejects duplicate node, branch, and comparison IDs", () => {
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        nodes: [node("node-1"), node("node-1", 2)],
      }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        branches: [branch("branch-1"), branch("branch-1")],
      }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        comparisons: [comparison("comparison-1"), comparison("comparison-1")],
      }),
    })).valid).toBe(false);
  });

  it("requires positive unique strictly increasing node order", () => {
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({ nodes: [node("node-1", 1), node("node-2", 1)] }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({ nodes: [node("node-1", 2), node("node-2", 1)] }),
    })).valid).toBe(false);
  });

  it("rejects invalid branch parent, target, and comparison references", () => {
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({ branches: [branch("branch-1", { parentNodeId: "missing" })] }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({ branches: [branch("branch-1", { targetNodeId: "missing" })] }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({ branches: [branch("branch-1", { comparisonId: "missing" })] }),
    })).valid).toBe(false);
  });

  it("rejects comparisons with missing subjects or empty passages", () => {
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        comparisons: [comparison("comparison-1", {
          subject: { kind: "branch", branchId: "missing" },
        })],
      }),
    })).valid).toBe(false);
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        comparisons: [comparison("comparison-1", {
          left: { label: "Left", references: [] },
        })],
      }),
    })).valid).toBe(false);
  });

  it("requires complete coverage to contain no unexamined claims", () => {
    const complete = revision({
      coverage: {
        completeness: "complete",
        claims: [{
          id: "claim-1",
          scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 50 },
          assessment: "unexamined",
          note: "",
        }],
        coverageNote: "Complete",
      },
    });
    expect(validatePublishedThemeChainRevision(complete).valid).toBe(false);
  });

  it("requires accepted-as-partial coverage note", () => {
    const result = validatePublishedThemeChainRevision(revision({
      coverage: {
        completeness: "partial",
        claims: [],
        coverageNote: " ",
      },
    }));
    expect(result.valid).toBe(false);
  });

  it("retains counterevidence and rejects silent detached counterevidence", () => {
    const validCounterevidence = revision({
      detail: detail({
        branches: [branch("branch-1", {
          kind: "counterevidence",
          status: "detached",
          attachmentNote: "Explicitly retained as counterevidence",
        })],
      }),
    });
    expect(validatePublishedThemeChainRevision(validCounterevidence).valid).toBe(true);

    const silentDetached = revision({
      detail: detail({
        branches: [branch("branch-1", {
          kind: "counterevidence",
          status: "detached",
          attachmentNote: null,
        })],
      }),
    });
    expect(validatePublishedThemeChainRevision(silentDetached).valid).toBe(false);
  });

  it("rejects attribution credits for missing entities", () => {
    const result = validatePublishedThemeChainRevision(revision({
      attribution: [{
        contributionId: "contribution-1",
        authorId: "author-1",
        displayName: "Contributor",
        creditedNodeIds: ["missing-node"],
        creditedBranchIds: [],
        creditedComparisonIds: [],
      }],
    }));
    expect(result.valid).toBe(false);
  });

  it("accepts attribution credits for existing entities", () => {
    expect(validatePublishedThemeChainRevision(revision({
      attribution: [{
        contributionId: "contribution-1",
        authorId: "author-1",
        displayName: "Contributor",
        creditedNodeIds: ["node-1"],
        creditedBranchIds: ["branch-1"],
        creditedComparisonIds: ["comparison-1"],
      }],
    })).valid).toBe(true);
  });

  it("deep-freezes a construction copy", () => {
    const source = revision();
    const frozen = createFrozenPublishedRevision(source);
    expect(frozen).not.toBe(source);
    expect(frozen.detail).not.toBe(source.detail);
    expect(Object.isFrozen(frozen)).toBe(true);
    expect(Object.isFrozen(frozen.detail)).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes)).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes[0])).toBe(true);
  });

  it("provides entity lookup helpers", () => {
    const detailValue = detail();
    expect(findEntityById(detailValue.nodes, "node-1")?.id).toBe("node-1");
    expect(findEntityById(detailValue.nodes, "missing")).toBeNull();
    expect(findNodeById(detailValue, "node-1")?.id).toBe("node-1");
    expect(findBranchById(detailValue, "branch-1")?.id).toBe("branch-1");
    expect(findComparisonById(detailValue, "comparison-1")?.id).toBe("comparison-1");
  });

  it("determines whether scopes have been examined", () => {
    const coverage: ThemeChainCoverage = {
      completeness: "partial",
      claims: [{
        id: "claim-1",
        scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 10 },
        assessment: "partially-supported",
        note: "Examined",
      }],
      coverageNote: "",
    };
    expect(isThemeChainScopeExamined({
      workCode: "CUVS",
      bookNumber: 1,
      chapterStart: 5,
      chapterEnd: 15,
    }, coverage)).toBe(true);
    expect(isThemeChainScopeExamined({
      workCode: "CUVS",
      bookNumber: 2,
      chapterStart: 1,
      chapterEnd: 5,
    }, coverage)).toBe(false);
  });

  it("groups branches by parent node without mutating source", () => {
    const branches = [
      branch("branch-1"),
      branch("branch-2", { parentNodeId: "node-1" }),
      branch("branch-3", { parentNodeId: "node-2" }),
    ];
    const grouped = groupBranchesByParentNode(branches);
    expect(grouped.get("node-1")).toHaveLength(2);
    expect(grouped.get("node-2")).toHaveLength(1);
    expect(getBranchesForParentNode(branches, "node-1")).toHaveLength(2);
  });

  it("locates comparisons for nodes and branches", () => {
    const detailValue = detail({
      branches: [branch("branch-1")],
      comparisons: [
        comparison("node-comparison"),
        comparison("branch-comparison", {
          subject: { kind: "branch", branchId: "branch-1" },
          left: { label: "Left", references: [reference()] },
          right: { label: "Right", references: [reference({ chapterNumber: 3, absoluteChapterNumber: 3 })] },
        }),
      ],
    });
    expect(locateComparisonForNode(detailValue, "node-1")?.id).toBe("node-comparison");
    expect(locateComparisonForBranch(detailValue, "branch-1")?.id).toBe("branch-comparison");
    expect(locateComparisonForSubject(detailValue, {
      kind: "branch",
      branchId: "missing",
    })).toBeNull();
  });

  it("summarizes every branch status", () => {
    const summary = summarizeBranchStatuses([
      branch("1", { status: "attached" }),
      branch("2", { status: "partially-attached" }),
      branch("3", { status: "detached" }),
      branch("4", { status: "contested" }),
      branch("5", { status: "deferred" }),
    ]);
    expect(summary).toEqual({
      total: 5,
      attached: 1,
      partiallyAttached: 1,
      detached: 1,
      contested: 1,
      deferred: 1,
    });
  });

  it("rejects duplicate coverage claim IDs", () => {
    const duplicate = revision({
      coverage: {
        completeness: "partial",
        claims: [
          {
            id: "claim-1",
            scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 2 },
            assessment: "link-supported",
            note: "",
          },
          {
            id: "claim-1",
            scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 3, chapterEnd: 4 },
            assessment: "link-supported",
            note: "",
          },
        ],
        coverageNote: "Partial",
      },
    });
    expect(validatePublishedThemeChainRevision(duplicate).valid).toBe(false);
  });

  it("requires complete project coverage to cover every declared chapter interval", () => {
    const project: ThemeChainProject = {
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [{
        workCode: "CUVS",
        bookNumber: 1,
        chapterStart: 1,
        chapterEnd: 10,
      }],
      coverage: {
        completeness: "complete",
        claims: [{
          id: "claim-1",
          scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 5 },
          assessment: "link-supported",
          note: "Covered",
        }],
        coverageNote: "Gap remains",
      },
      publicationStatus: "published-complete",
      currentRevisionId: "revision-1",
    };
    expect(validateThemeChainProject(project).valid).toBe(false);
    expect(validateThemeChainProject({
      ...project,
      coverage: {
        ...project.coverage,
        claims: [
          project.coverage.claims[0],
          {
            id: "claim-2",
            scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 6, chapterEnd: 10 },
            assessment: "no-link-observed",
            note: "Examined with no link",
          },
        ],
      },
    }).valid).toBe(true);
  });

  it("rejects branch comparisons attached to the wrong subject", () => {
    expect(validatePublishedThemeChainRevision(revision({
      detail: detail({
        branches: [branch("branch-1", { comparisonId: "comparison-1" })],
        comparisons: [comparison("comparison-1", {
          subject: { kind: "node", nodeId: "node-1" },
        })],
      }),
    })).valid).toBe(false);
  });

  it("rejects duplicate attribution entity IDs", () => {
    expect(validatePublishedThemeChainRevision(revision({
      attribution: [{
        contributionId: "contribution-1",
        authorId: "author-1",
        displayName: "Contributor",
        creditedNodeIds: ["node-1", "node-1"],
        creditedBranchIds: [],
        creditedComparisonIds: [],
      }],
    })).valid).toBe(false);
  });

  it("rejects accepted revision decisions without both reviews", () => {
    expect(validatePublishedThemeChainRevision(revision({
      review: {
        structuralReviewPassed: false,
        editorialReviewPassed: true,
        decision: "accepted",
        note: "Accepted",
      },
    })).valid).toBe(false);
  });

  it("rejects runtime-invalid enum values", () => {
    expect(validateThemeFormula({
      id: "formula-1",
      expression: "N+644",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [],
      targetScopes: [],
      status: "unknown" as ThemeFormula["status"],
      projectIds: [],
    }).valid).toBe(false);
  });
});
