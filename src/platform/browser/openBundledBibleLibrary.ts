import type {
  BrowserDirectoryHandle,
  BrowserFileHandle,
} from "./BrowserDirectoryRawByteFileReader.js";
import { createBrowserBibleRepositoryRuntime, type BrowserBibleRepositoryRuntime } from "./createBrowserBibleRepositoryRuntime.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";

interface WorkIndex {
  readonly databaseFileName: string;
  readonly databaseUrl: string;
  readonly databaseByteLength: number;
  readonly databaseSha256: string;
  readonly contentFileName: string;
  readonly contentUrl: string;
  readonly contentByteLength: number;
  readonly contentSha256: string;
  readonly manifestFileName: string;
  readonly manifestUrl: string;
  readonly manifestByteLength: number;
  readonly manifestSha256: string;
}

interface BundledLibraryIndex {
  readonly format: "BRMBundledBibleLibrary";
  readonly version: 1;
  readonly works: Readonly<Record<string, WorkIndex>>;
  readonly library: {
    readonly databaseUrl: string;
    readonly databaseByteLength: number;
    readonly databaseSha256: string;
    readonly manifestUrl: string;
    readonly manifestByteLength: number;
    readonly manifestSha256: string;
  };
}

function sameOriginUrl(relativeUrl: string): string {
  if (!/^assets\/bible\/[A-Za-z0-9._/-]+$/.test(relativeUrl) ||
      relativeUrl.includes("/../") || relativeUrl.startsWith("../")) {
    throw new Error("Bundled Bible resource URL is unsafe.");
  }
  return `/${relativeUrl}`;
}

function validateJsonContentType(response: Response): void {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json") &&
      !contentType.includes("text/json")) {
    throw new Error("Bundled Bible JSON resource returned a non-JSON response.");
  }
}

function validateBinaryContentType(response: Response): void {
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  if (contentType.includes("text/html")) {
    throw new Error("Bundled Bible binary resource returned an invalid response.");
  }
}

function validateIndex(value: unknown): BundledLibraryIndex {
  if (!value || typeof value !== "object") throw new Error("Bundled Bible index is invalid.");
  const index = value as Partial<BundledLibraryIndex>;
  if (index.format !== "BRMBundledBibleLibrary" || index.version !== 1 ||
      !index.works || !index.library) {
    throw new Error("Bundled Bible index identity is invalid.");
  }
  const works = index.works as Record<string, WorkIndex>;
  if (Object.keys(works).sort().join(",") !== "CUVS,KJV") {
    throw new Error("Bundled Bible index must contain exactly CUVS and KJV.");
  }
  for (const code of ["CUVS", "KJV"] as const) {
    const work = works[code];
    if (!work ||
        work.databaseFileName !== `${code}.db` ||
        work.contentFileName !== `${code}.txt` ||
        work.manifestFileName !== `${code}.manifest.json`) {
      throw new Error(`Bundled Bible index is invalid for ${code}.`);
    }
    sameOriginUrl(work.databaseUrl);
    sameOriginUrl(work.contentUrl);
    sameOriginUrl(work.manifestUrl);
  }
  sameOriginUrl(index.library.databaseUrl);
  sameOriginUrl(index.library.manifestUrl);
  return index as BundledLibraryIndex;
}

export async function openBundledBibleLibrary(
  externalSignal?: AbortSignal,
): Promise<BrowserBibleRepositoryRuntime> {
  const controller = new AbortController();
  const abortFromExternal = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort(externalSignal.reason);
    else externalSignal.addEventListener("abort", abortFromExternal, { once: true });
  }
  const cache = new Map<string, Uint8Array>();
  const sha = new WebCryptoSha256Provider();

  async function fetchResource(
    relativeUrl: string,
    expectedByteLength: number,
    expectedSha256: string,
    kind: "json" | "binary",
  ): Promise<Uint8Array> {
    if (cache.has(relativeUrl)) return cache.get(relativeUrl)!;
    const response = await fetch(sameOriginUrl(relativeUrl), {
      cache: "no-store",
      signal: controller.signal,
      headers: { "Accept": kind === "json" ? "application/json" : "application/octet-stream" },
    });
    if (!response.ok) {
      throw new Error(`Bundled Bible resource could not be loaded (HTTP ${response.status}).`);
    }
    if (kind === "json") validateJsonContentType(response);
    else validateBinaryContentType(response);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== expectedByteLength) {
      throw new Error(`Bundled Bible resource length mismatch: ${relativeUrl}.`);
    }
    if (await sha.digest(bytes) !== expectedSha256) {
      throw new Error(`Bundled Bible resource SHA-256 mismatch: ${relativeUrl}.`);
    }
    cache.set(relativeUrl, bytes);
    return bytes;
  }

  let indexBytes: Uint8Array;
  try {
    const indexResponse = await fetch("/assets/bible/bundled-library-index.json", {
      cache: "no-store",
      signal: controller.signal,
      headers: { "Accept": "application/json" },
    });
    if (!indexResponse.ok) {
      throw new Error(`Bundled Bible index could not be loaded (HTTP ${indexResponse.status}).`);
    }
    validateJsonContentType(indexResponse);
    indexBytes = new Uint8Array(await indexResponse.arrayBuffer());
  } catch (error) {
    if (controller.signal.aborted) throw new DOMException("Bundled Bible library startup was aborted.", "AbortError");
    throw error;
  }
  let index: BundledLibraryIndex;
  try {
    index = validateIndex(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(indexBytes)));
  } catch (error) {
    throw new Error(`Bundled Bible index is malformed: ${error instanceof Error ? error.message : String(error)}`);
  }

  const directory: BrowserDirectoryHandle = {
    kind: "directory",
    async getFileHandle(name): Promise<BrowserFileHandle> {
      let relativeUrl: string;
      let byteLength: number;
      let sha256: string;
      let kind: "json" | "binary";
      if (name === "bibles.sqlite") {
        relativeUrl = index.library.databaseUrl;
        byteLength = index.library.databaseByteLength;
        sha256 = index.library.databaseSha256;
        kind = "binary";
      } else if (name === "bibles.manifest.json") {
        relativeUrl = index.library.manifestUrl;
        byteLength = index.library.manifestByteLength;
        sha256 = index.library.manifestSha256;
        kind = "json";
      } else {
        throw new DOMException("Bundled Bible file unavailable.", "NotFoundError");
      }
      const bytes = await fetchResource(relativeUrl, byteLength, sha256, kind);
      return {
        kind: "file",
        getFile: async () => new Blob([Uint8Array.from(bytes)], {
          type: kind === "json" ? "application/json" : "application/vnd.sqlite3",
        }),
      };
    },
    async getDirectoryHandle(name) {
      if (name !== "sources") throw new DOMException("Bundled Bible directory unavailable.", "NotFoundError");
      return {
        kind: "directory",
        async getDirectoryHandle(code) {
          if (!Object.prototype.hasOwnProperty.call(index.works, code)) {
            throw new DOMException("Bundled Bible Work unavailable.", "NotFoundError");
          }
          return {
            kind: "directory",
            async getFileHandle(fileName) {
              const work = index.works[code];
              if (fileName !== work.contentFileName) {
                throw new DOMException("Bundled Bible source unavailable.", "NotFoundError");
              }
              const bytes = await fetchResource(
                work.contentUrl,
                work.contentByteLength,
                work.contentSha256,
                "binary",
              );
              return {
                kind: "file",
                getFile: async () => new Blob([Uint8Array.from(bytes)], {
                  type: "text/plain",
                }),
              };
            },
            async queryPermission() { return "granted"; },
            async requestPermission() { return "granted"; },
          };
        },
        async getFileHandle() {
          throw new DOMException("Bundled Bible file unavailable.", "NotFoundError");
        },
        async queryPermission() { return "granted"; },
        async requestPermission() { return "granted"; },
      };
    },
    async queryPermission() { return "granted"; },
    async requestPermission() { return "granted"; },
  };

  const runtime = createBrowserBibleRepositoryRuntime({
    kind: "library",
    directoryHandle: directory,
  });
  try {
    await runtime.verify();
    return {
      ...runtime,
      async dispose() {
        controller.abort();
        await runtime.dispose();
      },
    };
  } catch (error) {
    controller.abort();
    await runtime.dispose();
    throw error;
  }
}
