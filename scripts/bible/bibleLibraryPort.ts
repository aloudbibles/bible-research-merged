import type { SqlJsStatic } from "sql.js";

export class LibraryError extends Error {
  constructor(readonly code: string) { super(code); }
}

export interface BibleLibraryPort {
  libraryRoot(root: string): string;
  join(...parts: string[]): string;
  sourceRoot(root: string, libraryRoot: string): { path: string; code: string };
  scripturePath(root: string, code: string, path: string): string;
  kind(path: string): Promise<"file" | "directory" | "other">;
  safeDirectory(path: string): Promise<void>;
  mkdir(path: string): Promise<void>;
  read(path: string): Promise<Uint8Array>;
  optionalBytes(path: string): Promise<Uint8Array | null>;
  children(path: string): Promise<string[]>;
  writeExclusiveSynced(path: string, bytes: Uint8Array): Promise<void>;
  atomicBytes(path: string, bytes: Uint8Array, previous: Uint8Array | null): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(path: string, recursive?: boolean): Promise<void>;
  newOperationId(): string;
  hash(bytes: Uint8Array): string;
  initializeSqlJs(): Promise<SqlJsStatic>;
  encode(text: string): Uint8Array;
  decode(bytes: Uint8Array): string;
  isMissing(error: unknown): boolean;
  isExists(error: unknown): boolean;
}

export function bytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
