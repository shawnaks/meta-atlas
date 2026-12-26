import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import geohintsData from '../data/geohints.json';
import { PLATE_FAMILIES, PLATE_KEY, plateFamilyId } from '../data/plateFamilies.js';
import DichotomousKey from './DichotomousKey.jsx';
import { geoMatches } from '../lib/countryFocus.js';

const PAGE = 18;
const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
const FAMILY_BY_ID = Object.fromEntries(PLATE_FAMILIES.map((f) => [f.id, f]));
const FAMILY_ORDER = [...PLATE_FAMILIES.map((f) => f.id), 'other'];

/** Adds example plate pictures to a key definition using the GeoHints plate wall. */
function withImages(def, examples) {
  const nodes = {};
  for (const [id, node] of Object.entries(def.nodes)) {
    if (node.result) {
      nodes[id] = {
        result: {
          ...node.result,
          images: (node.result.countries || []).map((c) => examples[c]?.[0]).filter(Boolean).slice(0, 8),
        },
      };
    } else {
      nodes[id] = {
        ...node,
        options: node.options.map((o) => ({
          ...o,
          images: (o.exampleCountries || []).map((c) => examples[c]?.[0]).filter(Boolean).slice(0, 3),
        })),
      };
    }
  }
  return { ...def, nodes };
}

/**
 * Visual licence-plate system: a picture-led key where every option and result
 * shows example plates, followed by the plate wall — all GeoHints plates
 * grouped into families so differences sit side by side.
 */
export default function PlateFinder({ countryName = '' }) {
  const plates = geohintsData.sections.licensePlates?.entries || [];

  const examples = useMemo(() => {
    const map = {};
    for (const e of plates) {
      if (!map[e.title]) map[e.title] = [];
      for (const im of e.images) if (map[e.title].length < 2) map[e.title].push({ src: im.src, label: e.title });
    }
    return map;
  }, [plates]);

  const visualDef = useMemo(() => withImages(PLATE_KEY, examples), [examples]);

  const decorated = useMemo(
    () =>
      plates
        .map((e) => ({ ...e, family: plateFamilyId(e.title) }))
        .filter((e) => !countryName || geoMatches(countryName, e.title)),
    [plates, countryName],
  );

  const counts = useMemo(() => {
    const c = { all: decorated.length };
    for (const e of decorated) c[e.family] = (c[e.family] || 0) + 1;
    return c;
  }, [decorated]);

  const familyChips = useMemo(
    () => [
      { id: 'all', label: 'All plates', count: counts.all },
      ...PLATE_FAMILIES.filter((f) => counts[f.id] > 0).map((f) => ({ id: f.id, label: f.label, count: counts[f.id] })),
      ...(counts.other > 0 ? [{ id: 'other', label: 'Other distinctive plates', count: counts.other }] : []),
    ],
    [counts],
  );

  const [family, setFamily] = useState('all');
  const [query, setQuery] = useState('');
  const [visible, setVisible] = useState(PAGE);

  useEffect(() => {
    setVisible(PAGE);
  }, [family, query, countryName]);

  useEffect(() => {
    setFamily('all');
    setQuery('');
  }, [countryName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const famIdx = (id) => {
      const i = FAMILY_ORDER.indexOf(id);
      return i < 0 ? FAMILY_ORDER.length : i;
    };
    return decorated
      .filter((e) => {
        if (family !== 'all' && e.family !== family) return false;
        if (q) {
          const fam = FAMILY_BY_ID[e.family]?.label || 'Other distinctive plates';
          const hay = `${e.title} ${e.variant || ''} ${e.group || ''} ${fam}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (family === 'all') {
          const d = famIdx(a.family) - famIdx(b.family);
          if (d !== 0) return d;
        }
        const ca = CONTINENT_ORDER.indexOf(a.group);
        const cb = CONTINENT_ORDER.indexOf(b.group);
        return ca - cb || a.title.localeCompare(b.title);
      });
  }, [decorated, family, query]);

  const activeFamily = family !== 'all' ? FAMILY_BY_ID[family] : null;
  const shown = filtered.slice(0, visible);
  const familyHint =
    family === 'all'
      ? 'All families are stacked in order and each card carries its family chip. Pick a chip above to see one look on its own.'
      : activeFamily?.hint ||
        'Plate designs that do not fit the main families — still distinctive, with their own colours, strips and fonts.';

  return (
    <div className="platefinder">
      <DichotomousKey def={visualDef} accent="var(--blue)" />

      <section className="platewall" aria-labelledby="platewall-title">
        <div className="platewall-head">
          <div>
            <h3 id="platewall-title">Every plate, grouped by look.</h3>
            <p>
              {decorated.length} licence-plate {decorated.length === 1 ? 'picture' : 'pictures'} from GeoHints
              {countryName ? ` matching ${countryName}` : ''} in one wall — spot the shared shape and colour first,
              then use the family chips to compare lookalikes side by side.
            </p>
          </div>
          <div className="plate-search">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a country or family…"
              aria-label="Search licence plates"
              autoComplete="off"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear plate search">
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className="plate-families" role="group" aria-label="Filter plates by family">
          {familyChips.map((f) => {
            const on = family === f.id;
            return (
              <button
                key={f.id}
                type="button"
                className={`plate-fam ${on ? 'is-on' : ''}`}
                aria-pressed={on}
                onClick={() => setFamily(f.id)}
              >
                {f.label}
                <span>{f.count}</span>
              </button>
            );
          })}
        </div>

        <p className="plate-hint">
          <strong>{activeFamily ? activeFamily.label : 'All families'}</strong> — {familyHint}
        </p>

        {filtered.length === 0 ? (
          <div className="poles-empty plate-empty">
            <h2>
              {countryName && decorated.length === 0
                ? `No GeoHints plate pictures for ${countryName}.`
                : 'No plate matches that.'}
            </h2>
            <p>
              {countryName && decorated.length === 0
                ? 'Clear the country picker in the header to bring the whole plate wall back.'
                : 'Try a country name, or clear the search to bring the whole wall back.'}
            </p>
            {!(countryName && decorated.length === 0) && (
              <button
                type="button"
                className="btn btn-ink"
                onClick={() => {
                  setQuery('');
                  setFamily('all');
                }}
              >
                Reset the wall
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="plate-grid">
              {shown.map((e) => (
                <article key={e.id} className="plate-card">
                  <div className="plate-card-media">
                    {e.images.map((im) => (
                      <figure key={im.src} className="plate-shot">
                        <img
                          src={im.src}
                          alt={`${e.title}${e.variant ? ` ${e.variant}` : ''} licence plate${im.label ? ` — ${im.label}` : ''}`}
                          loading="lazy"
                        />
                        {im.label && e.images.length > 1 && <figcaption>{im.label}</figcaption>}
                      </figure>
                    ))}
                  </div>
                  <div className="plate-card-body">
                    <div className="plate-card-top">
                      <h4>{e.title}</h4>
                      <span className="plate-fam-chip">{FAMILY_BY_ID[e.family]?.short || 'Other'}</span>
                    </div>
                    {e.variant && <p className="plate-variant">{e.variant}</p>}
                  </div>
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

        <p className="plate-credit mono">
          Plate pictures: GeoHints licence-plate sheet (geohints.com), stored locally. Reading aid only — keep the key
          examples and blur in mind.
        </p>
      </section>
    </div>
  );
}
