/**
 * Player-level lens. Every clue in atlas.json carries a level tier:
 *   1 = Starter (beginner), 2 = Core (intermediate), 3 = Deep (advanced).
 * Levels are cumulative: Beginner sees tier 1, Intermediate sees 1-2, and
 * Advanced sees everything with tier-3 deep cuts sorted first and badged.
 */

export const LEVELS = [
  {
    id: 'beginner',
    label: 'New / Beginner',
    short: 'New',
    tier: 1,
    tierName: 'Starter clues',
    tierBlurb: 'Sun & driving side, stop and yield signs, starter words and plates, the clearest roadside posts and basic camera generations.',
    bandNote: 'The starter cut: plain-language briefings and the basics only. Country and regional clues stay hidden until you move up a level.',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    short: 'Intermediate',
    tier: 2,
    tierName: 'Core metas',
    tierBlurb: 'The country-level metas: national bollards, poles, signs, plates, road paint, landscapes and camera clues.',
    bandNote: 'Starter basics plus the country-level metas. Most clues are national; state, city and regional deep cuts are held back for Advanced.',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    short: 'Advanced',
    tier: 3,
    tierName: 'Deep region cuts',
    tierBlurb: 'Everything: the country-level metas plus the regional, state and city cuts that separate a country guess from a pinpoint.',
    bandNote: 'Everything is included: national metas plus the deep regional and city cuts, sorted first and badged “Deep cut”.',
  },
];

export const DEFAULT_LEVEL = 'beginner';
export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l]));

export function levelInfo(id) {
  return LEVEL_BY_ID[id] || LEVEL_BY_ID[DEFAULT_LEVEL];
}

export function byLevel(items, level) {
  const tier = levelInfo(level).tier;
  const out = (items || []).filter((i) => i.level <= tier);
  // Advanced: lead with the deep regional cuts, keeping source order inside each tier.
  if (tier === 3) out.sort((a, b) => Number(b.level === 3) - Number(a.level === 3));
  return out;
}

/** Per-tab counts + country counts after the level lens is applied (and optional country focus). */
export function levelTabStats(atlas, level, country = '') {
  const tier = levelInfo(level).tier;
  const keep = (arr) => (arr || []).filter((i) => i.level <= tier && (!country || i.slug === country));
  const stat = (arr) => ({ count: arr.length, countries: new Set(arr.map((i) => i.slug)).size });
  const bollards = keep(atlas.tabs.bollards);
  const poles = keep(atlas.tabs.poles);
  const signs = keep(atlas.tabs.signage.signs);
  const language = keep(atlas.tabs.signage.language);
  const plates = keep(atlas.tabs.signage.plates);
  const roadcraft = [...keep(atlas.tabs.roadcraft), ...keep(atlas.tabs.furniture)];
  const ground = keep(atlas.tabs.ground);
  const camera = keep(atlas.tabs.camera);
  const signageAll = [...signs, ...language, ...plates];
  return {
    bollards: stat(bollards),
    poles: stat(poles),
    signage: { ...stat(signageAll), signs: signs.length, language: language.length, plates: plates.length },
    roadcraft: stat(roadcraft),
    ground: stat(ground),
    camera: stat(camera),
    total: bollards.length + poles.length + signageAll.length + roadcraft.length + ground.length + camera.length,
  };
}

/** Three-step "where to go next" paths shown on Basecamp. */
export const LEVEL_PATHS = {
  beginner: {
    title: 'Your first rounds, in order.',
    intro: 'Forget region-guessing for now. Learn the round routine, the three or four clues that come up every game, then try them in a starter quiz.',
    steps: [
      {
        href: '#manual',
        kicker: 'Step 01 · Read the round',
        label: 'Field Manual',
        text: 'Run the six-question checklist: sun direction, driving side, roadside posts, words, land and camera.',
      },
      {
        href: '#signage/signs/stop',
        kicker: 'Step 02 · Stop and give way',
        label: 'Signage: stop & yield signs',
        text: 'Learn YIELD, GIVE WAY, ALTO and PARE first, plus the starter words and plates that survive the blur.',
      },
      {
        href: '#quiz',
        kicker: 'Step 03 · Test the basics',
        label: 'Starter quiz',
        text: 'Quiz yourself on starter clues only — one clue family at a time, or all of them mixed together. Use “Show answer” whenever you are unsure.',
      },
    ],
  },
  intermediate: {
    title: 'Build your country-meta toolkit.',
    intro: 'You know the round routine. Now stock up on the national-level tells: bollards, poles, signs, plates, road paint, landscapes and camera generation.',
    steps: [
      {
        href: '#bollards',
        kicker: 'Step 01 · Silhouette',
        label: 'Bollards & poles',
        text: 'Sort the core bollard and pole designs by shape, reflector and poletop — every country-level staple.',
      },
      {
        href: '#camera',
        kicker: 'Step 02 · Before the scenery',
        label: 'Camera & cars',
        text: 'Gen 2 to lowcam, smallcam and the Street View cars and trucks that give a country away.',
      },
      {
        href: '#quiz',
        kicker: 'Step 03 · Mixed reps',
        label: 'General meta quiz',
        text: 'Mix every meta type at intermediate level, or drill one family you keep missing.',
      },
    ],
  },
  advanced: {
    title: 'Go from country to region.',
    intro: 'The country is only the first point. These cuts collect the regional, state, city and road-specific tells for squeezing out the last few thousand points.',
    steps: [
      {
        href: '#bollards',
        kicker: 'Step 01 · Regional posts',
        label: 'Deep bollard variants',
        text: 'State and prefecture bollards, regional stripes and the exceptions that only appear in one corner of a country.',
      },
      {
        href: '#signage',
        kicker: 'Step 02 · Local sign language',
        label: 'Signage: regional tells',
        text: 'City street signs, regional warning shapes, district codes and province-by-province plate designs.',
      },
      {
        href: '#quiz',
        kicker: 'Step 03 · Hard mode',
        label: 'Advanced quiz',
        text: 'Deep-cut clues only, across every meta type or one at a time. No national gimmes.',
      },
    ],
  },
};

/** Tab ids that hold clue items, used by the quiz pool. */
export const QUIZ_CATEGORIES = [
  { id: 'general', label: 'General meta', hint: 'Every meta type, mixed' },
  { id: 'bollards', label: 'Bollards' },
  { id: 'poles', label: 'Poles' },
  { id: 'signs', label: 'Road signs' },
  { id: 'language', label: 'Words & script' },
  { id: 'plates', label: 'Licence plates' },
  { id: 'roadcraft', label: 'Roadcraft' },
  { id: 'ground', label: 'Ground' },
  { id: 'camera', label: 'Camera' },
];
