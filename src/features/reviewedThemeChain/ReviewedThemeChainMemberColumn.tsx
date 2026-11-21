import type {
  ReviewedChapterMemberContent,
  ReviewedThemeMember,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export function ReviewedThemeChainMemberColumn({
  member,
  content,
}: {
  readonly member: ReviewedThemeMember;
  readonly content: ReviewedChapterMemberContent | null;
}) {
  return (
    <section className="theme-chain-member" aria-label={member.bookLabel}>
      <h4>{member.bookLabel}</h4>
      {content ? (
        <>
          <p className="theme-chain-member-chapter">第 {content.chapterNumber} 章</p>
          <p>{content.summary || "摘要缺失"}</p>
          {content.actionChain && (
            <div className="theme-chain-action-chain">
              <strong>动作链</strong>
              <p>{content.actionChain}</p>
            </div>
          )}
        </>
      ) : (
        <p>成员内容缺失</p>
      )}
    </section>
  );
}
