import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeMember,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ReviewedThemeChainMemberColumn } from "./ReviewedThemeChainMemberColumn.js";
import { ReviewedThemeChainStepList } from "./ReviewedThemeChainStepList.js";
import { memberContentFor, statusLabel } from "./reviewedThemeChainPresentation.js";

export function ReviewedThemeChainChapterDetail({
  detail,
  members,
  leftMemberId,
  rightMemberId,
  onSwap,
}: {
  readonly detail: ReviewedChapterThemeDetail;
  readonly members: readonly ReviewedThemeMember[];
  readonly leftMemberId: string;
  readonly rightMemberId: string;
  readonly onSwap: () => void;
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
        <div>
          <p className="theme-chain-chapter-number">第 {detail.sequenceNo} 章</p>
          <h3 id="theme-chain-detail-heading">{detail.themeName}</h3>
          <p><strong>{detail.themeShortLabel}</strong></p>
        </div>
        <button type="button" aria-label="交换主题链两侧" onClick={onSwap}>
          交换两侧
        </button>
      </div>
      <p className="theme-chain-question">{detail.commonQuestion}</p>
      {detail.compactQuestion && (
        <p className="theme-chain-compact-question">{detail.compactQuestion}</p>
      )}
      <p className="theme-chain-status" aria-label="研究状态">
        <strong>研究状态：</strong>{statusLabel(detail.researchStatus)}
      </p>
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
      <section className="theme-chain-transitions" aria-label="章节转换">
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
      </section>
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
        <section className="theme-chain-notes" aria-label="研究备注">
          <h4>研究备注</h4>
          {[...detail.notes]
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map((note) => (
              <section key={note.noteId}>
                <h5>{note.title}</h5>
                <p>{note.content}</p>
              </section>
            ))}
        </section>
      )}
      <ReviewedThemeChainStepList
        steps={detail.steps}
        leftMemberId={leftMemberId}
        rightMemberId={rightMemberId}
        members={members}
      />
    </article>
  );
}
