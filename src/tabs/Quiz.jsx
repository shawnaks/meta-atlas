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
    plates: of(atlas.tabs.signage.plates).map((i) => decorate(i, 'plates', 'Licence plates', 'Licence plate', '#signage')),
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

function buildQuestion(item, pool, allCountries) {
  const others = shuffle([...new Set(pool.map((i) => i.country).filter((c) => c !== item.country))]).slice(0, 3);
  if (others.length < 3) {
    const extra = shuffle(allCountries.filter((c) => c !== item.country && !others.includes(c)));
    while (others.length < 3 && extra.length) others.push(extra.pop());
  }
  return { item, options: shuffle([item.country, ...others]) };
}

function pickQuestion(groups, category, seen, allCountries, tier) {
  const keys = Object.keys(groups).filter((k) => groups[k].length > 0);
  if (!keys.length) return null;
  const allItems = keys.flatMap((k) => groups[k]);
  const preferDeep = tier === 3;
  const unseenIn = (pool) => {
    const deep = preferDeep ? pool.filter((i) => i.level === 3 && !seen.has(i.qid)) : [];
    return deep.length ? deep : pool.filter((i) => !seen.has(i.qid));
  };

  if (category !== 'general') {
    const pool = groups[category] || [];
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
    preferDeep && groups[k].some((i) => i.level === 3 && !seen.has(i.qid))
      ? true
      : groups[k].some((i) => !seen.has(i.qid)),
  );
  if (!openGroups.length) {
    seen.clear();
    openGroups = keys;
  }
  const key = openGroups[Math.floor(Math.random() * openGroups.length)];
  const pool = groups[key];
  let candidates = unseenIn(pool);
  if (!candidates.length) candidates = pool;
  const item = candidates[Math.floor(Math.random() * candidates.length)];
  seen.add(item.qid);
  return buildQuestion(item, allItems, allCountries);
}

const freshQuiz = (q) => ({ q, picked: null, correct: 0, total: 0, streak: 0, best: 0 });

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
      atlas.tabs.ground.length +
      atlas.tabs.camera.length
    );
  }, [atlas]);

  const [category, setCategory] = useState('general');
  const [quiz, setQuiz] = useState(null);
  const seenRef = useRef(new Set());
  const activeCategory = QUIZ_CATEGORIES.find((c) => c.id === category) || QUIZ_CATEGORIES[0];
  const poolSize = category === 'general' ? totalPool : (groups[category] || []).length;

  // New level or category -> fresh round with the matching pool.
  useEffect(() => {
    seenRef.current = new Set();
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    setQuiz(q ? freshQuiz(q) : null);
  }, [groups, category, allCountries, info.tier]);

  const restart = () => {
    seenRef.current = new Set();
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    setQuiz(q ? freshQuiz(q) : null);
  };

  const nextQuestion = () => {
    const q = pickQuestion(groups, category, seenRef.current, allCountries, info.tier);
    if (q) setQuiz((prev) => (prev ? { ...prev, q, picked: null } : freshQuiz(q)));
  };

  const pickAnswer = (country) => {
    if (!quiz || quiz.picked) return;
    setQuiz((prev) => {
      const isRight = country === prev.q.item.country;
      const streak = isRight ? prev.streak + 1 : 0;
      return {
        ...prev,
        picked: country,
        correct: prev.correct + (isRight ? 1 : 0),
        total: prev.total + 1,
        streak,
        best: Math.max(prev.best, streak),
      };
    });
  };

  const optionState = (country) => {
    if (!quiz || !quiz.picked) return '';
    if (country === quiz.q.item.country) return 'is-correct';
    if (country === quiz.picked) return 'is-wrong';
    return 'is-muted';
  };

  const answered = Boolean(quiz?.picked);
  const isRight = answered && quiz.picked === quiz.q.item.country;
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
          note="Every question is drawn from the category below at your level."
        />
      </ChapterHead>

      <FieldBrief tabId="quiz" level={level} atlas={atlas} />

      {focusTitle ? (
        <section className="quiz-stage on-dark theme-dark">
          <div className="shell">
            <div className="quiz-focus-lock">
              <p className="quiz-cats-label mono">Country focus · {focusTitle}</p>
              <h2>Quiz needs more than one country.</h2>
              <p>
                Every question asks which country a clue belongs to, so the round pauses while {focusTitle} is the only
                country in view. Clear the focus to play with every country again.
              </p>
              <button type="button" className="btn btn-lime" onClick={() => onCountryChange?.('')}>
                Show all countries <ArrowRight size={17} />
              </button>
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
                const on = c.id === category;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`quiz-cat ${on ? 'is-on' : ''}`}
                    aria-pressed={on}
                    disabled={count === 0}
                    onClick={() => {
                      if (c.id !== category) setCategory(c.id);
                    }}
                  >
                    <span className="quiz-cat-name">{c.label}</span>
                    <span className="quiz-cat-count">{count}</span>
                  </button>
                );
              })}
            </div>
            <p className="quiz-cats-hint">
              {category === 'general'
                ? info.tier === 3
                  ? 'General meta mixes every family and leads with deep regional cuts.'
                  : 'General meta mixes every family so one clue type cannot take over.'
                : `${activeCategory.label} only — ${info.label} cut.`}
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
                  <img key={quiz.q.item.qid} src={quiz.q.item.image} alt={`${quiz.q.item.groupLabel} clue`} />
                  <span className="quizx-tag">{qTag}</span>
                </figure>
                <p className="quiz-figure-hint">
                  No country label. No map pin. Name the country from the clue, then read the tell.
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
                  <button type="button" className="quiz-reset" onClick={restart}>
                    <RotateCcw size={14} /> Reset score
                  </button>
                </div>

                <h2>{answered ? (isRight ? 'Called it.' : 'Not quite.') : 'Which country is this clue from?'}</h2>
                <p className="quiz-sub">
                  {answered
                    ? isRight
                      ? `That is the ${quiz.q.item.country} tell.`
                      : `It belongs to ${quiz.q.item.country}. Here is what gives it away.`
                    : `${activeCategory.label} · ${info.label}. Pick one of the four countries; the reveal explains the clue.`}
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
                    <span>{quiz.q.options.length} options</span>
                    <span>{poolSize} clues in this pool</span>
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
