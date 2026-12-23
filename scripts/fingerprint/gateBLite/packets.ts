import { createHash } from "node:crypto";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { isHistoricalAmbiguityCompatibilityResolution } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { ASSESSOR_PROMPT, CANDIDATE_FEATURE_CONTRACT, EXPERIMENT_ID, FORMAT_VERSION, KJV_MANIFEST_IDENTITY, RESPONSE_JSON_SCHEMA } from "./contract.js";
import type {
  BlindPacket, CandidateFingerprint, ChapterCoordinate, NativeChapterFingerprint,
  PrivateMapping, PrivatePacketMapping,
} from "./types.js";
import type { SelectionArtifact } from "./selection.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_PACKET_INVALID: ${message}`);
}

function hash(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function packetHash(packet: Omit<BlindPacket, "packetHash"> | BlindPacket): string {
  const { packetHash: ignored, ...withoutHash } = packet as BlindPacket;
  return hash(canonicalFingerprintJson(withoutHash));
}

function deterministicOrder<T extends { readonly candidateId: string }>(
  candidates: readonly T[], seed: string, packetId: string,
): readonly T[] {
  return Object.freeze([...candidates].sort((a, b) =>
    hash(`${seed}\0${packetId}\0candidate-order\0${a.candidateId}`)
      .localeCompare(hash(`${seed}\0${packetId}\0candidate-order\0${b.candidateId}`)) ||
    a.candidateId.localeCompare(b.candidateId),
  ));
}

function identityTokens(coordinate: ChapterCoordinate): readonly string[] {
  const book: Readonly<Record<string, readonly string[]>> = {
    Gen: ["Genesis"], Exod: ["Exodus"], Lev: ["Leviticus"], Num: ["Numbers"],
    Deut: ["Deuteronomy"], Josh: ["Joshua"], Judg: ["Judges"], Ruth: ["Ruth"],
    "1Sam": ["1 Samuel", "First Samuel"], "2Sam": ["2 Samuel", "Second Samuel"],
    "1Kgs": ["1 Kings", "First Kings"], "2Kgs": ["2 Kings", "Second Kings"],
    "1Chr": ["1 Chronicles", "First Chronicles"], "2Chr": ["2 Chronicles", "Second Chronicles"],
    Ezra: ["Ezra"], Neh: ["Nehemiah"], Esth: ["Esther"], Job: ["Job"],
    Ps: ["Psalms", "Psalm"], Prov: ["Proverbs"], Eccl: ["Ecclesiastes"],
    Song: ["Song of Solomon"], Isa: ["Isaiah"], Jer: ["Jeremiah"], Lam: ["Lamentations"],
    Ezek: ["Ezekiel"], Dan: ["Daniel"], Hos: ["Hosea"], Joel: ["Joel"], Amos: ["Amos"],
    Obad: ["Obadiah"], Jonah: ["Jonah"], Mic: ["Micah"], Nah: ["Nahum"], Hab: ["Habakkuk"],
    Zeph: ["Zephaniah"], Hag: ["Haggai"], Zech: ["Zechariah"], Mal: ["Malachi"],
    Matt: ["Matthew"], Mark: ["Mark"], Luke: ["Luke"], John: ["John"], Acts: ["Acts"],
    Rom: ["Romans"], "1Cor": ["1 Corinthians", "First Corinthians"],
    "2Cor": ["2 Corinthians", "Second Corinthians"], Gal: ["Galatians"], Eph: ["Ephesians"],
    Phil: ["Philippians"], Col: ["Colossians"], "1Thess": ["1 Thessalonians", "First Thessalonians"],
    "2Thess": ["2 Thessalonians", "Second Thessalonians"], "1Tim": ["1 Timothy", "First Timothy"],
    "2Tim": ["2 Timothy", "Second Timothy"], Titus: ["Titus"], Phlm: ["Philemon"],
    Heb: ["Hebrews"], Jas: ["James"], "1Pet": ["1 Peter", "First Peter"], "2Pet": ["2 Peter", "Second Peter"],
    "1John": ["1 John", "First John"], "2John": ["2 John", "Second John"],
    "3John": ["3 John", "Third John"], Jude: ["Jude"], Rev: ["Revelation"],
  };
  const names = [coordinate.bookCode, ...(book[coordinate.bookCode] ?? [])];
  return Object.freeze(names.map((name) => `${name} ${coordinate.chapter}`));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function hasToken(serialized: string, token: string): boolean {
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(token)}(?=$|[^\\p{L}\\p{N}])`, "iu");
  return pattern.test(serialized);
}

function candidateFingerprint(
  candidateId: string,
  source: NativeChapterFingerprint,
): CandidateFingerprint {
  return Object.freeze({
    candidateId,
    workCode: "KJV",
    steps: Object.freeze(source.revision.steps.map((step) => Object.freeze({
      stepId: `${candidateId}-S${String(step.stepOrder).padStart(2, "0")}`,
      stepLabel: step.stepLabel,
      stepOrder: step.stepOrder,
      sourceRange: `STEP ${String(step.stepOrder).padStart(2, "0")}`,
      sourceSummary: step.sourceSummary,
      actorObservation: step.actorObservation,
      actionObservation: step.actionObservation,
      targetObservation: step.targetObservation,
      resultingStateObservation: step.resultingStateObservation,
      relationOrderObservation: step.relationOrderObservation,
      uncertainty: step.uncertainty,
      resolutions: Object.freeze(step.resolutions.map((resolution) => {
        const historical = isHistoricalAmbiguityCompatibilityResolution(resolution);
        return Object.freeze({
          fieldCode: resolution.fieldCode,
          resolutionOutcome: historical ? resolution.historicalOutcome : resolution.resolutionOutcome,
          selectedConceptCode: historical ? resolution.historicalSelectedConcept : resolution.selectedConceptCode,
          alternatives: Object.freeze(historical
            ? [...resolution.historicalAlternatives] : [...resolution.alternatives]),
          reason: resolution.reason,
          informationLost: resolution.informationLost,
          addedPremise: resolution.addedPremise,
          forcedFitWarning: resolution.forcedFitWarning,
        });
      })),
    }))),
  });
}

export function buildBlindPackets(
  selection: SelectionArtifact,
  privateMap: PrivateMapping,
  chapters: readonly NativeChapterFingerprint[],
): readonly BlindPacket[] {
  assert(selection.experimentId === EXPERIMENT_ID && privateMap.experimentId === EXPERIMENT_ID,
    "Selection and private map use an unexpected experiment.");
  assert(selection.seed === privateMap.seed && selection.packets.length === 3 && privateMap.packets.length === 3,
    "Selection and private map are incomplete or inconsistent.");
  const chapterByCoordinate = new Map(chapters.map((chapter) =>
    [`${chapter.coordinate.bookCode}.${chapter.coordinate.chapter}`, chapter]));
  return Object.freeze(selection.packets.map((selected, packetIndex) => {
    const mapping = privateMap.packets.find((entry) => entry.packetId === selected.packetId);
    assert(mapping, `Private mapping missing ${selected.packetId}.`);
    const anchorSource = chapterByCoordinate.get(`${mapping.anchor.bookCode}.${mapping.anchor.chapter}`);
    assert(anchorSource, `Private anchor Fingerprint missing for ${selected.packetId}.`);
    const candidateSources = mapping.candidates.map((entry) => {
      const source = chapterByCoordinate.get(`${entry.coordinate.bookCode}.${entry.coordinate.chapter}`);
      assert(source, `Private candidate Fingerprint missing for ${selected.packetId}.`);
      return { mapping: entry, source, fingerprint: candidateFingerprint(entry.candidateId, source) };
    });
    const publicCandidates = deterministicOrder(
      candidateSources.map(({ fingerprint }) => fingerprint),
      selection.seed, selected.packetId,
    );
    const candidateTuple: BlindPacket["candidates"] = [
      publicCandidates[0]!, publicCandidates[1]!, publicCandidates[2]!,
    ];
    const packetBase = {
      formatVersion: "BRMKjvFingerprintGateBLitePacket" as const,
      experimentId: EXPERIMENT_ID,
      packetId: selected.packetId,
      workCode: "KJV" as const,
      assetManifestIdentity: KJV_MANIFEST_IDENTITY,
      anchor: Object.freeze({
        ...candidateFingerprint(`ANCHOR-P${packetIndex + 1}`, anchorSource),
      }),
      candidates: candidateTuple,
      candidateFeatureContract: CANDIDATE_FEATURE_CONTRACT,
      assessorPrompt: ASSESSOR_PROMPT,
      responseJsonSchema: RESPONSE_JSON_SCHEMA,
    };
    const packet: BlindPacket = Object.freeze({ ...packetBase, packetHash: packetHash(packetBase) });
    validateBlindPacket(packet, mapping, selection.seed);
    return packet;
  }));
}

export function validateBlindPacket(
  packet: BlindPacket,
  privateMapping: PrivatePacketMapping,
  seed: string,
): void {
  assert(packet.experimentId === EXPERIMENT_ID && packet.formatVersion === "BRMKjvFingerprintGateBLitePacket",
    "Packet format or experiment identity is invalid.");
  assert(packet.workCode === "KJV" && privateMapping.packetId === packet.packetId,
    "Packet Work or private mapping identity is invalid.");
  assert(packet.candidates.length === 3 && privateMapping.candidates.length === 3,
    "Packet must contain exactly three candidates.");
  assert(new Set(packet.candidates.map((candidate) => candidate.candidateId)).size === 3,
    "Opaque candidate IDs are not unique.");
  assert(new Set(privateMapping.candidates.map((candidate) => candidate.role)).size === 3 &&
    privateMapping.candidates.filter((candidate) => candidate.role === "REAL").length === 1,
  "Private mapping must contain exactly one real candidate and two decoys.");
  assert(packet.anchor.candidateId.startsWith("ANCHOR-") &&
    packet.candidates.every((candidate) => candidate.candidateId.startsWith("CANDIDATE-")),
  "Opaque packet identifiers are invalid.");
  assert(canonicalFingerprintJson(packet.candidateFeatureContract) ===
    canonicalFingerprintJson(CANDIDATE_FEATURE_CONTRACT) &&
    canonicalFingerprintJson(packet.responseJsonSchema) === canonicalFingerprintJson(RESPONSE_JSON_SCHEMA),
  "Frozen candidate contract or response schema differs from V1.");
  assert(packet.packetHash === packetHash(packet), "Packet hash mismatch.");
  assert(privateMapping.candidates.every((candidate) => candidate.coordinate.bookCode.length > 0),
    "Private candidate coordinate is invalid.");

  const privateCoordinates = [privateMapping.anchor, ...privateMapping.candidates.map((entry) => entry.coordinate)];
  const serialized = JSON.stringify(packet);
  for (const coordinate of privateCoordinates) {
    for (const token of identityTokens(coordinate)) {
      assert(!hasToken(serialized, token), `Canonical Chapter identity leaked into ${packet.packetId}.`);
    }
  }
  const forbiddenKeys = /^(?:real|decoy|privateMap|selectionScore|matchingScore|exclusionRationale|profile|seed|canonicalLabel|bookCode|chapter|absoluteChapterNumber|sourceFileName)$/iu;
  const forbiddenValues = /^(?:REAL|DECOY_A|DECOY_B|SCHEMA_MATCHED|CONFOUND_HEAVY_HARD_NEGATIVE)$/u;
  function inspect(value: unknown): void {
    if (Array.isArray(value)) {
      value.forEach(inspect);
      return;
    }
    if (!value || typeof value !== "object") {
      assert(typeof value !== "string" || !forbiddenValues.test(value),
        "A real/decoy label leaked into a blind packet.");
      return;
    }
    for (const [name, child] of Object.entries(value)) {
      assert(!forbiddenKeys.test(name), `Private metadata field ${name} leaked into a packet.`);
      inspect(child);
    }
  }
  inspect(packet);
  const expectedOrder = deterministicOrder(packet.candidates, seed, packet.packetId);
  assert(expectedOrder.every((candidate, index) => candidate.candidateId === packet.candidates[index]?.candidateId),
    "Candidate order is not reproducible from the explicit seed.");
  assert(packet.anchor.workCode === "KJV" && packet.candidates.every((candidate) =>
    candidate.workCode === "KJV" && candidate.steps.length > 0 &&
    candidate.steps.every((step, index) => step.stepOrder === index + 1 &&
      step.stepId === `${candidate.candidateId}-S${String(index + 1).padStart(2, "0")}`)),
  "Packet contains incomplete or non-KJV Step data.");
  assert(packet.anchor.steps.every((step, index) =>
    step.stepId === `ANCHOR-${packet.packetId.slice(-2)}-S${String(index + 1).padStart(2, "0")}`),
  "Anchor Step identities are not opaque or complete.");
}

export function sha256SmallArtifact(bytes: Uint8Array): string {
  return hash(bytes);
}
