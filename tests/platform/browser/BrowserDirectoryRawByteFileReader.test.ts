/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import {
  BrowserDirectoryRawByteFileReader,
  pickBrowserDataDirectory,
  type BrowserDirectoryHandle,
} from "../../../src/platform/browser/BrowserDirectoryRawByteFileReader.js";

describe("BrowserDirectoryRawByteFileReader", () => {
  it("returns exact raw bytes without decoding or normalizing", async () => {
    const sourceBytes = new Uint8Array([0xef, 0xbb, 0xbf, 0x41, 0x0d, 0x0a]);
    const directory: BrowserDirectoryHandle = {
      getFileHandle: vi.fn(async () => ({
        getFile: async () => new Blob([sourceBytes]),
      })),
      queryPermission: vi.fn(async () => "granted"),
      requestPermission: vi.fn(async () => "granted"),
    };
    const reader = new BrowserDirectoryRawByteFileReader(directory);

    expect(Array.from(await reader.readBytes("content.txt"))).toEqual(
      Array.from(sourceBytes),
    );
    expect(directory.getFileHandle).toHaveBeenCalledWith("content.txt");
  });

  it("reports unsupported directory access explicitly", async () => {
    await expect(pickBrowserDataDirectory()).rejects.toThrow(
      "does not support local directory access",
    );
  });
});
