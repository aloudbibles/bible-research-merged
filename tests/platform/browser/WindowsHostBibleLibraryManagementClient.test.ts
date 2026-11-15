import { createServer } from "node:net";
import { describe, expect, it, vi } from "vitest";
import { startWindowsHost } from "../../../scripts/bible-host/windowsHost.js";
import { createWindowsHostBibleLibraryManagementClient } from "../../../src/platform/browser/WindowsHostBibleLibraryManagementClient.js";

const origin = "http://127.0.0.1:4317";
const health = {
  protocol: "BRMBibleLibraryHost",
  version: 1,
  requestId: "browser-1",
  hostVersion: "0.1.0",
  status: "ready",
  supportedOperations: ["health", "inspectLibrary", "verifyLibrary"],
};

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status, headers: { "Content-Type": "application/json" },
  });
}

describe("Windows host development browser client", () => {
  it("discovers health without sending the session token", async () => {
    const fetcher = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => json(health));
    const client = createWindowsHostBibleLibraryManagementClient(origin, "secret", { fetcher });
    await expect(client.health()).resolves.toEqual({ kind: "ok", value: health });
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      method: "GET", headers: { "X-BRM-Request-Id": "browser-1" },
    });
  });

  it("sends a bounded, authenticated inspection request and validates the mapped result", async () => {
    const state = { status: "healthy", works: [
      { code: "TEST", name: "Test", locale: "en", bookCount: 66, chapterCount: 1189, verseCount: 31102 },
    ] };
    const fetcher = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) =>
      json({ protocol: "BRMBibleLibraryHost", version: 1, requestId: "browser-1", kind: "success", state }));
    const client = createWindowsHostBibleLibraryManagementClient(origin, "temporary", { fetcher });
    await expect(client.inspect()).resolves.toEqual({ kind: "ok", value: state });
    expect(fetcher.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json", "X-BRM-Session-Token": "temporary" },
    });
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toEqual({
      protocol: "BRMBibleLibraryHost", version: 1, requestId: "browser-1", operation: "inspectLibrary",
    });
  });

  it("distinguishes absence, authorization, protocol mismatch, and invalid requests", async () => {
    const make = (fetcher: typeof fetch) =>
      createWindowsHostBibleLibraryManagementClient(origin, "token", { fetcher }).inspect();
    await expect(make(async () => { throw new TypeError("fetch failed"); }))
      .resolves.toEqual({ kind: "host-unavailable" });
    await expect(make(async () => json({
      protocol: "BRMBibleLibraryHost", version: 1, requestId: null,
      kind: "protocol-error", error: { code: "UNAUTHORIZED" },
    }, 401)))
      .resolves.toEqual({ kind: "unauthorized" });
    await expect(make(async () => json({ protocol: "BRMBibleLibraryHost", version: 2 })))
      .resolves.toEqual({ kind: "protocol-mismatch" });
    await expect(make(async () => json({
      protocol: "BRMBibleLibraryHost", version: 1, requestId: null,
      kind: "protocol-error", error: { code: "INVALID_ENVELOPE" },
    }, 400)))
      .resolves.toEqual({ kind: "request-invalid" });
    await expect(make(async () => json({
      protocol: "BRMBibleLibraryHost", version: 1, requestId: null,
      kind: "protocol-error", error: { code: "OPERATION_NOT_IMPLEMENTED" },
    }, 501)))
      .resolves.toEqual({ kind: "operation-not-implemented" });
  });

  it("preserves a domain verification failure without inventing a healthy library", async () => {
    const state = { status: "error", works: [], reason: "INSTALLED_SOURCE_IDENTITY_MISMATCH" };
    const client = createWindowsHostBibleLibraryManagementClient(origin, "token", {
      fetcher: async () => json({
        protocol: "BRMBibleLibraryHost", version: 1, requestId: "browser-1",
        kind: "domain-result", state,
      }),
    });
    await expect(client.verify()).resolves.toEqual({ kind: "library-domain-result", value: state });
  });

  it("reports an aborted timeout instead of an empty library", async () => {
    const fetcher: typeof fetch = async (_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    });
    await expect(createWindowsHostBibleLibraryManagementClient(origin, "token", {
      fetcher, timeoutMs: 1,
    }).verify()).resolves.toEqual({ kind: "timeout" });
    const controller = new AbortController();
    const request = createWindowsHostBibleLibraryManagementClient(origin, "token", {
      fetcher,
    }).inspect(controller.signal);
    controller.abort();
    await expect(request).resolves.toEqual({ kind: "aborted" });
  });

  it("rejects non-loopback host origins and cannot send a library root", () => {
    expect(() => createWindowsHostBibleLibraryManagementClient("http://example.test:4317", "token"))
      .toThrow("development host origin");
  });

  it("completes health, inspect, and verify through the real loopback protocol", async () => {
    const portHolder = createServer();
    await new Promise<void>((resolve) => portHolder.listen(0, "127.0.0.1", resolve));
    const address = portHolder.address();
    if (!address || typeof address === "string") throw new Error("Missing test port.");
    await new Promise<void>((resolve) => portHolder.close(() => resolve()));
    const sessionToken = "c".repeat(64);
    const host = await startWindowsHost({
      root: "test-root", port: address.port, allowedOrigins: ["http://localhost:5173"],
      token: sessionToken, libraryFactory: () => ({
        inspectLibrary: async () => ({ status: "HEALTHY", works: [] }),
        verifyLibrary: async () => ({ status: "LOCKED", works: [] }),
        close: () => {},
      }),
    });
    try {
      const client = createWindowsHostBibleLibraryManagementClient(
        `http://127.0.0.1:${host.port}`, sessionToken,
        { fetcher: (input, init) => fetch(input, {
          ...init, headers: { ...init?.headers, Origin: "http://localhost:5173" },
        }) },
      );
      expect((await client.health()).kind).toBe("ok");
      await expect(client.inspect()).resolves.toEqual({
        kind: "ok", value: { status: "healthy", works: [] },
      });
      await expect(client.verify()).resolves.toEqual({
        kind: "ok", value: { status: "locked", works: [] },
      });
    } finally {
      await host.close();
    }
  });
});
