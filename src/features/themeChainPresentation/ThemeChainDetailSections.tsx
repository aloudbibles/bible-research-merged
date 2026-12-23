import type { ThemeChainDetailSectionPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  ThemeChainProvenanceDisclosure,
  ThemeChainStructuredContentView,
} from "./ThemeChainPresentationContent.js";

export function ThemeChainDetailSections({
  sections,
}: {
  readonly sections: readonly ThemeChainDetailSectionPresentation[];
}) {
  if (sections.length === 0) return null;
  return (
    <div className="theme-chain-presentation-detail-sections">
      {sections.map((section) => (
        <section key={section.id} data-tone={section.tone}>
          <h4>{section.title}</h4>
          <ThemeChainStructuredContentView content={section.body} />
          <ThemeChainProvenanceDisclosure provenance={section.provenance} />
        </section>
      ))}
    </div>
  );
}

