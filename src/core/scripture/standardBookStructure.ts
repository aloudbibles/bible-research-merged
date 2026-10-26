export interface CanonicalBook {
  readonly bookNumber: number;
  readonly osisId: string;
  readonly title: string;
  readonly abbreviation: string;
  readonly chaptersOffset: number;
  readonly chapterCount: number;
}

const BOOKS: readonly Omit<CanonicalBook, "chaptersOffset">[] = [
  { bookNumber: 1, osisId: "Gen", title: "Genesis", abbreviation: "Gen", chapterCount: 50 },
  { bookNumber: 2, osisId: "Exod", title: "Exodus", abbreviation: "Exod", chapterCount: 40 },
  { bookNumber: 3, osisId: "Lev", title: "Leviticus", abbreviation: "Lev", chapterCount: 27 },
  { bookNumber: 4, osisId: "Num", title: "Numbers", abbreviation: "Num", chapterCount: 36 },
  { bookNumber: 5, osisId: "Deut", title: "Deuteronomy", abbreviation: "Deut", chapterCount: 34 },
  { bookNumber: 6, osisId: "Josh", title: "Joshua", abbreviation: "Josh", chapterCount: 24 },
  { bookNumber: 7, osisId: "Judg", title: "Judges", abbreviation: "Judg", chapterCount: 21 },
  { bookNumber: 8, osisId: "Ruth", title: "Ruth", abbreviation: "Ruth", chapterCount: 4 },
  { bookNumber: 9, osisId: "1Sam", title: "1 Samuel", abbreviation: "1Sam", chapterCount: 31 },
  { bookNumber: 10, osisId: "2Sam", title: "2 Samuel", abbreviation: "2Sam", chapterCount: 24 },
  { bookNumber: 11, osisId: "1Kgs", title: "1 Kings", abbreviation: "1Kgs", chapterCount: 22 },
  { bookNumber: 12, osisId: "2Kgs", title: "2 Kings", abbreviation: "2Kgs", chapterCount: 25 },
  { bookNumber: 13, osisId: "1Chr", title: "1 Chronicles", abbreviation: "1Chr", chapterCount: 29 },
  { bookNumber: 14, osisId: "2Chr", title: "2 Chronicles", abbreviation: "2Chr", chapterCount: 36 },
  { bookNumber: 15, osisId: "Ezra", title: "Ezra", abbreviation: "Ezra", chapterCount: 10 },
  { bookNumber: 16, osisId: "Neh", title: "Nehemiah", abbreviation: "Neh", chapterCount: 13 },
  { bookNumber: 17, osisId: "Esth", title: "Esther", abbreviation: "Esth", chapterCount: 10 },
  { bookNumber: 18, osisId: "Job", title: "Job", abbreviation: "Job", chapterCount: 42 },
  { bookNumber: 19, osisId: "Ps", title: "Psalms", abbreviation: "Ps", chapterCount: 150 },
  { bookNumber: 20, osisId: "Prov", title: "Proverbs", abbreviation: "Prov", chapterCount: 31 },
  { bookNumber: 21, osisId: "Eccl", title: "Ecclesiastes", abbreviation: "Eccl", chapterCount: 12 },
  { bookNumber: 22, osisId: "Song", title: "Song of Solomon", abbreviation: "Song", chapterCount: 8 },
  { bookNumber: 23, osisId: "Isa", title: "Isaiah", abbreviation: "Isa", chapterCount: 66 },
  { bookNumber: 24, osisId: "Jer", title: "Jeremiah", abbreviation: "Jer", chapterCount: 52 },
  { bookNumber: 25, osisId: "Lam", title: "Lamentations", abbreviation: "Lam", chapterCount: 5 },
  { bookNumber: 26, osisId: "Ezek", title: "Ezekiel", abbreviation: "Ezek", chapterCount: 48 },
  { bookNumber: 27, osisId: "Dan", title: "Daniel", abbreviation: "Dan", chapterCount: 12 },
  { bookNumber: 28, osisId: "Hos", title: "Hosea", abbreviation: "Hos", chapterCount: 14 },
  { bookNumber: 29, osisId: "Joel", title: "Joel", abbreviation: "Joel", chapterCount: 3 },
  { bookNumber: 30, osisId: "Amos", title: "Amos", abbreviation: "Amos", chapterCount: 9 },
  { bookNumber: 31, osisId: "Obad", title: "Obadiah", abbreviation: "Obad", chapterCount: 1 },
  { bookNumber: 32, osisId: "Jonah", title: "Jonah", abbreviation: "Jonah", chapterCount: 4 },
  { bookNumber: 33, osisId: "Mic", title: "Micah", abbreviation: "Mic", chapterCount: 7 },
  { bookNumber: 34, osisId: "Nah", title: "Nahum", abbreviation: "Nah", chapterCount: 3 },
  { bookNumber: 35, osisId: "Hab", title: "Habakkuk", abbreviation: "Hab", chapterCount: 3 },
  { bookNumber: 36, osisId: "Zeph", title: "Zephaniah", abbreviation: "Zeph", chapterCount: 3 },
  { bookNumber: 37, osisId: "Hag", title: "Haggai", abbreviation: "Hag", chapterCount: 2 },
  { bookNumber: 38, osisId: "Zech", title: "Zechariah", abbreviation: "Zech", chapterCount: 14 },
  { bookNumber: 39, osisId: "Mal", title: "Malachi", abbreviation: "Mal", chapterCount: 4 },
  { bookNumber: 40, osisId: "Matt", title: "Matthew", abbreviation: "Matt", chapterCount: 28 },
  { bookNumber: 41, osisId: "Mark", title: "Mark", abbreviation: "Mark", chapterCount: 16 },
  { bookNumber: 42, osisId: "Luke", title: "Luke", abbreviation: "Luke", chapterCount: 24 },
  { bookNumber: 43, osisId: "John", title: "John", abbreviation: "John", chapterCount: 21 },
  { bookNumber: 44, osisId: "Acts", title: "Acts", abbreviation: "Acts", chapterCount: 28 },
  { bookNumber: 45, osisId: "Rom", title: "Romans", abbreviation: "Rom", chapterCount: 16 },
  { bookNumber: 46, osisId: "1Cor", title: "1 Corinthians", abbreviation: "1Cor", chapterCount: 16 },
  { bookNumber: 47, osisId: "2Cor", title: "2 Corinthians", abbreviation: "2Cor", chapterCount: 13 },
  { bookNumber: 48, osisId: "Gal", title: "Galatians", abbreviation: "Gal", chapterCount: 6 },
  { bookNumber: 49, osisId: "Eph", title: "Ephesians", abbreviation: "Eph", chapterCount: 6 },
  { bookNumber: 50, osisId: "Phil", title: "Philippians", abbreviation: "Phil", chapterCount: 4 },
  { bookNumber: 51, osisId: "Col", title: "Colossians", abbreviation: "Col", chapterCount: 4 },
  { bookNumber: 52, osisId: "1Thess", title: "1 Thessalonians", abbreviation: "1Thess", chapterCount: 5 },
  { bookNumber: 53, osisId: "2Thess", title: "2 Thessalonians", abbreviation: "2Thess", chapterCount: 3 },
  { bookNumber: 54, osisId: "1Tim", title: "1 Timothy", abbreviation: "1Tim", chapterCount: 6 },
  { bookNumber: 55, osisId: "2Tim", title: "2 Timothy", abbreviation: "2Tim", chapterCount: 4 },
  { bookNumber: 56, osisId: "Titus", title: "Titus", abbreviation: "Titus", chapterCount: 3 },
  { bookNumber: 57, osisId: "Phlm", title: "Philemon", abbreviation: "Phlm", chapterCount: 1 },
  { bookNumber: 58, osisId: "Heb", title: "Hebrews", abbreviation: "Heb", chapterCount: 13 },
  { bookNumber: 59, osisId: "Jas", title: "James", abbreviation: "Jas", chapterCount: 5 },
  { bookNumber: 60, osisId: "1Pet", title: "1 Peter", abbreviation: "1Pet", chapterCount: 5 },
  { bookNumber: 61, osisId: "2Pet", title: "2 Peter", abbreviation: "2Pet", chapterCount: 3 },
  { bookNumber: 62, osisId: "1John", title: "1 John", abbreviation: "1John", chapterCount: 5 },
  { bookNumber: 63, osisId: "2John", title: "2 John", abbreviation: "2John", chapterCount: 1 },
  { bookNumber: 64, osisId: "3John", title: "3 John", abbreviation: "3John", chapterCount: 1 },
  { bookNumber: 65, osisId: "Jude", title: "Jude", abbreviation: "Jude", chapterCount: 1 },
  { bookNumber: 66, osisId: "Rev", title: "Revelation", abbreviation: "Rev", chapterCount: 22 },
];

let chaptersOffset = 0;

export const CANONICAL_BOOKS: readonly CanonicalBook[] = BOOKS.map((book) => {
  const canonicalBook = { ...book, chaptersOffset };
  chaptersOffset += book.chapterCount;
  return canonicalBook;
});

export const TOTAL_CHAPTERS = chaptersOffset;
