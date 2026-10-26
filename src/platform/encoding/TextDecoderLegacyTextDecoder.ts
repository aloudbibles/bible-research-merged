import type { LegacyTextDecoder } from "../../core/legacy/LegacyTextDecoder.js";

export class TextDecoderLegacyTextDecoder implements LegacyTextDecoder {
  decode(bytes: Uint8Array, charset: string): string {
    return new TextDecoder(charset, {
      fatal: true,
      ignoreBOM: true,
    }).decode(bytes);
  }
}
