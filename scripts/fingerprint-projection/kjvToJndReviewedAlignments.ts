export interface AlignmentUnitDefinition {
  readonly id: string;
  readonly bookCode: string;
  readonly chapters: readonly number[];
}

export interface VerseAlignmentRule {
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly sourceStartVerse: number;
  readonly sourceEndVerse: number;
  readonly targetChapter: number;
  readonly targetStartVerse: number;
  readonly targetEndVerse: number;
}

export interface ReviewedStepNote {
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly stepOrder: number;
  readonly supportingNote: string;
  readonly rationale: string;
}

export interface ReviewedVerseSegment {
  readonly sourceStartVerse: number;
  readonly sourceEndVerse: number;
  readonly targetChapter: number;
  readonly targetStartVerse: number;
  readonly targetEndVerse: number;
  readonly mappingType: "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_ONE";
}

export interface ReviewedStepDirective {
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly stepOrder: number;
  readonly disposition: "EXPLICIT" | "CROSS_CHAPTER_REJECTED" | "UNRESOLVED";
  readonly alignmentUnit: string;
  readonly segments: readonly ReviewedVerseSegment[];
  readonly supportingNote: string;
  readonly rationale: string;
}

export const ALIGNMENT_UNITS: readonly AlignmentUnitDefinition[] = Object.freeze([
  { id: "LEVITICUS_5_6", bookCode: "Lev", chapters: [5, 6] },
  { id: "NUMBERS_12_13", bookCode: "Num", chapters: [12, 13] },
  { id: "FIRST_SAMUEL_23_24", bookCode: "1Sam", chapters: [23, 24] },
  { id: "JOB_38_41", bookCode: "Job", chapters: [38, 39, 40, 41] },
  { id: "EZEKIEL_20_21", bookCode: "Ezek", chapters: [20, 21] },
  { id: "HOSEA_11_12", bookCode: "Hos", chapters: [11, 12] },
  { id: "JONAH_1_2", bookCode: "Jonah", chapters: [1, 2] },
]);

export const REVIEWED_VERSE_ALIGNMENT_RULES: readonly VerseAlignmentRule[] = Object.freeze([
  { bookCode: "Lev", chapterNumber: 5, sourceStartVerse: 1, sourceEndVerse: 19, targetChapter: 5, targetStartVerse: 1, targetEndVerse: 19 },
  { bookCode: "Lev", chapterNumber: 6, sourceStartVerse: 1, sourceEndVerse: 7, targetChapter: 5, targetStartVerse: 20, targetEndVerse: 26 },
  { bookCode: "Lev", chapterNumber: 6, sourceStartVerse: 8, sourceEndVerse: 30, targetChapter: 6, targetStartVerse: 1, targetEndVerse: 23 },
  { bookCode: "Num", chapterNumber: 12, sourceStartVerse: 1, sourceEndVerse: 15, targetChapter: 12, targetStartVerse: 1, targetEndVerse: 15 },
  { bookCode: "Num", chapterNumber: 12, sourceStartVerse: 16, sourceEndVerse: 16, targetChapter: 13, targetStartVerse: 1, targetEndVerse: 1 },
  { bookCode: "Num", chapterNumber: 13, sourceStartVerse: 1, sourceEndVerse: 33, targetChapter: 13, targetStartVerse: 2, targetEndVerse: 34 },
  { bookCode: "1Sam", chapterNumber: 23, sourceStartVerse: 1, sourceEndVerse: 28, targetChapter: 23, targetStartVerse: 1, targetEndVerse: 28 },
  { bookCode: "1Sam", chapterNumber: 23, sourceStartVerse: 29, sourceEndVerse: 29, targetChapter: 24, targetStartVerse: 1, targetEndVerse: 1 },
  { bookCode: "1Sam", chapterNumber: 24, sourceStartVerse: 1, sourceEndVerse: 22, targetChapter: 24, targetStartVerse: 2, targetEndVerse: 23 },
  { bookCode: "Job", chapterNumber: 38, sourceStartVerse: 1, sourceEndVerse: 38, targetChapter: 38, targetStartVerse: 1, targetEndVerse: 38 },
  { bookCode: "Job", chapterNumber: 38, sourceStartVerse: 39, sourceEndVerse: 41, targetChapter: 39, targetStartVerse: 1, targetEndVerse: 3 },
  { bookCode: "Job", chapterNumber: 39, sourceStartVerse: 1, sourceEndVerse: 30, targetChapter: 39, targetStartVerse: 4, targetEndVerse: 33 },
  { bookCode: "Job", chapterNumber: 40, sourceStartVerse: 1, sourceEndVerse: 5, targetChapter: 39, targetStartVerse: 34, targetEndVerse: 38 },
  { bookCode: "Job", chapterNumber: 40, sourceStartVerse: 6, sourceEndVerse: 24, targetChapter: 40, targetStartVerse: 1, targetEndVerse: 19 },
  { bookCode: "Job", chapterNumber: 41, sourceStartVerse: 1, sourceEndVerse: 8, targetChapter: 40, targetStartVerse: 20, targetEndVerse: 27 },
  { bookCode: "Job", chapterNumber: 41, sourceStartVerse: 9, sourceEndVerse: 10, targetChapter: 41, targetStartVerse: 1, targetEndVerse: 1 },
  { bookCode: "Job", chapterNumber: 41, sourceStartVerse: 11, sourceEndVerse: 11, targetChapter: 41, targetStartVerse: 2, targetEndVerse: 2 },
  { bookCode: "Job", chapterNumber: 41, sourceStartVerse: 12, sourceEndVerse: 34, targetChapter: 41, targetStartVerse: 3, targetEndVerse: 25 },
  { bookCode: "Ezek", chapterNumber: 20, sourceStartVerse: 1, sourceEndVerse: 44, targetChapter: 20, targetStartVerse: 1, targetEndVerse: 44 },
  { bookCode: "Ezek", chapterNumber: 20, sourceStartVerse: 45, sourceEndVerse: 49, targetChapter: 21, targetStartVerse: 1, targetEndVerse: 5 },
  { bookCode: "Ezek", chapterNumber: 21, sourceStartVerse: 1, sourceEndVerse: 32, targetChapter: 21, targetStartVerse: 6, targetEndVerse: 37 },
  { bookCode: "Hos", chapterNumber: 11, sourceStartVerse: 1, sourceEndVerse: 11, targetChapter: 11, targetStartVerse: 1, targetEndVerse: 11 },
  { bookCode: "Hos", chapterNumber: 11, sourceStartVerse: 12, sourceEndVerse: 12, targetChapter: 12, targetStartVerse: 1, targetEndVerse: 1 },
  { bookCode: "Hos", chapterNumber: 12, sourceStartVerse: 1, sourceEndVerse: 14, targetChapter: 12, targetStartVerse: 2, targetEndVerse: 15 },
  { bookCode: "Jonah", chapterNumber: 1, sourceStartVerse: 1, sourceEndVerse: 16, targetChapter: 1, targetStartVerse: 1, targetEndVerse: 16 },
  { bookCode: "Jonah", chapterNumber: 1, sourceStartVerse: 17, sourceEndVerse: 17, targetChapter: 2, targetStartVerse: 1, targetEndVerse: 1 },
  { bookCode: "Jonah", chapterNumber: 2, sourceStartVerse: 1, sourceEndVerse: 1, targetChapter: 2, targetStartVerse: 2, targetEndVerse: 2 },
  { bookCode: "Jonah", chapterNumber: 2, sourceStartVerse: 3, sourceEndVerse: 10, targetChapter: 2, targetStartVerse: 4, targetEndVerse: 11 },
  { bookCode: "Ps", chapterNumber: 13, sourceStartVerse: 1, sourceEndVerse: 4, targetChapter: 13, targetStartVerse: 1, targetEndVerse: 4 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 1, sourceEndVerse: 4, targetChapter: 13, targetStartVerse: 1, targetEndVerse: 4 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 5, sourceEndVerse: 6, targetChapter: 13, targetStartVerse: 5, targetEndVerse: 6 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 7, sourceEndVerse: 10, targetChapter: 13, targetStartVerse: 7, targetEndVerse: 10 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 11, sourceEndVerse: 11, targetChapter: 13, targetStartVerse: 11, targetEndVerse: 11 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 12, sourceEndVerse: 12, targetChapter: 13, targetStartVerse: 12, targetEndVerse: 12 },
  { bookCode: "2Cor", chapterNumber: 13, sourceStartVerse: 13, sourceEndVerse: 14, targetChapter: 13, targetStartVerse: 13, targetEndVerse: 13 },
]);

const notes: readonly ReviewedStepNote[] = [
  ["Lev", 5, 1, "The testimony, impurity, and rash-oath cases lead to guilt.", "The French JND clauses retain the same three successive conditional cases and their guilt formula."],
  ["Lev", 5, 2, "The guilty person confesses the offense and brings a female sheep or goat as the sin offering.", "The confession and prescribed flock offering occur in the same order in both texts."],
  ["Lev", 5, 3, "A person unable to bring a lamb brings two birds; the priest offers the sin offering before the burnt offering.", "The French retains the poverty condition, two birds, offering order, and priestly atonement."],
  ["Lev", 5, 4, "The tenth of an ephah of flour is brought without oil or frankincense; the remnant belongs to the priest.", "The French preserves the measure, both prohibitions, the memorial portion, forgiveness, and priest's share."],
  ["Lev", 5, 5, "A trespass in the LORD's holy things requires an unblemished ram and restitution with an added fifth.", "The JND verses describe the same holy things, estimated ram, restitution, fifth, and forgiveness."],
  ["Lev", 5, 6, "Unrecognized commandment-sin is followed by a ram offering and the declaration of trespass against the LORD.", "The French preserves the ignorance, guilt, ram, atonement, forgiveness, and concluding trespass statement."],
  ["Lev", 6, 1, "The false oath and withholding of another's property require restitution with an added fifth and a ram.", "The complete KJV 6:1-7 unit is placed at JND 5:20-26, crossing the chapter boundary."],
  ["Lev", 6, 2, "The burnt offering remains on the altar overnight; the priest removes ashes and keeps the fire burning.", "The source range resumes at the burnt-offering law; JND places that whole unit at 6:1-6."],
  ["Lev", 6, 3, "The grain offering is presented, memorialized with oil and frankincense, and eaten unleavened in a holy place.", "The same offering, memorial, priestly portion, and unleavened eating clauses align in order."],
  ["Lev", 6, 4, "Aaron's continual grain offering is prepared with oil, wholly burned, and not eaten.", "The French clauses preserve the anointing-day offering, morning/evening portions, and whole-burning rule."],
  ["Lev", 6, 5, "The sin offering is killed, eaten by priests, and subject to rules for contact, blood, vessels, and holy place.", "The French maintains each handling rule and the final prohibition against eating the offering."],
  ["Num", 12, 1, "Miriam and Aaron oppose Moses; the LORD summons them and distinguishes Moses' direct speech.", "The same dispute, summons, prophet contrast, and Moses' unique relation appear in the same verse sequence."],
  ["Num", 12, 2, "The LORD's anger departs; Miriam is struck, Aaron pleads, and Moses asks for her healing.", "The French preserves the cloud's departure, leprosy, confession, plea, and healing request."],
  ["Num", 12, 3, "Miriam's exclusion lasts seven days; the camp then moves from Hazeroth to Paran.", "The first clause remains at JND 12:15; the move from Hazeroth is the opening verse of JND 13."],
  ["Num", 13, 1, "The LORD commissions the spies; their leaders and tribal names are listed, then Moses sends them to inspect Canaan.", "The same commission, names, renaming of Hoshea, and instructions align; JND begins this chapter one verse later."],
  ["Num", 13, 2, "The spies travel through the land, visit Hebron and Eshcol, return after forty days, and bring fruit.", "Route, named locations, grape cluster, return, and report preparation align in the same order."],
  ["Num", 13, 3, "The report praises the land but warns of strong inhabitants; Caleb urges possession and the others dissent.", "The French retains the report, opposing assessments, and the same final reference to Anak's descendants."],
  ["1Sam", 23, 1, "David rescues Keilah, Saul prepares a siege, and David consults the LORD before leaving.", "The French preserves the rescue, ephod inquiry, Saul's plan, divine answers, and departure."],
  ["1Sam", 23, 2, "David and his men escape; Saul searches while David stays in Ziph's strongholds.", "The same sequence of flight, wilderness refuge, and Saul's unsuccessful pursuit is present."],
  ["1Sam", 23, 3, "Jonathan visits David, strengthens him in God, confirms his future kingship, and makes a covenant.", "The French aligns Jonathan's encouragement, succession statement, covenant, and separation."],
  ["1Sam", 23, 4, "The Ziphites betray David; Saul pursues, then turns toward the Philistines; David reaches Engedi.", "The betrayal and pursuit remain at JND 23:19-28; the move to Engedi opens JND 24."],
  ["1Sam", 24, 1, "Saul returns to pursue David; in the cave David cuts Saul's robe, then restrains his men.", "JND 24:1 first carries the close of the prior chapter; the cave episode begins at JND 24:2."],
  ["1Sam", 24, 2, "David addresses Saul: the robe proves he spared him; he asks the LORD to judge between them.", "The French preserves the robe proof, repeated appeal, proverb, and appeal for divine judgment."],
  ["1Sam", 24, 3, "Saul weeps, acknowledges David's righteousness and future kingship, asks for an oath, then departs.", "The JND's closing exchange and oath occupy 24:17-23 after the one-verse chapter offset."],
  ["Job", 38, 1, "The LORD questions Job about earth's foundations and the sea's limits.", "The French preserves the creation questions, cornerstone, stars, sea, cloud, and bounded waves."],
  ["Job", 38, 2, "The morning, earth's surface, light and darkness, snow, hail, and paths of light are questioned.", "The JND clauses follow the same interrogative sequence and retain the snow/hail reserve."],
  ["Job", 38, 3, "The questions move through rain, wilderness, plants, dew, ice, constellations, clouds, and wisdom.", "The source and French text share the same ordered natural phenomena and closing cloud questions."],
  ["Job", 38, 4, "The LORD asks who provides prey for lions and food for the raven.", "These animal-provision questions begin JND 39, so the KJV Step crosses the chapter boundary."],
  ["Job", 39, 1, "Mountain goats give birth, then the wild ass is described as free of the city and its driver.", "JND 39:4-15 preserves birth, young, wild ass, wilderness, and pasture in the same sequence."],
  ["Job", 39, 2, "The ostrich's eggs and treatment of its young are contrasted with the horse's strength and fearlessness.", "The French retains the ostrich clauses and the start of the horse passage in order."],
  ["Job", 39, 3, "The horse enters battle without fear and reacts to trumpet, captains, and shouting.", "The battle imagery and trumpet sequence align at JND 39:22-28."],
  ["Job", 39, 4, "The hawk spreads its wings southward; the eagle nests, sees prey, and feeds its young.", "The French preserves the hawk/eagle questions, nesting place, distant sight, and blood."],
  ["Job", 40, 1, "The LORD answers; Job admits his insignificance and says he will not answer again.", "This exchange closes JND 39 at verses 34-38, before the next JND chapter."],
  ["Job", 40, 2, "The LORD challenges Job to overturn judgment, humble the proud, and considers the behemoth.", "JND 40:1-9 carries the challenge and confession; the behemoth begins at JND 40:10."],
  ["Job", 40, 3, "The behemoth's strength, body, food, shelter, and confidence before the river are described.", "The French preserves the same animal description from strength through its river setting."],
  ["Job", 41, 1, "The leviathan cannot be captured or subdued; the passage ends by asking who can stand before the LORD.", "KJV 41:1-8 corresponds to JND 40:20-27; verses 9-11 correspond to JND 41:1-2."],
  ["Job", 41, 2, "The LORD describes leviathan's parts, jaws, scales, breath, neck, flesh, and heart.", "The French preserves each feature in order, at JND 41:3-15 rather than equal-numbered verses."],
  ["Job", 41, 3, "The mighty flee; weapons fail; the creature is unparalleled and king over the proud.", "The French's final ten verses align the weapons, fear, uniqueness, and kingship sequence."],
  ["Ezek", 20, 1, "Elders inquire; the prophet refuses their inquiry and recounts Israel's history and abominations.", "The French retains the elders, refusal, judgment, and first account of the exodus."],
  ["Ezek", 20, 2, "Israel is chosen and brought from Egypt; statutes and Sabbaths are given, but the people rebel.", "The same exodus, law, Sabbath sign, rebellion, and divine restraint occur in sequence."],
  ["Ezek", 20, 3, "The wilderness generation rebels; the LORD spares them and addresses their children.", "The French keeps the wilderness rebellion, sparing, and transition to the children."],
  ["Ezek", 20, 4, "The children rebel, are scattered, receive statutes, and profane the LORD's name.", "The JND verses preserve the same rebellion, scattering, gifts, and wood-and-stone claim."],
  ["Ezek", 20, 5, "Israel's worship in the land is condemned; the LORD promises rule, gathering, and judgment.", "The French retains the high places, idolatry, divine refusal, and gathering promise."],
  ["Ezek", 20, 6, "The LORD gathers and purges the people, brings them under the covenant, and promises recognition.", "The matching future gathering, rod, covenant, separation, and recognition are in order."],
  ["Ezek", 20, 7, "Israel serves on the holy mountain; the people remember their ways and know the LORD.", "JND 20:39-44 matches the same future service, acceptance, remembrance, and name."],
  ["Ezek", 20, 8, "The south-forest fire oracle and the prophet's complaint about parables.", "The complete oracle is placed at JND 21:1-5, crossing the canonical chapter boundary."],
  ["Ezek", 21, 1, "A sword is drawn against Jerusalem; the prophet sighs and the people lose heart.", "JND 21:6-12 carries this complete sword-and-sigh passage after the preceding oracle."],
  ["Ezek", 21, 2, "The sharpened sword strikes; the prophet cries, doubles the sword, and describes its judgment.", "The French keeps the sword, slaughter, thigh-strike, and doubled-blow sequence."],
  ["Ezek", 21, 3, "The sword is sent to the gates; the LORD's anger settles, followed by a new oracle.", "The French aligns the gates, right/left movement, and closing declaration."],
  ["Ezek", 21, 4, "Two roads are set for Babylon's sword; divination selects Jerusalem.", "The JND retains both destinations, the crossroads, arrows, images, and liver."],
  ["Ezek", 21, 5, "The prince loses crown and diadem; the repeated overturning awaits the rightful one.", "The French preserves the Ammonite oracle and the crown/overturning sequence."],
  ["Hos", 11, 1, "Israel is loved as a child; the people reject the call and worship Baals.", "The French retains the child/Egypt opening and the repeated turning to idols."],
  ["Hos", 11, 2, "Ephraim is taught and healed, yet refuses to return; Assyria and the sword follow.", "The same teaching, refusal, Assyrian rule, and city judgment align."],
  ["Hos", 11, 3, "The LORD asks how to give up Ephraim, then declares compassion and restraint.", "JND 11:8-9 preserves the questions, compassion, and refusal to destroy."],
  ["Hos", 11, 4, "The LORD roars; the children tremble from the west and return from Egypt and Assyria.", "The French retains the lion, west, Egypt, Assyria, and return home."],
  ["Hos", 11, 5, "Ephraim's lies and Judah's faithfulness.", "This KJV verse is JND 12:1, not JND 11:12; cross-Chapter reuse is rejected."],
  ["Hos", 12, 1, "Ephraim feeds on the east wind while Judah and Jacob are judged.", "JND 12:1 is the prior KJV 11:12; this Step begins at JND 12:2."],
  ["Hos", 12, 2, "Jacob grasps his brother and wrestles with the angel; Israel is urged to return to God.", "The French retains the birth, struggle, tears, Bethel, and call to return."],
  ["Hos", 12, 3, "Ephraim's dishonest balances and boast of wealth are contrasted with God's promised dwelling.", "The same merchant, false balance, boast, and tent promise occur in the French."],
  ["Hos", 12, 4, "The LORD speaks by prophets; Gilead and Gilgal are condemned; Jacob and Israel's history is recalled.", "The French preserves prophecy, Gilead, Gilgal, Jacob's flight, and the final judgment."],
  ["Jonah", 1, 1, "The LORD sends Jonah to Nineveh, and Jonah flees toward Tarshish.", "The French preserves the call, destination, flight, Joppa, ship, and fare."],
  ["Jonah", 1, 2, "The LORD sends a storm; sailors throw cargo overboard and wake Jonah.", "The same storm, sailors' fear, cargo, sleeping Jonah, and shipmaster's plea appear."],
  ["Jonah", 1, 3, "The sailors cast lots; Jonah identifies himself and the men question his flight.", "The French retains the lot, Jonah's confession, and the sailors' fear."],
  ["Jonah", 1, 4, "The sailors ask how to calm the sea; Jonah offers himself; their prayer and casting follow.", "The French preserves the exchange, prayer, casting, and sea's calm."],
  ["Jonah", 1, 5, "The sailors fear the LORD, sacrifice, and make vows after the sea calms.", "The French maintains the fear, offering, and vows in the same verses."],
  ["Jonah", 1, 6, "The LORD prepares a fish and Jonah remains inside for three days and nights.", "This concluding KJV verse opens JND 2:1, crossing the chapter boundary."],
  ["Jonah", 2, 2, "Jonah is cast into the deep; waters, weeds, the pit, and rescue are recalled.", "The prayer clauses align at JND 2:4-7 after the opening chapter-offset verse."],
  ["Jonah", 2, 3, "Jonah remembers the LORD, rejects lying vanities, and vows thanksgiving and sacrifice.", "The French preserves remembrance, prayer, false vanities, vow, praise, and deliverance."],
  ["Jonah", 2, 4, "The LORD commands the fish, which vomits Jonah onto dry land.", "The French has the same command and release at JND 2:11."],
  ["Ps", 13, 1, "The lament asks how long the LORD will forget and hide his face.", "The French preserves the repeated 'how long' questions."],
  ["Ps", 13, 2, "The plea asks the LORD to answer and brighten the speaker's eyes before death.", "The French keeps the plea, illumination, death, and enemies' rejoicing."],
  ["2Cor", 13, 1, "Paul declares a third coming, requires witnesses for every matter, and warns persistent offenders.", "The French preserves the third-coming warning, Deuteronomic witness rule, prior warning, and present warning in KJV order."],
  ["2Cor", 13, 2, "Believers are told to examine and prove themselves; Paul's weakness is discussed before the prayer for their good.", "The French preserves examination, proof, Christ's presence, Paul's possible reprobation, and the truth/good sequence."],
  ["2Cor", 13, 3, "Paul writes while absent, trusts his apostolic authority, and rejoices in the believers' perfection and strength.", "The French preserves the absence, threatened severity, edifying authority, prayer for perfection, weakness, and strength contrasts."],
  ["2Cor", 13, 4, "Final exhortations, a holy-kiss greeting, the saints' greeting, and the grace blessing.", "JND 13:13 combines KJV 13:13 and 13:14; this remains a review-only many-to-one candidate."],
].map(([bookCode, chapterNumber, stepOrder, gloss, rationale]) => ({
  bookCode: bookCode as string,
  chapterNumber: chapterNumber as number,
  stepOrder: stepOrder as number,
  supportingNote: gloss as string,
  rationale: rationale as string,
}));

export const REVIEWED_STEP_NOTES: readonly ReviewedStepNote[] = Object.freeze(
  notes.map((note) => Object.freeze(note)),
);

export const UNRESOLVED_STEP_NOTES = Object.freeze([
  {
    bookCode: "Ps", chapterNumber: 13, stepOrder: 3,
    rationale: "JND 13:5 corresponds to the trust and salvation clauses of KJV 13:5. KJV 13:6 adds singing to the LORD because he has dealt bountifully; JND 13:5 contains no such clause. The complete KJV Step therefore cannot be mapped wholly to JND 13:5.",
    partialCorrespondence: [{
      sourceStartVerse: 5, sourceEndVerse: 5,
      targetChapter: 13, targetStartVerse: 5, targetEndVerse: 5,
    }],
  },
  {
    bookCode: "Jonah", chapterNumber: 2, stepOrder: 1,
    rationale: "JND 2:2 corresponds to KJV 2:1 and JND 2:3 introduces speech. The prayer clauses in KJV 2:2 ('I cried ... out of the belly of hell') are not represented in those JND verses; JND 2:4 begins the next KJV verse's deep/waves clauses. No complete Step mapping is evidenced.",
    partialCorrespondence: [{
      sourceStartVerse: 1, sourceEndVerse: 1,
      targetChapter: 2, targetStartVerse: 2, targetEndVerse: 2,
    }, {
      sourceStartVerse: 2, sourceEndVerse: 2,
      targetChapter: 2, targetStartVerse: 3, targetEndVerse: 3,
    }],
  },
]);

function stepKey(bookCode: string, chapter: number, stepOrder: number): string {
  return `${bookCode}.${chapter}.S${String(stepOrder).padStart(2, "0")}`;
}

function mappingType(
  sourceStart: number,
  sourceEnd: number,
  targetStart: number,
  targetEnd: number,
): ReviewedVerseSegment["mappingType"] {
  const sourceCount = sourceEnd - sourceStart + 1;
  const targetCount = targetEnd - targetStart + 1;
  if (sourceCount === targetCount) return "ONE_TO_ONE";
  if (sourceCount === 1) return "ONE_TO_MANY";
  if (targetCount === 1) return "MANY_TO_ONE";
  throw new Error("Reviewed alignment contains an unsupported many-to-many segment.");
}

export function buildReviewedStepDirectives(
  steps: readonly {
    readonly bookCode: string;
    readonly chapter: number;
    readonly stepOrder: number;
    readonly startVerse: number;
    readonly endVerse: number;
  }[],
): readonly ReviewedStepDirective[] {
  const notesByKey = new Map(notes.map((note) => [
    stepKey(note.bookCode, note.chapterNumber, note.stepOrder), note,
  ]));
  const unresolvedByKey = new Map(UNRESOLVED_STEP_NOTES.map((note) => [
    stepKey(note.bookCode, note.chapterNumber, note.stepOrder), note,
  ]));
  const result: ReviewedStepDirective[] = [];

  for (const step of steps) {
    const key = stepKey(step.bookCode, step.chapter, step.stepOrder);
    const note = notesByKey.get(key);
    const unresolved = unresolvedByKey.get(key);
    if (unresolved) {
      const partialSegments = unresolved.partialCorrespondence.map((segment) => Object.freeze({
        sourceStartVerse: segment.sourceStartVerse,
        sourceEndVerse: segment.sourceEndVerse,
        targetChapter: segment.targetChapter,
        targetStartVerse: segment.targetStartVerse,
        targetEndVerse: segment.targetEndVerse,
        mappingType: mappingType(
          segment.sourceStartVerse, segment.sourceEndVerse,
          segment.targetStartVerse, segment.targetEndVerse,
        ),
      }));
      result.push(Object.freeze({
        bookCode: step.bookCode,
        chapterNumber: step.chapter,
        stepOrder: step.stepOrder,
        disposition: "UNRESOLVED",
        alignmentUnit: "SPECIAL_REVIEW",
        segments: Object.freeze(partialSegments),
        supportingNote: unresolved.rationale,
        rationale: unresolved.rationale,
      }));
      continue;
    }

    const applicableRules = REVIEWED_VERSE_ALIGNMENT_RULES.filter((rule) =>
      rule.bookCode === step.bookCode && rule.chapterNumber === step.chapter &&
      rule.sourceStartVerse <= step.endVerse && rule.sourceEndVerse >= step.startVerse);
    if (!applicableRules.length) continue;
    if (!note) {
      throw new Error(`Reviewed alignment is missing its textual note for ${key}.`);
    }
    const segments = applicableRules.map((rule): ReviewedVerseSegment => {
      const sourceStartVerse = Math.max(step.startVerse, rule.sourceStartVerse);
      const sourceEndVerse = Math.min(step.endVerse, rule.sourceEndVerse);
      const ruleSourceCount = rule.sourceEndVerse - rule.sourceStartVerse + 1;
      const ruleTargetCount = rule.targetEndVerse - rule.targetStartVerse + 1;
      let targetStartVerse: number;
      let targetEndVerse: number;
      if (ruleSourceCount === ruleTargetCount) {
        targetStartVerse = rule.targetStartVerse + sourceStartVerse - rule.sourceStartVerse;
        targetEndVerse = targetStartVerse + sourceEndVerse - sourceStartVerse;
      } else {
        if (sourceStartVerse !== rule.sourceStartVerse ||
            sourceEndVerse !== rule.sourceEndVerse) {
          throw new Error(`A Fingerprint Step cuts through a reviewed unequal-length verse mapping at ${key}.`);
        }
        targetStartVerse = rule.targetStartVerse;
        targetEndVerse = rule.targetEndVerse;
      }
      return Object.freeze({
        sourceStartVerse,
        sourceEndVerse,
        targetChapter: rule.targetChapter,
        targetStartVerse,
        targetEndVerse,
        mappingType: mappingType(sourceStartVerse, sourceEndVerse, targetStartVerse, targetEndVerse),
      });
    });

    const mappedSourceVerses = new Set(segments.flatMap((segment) =>
      Array.from({ length: segment.sourceEndVerse - segment.sourceStartVerse + 1 },
        (_, index) => segment.sourceStartVerse + index)));
    const complete = Array.from(
      { length: step.endVerse - step.startVerse + 1 },
      (_, index) => step.startVerse + index,
    ).every((verse) => mappedSourceVerses.has(verse));
    const alignmentUnit = ALIGNMENT_UNITS.find((unit) =>
      unit.bookCode === step.bookCode && unit.chapters.includes(step.chapter))?.id ?? "SPECIAL_REVIEW";
    result.push(Object.freeze({
      bookCode: step.bookCode,
      chapterNumber: step.chapter,
      stepOrder: step.stepOrder,
      disposition: !complete
        ? "UNRESOLVED"
        : segments.some((segment) => segment.targetChapter !== step.chapter)
          ? "CROSS_CHAPTER_REJECTED"
          : "EXPLICIT",
      alignmentUnit,
      segments: Object.freeze(segments),
      supportingNote: note.supportingNote,
      rationale: complete
        ? note.rationale
        : `${note.rationale} The reviewed verse correspondence does not cover the complete Fingerprint Step.`,
    }));
  }
  return Object.freeze(result);
}
