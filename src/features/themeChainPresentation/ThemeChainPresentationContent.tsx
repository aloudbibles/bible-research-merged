import type {
  ThemeChainBadgePresentation,
  ThemeChainDisclosurePresentation,
  ThemeChainFieldProvenance,
  ThemeChainStepAssessmentPresentation,
  ThemeChainMetadataPresentation,
  ThemeChainStructuredContent,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";

export function ThemeChainBadges({
  badges,
}: {
  readonly badges: readonly ThemeChainBadgePresentation[];
}) {
  if (badges.length === 0) return null;
  return (
    <ul className="theme-chain-presentation-badges" aria-label="Badges">
      {badges.map((badge) => (
        <li key={badge.id} data-tone={badge.tone}>
          {badge.label}
          <ThemeChainProvenanceDisclosure
            provenance={badge.provenance}
            label={`Badge provenance: ${badge.label}`}
          />
        </li>
      ))}
    </ul>
  );
}

export function ThemeChainMetadataList({
  metadata,
}: {
  readonly metadata: readonly ThemeChainMetadataPresentation[];
}) {
  if (metadata.length === 0) return null;
  return (
    <dl className="theme-chain-presentation-metadata">
      {metadata.map((item) => (
        <div key={item.id}>
          <dt>{item.label}</dt>
          <dd>
            {item.value}
            <ThemeChainProvenanceDisclosure
              provenance={item.provenance}
              label={`Metadata provenance: ${item.label}`}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ThemeChainStepAssessmentView({
  assessment,
}: {
  readonly assessment: ThemeChainStepAssessmentPresentation | undefined;
}) {
  if (!assessment) return null;
  if (!assessment.evidenceStrength && !assessment.supportAssessment) return null;
  return (
    <dl className="theme-chain-presentation-metadata">
      {assessment.evidenceStrength && (
        <div>
          <dt>Evidence Strength</dt>
          <dd>
            {assessment.evidenceStrength.value}
            {assessment.evidenceStrength.provenance && (
              <ThemeChainProvenanceDisclosure
                provenance={assessment.evidenceStrength.provenance}
                label="Evidence Strength provenance"
              />
            )}
          </dd>
        </div>
      )}
      {assessment.supportAssessment && (
        <div>
          <dt>Support Assessment</dt>
          <dd>
            {assessment.supportAssessment.value}
            {assessment.supportAssessment.provenance && (
              <ThemeChainProvenanceDisclosure
                provenance={assessment.supportAssessment.provenance}
                label="Support Assessment provenance"
              />
            )}
          </dd>
        </div>
      )}
    </dl>
  );
}

export function ThemeChainProvenanceDisclosure({
  provenance,
  label = "来源与Provenance",
}: {
  readonly provenance: ThemeChainFieldProvenance;
  readonly label?: string;
}) {
  return (
    <details className="theme-chain-presentation-disclosure">
      <summary>{label}</summary>
      <dl>
        <div><dt>Authority</dt><dd>{provenance.authority}</dd></div>
        <div><dt>Source ID</dt><dd>{provenance.sourceId}</dd></div>
        {provenance.revisionId !== null && (
          <div><dt>Revision ID</dt><dd>{provenance.revisionId}</dd></div>
        )}
        {provenance.datasetId !== null && (
          <div><dt>Dataset ID</dt><dd>{provenance.datasetId}</dd></div>
        )}
      </dl>
    </details>
  );
}

export function ThemeChainStructuredContentView({
  content,
}: {
  readonly content: ThemeChainStructuredContent;
}) {
  if (content.kind === "paragraphs") {
    return <>{content.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</>;
  }
  if (content.kind === "items") {
    return <ul>{content.items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
  }
  return <ThemeChainMetadataList metadata={content.items} />;
}

export function ThemeChainDisclosureView({
  disclosure,
}: {
  readonly disclosure: ThemeChainDisclosurePresentation;
}) {
  return (
    <details className="theme-chain-presentation-disclosure" open={disclosure.defaultOpen}>
      <summary>{disclosure.title}</summary>
      <ThemeChainStructuredContentView content={disclosure.body} />
      <ThemeChainProvenanceDisclosure provenance={disclosure.provenance} />
    </details>
  );
}

