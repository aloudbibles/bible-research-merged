export interface Sha256Provider {
  digest(bytes: Uint8Array): Promise<string>;
}
