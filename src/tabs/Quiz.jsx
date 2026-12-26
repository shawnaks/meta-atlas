import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, RotateCcw, X } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import RichText from '../components/RichText.jsx';
import { levelInfo, QUIZ_CATEGORIES } from '../lib/levels.js';
import { SIGN_TYPE_LABELS } from '../lib/signTypes.js';
import { focusGuideFor } from '../lib/countryFocus.js';

const STOP_LABELS = {
  gen2: 'Gen 2',
  gen3: 'Gen 3',
  gen4: 'Gen 4',
  smallcam: 'Smallcam',
  lowcam: 'Lowcam',
  car: 'Car meta',
  unofficial: 'Ari & unofficial',
};
const GROUND_LABELS = { landscape: 'Landscape', architecture: 'Architecture', vegetation: 'Vegetation' };
const ROAD_LABELS = { line: 'Road lines', rail: 'Guardrail' };

const STATS_KEY = 'meta-atlas-quiz-stats';
const MISSED_KEY = 'meta-atlas-quiz-missed';
const REVEALED = '__reveal__';

/** Plonk It composite tips (photo + locator map) are 1000x491; crop the map panel out in quiz photos. */
const isMapComposite = (item) => item?.w === 1000 && item?.h === 491;

function readStats() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(STATS_KEY));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}
function writeStats(stats) {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    /* storage can be blocked; the round still works for this visit */
  }
}
function readMissed() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(MISSED_KEY));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}
function writeMissed(ids) {
  try {
    window.localStorage.setItem(MISSED_KEY, JSON.stringify(ids));
  } catch {
    /* storage can be blocked */
  }
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function decorate(item, group, groupLabel, tag, href) {
  return { ...item, qid: `${group}:${item.id}`, group, groupLabel, tag, href };
}

/** Level-filtered pools for every quiz category (specific types + general). */
function buildGroups(atlas, level) {
  const tier = levelInfo(level).tier;
  const of = (arr) => (arr || []).filter((i) => i.level <= tier && i.image);
  return {
    bollards: of(atlas.tabs.bollards).map((i) => decorate(i, 'bollards', 'Bollards', 'Bollard clue', '#bollards')),
    poles: of(atlas.tabs.poles).map((i) => decorate(i, 'poles', 'Poles', 'Pole clue', '#poles')),
    signs: of(atlas.tabs.signage.signs).map((i) =>
      decorate(i, 'signs', 'Road signs', `Road sign · ${SIGN_TYPE_LABELS[i.signType] || 'Sign'}`, '#signage'),
    ),
    language: of(atlas.tabs.signage.language).map((i) =>
      decorate(i, 'language', 'Words & script', 'Language clue', '#signage'),
    ),
    plates: of(atlas.tabs.signage.plates).map((i) => decorate(i, 'plates', 'License plates', 'License plate', '#signage')),
    roadcraft: [
      ...of(atlas.tabs.roadcraft).map((i) =>
        decorate(
          i,
          'roadcraft',
          'Roadcraft',
          `Roadcraft · ${(i.kinds || []).map((k) => ROAD_LABELS[k] || k).join(' / ')}`,
          '#roadcraft',
        ),
      ),
      ...of(atlas.tabs.furniture).map((i) =>
        decorate(i, 'roadcraft', 'Roadcraft', 'Roadcraft · Street furniture', '#roadcraft/furniture'),
      ),
    ],
    ground: of(atlas.tabs.ground).map((i) =>
      decorate(i, 'ground', 'Ground', `Ground · ${GROUND_LABELS[i.theme] || i.theme}`, '#ground'),
    ),
    camera: of(atlas.tabs.camera).map((i) =>
      decorate(i, 'camera', 'Camera', `Camera · ${STOP_LABELS[i.primaryStop] || i.primaryStop}`, '#camera'),
    ),
  };
}

/** Prefer distractors from the same continent as the answer so the quiz tests the meta, not the map. */
function buildQuestion(item, pool, allCountries) {
  const sameContinent = shuffle([
    ...new Set(pool.filter((i) => i.continent === item.continent).map((i) => i.country).filter((c) => c !== item.country)),
  ]).slice(0, 3);
  const others = [...sameContinent];
  if (others.length < 3) {
    const extra = shuffle(allCountries.filter((c) => c !== item.country && !others.includes(c)));
    while (others.length < 3 && extra.length) others.push(extra.pop());
  }
  return { item, options: shuffle([item.country, ...others]) };
}

function pickQuestion(groups, category, seen, allCountries, tier, onlyQids = null) {
  let pools = groups;
  if (onlyQids) {
    pools = {};
    for (const [k, arr] of Object.entries(groups)) {
      const keep = arr.filter((i) => onlyQids.has(i.qid));
      if (keep.length) pools[k] = keep;
    }
  }
  const keys = Object.keys(pools).filter((k) => pools[k].length > 0);
  if (!keys.length) return null;
  const allItems = keys.flatMap((k) => pools[k]);
  const preferDeep = tier === 3;
  const unseenIn = (pool) => {
    const deep = preferDeep ? pool.filter((i) => i.level === 3 && !seen.has(i.qid)) : [];
    return deep.length ? deep : pool.filter((i) => !seen.has(i.qid));
  };

  if (category !== 'general') {
    const pool = pools[category] || [];
    if (!pool.length) return null;
    let candidates = unseenIn(pool);
    if (!candidates.length) {
      seen.clear();
      candidates = unseenIn(pool);
    }
    const item = candidates[Math.floor(Math.random() * candidates.length)];
    seen.add(item.qid);
    return buildQuestion(item, pool, allCountries);
  }

  // General meta: pick a meta type first so one family cannot dominate the mix.
  let openGroups = keys.filter((k) =>
    preferDeep && pools[k].some((i) => i.level === 3 && !seen.has(i.qid))
      ? true
      : pools[k].some((i) => !seen.has(i.qid)),
  );
  if (!openGroups.length) {
    seen.clear();
    openGroups = keys;
  }
  const key = openGroups[Math.floor(Math.random() * openGroups.length)];
  const pool = pools[key];
  let candidates = unseenIn(pool);
  if (!candidates.length) candidates = pool;
  const item = candidates[Math.floor(Math.random() * candidates.length)];
  seen.add(item.qid);
  return buildQuestion(item, allItems, allCountries);
}

const freshQuiz = (q, seed = {}) => ({
  q,
  picked: null,
  correct: seed.correct || 0,
  total: seed.total || 0,
  streak: 0,
  best: seed.best || 0,
});

export default function Quiz({ atlas = atlasData, level = 'intermediate', country = '', onCountryChange }) {
  const info = levelInfo(level);
  const focusTitle = focusGuideFor(atlas, country)?.title || '';
  const groups = useMemo(() => buildGroups(atlas, level), [atlas, level]);
  const allCountries = useMemo(
    () => [...new Set(Object.values(groups).flatMap((pool) => pool.map((i) => i.country)))].sort(),
    [groups],
  );
  const totalPool = useMemo(() => Object.values(groups).reduce((sum, pool) => sum + pool.length, 0), [groups]);
  const allLevelsTotal = useMemo(() => {
    const s = atlas.tabs.signage;
    return (
      atlas.tabs.bollards.length +
      atlas.tabs.poles.length +
      s.signs.length +
      s.language.length +
      s.plates.length +
      atlas.tabs.roadcraft.length +
      (atlas.tabs.furniture || []).length +
      atlas.tabs.ground.length +
      atlas.tabs.camera.length
    );
  }, [atlas]);

  const [category, setCategory] = useState('general');
  const [review, setReview] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [missedTick, setMissedTick] = useState(0);
  const seenRef = useRef(new Set());
  const activeCategory = QUIZ_CATEGORIES.find((c) => c.id === category) || QUIZ_CATEGORIES[0];
  const poolSize = category === 'general' ? totalPool : (groups[category] || []).length;

  const missedSet = useMemo(() => new Set(readMissed()), [missedTick]);
  const reviewIds = useMemo(() => {
    const pools = category === 'general' ? Object.values(groups) : [groups[category] || []];
    const ids = new Set();
    for (const pool of pools) for (const it of pool) if (missedSet.has(it.qid)) ids.add(it.qid);
    return ids;
  }, [groups, category, missedSet]);

  // Persisted lifetime stats only apply outside review mode.
  const saved = review ? null : readStats()[category] || null;

  // New level, category or review toggle -> fresh question with the matching pool.
  useEffect(() => {
    seenRef.current = new Set();
    const ids = review ? new Set(readMissed()) : null;
    if (review) {
      const scoped = new Set();
      for (const it of category === 'general' ? Object.values(groups).flat() : groups[category] || []) {
        if (ids.has(it.qid)) scoped.add(it.qid);
      }
      if (!scoped.size) {
        setReview(false);
        return;
      }
      const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier, scoped);
      setQuiz(q ? freshQuiz(q) : null);
      return;
    }
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    setQuiz(q ? freshQuiz(q, readStats()[category] || {}) : null);
  }, [groups, category, allCountries, info.tier, review]);

  // Country focus drill: one country's clues as flashcards (there is no single-country multiple choice).
  const countryPool = useMemo(
    () => (country ? Object.values(groups).flat().filter((i) => i.slug === country && i.image) : []),
    [groups, country],
  );
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillShown, setDrillShown] = useState(false);
  useEffect(() => {
    setDrillIdx(0);
    setDrillShown(false);
  }, [country, level]);
  const drillItem = countryPool.length ? countryPool[drillIdx % countryPool.length] : null;
  const nextDrill = () => {
    setDrillShown(false);
    setDrillIdx((i) => (countryPool.length ? (i + 1) % countryPool.length : 0));
  };

  const recordAnswer = (next, isRight) => {
    if (!review) {
      const stats = readStats();
      stats[category] = { correct: next.correct, total: next.total, best: next.best };
      writeStats(stats);
    }
    const item = next.q.item;
    const missed = readMissed();
    if (isRight) {
      if (missed.includes(item.qid)) {
        writeMissed(missed.filter((id) => id !== item.qid));
        setMissedTick((t) => t + 1);
      }
    } else if (!missed.includes(item.qid)) {
      missed.push(item.qid);
      writeMissed(missed);
      setMissedTick((t) => t + 1);
    }
  };

  const restart = () => {
    if (review) {
      const ids = new Set(readMissed());
      const q = pickQuestion(groups, category, new Set(), allCountries, info.tier, ids);
      if (!q) {
        setReview(false);
        return;
      }
      setQuiz(freshQuiz(q));
      return;
    }
    const stats = readStats();
    delete stats[category];
    writeStats(stats);
    seenRef.current = new Set();
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    setQuiz(q ? freshQuiz(q) : null);
  };

  const nextQuestion = () => {
    if (review) {
      const ids = new Set(readMissed());
      const q = pickQuestion(groups, category, new Set(), allCountries, info.tier, ids);
      if (!q) {
        setReview(false);
        return;
      }
      setQuiz((prev) => (prev ? { ...prev, q, picked: null } : freshQuiz(q)));
      return;
    }
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    if (q) setQuiz((prev) => (prev ? { ...prev, q, picked: null } : freshQuiz(q)));
  };

  const pickAnswer = (pickedCountry) => {
    if (!quiz || quiz.picked) return;
    const isRight = pickedCountry === quiz.q.item.country;
    const streak = isRight ? quiz.streak + 1 : 0;
    const next = {
      ...quiz,
      picked: pickedCountry,
      correct: quiz.correct + (isRight ? 1 : 0),
      total: quiz.total + 1,
      streak,
      best: Math.max(quiz.best, streak),
    };
    setQuiz(next);
    recordAnswer(next, isRight);
  };

  const revealAnswer = () => {
    if (!quiz || quiz.picked) return;
    const next = { ...quiz, picked: REVEALED, total: quiz.total + 1, streak: 0 };
    setQuiz(next);
    recordAnswer(next, false);
  };

  const optionState = (optionCountry) => {
    if (!quiz || !quiz.picked) return '';
    if (optionCountry === quiz.q.item.country) return 'is-correct';
    if (optionCountry === quiz.picked) return 'is-wrong';
    return 'is-muted';
  };

  const answered = Boolean(quiz?.picked);
  const isRight = answered && quiz.picked === quiz.q.item.country;
  const revealed = quiz?.picked === REVEALED;
  const qTag = quiz
    ? info.tier === 3 && quiz.q.item.level === 3
      ? `${quiz.q.item.tag} · Deep cut`
      : quiz.q.item.tag
    : '';

  return (
    <div className="quiz-tab">
      <ChapterHead
        tabId="quiz"
        title="Quiz"
        theme="dark"
        accent="var(--lime)"
        deck={briefFor('quiz', level).deck}
        stats={[
          { value: totalPool, label: 'clues in your pool' },
          { value: allCountries.length, label: 'countries' },
          { value: QUIZ_CATEGORIES.length, label: 'quiz categories' },
        ]}
      >
        <LevelBar
          level={level}
          count={totalPool}
          total={allLevelsTotal}
          noun="quiz clues"
          note="Every question is drawn from the category below at your level; scores and missed clues are saved in this browser."
        />
      </ChapterHead>

      <FieldBrief tabId="quiz" level={level} atlas={atlas} />

      {focusTitle ? (
        <section className="quiz-stage on-dark theme-dark">
          <div className="shell">
            <div className="quiz-drill">
              <div className="quiz-drill-head">
                <p className="quiz-cats-label mono">
                  Country drill · {focusTitle} · {countryPool.length} {countryPool.length === 1 ? 'clue' : 'clues'} in this cut
                </p>
                <button type="button" className="quiz-back" onClick={() => onCountryChange?.('')}>
                  Show all countries
                </button>
              </div>
              {drillItem ? (
                <div className="quiz-grid quizx-grid">
                  <div className="quiz-photo-col">
                    <div className="quiz-photo-head">
                      <span className="mono">{drillItem.tag}</span>
                      <span className="quiz-score">
                        {drillIdx + 1} / {countryPool.length} <i /> {info.label}
                      </span>
                    </div>
                    <figure className="quiz-figure quizx-figure">
                      <img
                        key={drillItem.qid}
                        className={isMapComposite(drillItem) ? 'is-composite' : undefined}
                        src={drillItem.image}
                        alt={`${drillItem.groupLabel} clue`}
                      />
                      <span className="quizx-tag">{drillItem.tag}</span>
                    </figure>
                    <p className="quiz-figure-hint">
                      One country only: name the clue, then try to place it inside {focusTitle} before revealing the tell.
                    </p>
                  </div>
                  <div className="quiz-panel">
                    <h2>{drillShown ? 'The tell.' : `What gives ${focusTitle} away here?`}</h2>
                    {drillShown ? (
                      <>
                        <p className="quiz-sub">
                          Read the tell and note the region it names — then recall it again on the next clue.
                        </p>
                        <div className="quiz-reveal quiz-drill-reveal">
                          <div className="quiz-reveal-head">
                            <img src={drillItem.image} alt="" />
                            <div>
                              <span className="mono">
                                {drillItem.code} / {drillItem.country}
                              </span>
                              <strong>{drillItem.tag}</strong>
                            </div>
                          </div>
                          <RichText text={drillItem.text} className="quiz-rich" />
                          <div className="quiz-reveal-actions">
                            <a className="quiz-back quizx-study" href={drillItem.href}>
                              Study {drillItem.groupLabel} <ArrowUpRight size={14} />
                            </a>
                            <button type="button" className="btn btn-ink" onClick={nextDrill}>
                              Next clue <ArrowRight size={17} />
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="quiz-sub">
                          A flashcard built from {focusTitle}’s own clues. The multiple-choice quiz needs more than one
                          country, so under a country focus it becomes a reveal-the-tell drill.
                        </p>
                        <div className="quiz-reveal-actions quiz-drill-actions">
                          <button type="button" className="btn btn-lime" onClick={() => setDrillShown(true)}>
                            Show the tell <ArrowRight size={17} />
                          </button>
                          <button type="button" className="quiz-back" onClick={nextDrill}>
                            Skip this clue
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : (
                <div className="poles-empty quizx-empty">
                  <h2>No clues for {focusTitle} in this cut yet.</h2>
                  <p>Switch player level in the header to add this country’s clues, or show all countries to play the quiz.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
      <section className="quiz-stage on-dark theme-dark">
        <div className="shell">
          <div className="quiz-cats" role="group" aria-label="Choose what to be quizzed on">
            <p className="quiz-cats-label mono">Quiz me on</p>
            <div className="quiz-cat-row">
              {QUIZ_CATEGORIES.map((c) => {
                const count = c.id === 'general' ? totalPool : (groups[c.id] || []).length;
                const on = !review && c.id === category;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`quiz-cat ${on ? 'is-on' : ''}`}
                    aria-pressed={on}
                    disabled={count === 0}
                    onClick={() => {
                      if (c.id !== category || review) {
                        setReview(false);
                        setCategory(c.id);
                      }
                    }}
                  >
                    <span className="quiz-cat-name">{c.label}</span>
                    <span className="quiz-cat-count">{count}</span>
                  </button>
                );
              })}
              {reviewIds.size > 0 && (
                <button
                  type="button"
                  className={`quiz-cat quiz-cat--review ${review ? 'is-on' : ''}`}
                  aria-pressed={review}
                  onClick={() => setReview((r) => !r)}
                >
                  <span className="quiz-cat-name">Review missed</span>
                  <span className="quiz-cat-count">{reviewIds.size}</span>
                </button>
              )}
            </div>
            <p className="quiz-cats-hint">
              {review
                ? `Reviewing ${reviewIds.size} missed ${reviewIds.size === 1 ? 'clue' : 'clues'} — answer one right to clear it.`
                : category === 'general'
                  ? info.tier === 3
                    ? 'General meta mixes every family and leads with deep regional cuts.'
                    : 'General meta mixes every family so one clue type cannot take over.'
                  : `${activeCategory.label} only — ${info.label} cut.`}
              {saved && saved.total > 0 ? ` · Saved ${saved.correct}/${saved.total} correct, best streak ${saved.best}` : ''}
            </p>
          </div>

          {quiz ? (
            <div className="quiz-grid quizx-grid">
              <div className="quiz-photo-col">
                <div className="quiz-photo-head">
                  <span className="mono">{qTag}</span>
                  <span className="quiz-score">
                    {quiz.correct}/{quiz.total} correct <i /> best streak {quiz.best}
                  </span>
                </div>
                <figure className="quiz-figure quizx-figure">
                  <img
                    key={quiz.q.item.qid}
                    className={isMapComposite(quiz.q.item) ? 'is-composite' : undefined}
                    src={quiz.q.item.image}
                    alt={`${quiz.q.item.groupLabel} clue`}
                  />
                  <span className="quizx-tag">{qTag}</span>
                </figure>
                <p className="quiz-figure-hint">
                  {isMapComposite(quiz.q.item)
                    ? 'No country label. No map pin — the locator map is cropped out.'
                    : 'No country label. No map pin. Name the country from the clue, then read the tell.'}
                </p>
              </div>

              <div className="quiz-panel">
                <div className="quiz-panel-top">
                  <span className="quiz-streak">
                    {quiz.streak > 0
                      ? `${quiz.streak} in a row`
                      : quiz.total > 0
                        ? 'Streak reset'
                        : 'Fresh round'}
                  </span>
                  <button type="button" className="quiz-reset" onClick={restart} title="Reset the saved score for this category">
                    <RotateCcw size={14} /> Reset score
                  </button>
                </div>

                <h2>{answered ? (isRight ? 'Called it.' : revealed ? 'The reveal.' : 'Not quite.') : 'Which country is this clue from?'}</h2>
                <p className="quiz-sub">
                  {answered
                    ? isRight
                      ? `That is the ${quiz.q.item.country} tell.`
                      : `It belongs to ${quiz.q.item.country}. Here is what gives it away.`
                    : `${activeCategory.label} · ${info.label}. Pick one of the four countries; the distractors come from the same continent where possible.`}
                </p>

                <div className="quiz-options">
                  {quiz.q.options.map((country, idx) => (
                    <button
                      key={country}
                      type="button"
                      className={`quiz-option ${optionState(country)}`}
                      disabled={answered}
                      onClick={() => pickAnswer(country)}
                    >
                      <span className="quiz-option-letter">{String.fromCharCode(65 + idx)}</span>
                      <span className="quiz-option-name">{country}</span>
                      {answered && country === quiz.q.item.country && <Check size={19} strokeWidth={2.4} />}
                      {answered && country === quiz.picked && !isRight && <X size={19} strokeWidth={2.4} />}
                    </button>
                  ))}
                </div>

                {answered && (
                  <div className="quiz-reveal">
                    <div className="quiz-reveal-head">
                      <img src={quiz.q.item.image} alt="" />
                      <div>
                        <span className="mono">
                          {quiz.q.item.code} / {quiz.q.item.country}
                        </span>
                        <strong>{qTag}</strong>
                      </div>
                    </div>
                    <RichText text={quiz.q.item.text} className="quiz-rich" />
                    <div className="quiz-reveal-actions">
                      <a className="quiz-back quizx-study" href={quiz.q.item.href}>
                        Study {quiz.q.item.groupLabel} <ArrowUpRight size={14} />
                      </a>
                      <button type="button" className="btn btn-ink" onClick={nextQuestion}>
                        Next clue <ArrowRight size={17} />
                      </button>
                    </div>
                  </div>
                )}

                {!answered && (
                  <div className="quiz-panel-foot">
                    <button type="button" className="quiz-back" onClick={revealAnswer}>
                      Don’t know? Show answer
                    </button>
                    <span>{quiz.q.options.length} options · {poolSize} clues</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="poles-empty quizx-empty">
              <h2>No clues in this cut yet.</h2>
              <p>Pick another category, or switch player level in the header.</p>
            </div>
          )}
        </div>
      </section>
      )}
    </div>
  );
}
