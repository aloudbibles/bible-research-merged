import type { DeepDeltaOptions, ResolvedDeepDeltaOptions } from "./types.js";

export const DEFAULT_OPTIONS: ResolvedDeepDeltaOptions = {
  keyCaseIgnored: true,
  valueCaseIgnored: true,
  trimKeys: true,
  trimValues: true,
  idAsKey: true,
  missingAsNull: true,
  nullEqualsDefault: false,
  excludedPaths: [],
  namedComparators: {},
  typeComparators: {},
};

export function resolveOptions(options: DeepDeltaOptions = {}): ResolvedDeepDeltaOptions {
  return { ...DEFAULT_OPTIONS, ...options };
}
