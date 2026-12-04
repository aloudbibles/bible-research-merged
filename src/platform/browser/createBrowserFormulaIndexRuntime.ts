import {
  createFormulaIndexCapability,
  FormulaIndexInvalidDataError,
  FormulaIndexReadError,
  type FormulaIndexCapability,
  type FormulaIndexReader,
} from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import {
  validateThemeFormula,
  type ThemeChainValidationIssue,
  type ThemeFormula,
  type ThemeChainProject,
  type PublishedThemeChainRevision,
  type ThemeChainProjectId,
  type ThemeFormulaId,
} from "../../core/formulaThemeChain/index.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import {
  formulaThemeChainAsset,
  type FormulaThemeChainAssetUrls,
} from "./formulaThemeChainAssets.js";

const ASSET_ID = "brm-formula-discovery-register-v1";
const PAYLOAD_PATH = "brm-formula-index-v1.json";
const PAYLOAD_SHA256 =
  "148b88ee2ed3ebce7b1406943bd01d9ca884f26085bc6ba9cb7ffd9be3666de1";
const AUTHORED_EXPRESSIONS = Object.freeze([
  "1176-n",
  "1162-n",
  "1190-n",
  "1200-n",
  "n+447",
  "n-447",
  "n+644",
  "n+737",
]);

export interface BrowserFormulaIndexRuntime {
  readonly capability: FormulaIndexCapability;
  readonly getState: () => "LOADING" | "READY" | "FAILED";
  dispose(): Promise<void>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidData(
  message: string,
  code = "formulaAsset.invalid",
  path = "asset",
): FormulaIndexInvalidDataError {
  return new FormulaIndexInvalidDataError(message, [
    Object.freeze({
      code,
      message,
      entityKind: "bundle",
      path,
    }),
  ]);
}

function validateManifest(value: unknown): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw invalidData("Formula index manifest is invalid.", "manifest.root", "manifest");
  if (value.schemaVersion !== 1) throw invalidData("Formula index manifest schema is unsupported.", "manifest.schemaVersion", "manifest.schemaVersion");
  if (typeof value.assetId !== "string" || value.assetId.trim() === "") throw invalidData("Formula index manifest assetId is invalid.", "manifest.assetId", "manifest.assetId");
  if (value.assetId !== ASSET_ID) throw invalidData("Formula index manifest assetId is mismatched.", "manifest.assetIdMismatch", "manifest.assetId");
  if (value.payloadPath !== PAYLOAD_PATH) throw invalidData("Formula index manifest payloadPath is mismatched.", "manifest.payloadPath", "manifest.payloadPath");
  if (typeof value.payloadSha256 !== "string" || !/^[0-9a-f]{64}$/.test(value.payloadSha256)) throw invalidData("Formula index manifest payloadSha256 is invalid.", "manifest.payloadSha256", "manifest.payloadSha256");
  if (value.payloadSha256 !== PAYLOAD_SHA256) throw invalidData("Formula index manifest payload hash is mismatched.", "manifest.payloadSha256Mismatch", "manifest.payloadSha256");
  if (value.formulaCount !== 8) throw invalidData("Formula index manifest Formula count is mismatched.", "manifest.formulaCount", "manifest.formulaCount");
  if (value.projectCount !== 0) throw invalidData("Formula index manifest Project count is mismatched.", "manifest.projectCount", "manifest.projectCount");
  if (value.publishedRevisionCount !== 0) throw invalidData("Formula index manifest Revision count is mismatched.", "manifest.publishedRevisionCount", "manifest.publishedRevisionCount");
  if (value.reviewDecision !== "accepted-as-partial") throw invalidData("Formula index manifest reviewDecision is unsupported.", "manifest.reviewDecision", "manifest.reviewDecision");
}

function validatePayload(value: unknown, manifest: Record<string, unknown>): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw invalidData("Formula index payload is invalid.", "payload.root", "payload");
  const allowed = new Set(["schemaVersion", "assetId", "formulas", "projects", "publishedRevisions"]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw invalidData("Formula index payload has an unexpected top-level field.", "payload.unexpectedField", `payload.${key}`);
  }
  if (value.schemaVersion !== 1) throw invalidData("Formula index payload schema is unsupported.", "payload.schemaVersion", "payload.schemaVersion");
  if (value.assetId !== manifest.assetId) throw invalidData("Formula index payload assetId is mismatched.", "payload.assetIdMismatch", "payload.assetId");
  if (!Array.isArray(value.formulas) || value.formulas.length !== 8) throw invalidData("Formula index payload Formula count is mismatched.", "payload.formulaCount", "payload.formulas");
  if (!Array.isArray(value.projects) || value.projects.length !== 0) throw invalidData("Formula index payload Project count is mismatched.", "payload.projectCount", "payload.projects");
  if (!Array.isArray(value.publishedRevisions) || value.publishedRevisions.length !== 0) throw invalidData("Formula index payload Revision count is mismatched.", "payload.publishedRevisionCount", "payload.publishedRevisions");

  const formulas = value.formulas as readonly unknown[];
  const expressions = formulas.map((formula) => isObject(formula) ? formula.expression : undefined);
  if (expressions.length !== AUTHORED_EXPRESSIONS.length ||
      expressions.some((expression, index) => expression !== AUTHORED_EXPRESSIONS[index])) {
    throw invalidData("Formula index payload Formula authored order is mismatched.", "payload.formulaOrder", "payload.formulas");
  }
  for (let index = 0; index < formulas.length; index++) {
    const formula = formulas[index];
    if (!isObject(formula)) throw invalidData("Formula index payload contains a malformed Formula.", "payload.formulaMalformed", `payload.formulas[${index}]`);
    if (!Array.isArray(formula.sourceScopes) ||
        !Array.isArray(formula.targetScopes) ||
        !Array.isArray(formula.projectIds)) {
      throw invalidData("Formula index payload contains a malformed Formula.", "payload.formulaMalformed", `payload.formulas[${index}]`);
    }
    const result = validateThemeFormula(formula as unknown as ThemeFormula);
    if (!result.valid) {
      throw new FormulaIndexInvalidDataError(
        "Formula index payload contains an invalid Formula.",
        result.issues as readonly ThemeChainValidationIssue[],
      );
    }
  }
}

async function fetchExactText(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  }
  if (!response.ok) throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  try {
    return await response.text();
  } catch {
    throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  }
}

export function createBrowserFormulaIndexRuntime(
  assets: FormulaThemeChainAssetUrls = formulaThemeChainAsset,
): BrowserFormulaIndexRuntime {
  let disposed = false;
  let state: "LOADING" | "READY" | "FAILED" = "LOADING";
  let initialization: Promise<{
    readonly formulas: readonly ThemeFormula[];
  }> | null = null;

  const assertOpen = () => {
    if (disposed) throw new FormulaIndexReadError("Formula index runtime is disposed.");
  };

  const openAsset = async () => {
    const manifestText = await fetchExactText(assets.manifestUrl);
    let manifest: unknown;
    try {
      manifest = JSON.parse(manifestText);
    } catch {
      throw new FormulaIndexInvalidDataError("Formula index manifest is malformed.", [
        Object.freeze({
          code: "manifest.malformed",
          message: "Formula index manifest is malformed.",
          entityKind: "bundle",
          path: "manifest",
        }),
      ]);
    }
    validateManifest(manifest);

    let payloadResponse: Response;
    try {
      payloadResponse = await fetch(assets.payloadUrl);
    } catch {
      throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    }
    if (!payloadResponse.ok) throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    let payloadBytes: Uint8Array;
    try {
      payloadBytes = new Uint8Array(await payloadResponse.arrayBuffer());
    } catch {
      throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    }
    const digest = await new WebCryptoSha256Provider().digest(payloadBytes);
    if (digest !== manifest.payloadSha256) {
      throw invalidData("Formula index payload SHA-256 mismatch.", "payload.sha256Mismatch", "payload.sha256");
    }

    let payloadText: string;
    try {
      payloadText = new TextDecoder("utf-8", { fatal: true }).decode(payloadBytes);
    } catch {
      throw invalidData("Formula index payload is not valid UTF-8.", "payload.utf8", "payload");
    }
    let payload: unknown;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      throw invalidData("Formula index payload is malformed.", "payload.malformed", "payload");
    }
    validatePayload(payload, manifest);

    const formulas = Object.freeze(
      (payload.formulas as readonly ThemeFormula[]).map((formula) =>
        Object.freeze({
          ...formula,
          sourceScopes: Object.freeze([]),
          targetScopes: Object.freeze([]),
          projectIds: Object.freeze([]),
        }),
      ),
    );
    state = "READY";
    return Object.freeze({ formulas });
  };

  const getInitialization = () => {
    if (!initialization) {
      initialization = openAsset().catch((error: unknown) => {
        state = "FAILED";
        initialization = null;
        throw error;
      });
    }
    return initialization;
  };

  const reader: FormulaIndexReader & { readonly preserveAuthoredFormulaOrder: true } =
    Object.freeze({
      preserveAuthoredFormulaOrder: true,
      async listFormulas(signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        const opened = await getInitialization();
        assertOpen();
        return opened.formulas;
      },
      async listProjects(_formulaId: ThemeFormulaId, signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        await getInitialization();
        assertOpen();
        return Object.freeze([]) as readonly ThemeChainProject[];
      },
      async getPublishedRevision(_projectId: ThemeChainProjectId, signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        await getInitialization();
        assertOpen();
        return null as PublishedThemeChainRevision | null;
      },
    });

  const capability = createFormulaIndexCapability(reader);
  return Object.freeze({
    capability,
    getState: () => state,
    async dispose() {
      disposed = true;
      initialization = null;
    },
  });
}
