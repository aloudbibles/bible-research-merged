import { describe, expect, it, vi } from "vitest";
import {
  createFormulaImportCapability,
  FormulaImportCapabilityError,
  type CandidateDataset,
  type FormulaImportPlatformPort,
} from "../../../src/application/themeChainExcel/FormulaImportCapability.js";

function syntheticDataset(label: string): CandidateDataset {
  return {
    formulaId: `formula:${label}`,
    datasetId: `dataset:${label}`,
    chapters: [],
    candidates: [],
    formalStepCount: 0,
  };
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe("FormulaImportCapability", () => {
  it("preserves CREATED and ALREADY_STAGED confirmation results", async () => {
    const dataset = syntheticDataset("n447");
    const confirm = vi.fn()
      .mockResolvedValueOnce({ status: "CREATED", sessionId: "session-a", dataset })
      .mockResolvedValueOnce({ status: "ALREADY_STAGED", sessionId: "session-a", dataset });
    const port: FormulaImportPlatformPort = {
      confirm,
      save: vi.fn(),
      open: vi.fn(),
      disposeSession: vi.fn(),
      dispose: vi.fn(),
    };
    const capability = createFormulaImportCapability(port);
    await expect(capability.confirm({ dataset, sourceFileName: "a.xlsx", sourceHash: "a".repeat(64) }))
      .resolves.toMatchObject({ status: "CREATED", sessionId: "session-a" });
    await capability.disposeSession();
    await expect(capability.confirm({ dataset, sourceFileName: "a.xlsx", sourceHash: "a".repeat(64) }))
      .resolves.toMatchObject({ status: "ALREADY_STAGED", sessionId: "session-a" });
  });

  it("blocks concurrent confirm operations and requires an active session for save", async () => {
    const pending = deferred<{ status: "CREATED"; sessionId: string; dataset: CandidateDataset }>();
    const port: FormulaImportPlatformPort = {
      confirm: vi.fn(() => pending.promise),
      save: vi.fn(),
      open: vi.fn(),
      disposeSession: vi.fn(),
      dispose: vi.fn(),
    };
    const capability = createFormulaImportCapability(port);
    const dataset = syntheticDataset("busy");
    const operation = capability.confirm({ dataset, sourceFileName: "busy.xlsx", sourceHash: "b".repeat(64) });
    await expect(capability.confirm({ dataset, sourceFileName: "busy.xlsx", sourceHash: "b".repeat(64) }))
      .rejects.toMatchObject({ code: "BUSY" });
    await expect(capability.save(dataset))
      .rejects.toMatchObject({ code: "BUSY" });
    pending.resolve({ status: "CREATED", sessionId: "busy-session", dataset });
    await operation;
  });

  it("cleans a failed confirmation and makes dispose double-safe", async () => {
    const disposeSession = vi.fn(async () => undefined);
    const dispose = vi.fn(async () => undefined);
    const port: FormulaImportPlatformPort = {
      confirm: vi.fn(async () => {
        throw new FormulaImportCapabilityError("INCOMPLETE_CANDIDATE_DATA", "write failed");
      }),
      save: vi.fn(),
      open: vi.fn(),
      disposeSession,
      dispose,
    };
    const capability = createFormulaImportCapability(port);
    const dataset = syntheticDataset("failure");
    await expect(capability.confirm({ dataset, sourceFileName: "bad.xlsx", sourceHash: "c".repeat(64) }))
      .rejects.toMatchObject({ code: "INCOMPLETE_CANDIDATE_DATA" });
    await capability.dispose();
    await capability.dispose();
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("rejects save and open after dispose", async () => {
    const port: FormulaImportPlatformPort = {
      confirm: vi.fn(),
      save: vi.fn(),
      open: vi.fn(),
      disposeSession: vi.fn(),
      dispose: vi.fn(async () => undefined),
    };
    const capability = createFormulaImportCapability(port);
    await capability.dispose();
    await expect(capability.save(syntheticDataset("disposed")))
      .rejects.toMatchObject({ code: "DISPOSED" });
    await expect(capability.open(new Uint8Array([1])))
      .rejects.toMatchObject({ code: "DISPOSED" });
  });
});
