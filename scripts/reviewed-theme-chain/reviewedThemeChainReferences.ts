import type { PreparedReviewedThemeAnchor, ReviewedThemeReferenceKind } from "./reviewedThemeChainPrepared.js";
import { classifyReferenceKind } from "./reviewedThemeChainValidation.js";

const MEMBER_MARK = "Mark" as const;
const MEMBER_2KINGS = "2Kgs" as const;

export interface ParsedReviewedThemeReference {
  readonly kind: ReviewedThemeReferenceKind;
  readonly anchors: readonly PreparedReviewedThemeAnchor[];
  readonly sourceReference: string;
}

function chineseChapter(text: string): number | null {
  const map: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15, 十六: 16 };
  return map[text] ?? null;
}

function parseCoordinates(text: string, memberKey: "MARK" | "SECOND_KINGS"): { workCode: "Mark" | "2Kgs"; bookCode: "Mark" | "2Kgs"; chapter: number; verse: number | null } | null {
  const prefix = memberKey === "MARK" ? /^可\s*(\d+|[一二三四五六七八九十]+)/u : /^王下\s*(\d+|[一二三四五六七八九十]+)/u;
  const match = prefix.exec(text.trim());
  if (!match) return null;
  const chapter = /^[0-9]+$/u.test(match[1]) ? Number(match[1]) : chineseChapter(match[1]);
  if (!chapter) return null;
  const remainder = text.trim().slice(match[0].length);
  const verseMatch = /^[:：]\s*(\d+)/u.exec(remainder);
  return {
    workCode: memberKey === "MARK" ? MEMBER_MARK : MEMBER_2KINGS,
    bookCode: memberKey === "MARK" ? MEMBER_MARK : MEMBER_2KINGS,
    chapter,
    verse: verseMatch ? Number(verseMatch[1]) : null,
  };
}

export function parseReviewedThemeReference(
  sourceReference: string | null,
  memberKey: "MARK" | "SECOND_KINGS",
  sequenceNo: number,
  displayOrder: number,
  revisionNumber: number = 1,
): ParsedReviewedThemeReference {
  const source = sourceReference?.trim() ?? "";
  if (!source || /^[—－\-]+$/u.test(source)) return { kind: "NONE", anchors: [], sourceReference: source === "—" ? "" : source };
  const kind = classifyReferenceKind(source);
  if (kind !== "VERSE" && kind !== "VERSE_RANGE" && kind !== "MULTI_RANGE" && kind !== "WHOLE_CHAPTER") {
    return { kind, anchors: [], sourceReference: source };
  }
  const parts = kind === "MULTI_RANGE" || kind === "WHOLE_CHAPTER"
    ? source.split(/[、,，；;]/u).map((part) => part.trim()).filter(Boolean)
    : [source];
  const anchors: PreparedReviewedThemeAnchor[] = [];
  let inheritedChapter: number | null = null;
  for (let index = 0; index < parts.length; index += 1) {
    let part = parts[index];
    if (kind === "MULTI_RANGE" && !/^[可王][下]?[\d一二三四五六七八九十]+[:：]/u.test(part) && inheritedChapter !== null) {
      const prefix = memberKey === "MARK" ? "可" : "王下";
      part = `${prefix}${inheritedChapter}:${part}`;
    }
    const base = parseCoordinates(part.replace(/全章/u, ""), memberKey);
    if (!base) return { kind: "UNPARSEABLE", anchors: [], sourceReference: source };
    inheritedChapter = base.chapter;
    let startVerse = base.verse;
    let endVerse = base.verse;
    if (kind === "WHOLE_CHAPTER") {
      startVerse = null;
      endVerse = null;
    } else {
      const range = /[-–—－]\s*(\d+)/u.exec(part);
      if (range) endVerse = Number(range[1]);
    }
    anchors.push({
      anchorId: `anchor:mark-2kings-1-16:${String(sequenceNo).padStart(2, "0")}:${String(displayOrder).padStart(3, "0")}:${memberKey === "MARK" ? "mark" : "2kings"}:${index + 1}${revisionNumber === 1 ? "" : `:revision-${revisionNumber}`}`,
      anchorOrder: index + 1,
      workCode: base.workCode,
      bookCode: base.bookCode,
      startChapter: base.chapter,
      startVerse,
      endChapter: base.chapter,
      endVerse,
      sourceReference: part,
    });
  }
  return { kind, anchors, sourceReference: source };
}
