import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";

export type OsisBookCode = string;
export type CanonicalBookNumber = number;

export interface CanonicalBookIdentity {
  readonly osisBookCode: OsisBookCode;
  readonly bookNumber: CanonicalBookNumber;
}

export interface CanonicalBookCatalog {
  findByOsisId(osisBookCode: OsisBookCode): CanonicalBookIdentity | null;
  findByBookNumber(bookNumber: CanonicalBookNumber): CanonicalBookIdentity | null;
}

export const canonicalBookCatalog: CanonicalBookCatalog = Object.freeze({
  findByOsisId(osisBookCode: OsisBookCode): CanonicalBookIdentity | null {
    if (typeof osisBookCode !== "string" || osisBookCode.length === 0) return null;
    const found = CANONICAL_BOOKS.find((book) => book.osisId === osisBookCode);
    return found ? Object.freeze({ osisBookCode: found.osisId, bookNumber: found.bookNumber }) : null;
  },
  findByBookNumber(bookNumber: CanonicalBookNumber): CanonicalBookIdentity | null {
    if (!Number.isSafeInteger(bookNumber) || bookNumber < 1) return null;
    const found = CANONICAL_BOOKS.find((book) => book.bookNumber === bookNumber);
    return found ? Object.freeze({ osisBookCode: found.osisId, bookNumber: found.bookNumber }) : null;
  },
});
