import { useEffect, useState } from 'react';
import { ArrowUpRight, Minus, Plus } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import { levelInfo } from '../lib/levels.js';

const LEVEL_NOTES = {
  beginner: {
    title: 'New / Beginner: you only need the six questions.',
    body: 'Open the first question and walk down the list. Ignore the exceptions for now — sun direction, driving side, the posts by the road, the words on signs and the camera will carry most of your early rounds.',
    links: [
      { href: '#signage/signs/stop', label: 'Start with stop & yield signs' },
      { href: '#quiz', label: 'Starter quiz' },
    ],
    open: 0,
    cta: { href: '#quiz', label: 'Try the starter quiz' },
  },
  intermediate: {
    title: 'Intermediate: turn each question into a country.',
    body: 'You already read the round. Now attach national tells to each question: bollard silhouettes, poletops, stop signs, plate colours and camera generations. Every field tab is filtered to core country-level metas for you.',
    links: [
      { href: '#bollards', label: 'Open core bollards' },
      { href: '#camera', label: 'Open camera metas' },
    ],
    open: 1,
    cta: { href: '#bollards', label: 'Start with bollards' },
  },
  advanced: {
    title: 'Advanced: once the country is locked, go regional.',
    body: 'The round routine stays the same; the last step is region-guessing. Hunt for the regional variants called out in each guide — state bollards, local road paint, city street signs and coverage quirks — collected in the Advanced cut of every tab.',
    links: [
      { href: '#bollards', label: 'Deep bollard variants' },
      { href: '#signage', label: 'Regional signage' },
    ],
    open: 2,
    cta: { href: '#quiz', label: 'Take the advanced quiz' },
  },
};

const QUESTIONS = [
  {
    id: 'sun',
    title: 'Where is the sun?',
    img: 'sun',
    body: 'If the sun sits clearly towards the south, you are likely in the Northern Hemisphere; if it is towards the north, likely the Southern Hemisphere. Near the tropics the sun can pass overhead or appear on the other side during summer, so use sun direction as a quick first cut rather than a hard rule.',
    link: { href: '#ground', label: 'More ground clues' },
  },
  {
    id: 'driving',
    title: 'Which side of the road?',
    img: 'driving',
    body: 'Cars, road signs and parked vehicles usually sit on the same side as the traffic. Left-hand traffic is a short list: Britain and its islands, Japan, much of eastern and southern Africa, the Indian subcontinent, Australasia and a handful of Caribbean and Pacific territories. When no cars are moving, check sign backs, bollards and where vehicles are parked.',
    link: { href: '#roadcraft', label: 'Open Roadcraft' },
  },
  {
    id: 'posts',
    title: 'What do the roadside posts say?',
    img: 'bollard',
    body: 'Bollards, utility poles, guardrails, signposts and paint are among the most consistent clues in the game because they sit right next to the road. Start with silhouette and material, then look closer: reflector shape and colour, pole tops, stripe patterns, stickers and how a dash is spaced. Big countries change styles by state or region, so learn the national look before the exceptions.',
    extraImg: 'poles',
    link: { href: '#bollards', label: 'Start with bollards' },
  },
  {
    id: 'words',
    title: 'What is written, and how?',
    img: 'signs',
    body: 'Language is one of the most common urban clues. Look for scripts and special letters, but also the word for “street”, bilingual signs, internet domains, flags on buildings and licence plates. Spelling can split countries that share a language, like American vs Canadian English, and plates often survive the blur as a colour or shape.',
    link: { href: '#signage', label: 'Open Signage' },
  },
  {
    id: 'land',
    title: 'What does the land look like?',
    img: 'landscape',
    body: 'Landscape, vegetation, soil, crops and architecture are strongest in rural rounds, or when the road furniture looks borrowed. Read roof shapes, wall materials, tree species, field patterns, soil colour and the skyline. One unusual house can mislead; the same style repeating across several buildings is a real clue.',
    extraImg: 'roofs',
    link: { href: '#ground', label: 'Open Ground Truth' },
  },
  {
    id: 'camera',
    title: 'Which camera took the photo?',
    img: 'cameraGens',
    body: 'Before the scenery speaks, the imagery can narrow the map: camera generation, blur shape, colour and saturation, a visible antenna or roof rack, a low mount or a trekker. Treat camera clues as situational. Check the country guide when a blur looks unusually round, the colours look too grey, or a car part appears where it should not.',
    link: { href: '#camera', label: 'Open Camera & Coverage' },
  },
];

const HOTKEYS = [
  { keys: ['W', 'S'], label: 'Move forward / backward' },
  { keys: ['A', 'D'], label: 'Pan left / right' },
  { keys: ['Drag'], label: 'Look around the panorama' },
  { keys: ['Scroll'], label: 'Zoom in / out' },
  { keys: ['R'], label: 'Return to start (moving games)' },
  { keys: ['C'], label: 'Set / return to checkpoint' },
  { keys: ['Z'], label: 'Undo last move' },
  { keys: ['N', 'N'], label: 'Point the compass north' },
  { keys: ['Space'], label: 'Lock in your guess' },
  { keys: ['Enter'], label: 'Hold with an arrow to fast move' },
  { keys: ['Shift', 'Click'], label: 'Remove your guess marker' },
];

const PRACTICE = [
  {
    title: 'Replay every miss.',
    body: 'After a wrong round, go back with the answer in mind. Find the clue you overlooked, compare your guess with the real location, and note what you would look for next time. A miss is only wasted if you close the tab.',
  },
  {
    title: 'Choose settings that teach.',
    body: 'Moving games reward learning roads, signs and regions. No-move strips that away and forces faster country recognition. NMPZ gives you one image. Competitive duels test you, but they are a slower way to learn than deliberate practice.',
  },
  {
    title: 'Drill one weakness at a time.',
    body: 'Stuck on speed? Play 10–30 second rounds. Bad at low-information rounds? Play no-move on rural maps. Weak in one region? Make a map of just those countries. In Europe, bollards and poles pay off early; in the Americas, think landscape first; in Africa, camera and coverage clues matter more.',
  },
  {
    title: 'Read, then try to recall.',
    body: 'Use the tabs like a deck: study a handful of bollards or signs, then cover the labels and try to name them from memory. Return to the original Plonk It guide whenever a clue looks important, contested, or out of date.',
  },
];

const QUICKSTART = [
  {
    title: 'Find the compass and the sun',
    body: 'Open the in-game compass or press N twice to point it north. In the Northern Hemisphere the sun sits in the south; in the Southern Hemisphere it sits in the north. Shadows fall away from the sun, so they point the other way.',
  },
  {
    title: 'Check which side traffic drives on',
    body: 'Look at parked cars, road signs and who is coming toward you. Left-hand traffic is a short list: the UK, Ireland, Japan, Australia, New Zealand, India and much of southern and eastern Africa. Most of the world drives on the right.',
  },
  {
    title: 'Move a little, then stop and commit',
    body: 'There is no bonus for exploring the whole map. Move for about 15–20 seconds, or until one clue repeats, then place your pin. If the timer is running low, guess now — an early guess beats an empty one.',
  },
  {
    title: 'Guess somewhere sensible when you are lost',
    body: 'A round is scored out of 5,000 points; a perfect five-round game is 25,000. A near miss still scores well, so when nothing fits, pick a large, well-covered country you know rather than a random spot in an ocean.',
  },
];

const GLOSSARY = [
  // Field objects first: the things you actually look at before the slang.
  {
    term: 'Bollard',
    def: 'The short post at the edge of the road that marks the verge; also called a delineator or reflector post. Shape, colour and reflector decide the country.',
  },
  {
    term: 'Reflector',
    def: 'The small coloured plastic or glass piece on a bollard, guardrail or post that bounces light back at night. Colour and position are country-specific.',
  },
  {
    term: 'Poletop',
    def: 'The top of a utility pole: crossarms, insulators and caps. Its shape is one of the most reliable country and regional clues.',
  },
  {
    term: 'Chevron',
    def: 'The arrow panel on a sharp bend. Background colour, arrow colour and shape change by country.',
  },
  {
    term: 'Route shield',
    def: 'The badge or shape that carries a road number, such as a US state highway shield or a rectangular European route box.',
  },
  {
    term: 'Guardrail',
    def: 'The metal safety barrier along the road edge. Profile, end shape and reflector colour separate countries.',
  },
  {
    term: 'Sign back',
    def: 'The rear of a road sign. Its colour, stripes and stickers are often regional or city-specific.',
  },
  {
    term: 'Kerb',
    def: 'The raised or painted edge between road and pavement; striped or painted kerbs often mark a region or city.',
  },
  {
    term: 'Meta',
    def: 'Any clue used to identify a country or region. “Meta” started as shorthand for game knowledge and now covers everything from a bollard’s reflector to a camera generation.',
  },
  { term: '5k', def: 'A perfect score in a single round, or a guess so close that it feels perfect.' },
  { term: '25k', def: 'A perfect score across all five rounds of a game, usually the goal in a moving game.' },
  {
    term: 'NMPZ',
    def: 'No Move, Pan or Zoom. You get one still image and have to commit from that alone.',
  },
  {
    term: 'No move',
    def: 'You can pan and zoom around the panorama but cannot travel down the road. The standard setting for country streaks.',
  },
  {
    term: 'Moving',
    def: 'You can travel with the arrow keys or by clicking the road. Used for pinpointing, 25k attempts and speedruns.',
  },
  {
    term: 'Pinpointable',
    def: 'Every location sits close to a distinct map feature, such as an intersection, bridge or bend, so a perfect score is possible on every round.',
  },
  {
    term: 'Coverage',
    def: 'Where Google Street View imagery exists. Also used for clues that come from how, when and with what camera the imagery was taken.',
  },
  {
    term: 'Car meta',
    def: 'Identifying a place from the Street View vehicle: the car, truck, antenna, mirrors, roof rack or the blur around it.',
  },
  {
    term: 'Smallcam',
    def: 'A smaller camera introduced in late 2024 with Gen 4 image quality, a lower mount and a fairly big circular blur with a small protrusion.',
  },
  {
    term: 'Lowcam',
    def: 'A camera mounted lower than usual, often for privacy reasons. Crops and guardrails sit higher in frame; Switzerland is the classic example.',
  },
  {
    term: 'Ari',
    def: 'Unofficial coverage. The name comes from “Autori”, a company whose coverage appeared in Finland. “Official Ari” refers to Google’s low-quality camera used in some countries.',
  },
  {
    term: 'Trekker',
    def: 'Street View captured on foot with a backpack camera. Common in parks, mountains and countries with very limited road coverage.',
  },
  {
    term: 'Tripod',
    def: 'Panoramic coverage taken from a fixed tripod, often indoors or at a landmark. Usually unofficial and rarely part of competitive maps.',
  },
  {
    term: 'Rift',
    def: 'A stitching glitch where a strip of sky looks torn or misaligned. Rare, but a known regional clue in places like Albania and Montenegro.',
  },
  {
    term: 'Hedge',
    def: 'A guess placed near the middle of the area where the location could plausibly be, rather than at one extreme, to limit how far wrong you can be.',
  },
  {
    term: 'Plonk',
    def: 'A casual guess made with little thought about the exact location. Not an insult every time, but usually a sign you settled too early.',
  },
  {
    term: 'Regionguess',
    def: 'Getting the right subdivision, province or area inside a country, rather than only the country itself.',
  },
];

const SECTIONS = [
  { id: 'manual-quickstart', label: 'First 60 seconds' },
  { id: 'manual-round', label: 'The round checklist' },
  { id: 'manual-cockpit', label: 'The cockpit' },
  { id: 'manual-practice', label: 'Training that transfers' },
  { id: 'manual-glossary', label: 'Glossary' },
];

export default function Manual({ atlas = atlasData, level = 'intermediate' }) {
  const manual = atlas.manualImages || {};
  const info = levelInfo(level);
  const note = LEVEL_NOTES[info.id] || LEVEL_NOTES.intermediate;
  const [openQ, setOpenQ] = useState(note.open);
  const [activeTerm, setActiveTerm] = useState(GLOSSARY[0].term);
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);

  useEffect(() => {
    setOpenQ(note.open);
  }, [note.open]);

  const term = GLOSSARY.find((g) => g.term === activeTerm) || GLOSSARY[0];

  const goTo = (id) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="manual-tab">
      <ChapterHead
        tabId="manual"
        title="Field Manual"
        theme="paper2"
        accent="#B9D8C4"
        deck={
          <>
            The Plonk It beginner’s guide in plain words: your first 60 seconds on any spawn, the six-question round
            routine, the controls worth knowing cold, how to practise, and the words the community uses.
          </>
        }
        stats={[
          { value: 6, label: 'round questions' },
          { value: 11, label: 'controls & hotkeys' },
          { value: GLOSSARY.length, label: 'glossary terms' },
        ]}
      >
        <LevelBar
          level={level}
          note="The six-question routine stays the same at every level; the field tabs behind each question follow your level."
        />
      </ChapterHead>

      <section className="manual-section">
        <div className="shell manual-layout">
          <aside className="manual-toc" aria-label="Field manual contents">
            <p className="manual-toc-title">Contents</p>
            <div className="manual-toc-list">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`manual-toc-btn ${activeSection === s.id ? 'is-on' : ''}`}
                  onClick={() => goTo(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="manual-toc-source">
              <span className="mono">Source guide</span>
              <a href="https://www.plonkit.net/beginners-guide" target="_blank" rel="noreferrer">
                Beginner’s Guide to GeoGuessr <ArrowUpRight size={15} />
              </a>
              <a href="https://www.plonkit.net/guide" target="_blank" rel="noreferrer">
                Plonk It guide index <ArrowUpRight size={15} />
              </a>
            </div>
          </aside>

          <div className="manual-content">
            <aside className={`manual-level manual-level--${info.id}`} aria-label={`${info.label} guidance`}>
              <div className="manual-level-copy">
                <p className="mono manual-level-tag">
                  {info.label} · {info.tierName}
                </p>
                <h2>{note.title}</h2>
                <p>{note.body}</p>
              </div>
              <div className="manual-level-links">
                {note.links.map((l) => (
                  <a key={l.href} className="btn btn-ink btn-sm" href={l.href}>
                    {l.label} <ArrowUpRight size={15} />
                  </a>
                ))}
              </div>
            </aside>

            <section id="manual-quickstart" className="manual-block manual-quickstart">
              <div className="manual-section-head">
                <h2>Your first 60 seconds.</h2>
                <p>
                  You do not need to know a single country to start scoring. Run these four checks on every round, in
                  this order — they work even when you have never seen the place before.
                </p>
              </div>
              <ol className="quickstart-grid">
                {QUICKSTART.map((q, i) => (
                  <li key={q.title} className="quickstart-item">
                    <span className="quickstart-no mono" aria-hidden="true">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <h3>{q.title}</h3>
                    <p>{q.body}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section id="manual-round" className="manual-block manual-round">
              <div className="manual-lead">
                <h2>Read the round before you read the country.</h2>
                <p>
                  Experienced players do not recognise every country from one magic clue. They run through the same
                  short list of questions, in roughly the same order, and stop as soon as the map narrows. If you only
                  remember one thing from this manual, make it the six questions below.
                </p>
              </div>

              <div className="q-list">
                {QUESTIONS.map((q, idx) => {
                  const open = openQ === idx;
                  const img = manual[q.img];
                  const extra = q.extraImg ? manual[q.extraImg] : null;
                  return (
                    <article key={q.id} className={`q-item ${open ? 'is-open' : ''}`}>
                      <h3>
                        <button
                          type="button"
                          className="q-trigger"
                          aria-expanded={open}
                          aria-controls={`q-panel-${q.id}`}
                          onClick={() => setOpenQ(open ? -1 : idx)}
                        >
                          <span className="q-num">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="q-title">{q.title}</span>
                          <span className="q-toggle" aria-hidden="true">
                            {open ? <Minus size={20} strokeWidth={2.2} /> : <Plus size={20} strokeWidth={2.2} />}
                          </span>
                        </button>
                      </h3>
                      {open && (
                        <div id={`q-panel-${q.id}`} className="q-panel">
                          <div className="q-copy">
                            <p>{q.body}</p>
                            <a className="text-link" href={q.link.href}>
                              {q.link.label} <ArrowUpRight size={16} />
                            </a>
                          </div>
                          <div className="q-media">
                            {img?.src ? (
                              <figure className="manual-figure">
                                <img src={img.src} alt={img.alt || ''} loading="lazy" />
                                <figcaption>{img.alt}</figcaption>
                              </figure>
                            ) : (
                              <span className="img-placeholder" />
                            )}
                            {extra?.src && (
                              <figure className="manual-figure manual-figure--small">
                                <img src={extra.src} alt={extra.alt || ''} loading="lazy" />
                                <figcaption>{extra.alt}</figcaption>
                              </figure>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <p className="manual-source-note">
                Distilled from the “What to look for in-game” section of the Plonk It beginner’s guide.
              </p>
            </section>

            <section id="manual-cockpit" className="manual-cockpit on-dark theme-dark">
              <div className="manual-cockpit-head">
                <h2>The cockpit.</h2>
                <p>
                  Most of the interface is muscle memory. Learn the movement keys and the return-to-start habit early;
                  they give you more time to think about where you are.
                </p>
              </div>
              <div className="manual-cockpit-grid">
                <figure className="cockpit-figure">
                  {manual.hud?.src ? (
                    <img src={manual.hud.src} alt={manual.hud.alt || 'GeoGuessr interface'} loading="lazy" />
                  ) : (
                    <span className="img-placeholder" />
                  )}
                  <figcaption>The classic GeoGuessr round interface with movement enabled.</figcaption>
                </figure>

                <div className="cockpit-main">
                  <div className="hotkey-list" role="list" aria-label="GeoGuessr controls">
                    {HOTKEYS.map((h) => (
                      <div key={h.label} className="hotkey-row" role="listitem">
                        <span className="hotkey-keys">
                          {h.keys.map((k, i) => (
                            <kbd key={`${k}-${i}`}>{k}</kbd>
                          ))}
                        </span>
                        <span className="hotkey-label">{h.label}</span>
                      </div>
                    ))}
                  </div>

                  <div className="cockpit-notes">
                    <p>
                      <strong>Fast moving:</strong> hold Space or Enter while clicking a movement arrow. Enter is safer
                      once you have placed a marker, because Space also locks in your guess.
                    </p>
                    <p>
                      <strong>Pinpointing:</strong> look for intersections, the midpoint between two bends, bridges,
                      railway crossings and street names. Line up the compass with the road before committing.
                    </p>
                  </div>
                </div>
              </div>
              <p className="manual-source-note manual-source-note--dark">
                Controls and movement notes condensed from the “Game mechanics” section of the Plonk It beginner’s guide.
                Hotkeys can change with interface updates; check the original if a key does not respond.
              </p>
            </section>

            <section id="manual-practice" className="manual-block manual-practice">
              <div className="manual-section-head">
                <h2>How to actually get better.</h2>
                <p>
                  Playing more helps, but deliberate practice helps sooner. Four habits from the beginner’s guide’s
                  learning section, minus the filler.
                </p>
              </div>
              <div className="practice-grid">
                {PRACTICE.map((p, i) => (
                  <article key={p.title} className="practice-item">
                    <span className="practice-mark" aria-hidden="true" data-i={i} />
                    <h3>{p.title}</h3>
                    <p>{p.body}</p>
                  </article>
                ))}
              </div>
              <p className="manual-source-note">
                Condensed from “How do I get better at GeoGuessr?” in the beginner’s guide.
              </p>
            </section>

            <section id="manual-glossary" className="manual-block manual-glossary">
              <div className="manual-section-head">
                <h2>Talk like a GeoGuessr player.</h2>
                <p>
                  Pick a term. The definitions blend the beginner’s guide glossary with the way these words are used in
                  the country guides.
                </p>
              </div>
              <div className="glossary-layout">
                <div className="glossary-terms" role="group" aria-label="Glossary terms">
                  {GLOSSARY.map((g) => (
                    <button
                      key={g.term}
                      type="button"
                      className={`glossary-term ${activeTerm === g.term ? 'is-on' : ''}`}
                      aria-pressed={activeTerm === g.term}
                      onClick={() => setActiveTerm(g.term)}
                    >
                      {g.term}
                    </button>
                  ))}
                </div>
                <div className="glossary-panel" aria-live="polite">
                  <span className="glossary-index">
                    {String(GLOSSARY.findIndex((g) => g.term === term.term) + 1).padStart(2, '0')} / {GLOSSARY.length}
                  </span>
                  <h3>{term.term}</h3>
                  <p>{term.def}</p>
                  <span className="glossary-foot">Beginner’s guide glossary · field usage</span>
                </div>
              </div>
            </section>

            <div className="manual-outro">
              <div>
                <h2>That was the warm-up.</h2>
                <p>
                  The beginner’s guide is the map of the game; the original country guides are the territory. When you
                  are ready for a specific tell, pick a field tab and start looking.
                </p>
              </div>
              <div className="manual-outro-actions">
                <a className="btn btn-lime" href={note.cta.href}>
                  {note.cta.label} <ArrowUpRight size={17} />
                </a>
                <a className="btn btn-ghost-light" href="https://www.plonkit.net/beginners-guide" target="_blank" rel="noreferrer">
                  Read the original guide <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
