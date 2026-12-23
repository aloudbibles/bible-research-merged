import { afterEach, describe, expect, it, vi } from "vitest";
import { BrowserScriptureClipboard } from "../../src/platform/browser/BrowserScriptureClipboard.js";

describe("BrowserScriptureClipboard", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("writes the complete text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    await new BrowserScriptureClipboard().writeText("(Mak7:6)text");
    expect(writeText).toHaveBeenCalledWith("(Mak7:6)text");
  });

  it("returns a controlled missing-clipboard error", async () => {
    vi.stubGlobal("navigator", {});
    await expect(
      new BrowserScriptureClipboard().writeText("text"),
    ).rejects.toThrow("当前环境不支持复制");
  });

  it("returns a controlled permission error", async () => {
    vi.stubGlobal("navigator", {
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new DOMException("denied", "NotAllowedError")),
      },
    });
    await expect(
      new BrowserScriptureClipboard().writeText("text"),
    ).rejects.toThrow("复制失败，请检查浏览器剪贴板权限。");
  });
});
