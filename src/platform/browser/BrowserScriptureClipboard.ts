import type { ScriptureClipboard } from "../../application/scripture-copy/ScriptureClipboard.js";

export class BrowserScriptureClipboard implements ScriptureClipboard {
  async writeText(text: string): Promise<void> {
    if (!navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function") {
      throw new Error("当前环境不支持复制");
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      throw new Error("复制失败，请检查浏览器剪贴板权限。");
    }
  }
}
