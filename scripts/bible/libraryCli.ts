import { resolve } from "node:path";
import { BibleLibrary } from "./bibleLibrary.js";
import { ROOTS } from "./runDisposableMergePilot.js";

const args = process.argv.slice(2);
const [action, argument] = args[0] === "--" ? args.slice(1) : args;
const library = new BibleLibrary(resolve("local-input", "bible"));
try {
  switch (action) {
    case "verify":
      console.log(JSON.stringify(await library.verifyLibrary(), null, 2));
      break;
    case "reconcile":
      console.log(await library.reconcileLibrary(argument === "--recover-lock"));
      break;
    case "bootstrap-cuvs":
      console.log(await library.bootstrapFromLocalPackage(ROOTS.CUVS));
      break;
    case "install-local":
      if (!argument) throw new Error("An explicit local package path is required.");
      console.log(await library.installFromLocalPackage(argument));
      break;
    case "remove":
      if (!argument) throw new Error("A Work code is required.");
      console.log(await library.removeWork(argument));
      break;
    default:
      throw new Error("Use verify, reconcile [--recover-lock], bootstrap-cuvs, install-local <path>, or remove <code>.");
  }
} finally {
  library.close();
}
