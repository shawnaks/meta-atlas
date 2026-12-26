/**
 * Meta Atlas data builder.
 * Parses the cached Plonk It guide pages, curates clue specimens by meta family,
 * downloads + optimizes imagery, and writes src/data/atlas.json.
 *
 * Usage: node scripts/build-atlas.mjs [--select-only]
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { classifyLevel } from './classify.mjs';
import { signTypeFor } from './sign-types.mjs';
import { toUSDeep } from './us-spelling.mjs';

const execFileAsync = promisify(execFile);
const CURL_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const require = createRequire(import.meta.url);
const worldCountries = require('world-countries');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(__dirname, '..');
const CACHE = process.env.PLONK_CACHE || 'C:/Users/shawn/AppData/Local/Temp/opencode/plonkit';
const RAW_CACHE = path.join(CACHE, 'img-cache');
const SELECT_ONLY = process.argv.includes('--select-only');
const BASE_URL = 'https://www.plonkit.net';

fs.mkdirSync(RAW_CACHE, { recursive: true });

/* ------------------------------------------------------------------ */
/* Geo + meta constants                                                */
/* ------------------------------------------------------------------ */

const META_SLUGS = new Set(['beginners-guide', 'maps', 'spillover-countries', 'middle-earth']);
const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

const CUSTOM_COORDS = {
  'united-states': [-98.6, 39.6],
  alaska: [-151.5, 63.6],
  hawaii: [-157.4, 20.7],
  canada: [-105.5, 57.5],
  russia: [92, 61.5],
  china: [104.5, 35.5],
  australia: [134, -25],
  brazil: [-52, -10],
  india: [79, 22],
  kazakhstan: [67, 48],
  mongolia: [103, 46.5],
  indonesia: [118, -1],
  turkey: [35, 39],
  chile: [-71, -36],
  argentina: [-65, -36],
  mexico: [-102, 23],
  greenland: [-41, 72],
  antarctica: [20, -76],
  svalbard: [16, 78.4],
  'azores': [-28.1, 38.5],
  madeira: [-16.95, 32.75],
  reunion: [55.5, -21.1],
  'sao-tome-and-principe': [6.7, 0.3],
  curacao: [-69.0, 12.2],
  martinique: [-61.0, 14.65],
  'puerto-rico': [-66.5, 18.2],
  'us-virgin-islands': [-64.8, 18.34],
  guam: [144.8, 13.45],
  'northern-mariana-islands': [145.7, 15.2],
  'american-samoa': [-170.7, -14.3],
  'christmas-island': [105.63, -10.5],
  'cocos-islands': [96.87, -12.2],
  'pitcairn-islands': [-128.3, -25.1],
  'south-georgia-sandwich-islands': [-36.5, -54.5],
  'falkland-islands': [-59.5, -51.8],
  bermuda: [-64.75, 32.3],
  'saint-pierre-and-miquelon': [-56.3, 46.8],
  'us-minor-outlying-islands': [-162, 6.0],
  'british-indian-ocean-territory': [71.5, -7.3],
  'hong-kong': [114.15, 22.33],
  macau: [113.55, 22.18],
  singapore: [103.82, 1.35],
  cyprus: [33.2, 35.1],
  'new-zealand': [172.5, -41.5],
  'united-kingdom': [-2.3, 54.0],
  france: [2.4, 46.5],
  germany: [10.4, 51.1],
  japan: [138.2, 36.2],
  italy: [12.5, 42.8],
  spain: [-3.6, 40.2],
  portugal: [-8.0, 39.6],
  norway: [9.5, 61.5],
  sweden: [16.5, 62.5],
  finland: [26.5, 63.5],
  'south-africa': [24.5, -30.5],
  'south-korea': [127.8, 36.4],
  'united-arab-emirates': [54.2, 24.0],
  'saudi-arabia': [45, 24],
};

const LEFT_DRIVING = new Set([
  // Africa
  'botswana', 'eswatini', 'kenya', 'lesotho', 'namibia', 'south-africa', 'tanzania', 'uganda',
  // Asia
  'bangladesh', 'bhutan', 'british-indian-ocean-territory', 'cyprus', 'hong-kong', 'india', 'indonesia',
  'japan', 'macau', 'malaysia', 'nepal', 'pakistan', 'singapore', 'south-korea', 'sri-lanka', 'taiwan', 'thailand',
  // Europe
  'gibraltar', 'ireland', 'isle-of-man', 'jersey', 'malta', 'united-kingdom',
  // Oceania
  'american-samoa', 'australia', 'christmas-island', 'cocos-islands', 'guam', 'new-zealand',
  'northern-mariana-islands', 'pitcairn-islands', 'vanuatu',
  // South America / Atlantic
  'falkland-islands', 'south-georgia-sandwich-islands',
  // Caribbean
  'bermuda', 'us-virgin-islands',
]);

const TAG_LABELS = {
  pole: 'Poles',
  'chevron/sign': 'Signs',
  landscape: 'Landscape',
  architecture: 'Architecture',
  bollard: 'Bollards',
  vegetation: 'Vegetation',
  important: 'Key clue',
  roadline: 'Road lines',
  language: 'Language',
  coverage: 'Coverage',
  guardrail: 'Guardrails',
  'moving info': 'Moving info',
  'license plates': 'Plates',
};

const CAMERA_STOPS = [
  {
    id: 'gen2',
    label: 'Gen 2',
    title: 'Generation 2',
    deck: 'Soft focus, a huge halo over the sky and a fat circular blur eating the car. Rare in most maps, so it narrows the map fast.',
    re: /\bgen(?:eration)?[ -]?2\b/i,
  },
  {
    id: 'gen3',
    label: 'Gen 3',
    title: 'Generation 3',
    deck: 'Sharper than Gen 2, but flatter and grayer. This is the bread-and-butter camera for much of the world, and the car meta era.',
    re: /\bgen(?:eration)?[ -]?3\b/i,
  },
  {
    id: 'gen4',
    label: 'Gen 4',
    title: 'Generation 4',
    deck: 'Vivid, saturated and crisp. The current main camera in most newer coverage, with far more visible color and texture.',
    re: /\bgen(?:eration)?[ -]?4\b/i,
  },
  {
    id: 'smallcam',
    label: 'Smallcam',
    title: 'Smallcam',
    deck: 'A smaller, lower camera introduced in late 2024. Same crisp Gen 4 look, but with a stubbier circular blur and a lower vantage point.',
    re: /smallcam|small[ -]?cam|smaller camera|small camera/i,
  },
  {
    id: 'lowcam',
    label: 'Lowcam',
    title: 'Lowcam',
    deck: 'The camera sits low on the roof, so hedges, crops and guardrails loom larger. Often confused with Gen 2 blur, but the image itself is sharp.',
    re: /lowcam|low[ -]?cam|mounted lower|lower vantage|lower camera|lower than usual|camera is mounted lower/i,
  },
  {
    id: 'car',
    label: 'Car meta',
    title: 'Street View cars',
    deck: 'The car, truck, antenna, mirror or roof rack that leaks into frame. In countries with limited coverage, the vehicle itself can be the tell.',
    re: /\b(car|truck|pickup|pick-up|suv|bronco|vehicle|roof ?rack|snorkel|antenna|side mirror|mirrors|sticker)\b/i,
  },
  {
    id: 'unofficial',
    label: 'Ari & unofficial',
    title: 'Ari & unofficial coverage',
    deck: 'Coverage that did not come from the standard Google fleet: official Ari (“shitcam”), trekkers, tripods and user photospheres.',
    re: /\bari\b|official ari|trekker|unofficial|tripod|photosphere|shitcam/i,
  },
  {
    id: 'season',
    label: 'Season',
    title: 'Season & light',
    deck: 'When the imagery was taken can matter as much as what camera took it: snow, autumn color, dry-season haze and low winter sun.',
    re: /\bseason|winter|autumn|spring|summer|dry season|wet season|harmattan/i,
  },
];

const MANUAL_ASSETS = [
  { key: 'hud', src: '/images/beginners-guide/Geoguessr_HUD.png', alt: 'The GeoGuessr in-game interface' },
  { key: 'sun', src: '/images/beginners-guide/whattolook_sundirection.png', alt: 'Sun direction in the northern and southern hemispheres' },
  { key: 'compass', src: '/images/beginners-guide/Compass_line_up_2.png', alt: 'Lining up a road angle with the GeoGuessr compass' },
  { key: 'driving', src: '/images/beginners-guide/Driving_direction_v11.png', alt: 'Map of countries that drive on the left' },
  { key: 'drivingSide', src: '/images/beginners-guide/beginners_drivingside.png', alt: 'Common ways to deduce the driving side' },
  { key: 'bollard', src: '/images/beginners-guide/whattolook_bollard.png', alt: 'Bollard designs from around the world' },
  { key: 'poles', src: '/images/beginners-guide/whattolook_poles.png', alt: 'Utility pole designs from around the world' },
  { key: 'roadlines', src: '/images/beginners-guide/whattolook_roadlines.png', alt: 'Road line and surface clues' },
  { key: 'signs', src: '/images/beginners-guide/whattolook_signs.png', alt: 'Unique stop signs and directional signs' },
  { key: 'architecture', src: '/images/beginners-guide/whattolook_architecture2.png', alt: 'Architecture clues from around the world' },
  { key: 'roofs', src: '/images/beginners-guide/beginners_roofs.png', alt: 'Roof clues from Indonesia, Luxembourg, Nigeria and Bulgaria' },
  { key: 'landscape', src: '/images/beginners-guide/beginners_landscape.png', alt: 'Landscape clues from Peru, Mongolia, Europe and Alaska' },
  { key: 'vegetation', src: '/images/beginners-guide/whattolook_vegetation.png', alt: 'Vegetation clues from Europe, Argentina and Brazil' },
  { key: 'dirt', src: '/images/beginners-guide/beginners_dirt.png', alt: 'Soil color clues from Iceland, Brazil and Mexico' },
  { key: 'cameraGens', src: '/images/beginners-guide/whattolook_cameragens.png', alt: 'Camera generation comparison' },
  { key: 'carmetas', src: '/images/beginners-guide/whattolook_carmetas.png', alt: 'Street View cars and coverage vehicles' },
  { key: 'lowcam', src: '/images/beginners-guide/beginners_lowcam.png', alt: 'Example of lowcam mount in Switzerland' },
  { key: 'smallcam', src: '/images/beginners-guide/Smallcam.jpeg', alt: 'Example of the smallcam blur' },
  { key: 'seasonal', src: '/images/beginners-guide/beginners_seasonalcoverage.png', alt: 'Seasonal coverage clues' },
  { key: 'coverageMap', src: '/images/beginners-guide/Coverage_map_v14.png', alt: 'World Street View coverage map from the beginner guide' },
  { key: 'quirky', src: '/images/beginners-guide/beginners_randommetas1.png', alt: 'Some of the most niche GeoGuessr clues' },
];

/* ------------------------------------------------------------------ */
/* Parse                                                               */
/* ------------------------------------------------------------------ */

const guidesMeta = JSON.parse(fs.readFileSync(path.join(CACHE, 'guides.json'), 'utf8')).data;
const pagesDir = path.join(CACHE, 'pages');

function parsePage(file) {
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<script id="__PRELOADED_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) return null;
  return JSON.parse(m[1]).data?.public || null;
}

const wcByIso2 = {};
for (const c of worldCountries) if (c.cca2 && !wcByIso2[c.cca2]) wcByIso2[c.cca2] = c;

const guides = [];
const allTips = [];
let totalTips = 0;
let totalSteps = 0;
let totalImages = 0;
const missing = [];

for (const gm of guidesMeta) {
  const file = path.join(pagesDir, gm.slug + '.html');
  if (!fs.existsSync(file)) {
    missing.push(gm.slug);
    continue;
  }
  const p = parsePage(file);
  if (!p) {
    missing.push(gm.slug);
    continue;
  }
  const isLocation = !META_SLUGS.has(gm.slug);
  const cats = p.cat?.length ? p.cat : gm.cat || [];
  const code = p.code || gm.code || '';
  const iso2 = code.includes('-') ? code.split('-')[0] : code;
  const wc = wcByIso2[iso2];
  let coords = CUSTOM_COORDS[gm.slug];
  if (!coords && wc?.latlng) coords = [wc.latlng[1], wc.latlng[0]]; // [lng, lat]
  if (isLocation && !coords) console.warn('NO COORDS', gm.slug, code, iso2);

  const steps = (p.steps || []).map((s) => ({
    kind: s.kind,
    title: s.title || '',
    items: (s.items || []).length,
  }));
  totalSteps += steps.length;

  const guide = {
    slug: gm.slug,
    title: p.title || gm.title,
    code,
    iso2,
    featureId: wc?.ccn3 || null,
    cats,
    continent: cats[0] || 'Other',
    updatedAt: gm.updatedAt,
    updatedLabel: new Date(gm.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    isLocation,
    lat: coords ? coords[1] : null,
    lng: coords ? coords[0] : null,
    drivesOn: isLocation ? (LEFT_DRIVING.has(gm.slug) ? 'left' : 'right') : null,
    heroSource: p.heroImage || null,
    heroImage: null,
    stepCount: steps.length,
    steps,
    clueCount: 0,
    topTags: [],
    keyClues: [],
    sourceUrl: `${BASE_URL}/${gm.slug}`,
  };
  guides.push(guide);

  let localOrder = 0;
  (p.steps || []).forEach((step, si) => {
    (step.items || []).forEach((it, ii) => {
      if (it.kind !== 'tip') return;
      const text = it.data?.text || [];
      const image = it.data?.image?.imageUrl || null;
      if (!text.length && !image) return;
      localOrder += 1;
      const order = allTips.length;
      const tags = it.tags || [];
      totalTips += 1;
      if (image) totalImages += 1;
      guide.clueCount += 1;
      allTips.push({
        id: `${gm.slug}-${si}-${ii}`,
        slug: gm.slug,
        order,
        localOrder,
        stepIndex: si,
        stepTitle: step.title || '',
        tags,
        text,
        sourceImage: image,
        imageLink: it.data?.image?.imageLink || null,
        _guide: guide,
      });
    });
  });
}

if (missing.length) {
  console.error('MISSING PAGES:', missing.join(', '));
  process.exit(1);
}

const guideBySlug = Object.fromEntries(guides.map((g) => [g.slug, g]));

/* ------------------------------------------------------------------ */
/* Selection helpers                                                   */
/* ------------------------------------------------------------------ */

const textOf = (t) => t.text.join(' ');
const isImportant = (t) => t.tags.includes('important');
const cleanOf = (t) =>
  textOf(t)
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const fileOf = (t) => (t.sourceImage || '').split('/').pop().toLowerCase();
for (const t of allTips) {
  t._clean = cleanOf(t);
  t._file = fileOf(t);
  t._fileWords = t._file.replace(/[^a-z0-9]+/g, ' ');
  t._hay = `${t._clean} ${t._fileWords}`;
}
const countMatches = (text, re) => {
  const m = text.match(re);
  return m ? m.length : 0;
};
const baseScore = (t) =>
  (isImportant(t) ? 1000 : 0) + (t.stepIndex === 0 ? 55 : 0) - Math.min(t.stepIndex, 7) * 4 - t.localOrder * 0.02 - t.order * 0.0001;

function groupBySlug(items) {
  const map = new Map();
  for (const t of items) {
    if (!map.has(t.slug)) map.set(t.slug, []);
    map.get(t.slug).push(t);
  }
  return map;
}

function orderForOutput(a, b) {
  const ca = CONTINENT_ORDER.indexOf(a._guide.continent);
  const cb = CONTINENT_ORDER.indexOf(b._guide.continent);
  if (ca !== cb) return ca - cb;
  const t = a._guide.title.localeCompare(b._guide.title);
  if (t !== 0) return t;
  return a.order - b.order;
}

/** Pick the top items per country, with optional extra slot for a regex match. */
function pickByScore(items, scoreFn, { base = 2, cap = 2, extraRe = null, extraBonus = 25 } = {}) {
  const groups = groupBySlug(items);
  const selection = [];
  for (const arr of groups.values()) {
    const sorted = [...arr].sort((a, b) => scoreFn(b) - scoreFn(a));
    const chosen = sorted.slice(0, base);
    if (extraRe && chosen.length < cap) {
      const next = sorted.find((t) => !chosen.includes(t) && extraRe.test(t._hay));
      if (next) chosen.push(next);
    }
    selection.push(...chosen.slice(0, cap));
  }
  return selection.sort((a, b) => a.order - b.order);
}

/* ---- Bollards ---- */

const RX = {
  bollardText: /\b(bollards?|reflector posts?|marker posts?|roadside posts?|paddle bollards?)\b/i,
  bollardFile: /bollard|pollare|poller|bolardo|pilastr/i,
  poleText:
    /\b(poles?|poletops?|pole ?tops?|insulators?|crossarms?|cross-arms?|pylons?|ladder poles?|utility poles?|electricity poles?|wooden poles?|concrete poles?|metal poles?|telegraph poles?|stobie poles?|power poles?|electricity lines?|power lines?|utility lines?|pole-mounted)\b/i,
  poleFile: /pole|pylon|insulator|stolpe|strommast|powerline|power.?line/i,
  signText:
    /\b(signs?|signposts?|chevrons?|road shields?|route shields?|highway shields?|direction(?:al)? signs?|warning signs?|speed limit signs?|town (?:entry |entrance )?signs?|entry signs?|route markers?|kilomet(?:er|re) markers?|waystones?|traffic signs?|stop signs?|yield signs?|pedestrian signs?|street signs?|street names?|sign backs?|chevron boards?|county shields?|road markers?)\b/i,
  signFile: /sign|chevron|shield|waystone|skylt|schild|panneau|signpost/i,
  languageText:
    /\b(languages?|alphabets?|scripts?|diacritics?|letters?|characters?|speaks?|spoken|word for|spelled|spelling|suffix(?:es)?|prefix(?:es)?|pronounced|cyrillic|greek alphabet|arabic|hangul|katakana|hiragana|kanji|hanzi|devanagari|hebrew|umlaut|accent)\b/i,
  languageFile: /language|alphabet|script|spelling|lang|letters|words|dialect/i,
  plateText: /\b(licen[cs]e plates?|number plates?|registration plates?|vehicle plates?|plates? on (?:cars?|vehicles?))\b/i,
  plateFile: /plate|plaque|kennzeichen|nummernschild|targa|matricula|licen[cs]e/i,
  roadlineText:
    /\b(road ?lines?|roadlines?|lane (?:markings?|lines?)|middle lines?|centre lines?|center lines?|outer lines?|edge lines?|dashed lines?|road markings?|rumble strips?|pavement|road surface|cobblestone|cobbled|asphalt|tarmac|road arrows?|surface material|paved roads?|concrete roads?|brick roads?|road paint|centre dashes?|center dashes?|middle dashes?|raised pavement markers?|dashes on the (?:road|outside)|road dashes?)\b/i,
  roadlineFile: /road.?line|road_?lines|lines|dashes|dash|pavement|cobble|asphalt|road.?surface|surface|arrow|road.?marking|center.?line|centre.?line/i,
  guardrailText: /\b(guard ?rails?|guardrails?|crash barriers?|armco|road barriers?|safety barriers?|guardrail reflectors?)\b/i,
  guardrailFile: /guardrail|guard_rail|guard.?rail|crash.?barrier|armco/i,
  landscapeText:
    /\b(landscapes?|terrain|mountains?|hills?|valleys?|deserts?|savann?a|steppe|tundra|fjords?|glaciers?|cliffs?|canyons?|plateaus?|volcan(?:o|ic)|craters?|coastline?|beaches?|dunes?|altiplano|pampas|boreal|rainforest|jungle|scenery|topography|elevation|flat country|rolling)\b/i,
  landscapeFile: /landscape|terrain|mountain|desert|coast|scenery|highland|valley|cliff|canyon|savanna|tundra|dunes|fjord|volcano/i,
  architectureText:
    /\b(architecture|architectural|roofs?|roofing|rooftops?|facades?|balcon(?:y|ies)|chimneys?|stucco|residential|apartments?|huts?|cabins?|churches?|temples?|pagodas?|traditional houses?|wooden houses?|brick houses?|stone houses?|houses?|buildings?|villages?|townhouses?)\b/i,
  architectureFile: /architect|house|roof|building|facade|chalet|village|town|city|apartment|church|temple|pagoda/i,
  vegetationText:
    /\b(vegetation|trees?|forests?|woodland|palms?|cact(?:i|us)|bushes?|shrubs?|grasslands?|crops?|farmland|plantations?|bamboo|eucalyptus|pines?|spruces?|birch|willow|banana|coffee|corn|maize|rice|wheat|vineyards?|vines?|flowers?|moss|ferns?|ivy|acacia|baobab|mangrove|orchards?|agricultur(?:e|al)|prickly pear|palm trees?|olive trees?)\b/i,
  vegetationFile: /vegetation|crop|tree|forest|plant|flower|agri|palm|cactus|cacti|farm|orchard|grass/i,
};

const BOLLARD_CORE = new Set([
  'united-states', 'germany', 'japan', 'france', 'australia', 'new-zealand', 'united-kingdom', 'spain', 'poland',
  'sweden', 'italy', 'canada', 'south-africa', 'brazil', 'argentina', 'chile', 'netherlands', 'austria', 'switzerland',
  'belgium', 'finland', 'norway', 'denmark', 'ireland', 'portugal',
]);

const DENY_BOLLARD_FILE = /highway_numbering_darkmode|hectometer_roads_with_attribution/i;
function hasBollardSignal(t) {
  if (!t._guide.isLocation) return false;
  if (DENY_BOLLARD_FILE.test(t._file)) return false;
  if (t.tags.includes('bollard')) {
    return /\b(bollards?|reflector|paddle|hydrant|pollare)\b/i.test(t._clean) || RX.bollardFile.test(t._file);
  }
  return RX.bollardText.test(t._clean) || RX.bollardFile.test(t._file);
}

function bollardScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('bollard') ? 320 : 0) +
    (/\bbollards?\b/i.test(t._clean) ? 170 : 0) +
    (RX.bollardFile.test(t._file) ? 110 : 0) +
    (/\b(unique|exclusive|only|recogni[sz]able|distinct)\b/i.test(t._clean) ? 22 : 0) +
    (/\b(reflector|striped?|band|diamond|triangle|pointed|square|round)\b/i.test(t._clean) ? 12 : 0)
  );
}

const bollardCandidates = allTips.filter(hasBollardSignal);
const bollardsSel = [];
{
  const groups = groupBySlug(bollardCandidates);
  for (const [slug, arr] of groups) {
    const sorted = [...arr].sort((a, b) => bollardScore(b) - bollardScore(a));
    const cap = BOLLARD_CORE.has(slug) ? 5 : 2;
    bollardsSel.push(...sorted.slice(0, cap));
  }
  bollardsSel.sort((a, b) => a.order - b.order);
}
const bollardNoise = allTips.filter((t) => t.tags.includes('bollard') && !hasBollardSignal(t));

/* ---- Poles ---- */

const POLETOP_RE = /poletop|pole ?top|insulator|diamond|crossarm|cross-arm|finial|prong|spike|crown|arrowhead/i;
function poleScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('pole') ? 320 : 0) +
    (RX.poleText.test(t._clean) ? 160 : 0) +
    (RX.poleFile.test(t._file) ? 120 : 0) +
    (POLETOP_RE.test(t._clean) ? 35 : 0) +
    (/\b(unique|exclusive|only|recogni[sz]able|distinct)\b/i.test(t._clean) ? 15 : 0)
  );
}
const poleCandidates = allTips.filter(
  (t) =>
    t._guide.isLocation &&
    ((t.tags.includes('pole') && /pole|post|insulator|poletop|crossarm|pylon|stolpe/i.test(t._hay)) ||
    RX.poleText.test(t._clean) ||
    RX.poleFile.test(t._file)),
);
const polesSel = pickByScore(poleCandidates, poleScore, { base: 2, cap: 3, extraRe: POLETOP_RE, extraBonus: 25 });

function poleTraits(t) {
  const s = `${t._clean} ${t._fileWords}`.toLowerCase();
  const traits = [];
  if (/\bwood|wooden|timber|log\b/.test(s)) traits.push('wood');
  if (/concrete|cement/.test(s)) traits.push('concrete');
  if (/metal|steel|iron|alumin|lattice|galvani[sz]ed/.test(s)) traits.push('metal');
  if (/poletop|pole ?top|top of|insulator|diamond|crossarm|cross-arm|finial|prong|spike|crown|\bcap\b|knob|arrowhead/.test(s)) traits.push('tops');
  if (/sticker|marking|\bmark\b|\bmarks\b|paint|stripe|striped|\bband\b|\bbands\b|numbered|numbers|number plate|plate|tag\b|reflector|logo|label/.test(s)) traits.push('markings');
  return traits;
}

/* ---- Signage: signs, language, plates ---- */
const SIGN_STRICT_RE =
  /\b(signposts?|sign posting|chevrons?|road signs?|traffic signs?|traffic lights?|traffic signals?|stop ?lights?|direction(?:al)? signs?|warning signs?|stop[ -]?signs?|give[ -]?way(?: signs?)?|yield[ -]?signs?|speed[ -]?limits?|speed[ -]?signs?|route markers?|road markers?|kilomet(?:er|re) (?:markers?|stones?|posts?)|km (?:markers?|stones?)|waystones?|milestones?|hectomet(?:er|re) markers?|bridge markers?|town (?:entry |entrance )?signs?|entry signs?|city signs?|street signs?|street names?|sign backs?|backs? of (?:the )?(?:road )?signs?|(?:highway|route|road|county|state) (?:shields?|numbers?|numbering)|highway numbering|road numbering|tourist signs?|brown signs?|chevron boards?|pedestrian (?:crossing )?signs?|crossing signs?|railway crossings?|level crossings?|bus (?:stops?|shelters?|stop signs?)|tram (?:stops?|stop signs?)|no[ _-]?(?:stopping|waiting|parking|entry)\b(?=[^.]{0,40}\bsigns?\b)|keep[ _-]?left|one[ _-]?way|passing place|adopt-a-highway)\b/i;
const SIGN_STRICT_G = new RegExp(SIGN_STRICT_RE.source, 'gi');
const SIGN_GENERAL_STRONG =
  /\b(?:signs? (?:are|have|has|use|often|usually|typically|tend|feature|display|show|can|could|will|may|mark|indicate)\b|(?:typical|common|unique|colou?red|white|yellow|blue|green|red|black|brown|orange|rectangular|round|triangular|old|new|warning|road|traffic|street|direction(?:al)?|town|entry|pedestrian|speed|stop|yield|give way|highway|route|bilingual|wooden|metal)\s+signs?\b|signs? (?:in|on) (?:the )?(?:country|state|region|area|city)\b)/i;
const SIGN_OTHER_TAGS = ['language', 'coverage', 'license plates', 'roadline', 'guardrail', 'architecture', 'landscape', 'vegetation'];
const SIGN_FILE = /(^|[_-])(sign|signs|signpost|signposts|chevron|chevrons|shield|shields|waystone|skylt|schild|panneau)|(streetsigns?|roadsigns?|directionalsigns?|directionsigns?|signposts?)/i;
const ROAD_NUM_RE =
  /\b(road[ _-]?numbers?|route[ _-]?numbers?|highway[ _-]?numbers?|road[ _-]?numbering|highway[ _-]?numbering|route[ _-]?numbering|numbered[ _-]?(?:roads?|routes?|highways?|interstates?)|(?:even|odd)[ -]?numbered|(?:highway|route|road|county|state|interstate)[ _-]?shields?|shields? (?:are|is) (?:used )?(?:for|on|to (?:mark|indicate|show|denote))[^.]{0,30}(?:roads?|routes?|highways?)|prefecture[ _-]?roads?|township[ _-]?roads?|(?:roads?|routes?|highways?)[^.]{0,50}(?:first digit|numbered|prefixed|grouped|ordered|unique letter)|(?:first digit|grouped|numbered|prefixed)[^.]{0,50}(?:roads?|routes?|highways?|road numbers?)|roads? (?:that )?(?:start|begin)(?:s|ing)? with (?:the )?(?:letters?|numbers?)|two-letter abbreviation|hectomet(?:er|re)|milestones?|bridge[ _-]?markers?|km[ _-]?markers?|kilomet(?:er|re)[ _-]?markers?|route[ _-]?markers?|road[ _-]?markers?)\b/i;
const ROAD_NUM_FILE = /road.?numbers?|roadnumbers|highway.?shields?|highway.?numbering|highway.?number|highway.?map|roadshields?|road.?shields|road.?numbering|(^|[_-])shield|kmmarker|km.?marker|waystone|bridgemarker|bridge.?marker|hectometer/i;
const TRAFFIC_LIGHT_RE = /\b(traffic[ _-]?lights?|traffic[ _-]?signals?|trafficlight|stop ?lights?|stoplights?)\b/i;
const TRAFFIC_LIGHT_FILE = /trafficlight|stoplight/i;
const BUS_STOP_RE = /\b(bus (?:stops?|shelters?)|busstops?|busskurer|busskur|busskylt|tram (?:stops?|shelters?)|tramstops?)\b/i;
const BUS_STOP_FILE = /bus[ _-]?stop|busstop|busskylt|busskurer|busskur|bus.?shelter|tram[ _-]?stop|tramstop/i;
const PHONE_HEAD_RE = /\b(area codes?|phone numbers?|telephone numbers?|post ?codes?|postcodes?|zip codes?|dialling codes?|licen[cs]e plates?|number plates?)\b/i;
// Individual tips that pass the keyword rules but are not road-sign clues (pole markings, language notes, grab-bags).
const SIGN_DENY = new Set([
  'kenya|warning_sign.png',
  'japan|58.png',
  'azores|portugueseinfra_az.png',
  'madeira|portugueseinfra_ma.png',
  'tunisia|tunisia_language_tips.png',
  'hong-kong|bilingual.png',
  'cambodia|cambodian_peoples_party.png',
  'belarus|by_language.png',
  'bulgaria|bg_language.png',
  'estonia|russian_in_estonia.png',
  'vietnam|vn_cyrillic.png',
  'mongolia|3._townzamiin-uud.png',
]);

function signRelevant(t) {
  if (!t._guide.isLocation) return false;
  if (t.slug === 'oman' && /^34\.png$/i.test(t._file)) return false; // bin stickers, not a road sign
  if (SIGN_DENY.has(`${t.slug}|${t._file}`)) return false;
  if (t.tags.includes('chevron/sign')) return true;
  const clean = t._clean;
  const first = clean.slice(0, 160);
  const first120 = clean.slice(0, 120);
  const firstSentence = first.split(/(?<=[.!?])\s/)[0] || first;
  if (/\bhouse numbers?\b/i.test(firstSentence)) return false;
  if (/\bsigns? of life\b/i.test(first)) return false;
  if (/\b(commercial signs?|political|advertis\w*|billboards?|storefronts?|shopfronts?)\b/i.test(first.slice(0, 120))) return false;
  if (PHONE_HEAD_RE.test(first) && !/\b(signs?|shields?|markers?|signposts?|road numbers?|route numbers?|highway numbers?)\b/i.test(first)) return false;
  const strictEarly = SIGN_STRICT_RE.test(first) || SIGN_GENERAL_STRONG.test(first);
  const fileSign = SIGN_FILE.test(t._file);
  const roadNum = ROAD_NUM_RE.test(first) || (ROAD_NUM_FILE.test(t._file) && /\b(roads?|routes?|highways?|numbers?|shields?|signs?|markers?)\b/i.test(clean));
  const lights = TRAFFIC_LIGHT_RE.test(first) || TRAFFIC_LIGHT_FILE.test(t._file);
  const bus = BUS_STOP_RE.test(first) || BUS_STOP_FILE.test(t._file);
  if (!(strictEarly || fileSign || roadNum || lights || bus)) return false;
  // Tagged as another family: only keep when the opening plainly describes a sign or numbering clue.
  if (!fileSign && !ROAD_NUM_FILE.test(t._file) && t.tags.some((tag) => SIGN_OTHER_TAGS.includes(tag))) {
    if (!(SIGN_STRICT_RE.test(first120) || ROAD_NUM_RE.test(first120))) return false;
  }
  return true;
}

const signCandidates = allTips.filter(signRelevant);
function signScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('chevron/sign') ? 300 : 0) +
    countMatches(t._clean, SIGN_STRICT_G) * 36 +
    (SIGN_FILE.test(t._file) ? 115 : 0) +
    (SIGN_GENERAL_STRONG.test(t._clean) ? 24 : 0) +
    (/\b(unique|exclusive|only|recogni[sz]able|distinct|different from)\b/i.test(t._clean) ? 16 : 0)
  );
}
// Full sign coverage: keep every sign-relevant clue instead of capping per country.
const signsSel = [...signCandidates].sort(orderForOutput);

const LANG_STRICT_RE =
  /\b(languages?|alphabets?|scripts?|diacritics?|cyrillic|greek alphabet|hangul|katakana|hiragana|kanji|hanzi|devanagari|hebrew|word for|official language|spelling|special letters|latin script|latin alphabet|umlaut|acute accents?|cedilla|tilde|diaeresis|orthography)\b/i;
const LANG_STRICT_G = new RegExp(LANG_STRICT_RE.source, 'gi');
const LANG_OTHER_TAGS = ['license plates', 'architecture', 'pole', 'bollard', 'chevron/sign', 'roadline', 'guardrail', 'landscape', 'vegetation', 'coverage', 'moving info'];
const LANG_FILE = /language|alphabet|script|spelling|dialect|(^|[_-])lang|_lang|words/i;

function languageRelevant(t) {
  if (!t._guide.isLocation) return false;
  if (t.tags.some((tag) => LANG_OTHER_TAGS.includes(tag))) return false;
  if (t.tags.includes('language')) return true;
  const clean = t._clean;
  const first180 = clean.slice(0, 180);
  if (LANG_STRICT_RE.test(first180)) return true;
  if (/\bword for\b|\bmeans\b|\bis called\b/i.test(first180) && /\b(street|word|language|literally|translate)/i.test(clean)) return true;
  if (LANG_FILE.test(t._file) && /\b(language|alphabet|script|letters?|characters?|speaks?|word|spelling)\b/i.test(clean)) return true;
  return false;
}

const languageCandidates = allTips.filter(languageRelevant);
function languageScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('language') ? 320 : 0) +
    countMatches(t._clean, LANG_STRICT_G) * 42 +
    (LANG_FILE.test(t._file) ? 115 : 0) +
    (/\b(word for|language|alphabet|script|letters|diacritics|characters|speaks?)\b/i.test(t._clean) ? 35 : 0)
  );
}
const languageSel = pickByScore(languageCandidates, languageScore, { base: 1, cap: 1 });

const PLATE_OTHER_TAGS = ['language', 'architecture', 'pole', 'bollard', 'chevron/sign', 'roadline', 'guardrail', 'landscape', 'vegetation'];
function plateRelevant(t) {
  if (!t._guide.isLocation) return false;
  if (/random_small_blurs/i.test(t._file)) return false;
  if (t.tags.includes('license plates')) return true;
  if (t.tags.some((tag) => PLATE_OTHER_TAGS.includes(tag))) return false;
  if (/\b(bollard|bridge|street name|sign ?post)\b/i.test(t._hay)) return false;
  const first150 = t._clean.slice(0, 150);
  if (RX.plateText.test(first150)) return true;
  const filePlate = RX.plateFile.test(t._file) && !/bollard|sign|street|bridge|pole/i.test(t._file);
  return filePlate && /\bplates?\b/i.test(t._clean);
}

const plateCandidates = allTips.filter(plateRelevant);
function plateScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('license plates') ? 320 : 0) +
    (/\b(licen[cs]e plates?|number plates?|registration plates?)\b/i.test(t._clean.slice(0, 150)) ? 170 : 0) +
    (RX.plateFile.test(t._file) ? 100 : 0) +
    (/\b(white|yellow|blue|green|red|black|long|short|square|strip|band|font)\b/i.test(t._clean) ? 14 : 0)
  );
}
const platesSel = pickByScore(plateCandidates, plateScore, { base: 1, cap: 1 });

/* ---- Roadcraft: lines + guardrails ---- */

function lineScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('roadline') ? 300 : 0) +
    countMatches(t._clean, RX.roadlineText) * 80 +
    (RX.roadlineFile.test(t._file) ? 105 : 0) +
    (/\b(yellow|white|double|dashed|broken|solid|centre|center|middle|outer|arrow|rumble|asphalt|cobble|concrete|brick)\b/i.test(t._clean) ? 16 : 0)
  );
}
const lineCandidates = allTips.filter(
  (t) => t._guide.isLocation && (t.tags.includes('roadline') || RX.roadlineText.test(t._clean) || (RX.roadlineFile.test(t._file) && /\b(road|line|lines|dash|pavement|surface|asphalt|cobble|arrow|marking)\b/i.test(t._clean))),
);
function railScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('guardrail') ? 300 : 0) +
    (RX.guardrailText.test(t._clean) ? 170 : 0) +
    (RX.guardrailFile.test(t._file) ? 100 : 0)
  );
}
const railCandidates = allTips.filter((t) => t._guide.isLocation && (t.tags.includes('guardrail') || RX.guardrailText.test(t._clean) || (RX.guardrailFile.test(t._file) && /\bguard ?rails?|barrier|rail\b/i.test(t._clean))));
const railLineSlugs = new Set([...lineCandidates, ...railCandidates].map((t) => t.slug));
const roadcraftSel = [];
{
  for (const slug of railLineSlugs) {
    const lines = lineCandidates.filter((t) => t.slug === slug).sort((a, b) => lineScore(b) - lineScore(a));
    const rails = railCandidates.filter((t) => t.slug === slug).sort((a, b) => railScore(b) - railScore(a));
    // top two line clues per country, plus every guardrail clue so the guardrail subsection is complete
    const picked = [...new Set([...lines.slice(0, 2), ...rails])];
    for (const t of picked) {
      const kinds = [];
      if (t.tags.includes('roadline') || RX.roadlineText.test(t._clean) || RX.roadlineFile.test(t._file)) kinds.push('line');
      if (t.tags.includes('guardrail') || RX.guardrailText.test(t._clean) || RX.guardrailFile.test(t._file)) kinds.push('rail');
      if (!kinds.length) kinds.push(lines.includes(t) ? 'line' : 'rail');
      t._kinds = kinds;
      roadcraftSel.push(t);
    }
  }
  roadcraftSel.sort((a, b) => a.order - b.order);
}

/* ---- Roadcraft: street furniture (lamps, hydrants, kerbs, water tanks, fences, walls) ---- */
const FURN_RE =
  /\b(fire hydrants?|hydrants?|street ?lamps?|street ?lights?|streetlights?|lamp ?posts?|lampposts?|lamps?|kerbs?|curbs?|water tanks?|watertanks?|satellite dishes?|fences?|fenced|rock walls?|stone walls?|dry[ -]?stone walls?|retaining walls?|mailboxes?|post ?boxes?)\b/i;
const FURN_FILE = /hydrant|lamp|street.?light|kerb|curb|watertank|water.?tank|satellite|dish|fence|rock.?wall|mailbox|post.?box/i;
const FURN_BAD_TAGS = ['coverage', 'license plates', 'roadline', 'guardrail', 'language', 'vegetation'];
// Tips that mention a furniture word in passing but are really signs, landscapes or building notes.
const FURN_DENY = new Set([
  'isle-of-man|airport.png',
  'jersey|airport.png',
  'india|in_spurgetree.png',
  'ukraine|flag_colours.png',
  'kyrgyzstan|arkit_road_section_1.png',
  'spain|olivares_costa_este.png',
  'kyrgyzstan|em14_section_1.png',
  'mexico|mx_yellowkerbs.png',
  'sweden|tr_c3_a4df_c3_a4llningsskylt.png',
  'united-kingdom|aa231.png',
  'finland|tampere_plates_meta.png',
  'macau|rural.png',
  'hong-kong|legoland.png',
  'laos|nong_beuak_map.png',
  'mongolia|3._townzamiin-uud.png',
  'mongolia|1._infrastructure.png',
  'madeira|terracefarming.png',
  'croatia|croatia_red_brick.png',
  'sweden|skanehus.png',
  'poland|poland-architecture-comp.png',
  'estonia|ee_architecture.png',
  'hawaii|hawaii_architecture.png',
  'egypt|citadel_of_cairo_walls.png',
  'turkey|tr_greekarchitecture.png',
  'pakistan|pk_mughalgardens.png',
  'pakistan|pk_lahorefortroad.png',
  'chile|mr_pedro.png',
  'croatia|dubrovnik-city-walls.png',
  'hong-kong|not_so_great_wall_of_china.png',
  'norway|no_streetsignattachment.png',
  'hungary|hu_bluegreenarrowstreetsignsonutilitypolesthistitleistoodamnlong.png',
  'iceland|screenshot__281163_29.png',
  'italy|it_alpinehouses.png',
  'germany|sylt_hint.png',
]);

function furnitureRelevant(t) {
  if (!t._guide.isLocation) return false;
  if (FURN_DENY.has(`${t.slug}|${t._file}`)) return false;
  if (t.tags.some((tag) => FURN_BAD_TAGS.includes(tag))) return false;
  const first = t._clean.slice(0, 160);
  if (/\b(google car|coverage in|generation [234]|street view car|licen[cs]e plates?|phone numbers?|area codes?|post ?codes?|signs? of life)\b/i.test(first)) return false;
  if (/\bhouse numbers?\b/i.test(first.split(/(?<=[.!?])\s/)[0] || first)) return false;
  return (
    FURN_RE.test(first) ||
    (FURN_FILE.test(t._file) &&
      /\b(hydrants?|lamps?|lamp posts?|kerbs?|curbs?|water tanks?|satellite dishes?|fences?|walls?|mailboxes?|post ?boxes?)\b/i.test(t._clean.slice(0, 220)))
  );
}
const furnitureCandidates = allTips.filter(furnitureRelevant);
const furnitureSel = [...furnitureCandidates].sort((a, b) => a.order - b.order);

/* ---- Ground: landscape / architecture / vegetation ---- */

function landScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('landscape') ? 260 : 0) +
    (RX.landscapeFile.test(t._file) ? 135 : 0) +
    countMatches(t._clean, RX.landscapeText) * 22 +
    (/\b(country|mostly|mostly consists?|generally|climate|diverse|flat|mountainous|dry|arid|tropical|green)\b/i.test(t._clean) ? 12 : 0)
  );
}
function archScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('architecture') ? 260 : 0) +
    (RX.architectureFile.test(t._file) ? 135 : 0) +
    countMatches(t._clean, RX.architectureText) * 18 +
    (/\b(common|typically|usually|often|mostly|style|traditional|older|newer)\b/i.test(t._clean) ? 12 : 0)
  );
}
function vegScore(t) {
  return (
    baseScore(t) +
    (t.tags.includes('vegetation') ? 260 : 0) +
    (RX.vegetationFile.test(t._file) ? 135 : 0) +
    countMatches(t._clean, RX.vegetationText) * 18 +
    (/\b(common|typically|usually|often|mostly|found|grow|native|planted|cultivat)\b/i.test(t._clean) ? 12 : 0)
  );
}
const GROUND_BAD_FILE =
  /map|topograph|coverage|satellite|earthquake|watertower|camera|bollard|guardrail|licen[cs]e|(^|[_-])(sign|signs|signposts?|signage)|(streetsigns?|roadsigns?|pole|poles|pylon|poletop)/i;
const GROUND_BAD_STRUCTURE = /architecture|architectural|(^|[_-])(house|houses|roof|roofs|building|buildings|hut|huts|cabin|cabins)([_.-]|$)|village|apartments?/i;
const GROUND_BAD_LAND = /architecture|architectural|(^|[_-])(mountain|mountains|desert|landscape|terrain|coast|valley|cliffs?)([_.-]|$)|mountain|desert|landscape|terrain/i;

const landCandidates = allTips.filter(
  (t) =>
    t._guide.isLocation &&
    !GROUND_BAD_FILE.test(t._file) &&
    !GROUND_BAD_STRUCTURE.test(t._file) &&
    (t.tags.includes('landscape') || RX.landscapeText.test(t._clean) || RX.landscapeFile.test(t._file)),
);
const ARCH_BAD_ITEM_FILE = /house.?number|housenumber|electricity.?counter|(^|[_-])(fence|fences|watertower)|ruapehu|earthquake/i;
const ARCH_BAD_ITEM_TEXT = /\b(house numbers?|electricity counters?|security fences|fences? and walls|volcanic landscape|earthquake)\b/i;
const archCandidates = allTips.filter(
  (t) =>
    t._guide.isLocation &&
    !GROUND_BAD_FILE.test(t._file) &&
    !GROUND_BAD_LAND.test(t._file) &&
    !ARCH_BAD_ITEM_FILE.test(t._file) &&
    !ARCH_BAD_ITEM_TEXT.test(t._clean.slice(0, 140)) &&
    (t.tags.includes('architecture') || RX.architectureText.test(t._clean) || RX.architectureFile.test(t._file)),
);
const vegCandidates = allTips.filter(
  (t) =>
    t._guide.isLocation &&
    !GROUND_BAD_FILE.test(t._file) &&
    !GROUND_BAD_LAND.test(t._file) &&
    (t.tags.includes('vegetation') || RX.vegetationText.test(t._clean) || RX.vegetationFile.test(t._file)),
);

function selectGround(pool, scoreFn, target, exclude) {
  const filtered = pool.filter((t) => !exclude.has(t.id) && t.sourceImage);
  const groups = [...groupBySlug(filtered).entries()].map(([slug, arr]) => {
    const sorted = [...arr].sort((a, b) => scoreFn(b) - scoreFn(a));
    return { slug, guide: guideBySlug[slug], sorted, taken: 0 };
  });
  groups.sort((a, b) => scoreFn(b.sorted[0]) - scoreFn(a.sorted[0]));
  const chosen = [];
  const used = new Set();
  for (const cont of CONTINENT_ORDER) {
    const cg = groups.filter((g) => g.guide.continent === cont);
    for (const g of cg.slice(0, 2)) {
      if (chosen.length >= target) break;
      chosen.push(g.sorted[0]);
      g.taken = 1;
      used.add(g.slug);
    }
  }
  for (const g of groups) {
    if (chosen.length >= target) break;
    if (used.has(g.slug)) continue;
    chosen.push(g.sorted[0]);
    g.taken = 1;
    used.add(g.slug);
  }
  if (chosen.length < target) {
    const extra = groups.filter((g) => g.sorted.length > 1 && g.taken < 2).sort((a, b) => scoreFn(b.sorted[1]) - scoreFn(a.sorted[1]));
    for (const g of extra) {
      if (chosen.length >= target) break;
      chosen.push(g.sorted[1]);
    }
  }
  return chosen.sort((a, b) => orderForOutput(a, b));
}

const groundUsed = new Set();
const groundByTheme = {
  landscape: selectGround(landCandidates, landScore, 30, groundUsed),
  architecture: selectGround(archCandidates, archScore, 24, groundUsed),
  vegetation: selectGround(vegCandidates, vegScore, 24, groundUsed),
};
for (const theme of Object.keys(groundByTheme)) for (const t of groundByTheme[theme]) t._theme = theme;
const groundSel = [];
{
  const maxLen = Math.max(...Object.values(groundByTheme).map((a) => a.length));
  for (let i = 0; i < maxLen; i++) {
    for (const theme of ['landscape', 'architecture', 'vegetation']) {
      const item = groundByTheme[theme][i];
      if (item) groundSel.push(item);
    }
  }
}

/* ---- Camera & coverage ---- */

const STOP_RES = {
  gen2: /\bgen(?:eration)?[ -]?2\b/i,
  gen3: /\bgen(?:eration)?[ -]?3\b/i,
  gen4: /\bgen(?:eration)?[ -]?4\b/i,
  smallcam: /smallcam|small[ -]?cam|smaller camera|small camera/i,
  lowcam: /lowcam|low[ -]?cam|mounted lower|lower vantage|camera is (?:mounted )?lower|mounted lower than|camera (?:is )?mounted lower|lower mount(?:ing)?|low camera mount/i,
  car: /(?:google|street view)\s+(?:car|vehicle|truck|pickup|suv)|\b(?:car|truck|pickup|pick-up|suv|vehicle|bronco|roof ?rack|snorkel|side mirrors?|car blur|following car)\b[^.]{0,80}\b(?:coverage|gen(?:eration)?\s*[234]|street view|google)\b|\b(?:coverage|gen(?:eration)?\s*[234]|street view|google)\b[^.]{0,80}\b(?:car|truck|pickup|pick-up|suv|vehicle|bronco|roof ?rack|snorkel|side mirrors?|car blur|following car)\b|car blur|following (?:car|truck)|(?:car|truck|vehicle) (?:is|can be) (?:seen|visible)|visible (?:car|truck|vehicle)|\b(?:black|white|blue|red|grey|gray|silver) (?:street view |google )?(?:car|truck|pickup|suv)\b/i,
  unofficial: /\b(?:official )?ari\b|trekker|unofficial|tripod|photosphere|shitcam/i,
};
const KNOWN_PRIMARY_ORDER = ['smallcam', 'lowcam', 'gen2', 'gen3', 'gen4', 'car', 'unofficial'];
const CAR_STRONG = /\b(?:google|street view)\s+(?:car|vehicle|truck|pickup|suv)|pickup truck|roof ?rack|snorkel|visible (?:google )?(?:car|truck|vehicle)|(?:car|truck|vehicle) (?:is|can be) (?:seen|visible)|following (?:car|truck)|street view car|google car\b/i;
const CAMERA_CONTEXT = /coverage|camera|street view|google|gen(?:eration)?\s*[234]|smallcam|small[ -]?cam|lowcam|low[ -]?cam|\bari\b|trekker|tripod|photosphere|imagery|car blur|blur/i;
const CAMERA_EARLY = /coverage|camera|street view|google|gen(?:eration)?\s*[234]|smallcam|small[ -]?cam|lowcam|low[ -]?cam|\bari\b|trekker|tripod|photosphere|imagery|\bcar\b|\btruck\b|pickup|\bsuv\b|vehicle|blur|antenna|mirror|roof ?rack|snorkel/i;
const CAMERA_OTHER_TAGS = ['language', 'bollard', 'pole', 'chevron/sign', 'architecture', 'landscape', 'vegetation', 'roadline', 'guardrail', 'license plates'];
const CAMERA_BAD_FILE = /coverage.?map|location.?map|cameragens|allcov|coverage_map|cameras?_?map|camera_?map|_coverage\.(png|jpg|jpeg|webp)|^egypt-coverage-map|\.svg$|1280px|1024px|locator|_in_france|_in_the_/i;
const CAMERA_BAD_TEXT = /this is a .{0,30}coverage map|here is .{0,30}coverage map|map (?:of|showing) (?:the )?(?:coverage|locations)|coverage map of/i;

function cameraStopsFor(t) {
  const stops = [];
  for (const id of KNOWN_PRIMARY_ORDER) {
    if (STOP_RES[id].test(t._clean)) stops.push(id);
  }
  return stops;
}

function primaryCameraStop(stops, clean) {
  for (const id of ['smallcam', 'lowcam', 'unofficial']) if (stops.includes(id)) return id;
  if (stops.includes('car') && CAR_STRONG.test(clean)) return 'car';
  const gens = stops
    .filter((id) => ['gen2', 'gen3', 'gen4'].includes(id))
    .sort((a, b) => clean.search(STOP_RES[a]) - clean.search(STOP_RES[b]));
  if (gens.length) return gens[0];
  if (stops.includes('car')) return 'car';
  return null;
}

const CAMERA_FIRST_TERM = /coverage|camera|street view|google|gen(?:eration)?[ -]?[234]|smallcam|small[ -]?cam|lowcam|low[ -]?cam|\bari\b|trekker|tripod|photosphere|imagery|blur|antenna|mirrors?|\bcar\b|\btruck\b|pickup|\bsuv\b|vehicle|roof ?rack|snorkel/i;
const CAMERA_NON_CAM_BEFORE = /signs?|plates?|licen[cs]e|markers?|bins?|bollards?|poles?|houses?|buildings?|roofs?|architecture|landscape|trees?|flowers?|crops?|fences?|walls?|road ?lines?|guardrails?|streets?/i;

function cameraRelevant(t) {
  if (!t._guide.isLocation || !t.sourceImage) return false;
  if (CAMERA_BAD_FILE.test(t._file) || CAMERA_BAD_TEXT.test(t._clean)) return false;
  const isCoverageTag = t.tags.includes('coverage') || t.tags.includes('moving info');
  if (!isCoverageTag && t.tags.some((tag) => CAMERA_OTHER_TAGS.includes(tag))) return false;
  if (!CAMERA_CONTEXT.test(t._hay)) return false;
  const firstSentence = t._clean.split(/[.!?]/)[0] || '';
  const camPos = firstSentence.search(CAMERA_FIRST_TERM);
  if (camPos < 0) return false;
  if (CAMERA_NON_CAM_BEFORE.test(firstSentence.slice(0, camPos))) return false;
  if (camPos > 70 && !isCoverageTag) return false;
  const stops = cameraStopsFor(t);
  if (!stops.length) return false;
  if (stops.every((s) => s === 'car') && !/car|truck|pickup|suv|bronco|roof ?rack|snorkel|mirror/i.test(t._clean)) return false;
  return true;
}

const cameraPool = allTips
  .filter(cameraRelevant)
  .map((t) => {
    const stops = cameraStopsFor(t);
    const primary = primaryCameraStop(stops, t._clean);
    return { ...t, _stops: stops, _stop: primary };
  })
  .filter((t) => t._stop);

const cameraSel = [];
{
  const bonus = (t) =>
    (t._stop === 'unofficial' ? 24 : t._stop === 'lowcam' ? 40 : t._stop === 'smallcam' ? 22 : t._stop === 'gen2' ? 20 : t._stop === 'gen4' ? 18 : 0) +
    (t.tags.includes('coverage') ? 180 : 0) +
    (t.tags.includes('moving info') ? 70 : 0) +
    (STOP_RES[t._stop].test(t._clean) ? 40 : 0) +
    (t._stops.length > 1 ? 6 : 0);
  const sorted = [...cameraPool].sort((a, b) => baseScore(b) + bonus(b) - (baseScore(a) + bonus(a)));
  const stopCap = { gen2: 18, gen3: 24, gen4: 22, smallcam: 24, lowcam: 18, unofficial: 22, car: 30 };
  const stopCount = {};
  const countryCount = {};
  const chosen = [];
  for (const t of sorted) {
    const sc = stopCount[t._stop] || 0;
    const cc = countryCount[t.slug] || 0;
    if (sc >= stopCap[t._stop]) continue;
    if (cc >= 3) continue;
    if (chosen.length >= 126) break;
    chosen.push(t);
    stopCount[t._stop] = sc + 1;
    countryCount[t.slug] = cc + 1;
  }
  chosen.sort((a, b) => KNOWN_PRIMARY_ORDER.indexOf(a._stop) - KNOWN_PRIMARY_ORDER.indexOf(b._stop) || orderForOutput(a, b));
  cameraSel.push(...chosen);
}




/* ---- Guide summaries for the Atlas ---- */

for (const g of guides) {
  const tips = allTips.filter((t) => t.slug === g.slug);
  const tagCounts = {};
  for (const t of tips) for (const tag of t.tags) if (tag !== 'important') tagCounts[tag] = (tagCounts[tag] || 0) + 1;
  g.topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([tag, count]) => ({ tag, label: TAG_LABELS[tag] || tag, count }));
  const sorted = [...tips].filter((t) => t.sourceImage).sort((a, b) => baseScore(b) - baseScore(a));
  g.keyClues = sorted.slice(0, 3).sort((a, b) => a.order - b.order);
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

const countCountries = (arr) => new Set(arr.map((t) => t.slug)).size;
const lineCountryCount = (arr) => countCountries(arr);
const lineSelCount = () => roadcraftSel.filter((t) => (t._kinds || []).includes('line')).length;
const railSelCount = () => roadcraftSel.filter((t) => (t._kinds || []).includes('rail')).length;
const stats = {
  totalTips,
  totalSteps,
  totalImages,
  bollards: [bollardsSel.length, countCountries(bollardsSel)],
  poles: [polesSel.length, countCountries(polesSel)],
  signs: [signsSel.length, countCountries(signsSel)],
  language: [languageSel.length, countLanguages(languageSel)],
  plates: [platesSel.length, countCountries(platesSel)],
  roadcraft: [roadcraftSel.length, countCountries(roadcraftSel)],
  furniture: [furnitureSel.length, countCountries(furnitureSel)],
  ground: [groundSel.length, countCountries(groundSel)],
  camera: [cameraSel.length, countCountries(cameraSel)],
};
function countLanguages(arr) {
  return countCountries(arr);
}
console.log('Guides:', guides.length, '| tips:', totalTips, '| steps:', totalSteps);
console.log('Selection:', JSON.stringify(stats));
console.log('AUDIT candidates', JSON.stringify({ bollards: [bollardCandidates.length, countCountries(bollardCandidates), bollardsSel.length], poles: [poleCandidates.length, countCountries(poleCandidates), polesSel.length], signs: [signCandidates.length, countCountries(signCandidates), signsSel.length], language: [languageCandidates.length, languageSel.length], plates: [plateCandidates.length, platesSel.length], lines: [lineCandidates.length, lineCountryCount(lineCandidates), lineSelCount()], rails: [railCandidates.length, countCountries(railCandidates), railSelCount()], furniture: [furnitureCandidates.length, countCountries(furnitureCandidates), furnitureSel.length], ground: [landCandidates.length, archCandidates.length, vegCandidates.length, groundSel.length], camera: [cameraPool.length, cameraSel.length] }));
console.log('Bollard noise dropped:', bollardNoise.length, bollardNoise.map((t) => `${t.slug}:${t.sourceImage?.split('/').pop()}`).join(', '));
console.log('Camera stops:', Object.fromEntries(CAMERA_STOPS.map((s) => [s.id, cameraSel.filter((t) => t._stop === s.id).length])));
{
  const st = {};
  for (const t of signsSel) { const ty = signTypeFor(t); st[ty] = (st[ty] || 0) + 1; }
  console.log('Sign types:', JSON.stringify(st));
}
console.log('Ground:', Object.fromEntries(Object.entries(groundByTheme).map(([k, v]) => [k, v.length])));
const noCoords = guides.filter((g) => g.isLocation && (!Number.isFinite(g.lat) || !Number.isFinite(g.lng)));
console.log('Location guides without coords:', noCoords.map((g) => g.slug));
console.log('Location guides without featureId:', guides.filter((g) => g.isLocation && !g.featureId).map((g) => `${g.slug}:${g.iso2}`));
console.log('Non-location guides:', guides.filter((g) => !g.isLocation).map((g) => `${g.slug} (${g.clueCount} clues)`));
console.log('Updated range:', [...guides].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)).map((g) => g.updatedAt.slice(0, 10)).slice(0, 2), '→', [...guides].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0].updatedAt.slice(0, 10));

// Write a selection snapshot for inspection
const snapshot = {
  stats,
  bollards: bollardsSel.map((t) => ({ slug: t.slug, img: t.sourceImage, text: textOf(t).slice(0, 160) })),
  poles: polesSel.map((t) => ({ slug: t.slug, img: t.sourceImage, traits: poleTraits(t), text: textOf(t).slice(0, 140) })),
  signs: signsSel.map((t) => ({ slug: t.slug, img: t.sourceImage, text: textOf(t).slice(0, 140) })),
  language: languageSel.map((t) => ({ slug: t.slug, img: t.sourceImage, text: textOf(t).slice(0, 140) })),
  plates: platesSel.map((t) => ({ slug: t.slug, img: t.sourceImage, text: textOf(t).slice(0, 140) })),
  roadcraft: roadcraftSel.map((t) => ({ slug: t.slug, img: t.sourceImage, kinds: t._kinds, text: textOf(t).slice(0, 140) })),
  furniture: furnitureSel.map((t) => ({ slug: t.slug, img: t.sourceImage, text: textOf(t).slice(0, 140) })),
  ground: groundSel.map((t) => ({ slug: t.slug, img: t.sourceImage, theme: t._theme, text: textOf(t).slice(0, 140) })),
  camera: cameraSel.map((t) => ({ slug: t.slug, img: t.sourceImage, stop: t._stop, stops: t._stops, text: textOf(t).slice(0, 160) })),
};
fs.writeFileSync(path.join(CACHE, 'selection.json'), JSON.stringify(snapshot, null, 1));

if (SELECT_ONLY) {
  console.log('Selection-only run complete. Snapshot at', path.join(CACHE, 'selection.json'));
  process.exit(0);
}

/* ------------------------------------------------------------------ */
/* Image pipeline                                                      */
/* ------------------------------------------------------------------ */

let sharpStats = { downloaded: 0, cached: 0, failed: 0 };
const failedImages = [];
const localImageCache = new Map();

const MIRROR_BASES = [
  'https://currywarrior.github.io/geoguessr-guide/',
  'https://raw.githubusercontent.com/Currywarrior/geoguessr-guide/master/',
];

function mirrorCandidates(sourceUrl) {
  const clean = sourceUrl.split('?')[0];
  const m = clean.match(/^\/images\/([^/]+)\/(.+)$/);
  if (!m) return [];
  const slug = m[1];
  let file = m[2];
  try {
    file = decodeURIComponent(file);
  } catch {
    /* keep the raw name */
  }
  file = file.replace(/\.[a-z0-9]+$/i, '.webp');
  const encoded = file
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return MIRROR_BASES.map((base) => `${base}assets/img/plonkit/${slug}/${encoded}`);
}

async function fetchFromMirror(sourceUrl) {
  for (const url of mirrorCandidates(sourceUrl)) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': CURL_UA }, signal: AbortSignal.timeout(25000) });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 200 && buf[0] !== 0x3c) return buf;
    } catch {
      /* try the next mirror */
    }
  }
  return null;
}

async function fetchOriginal(sourceUrl, attempt = 1) {
  const clean = sourceUrl.split('?')[0];
  const hash = crypto.createHash('sha1').update(clean).digest('hex');
  const cachePath = path.join(RAW_CACHE, hash);
  if (fs.existsSync(cachePath) && fs.statSync(cachePath).size > 200) {
    sharpStats.cached += 1;
    return fs.readFileSync(cachePath);
  }
  // Primary source: public webp mirror of the Plonk It guide images (GitHub Pages / raw).
  // Plonk It's own /images/ path has a strict Cloudflare quota, so it is only a fallback here.
  const mirrored = await fetchFromMirror(sourceUrl);
  if (mirrored) {
    fs.writeFileSync(cachePath, mirrored);
    sharpStats.downloaded += 1;
    sharpStats.mirrored = (sharpStats.mirrored || 0) + 1;
    return mirrored;
  }
  const url = BASE_URL + encodeURI(clean).replace(/#/g, '%23');
  const part = `${cachePath}.part-${process.pid}-${attempt}`;
  try {
    await execFileAsync(
      'curl.exe',
      ['-sS', '-L', '--fail', '--max-time', '25', '-A', CURL_UA, '-e', BASE_URL + '/guide', '-H', 'Accept: image/avif,image/webp,image/*,*/*;q=0.8', '-o', part, url],
      { windowsHide: true, maxBuffer: 1024 * 1024 },
    );
    const buf = fs.readFileSync(part);
    if (buf.length < 200) throw new Error('tiny response');
    if (buf[0] === 0x3c) throw new Error('HTML error response');
    fs.renameSync(part, cachePath);
    sharpStats.downloaded += 1;
    return buf;
  } catch (err) {
    try {
      fs.unlinkSync(part);
    } catch {
      /* ignore */
    }
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 600));
      return fetchOriginal(sourceUrl, attempt + 1);
    }
    throw err;
  }
}

const publicDir = path.join(PROJECT, 'public');
const normalized = (s) =>
  s
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42) || 'image';

async function materialize(sourceUrl, group, baseName, { maxWidth = 1100, quality = 82 } = {}) {
  const clean = sourceUrl.split('?')[0];
  const hash = crypto.createHash('sha1').update(clean).digest('hex').slice(0, 8);
  const safeBase = normalized(baseName);
  const relDir = group === 'hero' ? 'images/heroes' : group === 'manual' ? 'images/manual' : 'images/clues';
  const fileName = group === 'manual' ? `${safeBase}-${hash}.webp` : `${safeBase}-${hash}.webp`;
  const rel = `${relDir}/${fileName}`;
  const outPath = path.join(publicDir, relDir, fileName);
  const key = `${group}:${sourceUrl}:${maxWidth}`;
  if (localImageCache.has(key)) return localImageCache.get(key);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  try {
    const buf = await fetchOriginal(sourceUrl);
    const pipeline = sharp(buf, { animated: false }).rotate().resize({ width: maxWidth, withoutEnlargement: true });
    const meta = await pipeline.clone().metadata();
    const out = await pipeline.webp({ quality, effort: 4 }).toBuffer({ resolveWithObject: true });
    fs.writeFileSync(outPath, out.data);
    const info = { src: rel, w: out.info.width, h: out.info.height, bytes: out.data.length, source: sourceUrl };
    localImageCache.set(key, info);
    return info;
  } catch (err) {
    sharpStats.failed += 1;
    failedImages.push(`${sourceUrl} (${err.message})`);
    const fallback = { src: null, w: 0, h: 0, bytes: 0, source: sourceUrl, error: err.message };
    localImageCache.set(key, fallback);
    return fallback;
  }
}

// Run with limited concurrency
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/* Collect image jobs */
const selectionBuckets = {
  bollards: bollardsSel,
  poles: polesSel,
  signs: signsSel,
  language: languageSel,
  plates: platesSel,
  roadcraft: roadcraftSel,
  furniture: furnitureSel,
  ground: groundSel,
  camera: cameraSel,
};
const clueJobs = new Map(); // sourceImage -> promise info
const allClueSources = new Set();
for (const arr of Object.values(selectionBuckets)) for (const t of arr) if (t.sourceImage) allClueSources.add(t.sourceImage);
for (const g of guides) for (const t of g.keyClues) if (t.sourceImage) allClueSources.add(t.sourceImage);

console.log(`Preparing ${allClueSources.size} clue images, ${guides.filter((g) => g.heroSource).length} hero images, ${MANUAL_ASSETS.length} manual images...`);

const clueList = [...allClueSources];
await mapLimit(clueList, 10, async (src) => {
  const info = await materialize(src, 'clue', src, { maxWidth: 1000, quality: 82 });
  clueJobs.set(src, info);
});

const heroList = guides.filter((g) => g.heroSource);
await mapLimit(heroList, 8, async (g) => {
  const info = await materialize(g.heroSource, 'hero', `${g.slug}-hero`, { maxWidth: 1440, quality: 80 });
  g._heroInfo = info;
});
const manualInfo = {};
for (const a of MANUAL_ASSETS) {
  manualInfo[a.key] = await materialize(a.src, 'manual', a.key, { maxWidth: 1400, quality: 82 });
}

console.log('Image stats:', sharpStats, 'failed:', failedImages.length);
if (failedImages.length) console.log(failedImages.slice(0, 30).join('\n'));

/* ------------------------------------------------------------------ */
/* Build final data                                                    */
/* ------------------------------------------------------------------ */

function itemFor(t, extras = {}, tab = null) {
  const g = t._guide || guideBySlug[t.slug];
  const info = clueJobs.get(t.sourceImage);
  return {
    id: t.id,
    slug: t.slug,
    country: g.title,
    code: g.code,
    featureId: g.featureId || null,
    cats: g.cats,
    continent: g.continent,
    tags: t.tags,
    text: t.text,
    image: info?.src || null,
    w: info?.w || 0,
    h: info?.h || 0,
    imageLink: t.imageLink || null,
    imageSource: t.sourceImage,
    lat: g.lat,
    lng: g.lng,
    level: classifyLevel(t, tab, extras),
    ...extras,
  };
}

function compactGuide(g, withKeyClues = true) {
  const hero = g._heroInfo?.src || null;
  return {
    slug: g.slug,
    title: g.title,
    code: g.code,
    iso2: g.iso2,
    featureId: g.featureId,
    cats: g.cats,
    continent: g.continent,
    updatedAt: g.updatedAt,
    updatedLabel: g.updatedLabel,
    isLocation: g.isLocation,
    lat: g.lat,
    lng: g.lng,
    drivesOn: g.drivesOn,
    heroImage: hero,
    heroW: g._heroInfo?.w || 0,
    heroH: g._heroInfo?.h || 0,
    stepCount: g.stepCount,
    steps: g.steps,
    clueCount: g.clueCount,
    topTags: g.topTags,
    keyClues: withKeyClues ? g.keyClues.map((t) => itemFor(t)) : [],
    sourceUrl: g.sourceUrl,
  };
}

const tabsData = {
  bollards: bollardsSel.map((t) => itemFor(t, {}, 'bollards')),
  poles: polesSel.map((t) => {
    const traits = poleTraits(t);
    return itemFor(t, { traits: traits.length ? traits : ['other'] }, 'poles');
  }),
  signage: {
    signs: signsSel.map((t) => itemFor(t, { signType: signTypeFor(t) }, 'signs')),
    language: languageSel.map((t) => itemFor(t, {}, 'language')),
    plates: platesSel.map((t) => itemFor(t, {}, 'plates')),
  },
  roadcraft: roadcraftSel.map((t) => itemFor(t, { kinds: t._kinds }, 'roadcraft')),
  furniture: furnitureSel.map((t) => itemFor(t, {}, 'furniture')),
  ground: groundSel.map((t) => itemFor(t, { theme: t._theme }, 'ground')),
  camera: cameraSel.map((t) => itemFor(t, { primaryStop: t._stop, stops: t._stops }, 'camera')),
};

const manualImages = {};
for (const a of MANUAL_ASSETS) {
  const info = manualInfo[a.key];
  manualImages[a.key] = { src: info?.src, w: info?.w || 0, h: info?.h || 0, alt: a.alt, source: a.src };
}

/* Cover picks — chosen from selected specimens (edit specs here if needed). */

function pickCover(bucket, specs) {
  const arr = bucket.filter((it) => it.image);
  for (const s of specs) {
    const cands = arr.filter((it) => it.slug === s.slug && (!s.re || s.re.test(it.imageSource || '')));
    if (s.pick) return cands[s.pick] || cands[0] || null;
    if (cands.length) return cands[0];
  }
  return arr[0] || null;
}

const heroPicks = {
  bollard: pickCover(tabsData.bollards, [{ slug: 'france', re: /\/Bollard\.png$/i }, { slug: 'germany' }, { slug: 'japan' }]),
  pole: pickCover(tabsData.poles, [{ slug: 'japan', re: /pole|top|insulator/i }, { slug: 'germany' }, { slug: 'united-states' }]),
  sign: pickCover(tabsData.signage.signs, [{ slug: 'japan', re: /stop|sign/i }, { slug: 'united-states' }, { slug: 'france' }]),
  roadline: pickCover(
    tabsData.roadcraft.filter((i) => i.kinds.includes('line')),
    [{ slug: 'united-states', re: /road_lines/i }, { slug: 'france', re: /Lines_dashes|Middle_Z/i }, { slug: 'japan' }],
  ),
  ground: pickCover(
    tabsData.ground.filter((i) => i.theme === 'landscape'),
    [{ slug: 'austria', re: /landscape/i }, { slug: 'albania' }, { slug: 'rwanda' }],
  ),
  camera: pickCover(tabsData.camera, [{ slug: 'kenya', re: /2Bfollow_2Bcar/i }, { slug: 'rwanda', re: /Truck_Truncated/i }, { slug: 'nigeria' }]),
  plates: pickCover(tabsData.signage.plates, [{ slug: 'france' }, { slug: 'kenya' }, { slug: 'brazil' }]),
};

const tiles = {
  bollards: tabsData.bollards.find((i) => i.id === heroPicks.bollard?.id) || tabsData.bollards[0],
  poles: tabsData.poles.find((i) => i.slug === 'japan') || tabsData.poles[0],
  signage: tabsData.signage.signs.find((i) => i.id === heroPicks.sign?.id) || tabsData.signage.signs[0],
  roadcraft: tabsData.roadcraft.find((i) => i.id === heroPicks.roadline?.id) || tabsData.roadcraft[0],
  ground: tabsData.ground.find((i) => i.id === heroPicks.ground?.id) || tabsData.ground[0],
  camera: tabsData.camera.find((i) => i.id === heroPicks.camera?.id) || tabsData.camera[0],
};

const locationGuides = guides.filter((g) => g.isLocation);
const sortedByUpdate = [...guides].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
const latestUpdate = sortedByUpdate[0].updatedAt;
const uniqueClueSpecimens = new Set(
  Object.values(selectionBuckets)
    .flatMap((b) => (Array.isArray(b) ? b : []))
    .map((t) => t.id),
).size;

const atlas = {
  meta: {
    generatedAt: new Date().toISOString(),
    sourceName: 'Plonk It',
    sourceUrl: BASE_URL + '/guide',
    guidesRead: guides.length,
    locationGuides: locationGuides.length,
    guidesWithClues: guides.filter((g) => g.clueCount > 0).length,
    totalTips,
    totalSteps,
    totalImages,
    specimens: uniqueClueSpecimens,
    latestUpdate,
    updatedLabel: new Date(latestUpdate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    tabs: {
      bollards: { count: tabsData.bollards.length, countries: countCountries(bollardsSel) },
      poles: { count: tabsData.poles.length, countries: countCountries(polesSel) },
      signage: {
        signs: tabsData.signage.signs.length,
        language: tabsData.signage.language.length,
        plates: tabsData.signage.plates.length,
        total: tabsData.signage.signs.length + tabsData.signage.language.length + tabsData.signage.plates.length,
        countries: new Set([...signsSel, ...languageSel, ...platesSel].map((t) => t.slug)).size,
      },
      roadcraft: { count: tabsData.roadcraft.length, countries: countCountries(roadcraftSel) },
      furniture: { count: tabsData.furniture.length, countries: countCountries(furnitureSel) },
      ground: {
        count: tabsData.ground.length,
        countries: countCountries(groundSel),
        themes: Object.fromEntries(Object.entries(groundByTheme).map(([k, v]) => [k, v.length])),
      },
      camera: {
        count: tabsData.camera.length,
        countries: countCountries(cameraSel),
        stops: CAMERA_STOPS.map((s) => {
          const group = tabsData.camera.filter((i) => i.primaryStop === s.id);
          return {
            id: s.id,
            label: s.label,
            title: s.title,
            deck: s.deck,
            count: group.length,
            countries: new Set(group.map((i) => i.slug)).size,
            totalMentions: tabsData.camera.filter((i) => i.stops.includes(s.id)).length,
          };
        }).filter((s) => s.count > 0),
      },
    },
  },
  guides: guides.map((g) => compactGuide(g)),
  tabs: tabsData,
  hero: { picks: heroPicks, tiles },
  manualImages,
  cameraStops: CAMERA_STOPS.map(({ re, ...rest }) => rest),
};

const outDir = path.join(PROJECT, 'src', 'data');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'atlas.json');
fs.writeFileSync(outPath, JSON.stringify(toUSDeep(atlas)));
const bytes = fs.statSync(outPath).size;
console.log(`Wrote ${outPath} (${(bytes / 1024 / 1024).toFixed(2)} MB)`);

// quick manifest summary
const manifest = {
  totalLocalImages: [...localImageCache.values()].filter((v) => v.src).length,
  totalBytes: [...localImageCache.values()].reduce((a, v) => a + (v.bytes || 0), 0),
  failed: failedImages,
  specs: {
    bollards: tabsData.bollards.length,
    poles: tabsData.poles.length,
    signs: tabsData.signage.signs.length,
    language: tabsData.signage.language.length,
    plates: tabsData.signage.plates.length,
    roadcraft: tabsData.roadcraft.length,
    furniture: tabsData.furniture.length,
    ground: tabsData.ground.length,
    camera: tabsData.camera.length,
  },
  heroes: guides.map((g) => ({ slug: g.slug, hero: g._heroInfo?.src || null })).filter((h) => !h.hero),
  keyCluesMissingImages: guides.filter((g) => g.isLocation && g.keyClues.some((t) => !clueJobs.get(t.sourceImage)?.src)).map((g) => g.slug),
};
fs.writeFileSync(path.join(CACHE, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log('Manifest:', JSON.stringify({ totalLocalImages: manifest.totalLocalImages, totalMB: +(manifest.totalBytes / 1048576).toFixed(1), failed: manifest.failed.length, missingHeroes: manifest.heroes.length, keyCluesMissingImages: manifest.keyCluesMissingImages.length }));
console.log('Hero picks:', Object.fromEntries(Object.entries(heroPicks).map(([k, v]) => [k, `${v?.slug || '—'} : ${v?.imageSource?.split('/').pop() || '—'}`])));
