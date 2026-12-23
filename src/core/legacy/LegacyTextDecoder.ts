export interface LegacyTextDecoder {
  decode(bytes: Uint8Array, charset: string): string;
}
