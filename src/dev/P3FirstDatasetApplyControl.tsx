import { useState } from "react";
import {
  applyP3FirstDataset,
  inspectP3FirstDatasetApplyOutputs,
  publishP3FirstDatasetApplyProof,
  readP3FirstDatasetApplyInputs,
} from "./p3FirstDatasetApply.js";
import type { P3ApplyDirectoryHandle } from "./p3FirstDatasetApply.js";
import {
  IndexedDbEvaluationAssessmentPersistence,
} from "../platform/browser/IndexedDbEvaluationAssessmentPersistence.js";
import {
  IndexedDbResearchPersistence,
} from "../platform/browser/IndexedDbResearchPersistence.js";

interface DirectoryPickerWindow extends Window {
  showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<P3ApplyDirectoryHandle>;
}

export interface P3FirstDatasetApplyControlProps {
  readonly apply?: () => Promise<string>;
}

export function P3FirstDatasetApplyControl({
  apply = applyFromUserAction,
}: P3FirstDatasetApplyControlProps) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const runApply = async () => {
    setBusy(true);
    setMessage("Awaiting explicit confirmation to read and apply the fixed P3 candidate.");
    try {
      setMessage(await apply());
    } catch (error) {
      setMessage(`P3_FIRST_DATASET_APPLY_FAILED: ${errorMessage(error)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="p3-first-dataset-apply-title">
      <h2 id="p3-first-dataset-apply-title">Development P3 first-dataset apply</h2>
      <p>
        Applies only the validated P3 candidate through the existing Research and
        Evaluation/Assessment persistence boundaries after this explicit action.
        No model is run; existing P3 input files are read-only.
      </p>
      <button type="button" disabled={busy} onClick={() => void runApply()}>
        {busy ? "Applying P3 dataset…" : "Apply P3 first dataset"}
      </button>
      {message && <pre role="status">{message}</pre>}
    </section>
  );
}

async function applyFromUserAction(): Promise<string> {
  const root = await pickRepositoryDirectory();
  const existingOutputs = await inspectP3FirstDatasetApplyOutputs(root);
  const inputs = await readP3FirstDatasetApplyInputs(root);
  const result = await applyP3FirstDataset(
    inputs,
    () => ({
      research: new IndexedDbResearchPersistence(),
      evaluationAssessment: new IndexedDbEvaluationAssessmentPersistence(),
    }),
    existingOutputs === "none",
  );
  if (result.status === "blocked") return `${result.code}: ${result.error}`;
  if (existingOutputs === "none") {
    await publishP3FirstDatasetApplyProof(root, result.proof, result.summary);
  }
  return [
    result.result,
    `Starting state: ${result.proof.startingState}`,
    `Research runs: ${result.proof.counts.researchRuns}; observations: ${result.proof.counts.observations}`,
    `Evaluations: ${result.proof.counts.evaluations}; Assessments: ${result.proof.counts.assessments}`,
    `Question–Hint results: ${result.proof.counts.questionHintResults}`,
    `Second execution: ${result.proof.secondExecution.result}; writes: ${result.proof.secondExecution.writesPerformed}`,
    `Apply proof: local-output/research-import/p3/${"apply-proof.json"}`,
    `Apply summary: local-output/research-import/p3/${"apply-summary.md"}`,
    existingOutputs === "previously-published"
      ? "Existing Apply proof files were preserved; no files were rewritten."
      : "Model executed: false; P1 imported: false; P2 imported: false.",
  ].join("\n");
}

async function pickRepositoryDirectory(): Promise<P3ApplyDirectoryHandle> {
  const picker = (window as DirectoryPickerWindow).showDirectoryPicker;
  if (typeof picker !== "function") {
    throw new Error("This browser does not support the File System Access API.");
  }
  const root = await picker.call(window, { mode: "readwrite" });
  if (root.kind !== undefined && root.kind !== "directory") {
    throw new Error("The selected repository root is not a directory.");
  }
  return root;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
