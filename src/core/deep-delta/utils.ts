import type { DeltaPath, ResolvedDeepDeltaOptions } from "./types.js";

export function runtimeType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  if (value instanceof Date) return "date";
  return typeof value;
}

export function pathToString(path: DeltaPath): string {
  return path.map(String).join(".");
}

export function isExcluded(path: DeltaPath, patterns: readonly (string | RegExp)[]): boolean {
  const text = pathToString(path);
  return patterns.some((pattern) =>
    typeof pattern === "string" ? text === pattern : (pattern.lastIndex = 0, pattern.test(text)),
  );
}

export function normalizeKey(key: string, options: ResolvedDeepDeltaOptions): string {
  let result = options.trimKeys ? key.trim() : key;
  if (options.keyCaseIgnored) result = result.toLocaleLowerCase();
  return result;
}

export function normalizeString(value: string, options: ResolvedDeepDeltaOptions): string {
  let result = options.trimValues ? value.trim() : value;
  if (options.valueCaseIgnored) result = result.toLocaleLowerCase();
  return result;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function isDefaultValue(value: unknown): boolean {
  return value === 0 || value === false || value === "" ||
    (Array.isArray(value) && value.length === 0) ||
    (isPlainObject(value) && Object.keys(value).length === 0);
}
