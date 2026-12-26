import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import RichText from '../components/RichText.jsx';
import WorldMap from '../components/WorldMap.jsx';
import ClueMapBoard from '../components/ClueMapBoard.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import { byLevel } from '../lib/levels.js';
import { buildFeatureToSlug } from '../lib/featureMap.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];
const SIDE_COLORS = { left: '#2D4BF5', right: '#FFD23F' };
const PIN_COLORS = { left: '#1740D6', right: '#C88900' };

const KIND_LABELS = {
  line: 'Road lines',
  rail: 'Guardrail',
  furniture: 'Street furniture',
};

export default function Roadcraft({ atlas = atlasData, level = 'intermediate', target = null, country = '' }) {
  const allItems = atlas.tabs.roadcraft;
  const allFurn = atlas.tabs.furniture || [];
  const focusGuide = focusGuideFor(atlas, country);
  const items = useMemo(() => byLevel(focusPool(allItems, country), level), [allItems, level, country]);
  const furnItems = useMemo(() => byLevel(focusPool(allFurn, country), level), [allFurn, level, country]);
  const railItems = useMemo(() => items.filter((i) => i.kinds.includes('rail')), [items]);
  const guidesBySlug = useMemo(() => new Map(atlas.guides.map((g) => [g.slug, g])), [atlas.guides]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      if (!map.has(item.slug)) {
        const guide = guidesBySlug.get(item.slug);
        map.set(item.slug, {
          slug: item.slug,
          country: item.country,
          code: item.code,
          continent: item.continent,
          lng: item.lng,
          lat: item.lat,
          featureId: guide?.featureId || null,
          drivesOn: guide?.drivesOn || 'right',
          items: [],
        });
      }
      map.get(item.slug).items.push(item);
    }
    return map;
  }, [items, guidesBySlug]);

  const sortedGroups = useMemo(
    () =>
      [...groups.values()].sort((a, b) => {
        const c = CONTINENT_ORDER.indexOf(a.continent) - CONTINENT_ORDER.indexOf(b.continent);
        return c !== 0 ? c : a.country.localeCompare(b.country);
      }),
    [groups],
  );

  const leftCount = useMemo(() => sortedGroups.filter((g) => g.drivesOn === 'left').length, [sortedGroups]);
  const rightCount = sortedGroups.length - leftCount;

  // Colour every location guide by driving side, not only the ones with a roadcraft clue.
  const featureToSlug = useMemo(
    () => buildFeatureToSlug(atlas.guides, new Set(atlas.guides.filter((g) => g.isLocation).map((g) => g.slug))),
    [atlas.guides],
  );
  const leftGuides = useMemo(
    () =>
      atlas.guides
        .filter((g) => g.isLocation && g.drivesOn === 'left')
        .map((g) => g.title)
        .sort((a, b) => a.localeCompare(b)),
    [atlas.guides],
  );

  const initialSide = target === 'left' || target === 'right' ? target : 'all';
  const [sideFilter, setSideFilter] = useState(initialSide);
  const initialSlug = (() => {
    const pool = initialSide === 'all' ? sortedGroups : sortedGroups.filter((g) => g.drivesOn === initialSide);
    return pool.find((g) => g.slug === 'japan')?.slug || pool[0]?.slug || sortedGroups[0]?.slug;
  })();
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const stageRef = useRef(null);
  const isGuardrails = target === 'guardrails';
  const isFurniture = target === 'furniture';
  const [mapFocus, setMapFocus] = useState(null);
  const focusSeq = useRef(0);
  // Fit the driving-side map to a country's tell when it is selected.
  const zoomToGroup = (slug) => {
    const g = groups.get(slug);
    if (!g) return;
    focusSeq.current += 1;
    setMapFocus({
      lng: g.lng,
      lat: g.lat,
      featureId: guidesBySlug.get(slug)?.featureId || null,
      nonce: `${slug}-${focusSeq.current}`,
    });
  };
  const [subDrawer, setSubDrawer] = useState(null);
  useEffect(() => {
    setSubDrawer(null);
  }, [target]);
  const furnCountries = useMemo(() => new Set(furnItems.map((i) => i.slug)).size, [furnItems]);
  const railCountries = useMemo(() => new Set(railItems.map((i) => i.slug)).size, [railItems]);

  const visibleGroups = useMemo(
    () => (sideFilter === 'all' ? sortedGroups : sortedGroups.filter((g) => g.drivesOn === sideFilter)),
    [sortedGroups, sideFilter],
  );

  // If the level cut removes the selected country, fall back to a visible one.
  useEffect(() => {
    if (groups.has(selectedSlug)) return;
    const pool = sideFilter === 'all' ? sortedGroups : sortedGroups.filter((g) => g.drivesOn === sideFilter);
    const first = pool.find((g) => g.slug === 'japan') || pool[0] || sortedGroups[0];
    if (first) {
      setSelectedSlug(first.slug);
      zoomToGroup(first.slug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, selectedSlug, sortedGroups, sideFilter]);

  const activeGroup = groups.get(selectedSlug) || visibleGroups[0] || sortedGroups[0] || null;
  const activeGuide = activeGroup ? guidesBySlug.get(activeGroup.slug) : null;

  // Deep links like #roadcraft/left or #roadcraft/right set the driving-side filter.
  useEffect(() => {
    if (target !== 'left' && target !== 'right') return;
    setSideFilter(target);
    const pool = sortedGroups.filter((g) => g.drivesOn === target);
    if (!pool.length) return;
    if (!pool.some((g) => g.slug === selectedSlug)) {
      setSelectedSlug(pool[0].slug);
      zoomToGroup(pool[0].slug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, sortedGroups]);

  // Map clicks never change the map view: no focus, no zoom reset.
  const selectGroup = (slug) => {
    if (!groups.has(slug)) return;
    setSelectedSlug(slug);
    zoomToGroup(slug);
  };

  const changeSide = (next) => {
    if (next === sideFilter) return;
    setSideFilter(next);
    const nextVisible = next === 'all' ? sortedGroups : sortedGroups.filter((g) => g.drivesOn === next);
    if (nextVisible.length && next !== 'all' && activeGroup && activeGroup.drivesOn !== next) {
      setSelectedSlug(nextVisible[0].slug);
      zoomToGroup(nextVisible[0].slug);
    }
  };

  const fills = useMemo(() => {
    const f = {};
    for (const [fid, slug] of Object.entries(featureToSlug)) {
      const g = groups.get(slug) || guidesBySlug.get(slug);
      if (!g) continue;
      if (country && slug !== country) continue;
      const side = g.drivesOn || 'right';
      if (sideFilter !== 'all' && side !== sideFilter) continue;
      f[fid] = SIDE_COLORS[side];
    }
    return f;
  }, [featureToSlug, groups, guidesBySlug, sideFilter, country]);

  const pins = useMemo(
    () =>
      visibleGroups.map((g) => ({
        id: g.slug,
        lng: g.lng,
        lat: g.lat,
        label: g.country,
        meta: `Drives ${g.drivesOn === 'left' ? 'on the left' : 'on the right'}`,
        color: g.slug === activeGroup?.slug ? '#FF6B35' : PIN_COLORS[g.drivesOn],
        active: g.slug === activeGroup?.slug,
      })),
    [visibleGroups, activeGroup],
  );

  const onCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug && groups.has(slug)) selectGroup(slug);
  };

  // note images chosen from the selected roadcraft pool
  const paintNote = useMemo(
    () => items.find((i) => i.slug === 'france' && i.kinds.includes('line')) || items.find((i) => i.kinds.includes('line')),
    [items],
  );
  const railNote = useMemo(
    () =>
      items.find((i) => i.slug === 'japan' && i.kinds.includes('rail')) ||
      items.find((i) => i.kinds.includes('rail')),
    [items],
  );
  const sideNote = useMemo(
    () =>
      items.find((i) => i.slug === 'australia' && i.kinds.includes('line')) ||
      items.find((i) => i.slug === 'japan' && i.kinds.includes('line')) ||
      items.find((i) => i.kinds.includes('line')),
    [items],
  );

  const legend = (
    <div className="map-key map-key--light">
      <span>
        <i className="key-swatch" style={{ background: SIDE_COLORS.left }} /> Drives on the left
      </span>
      <span>
        <i className="key-swatch" style={{ background: SIDE_COLORS.right }} /> Drives on the right
      </span>
    </div>
  );

  return (
    <div className="roadcraft-tab">
      <ChapterHead
        tabId="roadcraft"
        title="Roadcraft"
        theme="yellow"
        accent="var(--yellow)"
        deck={briefFor('roadcraft', level).deck}
        stats={
          isGuardrails
            ? [
                { value: railItems.length, label: 'guardrail clues' },
                { value: railCountries, label: railCountries === 1 ? 'country' : 'countries' },
                { value: items.length, label: 'road clues in cut' },
              ]
            : isFurniture
              ? [
                  { value: furnItems.length, label: 'furniture clues' },
                  { value: furnCountries, label: furnCountries === 1 ? 'country' : 'countries' },
                  { value: allItems.length + allFurn.length, label: 'roadcraft clues total' },
                ]
              : [
                  { value: items.length, label: 'road clues' },
                  { value: sortedGroups.length, label: sortedGroups.length === 1 ? 'country' : 'countries' },
                  { value: leftCount, label: 'drive on the left' },
                  { value: rightCount, label: 'drive on the right' },
                ]
        }
      >
        {isFurniture ? (
          <LevelBar level={level} count={furnItems.length} total={allFurn.length} noun="street furniture clues" />
        ) : (
          <LevelBar level={level} count={items.length} total={allItems.length} noun="road clues" />
        )}
      </ChapterHead>

      <FieldBrief tabId="roadcraft" level={level} atlas={atlas} />

      <section className="roadcraft-section" ref={stageRef}>
        <div className="shell">
          <nav className="rc-subnav" aria-label="Roadcraft sections">
            <a
              href="#roadcraft"
              className={!isGuardrails && !isFurniture ? 'is-on' : ''}
              aria-current={!isGuardrails && !isFurniture ? 'page' : undefined}
            >
              Driving side &amp; road lines
            </a>
            {railItems.length > 0 ? (
              <a href="#roadcraft/guardrails" className={isGuardrails ? 'is-on' : ''} aria-current={isGuardrails ? 'page' : undefined}>
                Guardrails
                <span>{railItems.length}</span>
              </a>
            ) : (
              <span className="rc-subnav-locked" aria-disabled="true" title="No guardrail clues in this cut yet — opens at Intermediate">
                Guardrails
                <span>0</span>
              </span>
            )}
            {furnItems.length > 0 ? (
              <a href="#roadcraft/furniture" className={isFurniture ? 'is-on' : ''} aria-current={isFurniture ? 'page' : undefined}>
                Street furniture
                <span>{furnItems.length}</span>
              </a>
            ) : (
              <span className="rc-subnav-locked" aria-disabled="true" title="No street-furniture clues in this cut yet — opens at Intermediate">
                Street furniture
                <span>0</span>
              </span>
            )}
          </nav>

          {isGuardrails ? (
            <div className="rc-guardrails">
              <header className="stype-head">
                <h2>Guardrails.</h2>
                <p className="stype-blurb">
                  A-type or B-type, rounded or square, reflector colour, bolt pattern and how the barrier ends: guardrails
                  are one of the most dependable roadside tells. Every guardrail clue in the current cut is plotted with
                  its own photo pin.
                </p>
                <p className="stype-meta mono">
                  {railItems.length} guardrail {railItems.length === 1 ? 'clue' : 'clues'} <span>/</span>{' '}
                  {railCountries} {railCountries === 1 ? 'country' : 'countries'} in the {level} cut
                </p>
              </header>
              <ClueMapBoard
                key="guardrails"
                items={railItems}
                guides={atlas.guides}
                mapLabel="Guardrail map"
                mapAria="World map of countries with guardrail clues; photo pins show actual guardrail images"
                panelLabel="Guardrail"
                galleryTitle="All guardrail clues"
                searchPlaceholder="Search guardrails…"
                emptyTitle="No guardrail clues in this cut"
                emptyBody="Switch player level in the header to add more guardrail clues."
                onOpen={setSubDrawer}
              />
            </div>
          ) : isFurniture ? (
            <div className="rc-furniture">
              <header className="stype-head">
                <h2>Street furniture.</h2>
                <p className="stype-blurb">
                  Street lamps, fire hydrants, painted kerbs, roof water tanks, fences and rock walls. The small roadside
                  objects are some of the best regional and city clues in the game once you know the local design.
                  Every street-furniture clue in the current cut is plotted with its own photo pin.
                </p>
                <p className="stype-meta mono">
                  {furnItems.length} street-furniture {furnItems.length === 1 ? 'clue' : 'clues'} <span>/</span>{' '}
                  {furnCountries} {furnCountries === 1 ? 'country' : 'countries'} in the {level} cut
                </p>
              </header>
              <ClueMapBoard
                key="furniture"
                items={furnItems}
                guides={atlas.guides}
                mapLabel="Street furniture map"
                mapAria="World map of countries with street furniture clues; photo pins show actual street lamp, hydrant, kerb, water tank, fence and wall images"
                panelLabel="Street furniture"
                galleryTitle="All street furniture clues"
                searchPlaceholder="Search lamps, hydrants, kerbs, water tanks, fences…"
                emptyTitle="No street-furniture clues in this cut"
                emptyBody="Switch player level in the header to add more street furniture clues."
                onOpen={setSubDrawer}
              />
            </div>
          ) : sortedGroups.length === 0 ? (
            <div className="poles-empty rc-empty">
              <h2>No roadcraft clues for {focusGuide?.title || 'this country'} in this cut.</h2>
              <p>
                Switch player level in the header to add more road, guardrail or street-furniture clues, or clear the
                country picker to see every roadcraft clue.
              </p>
            </div>
          ) : (
            <>
          <div className="rc-stage-head">
            <h2>Which side of the road?</h2>
            {!country && (
            <div className="side-toggle" role="group" aria-label="Filter by driving side">
              {[
                { id: 'all', label: `All ${sortedGroups.length}` },
                { id: 'left', label: `Left ${leftCount}` },
                { id: 'right', label: `Right ${rightCount}` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`side-btn side-btn--${opt.id} ${sideFilter === opt.id ? 'is-on' : ''}`}
                  aria-pressed={sideFilter === opt.id}
                  onClick={() => changeSide(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            )}
          </div>

          <div className="rc-stage-grid">
            <div className="rc-mapcol">
              <div className="rc-map-head">
                <span className="mono">Click a country or a pin to zoom in</span>
                <span className="mono">Scroll to zoom · drag to pan</span>
              </div>
              <WorldMap
                theme="light"
                pins={pins}
                fills={fills}
                onPinClick={(slug) => selectGroup(slug)}
                onCountryClick={onCountryClick}
                focus={mapFocus}
                legend={legend}
                ariaLabel="World map showing which side of the road countries drive on, plus pins for each country with road clues; the map zooms to the selected country"
                className="rc-map"
              />
              <p className="rc-map-foot">
                Blue countries drive on the left; yellow countries drive on the right. Every location guide is coloured
                from its driving side, whether or not it has a roadcraft clue in this cut — only coloured countries with
                a clue open a panel when clicked. Uncoloured land has no guide.
              </p>
              <details className="rc-left-list">
                <summary>All {leftGuides.length} left-hand-traffic guides</summary>
                <p>{leftGuides.join(' · ')}</p>
              </details>
            </div>

            <aside className="rc-panel" aria-live="polite">
              <header className="rc-panel-head">
                <div>
                  <p className="rc-code">
                    {activeGroup.code} <span>/</span> {activeGroup.continent} <span>/</span> {activeGroup.items.length}{' '}
                    {activeGroup.items.length === 1 ? 'clue' : 'clues'}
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

              <div className={`rc-side-banner rc-side-banner--${activeGroup.drivesOn}`}>
                <span className="rc-side-label">Traffic drives on the</span>
                <strong>{activeGroup.drivesOn === 'left' ? 'Left' : 'Right'}</strong>
                <span className="rc-side-icon" aria-hidden="true">
                  {activeGroup.drivesOn === 'left' ? <ArrowLeft size={17} strokeWidth={2.4} /> : <ArrowRight size={17} strokeWidth={2.4} />}
                </span>
              </div>

              <div className="rc-panel-scroll">
                {activeGroup.items.map((item) => (
                  <article key={item.id} className="rc-clue">
                    <figure className="rc-clue-media">
                      <img src={item.image} alt={`${activeGroup.country} road clue`} loading="lazy" />
                    </figure>
                    <div className="rc-clue-body">
                      <div className="rc-clue-kinds">
                        {item.kinds.map((k) => (
                          <span key={k} className={`rc-kind rc-kind--${k}`}>
                            {KIND_LABELS[k] || k}
                          </span>
                        ))}
                        {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                      </div>
                      <RichText text={item.text} />
                      {item.imageLink && item.imageLink !== '#' && (
                        <a className="rc-clue-link" href={item.imageLink} target="_blank" rel="noreferrer">
                          Source pin <ArrowUpRight size={13} />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
                <p className="rc-panel-credit">
                  {activeGuide?.code === activeGuide?.iso2 ? 'National' : 'Regional'} guide · updated{' '}
                  {activeGuide?.updatedLabel || 'recently'}. Clues and photographs from Plonk It’s public guide.
                </p>
              </div>
            </aside>
          </div>

          <div className="rc-notes">
            <div className="rc-notes-head">
              <h2>The road writes its own rules.</h2>
              <p>
                Three habits worth stealing from the guides: read paint before scenery, treat guardrails as a family
                tree, and remember how short the left-driving list really is.
              </p>
            </div>
            <div className="rc-notes-grid">
              <article className="rc-note">
                <div className="rc-note-img">
                  {paintNote?.image ? <img src={paintNote.image} alt="" loading="lazy" /> : <span className="img-placeholder" />}
                </div>
                <h3>Paint is a nationality.</h3>
                <p>
                  Yellow centre lines and white edges point across the Americas, while large parts of Europe run on
                  white paint alone. Double yellow is not a global default, and the length of a dash can narrow a region
                  before a single sign appears.
                </p>
              </article>
              <article className="rc-note">
                <div className="rc-note-img">
                  {railNote?.image ? <img src={railNote.image} alt="" loading="lazy" /> : <span className="img-placeholder" />}
                </div>
                <h3>Guardrails have a family tree.</h3>
                <p>
                  Shape, height and reflectors separate the rails: rounded A-types, square B-types, thin B-types and
                  reflector colours that change by country. On a narrow mountain road, the barrier can be more honest
                  than the view.
                </p>
              </article>
              <article className="rc-note">
                <div className="rc-note-img">
                  {sideNote?.image ? <img src={sideNote.image} alt="" loading="lazy" /> : <span className="img-placeholder" />}
                </div>
                <h3>Left is the exception.</h3>
                <p>
                  Only {leftCount} of the {sortedGroups.length} countries with a road clue here drive on the left:
                  Britain and its islands, Japan, much of southern and eastern Africa, the Indian subcontinent,
                  Australasia and a handful of Caribbean and Pacific territories.
                </p>
              </article>
            </div>
          </div>

          <p className="tab-credit">
            Road-line, guardrail and street-furniture clues from Plonk It’s public country guides. Driving side is drawn
            from the guides and the beginner’s guide driving-direction map. Right-hand traffic is the default for guides
            not shown in colour.
          </p>
            </>
          )}
        </div>
      </section>
      <SpecimenDrawer
        item={subDrawer}
        onClose={() => setSubDrawer(null)}
        label={isFurniture ? 'Street furniture clue' : 'Guardrail clue'}
      />
    </div>
  );
}
