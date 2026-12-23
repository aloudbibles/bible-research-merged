import type { ThemeChainBranchPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { ThemeChainDetailSections } from "./ThemeChainDetailSections.js";
import {
  ThemeChainScriptureGroups,
  type ThemeChainScriptureNavigationHandler,
} from "./ThemeChainScriptureGroups.js";
import { ThemeChainProvenanceDisclosure } from "./ThemeChainPresentationContent.js";

export function ThemeChainBranchList({
  branches,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
}: {
  readonly branches: readonly ThemeChainBranchPresentation[];
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  if (branches.length === 0) return null;
  return (
    <section className="theme-chain-presentation-branches" aria-label="Branches">
      <h3>Branches</h3>
      <ol>
        {branches.map((branch) => (
          <li key={branch.id} data-branch-kind={branch.kind}>
            <article>
              <h4>{branch.order}. {branch.title}</h4>
              <p>{branch.kind}</p>
              {branch.summary && <p>{branch.summary}</p>}
              {branch.kind === "counterevidence" && (
                <p className="theme-chain-presentation-warning">Counterevidence</p>
              )}
              {branch.targetNavigationItemId && (
                onSelectNavigationItem ? (
                  <button
                    type="button"
                    onClick={() => onSelectNavigationItem(branch.targetNavigationItemId!)}
                  >
                    Open navigation item {branch.targetNavigationItemId}
                  </button>
                ) : <p>Related navigation item: {branch.targetNavigationItemId}</p>
              )}
              {branch.targetStepId && (
                onSelectStep ? (
                  <button type="button" onClick={() => onSelectStep(branch.targetStepId!)}>
                    Open step {branch.targetStepId}
                  </button>
                ) : <p>Related step: {branch.targetStepId}</p>
              )}
              <ThemeChainScriptureGroups
                groups={branch.scriptureGroups}
                onOpenScriptureReference={onOpenScriptureReference}
              />
              <ThemeChainDetailSections sections={branch.detailSections} />
              <ThemeChainProvenanceDisclosure provenance={branch.provenance} />
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}

