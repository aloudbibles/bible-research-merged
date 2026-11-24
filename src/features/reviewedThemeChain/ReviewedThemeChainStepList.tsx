import type {
  ReviewedThemeMember,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { stepContentFor } from "./reviewedThemeChainPresentation.js";

function referenceKindLabel(kind: string): string {
  const labels: Record<string, string> = {
    VERSE: "经节",
    VERSE_RANGE: "经节范围",
    MULTI_RANGE: "多范围",
    WHOLE_CHAPTER: "整章",
    NARRATIVE_SCOPE: "叙事范围",
    NONE: "无引用",
    UNPARSEABLE: "无法解析",
  };
  return labels[kind] ?? kind;
}

export function ReviewedThemeChainStepList({
  steps,
  leftMemberId,
  rightMemberId,
  members,
  selectedStepId,
  onStepSelect,
}: {
  readonly steps: readonly ReviewedThemeStep[];
  readonly leftMemberId: string;
  readonly rightMemberId: string;
  readonly members: readonly ReviewedThemeMember[];
  readonly selectedStepId?: string | null;
  readonly onStepSelect?: (stepId: string, memberAnchors: Record<string, readonly import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeAnchor[]>) => void;
}) {
  const ordered = [...steps].sort((a, b) => a.displayOrder - b.displayOrder);
  const memberById = new Map(members.map((member) => [member.memberId, member]));

  return (
    <details className="theme-chain-steps">
      <summary>查看详细研究步骤（{ordered.length}）</summary>
      <ol>
        {ordered.map((step) => {
          const left = stepContentFor(step, leftMemberId);
          const right = stepContentFor(step, rightMemberId);
          return (
            <li
              key={step.themeStepId}
              className={[
                "theme-chain-step",
                `row-${step.rowType}`,
                selectedStepId === step.themeStepId ? "selected" : "",
              ].filter(Boolean).join(" ")}
            >
              <div className="theme-chain-step-heading">
                <strong>{step.sourceRowType}</strong>
                {step.stepNo !== null && <span>步骤 {step.stepNo}</span>}
                <span>{step.rowType}</span>
              </div>
              <button
                type="button"
                className="theme-chain-step-select"
                aria-pressed={selectedStepId === step.themeStepId}
                aria-label={`选择步骤 ${step.stepNo ?? step.displayOrder}`}
                onClick={() => onStepSelect?.(step.themeStepId, {
                  [leftMemberId]: stepContentFor(step, leftMemberId)?.anchors ?? [],
                  [rightMemberId]: stepContentFor(step, rightMemberId)?.anchors ?? [],
                })}
              >
                聚焦此步骤
              </button>
              {step.focus && <p><strong>焦点：</strong>{step.focus}</p>}
              {step.correspondence && <p><strong>对应：</strong>{step.correspondence}</p>}
              {step.strengthLabel && <p><strong>强度：</strong>{step.strengthLabel}</p>}
              {step.anomaly && <p><strong>异常：</strong>{step.anomaly}</p>}
              {step.interpretation && <p><strong>解释：</strong>{step.interpretation}</p>}
              <div className="theme-chain-step-members">
                {[leftMemberId, rightMemberId].map((memberId, index) => {
                  const content = index === 0 ? left : right;
                  const member = memberById.get(memberId);
                  return (
                    <section key={memberId} className="theme-chain-step-member">
                      <h5>{member?.bookLabel ?? "成员缺失"}</h5>
                      {content ? (
                        <>
                          {content.observation && <p>{content.observation}</p>}
                          {content.sourceReference &&
                            content.referenceKind !== "NONE" && (
                              <p className="theme-chain-reference">
                                <span>{referenceKindLabel(content.referenceKind)}</span>
                                {content.sourceReference}
                              </p>
                            )}
                        </>
                      ) : <p>成员观察缺失</p>}
                    </section>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
