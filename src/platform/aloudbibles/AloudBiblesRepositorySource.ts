import type { AloudBiblesReadInput } from "../../core/legacy/AloudBiblesReader.js";

/**
 * Supplies a per-Work snapshot. The Reader copies the content bytes and records
 * before verification, so later source mutation cannot alter an opened Work.
 */
export interface AloudBiblesRepositorySource {
  listWorkCodes(): Promise<readonly string[]>;
  loadWork(workCode: string): Promise<AloudBiblesReadInput>;
}
