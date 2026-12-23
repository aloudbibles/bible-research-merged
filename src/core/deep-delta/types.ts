export type PathPart = string | number;
export type DeltaPath = readonly PathPart[];

export type DifferenceKind =
  | "changed"
  | "missing-left"
  | "missing-right"
  | "type";

export interface Difference {
  readonly path: DeltaPath;
  readonly left: unknown;
  readonly right: unknown;
  readonly kind: DifferenceKind;
}

export interface ComparatorContext {
  readonly path: DeltaPath;
  readonly options: ResolvedDeepDeltaOptions;
  compare(left: unknown, right: unknown, path?: DeltaPath): Difference[];
}

export type ValueComparator = (
  left: unknown,
  right: unknown,
  context: ComparatorContext,
) => boolean | Difference[];

export type KeySelector = (value: unknown, index: number) => PropertyKey | undefined;

export interface DeepDeltaOptions {
  keyCaseIgnored?: boolean;
  valueCaseIgnored?: boolean;
  trimKeys?: boolean;
  trimValues?: boolean;
  idAsKey?: boolean;
  missingAsNull?: boolean;
  nullEqualsDefault?: boolean;
  excludedPaths?: readonly (string | RegExp)[];
  namedComparators?: Readonly<Record<string, ValueComparator>>;
  typeComparators?: Readonly<Record<string, ValueComparator>>;
  arrayKey?: string | KeySelector;
}

export interface ResolvedDeepDeltaOptions {
  keyCaseIgnored: boolean;
  valueCaseIgnored: boolean;
  trimKeys: boolean;
  trimValues: boolean;
  idAsKey: boolean;
  missingAsNull: boolean;
  nullEqualsDefault: boolean;
  excludedPaths: readonly (string | RegExp)[];
  namedComparators: Readonly<Record<string, ValueComparator>>;
  typeComparators: Readonly<Record<string, ValueComparator>>;
  arrayKey?: string | KeySelector;
}
