export interface RawByteFileReader {
  readBytes(fileName: string): Promise<Uint8Array>;
}
