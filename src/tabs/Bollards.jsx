import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Check, RotateCcw, Shuffle, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import { BOLLARD_NUANCES } from '../data/bollardNuances.js';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import RichText from '../components/RichText.jsx';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import DichotomousKey from '../components/DichotomousKey.jsx';
import { DICHOTOMOUS_KEYS } from '../data/dichotomousKeys.js';
import WorldMap from '../components/WorldMap.jsx';
import { byLevel, levelInfo } from '../lib/levels.js';
import { buildFeatureToSlug } from '../lib/featureMap.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildGroups(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.slug)) {
      map.set(item.slug, {
        slug: item.slug,
        country: item.country,
        code: item.code,
        featureId: item.featureId || null,
        continent: item.continent,
        lng: item.lng,
        lat: item.lat,
        items: [],
      });
    }
    map.get(item.slug).items.push(item);
  }
  return map;
}

function findClue(items, side) {
  const suffix = `/${side.file.toLowerCase()}`;
  return items.find((i) => i.slug === side.slug && (i.imageSource || '').toLowerCase().endsWith(suffix)) || null;
}

const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

function makeQuestion(pool, lastSlug = null) {
  const recent = pool.filter((i) => i.slug !== lastSlug);
  const choices = recent.length ? recent : pool;
  const item = choices[Math.floor(Math.random() * choices.length)];
  const others = shuffle([...new Set(pool.map((i) => i.slug).filter((s) => s !== item.slug))]).slice(0, 3);
  const bySlug = new Map(pool.map((i) => [i.slug, i]));
  const options = shuffle([
    { slug: item.slug, country: item.country },
    ...others.map((slug) => ({ slug, country: bySlug.get(slug).country })),
  ]);
  return { item, options };
}

export default function Bollards({ atlas = atlasData, level = 'intermediate', country = '' }) {
  const allItems = atlas.tabs.bollards;
  const items = useMemo(() => byLevel(focusPool(allItems, country), level), [allItems, level, country]);
  const focusGuide = focusGuideFor(atlas, country);
  const info = levelInfo(level);
  const groups = useMemo(() => buildGroups(items), [items]);
  const pool = useMemo(() => items.filter((i) => i.image), [items]);
  const nuances = useMemo(
    () => (country ? BOLLARD_NUANCES.filter((n) => n.sides.some((s) => s.slug === country)) : BOLLARD_NUANCES),
    [country],
  );

  const initialSlug = groups.has('france') ? 'france' : [...groups.keys()][0];
  const [selectedSlug, setSelectedSlug] = useState(initialSlug);
  const [activeItemId, setActiveItemId] = useState(() => groups.get(initialSlug)?.items[0]?.id);
  const [focus, setFocus] = useState(() => {
    const g = groups.get(initialSlug);
    return g ? { lng: g.lng, lat: g.lat, featureId: g.featureId, nonce: 1 } : null;
  });
  const [mode, setMode] = useState('study');
  const [quiz, setQuiz] = useState(null);
  const [drawerItem, setDrawerItem] = useState(null);
  const lastSlugRef = useRef(null);
  const mapRef = useRef(null);

  // Keep the selected country valid when the level lens changes the pool.
  useEffect(() => {
    if (groups.has(selectedSlug)) return;
    const first = groups.has('france') ? 'france' : [...groups.keys()][0];
    if (!first) return;
    setSelectedSlug(first);
    setActiveItemId(groups.get(first).items[0].id);
    const g = groups.get(first);
    setFocus({ lng: g.lng, lat: g.lat, featureId: g.featureId, nonce: `${first}-${Date.now()}` });
  }, [groups, selectedSlug]);

  const group = groups.get(selectedSlug) || groups.values().next().value;
  const activeItem = group ? group.items.find((i) => i.id === activeItemId) || group.items[0] : null;

  const sortedGroups = useMemo(
    () =>
      [...groups.values()].sort((a, b) => {
        const c = CONTINENT_ORDER.indexOf(a.continent) - CONTINENT_ORDER.indexOf(b.continent);
        return c !== 0 ? c : a.country.localeCompare(b.country);
      }),
    [groups],
  );

  const pins = useMemo(
    () =>
      sortedGroups.map((g) => ({
        id: g.slug,
        lng: g.lng,
        lat: g.lat,
        label: g.country,
        meta: `${g.items.length} bollard ${g.items.length === 1 ? 'clue' : 'clues'}`,
        active: g.slug === selectedSlug,
      })),
    [sortedGroups, selectedSlug],
  );

  // Shade every country that has a bollard clue at this level so the polygon
  // itself is clickable, not only the pin.
  const featureToSlug = useMemo(() => buildFeatureToSlug(atlas.guides, new Set(groups.keys())), [atlas.guides, groups]);
  const fills = useMemo(() => {
    const f = {};
    for (const [fid, slug] of Object.entries(featureToSlug)) {
      f[fid] = slug === selectedSlug ? '#ff6b35' : '#2a4739';
    }
    return f;
  }, [featureToSlug, selectedSlug]);

  const selectCountry = (slug, { itemId = null, zoom = true } = {}) => {
    const g = groups.get(slug);
    if (!g) return;
    setSelectedSlug(slug);
    setActiveItemId(itemId || g.items[0].id);
    if (zoom) {
      // Fit the map to this country's tell (WorldMap computes the zoom from the feature).
      setFocus({ lng: g.lng, lat: g.lat, featureId: g.featureId, nonce: `${slug}-${Date.now()}-${Math.random()}` });
    }
  };

  const startQuiz = () => {
    if (!pool.length) return;
    const q = makeQuestion(pool, lastSlugRef.current);
    lastSlugRef.current = q.item.slug;
    setQuiz({ q, picked: null, correct: 0, total: 0, streak: 0, best: 0 });
  };

  // A new level changes the pool, so restart any quiz in progress.
  useEffect(() => {
    if (mode === 'quiz') {
      lastSlugRef.current = null;
      startQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  // A single-country focus has no distractor countries, so the in-tab quiz steps aside.
  useEffect(() => {
    if (country && mode === 'quiz') setMode('study');
  }, [country, mode]);

  const switchMode = (next) => {
    setMode(next);
    if (next === 'quiz' && !quiz) startQuiz();
  };

  const pickAnswer = (slug) => {
    if (!quiz || quiz.picked) return;
    setQuiz((prev) => {
      const isRight = slug === prev.q.item.slug;
      const streak = isRight ? prev.streak + 1 : 0;
      return {
        ...prev,
        picked: slug,
        correct: prev.correct + (isRight ? 1 : 0),
        total: prev.total + 1,
        streak,
        best: Math.max(prev.best, streak),
      };
    });
  };

  const nextQuestion = () => {
    if (!pool.length) return;
    const q = makeQuestion(pool, lastSlugRef.current);
    lastSlugRef.current = q.item.slug;
    setQuiz((prev) => ({ ...prev, q, picked: null }));
  };

  const onCountryClick = (featureId) => {
    const slug = featureToSlug[featureId];
    if (slug) selectCountry(slug);
  };

  return (
    <div className="bollards-tab">
      <ChapterHead
        tabId="bollards"
        title="Bollards"
        theme="dark"
        accent="var(--lime)"
        deck={briefFor('bollards', level).deck}
        stats={[
          { value: items.length, label: 'bollard specimens' },
          { value: groups.size, label: groups.size === 1 ? 'country' : 'countries' },
        ]}
      >
        <div className="shell bollard-toolbar">
          <div className="segmented" role="group" aria-label="Bollard mode">
            <button type="button" className={mode === 'study' ? 'is-on' : ''} aria-pressed={mode === 'study'} onClick={() => switchMode('study')}>
              <BookOpen size={16} /> Study the map
            </button>
            {!country && (
              <button type="button" className={mode === 'quiz' ? 'is-on' : ''} aria-pressed={mode === 'quiz'} onClick={() => switchMode('quiz')}>
                <Shuffle size={16} /> Quiz me
              </button>
            )}
          </div>
          <p className="bollard-toolbar-note">
            {mode === 'study'
              ? 'Click a pin or a shaded country to zoom to it, or pick from the shelf. Reset on the map returns to the whole world.'
              : `One bollard. Four countries. ${info.label} clues only.`}
          </p>
        </div>
        <LevelBar level={level} count={items.length} total={allItems.length} noun="bollard clues" />
      </ChapterHead>

      <FieldBrief tabId="bollards" level={level} atlas={atlas} />

      {mode === 'study' && group ? (
        <>
          <section className="bollard-stage on-dark theme-dark">
            <div className="shell bollard-grid">
              <div className="bollard-mapcol" ref={mapRef}>
                <div className="bollard-map-head">
                  <span className="mono">Bollard map</span>
                  <span className="mono bollard-map-count">
                    {sortedGroups.length} {sortedGroups.length === 1 ? 'country' : 'countries'} plotted
                  </span>
                </div>
                <WorldMap
                  theme="dark"
                  pins={pins}
                  fills={fills}
                  onPinClick={(slug) => selectCountry(slug)}
                  onCountryClick={onCountryClick}
                  focus={focus}
                  ariaLabel="World map showing countries with bollard clues; click a pin or a shaded country to open its clues"
                  className="bollard-map"
                  legend={
                    <div className="map-key">
                      <span><i className="key-dot" /> Bollard clue</span>
                      <span><i className="key-swatch key-swatch--shade" /> Tagged country</span>
                      <span><i className="key-swatch key-swatch--selected" /> Selected</span>
                    </div>
                  }
                />
                <div className="bollard-maphint">
                  <span>Click a pin or shaded country</span>
                  <span>Scroll to zoom</span>
                  <span>Drag to pan</span>
                  <span>Double-click to zoom in</span>
                </div>
              </div>

              <aside className="bollard-panel" aria-live="polite">
                <header className="bp-head">
                  <div>
                    <p className="bp-code">
                      {group.code} <span>/</span> {group.continent} <span>/</span> {group.items.length}{' '}
                      {group.items.length === 1 ? 'specimen' : 'specimens'}
                    </p>
                    <h2>{group.country}</h2>
                  </div>
                  <a
                    className="bp-source"
                    href={`https://www.plonkit.net/${group.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open the ${group.country} guide on Plonk It`}
                  >
                    Plonk It <ArrowUpRight size={15} />
                  </a>
                </header>

                <div className="bp-scroll">
                  <figure className="bp-figure">
                    <img
                      key={activeItem.id}
                      src={activeItem.image}
                      alt={`${group.country} bollard clue`}
                      className="bp-img"
                    />
                    <span className="bp-figure-tag">
                      {group.items.length > 1
                        ? `${group.items.findIndex((i) => i.id === activeItem.id) + 1} / ${group.items.length}`
                        : 'Single specimen'}
                    </span>
                  </figure>

                  {group.items.length > 1 && (
                    <div className="bp-variants" role="group" aria-label={`${group.country} bollard variants`}>
                      {group.items.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`bp-variant ${item.id === activeItem.id ? 'is-active' : ''}`}
                          onClick={() => setActiveItemId(item.id)}
                          aria-label={`Show ${group.country} bollard variant ${idx + 1}`}
                          aria-pressed={item.id === activeItem.id}
                        >
                          <img src={item.image} alt="" loading="lazy" />
                          <span>{idx + 1}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="bp-text" key={activeItem.id}>
                    {level === 'advanced' && activeItem.level === 3 && <span className="deep-tag">Deep cut · regional</span>}
                    <RichText text={activeItem.text} />
                  </div>

                  <div className="bp-foot">
                    {activeItem.imageLink && activeItem.imageLink !== '#' ? (
                      <a className="bp-pinlink" href={activeItem.imageLink} target="_blank" rel="noreferrer">
                        Source location <ArrowUpRight size={14} />
                      </a>
                    ) : (
                      <span className="bp-pinlink bp-pinlink--muted">No source pin in guide</span>
                    )}
                    <span className="bp-coords">
                      {Math.abs(group.lat).toFixed(1)}°{group.lat >= 0 ? 'N' : 'S'} · {Math.abs(group.lng).toFixed(1)}°
                      {group.lng >= 0 ? 'E' : 'W'}
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          </section>

          <section className="bollard-shelf on-dark theme-dark" aria-label="Bollard specimen shelf">
            <div className="shell">
              <div className="shelf-head">
                <h2>The bollard shelf</h2>
                <p>
                  Every country with a tagged bollard clue in this cut, in one scroll. Select a card to jump the map to it.
                </p>
              </div>
              <div className="shelf-track">
                {sortedGroups.map((g) => {
                  const thumb = g.items[0];
                  const isActive = g.slug === selectedSlug;
                  return (
                    <button
                      key={g.slug}
                      type="button"
                      className={`shelf-card ${isActive ? 'is-active' : ''}`}
                      onClick={() => {
                        selectCountry(g.slug);
                        if (mapRef.current) mapRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      aria-pressed={isActive}
                    >
                      <span className="shelf-thumb">
                        <img src={thumb.image} alt="" loading="lazy" />
                      </span>
                      <span className="shelf-info">
                        <span className="shelf-code">{g.code}</span>
                        <span className="shelf-name">{g.country}</span>
                        <span className="shelf-sub">
                          {g.items.length} {g.items.length === 1 ? 'variant' : 'variants'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="bollard-notes section" aria-labelledby="nuance-title">
            <div className="shell">
              <div className="bollard-notes-head">
                <h2 id="nuance-title">
                  The nuance is in
                  <br />
                  the detail.
                </h2>
                <p>
                  {level === 'beginner'
                    ? 'Three habits that make the post easier to read. The lookalike lab and key tree open at Intermediate.'
                    : 'Lookalike bollards, side by side. Each card pairs the full clues with zoomed crops of the tell that separates them — open any photo for the full Plonk It tip.'}
                </p>
              </div>

              {level !== 'beginner' && (
                <>
              <DichotomousKey def={DICHOTOMOUS_KEYS.bollards} accent="var(--lime)" />

              {nuances.length > 0 && (
                <div className="nuance-grid">
                  {nuances.map((n) => (
                  <article key={n.id} className="nuance-card">
                    <header className="nuance-head">
                      <span className="nuance-num" aria-hidden="true">
                        {n.num}
                      </span>
                      <div className="nuance-head-copy">
                        <h3>{n.title}</h3>
                        <p className="nuance-sub">{n.sub}</p>
                      </div>
                      <p className="nuance-intro">{n.intro}</p>
                    </header>
                    <div className="nuance-pair">
                      {n.sides.map((side) => {
                        const clue = findClue(allItems, side);
                        return (
                          <div key={side.slug} className="nuance-side">
                            <button
                              type="button"
                              className="nuance-photo"
                              onClick={() => clue && setDrawerItem(clue)}
                              aria-label={`Open the full ${side.name} bollard clue`}
                            >
                              {clue ? (
                                <img src={clue.image} alt={`${side.name} bollard clue`} loading="lazy" />
                              ) : (
                                <span className="img-placeholder" />
                              )}
                              <span className="nuance-id">
                                <b>{side.flag}</b>
                                {side.name}
                              </span>
                              <span className="nuance-open">
                                Open clue <ArrowUpRight size={14} />
                              </span>
                            </button>
                            <figure className="nuance-detail">
                              <img
                                src={side.detail}
                                alt={`${side.name} close-up: ${side.detailCaption}`}
                                loading="lazy"
                              />
                              <figcaption>{side.detailCaption}</figcaption>
                            </figure>
                          </div>
                        );
                      })}
                    </div>
                    <p className="nuance-tell">
                      <span>Tell</span>
                      {n.tell}
                    </p>
                  </article>
                ))}
                </div>
              )}
                </>
              )}

              <div className="bollard-notes-more">
                <h3>Three habits that still apply.</h3>
                <div className="bollard-notes-grid">
                  <article className="note-col">
                    <span className="note-mark note-mark--lime" aria-hidden="true" />
                    <h4>Read the reflector, not the post.</h4>
                    <p>
                      Two countries can use almost the same white body. What separates them is the reflector’s shape,
                      colour and placement: a red band all the way around, a grey strip on the back, a diamond on top, or
                      a single orange dot.
                    </p>
                  </article>
                  <article className="note-col">
                    <span className="note-mark note-mark--orange" aria-hidden="true" />
                    <h4>Designs travel with history.</h4>
                    <p>
                      French bollards turn up in Senegal and Réunion. Italian designs appear in Albania and San Marino.
                      Spanish and French styles overlap along the Pyrenees. A familiar shape is a starting point, not a
                      final answer.
                    </p>
                  </article>
                  <article className="note-col">
                    <span className="note-mark note-mark--blue" aria-hidden="true" />
                    <h4>Big countries switch styles.</h4>
                    <p>
                      The United States, Australia, Germany, Japan and Sweden all change bollard details by state,
                      region or prefecture. Switch to Advanced to see those regional variants on the map.
                    </p>
                  </article>
                </div>
              </div>

              <p className="tab-credit">
                Specimens and guide text from Plonk It’s public country guides. Each card links back to its source
                guide; photographs belong to the original contributors.
              </p>
            </div>
          </section>
        </>
      ) : mode === 'quiz' ? (
        <QuizStage
          quiz={quiz}
          levelLabel={info.label}
          onPick={pickAnswer}
          onNext={nextQuestion}
          onReset={startQuiz}
          onBack={() => switchMode('study')}
        />
      ) : (
        <section className="bollard-stage on-dark theme-dark bollard-empty-stage">
          <div className="shell">
            <div className="poles-empty">
              <h2>No bollard clues for {focusGuide?.title || 'this country'} in this cut.</h2>
              <p>
                Switch player level in the header to add starter or deep-cut clues, or clear the country picker to see
                every bollard clue.
              </p>
            </div>
          </div>
        </section>
      )}

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label="Bollard clue" />
    </div>
  );
}

function QuizStage({ quiz, levelLabel, onPick, onNext, onReset, onBack }) {
  if (!quiz) return null;
  const { q, picked, correct, total, streak, best } = quiz;
  const answered = Boolean(picked);
  const isRight = picked === q.item.slug;
  const optionState = (slug) => {
    if (!answered) return '';
    if (slug === q.item.slug) return 'is-correct';
    if (slug === picked) return 'is-wrong';
    return 'is-muted';
  };

  return (
    <section className="bollard-stage bollard-quiz on-dark theme-dark">
      <div className="shell quiz-grid">
        <div className="quiz-photo-col">
          <div className="quiz-photo-head">
            <span className="mono">Name that country · {levelLabel}</span>
            <span className="quiz-score">
              {correct}/{total} correct <i /> best streak {best}
            </span>
          </div>
          <figure className="quiz-figure">
            <img
              key={q.item.id}
              className={q.item.w === 1000 && q.item.h === 491 ? 'is-composite' : undefined}
              src={q.item.image}
              alt="Bollard clue"
            />
          </figure>
          <p className="quiz-figure-hint">No country label. No map pin. Just the post.</p>
        </div>

        <div className="quiz-panel">
          <div className="quiz-panel-top">
            <span className="quiz-streak">
              {streak > 0 ? `${streak} in a row` : total > 0 ? 'Streak reset' : 'Fresh round'}
            </span>
            <button type="button" className="quiz-reset" onClick={onReset}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <h2>{answered ? (isRight ? 'Called it.' : 'Not quite.') : 'Where is this bollard from?'}</h2>
          <p className="quiz-sub">
            {answered
              ? isRight
                ? `That is the ${q.item.country} tell.`
                : `It belongs to ${q.item.country}. Here is what gives it away.`
              : 'Pick one of the four countries. The answer will talk you through the tell.'}
          </p>

          <div className="quiz-options">
            {q.options.map((opt, idx) => (
              <button
                key={opt.slug}
                type="button"
                className={`quiz-option ${optionState(opt.slug)}`}
                disabled={answered}
                onClick={() => onPick(opt.slug)}
              >
                <span className="quiz-option-letter">{String.fromCharCode(65 + idx)}</span>
                <span className="quiz-option-name">{opt.country}</span>
                {answered && opt.slug === q.item.slug && <Check size={19} strokeWidth={2.4} />}
                {answered && opt.slug === picked && !isRight && <X size={19} strokeWidth={2.4} />}
              </button>
            ))}
          </div>

          {answered && (
            <div className="quiz-reveal">
              <div className="quiz-reveal-head">
                <img src={q.item.image} alt="" />
                <div>
                  <span className="mono">
                    {q.item.code} / {q.item.country}
                  </span>
                  <strong>The tell</strong>
                </div>
              </div>
              <RichText text={q.item.text} className="quiz-rich" />
              <div className="quiz-reveal-actions">
                <button type="button" className="quiz-back" onClick={onBack}>
                  Back to the map
                </button>
                <button type="button" className="btn btn-ink" onClick={onNext}>
                  Next bollard <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}

          {!answered && (
            <div className="quiz-panel-foot">
              <span>{q.options.length} options</span>
              <button type="button" className="quiz-back" onClick={onBack}>
                Back to the map
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
