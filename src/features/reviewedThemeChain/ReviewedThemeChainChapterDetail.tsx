import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeMember,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ReviewedThemeChainMemberColumn } from "./ReviewedThemeChainMemberColumn.js";
import { ReviewedThemeChainStepList } from "./ReviewedThemeChainStepList.js";
import { memberContentFor } from "./reviewedThemeChainPresentation.js";

export function ReviewedThemeChainChapterDetail({
  detail,
  members,
  leftMemberId,
  rightMemberId,
  selectedStepId,
  onStepSelect,
}: {
  readonly detail: ReviewedChapterThemeDetail;
  readonly members: readonly ReviewedThemeMember[];
  readonly leftMemberId: string;
  readonly rightMemberId: string;
  readonly selectedStepId?: string | null;
  readonly onStepSelect?: (
    stepId: string,
    memberAnchors: Record<string, readonly import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeAnchor[]>,
  ) => void;
}) {
  const leftMember = members.find((member) => member.memberId === leftMemberId);
  const rightMember = members.find((member) => member.memberId === rightMemberId);
  if (!leftMember || !rightMember) return <p>成员投影缺失</p>;

  const negativeSteps = detail.steps.filter((step) =>
    step.rowType === "COUNTEREVIDENCE" ||
    step.rowType === "LIMITATION" ||
    step.rowType === "BACKGROUND",
  );

  return (
    <article className="theme-chain-detail" aria-labelledby="theme-chain-detail-heading">
      <div className="theme-chain-detail-heading">
        <h3 id="theme-chain-detail-heading">本章摘要</h3>
      </div>
      <p className="theme-chain-question">{detail.commonQuestion}</p>
      {detail.compactQuestion && detail.compactQuestion !== detail.commonQuestion && (
        <p className="theme-chain-compact-question">{detail.compactQuestion}</p>
      )}
      <div className="theme-chain-members">
        <ReviewedThemeChainMemberColumn
          member={leftMember}
          content={memberContentFor(detail, leftMemberId)}
        />
        <ReviewedThemeChainMemberColumn
          member={rightMember}
          content={memberContentFor(detail, rightMemberId)}
        />
      </div>
      <details className="theme-chain-transitions" aria-label="章节转换">
        <summary>查看章节转换说明</summary>
        <div className="theme-chain-transition-grid">
          <div>
            <strong>上一章如何进入本章</strong>
            {detail.incomingTransitions.length ? detail.incomingTransitions.map((item) =>
              <p key={item.transitionId}>{item.fromSequenceNo} → {item.toSequenceNo}：{item.transitionLabel}</p>,
            ) : <p>第1章无 incoming transition。</p>}
          </div>
          <div>
            <strong>本章如何推进到下一章</strong>
            {detail.outgoingTransitions.length ? detail.outgoingTransitions.map((item) =>
              <p key={item.transitionId}>{item.fromSequenceNo} → {item.toSequenceNo}：{item.transitionLabel}</p>,
            ) : <p>第16章无 outgoing transition。</p>}
          </div>
        </div>
      </details>
      <details className="theme-chain-counterevidence">
        <summary>
          反证与边界（{negativeSteps.length + (detail.boundaryCounterevidence ? 1 : 0)}）
        </summary>
        {detail.boundaryCounterevidence && (
          <section>
            <h4>章级反证与边界</h4>
            <p>{detail.boundaryCounterevidence}</p>
          </section>
        )}
        {negativeSteps.map((step) => (
          <section key={step.themeStepId}>
            <h4>{step.sourceRowType}</h4>
            {step.focus && <p>{step.focus}</p>}
            {step.anomaly && <p>{step.anomaly}</p>}
            {step.interpretation && <p>{step.interpretation}</p>}
          </section>
        ))}
      </details>
      {detail.notes.length > 0 && (
        <details className="theme-chain-notes" aria-label="研究备注">
          <summary>查看研究备注（{detail.notes.length}）</summary>
          {[...detail.notes]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((note) => (
              <section key={note.noteId}>
                <h5>{note.title}</h5>
                <p>{note.content}</p>
              </section>
            ))}
        </details>
      )}
      <ReviewedThemeChainStepList
        steps={detail.steps}
        leftMemberId={leftMemberId}
        rightMemberId={rightMemberId}
        members={members}
        selectedStepId={selectedStepId}
        onStepSelect={onStepSelect}
      />
    </article>
  );
}
