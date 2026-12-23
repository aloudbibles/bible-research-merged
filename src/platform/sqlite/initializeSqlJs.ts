import initSqlJs from "sql.js";
import type { SqlJsStatic } from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm.wasm?url";

let initialization: Promise<SqlJsStatic> | undefined;

export function initializeSqlJs(wasmBinary?: Uint8Array): Promise<SqlJsStatic> {
  if (!initialization) {
    const config = wasmBinary
      ? { wasmBinary: wasmBinary.slice().buffer }
      : { locateFile: () => wasmUrl };
    initialization = initSqlJs(config).catch((error: unknown) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}
