import { lstat, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

export const DEV_BIBLE_PREFIX = "/__brm_dev_bible/";
const ROOT_FILES = new Set(["bibles.sqlite", "bibles.manifest.json", "source-quality.json"]);
const SOURCE_PATH = /^sources\/([A-Z][A-Z0-9_]*)\/\1\.txt$/;
const LOCK = ".brm-bible-library.lock";

export function devLibraryPlugin(repositoryRoot: string): Plugin {
  const inputRoot = resolve(repositoryRoot, "local-input");
  const libraryRoot = join(inputRoot, "bible");
  return {
    name: "dev-bible-library",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith(DEV_BIBLE_PREFIX)) {
          next();
          return;
        }
        const path = request.url.slice(DEV_BIBLE_PREFIX.length).split("?")[0];
        if (request.method !== "GET" || path.includes("%") ||
            !(ROOT_FILES.has(path) || SOURCE_PATH.test(path) || path === LOCK)) {
          response.writeHead(403).end();
          return;
        }
        try {
          const parts = path.split("/");
          const inputInfo = await lstat(inputRoot);
          if (!inputInfo.isDirectory() || inputInfo.isSymbolicLink()) throw new Error("Unsafe Bible input root.");
          let current = libraryRoot;
          const rootInfo = await lstat(current);
          if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) throw new Error("Unsafe Bible library root.");
          for (const [index, part] of parts.entries()) {
            current = join(current, part);
            const info = await lstat(current);
            if (info.isSymbolicLink() || (index < parts.length - 1 ? !info.isDirectory() : !info.isFile())) {
              throw new Error("Unsafe Bible library entry.");
            }
          }
          response.setHeader("Cache-Control", "no-store");
          response.setHeader("Content-Type", "application/octet-stream");
          response.end(path === LOCK ? undefined : await readFile(current));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") {
            response.writeHead(404).end();
          } else {
            server.config.logger.error(`Development Bible library read failed: ${String(error)}`);
            response.writeHead(500).end();
          }
        }
      });
    },
  };
}
