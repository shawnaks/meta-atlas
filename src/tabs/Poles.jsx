import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, Columns2, Search, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import RichText from '../components/RichText.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import WorldMap from '../components/WorldMap.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import { byLevel } from '../lib/levels.js';
import { buildFeatureToSlug } from '../lib/featureMap.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

const TRAITS = [
  { id: 'all', label: 'All poles' },
  { id: 'wood', label: 'Wood' },
  { id: 'concrete', label: 'Concrete' },
  { id: 'metal', label: 'Metal' },
  { id: 'tops', label: 'Pole tops' },
  { id: 'markings', label: 'Markings' },
];

const TRAIT_LABELS = {
  wood: 'Wood',
  concrete: 'Concrete',
  metal: 'Metal',
  tops: 'Pole top',
  markings: 'Markings',
};

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function excerptOf(item, max = 150) {
  const s = plain(item.text.join(' '));
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 90 ? lastSpace : max).replace(/[,.;:\s]+$/, '')}…`;
}

function CompareModal({ items, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="compare-overlay" onClick={onClose} role="presentation">
      <div
        className="compare-dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Compare pole specimens side by side"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="compare-head">
          <div>
            <h2>Side by side.</h2>
            <p>Two poles from two guides. Look for the difference the blur would hide.</p>
          </div>
          <button ref={closeRef} type="button" className="icon-btn compare-close" onClick={onClose} aria-label="Close comparison">
            <X size={22} strokeWidth={2.2} />
          </button>
        </header>
        <div className="compare-cols">
          {items.map((item) => (
            <article key={item.id} className="compare-col">
              <figure>
                <img src={item.image} alt={`${item.country} pole clue`} />
              </figure>
              <div className="compare-col-meta">
                <span className="compare-code">{item.code}</span>
                <h3>{item.country}</h3>
              </div>
              <div className="compare-traits">
                {item.traits
                  .filter((t) => t !== 'other')
                  .map((t) => (
                    <span key={t} className="trait-chip trait-chip--static">
                      {TRAIT_LABELS[t] || t}
                    </span>
                  ))}
              </div>
              <RichText text={item.text} />
              <div className="compare-links">
                <a href={`https://www.plonkit.net/${item.slug}`} target="_blank" rel="noreferrer">
                  Open {item.country} guide <ArrowUpRight size={15} />
                </a>
                {item.imageLink && item.imageLink !== '#' && (
                  <a href={item.imageLink} target="_blank" rel="noreferrer">
                    Source pin <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function Poles({ atlas = atlasData, level = 'intermediate', country = '' }) {
  const allItems = atlas.tabs.poles;
  const items = useMemo(() => byLevel(focusPool(allItems, country), level), [allItems, level, country]);
  const focusGuide = focusGuideFor(atlas, country);
  const countryCount = new Set(items.map((i) => i.slug)).size;

  const [activeTrait, setActiveTrait] = useState('all');
  const [activeRegion, setActiveRegion] = useState('all');
  const [activeCountry, setActiveCountry] = useState(null);
  const [query, setQuery] = useState('');
  const [drawerItem, setDrawerItem] = useState(null);
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [visible, setVisible] = useState(30);
  const [mapFocus, setMapFocus] = useState(null);
  const [mapReset, setMapReset] = useState(0);

  useEffect(() => {
    setVisible(30);
  }, [activeTrait, activeRegion, activeCountry, query]);

  // Country focus zooms the mini map to that country straight away.
  useEffect(() => {
    if (!country) return;
    const it = allItems.find((i) => i.slug === country);
    if (it) {
      setMapFocus({ lng: it.lng, lat: it.lat, featureId: it.featureId || null, nonce: `focus-${country}-${Date.now()}` });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const traitCounts = useMemo(() => {
    const counts = { all: items.length };
    for (const t of TRAITS.slice(1)) counts[t.id] = items.filter((i) => i.traits.includes(t.id)).length;
    return counts;
  }, [items]);

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const r of REGIONS) counts[r] = items.filter((i) => i.continent === r).length;
    return counts;
  }, [items]);

  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (activeTrait !== 'all' && !it.traits.includes(activeTrait)) return false;
      if (activeRegion !== 'all' && it.continent !== activeRegion) return false;
      if (q) {
        const hay = `${it.country} ${it.code} ${plain(it.text.join(' '))} ${it.traits.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeTrait, activeRegion, query]);

  const filtered = useMemo(
    () => baseFiltered.filter((it) => !activeCountry || it.slug === activeCountry),
    [baseFiltered, activeCountry],
  );

  const mapGroups = useMemo(() => {
    const map = new Map();
    for (const it of baseFiltered) {
      if (!map.has(it.slug)) {
        map.set(it.slug, { id: it.slug, label: it.country, code: it.code, lng: it.lng, lat: it.lat, count: 0 });
      }
      map.get(it.slug).count += 1;
    }
    return [...map.values()];
  }, [baseFiltered]);

  // if filters remove the isolated country, clear it
  useEffect(() => {
    if (activeCountry && !mapGroups.some((g) => g.id === activeCountry)) {
      setActiveCountry(null);
      if (!country) {
        setMapFocus(null);
        setMapReset((n) => n + 1);
      }
    }
  }, [activeCountry, mapGroups, country]);

  const pins = useMemo(
    () =>
      mapGroups.map((g) => ({
        id: g.id,
        lng: g.lng,
        lat: g.lat,
        label: g.label,
        meta: `${g.count} ${g.count === 1 ? 'clue' : 'clues'}`,
        active: g.id === activeCountry,
        color: g.id === activeCountry ? '#FF6B35' : undefined,
      })),
    [mapGroups, activeCountry],
  );

  const featureToSlug = useMemo(
    () => buildFeatureToSlug(atlas.guides, new Set(items.map((i) => i.slug))),
    [atlas.guides, items],
  );
  const fills = useMemo(() => {
    const f = {};
    for (const [fid, slug] of Object.entries(featureToSlug)) f[fid] = slug === activeCountry ? '#ff8f5f' : '#f3d2c0';
    return f;
  }, [featureToSlug, activeCountry]);

  const hasFilters = activeTrait !== 'all' || activeRegion !== 'all' || Boolean(activeCountry) || Boolean(query.trim());
  const isolated = activeCountry ? mapGroups.find((g) => g.id === activeCountry) : null;

  const clearCountry = () => {
    setActiveCountry(null);
    setMapFocus(null);
    setMapReset((n) => n + 1);
  };
  const changeTrait = (value) => {
    setActiveTrait(value);
    if (activeCountry) clearCountry();
  };
  const changeRegion = (value) => {
    setActiveRegion(value);
    if (activeCountry) clearCountry();
  };
  const changeQuery = (value) => {
    setQuery(value);
    if (activeCountry) clearCountry();
  };
  const clearAll = () => {
    setActiveTrait('all');
    setActiveRegion('all');
    setQuery('');
    if (activeCountry) clearCountry();
  };

  // Clicking a pin or country zooms the mini map to that country; clicking
  // again (or resetting the map) returns to the world view.
  const toggleCountry = (slug) => {
    if (!mapGroups.some((m) => m.id === slug)) return;
    if (activeCountry === slug) {
      clearCountry();
      return;
    }
    const it = items.find((i) => i.slug === slug);
    setActiveCountry(slug);
    if (it) {
      setMapFocus({
        lng: it.lng,
        lat: it.lat,
        featureId: it.featureId || null,
        nonce: `${slug}-${Date.now()}-${Math.random()}`,
      });
    }
  };
  const onCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug) toggleCountry(slug);
  };

  const toggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const compareItems = useMemo(
    () => compareIds.map((id) => items.find((i) => i.id === id)).filter(Boolean),
    [compareIds, items],
  );

  return (
    <div className={`poles-tab ${compareIds.length ? 'has-compare' : ''}`}>
      <ChapterHead
        tabId="poles"
        title="Poles"
        theme="light"
        accent="var(--orange)"
        deck={briefFor('poles', level).deck}
        stats={[
          { value: items.length, label: 'pole specimens' },
          { value: countryCount, label: countryCount === 1 ? 'country' : 'countries' },
          { value: traitCounts.tops, label: 'poletop clues' },
        ]}
      >
        <LevelBar level={level} count={items.length} total={allItems.length} noun="pole clues" />
      </ChapterHead>

      <FieldBrief tabId="poles" level={level} atlas={atlas} />

      <section className="poles-section">
        <div className="shell poles-layout">
          <aside className="poles-rail" aria-label="Filter poles">
            <div className="rail-block rail-map-block">
              <div className="rail-map-head">
                <span className="mono">Filter by map</span>
                <span className="mono rail-map-count">
                  {mapGroups.length} {mapGroups.length === 1 ? 'country' : 'countries'}
                </span>
              </div>
              <WorldMap
                theme="light"
                compact
                className="poles-minimap"
                pins={pins}
                fills={fills}
                onPinClick={toggleCountry}
                onCountryClick={onCountryClick}
                onBackgroundClick={() => {
                  if (activeCountry) clearCountry();
                }}
                focus={mapFocus}
                resetNonce={mapReset}
                ariaLabel="Map of countries with pole clues; click a dot or a shaded country to zoom in and isolate it"
              />
              <p className="rail-help">Click a dot or shaded country to zoom in and isolate it. Click it again or reset the map to return to the world.</p>
            </div>

            <div className="rail-block">
              <p className="rail-label">Material &amp; detail</p>
              <div className="rail-chips" role="group" aria-label="Filter by pole trait">
                {TRAITS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`filter-chip ${activeTrait === t.id ? 'is-on' : ''}`}
                    aria-pressed={activeTrait === t.id}
                    onClick={() => changeTrait(t.id)}
                  >
                    {t.label}
                    <span>{traitCounts[t.id] || 0}</span>
                  </button>
                ))}
              </div>
            </div>

            {!country && (
            <div className="rail-block">
              <p className="rail-label">Region</p>
              <div className="rail-chips rail-chips--region" role="group" aria-label="Filter by region">
                <button
                  type="button"
                  className={`filter-chip filter-chip--plain ${activeRegion === 'all' ? 'is-on' : ''}`}
                  aria-pressed={activeRegion === 'all'}
                  onClick={() => changeRegion('all')}
                >
                  Everywhere
                </button>
                {REGIONS.filter((r) => regionCounts[r] > 0).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`filter-chip filter-chip--plain ${activeRegion === r ? 'is-on' : ''}`}
                    aria-pressed={activeRegion === r}
                    onClick={() => changeRegion(r)}
                  >
                    {r}
                    <span>{regionCounts[r]}</span>
                  </button>
                ))}
              </div>
            </div>
            )}

            <div className="rail-block">
              <label className="rail-label" htmlFor="pole-search">
                Search the wall
              </label>
              <div className="poles-search">
                <Search size={15} aria-hidden="true" />
                <input
                  id="pole-search"
                  type="search"
                  value={query}
                  onChange={(e) => changeQuery(e.target.value)}
                  placeholder="Country, sticker, poletop…"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="rail-note">
              <Columns2 size={16} />
              <span>Hit Compare on any two cards to see them side by side.</span>
            </div>
          </aside>

          <div className="poles-main">
            <div className="poles-toolbar">
              <p className="poles-result" aria-live="polite">
                Showing <b>{filtered.length === 0 ? 0 : Math.min(visible, filtered.length)}</b> of {filtered.length} poles
                {activeTrait !== 'all' && (
                  <>
                    {' '}
                    · <span className="result-tag">{TRAITS.find((t) => t.id === activeTrait)?.label}</span>
                  </>
                )}
                {activeRegion !== 'all' && (
                  <>
                    {' '}
                    · <span className="result-tag">{activeRegion}</span>
                  </>
                )}
                {isolated && (
                  <>
                    {' '}
                    · <span className="result-tag result-tag--country">{isolated.label}</span>
                  </>
                )}
              </p>
              {hasFilters && (
                <button type="button" className="poles-clear" onClick={clearAll}>
                  Clear filters <X size={13} />
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="poles-empty">
                <h2>
                  {country && items.length === 0
                    ? `No pole clues for ${focusGuide?.title || 'this country'} in this cut.`
                    : 'No pole matches that yet.'}
                </h2>
                <p>
                  {country && items.length === 0
                    ? 'Switch player level in the header to add more pole clues, or clear the country picker to see every pole.'
                    : 'Try a broader region, a different material, or clear the search. The wall is widest with no filters.'}
                </p>
                {country && items.length === 0 ? null : (
                  <button type="button" className="btn btn-ink" onClick={clearAll}>
                    Reset the wall
                  </button>
                )}
              </div>
            ) : (
              <div className="pole-wall">
                {filtered.slice(0, visible).map((item) => {
                  const compared = compareIds.includes(item.id);
                  const traits = item.traits.filter((t) => t !== 'other');
                  return (
                    <article key={item.id} className={`pole-card ${compared ? 'is-compared' : ''}`}>
                      <button
                        type="button"
                        className="pole-card-main"
                        onClick={() => setDrawerItem(item)}
                        aria-label={`Open ${item.country} pole specimen`}
                      >
                        <span className="pole-thumb">
                          <img
                            src={item.image}
                            alt={`${item.country} pole clue`}
                            width={item.w || undefined}
                            height={item.h || undefined}
                            loading="lazy"
                          />
                        </span>
                        <span className="pole-info">
                          <span className="pole-meta">
                            <span className="pole-code">{item.code}</span>
                            <span className="pole-country">{item.country}</span>
                            {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                          </span>
                          {traits.length > 0 && (
                            <span className="pole-traits">
                              {traits.slice(0, 3).map((t) => (
                                <span key={t} className="trait-chip trait-chip--tiny">
                                  {TRAIT_LABELS[t] || t}
                                </span>
                              ))}
                            </span>
                          )}
                          <span className="pole-excerpt">{excerptOf(item)}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`pole-compare-btn ${compared ? 'is-on' : ''}`}
                        onClick={() => toggleCompare(item.id)}
                        aria-pressed={compared}
                        title={compared ? 'Remove from comparison' : 'Add to comparison'}
                      >
                        {compared ? <Check size={14} strokeWidth={2.4} /> : <Columns2 size={14} />}
                        <span>{compared ? 'Added' : 'Compare'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            {visible < filtered.length && (
              <div className="load-more-row">
                <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + 30)}>
                  Show {Math.min(30, filtered.length - visible)} more
                </button>
                <span className="mono load-more-count">
                  Showing {Math.min(visible, filtered.length)} of {filtered.length}
                </span>
              </div>
            )}

            <p className="tab-credit">
              Pole clues and imagery from Plonk It’s country guides. Material tags are reading aids drawn from each
              clue’s text, not official Plonk It categories.
            </p>
          </div>
        </div>
      </section>

      {compareIds.length > 0 && (
        <div className="compare-tray" role="region" aria-label="Compare poles">
          <div className="compare-tray-inner">
            <span className="compare-tray-title">
              Compare <i>{compareIds.length}/2</i>
            </span>
            <div className="compare-slots">
              {compareItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="compare-slot"
                  onClick={() => toggleCompare(item.id)}
                  aria-label={`Remove ${item.country} from comparison`}
                >
                  <img src={item.image} alt="" />
                  <span>{item.code}</span>
                  <X size={12} />
                </button>
              ))}
              {Array.from({ length: 2 - compareItems.length }).map((_, i) => (
                <span key={`empty-${i}`} className="compare-slot compare-slot--empty">
                  Pick one
                </span>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-lime btn-sm compare-go"
              disabled={compareItems.length < 2}
              onClick={() => setCompareOpen(true)}
            >
              <Columns2 size={16} /> Side by side
            </button>
            <button type="button" className="compare-clear" onClick={() => setCompareIds([])}>
              Clear
            </button>
          </div>
        </div>
      )}

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label="Pole clue" />
      {compareOpen && compareItems.length === 2 && <CompareModal items={compareItems} onClose={() => setCompareOpen(false)} />}
    </div>
  );
}
