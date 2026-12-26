import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Search, Shuffle, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import ClueMapBoard from '../components/ClueMapBoard.jsx';
import SignLibraryWall from '../components/SignLibraryWall.jsx';
import PlateFinder from '../components/PlateFinder.jsx';
import { byLevel } from '../lib/levels.js';
import { SIGN_TYPES, SIGN_TYPE_IDS, SIGN_TYPE_BY_ID, SIGN_TYPE_LABELS } from '../lib/signTypes.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

const TYPES = [
  {
    id: 'signs',
    label: 'Road signs',
    short: 'Signs',
    copy: 'Stops, chevrons, crossings, street signs, road numbering, traffic lights, bus stops and sign backs: the shape-and-colour system of a country. Open a sign type for its photo-pin map, Plonk It clues and the full GeoHints photo wall for that type.',
    drawerLabel: 'Sign clue',
  },
  {
    id: 'language',
    label: 'Words & script',
    short: 'Words',
    copy: 'Scripts, diacritics, suffixes and the single word for “street” that gives a country away.',
    drawerLabel: 'Language clue',
  },
  {
    id: 'plates',
    label: 'Licence plates',
    short: 'Plates',
    copy: 'Colour, shape, strips and the fonts that somehow survive the blur.',
    drawerLabel: 'Plate clue',
  },
];

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];
const PAGE = 12;

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function excerptOf(item) {
  const s = plain(item.text.join(' '));
  return s.length > 210 ? `${s.slice(0, 210).replace(/\s+\S*$/, '')}…` : s;
}

function parseSignageTarget(target) {
  const [shelf, sub] = String(target || '').split('/');
  const validShelf = ['signs', 'language', 'plates'].includes(shelf) ? shelf : null;
  return { shelf: validShelf, sub: validShelf === 'signs' && SIGN_TYPE_IDS.includes(sub) ? sub : null };
}

function SignTypeNav({ counts, total, activeSub }) {
  return (
    <nav className="sign-subnav" aria-label="Sign types">
      <a
        href="#signage/signs"
        className={`filter-chip filter-chip--plain sign-subtype ${!activeSub ? 'is-on' : ''}`}
        aria-current={!activeSub ? 'page' : undefined}
      >
        All signs
        <span>{total}</span>
      </a>
      {SIGN_TYPES.map((t) => {
        const count = counts[t.id] || 0;
        if (count === 0) {
          // Nothing in this cut yet: show it as locked instead of a dead link.
          return (
            <span
              key={t.id}
              className="filter-chip filter-chip--plain sign-subtype is-empty"
              aria-disabled="true"
              title="No clues of this type in your cut yet — switch Player level to open it"
            >
              {t.label}
              <span>{count}</span>
            </span>
          );
        }
        const on = activeSub === t.id;
        return (
          <a
            key={t.id}
            href={`#signage/signs/${t.id}`}
            className={`filter-chip filter-chip--plain sign-subtype ${on ? 'is-on' : ''}`}
            aria-current={on ? 'page' : undefined}
          >
            {t.label}
            <span>{count}</span>
          </a>
        );
      })}
    </nav>
  );
}

export default function Signage({ atlas = atlasData, level = 'intermediate', target = null, country = '' }) {
  const data = atlas.tabs.signage;
  const meta = atlas.meta.tabs.signage;
  const focusTitle = focusGuideFor(atlas, country)?.title || '';
  const initial = parseSignageTarget(target);

  const [type, setType] = useState(initial.shelf || 'signs');
  const [signSub, setSignSub] = useState(initial.sub);
  const [region, setRegion] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const [drawerItem, setDrawerItem] = useState(null);

  // A new country focus resets the search + region so the focused shelf is never hidden by old filters.
  useEffect(() => {
    setRegion('all');
    setQuery('');
  }, [country]);

  const pools = useMemo(
    () => ({
      signs: byLevel(focusPool(data.signs, country), level),
      language: byLevel(focusPool(data.language, country), level),
      plates: byLevel(focusPool(data.plates, country), level),
    }),
    [data, level, country],
  );

  const levelTotal = pools.signs.length + pools.language.length + pools.plates.length;
  const levelCountries = useMemo(
    () => new Set([...pools.signs, ...pools.language, ...pools.plates].map((i) => i.slug)).size,
    [pools],
  );

  const signTypeCounts = useMemo(() => {
    const counts = {};
    for (const it of pools.signs) counts[it.signType] = (counts[it.signType] || 0) + 1;
    return counts;
  }, [pools]);

  const activeType = TYPES.find((t) => t.id === type) || TYPES[0];
  const activeSub = type === 'signs' && signSub ? SIGN_TYPE_BY_ID[signSub] : null;
  const typeItems = pools[type] || [];

  // Hash deep links: #signage/plates, #signage/language, #signage/signs, #signage/signs/<type>.
  useEffect(() => {
    const p = parseSignageTarget(target);
    if (p.shelf) {
      setType(p.shelf);
      setSignSub(p.sub);
    } else if (target == null) {
      setType('signs');
      setSignSub(null);
    }
  }, [target]);

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const r of REGIONS) counts[r] = typeItems.filter((i) => i.continent === r).length;
    return counts;
  }, [typeItems]);

  const filtered = useMemo(() => {
    if (activeSub) return [];
    const q = query.trim().toLowerCase();
    return typeItems.filter((it) => {
      if (region !== 'all' && it.continent !== region) return false;
      if (q) {
        const sub = type === 'signs' ? SIGN_TYPE_LABELS[it.signType] || '' : '';
        const hay = `${it.country} ${it.code} ${sub} ${plain(it.text.join(' '))}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [typeItems, type, activeSub, region, query]);

  useEffect(() => {
    setVisible(PAGE);
  }, [type, signSub, region, query, level]);

  const changeType = (next) => {
    if (next === type && !signSub) return;
    setType(next);
    setSignSub(null);
    if (region !== 'all' && !(pools[next] || []).some((i) => i.continent === region)) setRegion('all');
    // Keep the URL truthful when leaving a sign-type subpage or switching shelves.
    try {
      window.history.replaceState(null, '', `#signage/${next}`);
    } catch {
      /* ignore */
    }
  };

  const hasFilters = region !== 'all' || Boolean(query.trim());
  const clearFilters = () => {
    setRegion('all');
    setQuery('');
  };
  const randomTell = () => {
    if (!filtered.length) return;
    setDrawerItem(filtered[Math.floor(Math.random() * filtered.length)]);
  };
  const shown = filtered.slice(0, visible);

  const subItems = activeSub ? pools.signs.filter((i) => i.signType === activeSub.id) : [];
  const subCountries = new Set(subItems.map((i) => i.slug)).size;

  return (
    <div className="signage-tab">
      <ChapterHead
        tabId="signage"
        title="Signage"
        theme="blue"
        accent="var(--lime)"
        deck={briefFor('signage', level).deck}
        stats={[
          { value: levelTotal, label: 'signage specimens' },
          { value: levelCountries, label: levelCountries === 1 ? 'country' : 'countries' },
          { value: pools.signs.length, label: 'road signs' },
          { value: pools.language.length, label: 'word clues' },
          { value: pools.plates.length, label: 'plates' },
        ]}
      >
        <LevelBar level={level} count={levelTotal} total={meta.total} noun="signage specimens" />
      </ChapterHead>

      <FieldBrief tabId="signage" level={level} atlas={atlas} />

      <section className="signage-section">
        <div className="shell">
          <div className="type-tabs" role="group" aria-label="Signage type">
            {TYPES.map((t) => {
              const on = t.id === type;
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`type-tab ${on ? 'is-on' : ''}`}
                  aria-pressed={on}
                  onClick={() => changeType(t.id)}
                >
                  <span className="type-tab-label">{t.label}</span>
                  <span className="type-tab-count">{pools[t.id]?.length || 0}</span>
                </button>
              );
            })}
          </div>

          {type === 'signs' && (
            <SignTypeNav counts={signTypeCounts} total={pools.signs.length} activeSub={signSub} />
          )}

          {activeSub ? (
            <>
              <header className="stype-head">
                <div>
                  <a className="stype-back" href="#signage/signs">
                    <ArrowLeft size={15} /> All road signs
                  </a>
                  <h2>{activeSub.label}</h2>
                  <p className="stype-blurb">{activeSub.blurb}</p>
                  <p className="stype-meta mono">
                    {subItems.length} {subItems.length === 1 ? 'clue' : 'clues'} <span>/</span> {subCountries}{' '}
                    {subCountries === 1 ? 'country' : 'countries'} in the {level} cut
                  </p>
                </div>
              </header>

              <ClueMapBoard
                key={activeSub.id}
                items={subItems}
                guides={atlas.guides}
                mapLabel={`${activeSub.label} map`}
                mapAria={`World map of countries with ${activeSub.label.toLowerCase()} clues; photo pins show actual sign images`}
                panelLabel={activeSub.label}
                galleryTitle={`All ${activeSub.label.toLowerCase()} clues`}
                searchPlaceholder={`Search ${activeSub.label.toLowerCase()}…`}
                emptyTitle={`No ${activeSub.label.toLowerCase()} in this cut`}
                emptyBody="Switch player level in the header to add more clues, or choose another sign type above."
                onOpen={setDrawerItem}
              />

              <SignLibraryWall
                key={`signlib-${activeSub.id}`}
                subs={activeSub.gh || []}
                label={activeSub.label}
                countryName={focusTitle}
              />
            </>
          ) : (
            <>
              <div className="signage-intro-row">
                <p className="signage-copy">{activeType.copy}</p>
                <div className="signage-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Search ${activeType.short.toLowerCase()} or countries…`}
                    aria-label="Search signage specimens"
                    autoComplete="off"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              {type === 'plates' && (
                <PlateFinder atlas={atlas} level={level} onOpen={setDrawerItem} countryName={focusTitle} />
              )}

              <div className="signage-filters">
                <div className="signage-regions" role="group" aria-label="Filter by region">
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
                <div className="signage-tools">
                  <span className="signage-result" aria-live="polite">
                    {filtered.length} {filtered.length === 1 ? 'specimen' : 'specimens'}
                  </span>
                  <button type="button" className="signage-random" onClick={randomTell} disabled={!filtered.length}>
                    <Shuffle size={15} /> Surprise me
                  </button>
                </div>
              </div>

              {hasFilters && (
                <div className="active-filters">
                  {region !== 'all' && (
                    <span className="active-filter">
                      {region}
                      <button type="button" onClick={() => setRegion('all')} aria-label="Remove region filter">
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
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="poles-empty signage-empty">
                  <h2>
                    {country && typeItems.length === 0
                      ? `No ${activeType.label.toLowerCase()} clues for ${focusTitle || 'this country'} in this cut.`
                      : 'Nothing on this shelf matches.'}
                  </h2>
                  <p>
                    {country && typeItems.length === 0
                      ? `Switch player level in the header to add more ${activeType.short.toLowerCase()} clues, or clear the country picker to see every shelf.`
                      : 'Try a wider region, a shorter search, or flick over to another signage type.'}
                  </p>
                  {!(country && typeItems.length === 0) && (
                    <button type="button" className="btn btn-ink" onClick={clearFilters}>
                      Reset filters
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="sign-grid">
                    {shown.map((item, idx) => (
                      <article key={item.id} className={`sign-card ${idx === 0 ? 'sign-card--lead' : ''}`}>
                        <button
                          type="button"
                          className="sign-card-btn"
                          onClick={() => setDrawerItem(item)}
                          aria-label={`Open ${item.country} ${activeType.drawerLabel.toLowerCase()}`}
                        >
                          <span className="sign-card-media">
                            <img src={item.image} alt="" loading="lazy" />
                          </span>
                          <span className="sign-card-body">
                            <span className="sign-card-meta">
                              <span className="sign-code">{item.code}</span>
                              <span className="sign-country">{item.country}</span>
                              {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                            </span>
                            <span className="sign-card-excerpt">{excerptOf(item)}</span>
                            <span className="sign-card-foot">
                              <span className="sign-open">
                                Read the tell <ArrowUpRight size={15} />
                              </span>
                              <span className="sign-continent">
                                {SIGN_TYPE_LABELS[item.signType] && type === 'signs'
                                  ? `${SIGN_TYPE_LABELS[item.signType]} · ${item.continent}`
                                  : item.continent}
                              </span>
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
            </>
          )}

          <p className="tab-credit">
            Sign, language and plate clues from Plonk It’s public country guides. Open any specimen to see the full tip
            and its source location. Sign-type subpages also show the GeoHints sign photo library for that type
            (geohints.com), stored locally.
          </p>
        </div>
      </section>

      <SpecimenDrawer
        item={drawerItem}
        onClose={() => setDrawerItem(null)}
        label={activeSub ? `${activeSub.label} clue` : activeType.drawerLabel}
      />
    </div>
  );
}
