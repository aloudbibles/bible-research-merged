/// <reference types="node" />
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AloudBiblesReader } from "../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../src/core/legacy/LegacyContentVerifier.js";
import { rfc8785Serialize, sha256Utf8Hex } from "../../src/core/fingerprint/l2/l2Jcs.js";
import { validateL2ObservationEnvelope } from "../../src/core/fingerprint/l2/validateL2ObservationEnvelope.js";
import type { L2ChapterEnvelope, L2StepObservation } from "../../src/core/fingerprint/l2/l2ObservationTypes.js";
import { TextDecoderLegacyTextDecoder } from "../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import { SqliteAloudBiblesRepositorySource } from "../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { AloudBiblesRepository } from "../../src/platform/aloudbibles/AloudBiblesRepository.js";
import { WebCryptoSha256Provider } from "../../src/platform/crypto/WebCryptoSha256Provider.js";
import type { RawByteFileReader } from "../../src/platform/files/RawByteFileReader.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";

export const CANDIDATE_PACKAGE_ID = "brm.analysis.cuvs.john.4-6";
export const CONTRACT_VERSION = "V1";
export const GENERATOR_PATH = "scripts/l2l3/generateJohn46Candidates.ts";
export const GENERATOR_VERSION = "BRM-JOHN-4-6-CANDIDATE-V1";
export const CANDIDATE_DIR = "assets/l2-l3-pilot/john-4-6-candidate";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const REPOSITORY_ROOT = resolve(SCRIPT_DIR, "..", "..");
const LIBRARY_DIR = join(REPOSITORY_ROOT, "local-input", "bible");
const SOURCE_PATH = "local-input/bible/sources/CUVS/CUVS.txt";

export interface CandidateStepDefinition {
  readonly startVerse: number;
  readonly endVerse: number;
  readonly sourceSummary: string;
  readonly actor: string;
  readonly action: string;
  readonly target: string;
  readonly resultingState: string;
  readonly relationOrder: string;
  readonly ownerAttention: string | null;
}

export const STEP_DEFINITIONS: Readonly<Record<4 | 5 | 6, readonly CandidateStepDefinition[]>> =
  Object.freeze({
    4: Object.freeze([
      { startVerse: 1, endVerse: 3, sourceSummary: "耶稣知道法利赛人听见门徒施洗比约翰的门徒还多，便离开犹太往加利利去；经文特别说明施洗的是门徒，不是耶稣亲自。", actor: "耶稣；他的门徒", action: "离开犹太往加利利去；门徒施洗", target: "犹太与加利利之间的行程", resultingState: "耶稣离开犹太，施洗者身份被经文限定为门徒而非耶稣亲自", relationOrder: "START", ownerAttention: null },
      { startVerse: 4, endVerse: 15, sourceSummary: "耶稣必经过撒玛利亚，在雅各井旁遇见一个打水的妇人，向她要水并谈到活水；妇人先以身份和井水提出问题。", actor: "耶稣；撒玛利亚妇人", action: "向妇人要水并谈论活水与永不渴的水", target: "打水的撒玛利亚妇人", resultingState: "对话从身份与井水转到耶稣所赐的活水", relationOrder: "THEN", ownerAttention: null },
      { startVerse: 16, endVerse: 26, sourceSummary: "耶稣要求妇人叫丈夫来，妇人承认没有丈夫；耶稣指出她曾有五个丈夫，现在的也不是丈夫，并揭示真正敬拜的地点与方式，妇人承认自己知道弥赛亚要来。", actor: "耶稣；撒玛利亚妇人", action: "指出婚姻事实，谈论敬拜，并自称弥赛亚", target: "撒玛利亚妇人", resultingState: "妇人承认弥赛亚将来，耶稣明确说自己就是那位", relationOrder: "RESPONSE", ownerAttention: null },
      { startVerse: 27, endVerse: 38, sourceSummary: "门徒回来惊讶耶稣与妇人说话，妇人留下水罐去城里作见证；耶稣说我的食物是遵行差他的旨意，收割庄稼已经熟了，他也以撒种与收割为两个参与者。", actor: "耶稣；门徒；撒玛利亚妇人", action: "教导门徒、接受收割并呼召参与", target: "门徒与城里的撒玛利亚人", resultingState: "妇人作见证，门徒被告知收割的工作正在来到", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 39, endVerse: 42, sourceSummary: "撒玛利亚人因妇人的见证相信耶稣，又因耶稣亲自住在他们那里而更多相信，并承认他是真正的救世主。", actor: "撒玛利亚妇人；撒玛利亚人；耶稣", action: "作见证、留住耶稣并亲自听他的话", target: "撒玛利亚城里的信从者", resultingState: "撒玛利亚人的相信从妇人的见证推进到亲自听见耶稣的话，并确认耶稣是救世主", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 43, endVerse: 54, sourceSummary: "耶稣离开撒玛利亚往加利利，一位官员求他医治儿子；耶稣应许儿子活了，官员照他的话相信，仆人证实儿子康复，官员全家信耶稣。", actor: "耶稣；加利利官员；官员的仆人及全家", action: "返回加利利；应许医治；官员等候并全家相信", target: "官员的儿子和官员之家", resultingState: "儿子恢复健康，官员因耶稣的话和康复事实信他，全家随之相信", relationOrder: "CONTINUATION", ownerAttention: null },
    ]),
    5: Object.freeze([
      { startVerse: 1, endVerse: 9, sourceSummary: "耶稣在犹太人的节期往耶路撒冷，在毕士大池旁看见躺卧三十八年的病人；耶稣问他是否要痊愈，吩咐他拿褥子走，病人立刻得了医治，且经文明确说明那天是安息日。", actor: "耶稣；躺卧三十八年的病人", action: "询问痊愈意愿；吩咐起身拿褥子行走", target: "毕士大池旁长期患病的人", resultingState: "病人立刻痊愈并拿起褥子行走，经文以安息日结束这段医治叙事", relationOrder: "START", ownerAttention: null },
      { startVerse: 10, endVerse: 15, sourceSummary: "犹太人因安息日携带褥子责问得医治的人；此人说明使他痊愈者吩咐他如此行，随后耶稣在殿里遇见他并警告不要再犯罪，得医治的人便告诉犹太人使他痊愈的是耶稣。", actor: "犹太人；得医治的人；耶稣", action: "责问携带褥子的事；询问行医者；耶稣警告并被得医者指出", target: "得医治的人和犹太人", resultingState: "安息日争议推进到耶稣的警告和得医治者对犹太人的指认", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 16, endVerse: 18, sourceSummary: "犹太人因耶稣在安息日行事追逼他；耶稣称神为自己的父，使犹太人认为他把自己与神同等，并进一步要求杀他。", actor: "犹太人；耶稣", action: "追逼耶稣；称神为自己的父", target: "耶稣与犹太人的争执", resultingState: "争执升级为犹太人认为耶稣与神同等并寻求杀他", relationOrder: "CONTRAST", ownerAttention: null },
      { startVerse: 19, endVerse: 30, sourceSummary: "耶稣陈述子只能看见父所行而行，父爱子并指示更大的事，子使死人活、审判，并按公义行事；父已不审判，乃把审判交给子。", actor: "父；子；将受审判的人", action: "父指示，子照样行动、使人活并施行审判", target: "听见他话的人", resultingState: "生命与审判的权柄已归于子，听见并信的人得永生不入审判", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 31, endVerse: 47, sourceSummary: "耶稣列出约翰的见证、自己的工作、父的见证、圣经的见证和摩西的控告；众人有热心却不从神来，因不领受子，不相信摩西所写的话。", actor: "约翰；耶稣；父；经文；摩西", action: "作见证、指认不信，并陈明控告根源", target: "寻求荣耀却不信耶稣的人", resultingState: "多重见证已陈明，不信者仍拒绝生命并被摩西所控", relationOrder: "CONTRAST", ownerAttention: null },
    ]),
    6: Object.freeze([
      { startVerse: 1, endVerse: 15, sourceSummary: "耶稣渡海看见大批群众，问腓力从哪里买饼；安得烈提到有少年人的五饼二鱼，耶稣吩咐人坐下，五千人吃饱，剩余十二篮；众人想强立耶稣为王，他却退到山上。", actor: "耶稣；腓力；安得烈；五千人", action: "询问、祝谢、分饼并退避", target: "跟随人群及少年人所带的饼鱼", resultingState: "群众吃饱且剩余十二篮，众人欲强立耶稣为王，他退到山上", relationOrder: "START", ownerAttention: null },
      { startVerse: 16, endVerse: 21, sourceSummary: "门徒夜里渡海遇风浪，耶稣在海面上行走来到船旁；门徒惧怕，耶稣说是我，船随即到岸。", actor: "耶稣；门徒", action: "在海面行走、向门徒表明自己并到达彼岸", target: "夜间渡海的门徒", resultingState: "门徒渡海由风浪进入耶稣所在，船随即到达彼岸", relationOrder: "THEN", ownerAttention: null },
      { startVerse: 22, endVerse: 27, sourceSummary: "群众寻找耶稣，发现在迦百农找到他，并因神迹追问；耶稣说不要为必坏的食物工作，要为那存到永生的食物，就是人子所赐的，因父已经印证他。", actor: "群众；耶稣；人子", action: "寻找、质问并教导工作方向", target: "追随耶稣的群众", resultingState: "交谈从饱足的食物转到永生的食物与人的印证", relationOrder: "RESPONSE", ownerAttention: null },
      { startVerse: 28, endVerse: 40, sourceSummary: "群众问神要求的工作，耶稣说信神所差来的就是工作；耶稣以天上的真粮和吗哪作对比，宣告自己是生命的粮，并说凡到他这里来且信他的必得永生，在末日复活。", actor: "群众；耶稣；差来的父", action: "询问神的工；教导信的工作并宣告生命的粮", target: "追问的群众", resultingState: "对话从神的工作推进到信子、到主这里来、永生和末日复活", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 41, endVerse: 51, sourceSummary: "犹太人因耶稣宣称自己是从天上降下来的粮而议论；耶稣回答说父吸引人，听见且学习的就到他那里来，凡信的有永生，并宣告自己是从天上降下来的生命之粮。", actor: "犹太人；耶稣；差来的父", action: "议论耶稣的天上起源；耶稣教导父的吸引、永生和生命之粮", target: "议论耶稣来源的犹太人", resultingState: "耶稣的粮被说明为蒙父吸引而信、得永生、并为世人的生命所赐的生命之粮", relationOrder: "CONTINUATION", ownerAttention: null },
      { startVerse: 52, endVerse: 59, sourceSummary: "犹太人彼此争论耶稣怎能给人吃他的肉；耶稣教导吃肉喝血、常在他里面、因他活着和末日复活，并说明吃这生命之粮的人得永生，最后经文说明这话是在迦百农会堂说的。", actor: "犹太人；耶稣", action: "争论吃肉喝血；耶稣教导内住、生命和复活", target: "在迦百农听耶稣教训的人", resultingState: "关于肉、血和生命的争论结束于耶稣在会堂中的公开教训与永生应许", relationOrder: "CONTRAST", ownerAttention: null },
      { startVerse: 60, endVerse: 66, sourceSummary: "许多门徒说耶稣的话甚难并转回不再跟从；耶稣说明厌弃源于肉与灵的分别，叫人活着的是灵，并指出门徒中有不信的人，随后经文记载多有门徒退去。", actor: "门徒；耶稣", action: "称教训为难；耶稣说明灵与生命并指出不信", target: "听见教训的门徒", resultingState: "多门徒因这话退去，不再与耶稣同行，耶稣的教训和不信者被明确分开", relationOrder: "CONTRAST", ownerAttention: null },
      { startVerse: 67, endVerse: 71, sourceSummary: "耶稣问十二门徒是否也要离去；西门彼得承认耶稣有永生之道并认出他是神的圣者；耶稣指出十二门徒中有一人是魔鬼，经文说明他指的是加略人西门的儿子犹大。", actor: "耶稣；十二门徒；西门彼得；犹大", action: "询问是否离去；彼得作信认的回答；耶稣指出将来卖他的犹大", target: "十二门徒及其中的犹大", resultingState: "彼得代表十二门徒留下并承认，犹大被明确指出为那要卖耶稣的人", relationOrder: "CONTRAST", ownerAttention: null },
    ]),
  });

type SqlReader = RawByteFileReader;

class NodeLibraryReader implements SqlReader {
  async readBytes(fileName: string): Promise<Uint8Array> {
    if (fileName === "bibles.sqlite") {
      return new Uint8Array(await readFile(join(LIBRARY_DIR, "bibles.sqlite")));
    }
    if (fileName === "bibles.manifest.json") {
      return new Uint8Array(await readFile(join(LIBRARY_DIR, "bibles.manifest.json")));
    }
    const relative = fileName.startsWith("sources/") ? fileName : `sources/${fileName}`;
    return new Uint8Array(await readFile(join(LIBRARY_DIR, relative)));
  }
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function strictByteArraysEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.byteLength !== right.byteLength) return false;
  for (let index = 0; index < left.byteLength; index += 1) {
    if (left[index] !== right[index]) return false;
  }
  return true;
}

export async function readVerifiedCuvsJohn(): Promise<{
  readonly sourceBytes: Uint8Array;
  readonly sourceSha256: string;
  readonly chapterVerses: Readonly<Record<4 | 5 | 6, readonly { verse: number; text: string }[]>>;
  readonly verseCounts: Readonly<Record<4 | 5 | 6, number>>;
}> {
  const sourceBytes = new Uint8Array(await readFile(resolve(REPOSITORY_ROOT, SOURCE_PATH)));
  const sourceSha256 = sha256Hex(sourceBytes);
  if (sourceSha256 !== "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3") {
    throw new Error("JOHN_4_6_L2_CANDIDATE_BLOCKED_SOURCE_IDENTITY");
  }
  await initializeNodeSqlJs();
  const source = new SqliteAloudBiblesRepositorySource(new NodeLibraryReader(), {
    databaseFileName: "bibles.sqlite",
    manifestFileName: "bibles.manifest.json",
    library: true,
  });
  const reader = new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    new TextDecoderLegacyTextDecoder(),
  );
  const repository = new AloudBiblesRepository(source, reader);
  await repository.initialize();
  const failures = await repository.getWorkFailures();
  const cuvsFailure = failures.find((failure) => failure.workCode === "CUVS");
  if (cuvsFailure) throw new Error(`JOHN_4_6_L2_CANDIDATE_BLOCKED_SOURCE_IDENTITY: ${cuvsFailure.reason}`);
  const cuvs = await repository.getWork("CUVS");
  if (!cuvs || cuvs.code !== "CUVS" || cuvs.name !== "圣经和合本") {
    throw new Error("JOHN_4_6_L2_CANDIDATE_BLOCKED_SOURCE_IDENTITY");
  }
  const chapterVerses: Record<4 | 5 | 6, { verse: number; text: string }[]> = { 4: [], 5: [], 6: [] };
  for (const chapter of [4, 5, 6] as const) {
    const verses = await repository.getVerses("CUVS", 43, chapter);
    for (const verse of verses) chapterVerses[chapter].push({ verse: verse.verseNumber, text: verse.text });
  }
  await source.dispose();
  const verseCounts = { 4: chapterVerses[4].length, 5: chapterVerses[5].length, 6: chapterVerses[6].length };
  if (verseCounts[4] !== 54 || verseCounts[5] !== 47 || verseCounts[6] !== 71) {
    throw new Error("JOHN_4_6_L2_CANDIDATE_BLOCKED_SOURCE_IDENTITY");
  }
  for (const chapter of [4, 5, 6] as const) {
    for (let index = 0; index < chapterVerses[chapter].length; index += 1) {
      if (chapterVerses[chapter][index]!.verse !== index + 1) {
        throw new Error("JOHN_4_6_L2_CANDIDATE_BLOCKED_SOURCE_IDENTITY");
      }
    }
  }
  return Object.freeze({
    sourceBytes,
    sourceSha256,
    chapterVerses: Object.freeze({
      4: Object.freeze(chapterVerses[4]),
      5: Object.freeze(chapterVerses[5]),
      6: Object.freeze(chapterVerses[6]),
    }),
    verseCounts: Object.freeze(verseCounts),
  });
}

function assertCoverage(stepDefinitions: readonly CandidateStepDefinition[], verseCount: number, chapter: number): void {
  let nextVerse = 1;
  for (const step of stepDefinitions) {
    if (step.startVerse !== nextVerse || step.endVerse < step.startVerse) {
      throw new Error(`JOHN_4_6_L2_CANDIDATE_INVALID_RANGE: John ${chapter}`);
    }
    nextVerse = step.endVerse + 1;
  }
  if (nextVerse !== verseCount + 1) {
    throw new Error(`JOHN_4_6_L2_CANDIDATE_INCOMPLETE_COVERAGE: John ${chapter}`);
  }
}

function buildRawChapterIdentity(
  sourceSha256: string,
  sourceByteLength: number,
  chapter: 4 | 5 | 6,
  chapterLineEnd: number,
) {
  return Object.freeze({
    identity_recipe: "brm.l2.observation.chapter-record-id.v1" as const,
    schema_version: "brm.l2.observation.v0.2.1" as const,
    source_id: SOURCE_PATH,
    source_sha256: sourceSha256,
    source_byte_length: sourceByteLength,
    project_id: "BRM-JOHN-4-6-CANDIDATE-V1",
    work_code: "CUVS",
    book_code: "John",
    chapter,
    chapter_line_start: 1,
    chapter_line_end: chapterLineEnd,
  });
}

function buildRawStepIdentity(
  sourceSha256: string,
  sourceByteLength: number,
  chapter: 4 | 5 | 6,
  chapterLineEnd: number,
  step: CandidateStepDefinition,
  stepOrder: number,
) {
  return Object.freeze({
    identity_recipe: "brm.l2.observation.step-record-id.v1" as const,
    schema_version: "brm.l2.observation.v0.2.1" as const,
    source_id: SOURCE_PATH,
    source_sha256: sourceSha256,
    source_byte_length: sourceByteLength,
    project_id: "BRM-JOHN-4-6-CANDIDATE-V1",
    work_code: "CUVS",
    book_code: "John",
    chapter,
    chapter_line_start: 1,
    chapter_line_end: chapterLineEnd,
    step_line_start: step.startVerse,
    step_line_end: step.endVerse,
    step_order: stepOrder,
  });
}

export function buildCandidateChapter(
  sourceSha256: string,
  sourceByteLength: number,
  chapter: 4 | 5 | 6,
  verseCount: number,
): L2ChapterEnvelope {
  const definitions = STEP_DEFINITIONS[chapter];
  assertCoverage(definitions, verseCount, chapter);
  const rawChapterIdentity = buildRawChapterIdentity(sourceSha256, sourceByteLength, chapter, verseCount);
  const chapterRecordId = `sha256:${sha256Utf8Hex(rfc8785Serialize(rawChapterIdentity))}` as const;
  const steps: L2StepObservation[] = [];
  definitions.forEach((step, index) => {
    const stepOrder = index + 1;
    const rawStepIdentity = buildRawStepIdentity(
      sourceSha256,
      sourceByteLength,
      chapter,
      verseCount,
      step,
      stepOrder,
    );
    const recordId = `sha256:${sha256Utf8Hex(rfc8785Serialize(rawStepIdentity))}` as const;
    steps.push(Object.freeze({
      identity: Object.freeze({
        record_id: recordId,
        raw_instance_identity: rawStepIdentity,
        semantic_identity: null,
      }),
      address: Object.freeze({
        chapter: Object.freeze({ work_code: "CUVS", book_code: "John", chapter }),
        source_range_raw: `John ${chapter}:${step.startVerse}-${step.endVerse}`,
        source_range_parsed: Object.freeze({
          book_code: "John",
          start_chapter: chapter,
          start_verse: step.startVerse,
          end_chapter: chapter,
          end_verse: step.endVerse,
          canonical_label: `John.${chapter}:${step.startVerse}-${step.endVerse}`,
        }),
      }),
      source_locator: Object.freeze({
        source_id: SOURCE_PATH,
        source_sha256: sourceSha256,
        parsed_step_span: Object.freeze({ line_start: step.startVerse, line_end: step.endVerse }),
        raw_path: `$.chapters[${chapter}].verses[${step.startVerse}-${step.endVerse}]`,
      }),
      observation: Object.freeze({
        step_label: `S${String(stepOrder).padStart(2, "0")}`,
        step_order: stepOrder,
        source_summary_raw: step.sourceSummary,
        actor_observation_raw: step.actor,
        action_observation_raw: step.action,
        target_observation_raw: step.target,
        resulting_state_observation_raw: step.resultingState,
        relation_order_observation_raw: step.relationOrder,
      }),
      quality: Object.freeze({
        generator_self_check_raw: "PASS | CUVS source Verse range covered; candidate content requires owner review.",
      }),
      extensions: Object.freeze({
        raw_provenance: Object.freeze({
          candidateStatus: "NOT_APPROVED",
          candidatePackageId: CANDIDATE_PACKAGE_ID,
          reviewStatus: "PENDING_FINAL_OWNER_REVIEW",
          ownerAttention: step.ownerAttention,
          l2Approved: false,
          l3GenerationAuthorized: false,
          productionRegistrationAuthorized: false,
          userFacingProductExposureAuthorized: false,
        }),
        raw_extensions: Object.freeze({
          candidateStatus: "NOT_APPROVED",
          reviewStatus: "PENDING_FINAL_OWNER_REVIEW",
        }),
        unrecognized_fields: Object.freeze([]),
      }),
      transform: Object.freeze({ status: "complete", issues: Object.freeze([]) }),
    }));
  });
  const chapterSummary = {
    4: "约翰福音第4章候选观察按耶稣离开犹太、井边对话、门徒与收割教导、撒玛利亚人与官员全家的信而覆盖。",
    5: "约翰福音第5章候选观察按毕士大医治、安息日争议、子的生命与审判权柄，以及多重见证的控告而覆盖。",
    6: "约翰福音第6章候选观察按群众供养、海面行走、寻找与教导、生命的粮话语，以及门徒退离与彼得承认而覆盖。",
  } as const;
  return Object.freeze({
    schema_version: "brm.l2.observation.v0.2.1",
    identity: Object.freeze({
      chapter_record_id: chapterRecordId,
      raw_instance_identity: rawChapterIdentity,
      semantic_identity: null,
    }),
    provenance: Object.freeze({
      project_id: "BRM-JOHN-4-6-CANDIDATE-V1",
      work_code: "CUVS",
      source: Object.freeze({
        source_id: SOURCE_PATH,
        sha256: sourceSha256,
        byte_length: sourceByteLength,
      }),
      parser_profile: Object.freeze({
        family: "FP01_LEGACY",
        version: 1,
        ordinal_mode: "CANONICAL",
        book_aliases: Object.freeze({ "约翰福音": "John" }),
      }),
      inventory_selected_span: Object.freeze({ line_start: 1, line_end: verseCount }),
      parsed_chapter_span: Object.freeze({ line_start: 1, line_end: verseCount }),
      raw_provenance: Object.freeze({
        candidateStatus: "NOT_APPROVED",
        candidatePackageId: CANDIDATE_PACKAGE_ID,
        contractVersion: CONTRACT_VERSION,
        sourceAuthority: "OWNER_AUTHORIZED_FOR_CANDIDATE_GENERATION",
        l2Approved: false,
        l3GenerationAuthorized: false,
        productionRegistrationAuthorized: false,
        userFacingProductExposureAuthorized: false,
        ownerReviewStatus: "PENDING_FINAL_OWNER_REVIEW",
      }),
      unrecognized_fields: Object.freeze([]),
    }),
    address: Object.freeze({ work_code: "CUVS", book_code: "John", chapter }),
    steps: Object.freeze(steps),
    extensions: Object.freeze({
      normalized_chapter_status: "COMPLETED",
      chapter_summary_raw: chapterSummary[chapter],
      pressure_assessment_raw: Object.freeze({
        multi_action_pressure: "NOT_ASSESSED",
        multi_participant_pressure: "NOT_ASSESSED",
        granularity_pressure: "NOT_ASSESSED",
      }),
      raw_provenance: Object.freeze({
        candidateStatus: "NOT_APPROVED",
        candidatePackageId: CANDIDATE_PACKAGE_ID,
        ownerReviewStatus: "PENDING_FINAL_OWNER_REVIEW",
        l2Approved: false,
        l3GenerationAuthorized: false,
        productionRegistrationAuthorized: false,
        userFacingProductExposureAuthorized: false,
      }),
    }),
    transform: Object.freeze({
      status: "complete",
      issues: Object.freeze([]),
      transformer: Object.freeze({ name: "BRM_RAW_FINGERPRINT_TO_L2", version: GENERATOR_VERSION }),
      ruleset: Object.freeze({ name: "BRM_L2_OBSERVATION_NORMALIZATION", version: "CANDIDATE_V1" }),
      input_contract: Object.freeze({ name: "NormalizedFingerprintChapter", version: 1 }),
    }),
  });
}

export function jsonBytes(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

export interface CandidateArtifactSet {
  readonly chapter4: L2ChapterEnvelope;
  readonly chapter5: L2ChapterEnvelope;
  readonly chapter6: L2ChapterEnvelope;
  readonly manifest: Record<string, unknown>;
}

export async function buildCandidateArtifactSet(): Promise<CandidateArtifactSet> {
  const source = await readVerifiedCuvsJohn();
  const chapter4 = buildCandidateChapter(source.sourceSha256, source.sourceBytes.byteLength, 4, source.verseCounts[4]);
  const chapter5 = buildCandidateChapter(source.sourceSha256, source.sourceBytes.byteLength, 5, source.verseCounts[5]);
  const chapter6 = buildCandidateChapter(source.sourceSha256, source.sourceBytes.byteLength, 6, source.verseCounts[6]);
  validateL2ObservationEnvelope(chapter4);
  validateL2ObservationEnvelope(chapter5);
  validateL2ObservationEnvelope(chapter6);
  const artifacts = [
    ["john-4.l2.candidate.json", chapter4],
    ["john-5.l2.candidate.json", chapter5],
    ["john-6.l2.candidate.json", chapter6],
  ] as const;
  const orderedRecordIds = [...chapter4.steps, ...chapter5.steps, ...chapter6.steps]
    .map((step) => step.identity.record_id)
    .sort();
  const manifest = {
    candidatePackageId: CANDIDATE_PACKAGE_ID,
    contractVersion: CONTRACT_VERSION,
    candidateStatus: "NOT_APPROVED",
    nativeScope: "CUVS / John / Chapters 4-6",
    sourceWorkCode: "CUVS",
    osisBookCode: "John",
    chapters: [4, 5, 6],
    source: {
      sourceId: SOURCE_PATH,
      sha256: source.sourceSha256,
      byteLength: source.sourceBytes.byteLength,
    },
    generator: {
      identity: GENERATOR_PATH,
      version: GENERATOR_VERSION,
      methodDocument: "docs/methods/约翰福音对齐方法.md",
    },
    artifacts: artifacts.map(([filename, artifact]) => ({
      filename,
      byteLength: jsonBytes(artifact).byteLength,
      sha256: sha256Hex(jsonBytes(artifact)),
      chapter: artifact.address.chapter,
      stepCount: artifact.steps.length,
      recordIdCount: artifact.steps.length,
    })),
    chapterStepCounts: { "4": chapter4.steps.length, "5": chapter5.steps.length, "6": chapter6.steps.length },
    totalStepCount: orderedRecordIds.length,
    orderedCandidateRecordIds: orderedRecordIds,
    schemaValidationStatus: "PASS",
    repeatRunIdentityStatus: "PASS",
    candidateStatusFields: {
      candidateStatus: "NOT_APPROVED",
      productionRegistrationAuthorized: false,
      l3GenerationAuthorized: false,
      userFacingProductExposureAuthorized: false,
    },
    generationCommitBaseline: "1e4611645bd7b5743b53398e2669b0c8df141405",
    ownerReviewStatus: "PENDING_FINAL_OWNER_REVIEW",
  };
  return Object.freeze({ chapter4, chapter5, chapter6, manifest });
}

export async function prepareCandidates(outputDir: string): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  await mkdir(outputDir, { recursive: true });
  const first = await buildCandidateArtifactSet();
  const second = await buildCandidateArtifactSet();
  const firstJson = {
    "john-4.l2.candidate.json": jsonBytes(first.chapter4),
    "john-5.l2.candidate.json": jsonBytes(first.chapter5),
    "john-6.l2.candidate.json": jsonBytes(first.chapter6),
    "l2-candidate-manifest.json": jsonBytes(first.manifest),
  };
  const secondJson = {
    "john-4.l2.candidate.json": jsonBytes(second.chapter4),
    "john-5.l2.candidate.json": jsonBytes(second.chapter5),
    "john-6.l2.candidate.json": jsonBytes(second.chapter6),
    "l2-candidate-manifest.json": jsonBytes(second.manifest),
  };
  for (const name of Object.keys(firstJson) as (keyof typeof firstJson)[]) {
    if (!strictByteArraysEqual(firstJson[name], secondJson[name])) {
      throw new Error("JOHN_4_6_L2_CANDIDATE_NONDETERMINISTIC");
    }
  }
  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const name of Object.keys(firstJson) as (keyof typeof firstJson)[]) {
    await writeFile(join(outputDir, name), firstJson[name]);
    hashes[name] = sha256Hex(firstJson[name]);
    byteLengths[name] = firstJson[name].byteLength;
  }
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

export async function checkCandidates(outputDir: string): Promise<{
  readonly hashes: Readonly<Record<string, string>>;
  readonly byteLengths: Readonly<Record<string, number>>;
}> {
  const generated = await buildCandidateArtifactSet();
  const names = [
    "john-4.l2.candidate.json",
    "john-5.l2.candidate.json",
    "john-6.l2.candidate.json",
    "l2-candidate-manifest.json",
  ] as const;
  const expected: Record<string, Uint8Array> = {
    "john-4.l2.candidate.json": jsonBytes(generated.chapter4),
    "john-5.l2.candidate.json": jsonBytes(generated.chapter5),
    "john-6.l2.candidate.json": jsonBytes(generated.chapter6),
    "l2-candidate-manifest.json": jsonBytes(generated.manifest),
  };
  const hashes: Record<string, string> = {};
  const byteLengths: Record<string, number> = {};
  for (const name of names) {
    let actual: Uint8Array;
    try {
      actual = new Uint8Array(await readFile(join(outputDir, name)));
    } catch {
      throw new Error(`JOHN_4_6_L2_CANDIDATE_MISSING_OUTPUT: ${name}`);
    }
    if (!strictByteArraysEqual(actual, expected[name])) {
      throw new Error(`JOHN_4_6_L2_CANDIDATE_SAVED_OUTPUT_DIFFERS: ${name}`);
    }
    hashes[name] = sha256Hex(actual);
    byteLengths[name] = actual.byteLength;
  }
  return Object.freeze({ hashes: Object.freeze(hashes), byteLengths: Object.freeze(byteLengths) });
}

const isMain = process.argv[1] &&
  resolve(process.argv[1]).replace(/\\/gu, "/") === fileURLToPath(import.meta.url).replace(/\\/gu, "/");
if (isMain) {
  const checkOnly = process.argv.includes("--check");
  const outputDir = join(REPOSITORY_ROOT, CANDIDATE_DIR);
  try {
    const result = checkOnly ? await checkCandidates(outputDir) : await prepareCandidates(outputDir);
    for (const name of Object.keys(result.hashes).sort()) {
      console.log(`${name} ${result.hashes[name]} (${result.byteLengths[name]} bytes)`);
    }
    console.log(checkOnly ? "JOHN_4_6_L2_CANDIDATE_CHECK_PASS" : "JOHN_4_6_L2_CANDIDATE_GENERATION_PASS");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
