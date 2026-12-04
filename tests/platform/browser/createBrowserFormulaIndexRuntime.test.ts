import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexReadError,
} from "../../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import { createBrowserFormulaIndexRuntime } from "../../../src/platform/browser/createBrowserFormulaIndexRuntime.js";

const manifestUrl = "test://formula-manifest";
const payloadUrl = "test://formula-payload";
const allFilter = {
  query: "",
  publicationStatus: "all" as const,
  completeness: "all" as const,
};

function exactAssets() {
  return {
    manifestUrl,
    payloadUrl,
  };
}

function bodyBytes(raw: string | Uint8Array): Uint8Array {
  return typeof raw === "string"
    ? new TextEncoder().encode(raw)
    : raw;
}

function mockAssetResponses(
  manifestText: string,
  payloadText: string | Uint8Array,
) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url === manifestUrl) {
      return new Response(manifestText, { status: 200 });
    }
    if (url === payloadUrl) {
      return new Response(bodyBytes(payloadText), { status: 200 });
    }
    return new Response(null, { status: 404 });
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser Formula Index runtime", () => {
  it("loads the exact published Formula-only asset in authored order", async () => {
    const manifest = readFileSync(
      "assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json",
      "utf8",
    );
    const payload = readFileSync(
      "assets/formula-theme-chain/v1/brm-formula-index-v1.json",
    );
    mockAssetResponses(manifest, payload);

    const runtime = createBrowserFormulaIndexRuntime(exactAssets());
    const formulas = await runtime.capability.listFormulas(allFilter);

    expect(runtime.getState()).toBe("READY");
    expect(formulas.map((formula) => formula.expression)).toEqual([
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "n+447",
      "n-447",
      "n+644",
      "n+737",
    ]);
    expect(formulas).toHaveLength(8);
    for (const formula of formulas) {
      expect(formula.projectIds).toEqual([]);
      expect(Object.isFrozen(formula)).toBe(true);
      expect(Object.isFrozen(formula.projectIds)).toBe(true);
    }

    for (const formula of formulas) {
      await expect(runtime.capability.listProjects(formula.id)).resolves.toEqual([]);
    }
    await expect(runtime.capability.listProjects("unknown-formula"))
      .rejects.toBeInstanceOf(FormulaIndexFormulaNotFoundError);
    await expect(runtime.capability.getPublishedRevision("unknown-project"))
      .rejects.toBeInstanceOf(Error);
  });

  it("returns detached immutable Formula records", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    const first = await runtime.capability.listFormulas(allFilter);
    const second = await runtime.capability.listFormulas(allFilter);
    expect(first).toBe(second);

    const mutable = first[0] as unknown as { title: string; projectIds: string[] };
    expect(() => {
      mutable.title = "changed";
      mutable.projectIds.push("fake");
    }).toThrow();
  });

  it("fails closed on payload hash mismatch", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, new Uint8Array([...payload, 32]));
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
    expect(runtime.getState()).toBe("FAILED");
  });

  it("fails closed on manifest assetId mismatch", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.assetId = "wrong-asset";
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on manifest count mismatch", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.formulaCount = 7;
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on unsupported manifest and payload schema", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.schemaVersion = 2;
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const payloadObject = JSON.parse(payload.toString("utf8"));
    payloadObject.schemaVersion = 2;
    const validManifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    mockAssetResponses(validManifest, JSON.stringify(payloadObject));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on malformed manifest and malformed payload", async () => {
    mockAssetResponses("{", readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json"));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    mockAssetResponses(manifest, "{");
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on Core-invalid Formula and payload assetId mismatch", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payloadObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json", "utf8"));
    payloadObject.formulas[0].title = "";
    mockAssetResponses(manifest, JSON.stringify(payloadObject));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const validManifestObject = JSON.parse(manifest);
    const mismatchedPayload = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json", "utf8"));
    mismatchedPayload.assetId = "wrong-payload";
    mockAssetResponses(manifest, JSON.stringify(mismatchedPayload));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
    expect(validManifestObject.assetId).toBe("brm-formula-discovery-register-v1");
  });

  it("fails closed with explicit read failure for unavailable assets", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());
    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexReadError);
  });
});
