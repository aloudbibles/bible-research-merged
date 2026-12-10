import type { ThemeChainComparisonPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  ThemeChainScriptureGroups,
  type ThemeChainScriptureNavigationHandler,
} from "./ThemeChainScriptureGroups.js";
import { ThemeChainProvenanceDisclosure } from "./ThemeChainPresentationContent.js";

export function ThemeChainComparisonView({
  comparison,
  onOpenScriptureReference,
}: {
  readonly comparison: ThemeChainComparisonPresentation;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  const detail = comparison.structuredDetail;
  return (
    <section className="theme-chain-presentation-comparison" aria-label="Comparison">
      <h3>{comparison.kind === "native-parallel" ? "Native parallel comparison" : "Reviewed comparison"}</h3>
      <p>Subject ID: {comparison.subjectId}</p>
      <ThemeChainScriptureGroups
        groups={comparison.groups}
        onOpenScriptureReference={onOpenScriptureReference}
      />
      {detail && (
        <section aria-label="Structured comparison details">
          <h4>{detail.sharedQuestion}</h4>
          <dl>
            <div><dt>Left subject</dt><dd>{detail.leftSubject}</dd></div>
            <div><dt>Left action</dt><dd>{detail.leftAction}</dd></div>
            <div><dt>Left object</dt><dd>{detail.leftObject}</dd></div>
            <div><dt>Left state change</dt><dd>{detail.leftStateChange}</dd></div>
            {detail.leftGodRelationshipChange !== null && (
              <div><dt>Left relationship change</dt><dd>{detail.leftGodRelationshipChange}</dd></div>
            )}
            <div><dt>Right subject</dt><dd>{detail.rightSubject}</dd></div>
            <div><dt>Right action</dt><dd>{detail.rightAction}</dd></div>
            <div><dt>Right object</dt><dd>{detail.rightObject}</dd></div>
            <div><dt>Right state change</dt><dd>{detail.rightStateChange}</dd></div>
            {detail.rightGodRelationshipChange !== null && (
              <div><dt>Right relationship change</dt><dd>{detail.rightGodRelationshipChange}</dd></div>
            )}
            <div><dt>Relationship</dt><dd>{detail.relationshipLabel}</dd></div>
            {detail.assessmentLabel !== null && (
              <div><dt>Assessment</dt><dd>{detail.assessmentLabel}</dd></div>
            )}
            <div><dt>Conclusion</dt><dd>{detail.conclusion}</dd></div>
          </dl>
        </section>
      )}
      {comparison.notes.length > 0 && (
        <section aria-label="Comparison notes">
          <h4>Notes</h4>
          <ul>{comparison.notes.map((note, index) => <li key={index}>{note}</li>)}</ul>
        </section>
      )}
      <ThemeChainProvenanceDisclosure provenance={comparison.provenance} />
    </section>
  );
}

