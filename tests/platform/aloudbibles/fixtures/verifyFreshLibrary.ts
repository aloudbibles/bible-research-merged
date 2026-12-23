import { strictEqual } from "node:assert";

const root = process.argv.at(-1);
if (!root) throw new Error("Disposable library root is required.");

process.chdir(root);
const { BibleLibrary } = await import("../../../../scripts/bible/bibleLibrary.js");
const library = new BibleLibrary(root);
strictEqual((await library.verifyLibrary()).status, "HEALTHY");
strictEqual(await library.reconcileLibrary(), "NO_CHANGES");
strictEqual((await library.verifyLibrary()).status, "HEALTHY");
console.log("FRESH_LIBRARY_PROCESS_PASS");
