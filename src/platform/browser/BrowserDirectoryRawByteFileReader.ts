import type { RawByteFileReader } from "../files/RawByteFileReader.js";

export interface BrowserFileHandle {
  readonly kind?: string;
  getFile(): Promise<Blob>;
}

export interface BrowserDirectoryHandle {
  readonly kind?: string;
  getDirectoryHandle?(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<BrowserDirectoryHandle>;
  getFileHandle(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<BrowserFileHandle>;
  queryPermission(descriptor: {
    readonly mode: "read";
  }): Promise<PermissionState>;
  requestPermission(descriptor: {
    readonly mode: "read";
  }): Promise<PermissionState>;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: () => Promise<BrowserDirectoryHandle>;
}

export async function pickBrowserDataDirectory(): Promise<BrowserDirectoryHandle> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
  if (typeof picker !== "function") {
    throw new Error(
      "This browser does not support local directory access. Use a browser with the File System Access API.",
    );
  }
  return picker.call(window);
}

export class BrowserDirectoryRawByteFileReader implements RawByteFileReader {
  constructor(private readonly directory: BrowserDirectoryHandle) {}

  async readBytes(fileName: string): Promise<Uint8Array> {
    const fileHandle = await this.directory.getFileHandle(fileName);
    if (fileHandle.kind !== undefined && fileHandle.kind !== "file") {
      throw new Error("The selected Bible entry is not a file.");
    }
    const file = await fileHandle.getFile();
    return new Uint8Array(await file.arrayBuffer());
  }
}

export class BrowserLibraryRawByteFileReader extends BrowserDirectoryRawByteFileReader {
  constructor(private readonly root: BrowserDirectoryHandle) {
    super(root);
  }

  override async readBytes(path: string): Promise<Uint8Array> {
    if (!path.includes("/")) {
      if (!["bibles.sqlite", "bibles.manifest.json"].includes(path)) {
        throw new Error("Unexpected Bible library root file.");
      }
      return super.readBytes(path);
    }
    const [sources, code, fileName, extra] = path.split("/");
    if (sources !== "sources" || extra !== undefined ||
        !/^[A-Z][A-Z0-9_]*$/.test(code) || fileName !== `${code}.txt`) {
      throw new Error("Unsafe Bible library Scripture path.");
    }
    const sourceDirectory = await this.root.getDirectoryHandle?.("sources");
    if (!sourceDirectory || (sourceDirectory.kind !== undefined && sourceDirectory.kind !== "directory")) {
      throw new Error("The selected directory cannot read Bible library sources.");
    }
    const workDirectory = await sourceDirectory.getDirectoryHandle?.(code);
    if (!workDirectory || (workDirectory.kind !== undefined && workDirectory.kind !== "directory")) {
      throw new Error("The installed Bible Work directory is unavailable.");
    }
    const file = await workDirectory.getFileHandle(fileName);
    if (file.kind !== undefined && file.kind !== "file") {
      throw new Error("The installed Bible source is not a file.");
    }
    return new Uint8Array(await (await file.getFile()).arrayBuffer());
  }
}
