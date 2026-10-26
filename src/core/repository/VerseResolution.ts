import type { Chapter } from "../scripture/Chapter.js";
import type { Verse } from "../scripture/Verse.js";
import type { VerseRequest } from "./VerseRequest.js";

export type VerseResolution =
  | {
      readonly status: "available";
      readonly request: VerseRequest;
      readonly chapter: Chapter;
      readonly verse: Verse;
    }
  | {
      readonly status: "verse-unavailable";
      readonly request: VerseRequest;
      readonly chapter: Chapter;
      readonly requestedVerseNumber: number;
    }
  | {
      readonly status: "chapter-unavailable";
      readonly request: VerseRequest;
      readonly requestedVerseNumber: number;
    }
  | {
      readonly status: "work-unavailable";
      readonly request: VerseRequest;
    }
  | {
      readonly status: "invalid-request";
      readonly request: VerseRequest;
      readonly reason: string;
    };
