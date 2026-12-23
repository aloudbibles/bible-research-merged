import type { BrowserDirectoryHandle } from "./BrowserDirectoryRawByteFileReader.js";
import type {
  BibleDirectoryStore,
  RememberedBibleDirectory,
} from "./RememberedBibleDirectoryStore.js";

export type RememberedDirectoryStartupResult =
  | { readonly kind: "choose-directory" }
  | {
      readonly kind: "permission-required";
      readonly directory: RememberedBibleDirectory;
    }
  | { readonly kind: "opened" }
  | {
      readonly kind: "recovery";
      readonly directory: RememberedBibleDirectory | null;
      readonly error: string;
    };

export async function restoreRememberedBibleDirectory(
  store: BibleDirectoryStore,
  open: (directory: RememberedBibleDirectory) => Promise<void>,
): Promise<RememberedDirectoryStartupResult> {
  let directory: RememberedBibleDirectory | null;
  try {
    directory = await store.get();
  } catch (error) {
    return {
      kind: "recovery",
      directory: null,
      error: errorMessage(error),
    };
  }
  if (!directory) {
    return { kind: "choose-directory" };
  }

  try {
    if (!isBrowserDirectoryHandle(directory.handle)) {
      throw new Error("The remembered Bible directory handle is invalid.");
    }
    const permission = await directory.handle.queryPermission({ mode: "read" });
    if (permission !== "granted") {
      return { kind: "permission-required", directory };
    }
    await open(directory);
    return { kind: "opened" };
  } catch (error) {
    return {
      kind: "recovery",
      directory,
      error: errorMessage(error),
    };
  }
}

export async function reopenRememberedBibleDirectory(
  directory: RememberedBibleDirectory,
  open: (directory: RememberedBibleDirectory) => Promise<void>,
): Promise<void> {
  if (!isBrowserDirectoryHandle(directory.handle)) {
    throw new Error("The remembered Bible directory handle is invalid.");
  }
  let permission = await directory.handle.queryPermission({ mode: "read" });
  if (permission !== "granted") {
    permission = await directory.handle.requestPermission({ mode: "read" });
  }
  if (permission !== "granted") {
    throw new Error(
      "Permission to read the previous Bible data directory was not granted.",
    );
  }
  await open(directory);
}

export async function openAndRememberBibleDirectory<T extends {
  dispose(): Promise<void>;
}>(
  store: BibleDirectoryStore,
  directory: RememberedBibleDirectory,
  open: () => Promise<T>,
): Promise<T> {
  const runtime = await open();
  try {
    await store.set(directory);
  } catch (error) {
    try {
      await runtime.dispose();
    } catch (disposeError) {
      throw new Error(
        `Could not remember the verified Bible directory: ${errorMessage(error)}. The Repository could not be disposed: ${errorMessage(disposeError)}`,
      );
    }
    throw new Error(
      `The Bible Repository opened, but its directory could not be remembered: ${errorMessage(error)}`,
    );
  }
  return runtime;
}

export function isBrowserDirectoryHandle(
  value: unknown,
): value is BrowserDirectoryHandle {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const handle = value as Partial<BrowserDirectoryHandle>;
  return (
    typeof handle.getFileHandle === "function" &&
    typeof handle.queryPermission === "function" &&
    typeof handle.requestPermission === "function"
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
