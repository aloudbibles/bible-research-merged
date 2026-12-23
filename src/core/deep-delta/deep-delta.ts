import { resolveOptions } from "./config.js";
import type {
  ComparatorContext,
  DeepDeltaOptions,
  DeltaPath,
  Difference,
  KeySelector,
  ResolvedDeepDeltaOptions,
  ValueComparator,
} from "./types.js";
import {
  isDefaultValue,
  isExcluded,
  isPlainObject,
  normalizeKey,
  normalizeString,
  runtimeType,
} from "./utils.js";

const ABSENT = Symbol("DeepDelta.absent");

type InternalValue = unknown | typeof ABSENT;

export class DeepDelta {
  readonly options: ResolvedDeepDeltaOptions;

  constructor(options: DeepDeltaOptions = {}) {
    this.options = resolveOptions(options);
  }

  compare(left: unknown, right: unknown): Difference[] {
    return this.compareAt(left, right, []);
  }

  private compareAt(left: InternalValue, right: InternalValue, path: DeltaPath): Difference[] {
    if (isExcluded(path, this.options.excludedPaths)) return [];

    if (left === ABSENT || right === ABSENT) {
      if (this.options.missingAsNull) {
        return this.compareAt(left === ABSENT ? null : left, right === ABSENT ? null : right, path);
      }
      return [{
        path,
        left: left === ABSENT ? undefined : left,
        right: right === ABSENT ? undefined : right,
        kind: left === ABSENT ? "missing-left" : "missing-right",
      }];
    }

    const named = this.namedComparator(path);
    if (named) return this.runComparator(named, left, right, path);

    const typed = this.typeComparator(left, right);
    if (typed) return this.runComparator(typed, left, right, path);

    if (Object.is(left, right)) return [];
    if (this.options.nullEqualsDefault && this.nullAndDefault(left, right)) return [];

    if (typeof left === "string" && typeof right === "string") {
      return normalizeString(left, this.options) === normalizeString(right, this.options)
        ? []
        : [this.difference(path, left, right, "changed")];
    }

    if (left instanceof Date && right instanceof Date) {
      return left.getTime() === right.getTime()
        ? []
        : [this.difference(path, left, right, "changed")];
    }

    if (Array.isArray(left) && Array.isArray(right)) return this.compareArrays(left, right, path);
    if (isPlainObject(left) && isPlainObject(right)) return this.compareObjects(left, right, path);

    const leftType = runtimeType(left);
    const rightType = runtimeType(right);
    return [this.difference(path, left, right, leftType === rightType ? "changed" : "type")];
  }

  private compareObjects(
    left: Record<string, unknown>,
    right: Record<string, unknown>,
    path: DeltaPath,
  ): Difference[] {
    const leftKeys = this.normalizedKeyMap(left);
    const rightKeys = this.normalizedKeyMap(right);
    const keys = new Set([...leftKeys.keys(), ...rightKeys.keys()]);
    const output: Difference[] = [];

    for (const key of keys) {
      const leftKey = leftKeys.get(key);
      const rightKey = rightKeys.get(key);
      const displayKey = leftKey ?? rightKey ?? key;
      output.push(...this.compareAt(
        leftKey === undefined ? ABSENT : left[leftKey],
        rightKey === undefined ? ABSENT : right[rightKey],
        [...path, displayKey],
      ));
    }
    return output;
  }

  private compareArrays(left: unknown[], right: unknown[], path: DeltaPath): Difference[] {
    const selector = this.getArrayKeySelector(left, right);
    if (!selector) {
      const output: Difference[] = [];
      const length = Math.max(left.length, right.length);
      for (let index = 0; index < length; index += 1) {
        output.push(...this.compareAt(
          index < left.length ? left[index] : ABSENT,
          index < right.length ? right[index] : ABSENT,
          [...path, index],
        ));
      }
      return output;
    }

    const leftMap = this.indexArray(left, selector);
    const rightMap = this.indexArray(right, selector);
    const keys = new Set([...leftMap.keys(), ...rightMap.keys()]);
    const output: Difference[] = [];
    for (const key of keys) {
      output.push(...this.compareAt(
        leftMap.has(key) ? leftMap.get(key) : ABSENT,
        rightMap.has(key) ? rightMap.get(key) : ABSENT,
        [...path, String(key)],
      ));
    }
    return output;
  }

  private getArrayKeySelector(left: unknown[], right: unknown[]): KeySelector | undefined {
    if (typeof this.options.arrayKey === "function") return this.options.arrayKey;
    if (typeof this.options.arrayKey === "string") {
      const key = this.options.arrayKey;
      return (value) => isPlainObject(value) ? this.findObjectValue(value, key) as PropertyKey : undefined;
    }
    if (!this.options.idAsKey) return undefined;

    const candidates = ["id", "key"];
    const all = [...left, ...right];
    const candidate = candidates.find((name) =>
      all.length > 0 && all.every((value) => isPlainObject(value) && this.findObjectValue(value, name) != null),
    );
    return candidate
      ? (value) => isPlainObject(value) ? this.findObjectValue(value, candidate) as PropertyKey : undefined
      : undefined;
  }

  private findObjectValue(object: Record<string, unknown>, wanted: string): unknown {
    const normalized = normalizeKey(wanted, this.options);
    const actual = Object.keys(object).find((key) => normalizeKey(key, this.options) === normalized);
    return actual === undefined ? undefined : object[actual];
  }

  private indexArray(values: unknown[], selector: KeySelector): Map<PropertyKey, unknown> {
    const result = new Map<PropertyKey, unknown>();
    values.forEach((value, index) => {
      const key = selector(value, index);
      if (key === undefined) throw new TypeError(`Array key missing at index ${index}`);
      if (result.has(key)) throw new TypeError(`Duplicate array key: ${String(key)}`);
      result.set(key, value);
    });
    return result;
  }

  private normalizedKeyMap(object: Record<string, unknown>): Map<string, string> {
    const result = new Map<string, string>();
    for (const key of Object.keys(object)) {
      const normalized = normalizeKey(key, this.options);
      if (result.has(normalized)) throw new TypeError(`Normalized key collision: ${key}`);
      result.set(normalized, key);
    }
    return result;
  }

  private namedComparator(path: DeltaPath): ValueComparator | undefined {
    const name = String(path.at(-1) ?? "");
    const normalized = normalizeKey(name, this.options);
    return Object.entries(this.options.namedComparators)
      .find(([key]) => normalizeKey(key, this.options) === normalized)?.[1];
  }

  private typeComparator(left: unknown, right: unknown): ValueComparator | undefined {
    const direct = `${runtimeType(left)}:${runtimeType(right)}`;
    const reverse = `${runtimeType(right)}:${runtimeType(left)}`;
    return this.options.typeComparators[direct] ?? this.options.typeComparators[reverse];
  }

  private runComparator(
    comparator: ValueComparator,
    left: unknown,
    right: unknown,
    path: DeltaPath,
  ): Difference[] {
    const context: ComparatorContext = {
      path,
      options: this.options,
      compare: (a, b, nextPath = path) => this.compareAt(a, b, nextPath),
    };
    const result = comparator(left, right, context);
    return typeof result === "boolean"
      ? result ? [] : [this.difference(path, left, right, "changed")]
      : result;
  }

  private nullAndDefault(left: unknown, right: unknown): boolean {
    return (left == null && isDefaultValue(right)) || (right == null && isDefaultValue(left));
  }

  private difference(
    path: DeltaPath,
    left: unknown,
    right: unknown,
    kind: Difference["kind"],
  ): Difference {
    return { path, left, right, kind };
  }
}

export function compare(
  left: unknown,
  right: unknown,
  options: DeepDeltaOptions = {},
): Difference[] {
  return new DeepDelta(options).compare(left, right);
}
