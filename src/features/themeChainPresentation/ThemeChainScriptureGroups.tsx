import type { ThemeChainScriptureGroupPresentation } from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { ThemeChainProvenanceDisclosure } from "./ThemeChainPresentationContent.js";

export function ThemeChainScriptureGroups({
  groups,
}: {
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
}) {
  if (groups.length === 0) return null;
  return (
    <section className="theme-chain-presentation-scripture" aria-label="Scripture references">
      <h3>经文引用</h3>
      {groups.map((group) => (
        <section key={group.id} aria-label={group.label ?? "Scripture group"}>
          {group.label && <h4>{group.label}</h4>}
          <ul>
            {group.passages.map((passage) => (
              <li key={passage.id}>
                <strong>{passage.displayReference}</strong>
                <dl>
                  <div><dt>Work</dt><dd>{passage.workCode}</dd></div>
                  <div><dt>Book</dt><dd>{passage.bookNumber}</dd></div>
                  <div><dt>Chapter</dt><dd>{passage.chapterNumber}</dd></div>
                  {passage.verseStart !== null && (
                    <div><dt>Verse start</dt><dd>{passage.verseStart}</dd></div>
                  )}
                  {passage.verseEnd !== null && (
                    <div><dt>Verse end</dt><dd>{passage.verseEnd}</dd></div>
                  )}
                </dl>
                <ThemeChainProvenanceDisclosure
                  provenance={passage.provenance}
                  label="Passage provenance"
                />
              </li>
            ))}
          </ul>
          <ThemeChainProvenanceDisclosure
            provenance={group.provenance}
            label="Scripture group provenance"
          />
        </section>
      ))}
    </section>
  );
}

