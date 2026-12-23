import type { BrowserDirectoryHandle, BrowserFileHandle } from "./BrowserDirectoryRawByteFileReader.js";
import { createBrowserBibleRepositoryRuntime } from "./createBrowserBibleRepositoryRuntime.js";

const PREFIX = "/__brm_dev_bible/";
const ROOT_FILES = new Set(["bibles.sqlite", "bibles.manifest.json", "source-quality.json", ".brm-bible-library.lock"]);
const WORK_CODE = /^[A-Z][A-Z0-9_]*$/;

function directory(parts: readonly string[]): BrowserDirectoryHandle {
  return {
    kind: "directory",
    async getFileHandle(name): Promise<BrowserFileHandle> {
      const path = [...parts, name].join("/");
      if (!(parts.length === 0 && ROOT_FILES.has(name)) &&
          !(parts.length === 2 && parts[0] === "sources" &&
            WORK_CODE.test(parts[1]) && name === `${parts[1]}.txt`)) {
        throw new Error("Unsafe development Bible library path.");
      }
      if (name === ".brm-bible-library.lock") await load(path);
      return {
        kind: "file",
        getFile: () => load(path),
      };
    },
    async getDirectoryHandle(name) {
      if (parts.length === 0 && name === "sources") return directory(["sources"]);
      if (parts.length === 1 && parts[0] === "sources" && WORK_CODE.test(name)) {
        return directory(["sources", name]);
      }
      throw new Error("Unsafe development Bible library directory.");
    },
    async queryPermission() { return "granted"; },
    async requestPermission() { return "granted"; },
  };
}

async function load(path: string): Promise<Blob> {
  const response = await fetch(PREFIX + path, { cache: "no-store" });
  if (response.status === 404) throw new DOMException("Bible file unavailable.", "NotFoundError");
  if (!response.ok) throw new Error(`Development Bible library read failed (${response.status}): ${path}`);
  return response.blob();
}

export async function openDevelopmentBibleLibrary() {
  const runtime = createBrowserBibleRepositoryRuntime({
    kind: "library",
    directoryHandle: directory([]),
  });
  try {
    await runtime.verify();
    return runtime;
  } catch (error) {
    await runtime.dispose();
    throw error;
  }
}
