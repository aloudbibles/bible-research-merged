import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { BibleLibrary, LibraryError, type LibraryInspection } from "../bible/bibleLibrary.js";
import {
  WINDOWS_HOST_PROTOCOL, WINDOWS_HOST_VERSION, WINDOWS_HOST_TOKEN_HEADER, WINDOWS_HOST_REQUEST_ID_HEADER,
  type WindowsHostErrorCode, type WindowsHostOperation, type WindowsHostRequest,
  type WindowsHostResponse, type WindowsHostState,
} from "../../src/application/bible-library/windowsHostProtocol.js";

const LOOPBACK = "127.0.0.1";
const LIMIT = 4096;
const PATHS: Record<string, WindowsHostOperation> = {
  "/v1/library/inspect": "inspectLibrary",
  "/v1/library/verify": "verifyLibrary",
};
const RESERVED_MUTATIONS: Record<string, string> = {
  "/v1/library/install": "installLocalPackage",
  "/v1/library/remove": "removeWork",
  "/v1/library/reconcile": "reconcileLibrary",
};

type ReadLibrary = Pick<BibleLibrary, "inspectLibrary" | "verifyLibrary" | "close">;

export interface WindowsHostOptions {
  readonly root: string;
  readonly port: number;
  readonly allowedOrigins: readonly string[];
  readonly libraryFactory?: (root: string) => ReadLibrary;
  readonly token?: string;
}

export interface RunningWindowsHost {
  readonly port: number;
  readonly token: string;
  close(): Promise<void>;
}

function validOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]") &&
      url.origin === value && url.username === "" && url.password === "";
  } catch { return false; }
}

function oneHeader(request: IncomingMessage, name: string): string | null {
  const entries = request.rawHeaders.filter((header, i) => i % 2 === 0 && header.toLowerCase() === name.toLowerCase());
  if (entries.length !== 1) return null;
  const value = request.headers[name.toLowerCase()];
  return typeof value === "string" ? value : null;
}

function authorizedToken(actual: string | null, expected: string): boolean {
  if (!actual || !/^[0-9a-f]{64}$/.test(actual)) return false;
  return timingSafeEqual(Buffer.from(actual), Buffer.from(expected));
}

function envelope(value: unknown, operation: WindowsHostOperation): value is WindowsHostRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).sort().join(",") === "operation,protocol,requestId,version" &&
    record.protocol === WINDOWS_HOST_PROTOCOL && record.version === WINDOWS_HOST_VERSION &&
    record.operation === operation && typeof record.requestId === "string" &&
    /^[A-Za-z0-9._-]{1,128}$/.test(record.requestId);
}

function reservedEnvelope(value: unknown, operation: string): value is { readonly requestId: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Object.keys(record).sort().join(",") === "operation,protocol,requestId,version" &&
    record.protocol === WINDOWS_HOST_PROTOCOL && record.version === WINDOWS_HOST_VERSION &&
    record.operation === operation && typeof record.requestId === "string" &&
    /^[A-Za-z0-9._-]{1,128}$/.test(record.requestId);
}

function state(inspection: LibraryInspection): WindowsHostState {
  return {
    status: inspection.status === "HEALTHY" ? "healthy"
      : inspection.status === "LOCKED" ? "locked" : "reconciliation-required",
    works: inspection.works.map((work) => ({
      code: work.code, name: work.name, locale: work.locale,
      bookCount: work.counts.books, chapterCount: work.counts.chapters, verseCount: work.counts.verses,
    })),
  };
}

const DOMAIN_REASONS = new Set([
  "DATABASE_INTEGRITY_FAILURE", "INSTALLED_SOURCE_MISSING",
  "INSTALLED_SOURCE_IDENTITY_MISMATCH", "LIBRARY_MUTATION_LOCKED",
]);

function send(response: ServerResponse, status: number, body: WindowsHostResponse): void {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff" });
  response.end(JSON.stringify(body));
}

function failure(response: ServerResponse, status: number, code: WindowsHostErrorCode, requestId: string | null = null): void {
  send(response, status, { protocol: WINDOWS_HOST_PROTOCOL, version: WINDOWS_HOST_VERSION,
    requestId, kind: code === "HOST_READ_FAILED" ? "host-failure" : "protocol-error", error: { code } });
}

async function body(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request) {
    length += (chunk as Buffer).length;
    if (length > LIMIT) throw new Error("REQUEST_TOO_LARGE");
    chunks.push(chunk as Buffer);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown; }
  catch { throw new Error("INVALID_ENVELOPE"); }
}

export async function startWindowsHost(options: WindowsHostOptions): Promise<RunningWindowsHost> {
  if (!options.root || !Number.isInteger(options.port) || options.port < 1 || options.port > 65535 ||
      !options.allowedOrigins.length || options.allowedOrigins.some((origin) => !validOrigin(origin)) ||
      new Set(options.allowedOrigins).size !== options.allowedOrigins.length) {
    throw new Error("Explicit library root, TCP port, and local allowed origins are required.");
  }
  const token = options.token ?? randomBytes(32).toString("hex");
  if (!/^[0-9a-f]{64}$/.test(token)) throw new Error("Invalid host token.");
  const library = (options.libraryFactory ?? ((root) => new BibleLibrary(root)))(options.root);
  const origins = new Set(options.allowedOrigins);
  const server: Server = createServer((request, response) => {
    void (async () => {
      const origin = oneHeader(request, "origin");
      if (!origin || !origins.has(origin)) { failure(response, 403, "INVALID_ORIGIN"); return; }
      response.setHeader("Access-Control-Allow-Origin", origin);
      response.setHeader("Vary", "Origin");
      const path = request.url;
      if (path !== "/health" && !(path && (Object.hasOwn(PATHS, path) || Object.hasOwn(RESERVED_MUTATIONS, path)))) {
        failure(response, 404, "UNKNOWN_ENDPOINT"); return;
      }
      if (request.method === "OPTIONS") {
        const health = path === "/health";
        if (oneHeader(request, "access-control-request-method") !== (health ? "GET" : "POST") ||
            oneHeader(request, "access-control-request-headers")?.toLowerCase().split(",").map((s) => s.trim()).sort().join(",") !==
              (health ? "x-brm-request-id" : "content-type,x-brm-session-token")) {
          failure(response, 405, "METHOD_NOT_ALLOWED"); return;
        }
        response.writeHead(204, { "Access-Control-Allow-Methods": health ? "GET" : "POST",
          "Access-Control-Allow-Headers": health ? WINDOWS_HOST_REQUEST_ID_HEADER : `Content-Type, ${WINDOWS_HOST_TOKEN_HEADER}`,
          "Access-Control-Max-Age": "0", "Cache-Control": "no-store" });
        response.end();
        return;
      }
      if (path === "/health") {
        if (request.method !== "GET") { failure(response, 405, "METHOD_NOT_ALLOWED"); return; }
        const requestId = oneHeader(request, WINDOWS_HOST_REQUEST_ID_HEADER);
        if (!requestId || !/^[A-Za-z0-9._-]{1,128}$/.test(requestId)) {
          failure(response, 400, "INVALID_ENVELOPE"); return;
        }
        response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        response.end(JSON.stringify({ protocol: WINDOWS_HOST_PROTOCOL, version: WINDOWS_HOST_VERSION,
          requestId,
          hostVersion: "0.1.0", supportedOperations: ["health", "inspectLibrary", "verifyLibrary"],
          status: "ready" }));
        return;
      }
      if (request.method !== "POST") { failure(response, 405, "METHOD_NOT_ALLOWED"); return; }
      if (!authorizedToken(oneHeader(request, WINDOWS_HOST_TOKEN_HEADER), token)) {
        failure(response, 401, "UNAUTHORIZED"); return;
      }
      if (oneHeader(request, "content-type") !== "application/json") {
        failure(response, 415, "UNSUPPORTED_MEDIA_TYPE"); return;
      }
      let value: unknown;
      try { value = await body(request); }
      catch (error) {
        failure(response, error instanceof Error && error.message === "REQUEST_TOO_LARGE" ? 413 : 400,
          error instanceof Error && error.message === "REQUEST_TOO_LARGE" ? "REQUEST_TOO_LARGE" : "INVALID_ENVELOPE");
        return;
      }
      const operation = PATHS[path!];
      if (value && typeof value === "object" && !Array.isArray(value) &&
          (value as Record<string, unknown>).protocol === WINDOWS_HOST_PROTOCOL &&
          (value as Record<string, unknown>).version !== WINDOWS_HOST_VERSION &&
          typeof (value as Record<string, unknown>).requestId === "string" &&
          /^[A-Za-z0-9._-]{1,128}$/.test((value as Record<string, unknown>).requestId as string)) {
        failure(response, 426, "UNSUPPORTED_VERSION", (value as Record<string, string>).requestId);
        return;
      }
      if (path && Object.hasOwn(RESERVED_MUTATIONS, path)) {
        if (!reservedEnvelope(value, RESERVED_MUTATIONS[path])) {
          failure(response, 400, "INVALID_ENVELOPE"); return;
        }
        failure(response, 501, "OPERATION_NOT_IMPLEMENTED", value.requestId);
        return;
      }
      if (!envelope(value, operation)) { failure(response, 400, "INVALID_ENVELOPE"); return; }
      try {
        const inspection = await library[operation]();
        send(response, 200, { protocol: WINDOWS_HOST_PROTOCOL, version: WINDOWS_HOST_VERSION,
          requestId: value.requestId, kind: "success", state: state(inspection) });
      } catch (error) {
        if (error instanceof LibraryError && DOMAIN_REASONS.has(error.code)) {
          send(response, 200, { protocol: WINDOWS_HOST_PROTOCOL, version: WINDOWS_HOST_VERSION,
            requestId: value.requestId, kind: "domain-result",
            state: { status: "error", works: [],
              reason: error.code as WindowsHostState["reason"] } });
        } else {
          failure(response, 500, "HOST_READ_FAILED", value.requestId);
        }
      }
    })().catch(() => { if (!response.headersSent) failure(response, 500, "HOST_READ_FAILED"); });
  });
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(options.port, LOOPBACK, () => { server.off("error", reject); resolve(); });
    });
  } catch (error) { library.close(); throw error; }
  return {
    port: (server.address() as AddressInfo).port, token,
    close: async () => {
      await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      library.close();
    },
  };
}
