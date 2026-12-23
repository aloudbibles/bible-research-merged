import { resolve } from "node:path";
import { startWindowsHost } from "./windowsHost.js";

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const values = new Map<string, string>();
const origins: string[] = [];
let showToken = false;
for (let index = 0; index < args.length; index++) {
  const flag = args[index];
  if (flag === "--show-token") {
    if (showToken) throw new Error("Duplicate --show-token.");
    showToken = true;
  } else if (flag === "--origin" && args[index + 1] && !args[index + 1].startsWith("--")) {
    origins.push(args[++index]);
  } else if (["--root", "--port"].includes(flag) &&
      !values.has(flag) && args[index + 1] && !args[index + 1].startsWith("--")) {
    values.set(flag, args[++index]);
  } else {
    throw new Error("Usage: npm run bible:host -- --root <explicit-library-root> --origin <local-app-origin> [--origin <another-local-origin>] [--port 4317] [--show-token]");
  }
}

if (!values.has("--root") || !origins.length) {
  throw new Error("Explicit --root and --origin are required.");
}
const portText = values.get("--port") ?? "4317";
if (!/^[1-9][0-9]*$/.test(portText)) throw new Error("Invalid --port.");

try {
  const root = resolve(values.get("--root")!);
  const host = await startWindowsHost({
    root, port: Number(portText), allowedOrigins: origins,
  });
  console.log(`Bible development host listening at http://127.0.0.1:${host.port}`);
  console.log(`Read-only library root: ${root}`);
  console.log("Mode: read-only (health, inspectLibrary, verifyLibrary; mutation unavailable)");
  console.log(`Allowed origins: ${origins.join(", ")}`);
  if (showToken) {
    console.log(`Session token for manual browser entry: ${host.token}`);
  } else {
    console.log("Session token hidden. Restart with --show-token to enter it manually in the browser.");
  }
  const stop = () => { void host.close().then(() => process.exit(0)); };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (error) {
  if ((error as NodeJS.ErrnoException)?.code === "EADDRINUSE") {
    console.error(`Bible development host cannot bind port ${portText}: address already in use.`);
  } else {
    console.error("Bible development host could not start. Check root, origin, and port.");
  }
  process.exitCode = 1;
}
