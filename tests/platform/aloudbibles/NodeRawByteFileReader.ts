import { readFile } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import type { RawByteFileReader } from "../../../src/platform/files/RawByteFileReader.js";

export class NodeRawByteFileReader implements RawByteFileReader {
  readonly #root: string;

  constructor(root: string) {
    this.#root = resolve(root);
  }

  async readBytes(fileName: string): Promise<Uint8Array> {
    if (isAbsolute(fileName)) {
      throw new Error("Fixture file names must be relative to the fixture root.");
    }
    const filePath = resolve(this.#root, fileName);
    const pathFromRoot = relative(this.#root, filePath);
    if (
      pathFromRoot === "" ||
      pathFromRoot === ".." ||
      pathFromRoot.startsWith(`..${sep}`) ||
      isAbsolute(pathFromRoot)
    ) {
      throw new Error("Fixture file name escapes the fixture root.");
    }
    return new Uint8Array(await readFile(filePath));
  }
}
