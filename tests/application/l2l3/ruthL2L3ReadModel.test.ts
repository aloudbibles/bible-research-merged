import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  RUTH_PILOT_L2_RECORD_ID,
  createRuthL2L3PilotCapability,
  type PilotStepAddress,
} from "../../../src/application/l2l3/ruthL2L3ReadModel.js";

const ASSET_DIR = "assets/l2-l3-pilot/ruth-1-4/";
const SOURCE_DIR = "docs/pilots/active/l2-l3-ruth-1-4/";
const ASSETS = [
  ["l2-approval-manifest.json", "l2-approval-manifest.json", "18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5"],
  ["ruth-1.l2.json", "l2-output/ruth-1.l2.json", "d03d95fd1753f91c0c7dcf3e42927476a6aff34605e50013e97d6f2a1ef5c306"],
  ["l3-approval-manifest.json", "l3-approval-manifest.json", "0a57232f579b0a312c9b17296471ceec44d4b3b6b0cc4dea9f20c56df70af18b"],
  ["ruth-1-4.l3.json", "l3-output/ruth-1-4.l3.json", "22ae4ba57030c546e8202d5333090cf1d746b586cae16741ffd80a7ecebe8125"],
] as const;

const read = (name: string) => JSON.parse(readFileSync(ASSET_DIR + name, "utf8"));
const sources = () => ({
  l2Manifest: read("l2-approval-manifest.json"),
  l2Artifact: read("ruth-1.l2.json"),
  l2Artifacts: [
    read("ruth-1.l2.json"),
    read("ruth-2.l2.json"),
    read("ruth-3.l2.json"),
    read("ruth-4.l2.json"),
  ],
  l3Manifest: read("l3-approval-manifest.json"),
  l3Package: read("ruth-1-4.l3.json"),
});
const address: PilotStepAddress = {
  workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5,
};

const ALL_RUTH_STEPS: readonly PilotStepAddress[] = [
  { workCode:"CUVS",bookCode:"Ruth",chapter:1,stepOrder:1,startVerse:1,endVerse:5 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:1,stepOrder:2,startVerse:6,endVerse:14 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:1,stepOrder:3,startVerse:15,endVerse:18 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:1,stepOrder:4,startVerse:19,endVerse:22 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:2,stepOrder:1,startVerse:1,endVerse:7 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:2,stepOrder:2,startVerse:8,endVerse:16 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:2,stepOrder:3,startVerse:17,endVerse:18 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:2,stepOrder:4,startVerse:19,endVerse:23 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:3,stepOrder:1,startVerse:1,endVerse:5 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:3,stepOrder:2,startVerse:6,endVerse:9 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:3,stepOrder:3,startVerse:10,endVerse:15 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:3,stepOrder:4,startVerse:16,endVerse:18 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:4,stepOrder:1,startVerse:1,endVerse:8 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:4,stepOrder:2,startVerse:9,endVerse:12 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:4,stepOrder:3,startVerse:13,endVerse:17 },
  { workCode:"CUVS",bookCode:"Ruth",chapter:4,stepOrder:4,startVerse:18,endVerse:22 },
];

describe("Ruth L2/L3 pilot assets", () => {
  it.each(ASSETS)("%s is byte-identical to the approved source with the pinned SHA-256", (name, source, sha) => {
    const bytes = readFileSync(ASSET_DIR + name);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha);
    expect(bytes.equals(readFileSync(SOURCE_DIR + source))).toBe(true);
  });
});

describe("Ruth L2/L3 pilot read model", () => {
  it.each(ALL_RUTH_STEPS)("reads exact approved L2/L3 for Ruth $chapter Step $stepOrder", async (step) => {
    const capability = createRuthL2L3PilotCapability(sources());
    expect(capability.appliesTo(step)).toBe(true);
    const l2 = await capability.l2.readStep(step);
    expect(l2).not.toBeNull();
    expect(l2?.chapter).toBe(step.chapter);
    expect(l2?.stepOrder).toBe(step.stepOrder);
    expect(l2?.startVerse).toBe(step.startVerse);
    expect(l2?.endVerse).toBe(step.endVerse);
    const l3 = await capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "Ruth", chapter: step.chapter, l2RecordId: l2!.recordId,
    });
    expect(l3).toMatchObject({
      supportingL2RecordId: l2!.recordId,
      hasApprovedPackage: true,
    });
  });

  it("builds exactly 16 approved Step identities and exact L2 record bindings", async () => {
    const capability = createRuthL2L3PilotCapability(sources());
    expect(capability.approvedStepCatalog.entries).toHaveLength(16);
    for (const chapter of [1, 2, 3, 4]) {
      expect(capability.approvedStepCatalog.entries
        .filter((entry) => entry.chapter === chapter)
        .map((entry) => entry.stepOrder)).toEqual([1, 2, 3, 4]);
    }
    expect(capability.approvedStepCatalog.entries.map((entry) => entry.l2RecordId))
      .toEqual(expect.arrayContaining([RUTH_PILOT_L2_RECORD_ID]));
  });

  it("applies only to the exact CUVS Ruth catalog addresses", () => {
    const capability = createRuthL2L3PilotCapability(sources());
    expect(capability.appliesTo(address)).toBe(true);
    expect(capability.appliesTo({
      workCode: "CUVS", bookCode: "Ruth", chapter: 4, stepOrder: 4, startVerse: 18, endVerse: 22,
    })).toBe(true);
    for (const changed of [
      { workCode: "KJV" }, { bookCode: "Gen" }, { chapter: 2, stepOrder: 2 }, { stepOrder: 2 }, { startVerse: 2 }, { endVerse: 6 },
    ]) {
      expect(capability.appliesTo({ ...address, ...changed })).toBe(false);
    }
  });

  it("maps Step 1 to the approved L2 record and its L3 relationship", async () => {
    const capability = createRuthL2L3PilotCapability(sources());
    const l2 = await capability.l2.readStep(address);
    expect(l2?.recordId).toBe(RUTH_PILOT_L2_RECORD_ID);
    expect(l2?.sourceRange).toBe("Ruth 1:1-5");
    expect(l2?.stepLabel).toBe("S01");

    const l3 = await capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, l2RecordId: l2!.recordId,
    });
    expect(l3.hasApprovedPackage).toBe(true);
    expect(l3.hotspots).toEqual([]);
    expect(l3.relationships.map((r) => r.traitId)).toEqual(["trait:r1s1-naomi-separated"]);
    expect(l3.relationships[0]!.value.code).toBe("RELATION_SEPARATED");
  });

  it("returns nothing for other addresses or a different L2 record id", async () => {
    const capability = createRuthL2L3PilotCapability(sources());
    expect(await capability.l2.readStep({ ...address, chapter: 5 })).toBeNull();
    expect(await capability.l2.readStep({ ...address, workCode: "KJV" })).toBeNull();
    const wrong = await capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, l2RecordId: "sha256:other",
    });
    expect(wrong).toMatchObject({ hasApprovedPackage: false, relationships: [], hotspots: [] });
  });

  it("fails closed when the L3 manifest does not bind the approved L2 manifest", () => {
    const tampered = sources();
    tampered.l3Manifest.approved_l2_input.approval_manifest_sha256 = "0".repeat(64);
    expect(() => createRuthL2L3PilotCapability(tampered)).toThrow();
  });

  it("fails closed when the L2 Step record id is not the approved one", () => {
    const tampered = sources();
    tampered.l2Artifacts[0].steps[0].identity.record_id = "sha256:tampered";
    expect(() => createRuthL2L3PilotCapability(tampered)).toThrow();
  });
});
