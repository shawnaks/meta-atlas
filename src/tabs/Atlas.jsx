import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, Shuffle, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import WorldMap from '../components/WorldMap.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import { byLevel, levelInfo } from '../lib/levels.js';
import { buildFeatureToSlug } from '../lib/featureMap.js';
import { focusGuideFor, focusPool } from '../lib/countryFocus.js';

const CONTINENTS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

const CONTINENT_COLORS = {
  Africa: '#F26A1B',
  Asia: '#2D4BF5',
  Europe: '#101713',
  'North America': '#0F9B70',
  'South America': '#F2B705',
  Oceania: '#E14A2F',
  Antarctica: '#9FB3AB',
  Other: '#9FB3AB',
};

const CONTINENT_TEXT = {
  Asia: '#FFFFFF',
  Europe: '#C6F13C',
  'North America': '#101713',
};

const LIBRARY_NOTES = {
  'spillover-countries': 'Spill locations and limited-coverage countries that show up around the edges of other guides.',
  maps: 'Plonk It’s directory of recommended community-made maps, sorted by how they play.',
  'beginners-guide': 'The full beginner’s guide to GeoGuessr: mechanics, modes, clue types, practice and glossary.',
  'middle-earth': 'A special guide entry in the Plonk It library.',
};

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const PAGE = 24;

// Every clue family on a country sheet, in reading order.
const SHEET_FAMILIES = [
  { id: 'bollards', label: 'Bollards', pick: (T) => T.bollards },
  { id: 'poles', label: 'Poles', pick: (T) => T.poles },
  { id: 'signs', label: 'Road signs', pick: (T) => T.signage.signs },
  { id: 'language', label: 'Words & script', pick: (T) => T.signage.language },
  { id: 'plates', label: 'Licence plates', pick: (T) => T.signage.plates },
  { id: 'roadcraft', label: 'Roadcraft & furniture', pick: (T) => [...T.roadcraft, ...(T.furniture || [])] },
  { id: 'ground', label: 'Ground', pick: (T) => T.ground },
  { id: 'camera', label: 'Camera', pick: (T) => T.camera },
];

/** All clues a guide has in the level cut, grouped by clue family (deep cuts sorted first at Advanced). */
function sheetFor(atlas, slug, level) {
  if (!slug) return [];
  const T = atlas.tabs;
  const groups = [];
  for (const f of SHEET_FAMILIES) {
    const items = byLevel(focusPool(f.pick(T), slug), level);
    if (items.length) groups.push({ id: f.id, label: f.label, items });
  }
  return groups;
}

function excerptOf(text, max = 150) {
  const s = plain((text || []).join(' '));
  if (s.length <= max) return s;
  return `${s.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

export default function Atlas({
  atlas = atlasData,
  targetSlug = null,
  level = 'intermediate',
  country = '',
  onCountryChange,
}) {
  const guides = atlas.guides;
  const info = levelInfo(level);
  const focusedGuide = focusGuideFor(atlas, country);
  const locationGuides = useMemo(() => guides.filter((g) => g.isLocation), [guides]);
  const scopeGuides = useMemo(() => (focusedGuide ? [focusedGuide] : locationGuides), [focusedGuide, locationGuides]);
  const libraryGuides = useMemo(() => guides.filter((g) => !g.isLocation), [guides]);
  const guideBySlug = useMemo(() => new Map(guides.map((g) => [g.slug, g])), [guides]);

  const alphaGuides = useMemo(
    () => [...scopeGuides].sort((a, b) => a.title.localeCompare(b.title)),
    [scopeGuides],
  );

  const initialSlug = useMemo(() => {
    if (targetSlug && guideBySlug.get(targetSlug)?.isLocation) return targetSlug;
    if (focusedGuide) return focusedGuide.slug;
    return guideBySlug.has('france') && guideBySlug.get('france').isLocation ? 'france' : alphaGuides[0]?.slug;
  }, [targetSlug, guideBySlug, alphaGuides, focusedGuide]);

  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [focus, setFocus] = useState(() => {
    if (targetSlug) {
      const g = guideBySlug.get(targetSlug);
      if (g?.isLocation) return { lng: g.lng, lat: g.lat, featureId: g.featureId || null, nonce: 1 };
    }
    return focusedGuide
      ? { lng: focusedGuide.lng, lat: focusedGuide.lat, featureId: focusedGuide.featureId || null, nonce: 1 }
      : null;
  });
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState('all');
  const [sort, setSort] = useState('az');
  const [visible, setVisible] = useState(PAGE);
  const [drawerItem, setDrawerItem] = useState(null);
  const stageRef = useRef(null);

  const selected = guideBySlug.get(selectedSlug) || guideBySlug.get(initialSlug) || alphaGuides[0];

  // respond to deep links like #atlas/france
  useEffect(() => {
    if (!targetSlug) return;
    const g = guideBySlug.get(targetSlug);
    if (g?.isLocation) {
      setSelectedSlug(g.slug);
      setFocus({ lng: g.lng, lat: g.lat, featureId: g.featureId || null, nonce: Date.now() });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetSlug]);

  // Country focus pins the atlas to one guide and zooms the map to it.
  useEffect(() => {
    if (!focusedGuide) return;
    setSelectedSlug(focusedGuide.slug);
    setFocus({
      lng: focusedGuide.lng,
      lat: focusedGuide.lat,
      featureId: focusedGuide.featureId || null,
      nonce: `country-${focusedGuide.slug}-${Date.now()}`,
    });
    setQuery('');
    setContinent('all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const continentCounts = useMemo(() => {
    const counts = {};
    for (const c of CONTINENTS) counts[c] = scopeGuides.filter((g) => g.continent === c).length;
    return counts;
  }, [scopeGuides]);

  const featureToSlug = useMemo(() => buildFeatureToSlug(scopeGuides), [scopeGuides]);

  const fills = useMemo(() => {
    const f = {};
    for (const fid of Object.keys(featureToSlug)) {
      const slug = featureToSlug[fid];
      const g = guideBySlug.get(slug);
      if (!g) continue;
      f[fid] = selectedSlug && g.featureId === guideBySlug.get(selectedSlug)?.featureId ? '#C6F13C' : '#B9D6C5';
    }
    return f;
  }, [featureToSlug, guideBySlug, selectedSlug]);

  const pins = useMemo(
    () =>
      alphaGuides.map((g) => ({
        id: g.slug,
        lng: g.lng,
        lat: g.lat,
        label: g.title,
        meta: `${g.continent} · ${g.clueCount} clues · ${g.code}`,
        color: g.slug === selectedSlug ? '#101713' : CONTINENT_COLORS[g.continent] || '#101713',
        active: g.slug === selectedSlug,
      })),
    [alphaGuides, selectedSlug],
  );

  const sortedDirectory = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = scopeGuides.filter((g) => {
      if (continent !== 'all' && g.continent !== continent) return false;
      if (q) {
        const hay = `${g.title} ${g.code} ${g.continent} ${g.topTags.map((t) => t.label).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sort === 'az') list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'updated') list = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title));
    if (sort === 'clues') list = [...list].sort((a, b) => b.clueCount - a.clueCount || a.title.localeCompare(b.title));
    return list;
  }, [scopeGuides, query, continent, sort]);

  useEffect(() => {
    setVisible(PAGE);
  }, [query, continent, sort, country]);

  const selectGuide = (slug, { zoom = true, scroll = false } = {}) => {
    const g = guideBySlug.get(slug);
    if (!g?.isLocation) return;
    setSelectedSlug(slug);
    if (zoom) setFocus({ lng: g.lng, lat: g.lat, featureId: g.featureId || null, nonce: `${slug}-${Date.now()}-${Math.random()}` });
    if (scroll) stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug) selectGuide(slug);
  };

  const randomGuide = () => {
    const visibleList = sortedDirectory.length ? sortedDirectory : scopeGuides;
    const others = visibleList.filter((g) => g.slug !== selectedSlug);
    const pool = others.length ? others : visibleList;
    const g = pool[Math.floor(Math.random() * pool.length)];
    if (g) selectGuide(g.slug, { zoom: true, scroll: true });
  };

  const hasFilters = continent !== 'all' || Boolean(query.trim());
  const clearFilters = () => {
    setContinent('all');
    setQuery('');
  };

  const shownDir = sortedDirectory.slice(0, visible);
  const sheetGroups = useMemo(() => sheetFor(atlas, selected?.slug, level), [atlas, selected?.slug, level]);
  const sheetGroupsAll = useMemo(() => sheetFor(atlas, selected?.slug, 'advanced'), [atlas, selected?.slug]);
  const sheetCount = sheetGroups.reduce((n, g) => n + g.items.length, 0);
  const sheetAllCount = sheetGroupsAll.reduce((n, g) => n + g.items.length, 0);
  const heroSrc = selected?.heroImage || selected?.keyClues?.find((k) => k.image)?.image || null;
  const continentColor = CONTINENT_COLORS[selected?.continent] || CONTINENT_COLORS.Other;

  return (
    <div className="atlas-tab">
      <ChapterHead
        tabId="atlas"
        title="Country Atlas"
        theme="light"
        accent="var(--lime)"
        deck={
          focusedGuide
            ? `${focusedGuide.title} guide sheet only. Every tab is cut to this country; clear the country picker in the header to return to all ${locationGuides.length} guides.`
            : briefFor('atlas', level).deck
        }
        stats={[
          { value: scopeGuides.length, label: focusedGuide ? 'focused guide' : 'location guides' },
          ...(focusedGuide ? [] : [{ value: libraryGuides.length, label: 'library pages' }]),
          { value: scopeGuides.reduce((sum, g) => sum + g.clueCount, 0), label: 'clues indexed' },
        ]}
      >
        <LevelBar
          level={level}
          count={sheetCount}
          total={sheetAllCount}
          noun="clues in this guide"
          note={
            focusedGuide
              ? `${focusedGuide.title} focus — showing this guide only. Clear the country picker to browse all ${locationGuides.length} guides.`
              : `All ${locationGuides.length} guides stay browsable; each country sheet lists the clues in your level cut, grouped by clue family.`
          }
        />
      </ChapterHead>

      <FieldBrief tabId="atlas" level={level} atlas={atlas} />

      <section className="atlas-section">
        <div className="shell">
          <div className="atlas-stage" ref={stageRef}>
            <div className="atlas-mapcol">
              <div className="atlas-legendbar" aria-label="Continent colours">
                {CONTINENTS.filter((c) => continentCounts[c] > 0).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`atlas-legend-item ${continent === c ? 'is-on' : ''}`}
                    onClick={() => setContinent((cur) => (cur === c ? 'all' : c))}
                    title={`Filter the directory to ${c}`}
                  >
                    <i style={{ background: CONTINENT_COLORS[c] }} />
                    {c}
                    <span>{continentCounts[c]}</span>
                  </button>
                ))}
              </div>
              <WorldMap
                theme="light"
                pins={pins}
                fills={fills}
                onPinClick={(slug) => selectGuide(slug)}
                onCountryClick={handleCountryClick}
                focus={focus}
                ariaLabel="World map of Plonk It location guides; dots mark countries and regions with a guide"
                className="atlas-map"
              />
              <p className="atlas-map-foot">
                Lime is the country you are viewing; pale teal marks other countries with a guide. Dots add territories and
                small islands that share or lack a polygon. Click the map or a directory card to change the sheet; the map
                zooms in on the country you pick.
              </p>
            </div>

            <aside className="atlas-panel" aria-live="polite">
              <div className="atlas-hero">
                {heroSrc ? (
                  <img key={selected.slug} src={heroSrc} alt={`${selected.title} guide cover`} loading="lazy" />
                ) : (
                  <span className="img-placeholder" />
                )}
                <span className="atlas-hero-code" style={{ background: continentColor, color: CONTINENT_TEXT[selected.continent] || '#101713' }}>
                  {selected.code}
                </span>
                <span className="atlas-hero-cont">{selected.continent}</span>
              </div>

              <div className="atlas-panel-head">
                <h2>{selected.title}</h2>
                <p>
                  {sheetCount} clues in this cut · {selected.clueCount} on Plonk It · updated {selected.updatedLabel}
                  {selected.drivesOn ? ` · drives ${selected.drivesOn === 'left' ? 'on the left' : 'on the right'}` : ''}
                </p>
              </div>

              <div className="atlas-panel-scroll">
                {selected.topTags.length > 0 && (
                  <div className="atlas-tags">
                    {selected.topTags.map((t) => (
                      <span key={t.tag} className="atlas-tag">
                        {t.label} <i>{t.count}</i>
                      </span>
                    ))}
                  </div>
                )}

                <div className="atlas-keyclues-head">
                  <h3>Clue sheet</h3>
                  <span className="mono">
                    {sheetCount} of {sheetAllCount} clues · {info.label} cut
                  </span>
                </div>
                {sheetCount === 0 ? (
                  <p className="atlas-no-clues">
                    This guide has no clues in the {info.label} cut yet. Switch player level in the header, or open the
                    Plonk It guide for the full list.
                  </p>
                ) : (
                  <div className="atlas-sheet">
                    {sheetGroups.map((g) => (
                      <section key={g.id} className="atlas-sheet-group" aria-label={`${selected.title} ${g.label}`}>
                        <h4 className="atlas-sheet-label">
                          {g.label} <span>{g.items.length}</span>
                        </h4>
                        <div className="atlas-keyclues">
                          {g.items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              className="atlas-clue"
                              onClick={() => setDrawerItem(item)}
                              aria-label={`Open ${g.label.toLowerCase()} clue for ${selected.title}`}
                            >
                              <span className="atlas-clue-media">
                                {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span className="img-placeholder" />}
                              </span>
                              <span className="atlas-clue-copy">
                                {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                                <span className="atlas-clue-excerpt">{excerptOf(item.text, 170)}</span>
                                <span className="atlas-clue-open">
                                  Open clue <ArrowUpRight size={14} />
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}

                <div className="atlas-panel-foot">
                  <a className="btn btn-ink btn-sm" href={selected.sourceUrl} target="_blank" rel="noreferrer">
                    Open the full guide <ArrowUpRight size={16} />
                  </a>
                  {!focusedGuide && onCountryChange && (
                    <button
                      type="button"
                      className="btn btn-sm atlas-focus-btn"
                      onClick={() => onCountryChange(selected.slug)}
                    >
                      Focus on {selected.title}
                    </button>
                  )}
                  <span className="atlas-panel-note">All regional clues and resources live on Plonk It.</span>
                </div>
              </div>
            </aside>
          </div>

          <div className="atlas-directory">
            <div className="atlas-dir-head">
              <h2>{focusedGuide ? `${focusedGuide.title} guide` : 'All location guides'}</h2>
              <p>
                {focusedGuide
                  ? `Country focus is on — the atlas directory shows only this guide. Clear the country picker to browse all ${locationGuides.length}.`
                  : `${locationGuides.length} country and territory guides, grouped by the continent Plonk It assigns. Filter, search, or sort by what changed recently.`}
              </p>
            </div>

            {!focusedGuide && (
            <div className="atlas-toolbar">
              <div className="signage-search atlas-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search a country, code or clue type…"
                  aria-label="Search country guides"
                  autoComplete="off"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="atlas-continents" role="group" aria-label="Filter guides by continent">
                <button
                  type="button"
                  className={`filter-chip filter-chip--plain ${continent === 'all' ? 'is-on' : ''}`}
                  aria-pressed={continent === 'all'}
                  onClick={() => setContinent('all')}
                >
                  Everywhere
                </button>
                {CONTINENTS.filter((c) => continentCounts[c] > 0).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`filter-chip filter-chip--plain ${continent === c ? 'is-on' : ''}`}
                    aria-pressed={continent === c}
                    onClick={() => setContinent(c)}
                  >
                    {c}
                    <span>{continentCounts[c]}</span>
                  </button>
                ))}
              </div>

              <div className="atlas-toolbar-end">
                <label className="atlas-sort">
                  <span className="sr-only">Sort guides</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="az">A → Z</option>
                    <option value="updated">Recently updated</option>
                    <option value="clues">Most clues</option>
                  </select>
                </label>
                <button type="button" className="atlas-random" onClick={randomGuide}>
                  <Shuffle size={15} /> Surprise me
                </button>
              </div>
            </div>
            )}

            {!focusedGuide && hasFilters && (
              <div className="active-filters">
                {continent !== 'all' && (
                  <span className="active-filter">
                    {continent}
                    <button type="button" onClick={() => setContinent('all')} aria-label="Remove continent filter">
                      <X size={12} />
                    </button>
                  </span>
                )}
                {query.trim() && (
                  <span className="active-filter">
                    “{query.trim()}”
                    <button type="button" onClick={() => setQuery('')} aria-label="Remove search filter">
                      <X size={12} />
                    </button>
                  </span>
                )}
                <button type="button" className="poles-clear" onClick={clearFilters}>
                  Clear all
                </button>
                <span className="atlas-dir-count">
                  {sortedDirectory.length} of {locationGuides.length} guides
                </span>
              </div>
            )}

            {sortedDirectory.length === 0 ? (
              <div className="poles-empty atlas-empty">
                <h2>No guide matches that search.</h2>
                <p>Try a country name, a two-letter code, or one of the clue families like “bollards” or “poles”.</p>
                <button type="button" className="btn btn-ink" onClick={clearFilters}>
                  Reset the directory
                </button>
              </div>
            ) : (
              <>
                <div className="atlas-grid">
                  {shownDir.map((g) => (
                    <button
                      key={g.slug}
                      type="button"
                      className={`atlas-card ${g.slug === selectedSlug ? 'is-active' : ''}`}
                      onClick={() => selectGuide(g.slug, { zoom: true, scroll: true })}
                      aria-pressed={g.slug === selectedSlug}
                    >
                      <span
                        className="atlas-card-code"
                        style={{ background: CONTINENT_COLORS[g.continent] || CONTINENT_COLORS.Other, color: CONTINENT_TEXT[g.continent] || '#101713' }}
                      >
                        {g.code}
                      </span>
                      <span className="atlas-card-main">
                        <span className="atlas-card-name">{g.title}</span>
                        <span className="atlas-card-sub">
                          {g.clueCount} clues · {g.updatedLabel}
                        </span>
                      </span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </button>
                  ))}
                </div>
                {visible < sortedDirectory.length && (
                  <div className="load-more-row">
                    <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + PAGE)}>
                      Show {Math.min(PAGE, sortedDirectory.length - visible)} more
                    </button>
                    <span className="mono load-more-count">
                      Showing {shownDir.length} of {sortedDirectory.length}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {!focusedGuide && (
          <div className="atlas-library">
            <div className="atlas-library-head">
              <h2>Also in the guide library</h2>
              <p>Four pages from the Plonk It guide index that are not tied to one country.</p>
            </div>
            <div className="atlas-library-grid">
              {libraryGuides.map((g) => (
                <a key={g.slug} className="library-card" href={g.sourceUrl} target="_blank" rel="noreferrer">
                  <span className="library-card-top">
                    <span className="library-card-code">{g.code?.replace('XX-', '') || 'GUIDE'}</span>
                    <span className="library-card-meta">
                      {g.clueCount > 0 ? `${g.clueCount} clues` : 'Reference page'} · updated {g.updatedLabel}
                    </span>
                  </span>
                  <span className="library-card-title">{g.title}</span>
                  <span className="library-card-note">{LIBRARY_NOTES[g.slug] || 'A special page in the Plonk It guide library.'}</span>
                  <span className="library-card-link">
                    Open on Plonk It <ArrowUpRight size={15} />
                  </span>
                </a>
              ))}
            </div>
          </div>
          )}

          <p className="tab-credit">
            Country summaries, key clues and guide covers are drawn from Plonk It’s public {guides.length} guide pages.
            Open any source guide for the complete, current version; this atlas is a reading aid, not a replacement.
          </p>
        </div>
      </section>

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label="Clue" />
    </div>
  );
}
