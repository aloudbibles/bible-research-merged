import {
  createScriptureSearchCapability,
  type ScriptureSearchCapability,
  type ScriptureSearchRuntime,
} from "../../application/scripture-search/ScriptureSearchCapability.js";

export function createBrowserScriptureSearchCapability(
  runtime: ScriptureSearchRuntime,
): ScriptureSearchCapability {
  return createScriptureSearchCapability(runtime);
}
