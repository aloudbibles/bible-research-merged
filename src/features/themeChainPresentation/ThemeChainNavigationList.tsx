import type {
  ThemeChainNavigationPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import {
  ThemeChainBadges,
  ThemeChainMetadataList,
  ThemeChainProvenanceDisclosure,
} from "./ThemeChainPresentationContent.js";

export function ThemeChainNavigationList({
  items,
  selectedId,
  onSelect,
}: {
  readonly items: readonly ThemeChainNavigationPresentation[];
  readonly selectedId: string | null;
  readonly onSelect?: (id: string) => void;
}) {
  if (items.length === 0) return <p>No navigation items are available.</p>;
  return (
    <ol className="theme-chain-presentation-navigation" aria-label="Theme Chain navigation">
      {items.map((item) => (
        <li key={item.id}>
          <article data-selected={item.id === selectedId || undefined}>
            {onSelect ? (
              <button
                type="button"
                data-navigation-item-id={item.id}
                aria-current={item.id === selectedId ? "true" : undefined}
                onClick={() => onSelect(item.id)}
              >
                <span>{item.order}. {item.title}</span>
                {item.subtitle && <small>{item.subtitle}</small>}
              </button>
            ) : (
              <div aria-current={item.id === selectedId ? "true" : undefined}>
                <span>{item.order}. {item.title}</span>
                {item.subtitle && <small>{item.subtitle}</small>}
              </div>
            )}
            <ThemeChainBadges badges={item.badges} />
            <ThemeChainMetadataList metadata={item.metadata} />
            <ThemeChainProvenanceDisclosure provenance={item.provenance} />
          </article>
        </li>
      ))}
    </ol>
  );
}

