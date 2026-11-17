import { useState } from "react";
import {
  IndexedDbEvaluationAssessmentPersistence,
} from "../platform/browser/IndexedDbEvaluationAssessmentPersistence.js";
import {
  IndexedDbResearchPersistence,
} from "../platform/browser/IndexedDbResearchPersistence.js";
import {
  exportAndPublishResearchSnapshot,
  RESEARCH_SNAPSHOT_FILES,
} from "./researchSnapshotExport.js";

interface WritableFileHandle {
  createWritable(): Promise<{
    write(data: Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
  getFile(): Promise<Blob>;
}

interface WritableDirectoryHandle {
  readonly kind?: string;
  getDirectoryHandle(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<WritableDirectoryHandle>;
  getFileHandle(
    name: string,
    options?: { readonly create?: boolean },
  ): Promise<WritableFileHandle>;
}

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<WritableDirectoryHandle>;
}

export function ResearchSnapshotExportControl() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const exportSnapshot = async () => {
    setBusy(true);
    setMessage("Reading and validating both IndexedDB sources twice.");
    try {
      const root = await pickRepositoryDirectory();
      const readers = {
        evaluationAssessment: new IndexedDbEvaluationAssessmentPersistence(),
        research: new IndexedDbResearchPersistence(),
      };
      const result = await exportAndPublishResearchSnapshot(readers, async (files) => {
        const output = await getSnapshotDirectory(root);
        await publishFiles(output, files);
      });
      if (result.status === "source-empty") {
        setMessage(
          `RESEARCH_SNAPSHOT_SOURCE_EMPTY: ${result.emptyStores.join(", ")}`,
        );
        return;
      }
      if (result.status === "failed") {
        setMessage(
          `RESEARCH_SNAPSHOT_EXPORT_FAILED (${result.source}/${result.outcome}): ${result.error}`,
        );
        return;
      }

      setMessage(
        [
          "RESEARCH_SNAPSHOT_EXPORT_READY",
          `Evaluations: ${result.evaluationCount}; Assessments: ${result.assessmentCount}`,
          `Research runs: ${result.researchRunCount}; Observations: ${result.observationCount}`,
          `Evaluation/Assessment SHA-256: ${result.evaluationAssessmentSha256}`,
          `ResearchState SHA-256: ${result.researchStateSha256}`,
          "Readonly transactions: true; writes performed: false; database upgrade: false; object store creation: false",
          "Deterministic second read: PASS",
        ].join("\n"),
      );
    } catch (error) {
      setMessage(`RESEARCH_SNAPSHOT_EXPORT_FAILED: ${errorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="research-snapshot-export-title">
      <h2 id="research-snapshot-export-title">Development research snapshot export</h2>
      <p>
        Read-only IndexedDB export. Choose this repository root; only the three
        requested files under local-output/research-snapshot are written.
      </p>
      <button type="button" disabled={busy} onClick={() => void exportSnapshot()}>
        {busy ? "Exporting research snapshot…" : "Export research snapshot"}
      </button>
      {message && <pre role="status">{message}</pre>}
    </section>
  );
}

async function pickRepositoryDirectory(): Promise<WritableDirectoryHandle> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
  if (typeof picker !== "function") {
    throw new Error("This browser does not support the File System Access API.");
  }
  const root = await picker.call(window, { mode: "readwrite" });
  if (root.kind !== undefined && root.kind !== "directory") {
    throw new Error("The selected repository root is not a directory.");
  }
  const packageHandle = await root.getFileHandle("package.json");
  const packageJson: unknown = JSON.parse(await (await packageHandle.getFile()).text());
  if (
    typeof packageJson !== "object" ||
    packageJson === null ||
    !("name" in packageJson) ||
    packageJson.name !== "bible-research" ||
    !("scripts" in packageJson) ||
    typeof packageJson.scripts !== "object" ||
    packageJson.scripts === null ||
    !("research:p3-question-hints:dry-run" in packageJson.scripts)
  ) {
    throw new Error("The selected folder is not the expected Bible Research Workbench repository.");
  }
  return root;
}

async function getSnapshotDirectory(
  root: WritableDirectoryHandle,
): Promise<WritableDirectoryHandle> {
  const localOutput = await root.getDirectoryHandle("local-output");
  return localOutput.getDirectoryHandle("research-snapshot", { create: true });
}

async function publishFiles(
  directory: WritableDirectoryHandle,
  files: Readonly<Record<string, Uint8Array>>,
): Promise<void> {
  const names = Object.values(RESEARCH_SNAPSHOT_FILES);
  const existing: (Uint8Array | null)[] = [];
  for (const name of names) {
    try {
      const file = await directory.getFileHandle(name);
      existing.push(new Uint8Array(await (await file.getFile()).arrayBuffer()));
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "NotFoundError")) {
        throw error;
      }
      existing.push(null);
    }
  }
  if (existing.some((bytes) => bytes !== null)) {
    if (existing.every((bytes) => bytes !== null) &&
        names.every((name, index) => equalBytes(files[name], existing[index] ?? undefined))) {
      return;
    }
    throw new Error(
      "Snapshot outputs already exist but are not the complete identical export; existing files were preserved.",
    );
  }

  for (const name of names) {
    const handle = await directory.getFileHandle(name, { create: true });
    const writer = await handle.createWritable();
    try {
      await writer.write(files[name]!);
      await writer.close();
    } catch (error) {
      throw new Error(`Could not publish ${name}: ${errorMessage(error)}`);
    }
  }
}

function equalBytes(left: Uint8Array | undefined, right: Uint8Array | undefined): boolean {
  return left !== undefined &&
    right !== undefined &&
    left.byteLength === right.byteLength &&
    left.every((byte, index) => byte === right[index]);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
