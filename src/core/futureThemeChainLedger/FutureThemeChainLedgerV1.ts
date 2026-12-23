import canonicalize from "canonicalize";

export type FutureThemeChainLedgerFormulaIdV1 =
  | "formula-translation-n-plus-644"
  | "formula-translation-n-plus-737";

export type FutureThemeChainLedgerRecordTypeV1 =
  | "GENESIS"
  | "PUBLICATION_COMMITTED";

export interface FutureThemeChainLedgerPublicationEvidenceV1 {
  readonly publishedRevisionId: string;
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainLedgerFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly sqliteSha256: string;
  readonly manifestSha256: string;
  readonly publishedAssetVerified: boolean;
  readonly manifestVerified: boolean;
  readonly sqliteVerified: boolean;
  readonly verificationMethod:
    | "PROPOSED"
    | "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1";
}

export interface FutureThemeChainLedgerRecordV1 {
  readonly ledgerVersion: 1;
  readonly recordId: string;
  readonly operationId: string;
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainLedgerFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly sequence: number;
  readonly previousRecordHash: string;
  readonly sqliteSha256: string;
  readonly manifestSha256: string;
  readonly publicationEvidence: FutureThemeChainLedgerPublicationEvidenceV1 | null;
  readonly recordType: FutureThemeChainLedgerRecordTypeV1;
  readonly createdAt: string;
  readonly recordHash: string;
}

export type FutureThemeChainLedgerReplayStatusV1 =
  | "VALID_PREFIX"
  | "INCOMPLETE_TAIL"
  | "CORRUPT_RECORD"
  | "SEQUENCE_CONFLICT"
  | "HASH_CHAIN_CONFLICT"
  | "FORK_DETECTED";

export interface FutureThemeChainLedgerReplayResultV1 {
  readonly status: FutureThemeChainLedgerReplayStatusV1;
  readonly validPrefix: readonly FutureThemeChainLedgerRecordV1[];
  readonly lastRecordHash: string | null;
  readonly confirmedPublicationCommits: readonly {
    readonly record: FutureThemeChainLedgerRecordV1;
    readonly evidence: FutureThemeChainLedgerPublicationEvidenceV1;
  }[];
  readonly reason: string;
}

export type FutureThemeChainLedgerDerivedCurrentStatusV1 =
  | "CURRENT_SELECTED"
  | "UNINITIALIZED"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION";

export interface FutureThemeChainLedgerDerivedCurrentV1 {
  readonly status: FutureThemeChainLedgerDerivedCurrentStatusV1;
  readonly publicationId: string | null;
  readonly formulaId: FutureThemeChainLedgerFormulaIdV1 | null;
  readonly datasetId: string | null;
  readonly revisionId: string | null;
  readonly sequence: number | null;
  readonly manifestSha256: string | null;
  readonly sqliteSha256: string | null;
  readonly reason: string;
}

export function serializeFutureThemeChainLedgerRecordContentV1(
  record: FutureThemeChainLedgerRecordV1,
): string {
  const content = {
    ledgerVersion: record.ledgerVersion,
    recordId: record.recordId,
    operationId: record.operationId,
    publicationId: record.publicationId,
    formulaId: record.formulaId,
    datasetId: record.datasetId,
    revisionId: record.revisionId,
    sequence: record.sequence,
    previousRecordHash: record.previousRecordHash,
    sqliteSha256: record.sqliteSha256,
    manifestSha256: record.manifestSha256,
    publicationEvidence: record.publicationEvidence,
    recordType: record.recordType,
    createdAt: record.createdAt,
  };
  const serialized = canonicalize(content);
  if (serialized === undefined) throw new TypeError("LEDGER_RECORD_NOT_CANONICALIZABLE");
  return serialized;
}

function rotr(value: number, shift: number): number {
  return (value >>> shift) | (value << (32 - shift));
}

export function computeFutureThemeChainLedgerRecordHashV1(
  record: FutureThemeChainLedgerRecordV1,
): string {
  const bytes = new TextEncoder().encode(serializeFutureThemeChainLedgerRecordContentV1(record));
  const constants = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5,
    0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
    0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
    0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x34b0bcb5,
    0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const paddedLength = (bytes.length + 9 + 63) & ~63;
  const padded = new Uint8Array(paddedLength);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  const bitLength = bytes.length * 8;
  view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000));
  view.setUint32(paddedLength - 4, bitLength >>> 0);
  const hash = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const words = new Uint32Array(64);
  for (let offset = 0; offset < paddedLength; offset += 64) {
    for (let index = 0; index < 16; index += 1) {
      words[index] = view.getUint32(offset + index * 4);
    }
    for (let index = 16; index < 64; index += 1) {
      const a = words[index - 15]!;
      const b = words[index - 2]!;
      const s0 = rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3);
      const s1 = rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10);
      words[index] = (words[index - 16]! + s0 + words[index - 7]! + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = Array.from(hash);
    for (let index = 0; index < 64; index += 1) {
      const s1 = rotr(e!, 6) ^ rotr(e!, 11) ^ rotr(e!, 25);
      const ch = (e! & f!) ^ (~e! & g!);
      const temp1 = (h! + s1 + ch + constants[index]! + words[index]!) >>> 0;
      const s0 = rotr(a!, 2) ^ rotr(a!, 13) ^ rotr(a!, 22);
      const maj = (a! & b!) ^ (a! & c!) ^ (b! & c!);
      const temp2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e;
      e = (d! + temp1) >>> 0;
      d = c; c = b; b = a;
      a = (temp1 + temp2) >>> 0;
    }
    hash[0] = (hash[0]! + a!) >>> 0;
    hash[1] = (hash[1]! + b!) >>> 0;
    hash[2] = (hash[2]! + c!) >>> 0;
    hash[3] = (hash[3]! + d!) >>> 0;
    hash[4] = (hash[4]! + e!) >>> 0;
    hash[5] = (hash[5]! + f!) >>> 0;
    hash[6] = (hash[6]! + g!) >>> 0;
    hash[7] = (hash[7]! + h!) >>> 0;
  }
  return Array.from(hash, (word) => word.toString(16).padStart(8, "0")).join("");
}
