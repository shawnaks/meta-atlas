import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import WorldMap from '../components/WorldMap.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import { byLevel } from '../lib/levels.js';
import { buildFeatureToSlug } from '../lib/featureMap.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

const THEMES = [
  {
    id: 'landscape',
    label: 'Landscape',
    color: '#5FD8AE',
    blurb: 'Terrain, climate, elevation, soil and the shape of the horizon. The broadest brush a country has.',
  },
  {
    id: 'architecture',
    label: 'Architecture',
    color: '#FF8A5C',
    blurb: 'Roofs, walls, materials, balconies and apartment blocks. What people build with, and how they build it.',
  },
  {
    id: 'vegetation',
    label: 'Vegetation',
    color: '#C6F13C',
    blurb: 'Trees, crops, flowers and roadside plants. Often the fastest way to tell two similar landscapes apart.',
  },
];
const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));
const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function excerptOf(item, max = 200) {
  const s = plain(item.text.join(' '));
  if (s.length <= max) return s;
  return `${s.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

const initialTheme = (t) => (THEMES.some((x) => x.id === t) ? t : 'all');

export default function Ground({ atlas = atlasData, level = 'intermediate', target = null, country = '' }) {
  const allItems = atlas.tabs.ground;
  const items = useMemo(() => byLevel(focusPool(allItems, country), level), [allItems, level, country]);
  const focusGuide = focusGuideFor(atlas, country);
  const countryCount = new Set(items.map((i) => i.slug)).size;

  const [theme, setTheme] = useState(() => initialTheme(target));
  const [region, setRegion] = useState('all');
  const [activeCountry, setActiveCountry] = useState(null);
  const [query, setQuery] = useState('');
  const [drawerItem, setDrawerItem] = useState(null);
  const [visible, setVisible] = useState(14);
  const [mapFocus, setMapFocus] = useState(null);
  const [mapReset, setMapReset] = useState(0);

  useEffect(() => {
    setVisible(14);
  }, [theme, region, activeCountry, query]);

  // Deep links like #ground/architecture, #ground/vegetation, #ground/landscape.
  useEffect(() => {
    if (target) setTheme(initialTheme(target));
  }, [target]);

  const themeCounts = useMemo(() => {
    const counts = { all: items.length };
    for (const t of THEMES) counts[t.id] = items.filter((i) => i.theme === t.id).length;
    return counts;
  }, [items]);

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const r of REGIONS) counts[r] = 0;
    for (const it of items) counts[it.continent] = (counts[it.continent] || 0) + 1;
    return counts;
  }, [items]);

  const baseFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (theme !== 'all' && it.theme !== theme) return false;
      if (region !== 'all' && it.continent !== region) return false;
      if (q) {
        const hay = `${it.country} ${it.code} ${it.theme} ${plain(it.text.join(' '))}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, theme, region, query]);

  const filtered = useMemo(
    () => baseFiltered.filter((it) => !activeCountry || it.slug === activeCountry),
    [baseFiltered, activeCountry],
  );

  const mapGroups = useMemo(() => {
    const map = new Map();
    for (const it of baseFiltered) {
      if (!map.has(it.slug)) {
        map.set(it.slug, {
          id: it.slug,
          label: it.country,
          code: it.code,
          lng: it.lng,
          lat: it.lat,
          theme: it.theme,
          count: 0,
        });
      }
      map.get(it.slug).count += 1;
    }
    return [...map.values()];
  }, [baseFiltered]);

  const pins = useMemo(
    () =>
      mapGroups.map((g) => ({
        id: g.id,
        lng: g.lng,
        lat: g.lat,
        label: g.label,
        meta: `${THEME_BY_ID[g.theme]?.label || g.theme} · ${g.count} ${g.count === 1 ? 'clue' : 'clues'}`,
        color: g.id === activeCountry ? '#F8F9F4' : THEME_BY_ID[g.theme]?.color,
        active: g.id === activeCountry,
      })),
    [mapGroups, activeCountry],
  );

  useEffect(() => {
    if (activeCountry && !mapGroups.some((g) => g.id === activeCountry)) {
      setActiveCountry(null);
      if (!country) {
        setMapFocus(null);
        setMapReset((n) => n + 1);
      }
    }
  }, [activeCountry, mapGroups, country]);

  // Country focus zooms the map to that country straight away.
  useEffect(() => {
    if (!country) return;
    const it = allItems.find((i) => i.slug === country);
    if (it) {
      setMapFocus({ lng: it.lng, lat: it.lat, featureId: it.featureId || null, nonce: `focus-${country}-${Date.now()}` });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const clearCountry = () => {
    setActiveCountry(null);
    setMapFocus(null);
    setMapReset((n) => n + 1);
  };

  // Clicking a pin or country zooms the map to that country so its tell sits
  // in regional context; click again or reset the map to return to the world.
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

  const featureToSlug = useMemo(
    () => buildFeatureToSlug(atlas.guides, new Set(mapGroups.map((g) => g.id))),
    [atlas.guides, mapGroups],
  );
  const fills = useMemo(() => {
    const f = {};
    for (const [fid, slug] of Object.entries(featureToSlug)) f[fid] = slug === activeCountry ? '#c6f13c' : '#243b30';
    return f;
  }, [featureToSlug, activeCountry]);
  const onCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug) toggleCountry(slug);
  };

  const changeTheme = (next) => {
    setTheme(next);
    if (activeCountry) clearCountry();
  };
  const changeRegion = (next) => {
    setRegion(next);
    if (activeCountry) clearCountry();
  };
  const changeQuery = (next) => {
    setQuery(next);
    if (activeCountry) clearCountry();
  };

  const hasFilters = theme !== 'all' || region !== 'all' || Boolean(activeCountry) || Boolean(query.trim());
  const clearAll = () => {
    setTheme('all');
    setRegion('all');
    setQuery('');
    if (activeCountry) clearCountry();
  };

  const isolated = activeCountry ? mapGroups.find((g) => g.id === activeCountry) : null;
  const shown = filtered.slice(0, visible);
  const activeBlurb =
    theme === 'all'
      ? 'Every ground clue is grouped into one of three families: landscape, architecture and vegetation. Pick a family, or tap a pin or shaded country on the map to isolate it.'
      : THEME_BY_ID[theme].blurb;

  return (
    <div className="ground-tab">
      <ChapterHead
        tabId="ground"
        title="Ground Truth"
        theme="light"
        accent="var(--green)"
        deck={briefFor('ground', level).deck}
        stats={[
          { value: items.length, label: 'ground clues' },
          { value: countryCount, label: countryCount === 1 ? 'country' : 'countries' },
          { value: themeCounts.landscape, label: 'landscapes' },
          { value: themeCounts.architecture, label: 'architecture' },
          { value: themeCounts.vegetation, label: 'vegetation' },
        ]}
      >
        <LevelBar level={level} count={items.length} total={allItems.length} noun="ground clues" />
      </ChapterHead>

      <FieldBrief tabId="ground" level={level} atlas={atlas} />

      <section className="ground-section">
        <div className="shell">
          <div className="ground-explorer">
            <div className="ground-controls">
              <h2>Start with the ground.</h2>
              <p className="ground-blurb">{activeBlurb}</p>

              <div className="ground-theme-list" role="group" aria-label="Filter by ground clue family">
                <button
                  type="button"
                  className={`ground-theme-btn ground-theme-btn--all ${theme === 'all' ? 'is-on' : ''}`}
                  aria-pressed={theme === 'all'}
                  onClick={() => changeTheme('all')}
                >
                  <span className="ground-swatch ground-swatch--all" aria-hidden="true" />
                  <span className="ground-theme-name">Every ground clue</span>
                  <span className="ground-theme-count">{themeCounts.all}</span>
                </button>
                {THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`ground-theme-btn ${theme === t.id ? 'is-on' : ''}`}
                    aria-pressed={theme === t.id}
                    onClick={() => changeTheme(t.id)}
                  >
                    <span className="ground-swatch" style={{ background: t.color }} aria-hidden="true" />
                    <span className="ground-theme-name">{t.label}</span>
                    <span className="ground-theme-count">{themeCounts[t.id]}</span>
                  </button>
                ))}
              </div>

              {!country && (
              <div className="ground-region-block">
                <p className="rail-label">Region</p>
                <div className="rail-chips rail-chips--region" role="group" aria-label="Filter by region">
                  <button
                    type="button"
                    className={`filter-chip filter-chip--plain ${region === 'all' ? 'is-on' : ''}`}
                    aria-pressed={region === 'all'}
                    onClick={() => changeRegion('all')}
                  >
                    Everywhere
                  </button>
                  {REGIONS.filter((r) => regionCounts[r] > 0).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`filter-chip filter-chip--plain ${region === r ? 'is-on' : ''}`}
                      aria-pressed={region === r}
                      onClick={() => changeRegion(r)}
                    >
                      {r}
                      <span>{regionCounts[r]}</span>
                    </button>
                  ))}
                </div>
              </div>
              )}
            </div>

            <div className="ground-mapcol">
              <div className="ground-map-head">
                <span className="mono">Ground map</span>
                <span className="mono">Tap a pin or shaded country</span>
              </div>
              <WorldMap
                theme="dark"
                pins={pins}
                fills={fills}
                onPinClick={toggleCountry}
                onCountryClick={onCountryClick}
                onBackgroundClick={() => {
                  if (activeCountry) clearCountry();
                }}
                focus={mapFocus}
                resetNonce={mapReset}
                ariaLabel="World map showing countries with landscape, architecture or vegetation clues; click a pin or shaded country to zoom in"
                className="ground-map"
                legend={
                  <div className="map-key">
                    {THEMES.map((t) => (
                      <span key={t.id}>
                        <i className="key-dot" style={{ background: t.color }} /> {t.label}
                      </span>
                    ))}
                  </div>
                }
              />
              <p className="ground-map-help">Drag to pan, scroll to zoom. Click a pin or shaded country to zoom in and isolate it; click it again or reset the map to return to the world.</p>
            </div>
          </div>

          <div className="ground-toolbar">
            <p className="poles-result" aria-live="polite">
              Showing <b>{filtered.length}</b> of {baseFiltered.length}{' '}
              {theme === 'all' ? 'ground clues' : `${THEME_BY_ID[theme].label.toLowerCase()} clues`}
              {theme !== 'all' && (
                <>
                  {' '}
                  · <span className="result-tag result-tag--ground">{THEME_BY_ID[theme].label}</span>
                </>
              )}
              {isolated && (
                <>
                  {' '}
                  · <span className="result-tag result-tag--country">{isolated.label}</span>
                </>
              )}
            </p>
            <div className="ground-tools">
              <div className="signage-search ground-search">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => changeQuery(e.target.value)}
                  placeholder="Search country or clue…"
                  aria-label="Search ground clues"
                  autoComplete="off"
                />
                {query && (
                  <button type="button" onClick={() => changeQuery('')} aria-label="Clear search">
                    <X size={14} />
                  </button>
                )}
              </div>
              {hasFilters && (
                <button type="button" className="poles-clear" onClick={clearAll}>
                  Clear filters <X size={13} />
                </button>
              )}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="poles-empty ground-empty">
              <h2>
                {country && items.length === 0
                  ? `No ground clues for ${focusGuide?.title || 'this country'} in this cut.`
                  : 'This patch of ground is empty.'}
              </h2>
              <p>
                {country && items.length === 0
                  ? 'Switch player level in the header to add more ground clues, or clear the country picker to see every landscape, rooftop and plant.'
                  : 'Try another clue family, a wider region, or clear the search to bring the whole board back.'}
              </p>
              {country && items.length === 0 ? null : (
                <button type="button" className="btn btn-ink" onClick={clearAll}>
                  Reset the board
                </button>
              )}
            </div>
          ) : (
            <div className={`ground-mosaic ${filtered.length === 1 ? 'is-single' : ''}`}>
              {shown.map((item, idx) => {
                const feature = idx % 7 === 0;
                const t = THEME_BY_ID[item.theme] || THEMES[0];
                return (
                  <article
                    key={item.id}
                    className={`ground-tile ground-tile--${item.theme} ${feature ? 'ground-tile--feature' : ''}`}
                  >
                    <button
                      type="button"
                      className="ground-tile-btn"
                      onClick={() => setDrawerItem(item)}
                      aria-label={`Open ${item.country} ${t.label.toLowerCase()} clue`}
                    >
                      <span className="ground-tile-media">
                        <img src={item.image} alt="" loading="lazy" />
                        <span className="ground-pill" style={{ background: t.color }}>
                          {t.label}
                        </span>
                      </span>
                      <span className="ground-tile-body">
                        <span className="ground-tile-meta">
                          <span className="ground-code">{item.code}</span>
                          <span className="ground-country">{item.country}</span>
                          {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                        </span>
                        <span className="ground-excerpt">{excerptOf(item, feature ? 250 : 168)}</span>
                        <span className="ground-tile-foot">
                          <span className="ground-open">
                            Open the tell <ArrowUpRight size={15} />
                          </span>
                          <span className="ground-cont">{item.continent}</span>
                        </span>
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}

          {visible < filtered.length && (
            <div className="load-more-row">
              <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + 14)}>
                Show {Math.min(14, filtered.length - visible)} more
              </button>
              <span className="mono load-more-count">
                Showing {shown.length} of {filtered.length}
              </span>
            </div>
          )}

          <p className="tab-credit">
            Ground clues from Plonk It’s public country guides, assigned to landscape, architecture or vegetation by
            their text. Photographs and captions belong to the original guide contributors.
          </p>
        </div>
      </section>

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label="Ground clue" />
    </div>
  );
}
