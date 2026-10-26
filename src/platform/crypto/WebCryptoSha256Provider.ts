import type { Sha256Provider } from "../../core/legacy/Sha256Provider.js";

export class WebCryptoSha256Provider implements Sha256Provider {
  async digest(bytes: Uint8Array): Promise<string> {
    const digest = await globalThis.crypto.subtle.digest(
      "SHA-256",
      new Uint8Array(bytes),
    );

    return Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  }
}
