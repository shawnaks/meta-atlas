import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { Lightbox } from './SpecimenDrawer.jsx';
import { geoMatches } from '../lib/countryFocus.js';

const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];
const PAGE = 24;
// Attributive singular for copy ("352 stop sign photos", "1,096 crossing photos").
const ATTR_NOUN = {
  'Stop signs': 'stop sign',
  'Yield & give way': 'yield sign',
  Chevrons: 'chevron',
  Crossings: 'crossing',
  Warnings: 'warning-sign',
  'Speed limits': 'speed-limit',
  'Directional & towns': 'direction-sign',
  'Road numbering': 'road-number',
  'Traffic lights': 'traffic-light',
  'Street signs': 'street-sign',
  'Signposts & backs': 'signpost',
  'Bus & tram stops': 'bus & tram stop',
  'Other signs': 'sign',
};

/**
 * Full GeoHints photo wall for one sign type: every sign image GeoHints has
 * for the mapped subpage(s), grouped by country, with continent chips, country
 * picker, search, lightbox and load-more. Data is lazy-loaded on first open.
 */
export default function SignLibraryWall({ subs = [], label = 'signs', countryName = '' }) {
  const [lib, setLib] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [continent, setContinent] = useState('all');
  const [country, setCountry] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    let alive = true;
    import('../data/signLibrary.json')
      .then((m) => {
        if (alive) setLib(m.default || m);
      })
      .catch(() => {
        if (alive) setLoadFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const data = useMemo(() => {
    if (!lib) return null;
    const byCountry = new Map();
    const sourceLabels = [];
    for (const sub of subs) {
      const s = lib.subs?.[sub];
      if (!s) continue;
      sourceLabels.push(s.label);
      for (const c of s.countries) {
        let row = byCountry.get(c.country);
        if (!row) {
          row = { country: c.country, continent: c.continent || 'Other', images: [] };
          byCountry.set(c.country, row);
        }
        for (const im of c.images) row.images.push({ ...im, subLabel: s.label });
      }
    }
    const contIdx = (c) => {
      const i = CONTINENT_ORDER.indexOf(c);
      return i < 0 ? CONTINENT_ORDER.length : i;
    };
    const countries = [...byCountry.values()]
      .filter((c) => !countryName || geoMatches(countryName, c.country))
      .sort((a, b) => contIdx(a.continent) - contIdx(b.continent) || a.country.localeCompare(b.country));
    const imageCount = countries.reduce((n, c) => n + c.images.length, 0);
    const continents = [];
    for (const c of countries) {
      let row = continents.find((r) => r.id === c.continent);
      if (!row) {
        row = { id: c.continent, countries: 0, images: 0 };
        continents.push(row);
      }
      row.countries += 1;
      row.images += c.images.length;
    }
    return { countries, continents, imageCount, sourceLabels };
  }, [lib, subs, countryName]);

  const countryOptions = useMemo(() => {
    if (!data) return [];
    return data.countries.filter((c) => continent === 'all' || c.continent === continent);
  }, [data, continent]);

  useEffect(() => {
    setVisible(PAGE);
  }, [continent, country, query]);

  const pickContinent = (next) => {
    setContinent(next);
    if (country !== 'all') {
      const c = data?.countries.find((x) => x.country === country);
      if (!c || (next !== 'all' && c.continent !== next)) setCountry('all');
    }
  };

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const out = [];
    for (const c of data.countries) {
      if (continent !== 'all' && c.continent !== continent) continue;
      if (country !== 'all' && c.country !== country) continue;
      const countryHit = !q || c.country.toLowerCase().includes(q);
      for (const im of c.images) {
        if (!q || countryHit || (im.label || '').toLowerCase().includes(q) || im.subLabel.toLowerCase().includes(q)) {
          out.push({ ...im, country: c.country, continent: c.continent });
        }
      }
    }
    return out;
  }, [data, continent, country, query]);

  if (loadFailed) return null;

  const shown = filtered.slice(0, visible);
  const plural = label.toLowerCase();
  const attr = ATTR_NOUN[label] || plural;
  const hasFilters = continent !== 'all' || country !== 'all' || Boolean(query.trim());
  const clearFilters = () => {
    setContinent('all');
    setCountry('all');
    setQuery('');
  };

  return (
    <section className="signlib" aria-labelledby="signlib-title">
      <div className="signlib-head">
        <div>
          <p className="signlib-kicker mono">GeoHints sign library</p>
          <h3 id="signlib-title">All {plural} on GeoHints, in one place.</h3>
          {data && (
            <p className="signlib-copy">
              {data.imageCount.toLocaleString()} {attr} photos from {data.countries.length}{' '}
              {data.countries.length === 1 ? 'country' : 'countries'}
              {countryName ? ` matching ${countryName}` : ''}, grouped by country. Search a country, pick a continent, or
              open any photo to enlarge it.
            </p>
          )}
        </div>
        <div className="plate-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a country or label…"
            aria-label={`Search ${plural} photos`}
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear library search">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {!data ? (
        <p className="signlib-loading mono">Loading {plural} photos…</p>
      ) : (
        <>
          <div className="signlib-filters">
            <div className="signlib-continents" role="group" aria-label="Filter by continent">
              <button
                type="button"
                className={`filter-chip filter-chip--plain ${continent === 'all' ? 'is-on' : ''}`}
                aria-pressed={continent === 'all'}
                onClick={() => pickContinent('all')}
              >
                Everywhere
                <span>{data.countries.length}</span>
              </button>
              {data.continents.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className={`filter-chip filter-chip--plain ${continent === r.id ? 'is-on' : ''}`}
                  aria-pressed={continent === r.id}
                  onClick={() => pickContinent(r.id)}
                >
                  {r.id}
                  <span>{r.countries}</span>
                </button>
              ))}
            </div>
            <label className="signlib-select">
              <span className="mono">Country</span>
              <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Filter photos by country">
                <option value="all">Every country ({countryOptions.length})</option>
                {countryOptions.map((c) => (
                  <option key={c.country} value={c.country}>
                    {c.country} ({c.images.length})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="signlib-resultbar">
            <span className="signlib-result mono" aria-live="polite">
              {filtered.length.toLocaleString()} {filtered.length === 1 ? 'photo' : 'photos'}
              {hasFilters ? ` of ${data.imageCount.toLocaleString()}` : ''}
            </span>
            {hasFilters && (
              <button type="button" className="poles-clear" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="poles-empty signlib-empty">
              <h2>
                {countryName && data.imageCount === 0
                  ? `No ${plural} photos for ${countryName} on GeoHints.`
                  : `No ${plural} match that.`}
              </h2>
              <p>
                {countryName && data.imageCount === 0
                  ? 'Clear the country picker in the header to browse every country in this GeoHints photo wall.'
                  : 'Try a shorter search or clear the country and continent filters.'}
              </p>
              {!(countryName && data.imageCount === 0) && (
                <button type="button" className="btn btn-ink" onClick={clearFilters}>
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="signlib-grid">
                {shown.map((im, i) => (
                  <figure key={`${im.src}-${i}`} className="signlib-card">
                    <button
                      type="button"
                      className="signlib-imgbtn"
                      onClick={() =>
                        setLightbox({
                          image: im.src,
                          alt: `${im.country} ${attr}${im.label ? ` — ${im.label}` : ''}`,
                          country: im.country,
                          imageSource: im.subLabel || 'GeoHints',
                        })
                      }
                      aria-label={`Enlarge ${im.country} ${attr}${im.label ? ` — ${im.label}` : ''}`}
                    >
                      <img src={im.src} alt="" loading="lazy" decoding="async" />
                    </button>
                    <figcaption>
                      <span className="signlib-country">{im.country}</span>
                      {im.label && <span className="signlib-tag">{im.label}</span>}
                      {im.link && (
                        <a
                          className="signlib-link"
                          href={im.link}
                          target="_blank"
                          rel="noreferrer noopener"
                          aria-label={`Open ${im.country} source in Google Maps`}
                        >
                          Map <ArrowUpRight size={11} />
                        </a>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>

              {visible < filtered.length && (
                <div className="load-more-row">
                  <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + PAGE)}>
                    Show {Math.min(PAGE, filtered.length - visible)} more
                  </button>
                  <span className="mono load-more-count">
                    Showing {shown.length.toLocaleString()} of {filtered.length.toLocaleString()}
                  </span>
                </div>
              )}
            </>
          )}

          <p className="signlib-credit mono">
            Sign photos: GeoHints {data.sourceLabels.join(' + ')} sheet{data.sourceLabels.length > 1 ? 's' : ''}{' '}
            (geohints.com), stored locally. Counts describe the full library and do not change with the player level.
          </p>
        </>
      )}

      {lightbox && <Lightbox item={lightbox} onClose={() => setLightbox(null)} />}
    </section>
  );
}
