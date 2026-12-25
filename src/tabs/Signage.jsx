import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, Shuffle, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import DichotomousKey from '../components/DichotomousKey.jsx';
import { DICHOTOMOUS_KEYS } from '../data/dichotomousKeys.js';
import { byLevel } from '../lib/levels.js';
import { SIGN_TYPES, SIGN_TYPE_LABELS } from '../lib/signTypes.js';

const TYPES = [
  {
    id: 'signs',
    label: 'Road signs',
    short: 'Signs',
    copy: 'Route shields, chevrons, striped signposts and the backs of signs: the shape-and-colour system of a country. Narrow it further by sign type below.',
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

const SIGN_FILTERS = [{ id: 'all', label: 'All signs' }, ...SIGN_TYPES];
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

const initialType = (t) => (['signs', 'language', 'plates'].includes(t) ? t : 'signs');

export default function Signage({ atlas = atlasData, level = 'intermediate', target = null }) {
  const data = atlas.tabs.signage;
  const meta = atlas.meta.tabs.signage;
  const [type, setType] = useState(() => initialType(target));
  const [signType, setSignType] = useState('all');
  const [region, setRegion] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const [drawerItem, setDrawerItem] = useState(null);

  const pools = useMemo(
    () => ({
      signs: byLevel(data.signs, level),
      language: byLevel(data.language, level),
      plates: byLevel(data.plates, level),
    }),
    [data, level],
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
  const typeItems = pools[type] || [];

  const regionCounts = useMemo(() => {
    const counts = {};
    for (const r of REGIONS) counts[r] = typeItems.filter((i) => i.continent === r).length;
    return counts;
  }, [typeItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return typeItems.filter((it) => {
      if (type === 'signs' && signType !== 'all' && it.signType !== signType) return false;
      if (region !== 'all' && it.continent !== region) return false;
      if (q) {
        const sub = type === 'signs' ? SIGN_TYPE_LABELS[it.signType] || '' : '';
        const hay = `${it.country} ${it.code} ${sub} ${plain(it.text.join(' '))}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [typeItems, type, signType, region, query]);

  useEffect(() => {
    setVisible(PAGE);
  }, [type, signType, region, query, level]);

  // Subtype chips belong to road signs only; reset them when leaving or changing level.
  useEffect(() => {
    setSignType('all');
  }, [type, level]);

  // Deep links like #signage/plates or #signage/language.
  useEffect(() => {
    if (target) setType(initialType(target));
  }, [target]);

  const changeType = (next) => {
    if (next === type) return;
    setType(next);
    if (region !== 'all' && !(pools[next] || []).some((i) => i.continent === region)) setRegion('all');
  };

  const subtypeOn = type === 'signs' && signType !== 'all';
  const hasFilters = region !== 'all' || Boolean(query.trim()) || subtypeOn;
  const clearFilters = () => {
    setRegion('all');
    setQuery('');
    setSignType('all');
  };
  const randomTell = () => {
    if (!filtered.length) return;
    setDrawerItem(filtered[Math.floor(Math.random() * filtered.length)]);
  };
  const shown = filtered.slice(0, visible);

  return (
    <div className="signage-tab">
      <ChapterHead
        tabId="signage"
        title="Signage"
        theme="blue"
        accent="var(--lime)"
        deck={
          <>
            Signs, plates and the words printed on them. A country’s whole graphic identity, reduced to a border colour, a
            font, a strip of blue, or one very specific word for street.
          </>
        }
        stats={[
          { value: levelTotal, label: 'signage specimens' },
          { value: levelCountries, label: 'countries' },
          { value: pools.signs.length, label: 'road signs' },
          { value: pools.language.length, label: 'word clues' },
          { value: pools.plates.length, label: 'plates' },
        ]}
      >
        <LevelBar level={level} count={levelTotal} total={meta.total} noun="signage specimens" />
      </ChapterHead>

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
            <div className="sign-subtypes" role="group" aria-label="Filter road signs by sign type">
              <span className="sign-subtypes-label mono">Sign type</span>
              <div className="sign-subtypes-row">
                {SIGN_FILTERS.map((s) => {
                  const count = s.id === 'all' ? pools.signs.length : signTypeCounts[s.id] || 0;
                  const on = signType === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      className={`filter-chip filter-chip--plain sign-subtype ${on ? 'is-on' : ''}`}
                      aria-pressed={on}
                      disabled={count === 0}
                      onClick={() => setSignType(s.id)}
                    >
                      {s.label}
                      <span>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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

          {type === 'plates' && <DichotomousKey def={DICHOTOMOUS_KEYS.plates} accent="var(--blue)" />}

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
              {subtypeOn && (
                <span className="active-filter">
                  {SIGN_TYPE_LABELS[signType]}
                  <button type="button" onClick={() => setSignType('all')} aria-label="Remove sign type filter">
                    <X size={12} />
                  </button>
                </span>
              )}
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
              <h2>Nothing on this shelf matches.</h2>
              <p>Try a different sign type, a wider region, a shorter search, or flick over to another signage type.</p>
              <button type="button" className="btn btn-ink" onClick={clearFilters}>
                Reset filters
              </button>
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

          <p className="tab-credit">
            Sign, language and plate clues from Plonk It’s public country guides. Open any specimen to see the full tip
            and its source location.
          </p>
        </div>
      </section>

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label={activeType.drawerLabel} />
    </div>
  );
}
