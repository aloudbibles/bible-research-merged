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
  if (items.length === 0) {
    return <p role="status">No navigation items are available.</p>;
  }
  const selectedIndex = items.findIndex((item) => item.id === selectedId);
  const previousItem = selectedIndex > 0 ? items[selectedIndex - 1] : undefined;
  const nextItem = selectedIndex >= 0 ? items[selectedIndex + 1] : undefined;
  const selectAdjacentItem = (item: ThemeChainNavigationPresentation | undefined) => {
    if (!item || !onSelect) return;
    onSelect(item.id);
  };

  return (
    <>
      {onSelect && items.length > 1 && (
        <nav className="theme-chain-presentation-sequence-controls" aria-label="Browse navigation items">
          <button
            type="button"
            disabled={!previousItem}
            onClick={() => selectAdjacentItem(previousItem)}
          >
            Previous navigation item
          </button>
          <span>
            {selectedIndex >= 0
              ? `Navigation ${selectedIndex + 1} of ${items.length}`
              : "Select a navigation item"}
          </span>
          <button
            type="button"
            disabled={!nextItem}
            onClick={() => selectAdjacentItem(nextItem)}
          >
            Next navigation item
          </button>
        </nav>
      )}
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
              {(item.metadata.length > 0 || item.provenance) && (
                <details className="theme-chain-presentation-navigation-metadata">
                  <summary>章节元数据</summary>
                  <ThemeChainMetadataList metadata={item.metadata} />
                  <ThemeChainProvenanceDisclosure provenance={item.provenance} />
                </details>
              )}
            </article>
          </li>
        ))}
      </ol>
    </>
  );
}

