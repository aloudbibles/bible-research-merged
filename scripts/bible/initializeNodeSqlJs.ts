import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";

const require = createRequire(import.meta.url);

export async function initializeNodeSqlJs() {
  const wasm = await readFile(require.resolve("sql.js/dist/sql-wasm.wasm"));
  return initializeSqlJs(new Uint8Array(wasm));
}
