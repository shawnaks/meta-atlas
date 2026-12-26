import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Search, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import geohintsData from '../data/geohints.json';
import { GEOHINTS_SECTIONS, GEOHINTS_BY_ID } from '../data/geohintsIndex.js';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import { focusGuideFor, geoMatches } from '../lib/countryFocus.js';

const PAGE = 24;

const nCountries = (items) => new Set(items.map((i) => i.slug)).size;

const entryMatches = (e, focusTitle) => !focusTitle || geoMatches(focusTitle, e.title);

/** Atlas clone with every clue tab cut to one country, for GeoHints deep-dive stats. */
function scopeAtlas(atlas, country) {
  if (!country) return atlas;
  const f = (arr) => (arr || []).filter((i) => i.slug === country);
  const T = atlas.tabs;
  return {
    ...atlas,
    guides: atlas.guides.filter((g) => !g.isLocation || g.slug === country),
    tabs: {
      ...T,
      bollards: f(T.bollards),
      poles: f(T.poles),
      roadcraft: f(T.roadcraft),
      furniture: f(T.furniture),
      ground: f(T.ground),
      camera: f(T.camera),
      signage: { ...T.signage, signs: f(T.signage.signs), language: f(T.signage.language), plates: f(T.signage.plates) },
    },
  };
}

function focusEntryCount(lib, focusTitle) {
  if (!lib || !focusTitle) return 0;
  if (lib.groups) return lib.groups.reduce((n, g) => n + g.countries.filter((c) => geoMatches(focusTitle, c)).length, 0);
  if (lib.byCountry) return lib.byCountry.filter((e) => entryMatches(e, focusTitle)).length;
  return (lib.entries || []).filter((e) => entryMatches(e, focusTitle)).length;
}

function libraryCount(id, focusTitle = '') {
  const lib = geohintsData.sections[id];
  if (!lib) return '';
  if (focusTitle) {
    const n = focusEntryCount(lib, focusTitle);
    if (lib.groups || lib.byCountry) return `${n} ${n === 1 ? 'country' : 'countries'}`;
    return `${n} ${n === 1 ? 'entry' : 'entries'}`;
  }
  if (lib.entries) return `${lib.entries.length} entries`;
  if (lib.byCountry) return `${lib.byCountry.length} countries`;
  if (lib.groups) return `${lib.groups.reduce((sum, g) => sum + g.countries.length, 0)} countries`;
  return '';
}

/** [value, label] with a singular/plural label so focused counts of 1 read right. */
const pl = (n, one, many) => [n, n === 1 ? one : many];

/** Stats + sample thumbnails for sections covered in depth by Meta Atlas tabs. */
function diveData(id, atlas) {
  const T = atlas.tabs;
  const samplesOf = (items) => items.slice(0, 8).map((i) => ({ image: i.image, country: i.country }));
  switch (id) {
    case 'architecture': {
      const items = T.ground.filter((i) => i.theme === 'architecture');
      return {
        stats: [pl(items.length, 'architecture clue', 'architecture clues'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(items),
      };
    }
    case 'bollards': {
      const items = T.bollards;
      const starter = items.filter((i) => i.level === 1).slice(0, 8);
      const deep = items.filter((i) => i.level === 3).length;
      return {
        stats: [pl(items.length, 'bollard clue', 'bollard clues'), pl(nCountries(items), 'country', 'countries'), pl(deep, 'deep region cut', 'deep region cuts')],
        samples: samplesOf(starter.length ? starter : items),
      };
    }
    case 'cameraGens': {
      const items = T.camera;
      const gens = ['gen2', 'gen3', 'gen4', 'smallcam', 'lowcam'];
      const samples = gens.flatMap((g) => items.filter((i) => i.primaryStop === g).slice(0, 2)).slice(0, 8);
      return {
        stats: [pl(items.length, 'camera clue', 'camera clues'), pl(nCountries(items), 'country', 'countries'), pl(atlas.meta.tabs.camera.stops.length, 'camera tell', 'camera tells')],
        samples: samplesOf(samples),
      };
    }
    case 'countries': {
      const loc = atlas.guides.filter((g) => g.isLocation);
      const libs = atlas.guides.filter((g) => !g.isLocation).length;
      return {
        stats: [pl(loc.length, 'location guide', 'location guides'), pl(libs, 'library page', 'library pages')],
        samples: loc.filter((g) => g.heroImage).slice(0, 8).map((g) => ({ image: g.heroImage, country: g.title })),
      };
    }
    case 'drivingSide': {
      const left = atlas.guides.filter((g) => g.isLocation && g.drivesOn === 'left').length;
      const right = atlas.guides.filter((g) => g.isLocation && g.drivesOn === 'right').length;
      const samples = T.roadcraft.filter((i) => i.kinds.includes('line')).slice(0, 8);
      return {
        stats: [pl(left, 'left-hand guide', 'left-hand guides'), pl(right, 'right-hand guide', 'right-hand guides')],
        samples: samplesOf(samples),
      };
    }
    case 'licensePlates': {
      const items = T.signage.plates;
      const starter = items.filter((i) => i.level === 1).slice(0, 8);
      return {
        stats: [pl(items.length, 'plate clue', 'plate clues'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(starter.length ? starter : items),
      };
    }
    case 'lines': {
      const items = T.roadcraft.filter((i) => i.kinds.includes('line'));
      return {
        stats: [pl(items.length, 'road-line clue', 'road-line clues'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(items),
      };
    }
    case 'nature': {
      const veg = T.ground.filter((i) => i.theme === 'vegetation');
      const land = T.ground.filter((i) => i.theme === 'landscape');
      return {
        stats: [pl(veg.length, 'vegetation clue', 'vegetation clues'), pl(land.length, 'landscape clue', 'landscape clues'), pl(nCountries([...veg, ...land]), 'country', 'countries')],
        samples: samplesOf(veg),
      };
    }
    case 'sceneries': {
      const items = T.ground.filter((i) => i.theme === 'landscape');
      return {
        stats: [pl(items.length, 'landscape clue', 'landscape clues'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(items),
      };
    }
    case 'signs': {
      const items = T.signage.signs;
      const starter = items.filter((i) => i.level === 1).slice(0, 8);
      return {
        stats: [pl(items.length, 'road sign', 'road signs'), pl(new Set(items.map((i) => i.signType)).size, 'sign subtype', 'sign subtypes'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(starter.length ? starter : items),
      };
    }
    case 'utilityPoles': {
      const items = T.poles;
      const starter = items.filter((i) => i.level === 1).slice(0, 8);
      return {
        stats: [pl(items.length, 'pole clue', 'pole clues'), pl(nCountries(items), 'country', 'countries')],
        samples: samplesOf(starter.length ? starter : items),
      };
    }
    default:
      return { stats: [], samples: [] };
  }
}

function entryHay(entry) {
  const parts = [entry.title, entry.note || '', entry.group || '', ...(entry.tags || []), ...(entry.brands || [])];
  if (entry.currencies) for (const c of entry.currencies) parts.push(c.name, c.code, c.symbol, c.status, c.note || '');
  if (entry.languages) {
    for (const l of entry.languages) {
      parts.push(l.language);
      for (const s of l.suffixes) parts.push(s.short, s.full);
    }
  }
  return parts.join(' ').toLowerCase();
}

function DetailHeader({ section, stats = [], links = [], also = [] }) {
  return (
    <>
      <a className="geo-back" href="#geohints">
        <ArrowLeft size={15} /> All 26 sections
      </a>
      <header className="geo-detail-head">
        <figure className="geo-detail-cover">
          <img src={section.cover} alt="" />
        </figure>
        <div className="geo-detail-copy">
          <div className="geo-detail-pills">
            <span className={`geo-pill geo-pill--${section.kind}`}>
              {section.kind === 'dive' ? 'Meta Atlas deep-dive' : 'GeoHints library'}
            </span>
          </div>
          <h1>{section.title}</h1>
          <p className="geo-detail-blurb">{section.blurb}</p>
          {stats.length > 0 && (
            <ul className="geo-detail-stats" aria-label="Section summary">
              {stats.map(([value, label]) => (
                <li key={label}>
                  <b>{value}</b>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="geo-detail-links">
            {links.map((l) => (
              <a key={l.href + l.label} className="btn btn-ink btn-sm" href={l.href}>
                {l.label} <ArrowUpRight size={15} />
              </a>
            ))}
            {also.map((l) => (
              <a key={l.href + l.label} className="geo-link" href={l.href}>
                {l.label} <ArrowUpRight size={14} />
              </a>
            ))}
            <a
              className="geo-link geo-link--source"
              href={`https://geohints.com/meta/${section.geohintsPath || section.id}`}
              target="_blank"
              rel="noreferrer"
            >
              View on GeoHints <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </header>
    </>
  );
}

function GeoIndex({ atlas, level, country = '', onCountryChange }) {
  const diveCount = GEOHINTS_SECTIONS.filter((s) => s.kind === 'dive').length;
  const libCount = GEOHINTS_SECTIONS.length - diveCount;
  const focusTitle = focusGuideFor(atlas, country)?.title || '';
  const [q, setQ] = useState('');
  const scoped = useMemo(() => scopeAtlas(atlas, country), [atlas, country]);
  const diveCounts = useMemo(
    () => Object.fromEntries(GEOHINTS_SECTIONS.filter((s) => s.kind === 'dive').map((s) => [s.id, diveData(s.id, scoped)])),
    [scoped],
  );
  const needle = q.trim().toLowerCase();
  const visibleSections = needle
    ? GEOHINTS_SECTIONS.filter((s) => `${s.title} ${s.blurb}`.toLowerCase().includes(needle))
    : GEOHINTS_SECTIONS;
  return (
    <div className="geo-tab">
      <ChapterHead
        tabId="geohints"
        title="GeoHints"
        theme="dark"
        accent="#7fd1ae"
        deck={briefFor('geohints', level).deck}
        stats={[
          { value: GEOHINTS_SECTIONS.length, label: 'meta sections' },
          { value: diveCount, label: 'Meta Atlas dives' },
          { value: libCount, label: 'scraped GeoHints sheets' },
          { value: geohintsData.meta.entryCount.toLocaleString(), label: 'library entries' },
        ]}
      >
        <LevelBar level={level} note="Reference library - all 26 sections stay open at every level." />
      </ChapterHead>

      <FieldBrief tabId="geohints" level={level} atlas={atlas} />

      <section className="geo-section">
        <div className="shell">
          <div className="geo-index-head">
            <h2>Choose a meta section.</h2>
            <p>
              Eleven cards jump to Meta Atlas dives — our own tabs built from Plonk It. Fifteen open local copies of the
              GeoHints sheets, grouped by continent and searchable, with local images. Use the box below to find a sheet.
            </p>
          </div>

          <div className="geo-index-tools">
            <div className="signage-search geo-search">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Find a sheet — flags, post boxes, years, companies…"
                aria-label="Search GeoHints sections"
                autoComplete="off"
              />
              {q && (
                <button type="button" onClick={() => setQ('')} aria-label="Clear section search">
                  <X size={14} />
                </button>
              )}
            </div>
            <span className="geo-result mono" aria-live="polite">
              {visibleSections.length} of {GEOHINTS_SECTIONS.length} sections
            </span>
          </div>

          {focusTitle && (
            <div className="geo-focus-note">
              <p>
                <span className="mono">Country focus</span> GeoHints entries are cut to <strong>{focusTitle}</strong>, and
                Meta Atlas dives use this country’s clues. Sheets with no match open empty.
              </p>
              <button type="button" className="poles-clear" onClick={() => onCountryChange?.('')}>
                Show all countries <X size={13} />
              </button>
            </div>
          )}

          {visibleSections.length === 0 ? (
            <div className="poles-empty geo-empty">
              <h2>No GeoHints section matches “{q.trim()}”.</h2>
              <p>Try a shorter word like flags, plates, post or years.</p>
              <button type="button" className="btn btn-ink" onClick={() => setQ('')}>
                Show all 26 sections
              </button>
            </div>
          ) : (
            <div className="geo-grid">
              {visibleSections.map((s) => {
                const count =
                  s.kind === 'dive'
                    ? `${diveCounts[s.id].stats[0][0]} ${diveCounts[s.id].stats[0][1]}`
                    : libraryCount(s.id, focusTitle);
                return (
                  <a key={s.id} className={`geo-card geo-card--${s.kind}`} href={`#geohints/${s.id}`}>
                    <span className="geo-card-media">
                      <img src={s.cover} alt="" loading="lazy" />
                      <span className="geo-card-kind">{s.kind === 'dive' ? 'Meta Atlas dive' : 'GeoHints sheet'}</span>
                    </span>
                    <span className="geo-card-body">
                      <span className="geo-card-title">{s.title}</span>
                      <span className="geo-card-blurb">{s.blurb}</span>
                      <span className="geo-card-foot">
                        <span>{count}</span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>
          )}

          <p className="tab-credit">
            GeoHints sheet entries, text and imagery are scraped from{' '}
            <a href="https://geohints.com/" target="_blank" rel="noreferrer">geohints.com</a> and belong to its
            contributors. Meta Atlas dives summarize our own tabs, which are built from the Plonk It guide library. Both
            are study aids — check the source guides for the full, current version.
          </p>
        </div>
      </section>
    </div>
  );
}

function GeoSection({ section, atlas, country = '', onCountryChange }) {
  const lib = geohintsData.sections[section.id] || null;
  const focusTitle = focusGuideFor(atlas, country)?.title || '';
  const scopedAtlas = useMemo(() => scopeAtlas(atlas, country), [atlas, country]);
  const subcats = lib?.subcats || null;
  const [sub, setSub] = useState(subcats ? subcats[0].id : '');
  const [group, setGroup] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const [yearMode, setYearMode] = useState('byCountry');

  // A new country focus starts from a clean sheet: first subcategory, no search/group.
  useEffect(() => {
    setSub(subcats ? subcats[0].id : '');
    setGroup('all');
    setQuery('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country]);

  const rawEntries = useMemo(() => {
    if (!lib) return [];
    if (lib.layout === 'years') {
      if (focusTitle) return (lib.byCountry || []).filter((e) => entryMatches(e, focusTitle));
      return lib[yearMode] || [];
    }
    return (lib.entries || []).filter((e) => entryMatches(e, focusTitle));
  }, [lib, yearMode, focusTitle]);

  const snowMatches = useMemo(
    () =>
      (lib?.groups || []).map((g) => ({
        ...g,
        countries: focusTitle ? g.countries.filter((c) => geoMatches(focusTitle, c)) : g.countries,
      })),
    [lib, focusTitle],
  );

  const subEntries = useMemo(() => {
    if (!subcats || !sub) return rawEntries;
    return rawEntries.filter((e) => e.sub === sub);
  }, [rawEntries, subcats, sub]);

  const groupOptions = useMemo(() => {
    const counts = new Map();
    for (const e of subEntries) if (e.group) counts.set(e.group, (counts.get(e.group) || 0) + 1);
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  }, [subEntries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subEntries.filter((e) => {
      if (group !== 'all' && e.group !== group) return false;
      if (q && !entryHay(e).includes(q)) return false;
      return true;
    });
  }, [subEntries, group, query]);

  useEffect(() => {
    setVisible(PAGE);
  }, [sub, group, query, yearMode, focusTitle]);

  if (section.kind === 'dive') {
    const data = diveData(section.id, scopedAtlas);
    return (
      <div className="geo-tab">
        <section className="geo-section geo-detail">
          <div className="shell">
            <DetailHeader section={section} stats={data.stats} links={section.links || []} />
            <div className="geo-dive-body">
              <div className="geo-dive-note">
                <h2>Covered in depth in Meta Atlas.</h2>
                <p>
                  This GeoHints section maps onto one of our own field tabs, built from the Plonk It guide library and
                  cut by the clue you are staring at. Use the buttons above to jump in — the tab follows your player
                  level.
                </p>
              </div>
              {data.samples.length > 0 && (
                <div className="geo-samples">
                  {data.samples.map((s, idx) => (
                    <figure key={`${s.image}-${idx}`} className="geo-sample">
                      <img src={s.image} alt={`${s.country} specimen`} loading="lazy" />
                      <figcaption>{s.country}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
            </div>
            <p className="tab-credit">
              Sample specimens from the Meta Atlas cut of the Plonk It guides. The full GeoHints sheet for this section
              lives at{' '}
              <a href={`https://geohints.com/meta/${section.ghSlug || section.id}`} target="_blank" rel="noreferrer">
                geohints.com/meta/{section.ghSlug || section.id}
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    );
  }

  /* ---------- library section (scraped GeoHints) ---------- */
  const layout = lib.layout;
  const isSnow = layout === 'snow';
  const isYears = layout === 'years';
  const snowCount = snowMatches.reduce((n, g) => n + g.countries.length, 0);
  const focusEmpty = Boolean(focusTitle) && (isSnow ? snowCount === 0 : rawEntries.length === 0);
  const shown = filtered.slice(0, visible);
  const activeSub = subcats?.find((s) => s.id === sub);
  const stats = [];
  if (isSnow) stats.push([snowCount, snowCount === 1 ? 'country entry' : 'country entries']);
  else if (isYears) {
    stats.push([rawEntries.length, rawEntries.length === 1 ? 'country' : 'countries']);
    if (!focusTitle) stats.push([lib.byYear.length, 'coverage years']);
  } else {
    const entryNoun = rawEntries.length === 1 ? 'entry' : 'entries';
    stats.push([rawEntries.length, subcats ? `${entryNoun} across subcategories` : entryNoun]);
  }
  if (subcats) stats.push([subcats.length, subcats.length === 1 ? 'subcategory' : 'subcategories']);

  const snowQuery = query.trim().toLowerCase();

  return (
    <div className="geo-tab">
      <section className="geo-section geo-detail">
        <div className="shell">
          <DetailHeader section={section} stats={stats} also={section.also || []} />

          {focusEmpty ? (
            <div className="poles-empty geo-empty geo-focus-empty">
              <h2>The {section.title} sheet has no entries for {focusTitle}.</h2>
              <p>
                GeoHints’ scraped {section.title} sheet has nothing tagged {focusTitle}. Clear the country focus to see
                the whole sheet.
              </p>
              <button type="button" className="btn btn-ink" onClick={() => onCountryChange?.('')}>
                Show all countries
              </button>
            </div>
          ) : isSnow ? (
            <div className="geo-snow">
              <p className="geo-snow-intro">{lib.intro}</p>
              <div className="geo-tools geo-tools--plain">
                <div className="signage-search geo-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search snow countries…"
                    aria-label="Search snow countries"
                    autoComplete="off"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>
              <div className="geo-snow-groups">
                {snowMatches.map((g) => {
                  const countries = g.countries.filter((c) => !snowQuery || c.toLowerCase().includes(snowQuery));
                  return (
                    <article key={g.name} className="geo-entry geo-entry--text geo-snow-group">
                      <div className="geo-entry-top">
                        <h3>{g.name} snow</h3>
                        <span className="geo-entry-group">
                          {countries.length} {countries.length === 1 ? 'country' : 'countries'}
                        </span>
                      </div>
                      <div className="geo-chips">
                        {countries.map((c, ci) => (
                          <span key={`${c}-${ci}`}>{c}</span>
                        ))}
                        {countries.length === 0 && <span className="geo-muted">No country matches “{query.trim()}”.</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {subcats && (
                <div className="geo-subcats" role="group" aria-label="Subcategory">
                  {subcats.map((sc) => {
                    const count = rawEntries.filter((e) => e.sub === sc.id).length;
                    const on = sub === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        className={`geo-subcat ${on ? 'is-on' : ''}`}
                        aria-pressed={on}
                        onClick={() => {
                          if (sc.id === sub) return;
                          setSub(sc.id);
                          setGroup('all');
                          setQuery('');
                        }}
                      >
                        {sc.label}
                        <span>{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="geo-tools">
                {isYears && !focusTitle && (
                  <div className="geo-year-toggle" role="group" aria-label="Group coverage years">
                    <button
                      type="button"
                      className={`filter-chip filter-chip--plain ${yearMode === 'byCountry' ? 'is-on' : ''}`}
                      aria-pressed={yearMode === 'byCountry'}
                      onClick={() => setYearMode('byCountry')}
                    >
                      By country
                    </button>
                    <button
                      type="button"
                      className={`filter-chip filter-chip--plain ${yearMode === 'byYear' ? 'is-on' : ''}`}
                      aria-pressed={yearMode === 'byYear'}
                      onClick={() => setYearMode('byYear')}
                    >
                      By year
                    </button>
                  </div>
                )}
                <div className="signage-search geo-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Search ${section.title.toLowerCase()} or a country…`}
                    aria-label={`Search ${section.title}`}
                    autoComplete="off"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                      <X size={14} />
                    </button>
                  )}
                </div>
                <span className="geo-result mono" aria-live="polite">
                  {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
                  {activeSub ? ` · ${activeSub.label}` : ''}
                </span>
              </div>

              {!isYears && groupOptions.length > 1 && (
                <div className="geo-groups" role="group" aria-label="Filter by continent or group">
                  <button
                    type="button"
                    className={`filter-chip filter-chip--plain ${group === 'all' ? 'is-on' : ''}`}
                    aria-pressed={group === 'all'}
                    onClick={() => setGroup('all')}
                  >
                    Everywhere
                  </button>
                  {groupOptions.map((g) => (
                    <button
                      key={g.name}
                      type="button"
                      className={`filter-chip filter-chip--plain ${group === g.name ? 'is-on' : ''}`}
                      aria-pressed={group === g.name}
                      onClick={() => setGroup(g.name)}
                    >
                      {g.name}
                      <span>{g.count}</span>
                    </button>
                  ))}
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="poles-empty geo-empty">
                  <h2>Nothing in this sheet matches.</h2>
                  <p>Try a shorter search, a different continent, or another subcategory.</p>
                  <button
                    type="button"
                    className="btn btn-ink"
                    onClick={() => {
                      setQuery('');
                      setGroup('all');
                    }}
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <>
                  <div className={`geo-entries geo-entries--${layout}`}>
                    {shown.map((e, idx) => (
                      <GeoEntry key={e.id || `${layout}-${yearMode}-${e.title}-${idx}`} e={e} layout={layout} />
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
            </>
          )}

          <p className="tab-credit">
            Entries and imagery for this section are scraped from{' '}
            <a href={`https://geohints.com/meta/${section.geohintsPath || section.id}`} target="_blank" rel="noreferrer">
              GeoHints · {section.title}
            </a>{' '}
            and belong to its contributors. Images are stored locally for offline viewing; text is kept as published on
            GeoHints.
          </p>
        </div>
      </section>
    </div>
  );
}

function GeoEntry({ e, layout }) {
  const isImage = layout === 'image';
  const isCompanies = layout === 'companies';

  if (isImage || isCompanies) {
    return (
      <article className={`geo-entry geo-entry--img geo-entry--${layout}`}>
        <div className="geo-entry-media">
          {e.image ? (
            <img src={e.image} alt="" loading="lazy" />
          ) : (
            <span className="geo-entry-noimg">No image</span>
          )}
        </div>
        <div className="geo-entry-body">
          <div className="geo-entry-top">
            <h3>{e.title}</h3>
            {e.group && <span className="geo-entry-group">{e.group}</span>}
          </div>
          {e.note && <p className="geo-entry-note">{e.note}</p>}
          {isCompanies && e.brands?.length > 0 && (
            <p className="geo-brands" title={e.brands.join(', ')}>
              {e.brands.join(' · ')}
            </p>
          )}
          {!isCompanies && e.tags?.length > 0 && (
            <div className="geo-tags">
              {e.tags.map((t, ti) => (
                <span key={`${t}-${ti}`}>{t}</span>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  }

  if (layout === 'domains') {
    return (
      <article className="geo-entry geo-entry--text">
        <h3>{e.title}</h3>
        <div className="geo-domain-row">
          {e.tags.map((d, di) => (
            <span key={`${d}-${di}`} className="geo-domain">
              {d}
            </span>
          ))}
        </div>
      </article>
    );
  }

  if (layout === 'phone') {
    return (
      <article className="geo-entry geo-entry--text geo-entry--phone">
        <span className="geo-phone-code">{e.note || '—'}</span>
        <div>
          <h3>{e.title}</h3>
          {e.group && <span className="geo-entry-group">{e.group}</span>}
        </div>
      </article>
    );
  }

  if (layout === 'currencies') {
    return (
      <article className="geo-entry geo-entry--text">
        <h3>{e.title}</h3>
        <ul className="geo-currencies">
          {e.currencies.map((c, ci) => (
            <li key={`${c.name}-${c.code}-${ci}`}>
              <div className="geo-currency-head">
                <strong>{c.name}</strong>
                <span className="geo-code">{c.code}</span>
                {c.status && (
                  <span className={`geo-status ${c.status === 'official' ? 'is-official' : 'is-unofficial'}`}>{c.status}</span>
                )}
              </div>
              <div className="geo-currency-sub">
                <span className="geo-symbol">{c.symbol || '—'}</span>
                {c.note && <span>{c.note}</span>}
              </div>
            </li>
          ))}
        </ul>
      </article>
    );
  }

  if (layout === 'streetSuffix') {
    return (
      <article className="geo-entry geo-entry--text geo-entry--suffix">
        <h3>{e.title}</h3>
        {e.languages.map((lang, li) => (
          <div key={`${lang.language}-${li}`} className="geo-suffix-block">
            <p className="geo-suffix-lang">{lang.language}</p>
            <dl className="geo-suffix-list">
              {lang.suffixes.map((s, i) => (
                <div key={`${s.short}-${i}`}>
                  <dt>{s.short}</dt>
                  <dd>{s.full}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </article>
    );
  }

  // years (by country / by year)
  return (
    <article className="geo-entry geo-entry--text geo-entry--years">
      <h3>{e.title}</h3>
      <div className="geo-tags geo-tags--tight">
        {e.tags.map((t, ti) => (
          <span key={`${t}-${ti}`} className={t === 'nothing' ? 'is-muted' : ''}>
            {t}
          </span>
        ))}
      </div>
    </article>
  );
}

export default function GeoHints({ atlas = atlasData, level = 'intermediate', target = null, country = '', onCountryChange }) {
  const section = target && GEOHINTS_BY_ID[target] ? GEOHINTS_BY_ID[target] : null;
  if (!section) return <GeoIndex atlas={atlas} level={level} country={country} onCountryChange={onCountryChange} />;
  return <GeoSection key={section.id} section={section} atlas={atlas} country={country} onCountryChange={onCountryChange} />;
}
