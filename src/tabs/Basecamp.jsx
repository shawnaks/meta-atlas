import { useMemo } from 'react';
import { ArrowRight, ArrowUpRight, Globe2, Shuffle } from 'lucide-react';
import TabIcon from '../components/TabIcon.jsx';
import { LEVEL_PATHS, levelInfo, levelTabStats } from '../lib/levels.js';
import { focusGuideFor } from '../lib/countryFocus.js';

const TILES = [
  {
    id: 'bollards',
    href: '#bollards',
    title: 'Bollards',
    blurb: 'The short posts at the edge of the road that give a country away. Find them on the map, study the reflector, then test yourself.',
    className: 'tile--bollards',
    tab: 'bollards',
  },
  {
    id: 'poles',
    href: '#poles',
    title: 'Poles',
    blurb: 'Wood, concrete or metal utility poles, and what sits on top of them. Filter a photo wall of poles and roadside hardware.',
    className: 'tile--poles',
    tab: 'poles',
  },
  {
    id: 'signage',
    href: '#signage',
    title: 'Signage',
    blurb: 'Road signs, number plates, scripts and the words on signs that narrow a country down.',
    className: 'tile--signage',
    tab: 'signage',
  },
  {
    id: 'roadcraft',
    href: '#roadcraft',
    title: 'Roadcraft',
    blurb: 'Which side cars drive on, how the road is painted, and which guardrails and street furniture line it.',
    className: 'tile--roadcraft',
    tab: 'roadcraft',
  },
  {
    id: 'ground',
    href: '#ground',
    title: 'Ground',
    blurb: 'Landforms, rooftops, crops, soil and streets. Landscape clues at field-guide scale.',
    className: 'tile--ground',
    tab: 'ground',
  },
  {
    id: 'camera',
    href: '#camera',
    title: 'Camera',
    blurb: 'Blur, colour, mount and roof rack. The camera can tell you where you are before the scenery does.',
    className: 'tile--camera',
    tab: 'camera',
  },
];

const FIRST_COUNTRIES = [
  { code: 'US', name: 'United States', look: 'Wide roads, yellow centre lines and STOP signs; speeds are posted in mph.', mix: 'Canada shares the yellow lines but uses km/h and often bilingual signs.' },
  { code: 'GB', name: 'United Kingdom', look: 'Traffic drives on the LEFT, rear plates are yellow, and junctions say GIVE WAY.', mix: 'Ireland also drives on the left but keeps white rear plates.' },
  { code: 'FR', name: 'France', look: 'White roadside posts with a band near the top, blue plate strips, “Priorité” signs.', mix: 'Belgium and Italy use similar posts — check the band and the plate layout.' },
  { code: 'DE', name: 'Germany', look: 'Dense, tidy towns, German words like “Straße”, white plates with a blue EU strip.', mix: 'Austria and German-speaking Switzerland sound the same — check the plate shape.' },
  { code: 'ES', name: 'Spain', look: 'Dry yellow-brown plains, white posts, street signs reading “Calle”.', mix: 'Portugal looks similar but reads “Rua” and uses its own posts and plates.' },
  { code: 'JP', name: 'Japan', look: 'Traffic drives on the LEFT, kanji and kana signs, slender poles crowded with wires.', mix: 'Taiwan also drives on the left — look for Chinese characters instead of kana.' },
  { code: 'BR', name: 'Brazil', look: 'Portuguese signs reading “Rua”, red soil in many regions and yellow centre lines.', mix: 'Portugal speaks Portuguese too but has European plates and narrow old towns.' },
  { code: 'AU', name: 'Australia', look: 'Traffic drives on the LEFT, yellow centre lines, “Give Way” signs, red soil and eucalyptus.', mix: 'New Zealand is greener and uses different plates and road markings.' },
  { code: 'RU', name: 'Russia', look: 'Cyrillic signs, wide avenues, birch trees and long apartment blocks.', mix: 'Other Cyrillic countries use different letter shapes, plates and cars.' },
  { code: 'ID', name: 'Indonesia', look: 'Traffic drives on the LEFT, “Jalan” street signs, rice fields, volcanoes and motorbikes.', mix: 'Malaysia also drives on the left — check the plates and the road lines.' },
];

const BEGINNER_TICKER = ['Bollards', 'Road signs', 'Stop signs', 'Number plates', 'Road paint', 'Landscapes', 'Rooftops', 'Crops', 'Camera blur', 'Street names'];

const HERO_COPY = {
  beginner: {
    deck: (
      <>
        New to GeoGuessr? Start with the round, not the country: where the sun sits, which side the traffic drives on,
        the stop sign, the camera. We cut Plonk It’s guides down to the <strong>clues that come up in your first games.</strong>
      </>
    ),
    actions: [
      { href: '#manual', label: 'Start with the round', icon: <ArrowUpRight size={18} />, className: 'btn btn-lime' },
      { href: '#signage', label: 'See the stop & yield signs', icon: <Globe2 size={17} />, className: 'btn btn-ghost-light' },
    ],
    manualHeading: 'Start with the round, not the country.',
    manualBody: [
      'Before you learn a single bollard, learn how to read a round: where the sun sits, which side the traffic drives on, how to line up a road with the compass, and when to commit.',
      'At the New / Beginner level the field tabs show only starter clues: stop and yield signs, the clearest national posts, basic camera generations and the first road-paint colours.',
    ],
    manualCta: 'Open the field manual',
    manualHref: '#manual',
  },
  intermediate: {
    deck: (
      <>
        Bollards, poletops, plates, road paint: the tiny things that give a country away. We took Plonk It’s
        country-by-country guides and cut them along the other grain, <strong>by the clue you are staring at.</strong>
      </>
    ),
    actions: [
      { href: '#bollards', label: 'Start with bollards', icon: <ArrowUpRight size={18} />, className: 'btn btn-lime' },
      { href: '#atlas', label: 'Browse the country atlas', icon: <Globe2 size={17} />, className: 'btn btn-ghost-light' },
    ],
    manualHeading: 'Start with the round, not the country.',
    manualBody: [
      'Before you learn a single bollard, learn how to read a round: where the sun sits, which side the traffic drives on, how to line up a road with the compass, and when to stop moving and commit.',
      'The field manual turns Plonk It’s beginner guide into a six-question checklist you can run in your head on every spawn.',
    ],
    manualCta: 'Open the field manual',
    manualHref: '#manual',
  },
  advanced: {
    deck: (
      <>
        You know the national tells. Now cut the map finer: state bollards, regional road paint, city street signs and
        coverage clues that only show up in <strong>one corner of a country.</strong>
      </>
    ),
    actions: [
      { href: '#bollards', label: 'Drill the deep cuts', icon: <ArrowUpRight size={18} />, className: 'btn btn-lime' },
      { href: '#quiz', label: 'Take the advanced quiz', icon: <Shuffle size={16} />, className: 'btn btn-ghost-light' },
    ],
    manualHeading: 'The round is still the foundation.',
    manualBody: [
      'Region-guessing starts after the country is locked. The round routine does not change: sun, driving side, posts, words, land and camera, then the subdivision.',
      'At the Advanced level every field tab unlocks the deep regional, state, city and road-specific cuts — badged “Deep cut” and sorted first alongside the national metas.',
    ],
    manualCta: 'Review the round routine',
    manualHref: '#manual',
  },
};

function HeroCard({ item, code, label, className, imageAlt }) {
  return (
    <figure className={`hero-shot ${className}`}>
      <div className="hero-shot-img">
        {item?.image ? <img src={item.image} alt={imageAlt} fetchPriority="high" /> : <span className="img-placeholder" />}
      </div>
      <figcaption>
        <span className="hero-shot-code">{code}</span>
        <span className="hero-shot-label">{label}</span>
        <span className="hero-shot-mark" aria-hidden="true" />
      </figcaption>
    </figure>
  );
}

export default function Basecamp({ atlas, level = 'intermediate', country = '' }) {
  const { meta, hero } = atlas;
  const info = levelInfo(level);
  const copy = HERO_COPY[info.id] || HERO_COPY.intermediate;
  const path = LEVEL_PATHS[info.id] || LEVEL_PATHS.intermediate;
  const stats = useMemo(() => levelTabStats(atlas, level, country), [atlas, level, country]);
  const focusGuide = focusGuideFor(atlas, country);
  const picks = useMemo(() => {
    if (!country) return hero.picks;
    const T = atlas.tabs;
    const pick = (arr) => (arr || []).find((i) => i.slug === country && i.image) || null;
    return { bollard: pick(T.bollards), pole: pick(T.poles), sign: pick(T.signage.signs) };
  }, [atlas, country, hero.picks]);
  const focusTiles = useMemo(() => {
    if (!country) return null;
    const T = atlas.tabs;
    const first = (arr) =>
      [...(arr || [])].sort((a, b) => a.level - b.level).find((i) => i.slug === country && i.image) || null;
    return {
      bollards: first(T.bollards),
      poles: first(T.poles),
      signage: first(T.signage.signs) || first(T.signage.language) || first(T.signage.plates),
      roadcraft: first([...(T.roadcraft || []), ...(T.furniture || [])]),
      ground: first(T.ground),
      camera: first(T.camera),
    };
  }, [atlas, country]);
  const tiles = hero.tiles;
  const recent = focusGuide
    ? [focusGuide]
    : [...atlas.guides]
        .filter((g) => g.isLocation)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 3);
  const manualHero = atlas.manualImages?.compass;

  const marqueeItems = info.id === 'beginner' ? BEGINNER_TICKER : [
    'Bollards',
    'Poletops',
    'Route shields',
    'Reflectors',
    'Road paint',
    'Guardrails',
    'Number plates',
    'Scripts',
    'Smallcam',
    'Roof racks',
    'Rooftops',
    'Crops',
    'Soil',
    'Landforms',
  ];
  const plainBoardLabels = info.id === 'beginner' || Boolean(country);

  return (
    <div className="home">
      <section className="hero on-dark theme-dark">
        <div className="hero-grid-bg" aria-hidden="true" />
        <div className="shell hero-grid">
          <div className="hero-copy">
            <h1 className="hero-title">
              The world
              <br />
              leaves <span className="hero-tell">tells.</span>
            </h1>
            <p className="hero-deck">{copy.deck}</p>
            <div className="hero-actions">
              {copy.actions.map((a) => (
                <a key={a.href} className={a.className} href={a.href}>
                  {a.label} {a.icon}
                </a>
              ))}
            </div>
            <dl className="hero-facts">
              <div>
                <dt>Guide pages read</dt>
                <dd>{meta.guidesRead}</dd>
              </div>
              <div>
                <dt>Clues sifted</dt>
                <dd>{meta.totalTips.toLocaleString()}</dd>
              </div>
              <div>
                <dt>{focusGuide ? `${focusGuide.title} clues in this cut` : `${info.short} clues in this cut`}</dt>
                <dd>{stats.total.toLocaleString()}</dd>
              </div>
            </dl>
          </div>

          <div className="hero-board" aria-label="Three example clues from the atlas">
            <div className="hero-board-backdrop" aria-hidden="true">
              <span className="hero-coord hero-coord--a">48.86°N / 2.35°E</span>
              <span className="hero-coord hero-coord--b">35.68°N / 139.69°E</span>
              <span className="hero-coord hero-coord--c">40.71°N / 74.00°W</span>
              <svg viewBox="0 0 520 520" className="hero-radar">
                <circle cx="260" cy="260" r="240" />
                <circle cx="260" cy="260" r="168" />
                <circle cx="260" cy="260" r="92" />
                <path d="M20 260h480M260 20v480" />
                <path d="M92 92l336 336M428 92 92 428" />
              </svg>
            </div>
            <div className="hero-pin hero-pin--a" aria-hidden="true" />
            <div className="hero-pin hero-pin--b" aria-hidden="true" />
            <div className="hero-pin hero-pin--c" aria-hidden="true" />
            <HeroCard
              item={picks.bollard}
              code={picks.bollard?.code || 'FR'}
              label={plainBoardLabels ? 'Bollard clue' : 'Pointed bollard'}
              className="hero-shot--a"
              imageAlt={picks.bollard ? `${picks.bollard.country} bollard clue` : 'Bollard clue'}
            />
            <HeroCard
              item={picks.pole}
              code={picks.pole?.code || 'JP'}
              label={plainBoardLabels ? 'Pole clue' : 'Pole hardware'}
              className="hero-shot--b"
              imageAlt={picks.pole ? `${picks.pole.country} pole clue` : 'Pole clue'}
            />
            <HeroCard
              item={picks.sign}
              code={picks.sign?.code || 'JP'}
              label={plainBoardLabels ? 'Sign clue' : 'Road sign'}
              className="hero-shot--c"
              imageAlt={picks.sign ? `${picks.sign.country} sign clue` : 'Sign clue'}
            />
            <div className="hero-stamp" aria-hidden="true">
              <span>
                Field cut
                <br />
                Vol. 01
              </span>
            </div>
          </div>
        </div>

        <div className="hero-marquee" aria-hidden="true">
          <div className="hero-marquee-track">
            {[0, 1].map((copyIdx) => (
              <div className="hero-marquee-group" key={copyIdx}>
                {marqueeItems.map((item) => (
                  <span key={`${copyIdx}-${item}`} className="hero-marquee-item">
                    {item}
                    <i />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="level-path" aria-label={`${info.label} learning path`}>
        <div className="shell">
          <div className="level-path-head">
            <div>
              <h2>{path.title}</h2>
              <p>{path.intro}</p>
            </div>
            <span className="level-path-badge">
              <i aria-hidden="true" />
              {info.label} · {info.tierName}
            </span>
          </div>
          <ol className="level-path-steps">
            {path.steps.map((step, idx) => (
              <li key={step.href}>
                <a className="level-step" href={step.href}>
                  <span className="level-step-top">
                    <span className="level-step-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="level-step-kicker">{step.kicker}</span>
                  </span>
                  <strong>{step.label}</strong>
                  <span className="level-step-text">{step.text}</span>
                  <span className="level-step-arrow" aria-hidden="true">
                    <ArrowRight size={18} />
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {info.id === 'beginner' && (
        <section className="first-countries" aria-label="Ten countries to learn first">
          <div className="shell">
            <div className="first-countries-head">
              <h2>Ten countries to learn first.</h2>
              <p>
                One safe thing to look for in each, plus the neighbour it usually gets mixed up with. When you are truly
                lost, pick a big, well-covered country you know rather than a random spot in the ocean.
              </p>
            </div>
            <ol className="first-countries-grid">
              {FIRST_COUNTRIES.map((c) => (
                <li key={c.code} className="first-country">
                  <span className="first-country-top">
                    <span className="first-country-code">{c.code}</span>
                    <h3>{c.name}</h3>
                  </span>
                  <p>
                    <span className="first-country-tag">Look for</span>
                    {c.look}
                  </p>
                  <p>
                    <span className="first-country-tag first-country-tag--mix">Don’t mix up</span>
                    {c.mix}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="section tells-section">
        <div className="shell">
          <div className="section-intro section-intro--split">
            <h2>Pick your tell.</h2>
            <p>
              Six ways into the same game. Every field tab cuts across the whole guide library and organises the clues
              differently: map-first, filterable wall, shelf, route board, mosaic or camera timeline. Counts below
              follow your <strong>{info.label}</strong> level
              {focusGuide ? (
                <>
                  {' '}
                  and the <strong>{focusGuide.title}</strong> country focus
                </>
              ) : null}
              .
            </p>
          </div>

          <div className="tell-grid">
            {TILES.map((tile) => {
              const item = country ? focusTiles?.[tile.id] : tiles[tile.id];
              const st = stats[tile.tab];
              const count = st?.count || 0;
              const countries = st?.countries || 0;
              return (
                <a key={tile.id} href={tile.href} className={`tell-tile ${tile.className}`}>
                  <div className="tell-copy">
                    <div className="tell-icon">
                      <TabIcon name={tile.id === 'signage' ? 'sign' : tile.id === 'roadcraft' ? 'road' : tile.id} size={26} />
                    </div>
                    <h3>{tile.title}</h3>
                    <p>{tile.blurb}</p>
                    <div className="tell-foot">
                      <span className="tell-count">
                        {count} {count === 1 ? 'specimen' : 'specimens'} <i /> {countries}{' '}
                        {countries === 1 ? 'country' : 'countries'}
                      </span>
                      <span className="tell-arrow" aria-hidden="true">
                        <ArrowUpRight size={22} strokeWidth={2.2} />
                      </span>
                    </div>
                  </div>
                  <div className="tell-media">
                    {item?.image ? (
                      <img src={item.image} alt="" loading="lazy" />
                    ) : (
                      <div className="tell-media-placeholder">
                        <TabIcon name={tile.id === 'signage' ? 'sign' : tile.id === 'roadcraft' ? 'road' : tile.id} size={88} />
                      </div>
                    )}
                  </div>
                </a>
              );
            })}
          </div>

          <div className="extra-tabs">
            <a href="#quiz" className="extra-tab">
              <span className="extra-tab-icon">
                <TabIcon name="quiz" size={24} />
              </span>
              <span className="extra-tab-copy">
                <strong>Quiz</strong>
                <span>
                  {focusGuide
                    ? `Quiz needs more than one country — clear the ${focusGuide.title} focus to start a round.`
                    : `${info.label} clues: mix every meta type in General meta, or quiz one specific type at a time.`}
                </span>
              </span>
              <ArrowRight size={20} />
            </a>
            <a href="#geohints" className="extra-tab">
              <span className="extra-tab-icon">
                <TabIcon name="grid" size={24} />
              </span>
              <span className="extra-tab-copy">
                <strong>GeoHints library</strong>
                <span>
                  {focusGuide
                    ? `GeoHints meta sheets cut to ${focusGuide.title} entries, plus the deep dives on this country's clues.`
                    : 'All 26 GeoHints meta sections: deep dives plus scraped sheets for brands, flags, post boxes, domains, years and more.'}
                </span>
              </span>
              <ArrowRight size={20} />
            </a>
            <a href="#atlas" className="extra-tab">
              <span className="extra-tab-icon">
                <TabIcon name="globe" size={24} />
              </span>
              <span className="extra-tab-copy">
                <strong>Country atlas</strong>
                <span>
                  {focusGuide
                    ? `The ${focusGuide.title} guide sheet on one map. Clear the country picker to browse all ${meta.locationGuides} location guides.`
                    : `All ${meta.locationGuides} location guides on one map. Search, sort, and open a country sheet.`}
                </span>
              </span>
              <ArrowRight size={20} />
            </a>
            <a href="#manual" className="extra-tab">
              <span className="extra-tab-icon">
                <TabIcon name="book" size={24} />
              </span>
              <span className="extra-tab-copy">
                <strong>Field manual</strong>
                <span>The beginner’s guide, distilled: the round checklist, cockpit hotkeys, practice drills and glossary.</span>
              </span>
              <ArrowRight size={20} />
            </a>
          </div>
        </div>
      </section>

      <section className="section recent-section">
        <div className="shell">
          <div className="row-head">
            <h2>{focusGuide ? `Fresh from the ${focusGuide.title} guide.` : 'Fresh from the country guides.'}</h2>
            <a className="text-link" href="#atlas">
              Open the full atlas <ArrowRight size={17} />
            </a>
          </div>
          <div className="recent-grid">
            {recent.map((g) => (
              <a key={g.slug} href={`#atlas/${g.slug}`} className="recent-card">
                <div className="recent-img">
                  {g.heroImage ? (
                    <img src={g.heroImage} alt={`${g.title} guide cover`} loading="lazy" />
                  ) : (
                    <span className="img-placeholder" />
                  )}
                </div>
                <div className="recent-body">
                  <div className="recent-meta">
                    <span className="code-stamp" style={{ background: 'var(--ink)', color: 'var(--lime)' }}>
                      {g.code}
                    </span>
                    <span>Updated {g.updatedLabel}</span>
                  </div>
                  <h3>{g.title}</h3>
                  <p>
                    {g.clueCount} clues across {g.stepCount} sections. Heaviest on{' '}
                    {g.topTags
                      .slice(0, 3)
                      .map((t) => t.label.toLowerCase())
                      .join(', ')}
                    .
                  </p>
                  <span className="recent-link">
                    Open country sheet <ArrowUpRight size={16} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="home-manual-section">
        <div className="shell home-manual">
          <div className="home-manual-copy">
            <h2>{copy.manualHeading}</h2>
            {copy.manualBody.map((p) => (
              <p key={p.slice(0, 24)}>{p}</p>
            ))}
            <div className="home-manual-actions">
              <a className="btn btn-ink" href={copy.manualHref}>
                {copy.manualCta} <ArrowUpRight size={18} />
              </a>
              <span className="home-manual-kbd">
                <kbd>N</kbd>
                <kbd>N</kbd> points the compass north
              </span>
            </div>
          </div>
          <figure className="home-manual-figure">
            {manualHero?.src ? (
              <img src={manualHero.src} alt={manualHero.alt} loading="lazy" />
            ) : (
              <span className="img-placeholder" />
            )}
            <figcaption>
              <span className="hero-shot-code">UY</span>
              Lining up the road angle in Uruguay, from the Plonk It beginner’s guide.
            </figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
