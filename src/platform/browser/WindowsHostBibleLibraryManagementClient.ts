import type { BibleLibraryManagementState } from "../../application/bible-library/bibleLibraryManagement.js";
import {
  WINDOWS_HOST_PROTOCOL as protocol,
  WINDOWS_HOST_REQUEST_ID_HEADER,
  WINDOWS_HOST_TOKEN_HEADER,
  WINDOWS_HOST_VERSION as version,
} from "../../application/bible-library/windowsHostProtocol.js";

const supportedOperations = ["health", "inspectLibrary", "verifyLibrary"] as const;

export type WindowsHostClientResult<T> =
  | { readonly kind: "ok" | "library-domain-result"; readonly value: T }
  | { readonly kind: "host-unavailable" | "unauthorized" | "protocol-mismatch"
      | "request-invalid" | "operation-not-implemented" | "transport-failure"
      | "timeout" | "aborted" };

export interface WindowsHostHealth {
  readonly protocol: typeof protocol;
  readonly version: typeof version;
  readonly requestId: string;
  readonly status: "ready";
  readonly hostVersion: string;
  readonly supportedOperations: readonly (typeof supportedOperations)[number][];
}

export interface WindowsHostBibleLibraryManagementClient {
  health(signal?: AbortSignal): Promise<WindowsHostClientResult<WindowsHostHealth>>;
  inspect(signal?: AbortSignal): Promise<WindowsHostClientResult<BibleLibraryManagementState>>;
  verify(signal?: AbortSignal): Promise<WindowsHostClientResult<BibleLibraryManagementState>>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isManagementState(value: unknown): value is BibleLibraryManagementState {
  if (!isRecord(value) || !["healthy", "locked", "reconciliation-required", "error"].includes(String(value.status)) ||
      !Array.isArray(value.works) ||
      Object.keys(value).some((key) => !["status", "works", "reason"].includes(key)) ||
      (value.reason !== undefined && !["DATABASE_INTEGRITY_FAILURE", "INSTALLED_SOURCE_MISSING",
        "INSTALLED_SOURCE_IDENTITY_MISMATCH", "LIBRARY_MUTATION_LOCKED"].includes(String(value.reason)))) {
    return false;
  }
  return value.works.every((work: unknown) =>
    isRecord(work) && Object.keys(work).length === 6 &&
    typeof work.code === "string" && typeof work.name === "string" &&
    typeof work.locale === "string" && ["bookCount", "chapterCount", "verseCount"].every(
      (field) => Number.isSafeInteger(work[field]) && Number(work[field]) >= 0,
    ));
}

function isHealth(value: unknown): value is WindowsHostHealth {
  if (!isRecord(value) || !Array.isArray(value.supportedOperations)) return false;
  const operations: unknown[] = value.supportedOperations;
  return value.protocol === protocol && value.version === version &&
    value.status === "ready" && typeof value.hostVersion === "string" &&
    supportedOperations.every((operation) => operations.includes(operation)) &&
    operations.length === supportedOperations.length;
}

export function createWindowsHostBibleLibraryManagementClient(
  hostOrigin: string,
  sessionToken: string,
  options: { readonly timeoutMs?: number; readonly fetcher?: typeof fetch } = {},
): WindowsHostBibleLibraryManagementClient {
  const url = new URL(hostOrigin);
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" ||
      url.pathname !== "/" || url.search || url.hash || !url.port) {
    throw new Error("The development host origin must be http://127.0.0.1:<port>.");
  }
  const timeoutMs = options.timeoutMs ?? 5000;
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1) {
    throw new Error("Host timeout must be a positive integer.");
  }
  const fetcher = options.fetcher ?? fetch;
  let nextRequestId = 0;

  async function send<T>(
    path: string, operation: "health" | "inspectLibrary" | "verifyLibrary",
    validate: (value: unknown) => value is T, signal?: AbortSignal,
  ): Promise<WindowsHostClientResult<T>> {
    const requestId = `browser-${++nextRequestId}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), timeoutMs);
    const abort = () => controller.abort("caller");
    if (signal?.aborted) abort();
    else signal?.addEventListener("abort", abort, { once: true });
    try {
      const response = await fetcher(new URL(path, url), operation === "health"
        ? { method: "GET", headers: { [WINDOWS_HOST_REQUEST_ID_HEADER]: requestId }, signal: controller.signal }
        : {
            method: "POST",
            headers: { "Content-Type": "application/json", [WINDOWS_HOST_TOKEN_HEADER]: sessionToken },
            body: JSON.stringify({ protocol, version, requestId, operation }),
            signal: controller.signal,
          });
      if (!response.headers.get("Content-Type")?.toLowerCase().includes("application/json")) {
        return { kind: "protocol-mismatch" };
      }
      let envelope: unknown;
      try {
        envelope = await response.json();
      } catch {
        return { kind: "protocol-mismatch" };
      }
      if (!isRecord(envelope) || envelope.protocol !== protocol || envelope.version !== version) {
        return { kind: "protocol-mismatch" };
      }
      if (envelope.requestId !== requestId && envelope.requestId !== null) {
        return { kind: "protocol-mismatch" };
      }
      if (envelope.kind === "protocol-error" && isRecord(envelope.error)) {
        if (envelope.error.code === "UNAUTHORIZED" || envelope.error.code === "INVALID_ORIGIN") {
          return { kind: "unauthorized" };
        }
        if (envelope.error.code === "UNSUPPORTED_VERSION") return { kind: "protocol-mismatch" };
        if (envelope.error.code === "OPERATION_NOT_IMPLEMENTED") {
          return { kind: "operation-not-implemented" };
        }
        return { kind: "request-invalid" };
      }
      if (envelope.kind === "host-failure") return { kind: "transport-failure" };
      if (operation === "health") {
        return response.ok && envelope.requestId === requestId && validate(envelope)
          ? { kind: "ok", value: envelope } : { kind: "protocol-mismatch" };
      }
      if (!response.ok || envelope.requestId !== requestId ||
          (envelope.kind !== "success" && envelope.kind !== "domain-result") ||
          !validate(envelope.state)) return { kind: "protocol-mismatch" };
      return {
        kind: envelope.kind === "domain-result" ? "library-domain-result" : "ok",
        value: envelope.state,
      };
    } catch (error) {
      if (controller.signal.aborted) {
        return { kind: controller.signal.reason === "timeout" ? "timeout" : "aborted" };
      }
      if (error instanceof TypeError) return { kind: "host-unavailable" };
      return { kind: "transport-failure" };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  }

  return {
    health: (signal) => send("/health", "health", isHealth, signal),
    inspect: (signal) => send("/v1/library/inspect", "inspectLibrary", isManagementState, signal),
    verify: (signal) => send("/v1/library/verify", "verifyLibrary", isManagementState, signal),
  };
}
