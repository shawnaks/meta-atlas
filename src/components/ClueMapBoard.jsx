import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import WorldMap from './WorldMap.jsx';
import RichText from './RichText.jsx';
import { buildFeatureToSlug } from '../lib/featureMap.js';

const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];
const REGIONS = CONTINENT_ORDER;
const PAGE = 12;

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function excerptOf(item, max = 155) {
  const s = plain(item.text.join(' '));
  return s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s;
}

function buildGroups(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.slug)) {
      map.set(item.slug, {
        slug: item.slug,
        country: item.country,
        code: item.code,
        continent: item.continent,
        lng: item.lng,
        lat: item.lat,
        items: [],
      });
    }
    map.get(item.slug).items.push(item);
  }
  return map;
}

/**
 * Reusable subpage board: a light world map with actual clue photos as pins,
 * a paper specimen panel for the selected country, and a filterable gallery
 * of every clue in the cut. Used by sign-type pages and the guardrail page.
 */
export default function ClueMapBoard({
  items = [],
  guides = [],
  mapLabel = 'Country map',
  mapAria = 'World map showing countries with clues; click a photo pin or a shaded country',
  panelLabel = 'Clue',
  galleryTitle = 'All clues',
  searchPlaceholder = 'Search clues…',
  emptyTitle = 'No clues in this cut',
  emptyBody = 'Switch player level in the header to see more, or pick another type.',
  onOpen,
}) {
  const groups = useMemo(() => buildGroups(items), [items]);
  const sortedGroups = useMemo(
    () =>
      [...groups.values()].sort((a, b) => {
        const c = CONTINENT_ORDER.indexOf(a.continent) - CONTINENT_ORDER.indexOf(b.continent);
        return c !== 0 ? c : a.country.localeCompare(b.country);
      }),
    [groups],
  );

  const [selectedSlug, setSelectedSlug] = useState(() => sortedGroups[0]?.slug || null);
  const [activeItemId, setActiveItemId] = useState(() => sortedGroups[0]?.items[0]?.id || null);
  const [focusTick, setFocusTick] = useState(0);
  const [region, setRegion] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);

  // Keep the selected country valid when the level cut or item list changes.
  useEffect(() => {
    if (groups.has(selectedSlug)) return;
    const first = sortedGroups[0];
    setSelectedSlug(first?.slug || null);
    setActiveItemId(first?.items[0]?.id || null);
  }, [groups, sortedGroups, selectedSlug]);

  useEffect(() => {
    setVisible(PAGE);
  }, [region, query, items]);

  const activeGroup = groups.get(selectedSlug) || sortedGroups[0] || null;
  const activeItem = activeGroup
    ? activeGroup.items.find((i) => i.id === activeItemId) || activeGroup.items[0]
    : null;

  const pins = useMemo(
    () =>
      sortedGroups.map((g) => ({
        id: g.slug,
        lng: g.lng,
        lat: g.lat,
        label: g.country,
        meta: `${g.items.length} ${g.items.length === 1 ? 'clue' : 'clues'}`,
        image: g.items[0].image,
        active: g.slug === activeGroup?.slug,
      })),
    [sortedGroups, activeGroup],
  );

  const featureToSlug = useMemo(
    () => buildFeatureToSlug(guides, new Set(sortedGroups.map((g) => g.slug))),
    [guides, sortedGroups],
  );
  const fills = useMemo(() => {
    const f = {};
    for (const [fid, slug] of Object.entries(featureToSlug)) {
      f[fid] = slug === activeGroup?.slug ? '#c6f13c' : '#d7e6c5';
    }
    return f;
  }, [featureToSlug, activeGroup]);

  const selectCountry = (slug, itemId = null) => {
    const g = groups.get(slug);
    if (!g) return;
    setSelectedSlug(slug);
    setActiveItemId(itemId || g.items[0].id);
    setFocusTick((n) => n + 1);
  };

  const onCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug) selectCountry(slug);
  };

  // The map zooms to fit the selected country's tell instead of showing the whole world.
  const focus = useMemo(() => {
    if (!activeGroup) return null;
    return {
      lng: activeGroup.lng,
      lat: activeGroup.lat,
      featureId: activeGroup.items[0]?.featureId || null,
      nonce: `${activeGroup.slug}-${focusTick}`,
    };
  }, [activeGroup, focusTick]);

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const r of REGIONS) counts[r] = items.filter((i) => i.continent === r).length;
    return counts;
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (region !== 'all' && it.continent !== region) return false;
      if (q && !`${it.country} ${it.code} ${plain(it.text.join(' '))}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, region, query]);

  if (!items.length) {
    return (
      <div className="cmb-empty poles-empty">
        <h2>{emptyTitle}</h2>
        <p>{emptyBody}</p>
      </div>
    );
  }

  const shown = filtered.slice(0, visible);

  return (
    <div className="cmb">
      <div className="cmb-grid">
        <div className="cmb-mapcol">
          <div className="cmb-map-head">
            <span className="mono">{mapLabel}</span>
            <span className="mono">
              {sortedGroups.length} {sortedGroups.length === 1 ? 'country' : 'countries'} plotted · photo pins + shaded countries
            </span>
          </div>
          <WorldMap
            theme="light"
            pins={pins}
            fills={fills}
            onPinClick={(slug) => selectCountry(slug)}
            onCountryClick={onCountryClick}
            focus={focus}
            ariaLabel={`${mapAria}; the map zooms to the selected country`}
            className="cmb-map"
            legend={
              <div className="map-key map-key--light">
                <span>
                  <i className="cmb-key-pin" /> Photo pin
                </span>
                <span>
                  <i className="cmb-key-fill" /> Selected country
                </span>
              </div>
            }
          />
          <div className="cmb-maphint">
            <span>Click a pin or shaded country to zoom to it</span>
            <span>Open a card to jump the map to its tell</span>
            <span>Scroll to zoom · drag to pan · reset for the world</span>
          </div>
        </div>

        {activeGroup && activeItem && (
          <aside className="bollard-panel cmb-panel" aria-live="polite">
            <header className="bp-head">
              <div>
                <p className="bp-code">
                  {activeGroup.code} <span>/</span> {activeGroup.continent} <span>/</span> {activeGroup.items.length}{' '}
                  {activeGroup.items.length === 1 ? 'specimen' : 'specimens'}
                </p>
                <h2>{activeGroup.country}</h2>
              </div>
              <a
                className="bp-source"
                href={`https://www.plonkit.net/${activeGroup.slug}`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open the ${activeGroup.country} guide on Plonk It`}
              >
                Plonk It <ArrowUpRight size={15} />
              </a>
            </header>

            <div className="bp-scroll">
              <button
                type="button"
                className="bp-figure cmb-figure-btn"
                onClick={() => onOpen?.(activeItem)}
                aria-label={`Open the ${activeGroup.country} ${panelLabel.toLowerCase()} clue`}
              >
                <img
                  key={activeItem.id}
                  src={activeItem.image}
                  alt={`${activeGroup.country} ${panelLabel.toLowerCase()} clue`}
                  className="bp-img"
                />
                <span className="bp-figure-tag">
                  {activeGroup.items.length > 1
                    ? `${activeGroup.items.findIndex((i) => i.id === activeItem.id) + 1} / ${activeGroup.items.length}`
                    : 'Single specimen'}
                </span>
              </button>

              {activeGroup.items.length > 1 && (
                <div className="bp-variants" role="group" aria-label={`${activeGroup.country} variants`}>
                  {activeGroup.items.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`bp-variant ${item.id === activeItem.id ? 'is-active' : ''}`}
                      onClick={() => setActiveItemId(item.id)}
                      aria-label={`Show ${activeGroup.country} clue ${idx + 1}`}
                      aria-pressed={item.id === activeItem.id}
                    >
                      <img src={item.image} alt="" loading="lazy" />
                      <span>{idx + 1}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="bp-text" key={activeItem.id}>
                <RichText text={activeItem.text} />
              </div>

              <div className="bp-foot">
                {activeItem.imageLink && activeItem.imageLink !== '#' ? (
                  <a className="bp-pinlink" href={activeItem.imageLink} target="_blank" rel="noreferrer">
                    Source location <ArrowUpRight size={14} />
                  </a>
                ) : (
                  <span className="bp-pinlink bp-pinlink--muted">No source pin in guide</span>
                )}
                <span className="bp-coords">
                  {Math.abs(activeGroup.lat).toFixed(1)}°{activeGroup.lat >= 0 ? 'N' : 'S'} ·{' '}
                  {Math.abs(activeGroup.lng).toFixed(1)}°{activeGroup.lng >= 0 ? 'E' : 'W'}
                </span>
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="cmb-gallery">
        <div className="cmb-gallery-head">
          <div>
            <h3>{galleryTitle}</h3>
            <p>
              {filtered.length} of {items.length} clues in this cut. Click any card to open the full tip.
            </p>
          </div>
          <div className="signage-search cmb-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              autoComplete="off"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="signage-regions cmb-regions" role="group" aria-label="Filter by region">
          <button
            type="button"
            className={`filter-chip filter-chip--plain ${region === 'all' ? 'is-on' : ''}`}
            aria-pressed={region === 'all'}
            onClick={() => setRegion('all')}
          >
            Everywhere
          </button>
          {REGIONS.filter((r) => regionCounts[r] > 0).map((r) => (
            <button
              key={r}
              type="button"
              className={`filter-chip filter-chip--plain ${region === r ? 'is-on' : ''}`}
              aria-pressed={region === r}
              onClick={() => setRegion(r)}
            >
              {r}
              <span>{regionCounts[r]}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="poles-empty cmb-none">
            <h2>No clue matches that.</h2>
            <p>Try a broader region or clear the search.</p>
            <button
              type="button"
              className="btn btn-ink"
              onClick={() => {
                setQuery('');
                setRegion('all');
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="cmb-gallery-grid">
              {shown.map((item) => (
                <article key={item.id} className={`cmb-card ${item.id === activeItem?.id ? 'is-current' : ''}`}>
                  <button
                    type="button"
                    className="cmb-card-btn"
                    onClick={() => {
                      selectCountry(item.slug, item.id);
                      onOpen?.(item);
                    }}
                    aria-label={`Open ${item.country} ${panelLabel.toLowerCase()} clue and zoom the map to it`}
                  >
                    <span className="cmb-card-media">
                      <img src={item.image} alt="" loading="lazy" />
                    </span>
                    <span className="cmb-card-body">
                      <span className="cmb-card-meta">
                        <span className="cmb-card-code">{item.code}</span>
                        <span className="cmb-card-country">{item.country}</span>
                      </span>
                      <span className="cmb-card-excerpt">{excerptOf(item)}</span>
                      <span className="cmb-card-foot">
                        <span className="cmb-card-open">
                          Open the tell <ArrowUpRight size={14} />
                        </span>
                        <span className="cmb-card-cont">{item.continent}</span>
                      </span>
                    </span>
                  </button>
                </article>
              ))}
            </div>
            {visible < filtered.length && (
              <div className="load-more-row">
                <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + PAGE)}>
                  Show {Math.min(PAGE, filtered.length - visible)} more
                </button>
                <span className="mono load-more-count">
                  Showing {shown.length} of {filtered.length}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
