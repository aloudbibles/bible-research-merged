import type { ValueComparator } from "./types.js";

export function numericComparator(digits = 8): ValueComparator {
  return (left, right) => {
    const a = Number(left);
    const b = Number(right);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
    return Math.abs(a - b) < 10 ** -digits;
  };
}

export const booleanComparator: ValueComparator = (left, right) => {
  const trueValues = new Set<unknown>([true, 1, "1", "true", "yes", "y", "positive"]);
  const falseValues = new Set<unknown>([false, 0, "0", "false", "no", "n", "negative"]);
  const normalize = (value: unknown) => typeof value === "string" ? value.trim().toLowerCase() : value;
  const a = normalize(left);
  const b = normalize(right);
  return (trueValues.has(a) && trueValues.has(b)) || (falseValues.has(a) && falseValues.has(b));
};

export const dateComparator: ValueComparator = (left, right) => {
  const a = left instanceof Date ? left : new Date(String(left));
  const b = right instanceof Date ? right : new Date(String(right));
  return Number.isFinite(a.getTime()) && Number.isFinite(b.getTime()) && a.getTime() === b.getTime();
};
