import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build, stop } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const entry = join(root, "scripts", "import-fingerprint-sqlite.ts");
const require = createRequire(import.meta.url);
let temporary;
try {
  temporary = await mkdtemp(join(tmpdir(), "brm-production-import-runner-"));
  const executable = join(temporary, "import.mjs");
  try {
    await build({
      stdin: {
        contents: `import { runFingerprintProductionImportCli } from ${JSON.stringify(entry)};
await runFingerprintProductionImportCli(${JSON.stringify(root)});`,
        resolveDir: root, sourcefile: "fingerprint-import-cli-entry.mjs",
      },
      outfile: executable, bundle: true, platform: "node", format: "esm", target: "node22",
      loader: { ".sql": "text" },
      define: { "import.meta.url": JSON.stringify(pathToFileURL(entry).href) },
      plugins: [{
        name: "external-sqlite-runtime",
        setup(builder) {
          builder.onResolve({ filter: /^sql\.js$/ }, () => ({
            path: pathToFileURL(require.resolve("sql.js")).href, external: true,
          }));
          builder.onResolve({ filter: /^sql\.js\/dist\/sql-wasm\.wasm\?url$/ }, () => ({
            path: require.resolve("sql.js/dist/sql-wasm.wasm"), namespace: "wasm-url",
          }));
          builder.onLoad({ filter: /.*/, namespace: "wasm-url" }, ({ path }) => ({
            contents: `export default ${JSON.stringify(pathToFileURL(path).href)};`, loader: "js",
          }));
        },
      }],
    });
  } finally { stop(); }
  process.exitCode = await new Promise((accept, reject) => {
    const child = spawn(process.execPath, [executable, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (signal) console.error(`FINGERPRINT_IMPORT_CHILD_SIGNAL: ${signal}`);
      accept(signal === null && code !== null ? code : 1);
    });
  });
} catch (error) {
  console.error("FINGERPRINT_IMPORT_RUNNER_FAILED:", error);
  process.exitCode = 1;
} finally {
  if (temporary) {
    try { await rm(temporary, { recursive: true }); }
    catch (error) { console.error("FINGERPRINT_IMPORT_RUNNER_CLEANUP_FAILED:", error); process.exitCode = 1; }
  }
}
