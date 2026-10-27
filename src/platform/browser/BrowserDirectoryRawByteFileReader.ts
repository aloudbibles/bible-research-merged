import type { RawByteFileReader } from "../files/RawByteFileReader.js";

export interface BrowserFileHandle {
  getFile(): Promise<Blob>;
}

export interface BrowserDirectoryHandle {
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
    const file = await fileHandle.getFile();
    return new Uint8Array(await file.arrayBuffer());
  }
}
