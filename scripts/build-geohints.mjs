/**
 * Parses the cached GeoHints meta pages into src/data/geohints.json, the
 * license-plate sheet and the 17 sign-subpage photo galleries into
 * src/data/signLibrary.json, and downloads/resizes entry, plate and sign
 * images plus section covers into public/images/geohints/.
 *
 * Prerequisites: node scripts/fetch-geohints.mjs (cached HTML + covers,
 * including companies/*, googleVehicles/* and signs/* subpages).
 * Usage: node scripts/build-geohints.mjs [--no-images]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { toUS } from './us-spelling.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = process.env.GEOHINTS_CACHE || 'C:/Users/shawn/AppData/Local/Temp/opencode/geohints';
const HTML_DIR = path.join(CACHE, 'html');
const COVER_DIR = path.join(CACHE, 'covers');
const PUBLIC = path.join(ROOT, 'public');
const OUT_JSON = path.join(ROOT, 'src', 'data', 'geohints.json');
const NO_IMAGES = process.argv.includes('--no-images');

const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();

function sampleEven(arr, cap) {
  if (!cap || arr.length <= cap) return arr;
  const out = [];
  for (let i = 0; i < cap; i++) out.push(arr[Math.floor((i * arr.length) / cap)]);
  return out;
}

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext({ javaScriptEnabled: false });
const page = await context.newPage();

async function parse(slug, fn) {
  const file = path.join(HTML_DIR, `${slug}.html`);
  if (!fs.existsSync(file)) throw new Error(`Missing cached HTML: ${file}`);
  const html = fs.readFileSync(file, 'utf8');
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  return page.evaluate(fn);
}

/* ---------- parsers ---------- */

function parseImageCards(slug, cap = 0) {
  return parse(slug, () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const sr = document.querySelector('#search-results');
    if (!sr) return [];
    const entries = [];
    let group = '';
    for (const child of sr.children) {
      if (child.matches('.text-center') && !child.querySelector('img') && !/flex/.test(child.className)) {
        group = n(child.textContent);
        continue;
      }
      let cards = [...child.children].filter((c) => /text-white/.test(c.className) && /text-md/.test(c.className));
      if (!cards.length) cards = [...sr.children].filter((c) => /text-white/.test(c.className) && /text-md/.test(c.className));
      for (const card of cards) {
        if (!card.querySelector('img') && !card.querySelector('.font-bold')) continue;
        const title = n(card.querySelector('.font-bold')?.textContent || '');
        const imgs = [...card.querySelectorAll('img')].map((i) => i.getAttribute('src')).filter(Boolean);
        const tags = [...card.querySelectorAll('span')].map((s) => n(s.textContent)).filter(Boolean);
        let note = '';
        for (const d of card.querySelectorAll(':scope > div')) {
          if (d.classList.contains('font-bold')) continue;
          if (d.querySelector('img') || d.querySelector('span')) continue;
          const t = n(d.textContent);
          if (t) note += (note ? ' · ' : '') + t;
        }
        entries.push({ group, title, note, tags, imgs });
      }
    }
    return entries;
  }).then((arr) => sampleEven(arr, cap));
}

function parseCompanies(slug) {
  return parse(slug, () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const out = [];
    for (const sec of document.querySelectorAll('#responsive section')) {
      const group = n(sec.querySelector('h2')?.textContent || '');
      for (const card of sec.querySelectorAll('.break-inside-avoid')) {
        const title = n(card.querySelector('h3')?.textContent || '');
        const brands = [...card.querySelectorAll('a')]
          .map((a) => ({
            name: n(a.querySelector('span')?.textContent || a.textContent || ''),
            img: a.querySelector('img')?.getAttribute('src') || '',
          }))
          .filter((b) => b.name || b.img);
        if (!title && !brands.length) continue;
        out.push({ group, title, tags: brands.map((b) => b.name).filter(Boolean), imgs: brands.map((b) => b.img).filter(Boolean) });
      }
    }
    return out;
  });
}

// GeoHints lists only ".eu" for many EU members; prepend the national ccTLD those countries actually use.
const EU_CC_TLD = {
  Croatia: '.hr', Finland: '.fi', France: '.fr', Greece: '.gr', Hungary: '.hu', Ireland: '.ie', Italy: '.it',
  Latvia: '.lv', Lithuania: '.lt', Luxembourg: '.lu', Malta: '.mt', Netherlands: '.nl', Poland: '.pl', Portugal: '.pt',
  Romania: '.ro', Slovakia: '.sk', Slovenia: '.si', Sweden: '.se',
};

function parseDomains() {
  return parse('domains', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return [...document.querySelectorAll('#search-results .p-4.border')]
      .map((card) => {
        const kids = [...card.children];
        const title = n(kids[0]?.textContent);
        const tags = [...(kids[1]?.children || [])].map((x) => n(x.textContent)).filter(Boolean);
        const cc = EU_CC_TLD[title];
        if (cc && tags.includes('.eu') && !tags.includes(cc)) tags.unshift(cc);
        return { title, tags };
      })
      .filter((e) => e.title);
  });
}

function parseCurrencies() {
  return parse('currencies', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return [...document.querySelectorAll('#responsive > div.bg-gray-800')]
      .map((card) => {
        const title = n(card.querySelector('h2')?.textContent);
        const blocks = [...card.children].find((c) => c !== card.querySelector('h2'));
        const currencies = [...(blocks?.children || [])].map((block) => {
          const name = n(block.querySelector('h3')?.textContent);
          const fields = {};
          block.querySelectorAll('tr').forEach((tr) => {
            const tds = tr.querySelectorAll('td');
            if (tds.length >= 2) fields[n(tds[0].textContent).replace(/:$/, '')] = n(tds[1].textContent);
          });
          return {
            name,
            symbol: fields.Symbol || '',
            status: fields['Official Status'] || '',
            code: fields.Code || '',
            ...(fields['End Date'] ? { note: `until ${fields['End Date']}` } : {}),
          };
        });
        return { title, currencies: currencies.filter((c) => c.name) };
      })
      .filter((e) => e.title);
  });
}

function parsePhones() {
  return parse('phoneNumbers', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const sr = document.querySelector('#search-results');
    const out = [];
    let group = '';
    for (const el of sr.children) {
      if (el.classList.contains('font-bold') && el.children.length === 0) {
        group = n(el.textContent);
        continue;
      }
      const span = el.querySelector('span.font-thin');
      const full = n(el.textContent);
      const country = span ? n(span.textContent) : full;
      const code = span ? full.slice(0, Math.max(0, full.length - country.length)).trim() : '';
      if (country) out.push({ group, title: country, note: code });
    }
    return out;
  });
}

function parseStreetSuffix() {
  return parse('streetSuffix', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    return [...document.querySelectorAll('#search-results .grid.items-start.h-full')]
      .map((card) => {
        const title = n(card.children[0]?.textContent);
        const body = card.children[1];
        const languages = [];
        let cur = null;
        for (const ch of body ? body.children : []) {
          if (ch.classList.contains('font-thin')) {
            cur = { language: n(ch.textContent), suffixes: [] };
            languages.push(cur);
          } else if (cur) {
            const parts = [...ch.children].map((x) => n(x.textContent));
            if (parts.length >= 2) cur.suffixes.push({ short: toUS(parts[0]), full: toUS(parts[1]) });
            else if (parts.length === 1) cur.suffixes.push({ short: toUS(parts[0]), full: toUS(parts[0]) });
          }
        }
        return { title, languages };
      })
      .filter((e) => e.title);
  });
}

function parseSnow() {
  return parse('snow', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const inner = document.querySelector('#responsive > div');
    const intro = n([...inner.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join(' '));
    const groups = [...document.querySelectorAll('#responsive .bg-gray-800')].map((g) => ({
      name: n(g.querySelector('h2')?.textContent),
      countries: [...g.querySelectorAll('.border-2.border-white.p-2')].map((x) => n(x.textContent)).filter(Boolean),
    }));
    return { intro, groups };
  });
}

function parseYears() {
  return parse('years', () => {
    const n = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const sr = document.querySelector('#search-results');
    const blocks = [...sr.children];
    const readGrid = (block) => {
      if (!block) return [];
      const grid = [...block.children].find((c) => c.classList.contains('grid'));
      return [...(grid?.children || [])]
        .map((card) => ({
          title: n(card.querySelector('h2')?.textContent),
          tags: [...card.querySelectorAll('a')].map((a) => n(a.textContent)).filter(Boolean),
        }))
        .filter((e) => e.title);
    };
    return { byCountry: readGrid(blocks[0]), byYear: readGrid(blocks[1]) };
  });
}

function parseLicensePlates() {
  return parse('licensePlates', () => {
    const n = (s) => (s || '').replace(/[\u200b\u200c]/g, '').replace(/\s+/g, ' ').trim();
    const sr = document.querySelector('#search-results');
    const out = [];
    let group = '';
    for (const child of sr.children) {
      if (child.matches('.text-center') && !child.querySelector('img') && !/flex/.test(child.className)) {
        group = n(child.textContent);
        continue;
      }
      const cards = [...child.children].filter((c) => /text-white/.test(c.className) && /text-md/.test(c.className));
      for (const c of cards) {
        const title = n(c.querySelector('.font-bold')?.textContent);
        let variant = '';
        let current = '';
        const imgs = [];
        for (const node of c.childNodes) {
          if (node.nodeType === 3) {
            const t = n(node.textContent);
            if (t) current = t.replace(/:$/, '');
          } else if (node.nodeType === 1) {
            if (node.tagName === 'IMG') {
              imgs.push({ label: current, src: node.getAttribute('src') });
              current = '';
            } else if (node.classList?.contains('font-thin')) {
              const t = n(node.textContent);
              if (t) variant = t;
            }
          }
        }
        if (title || imgs.length) out.push({ group, title, variant, imgs: imgs.filter((i) => i.src) });
      }
    }
    return out;
  });
}

function parseSignGallery(sub) {
  return parse(`signs_${sub}`, () => {
    const n = (s) => (s || '').replace(/[\u200b\u200c]/g, '').replace(/\s+/g, ' ').trim();
    const sr = document.querySelector('#search-results');
    if (!sr) return [];
    const rows = [];
    let continent = '';
    let country = '';
    const readImages = (wrap, cont, ctry) => {
      if (!wrap) return;
      for (const card of wrap.querySelectorAll(':scope > div')) {
        const img = card.querySelector('img');
        const src = img?.getAttribute('src');
        if (!src) continue;
        const label = n(card.querySelector('.font-thin')?.textContent || '');
        const link = card.querySelector('a')?.getAttribute('href') || '';
        rows.push({ continent: cont, country: ctry, src, label, link });
      }
    };
    for (const child of sr.children) {
      if (child.matches('.text-center') && !/flex/.test(child.className)) {
        continent = n(child.textContent);
        continue;
      }
      if (child.matches('span.font-bold')) {
        country = n(child.textContent);
        continue;
      }
      if (child.matches('div.flex.flex-wrap')) {
        readImages(child, continent, country);
        continue;
      }
      if (child.querySelector(':scope > span.font-bold')) {
        for (const el of child.children) {
          if (el.matches('span.font-bold')) country = n(el.textContent);
          else if (el.matches('div.flex.flex-wrap')) readImages(el, continent, country);
        }
      }
    }
    return rows;
  });
}

/* ---------- image fetching ---------- */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
async function fetchBuffer(url, attempt = 1) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://geohints.com/' }, signal: AbortSignal.timeout(25000) });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 60) return buf;
    }
  } catch {
    /* fall through to the resizer proxy below */
  }
  if (attempt === 1) {
    const bare = url.replace(/^https?:\/\//, '');
    const proxy = `https://images.weserv.nl/?url=${encodeURIComponent(bare)}&w=640`;
    try {
      const res = await fetch(proxy, { signal: AbortSignal.timeout(30000) });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 60) return buf;
      }
    } catch {
      /* ignore */
    }
    return fetchBuffer(url, 2);
  }
  return null;
}

let imageStats = { cached: 0, built: 0, failed: 0 };
async function buildImage(url, rel, { width = 520, quality = 70 } = {}) {
  const outPath = path.join(PUBLIC, rel);
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) {
    imageStats.cached += 1;
    return true;
  }
  if (NO_IMAGES) return false;
  const buf = await fetchBuffer(url);
  if (!buf) {
    imageStats.failed += 1;
    console.log('  ! image failed', url);
    return false;
  }
  try {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const out = await sharp(buf, { animated: false })
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 4 })
      .toBuffer();
    fs.writeFileSync(outPath, out);
    imageStats.built += 1;
    return true;
  } catch (e) {
    imageStats.failed += 1;
    console.log('  ! sharp failed', url.split('/').slice(-2).join('/'), e.message.slice(0, 60));
    return false;
  }
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
      done += 1;
      if (done % 100 === 0) console.log(`  images ${done}/${items.length}`, imageStats);
    }
  }
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/* ---------- assemble library sections ---------- */

const sections = {};
const imageJobs = [];
let entryIdCounter = 0;
const nextId = (prefix) => `${prefix}-${++entryIdCounter}`;

function addEntry(sectionId, raw, { sub = '', extra = {} } = {}) {
  const entry = {
    id: nextId(sectionId),
    sub,
    group: raw.group || '',
    title: raw.title || '',
    note: raw.note || '',
    tags: raw.tags || [],
    text: raw.text || '',
    ...extra,
  };
  if (raw.img) {
    const rel = `images/geohints/${sectionId}/${entryIdCounter}.webp`;
    entry.image = rel;
    imageJobs.push({ url: raw.img, rel, kind: raw.imgKind || 'photo' });
  }
  return entry;
}

// Simple image-card sections (continent-grouped)
for (const [id, slug] of [
  ['flags', 'flags'],
  ['followCars', 'followCars'],
  ['houseNumbers', 'houseNumbers'],
  ['postBoxes', 'postBoxes'],
  ['rifts', 'rifts'],
  ['sidewalks', 'sidewalks'],
  ['trafficLights', 'trafficLights'],
]) {
  const raw = await parseImageCards(slug);
  sections[id] = {
    layout: 'image',
    entries: raw.map((r) =>
      addEntry(id, { group: r.group, title: r.title, note: r.note, tags: r.tags, img: r.imgs[0] || '' }, {
        extra: { imgKind: id === 'flags' ? 'flag' : 'photo' },
      }),
    ),
  };
  console.log(id, 'entries', sections[id].entries.length);
}

// Google Vehicles (subcategories, capped per subcategory)
const GV_SUBS = [
  ['animals', 'Animals'],
  ['atvs', 'ATV'],
  ['boats', 'Boats'],
  ['cableCars', 'Cable Cars'],
  ['cars', 'Cars'],
  ['motorcycles', 'Motorcycles'],
  ['others', 'Others'],
  ['snowmobiles', 'Snowmobiles'],
  ['trains', 'Trains'],
];
{
  const entries = [];
  for (const [sub, label] of GV_SUBS) {
    const raw = await parseImageCards(`googleVehicles_${sub}`, 42);
    for (const r of raw) {
      entries.push(addEntry('googleVehicles', { group: r.group, title: r.title, note: r.note, tags: r.tags, img: r.imgs[0] || '' }, { sub }));
    }
  }
  sections.googleVehicles = { layout: 'image', subcats: GV_SUBS.map(([id, label]) => ({ id, label })), entries };
  console.log('googleVehicles entries', entries.length);
}

// Companies (subcategories: beer, gas stations, post)
const COMPANY_SUBS = [
  ['beer', 'Beer'],
  ['gasStations', 'Gas Stations'],
  ['post', 'Post'],
];
{
  const entries = [];
  for (const [sub, label] of COMPANY_SUBS) {
    const raw = await parseCompanies(`companies_${sub}`);
    for (const r of raw) {
      const entry = addEntry(
        'companies',
        { group: r.group, title: r.title, tags: [], img: r.imgs[0] || '' },
        { sub, extra: { brands: r.tags, imgKind: 'logo' } },
      );
      entries.push(entry);
    }
  }
  sections.companies = { layout: 'companies', subcats: COMPANY_SUBS.map(([id, label]) => ({ id, label })), entries };
  console.log('companies entries', entries.length);
}

// Text-only sections
sections.domains = { layout: 'domains', entries: (await parseDomains()).map((r) => ({ id: nextId('domains'), ...r })) };
console.log('domains entries', sections.domains.entries.length);

sections.currencies = { layout: 'currencies', entries: (await parseCurrencies()).map((r) => ({ id: nextId('currencies'), ...r })) };
console.log('currencies entries', sections.currencies.entries.length);

sections.phoneNumbers = {
  layout: 'phone',
  entries: (await parsePhones()).map((r) => ({ id: nextId('phoneNumbers'), group: r.group, title: r.title, note: r.note })),
};
console.log('phoneNumbers entries', sections.phoneNumbers.entries.length);

sections.streetSuffix = {
  layout: 'streetSuffix',
  entries: (await parseStreetSuffix()).map((r) => ({ id: nextId('streetSuffix'), title: r.title, languages: r.languages })),
};
console.log('streetSuffix entries', sections.streetSuffix.entries.length);

const snow = await parseSnow();
sections.snow = { layout: 'snow', intro: snow.intro, groups: snow.groups };
console.log('snow groups', snow.groups.map((g) => `${g.name}:${g.countries.length}`).join(', '));

const years = await parseYears();
sections.years = { layout: 'years', byCountry: years.byCountry, byYear: years.byYear };
console.log('years byCountry', years.byCountry.length, 'byYear', years.byYear.length);

// License plates (GeoHints plate wall): every card can hold several labeled plate images.
{
  const raw = await parseLicensePlates();
  const entries = [];
  for (const r of raw) {
    const id = nextId('licensePlates');
    const images = r.imgs.map((im, ii) => {
      const rel = `images/geohints/licensePlates/${id}-${ii}.webp`;
      imageJobs.push({ url: im.src, rel, kind: 'plate' });
      return { src: rel, label: im.label };
    });
    entries.push({ id, group: r.group, title: r.title, variant: r.variant, images, image: images[0]?.src || '' });
  }
  sections.licensePlates = { layout: 'plates', entries };
  console.log('licensePlates entries', entries.length, 'images', entries.reduce((sum, e) => sum + e.images.length, 0));
}

/* ---------- GeoHints sign library (17 sign subpages, full galleries) ---------- */

const SIGN_LIBRARY_SUBS = [
  ['stop', 'Stop signs'],
  ['yield', 'Yield signs'],
  ['chevrons', 'Chevrons'],
  ['pedestrian', 'Pedestrian signs'],
  ['railwayCrossing', 'Railway crossings'],
  ['animalWarning', 'Animal warning signs'],
  ['roadNumbering', 'Road numbering'],
  ['directions', 'Direction signs'],
  ['speed', 'Speed signs'],
  ['streetNames', 'Street name signs'],
  ['backOfSigns', 'Back of signs'],
  ['signPosts', 'Signposts'],
  ['citySigns', 'City signs'],
  ['river', 'River signs'],
  ['busStop', 'Bus stops'],
  ['tramStop', 'Tram stops'],
  ['tramSpeed', 'Tram speed signs'],
];

async function buildSignWebp(url, outPath, svg) {
  if (fs.existsSync(outPath) && fs.statSync(outPath).size > 120) return true;
  if (NO_IMAGES) return false;
  const buf = await fetchBuffer(url);
  if (!buf) return false;
  try {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    // GeoHints serves vector signs (tiny SVGs, sometimes with huge viewBoxes) and JPG photos.
    const out = await sharp(buf, { animated: false, limitInputPixels: false })
      .resize(svg ? { width: 360, withoutEnlargement: false } : { width: 440, withoutEnlargement: true })
      .webp({ quality: svg ? 78 : 72, effort: 4 })
      .toBuffer();
    fs.writeFileSync(outPath, out);
    return true;
  } catch (e) {
    console.log('  ! sign image failed', url.split('/').pop(), e.message.slice(0, 50));
    return false;
  }
}

const signLibrary = {
  meta: {
    source: 'GeoHints',
    sourceUrl: 'https://geohints.com/meta/signs',
    note: 'Sign images scraped from GeoHints sign subpages and stored locally; rights remain with GeoHints and its contributors.',
  },
  subs: {},
};
{
  const jobs = [];
  for (const [sub, label] of SIGN_LIBRARY_SUBS) {
    const rows = await parseSignGallery(sub);
    const kept = [];
    rows.forEach((r, i) => {
      const rel = `images/geohints/signs/${sub}/${i + 1}.webp`;
      const svg = /\.svg(\?|$)/i.test(r.src);
      jobs.push({ url: r.src, outPath: path.join(PUBLIC, rel), svg, rel, sub });
      kept.push({ ...r, rel });
    });
    signLibrary.subs[sub] = { label, rows: kept };
  }
  console.log('sign library jobs', jobs.length);
  let done = 0;
  let ok = 0;
  if (!NO_IMAGES) {
    await mapLimit(jobs, 12, async (job) => {
      const good = await buildSignWebp(job.url, job.outPath, job.svg);
      if (good) ok += 1;
      done += 1;
      if (done % 500 === 0) console.log(`  sign images ${done}/${jobs.length} (ok ${ok})`);
    });
  }
  console.log('sign library images ready', ok, 'of', jobs.length);
  for (const [sub, label] of SIGN_LIBRARY_SUBS) {
    const { rows } = signLibrary.subs[sub];
    const countries = [];
    const byCountry = new Map();
    for (const r of rows) {
      const outPath = path.join(PUBLIC, r.rel);
      if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 120) continue;
      if (!byCountry.has(r.country)) {
        const c = { country: r.country, continent: r.continent, images: [] };
        byCountry.set(r.country, c);
        countries.push(c);
      }
      byCountry.get(r.country).images.push({ src: r.rel, label: r.label || '', link: r.link || '' });
    }
    signLibrary.subs[sub] = { label, countries };
  }
  // Traffic lights: reuse the already-downloaded GeoHints trafficLights entries.
  {
    const byCountry = new Map();
    const countries = [];
    for (const e of sections.trafficLights?.entries || []) {
      if (!e.image) continue;
      const key = e.title;
      if (!byCountry.has(key)) {
        const c = { country: e.title, continent: e.group || '', images: [] };
        byCountry.set(key, c);
        countries.push(c);
      }
      byCountry.get(key).images.push({ src: e.image, label: e.note || '', link: '' });
    }
    signLibrary.subs.trafficLights = { label: 'Traffic lights', countries };
  }
  signLibrary.meta.imageCount = Object.values(signLibrary.subs).reduce(
    (sum, s) => sum + s.countries.reduce((n, c) => n + c.images.length, 0),
    0,
  );
  const OUT_SIGN_LIBRARY = path.join(ROOT, 'src', 'data', 'signLibrary.json');
  fs.writeFileSync(OUT_SIGN_LIBRARY, JSON.stringify(signLibrary));
  const summary = Object.fromEntries(Object.entries(signLibrary.subs).map(([k, v]) => [k, `${v.countries.reduce((n, c) => n + c.images.length, 0)} img / ${v.countries.length} c`]));
  console.log('sign library', JSON.stringify(summary));
  console.log('wrote', OUT_SIGN_LIBRARY, fs.statSync(OUT_SIGN_LIBRARY).size, 'bytes');
}

/* ---------- download entry images + covers ---------- */

console.log('image jobs', imageJobs.length);
if (!NO_IMAGES) {
  await mapLimit(imageJobs, 8, async (job) => {
    const opts = job.kind === 'flag' ? { width: 420, quality: 78 } : job.kind === 'logo' ? { width: 360, quality: 74 } : job.kind === 'plate' ? { width: 520, quality: 74 } : { width: 520, quality: 68 };
    return buildImage(job.url, job.rel, opts);
  });
}

const COVERS = {
  architecture: 'architecture.jpg',
  bollards: 'bollards.jpg',
  cameraGens: 'cameraGens.jpg',
  companies: 'companies.jpg',
  countries: 'countries.jpg',
  currencies: 'currencies.jpg',
  domains: 'domains.jpg',
  drivingSide: 'drivingSide.jpg',
  flags: 'flags.jpg',
  followCars: 'followCars.jpg',
  googleVehicles: 'vehicles.jpg',
  houseNumbers: 'houseNumbers.jpg',
  licensePlates: 'licensePlates.jpg',
  lines: 'lines.jpg',
  nature: 'nature.jpg',
  phoneNumbers: 'phoneNumbers.jpg',
  postBoxes: 'postBoxes.jpg',
  rifts: 'rifts.jpg',
  sceneries: 'sceneries.jpg',
  sidewalks: 'sidewalks.jpg',
  signs: 'signs.jpg',
  snow: 'snow.jpg',
  streetSuffix: 'streetSuffix.jpg',
  trafficLights: 'trafficLights.jpg',
  utilityPoles: 'utilityPoles.jpg',
  years: 'years.jpg',
};
if (!NO_IMAGES) {
  for (const [id, file] of Object.entries(COVERS)) {
    const src = path.join(COVER_DIR, file);
    const rel = `images/geohints/covers/${id}.webp`;
    const outPath = path.join(PUBLIC, rel);
    if (!fs.existsSync(src)) {
      console.log('  ! missing cover', file);
      continue;
    }
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 200) continue;
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const out = await sharp(src).resize({ width: 720, withoutEnlargement: true }).webp({ quality: 76, effort: 4 }).toBuffer();
    fs.writeFileSync(outPath, out);
  }
}

const entryCounts = Object.fromEntries(
  Object.entries(sections).map(([k, v]) => [
    k,
    v.entries ? v.entries.length : (v.groups || []).reduce((s, g) => s + g.countries.length, 0) || (v.byCountry || []).length,
  ]),
);
const totalEntries = Object.values(entryCounts).reduce((a, b) => a + b, 0);
const payload = {
  meta: {
    generatedAt: new Date().toISOString(),
    source: 'GeoHints',
    sourceUrl: 'https://geohints.com/',
    imageCount: imageJobs.length,
    entryCount: totalEntries,
    entryCounts,
    note: 'Section entries, text and imagery are scraped from GeoHints (geohints.com) and remain the work of its contributors.',
  },
  covers: Object.fromEntries(Object.keys(COVERS).map((id) => [id, `images/geohints/covers/${id}.webp`])),
  sections,
};
fs.writeFileSync(OUT_JSON, JSON.stringify(payload));
console.log('wrote', OUT_JSON, fs.statSync(OUT_JSON).size, 'bytes');
console.log('image stats', imageStats);
console.log('entry counts', entryCounts, 'total', totalEntries);
await browser.close();
