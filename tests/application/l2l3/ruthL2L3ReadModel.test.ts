import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  RUTH_PILOT_L2_RECORD_ID,
  createRuthL2L3PilotCapability,
  isRuthL2L3PilotAddress,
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
  l3Manifest: read("l3-approval-manifest.json"),
  l3Package: read("ruth-1-4.l3.json"),
});
const address: PilotStepAddress = {
  workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5,
};

describe("Ruth L2/L3 pilot assets", () => {
  it.each(ASSETS)("%s is byte-identical to the approved source with the pinned SHA-256", (name, source, sha) => {
    const bytes = readFileSync(ASSET_DIR + name);
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha);
    expect(bytes.equals(readFileSync(SOURCE_DIR + source))).toBe(true);
  });
});

describe("Ruth L2/L3 pilot read model", () => {
  it("applies only to CUVS Ruth 1 Step 1 (Ruth 1:1-5)", () => {
    expect(isRuthL2L3PilotAddress(address)).toBe(true);
    for (const changed of [
      { workCode: "KJV" }, { bookCode: "Gen" }, { chapter: 2 }, { stepOrder: 2 }, { startVerse: 2 }, { endVerse: 6 },
    ]) {
      expect(isRuthL2L3PilotAddress({ ...address, ...changed })).toBe(false);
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
    expect(await capability.l2.readStep({ ...address, stepOrder: 2 })).toBeNull();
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
    tampered.l2Artifact.steps[0].identity.record_id = "sha256:tampered";
    expect(() => createRuthL2L3PilotCapability(tampered)).toThrow();
  });
});
