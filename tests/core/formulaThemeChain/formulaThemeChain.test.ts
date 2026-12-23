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
  validatePublishedThemeChainDetail,
  validateCoverageClaim,
  validateFormulaBookScope,
  validateThemeChainPublishedBundle,
  validatePublishedThemeChainRevision,
  validateScriptureReference,
  validateThemeChainScope,
  validateThemeChainProject,
  validateThemeFormula,
  type PublishedThemeChainRevision,
  type ThemeChainPublishedBundle,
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

  it("retains detached counterevidence without inventing an attachment-note rule", () => {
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

    const validSilentDetached = revision({
      detail: detail({
        branches: [branch("branch-1", {
          kind: "counterevidence",
          status: "detached",
          attachmentNote: null,
        })],
      }),
    });
    expect(validatePublishedThemeChainRevision(validSilentDetached).valid).toBe(true);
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
    const source = revision({
      attribution: [{
        contributionId: "contribution-1",
        authorId: "author-1",
        displayName: "Contributor",
        creditedNodeIds: ["node-1"],
        creditedBranchIds: ["branch-1"],
        creditedComparisonIds: ["comparison-1"],
      }],
    });
    const frozen = createFrozenPublishedRevision(source);
    expect(frozen).not.toBe(source);
    expect(frozen.detail).not.toBe(source.detail);
    expect(Object.isFrozen(frozen)).toBe(true);
    expect(Object.isFrozen(frozen.detail)).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes)).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes[0])).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes[0].references)).toBe(true);
    expect(Object.isFrozen(frozen.detail.nodes[0].references[0])).toBe(true);
    expect(Object.isFrozen(frozen.detail.branches)).toBe(true);
    expect(Object.isFrozen(frozen.detail.branches[0])).toBe(true);
    expect(Object.isFrozen(frozen.detail.branches[0].references)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0])).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].subject)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].left)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].left.references)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].right)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].right.references)).toBe(true);
    expect(Object.isFrozen(frozen.detail.comparisons[0].detail)).toBe(true);
    expect(Object.isFrozen(frozen.coverage)).toBe(true);
    expect(Object.isFrozen(frozen.coverage.claims)).toBe(true);
    expect(Object.isFrozen(frozen.coverage.claims[0])).toBe(true);
    expect(Object.isFrozen(frozen.coverage.claims[0].scope)).toBe(true);
    expect(Object.isFrozen(frozen.attribution)).toBe(true);
    expect(Object.isFrozen(frozen.attribution[0])).toBe(true);
    expect(Object.isFrozen(frozen.attribution[0].creditedNodeIds)).toBe(true);
    expect(Object.isFrozen(frozen.attribution[0].creditedBranchIds)).toBe(true);
    expect(Object.isFrozen(frozen.attribution[0].creditedComparisonIds)).toBe(true);
    expect(Object.isFrozen(frozen.review)).toBe(true);
    expect(frozen.detail.projectId).toBe("project-1");
    expect(frozen.detail.nodes[0].relationToPrevious).toBeNull();
    expect(frozen.detail.comparisons[0].detail.leftGodRelationshipChange).toBeNull();
    expect(frozen.detail.comparisons[0].detail.rightGodRelationshipChange).toBeNull();
    expect(Object.isFrozen(source)).toBe(false);
    expect(Object.isFrozen(source.detail)).toBe(false);
    expect(() => {
      (frozen.detail.nodes as unknown as { push(value: unknown): void }).push({});
    }).toThrow();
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
      counterevidence: 0,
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

  it("returns structured accumulated issues with stable codes and paths", () => {
    const result = validateScriptureReference({
      workCode: "",
      bookNumber: 0,
      chapterNumber: 0,
      absoluteChapterNumber: 0,
      verseStart: 5,
      verseEnd: 2,
    });
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    expect(result.issues.length).toBeGreaterThanOrEqual(5);
    expect(result.issues.every((item) => item.code.length > 0)).toBe(true);
    expect(result.issues.every((item) => item.entityKind === "scripture-reference")).toBe(true);
    expect(result.issues.map((item) => item.code)).toContain("scripture.work.empty");
    expect(result.issues.map((item) => item.code)).toContain("scripture.range.reversed");
    expect(result.issues.find((item) => item.code === "scripture.verseEnd.invalid")?.path)
      .toBeUndefined();
    expect(result.issues.find((item) => item.code === "scripture.range.reversed")?.path)
      .toBe("scripture.verseEnd");
    expect(Object.isFrozen(result.issues)).toBe(true);
    expect(validateScriptureReference({
      workCode: "",
      bookNumber: 0,
      chapterNumber: 0,
      absoluteChapterNumber: 0,
      verseStart: 5,
      verseEnd: 2,
    })).toEqual(result);
  });

  it("returns frozen valid success issues", () => {
    const result = validateScriptureReference(reference());
    expect(result).toEqual({ valid: true, issues: [] });
    expect(result.issues).toBeDefined();
    expect(Object.isFrozen(result.issues)).toBe(true);
  });

  it("rejects empty node, branch, and comparison passage references", () => {
    const result = validatePublishedThemeChainRevision(revision({
      detail: detail({
        nodes: [node("node-1", 1, { references: [] })],
        branches: [branch("branch-1", { references: [] })],
        comparisons: [
          comparison("comparison-1", {
            left: { label: "Left", references: [] },
            right: { label: "Right", references: [] },
          }),
        ],
      }),
    }));
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    expect(result.issues.map((item) => item.code)).toContain("node.references.empty");
    expect(result.issues.map((item) => item.code)).toContain("branch.references.empty");
    expect(result.issues.map((item) => item.code)).toContain("comparison.left.references.empty");
    expect(result.issues.map((item) => item.code)).toContain("comparison.right.references.empty");
  });

  it("reports comparison content fields at exact paths", () => {
    const result = validatePublishedThemeChainRevision(revision({
      detail: detail({
        comparisons: [comparison("comparison-1", {
          left: { label: " ", references: [reference()] },
          right: { label: " ", references: [reference()] },
          detail: {
            sharedQuestion: " ",
            leftSubject: "Left",
            rightSubject: "Right",
            leftAction: " ",
            rightAction: "Right",
            leftObject: "Left",
            rightObject: "Right",
            leftStateChange: " ",
            rightStateChange: " ",
            leftGodRelationshipChange: null,
            rightGodRelationshipChange: null,
            relationship: "unresolved",
            conclusion: " ",
          },
        })],
      }),
    }));
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    const byCode = new Map(result.issues.map((item) => [item.code, item.path]));
    expect(byCode.get("comparison.left.label.empty")).toBe("revision.detail.comparisons[0].left.label");
    expect(byCode.get("comparison.right.label.empty")).toBe("revision.detail.comparisons[0].right.label");
    expect(byCode.get("comparison.sharedQuestion.empty")).toBe("revision.detail.comparisons[0].detail.sharedQuestion");
    expect(byCode.get("comparison.leftAction.empty")).toBe("revision.detail.comparisons[0].detail.leftAction");
    expect(byCode.get("comparison.rightStateChange.empty")).toBe("revision.detail.comparisons[0].detail.rightStateChange");
    expect(byCode.get("comparison.conclusion.empty")).toBe("revision.detail.comparisons[0].detail.conclusion");
  });

  it("validates runtime enum boundaries independently", () => {
    expect(validateThemeChainProject({
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [],
      coverage: {
        completeness: "unknown" as ThemeChainProject["coverage"]["completeness"],
        claims: [{
          id: "claim-1",
          scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 1 },
          assessment: "unknown" as never,
          note: "",
        }],
        coverageNote: "",
      },
      publicationStatus: "unknown" as ThemeChainProject["publicationStatus"],
      currentRevisionId: null,
    }).valid).toBe(false);

    const invalidSubject = validatePublishedThemeChainRevision(revision({
      detail: detail({
        comparisons: [comparison("comparison-1", {
          subject: { kind: "unknown" } as never,
        })],
      }),
    }));
    expect(invalidSubject.valid).toBe(false);
    if (invalidSubject.valid) throw new Error("Expected invalid result");
    expect(invalidSubject.issues.map((item) => item.code)).toContain("comparison.subject.kind.invalid");
  });

  it("closes complete coverage gaps with adjoining examined claims", () => {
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
        claims: [
          {
            id: "claim-1",
            scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 5 },
            assessment: "link-supported",
            note: "",
          },
          {
            id: "claim-2",
            scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 6, chapterEnd: 10 },
            assessment: "counterevidence-observed",
            note: "",
          },
        ],
        coverageNote: "Complete",
      },
      publicationStatus: "published-complete",
      currentRevisionId: "revision-1",
    };
    expect(validateThemeChainProject(project).valid).toBe(true);

    const gap = validateThemeChainProject({
      ...project,
      coverage: {
        ...project.coverage,
        claims: [project.coverage.claims[0]],
      },
    });
    expect(gap.valid).toBe(false);
    if (gap.valid) throw new Error("Expected invalid result");
    expect(gap.issues.map((item) => item.code)).toContain("coverage.complete.gap");
  });

  it("rejects accepted-as-partial complete coverage and accepts an empty exploratory project", () => {
    expect(validatePublishedThemeChainRevision(revision({
      coverage: {
        completeness: "complete",
        claims: [],
        coverageNote: "Not partial",
      },
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted",
      },
    })).valid).toBe(false);

    const exploratory: ThemeChainProject = {
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [],
      coverage: { completeness: "exploratory", claims: [], coverageNote: "" },
      publicationStatus: "exploratory",
      currentRevisionId: null,
    };
    expect(validateThemeChainProject(exploratory).valid).toBe(true);
  });

  it("accumulates duplicate and missing attribution IDs", () => {
    const result = validatePublishedThemeChainRevision(revision({
      attribution: [{
        contributionId: "contribution-1",
        authorId: "author-1",
        displayName: "Contributor",
        creditedNodeIds: ["node-1", "node-1", "missing-node"],
        creditedBranchIds: ["branch-1", "branch-1", "missing-branch"],
        creditedComparisonIds: ["comparison-1", "comparison-1", "missing-comparison"],
      }, {
        contributionId: "contribution-1",
        authorId: "author-2",
        displayName: "Contributor 2",
        creditedNodeIds: [],
        creditedBranchIds: [],
        creditedComparisonIds: [],
      }],
    }));
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    const codes = result.issues.map((item) => item.code);
    expect(codes).toContain("attribution.contributionId.duplicate");
    expect(codes).toContain("attribution.node.duplicate");
    expect(codes).toContain("attribution.branch.duplicate");
    expect(codes).toContain("attribution.comparison.duplicate");
    expect(codes).toContain("attribution.node.missing");
    expect(codes).toContain("attribution.branch.missing");
    expect(codes).toContain("attribution.comparison.missing");
  });

  it("validates a published bundle and its cross-entity consistency", () => {
    const formula: ThemeFormula = {
      id: "formula-1",
      expression: "N+644",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-1"],
    };
    const project: ThemeChainProject = {
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [],
      coverage: {
        completeness: "partial",
        claims: [],
        coverageNote: "Partial",
      },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-1",
    };
    const bundle: ThemeChainPublishedBundle = {
      formula,
      project: { ...project, formulaId: "missing" },
      revision: revision(),
    };
    expect(validateThemeChainPublishedBundle(bundle).valid).toBe(false);

    const validBundle: ThemeChainPublishedBundle = {
      formula,
      project,
      revision: revision({
        projectId: "project-1",
        detail: detail({ projectId: "project-1" }),
      }),
    };
    expect(validateThemeChainPublishedBundle(validBundle).valid).toBe(true);

    const mismatched = validateThemeChainPublishedBundle({
      ...validBundle,
      project: { ...project, formulaId: "missing", id: "project-2" },
      formula: { ...formula, projectIds: ["other"] },
    });
    expect(mismatched.valid).toBe(false);
    if (mismatched.valid) throw new Error("Expected invalid result");
    expect(mismatched.issues.map((item) => item.code)).toContain("bundle.formulaProjectMismatch");
    expect(mismatched.issues.map((item) => item.code)).toContain("bundle.formulaProjectMissing");
  });

  it("accepts direct published-partial and published-complete bundles", () => {
    const formula: ThemeFormula = {
      id: "formula-1",
      expression: "N+644",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-1"],
    };
    const partialProject: ThemeChainProject = {
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "Partial" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-1",
    };
    const partialRevision = revision({
      projectId: "project-1",
      detail: detail({ projectId: "project-1" }),
      coverage: { completeness: "partial", claims: [], coverageNote: "Partial" },
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted",
      },
    });
    expect(validateThemeChainPublishedBundle({
      formula,
      project: partialProject,
      revision: partialRevision,
    }).valid).toBe(true);

    const completeProject: ThemeChainProject = {
      ...partialProject,
      coverage: { completeness: "complete", claims: [], coverageNote: "Complete" },
      publicationStatus: "published-complete",
      currentRevisionId: "revision-2",
    };
    const completeRevision = revision({
      id: "revision-2",
      projectId: "project-1",
      detail: detail({ projectId: "project-1" }),
      coverage: { completeness: "complete", claims: [], coverageNote: "Complete" },
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted",
        note: "Accepted",
      },
    });
    expect(validateThemeChainPublishedBundle({
      formula,
      project: completeProject,
      revision: completeRevision,
    }).valid).toBe(true);
  });

  it("accumulates Formula, Project, Revision and cross-entity Bundle issues", () => {
    const formula: ThemeFormula = {
      id: "formula-1",
      expression: "",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [],
      targetScopes: [],
      status: "unknown" as ThemeFormula["status"],
      projectIds: ["other"],
    };
    const project: ThemeChainProject = {
      id: "project-1",
      formulaId: "missing",
      title: " ",
      summary: "Summary",
      declaredScopes: [],
      coverage: { completeness: "unknown" as never, claims: [], coverageNote: "" },
      publicationStatus: "unknown" as ThemeChainProject["publicationStatus"],
      currentRevisionId: "revision-1",
    };
    const invalidRevision = revision({
      id: " ",
      projectId: "other",
      detail: detail({
        projectId: "project-1",
        nodes: [node("node-1", 1, { title: " " })],
      }),
    });
    const result = validateThemeChainPublishedBundle({
      formula,
      project,
      revision: invalidRevision,
    });
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "formula",
      path: "bundle.formula.status",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "project.title.empty",
      entityKind: "project",
      path: "bundle.project.title",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "coverage",
      path: "bundle.project.coverage.completeness",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "node.title.empty",
      entityKind: "node",
      path: "bundle.revision.detail.nodes[0].title",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "bundle.formulaProjectMismatch",
      entityKind: "bundle",
      path: "bundle.project.formulaId",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "bundle.formulaProjectMissing",
      entityKind: "bundle",
      path: "bundle.formula.projectIds",
    }));
  });

  it("counts counterevidence independently and preserves branch source order", () => {
    const branches = [
      branch("branch-1", { kind: "branch", status: "attached" }),
      branch("branch-2", { kind: "counterevidence", status: "detached" }),
      branch("branch-3", { kind: "counterevidence", status: "contested" }),
    ];
    const summary = summarizeBranchStatuses(branches);
    expect(summary.counterevidence).toBe(2);
    expect(summary.detached).toBe(1);
    expect(summary.contested).toBe(1);
  });

  it("validates every remaining runtime enum boundary", () => {
    const coverageClaimRevision = revision({
      coverage: {
        completeness: "partial",
        claims: [{
          id: "claim-1",
          scope: { workCode: "CUVS", bookNumber: 1, chapterStart: 1, chapterEnd: 1 },
          assessment: "unknown" as never,
          note: "Unknown",
        }],
        coverageNote: "Partial",
      },
    });
    const coverageClaimResult = validatePublishedThemeChainRevision(coverageClaimRevision);
    expect(coverageClaimResult.valid).toBe(false);
    expect(coverageClaimResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "coverage-claim",
      path: "revision.coverage.claims[0].assessment",
    }));

    const nodeRevision = revision({
      detail: detail({
        nodes: [node("node-1", 1, {
          evidenceStatus: "unknown" as never,
          relationToPrevious: "unknown" as never,
        })],
      }),
    });
    const nodeResult = validatePublishedThemeChainRevision(nodeRevision);
    expect(nodeResult.valid).toBe(false);
    expect(nodeResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "node",
      path: "revision.detail.nodes[0].evidenceStatus",
    }));
    expect(nodeResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "node",
      path: "revision.detail.nodes[0].relationToPrevious",
    }));

    const branchRevision = revision({
      detail: detail({
        branches: [branch("branch-1", {
          status: "unknown" as never,
          kind: "unknown" as never,
          evidenceStatus: "unknown" as never,
        })],
      }),
    });
    const branchResult = validatePublishedThemeChainRevision(branchRevision);
    expect(branchResult.valid).toBe(false);
    expect(branchResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "branch",
      path: "revision.detail.branches[0].status",
    }));
    expect(branchResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "branch",
      path: "revision.detail.branches[0].kind",
    }));
    expect(branchResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "branch",
      path: "revision.detail.branches[0].evidenceStatus",
    }));

    const comparisonRevision = revision({
      detail: detail({
        comparisons: [comparison("comparison-1", {
          detail: {
            ...comparison().detail,
            relationship: "unknown" as never,
          },
          assessment: "unknown" as never,
          evidenceStatus: "unknown" as never,
        })],
      }),
    });
    const comparisonResult = validatePublishedThemeChainRevision(comparisonRevision);
    expect(comparisonResult.valid).toBe(false);
    expect(comparisonResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "comparison",
      path: "revision.detail.comparisons[0].detail.relationship",
    }));
    expect(comparisonResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "comparison",
      path: "revision.detail.comparisons[0].assessment",
    }));
    expect(comparisonResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "comparison",
      path: "revision.detail.comparisons[0].evidenceStatus",
    }));

    const completenessResult = validatePublishedThemeChainRevision(revision({
      coverage: {
        completeness: "unknown" as never,
        claims: [],
        coverageNote: "Unknown",
      },
    }));
    expect(completenessResult.valid).toBe(false);
    expect(completenessResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "coverage",
      path: "revision.coverage.completeness",
    }));

    const decisionResult = validatePublishedThemeChainRevision(revision({
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "unknown" as never,
        note: "Unknown",
      },
    }));
    expect(decisionResult.valid).toBe(false);
    expect(decisionResult.issues).toContainEqual(expect.objectContaining({
      code: "enum.invalid",
      entityKind: "review",
      path: "revision.review.decision",
    }));
  });

  it("covers every Bundle cross-entity issue code", () => {
    const formula: ThemeFormula = {
      id: "formula-1",
      expression: "N+644",
      title: "Formula",
      summary: "Summary",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-1"],
    };
    const project: ThemeChainProject = {
      id: "project-1",
      formulaId: "formula-1",
      title: "Project",
      summary: "Summary",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "Partial" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-1",
    };
    const validBundle: ThemeChainPublishedBundle = {
      formula,
      project,
      revision: revision({
        projectId: "project-1",
        detail: detail({ projectId: "project-1" }),
      }),
    };

    const mismatches: ReadonlyArray<{ readonly bundle: ThemeChainPublishedBundle; readonly code: string; readonly path: string }> = [
      {
        bundle: { ...validBundle, project: { ...project, formulaId: "missing" } },
        code: "bundle.formulaProjectMismatch",
        path: "bundle.project.formulaId",
      },
      {
        bundle: { ...validBundle, formula: { ...formula, projectIds: ["other"] } },
        code: "bundle.formulaProjectMissing",
        path: "bundle.formula.projectIds",
      },
      {
        bundle: { ...validBundle, project: { ...project, currentRevisionId: "other" } },
        code: "bundle.currentRevisionMismatch",
        path: "bundle.project.currentRevisionId",
      },
      {
        bundle: { ...validBundle, revision: revision({ projectId: "other", detail: detail({ projectId: "project-1" }) }) },
        code: "bundle.revisionProjectMismatch",
        path: "bundle.revision.projectId",
      },
      {
        bundle: { ...validBundle, revision: revision({ projectId: "project-1", detail: detail({ projectId: "other" }) }) },
        code: "bundle.detailProjectMismatch",
        path: "bundle.revision.detail.projectId",
      },
      {
        bundle: {
          ...validBundle,
          project: { ...project, publicationStatus: "published-complete", coverage: { completeness: "partial", claims: [], coverageNote: "" } },
          revision: revision({
            projectId: "project-1",
            detail: detail({ projectId: "project-1" }),
            coverage: { completeness: "partial", claims: [], coverageNote: "Partial" },
          }),
        },
        code: "bundle.publicationCoverageMismatch",
        path: "bundle.project.coverage.completeness",
      },
      {
        bundle: {
          ...validBundle,
          project: { ...project, publicationStatus: "published-complete", coverage: { completeness: "complete", claims: [], coverageNote: "Complete" } },
          revision: revision({
            projectId: "project-1",
            detail: detail({ projectId: "project-1" }),
            review: {
              structuralReviewPassed: true,
              editorialReviewPassed: true,
              decision: "accepted-as-partial",
              note: "Partial",
            },
          }),
        },
        code: "bundle.reviewCoverageMismatch",
        path: "bundle.revision.review.decision",
      },
    ];

    mismatches.forEach(({ bundle, code, path }) => {
      const result = validateThemeChainPublishedBundle(bundle);
      expect(result.valid).toBe(false);
      if (result.valid) throw new Error("Expected invalid result");
      expect(result.issues.map((issue) => issue.code)).toContain(code);
      expect(result.issues).toContainEqual(expect.objectContaining({
        code,
        entityKind: "bundle",
        path,
      }));
    });
  });

  it("validates review booleans at runtime", () => {
    const result = validatePublishedThemeChainRevision(revision({
      review: {
        structuralReviewPassed: "true" as never,
        editorialReviewPassed: 1 as never,
        decision: "accepted",
        note: "Runtime check",
      },
    }));
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "review.structuralReviewPassed.invalid",
      entityKind: "review",
      path: "revision.review.structuralReviewPassed",
    }));
    expect(result.issues).toContainEqual(expect.objectContaining({
      code: "review.editorialReviewPassed.invalid",
      entityKind: "review",
      path: "revision.review.editorialReviewPassed",
    }));
    expect(result.issues.map((issue) => issue.code)).not.toContain("review.accepted.requiresStructural");
    expect(result.issues.map((issue) => issue.code)).not.toContain("review.accepted.requiresEditorial");
  });

  it("freezes individual validation issues", () => {
    const result = validatePublishedThemeChainRevision(revision({
      detail: detail({ nodes: [node("node-1", 1, { title: " " })] }),
    }));
    expect(result.valid).toBe(false);
    if (result.valid) throw new Error("Expected invalid result");
    expect(result.issues.every((issue) => Object.isFrozen(issue))).toBe(true);
    const titleIssue = result.issues.find((issue) => issue.code === "node.title.empty");
    expect(titleIssue).toBeDefined();
    if (titleIssue) {
      expect(() => {
        (titleIssue as unknown as { code: string }).code = "changed";
      }).toThrow();
    }
  });

  it("enforces the ReadonlyMap helper boundary and freezes grouped values", () => {
    const branches = [
      branch("branch-1", { parentNodeId: "node-1" }),
      branch("branch-2", { parentNodeId: "node-1" }),
    ];
    const grouped = groupBranchesByParentNode(branches);
    expect(grouped.get("node-1")).toHaveLength(2);
    expect(Object.isFrozen(grouped.get("node-1"))).toBe(true);
    expect(Object.isFrozen(grouped)).toBe(true);
    expect(() => {
      (grouped as unknown as Map<string, readonly ThemeChainBranch[]>).set(
        "node-2",
        [branch("branch-3", { parentNodeId: "node-2" })],
      );
    }).toThrow();
  });

  it("orders a representative nested invalid Revision deterministically", () => {
    const invalid = revision({
      detail: detail({
        nodes: [node("node-1", 1, {
          title: " ",
          evidenceStatus: "unknown" as never,
        })],
        branches: [branch("branch-1", {
          title: " ",
          status: "unknown" as never,
        })],
        comparisons: [comparison("comparison-1", {
          left: { label: " ", references: [reference()] },
          detail: {
            ...comparison().detail,
            sharedQuestion: " ",
            relationship: "unknown" as never,
          },
        })],
      }),
      coverage: {
        completeness: "unknown" as never,
        claims: [],
        coverageNote: "Unknown",
      },
    });
    const first = validatePublishedThemeChainRevision(invalid);
    const second = validatePublishedThemeChainRevision(invalid);
    expect(first.valid).toBe(false);
    expect(second.valid).toBe(false);
    if (first.valid || second.valid) throw new Error("Expected invalid result");
    expect(second.issues).toEqual(first.issues);
    expect(first.issues.map((issue) => `${issue.code}@${issue.path ?? ""}`)).toEqual([
      "node.title.empty@revision.detail.nodes[0].title",
      "enum.invalid@revision.detail.nodes[0].evidenceStatus",
      "branch.title.empty@revision.detail.branches[0].title",
      "enum.invalid@revision.detail.branches[0].status",
      "comparison.left.label.empty@revision.detail.comparisons[0].left.label",
      "comparison.sharedQuestion.empty@revision.detail.comparisons[0].detail.sharedQuestion",
      "enum.invalid@revision.detail.comparisons[0].detail.relationship",
      "enum.invalid@revision.coverage.completeness",
    ]);
  });
});
