import type { ReviewedThemeStatusFilter } from "./reviewedThemeChainPresentation.js";
import { statusLabel } from "./reviewedThemeChainPresentation.js";

export function ReviewedThemeChainStatusFilter({
  value,
  onChange,
}: {
  readonly value: ReviewedThemeStatusFilter;
  readonly onChange: (value: ReviewedThemeStatusFilter) => void;
}) {
  return (
    <label className="theme-chain-status-filter">
      研究状态筛选
      <select
        aria-label="研究状态筛选"
        value={value}
        onChange={(event) => onChange(event.target.value as ReviewedThemeStatusFilter)}
      >
        <option value="ALL">全部</option>
        <option value="STRONG_CANDIDATE">{statusLabel("STRONG_CANDIDATE")}</option>
        <option value="FROZEN_CANDIDATE">{statusLabel("FROZEN_CANDIDATE")}</option>
        <option value="FROZEN">{statusLabel("FROZEN")}</option>
      </select>
    </label>
  );
}
