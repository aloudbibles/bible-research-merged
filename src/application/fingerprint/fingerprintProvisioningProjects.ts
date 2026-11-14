export const FINGERPRINT_IMPORT_PROJECTS = ["fp01", "fp02", "fp03", "fp04", "fp05", "fp06"] as const;
export type FingerprintImportProject = typeof FINGERPRINT_IMPORT_PROJECTS[number];

export interface FingerprintProvisioningProject {
  readonly cliName: FingerprintImportProject;
  readonly resultProjectId: string;
  readonly preparationProjectId: string;
  readonly firstPassage: string;
  readonly lastPassage: string;
  readonly chapters: number;
  readonly steps: number;
}

export interface GrokFingerprintProvisioningProject extends FingerprintProvisioningProject {
  readonly sourceFileName: string;
  readonly sourceSha256: string;
  readonly sourceByteLength: number;
  readonly artifactFormat: "V05" | "V05R";
  readonly prepared: { readonly byteLength: number; readonly sha256: string; readonly packageIdentity: string };
}

const project = (number: number, cliName: FingerprintImportProject, firstPassage: string, lastPassage: string,
  chapters: number, steps: number): FingerprintProvisioningProject => Object.freeze({
  cliName, resultProjectId: `FP-PROVISIONING-0${number}`, preparationProjectId: `fp-provisioning-0${number}`,
  firstPassage, lastPassage, chapters, steps,
});

// FP01 and FP02 retain their original acceptance contracts; FP03-FP06 are the Grok V0.5/V0.5R sources.
export const FINGERPRINT_PROVISIONING_PROJECTS: readonly FingerprintProvisioningProject[] = Object.freeze([
  project(1, "fp01", "Gen.1", "Gen.50", 117, 485),
  project(2, "fp02", "Num.1", "Deut.34", 70, 499),
]);

const grok = (number: number, cliName: FingerprintImportProject, firstPassage: string, lastPassage: string,
  chapters: number, steps: number, sourceFileName: string, sourceSha256: string, sourceByteLength: number,
  artifactFormat: "V05" | "V05R", prepared: GrokFingerprintProvisioningProject["prepared"],
): GrokFingerprintProvisioningProject => Object.freeze({
  ...project(number, cliName, firstPassage, lastPassage, chapters, steps),
  sourceFileName, sourceSha256, sourceByteLength, artifactFormat, prepared: Object.freeze(prepared),
});

export const GROK_FINGERPRINT_PROVISIONING_PROJECTS: readonly GrokFingerprintProvisioningProject[] = Object.freeze([
  grok(3, "fp03", "Josh.1", "Esth.10", 249, 1163, "FP-PROVISIONING-03-GROK-GENERATION-JOS001-EST010-V05.txt",
    "79139283bbe86fbc17324d7cb1968ce493158b0134b40d12f1eebd3b79409b66", 950586, "V05", {
    byteLength: 2727365, sha256: "21305b92039484fd1b9391b3f1bfe25f7449e0acd290a275eea235422fd3a1e5",
    packageIdentity: "f2f1347b7db48a900858acb38e607b6269e8d3952c86eb33444d7442c0ec00c7",
  }),
  grok(4, "fp04", "Job.1", "Song.8", 243, 941, "FP-PROVISIONING-04-GROK-GENERATION-JOB001-SNG008-V05.txt",
    "4867226c75da85473700a5aa6127dbc82c50d3438b3de2e587d491105196083f", 776316, "V05", {
    byteLength: 2399838, sha256: "f04743c7d273ab1959bfd686610048068c45d3216dc63128bec090b063258ae4",
    packageIdentity: "40e57703319e86db756d0ed0a9764378ab8634ff427fa423b9c6c0be3247a97e",
  }),
  grok(5, "fp05", "Isa.1", "Mal.4", 250, 1148, "FP-PROVISIONING-05-GROK-GENERATION-ISA001-MAL004-V05.txt",
    "ab7a69915660e90eacd2a9d2910e40495eb668258b8d1677807418cb6ffb50c2", 1017094, "V05", {
    byteLength: 2801749, sha256: "9ba48a7c2e30046a3340b90147257b1535ddae9c5b16f0406d48630e7d1a68c9",
    packageIdentity: "2b4341ef5db366894d70f46d2909a4bcd345b7a2c0a08e6149c0e5fc03693604",
  }),
  grok(6, "fp06", "Matt.1", "Rev.22", 260, 1352, "FP-PROVISIONING-06-GROK-GENERATION-MAT001-REV022-V05R.txt",
    "07d7dbf819dc59581147600d62bf248b6a1cfdb89b1d4ae2f61502ee9ee2ad81", 1248278, "V05R", {
    byteLength: 3348033, sha256: "5a05b64b9f22de98c6f915fb66720f9052aaeb28727579256ba3ff241bf9a9c5",
    packageIdentity: "8e756113a958c5e89c31d012f63d7cfbdf8616235eb2a4e75ed5c437347cc1e5",
  }),
]);

export function fingerprintProvisioningProject(cliName: FingerprintImportProject): FingerprintProvisioningProject {
  const found = [...FINGERPRINT_PROVISIONING_PROJECTS, ...GROK_FINGERPRINT_PROVISIONING_PROJECTS]
    .find((entry) => entry.cliName === cliName);
  if (!found) throw new Error(`Unknown fingerprint project: ${cliName}`);
  return found;
}
