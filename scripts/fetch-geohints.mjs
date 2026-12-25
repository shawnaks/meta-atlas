/**
 * Fetches the GeoHints meta pages (HTML via r.jina.ai) into a local cache and
 * the section cover images. Run before scripts/build-geohints.mjs.
 *
 * Usage: node scripts/fetch-geohints.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const CACHE = process.env.GEOHINTS_CACHE || 'C:/Users/shawn/AppData/Local/Temp/opencode/geohints';
const HTML_DIR = path.join(CACHE, 'html');
const COVER_DIR = path.join(CACHE, 'covers');
fs.mkdirSync(HTML_DIR, { recursive: true });
fs.mkdirSync(COVER_DIR, { recursive: true });

export const SECTIONS = [
  { id: 'architecture', slug: 'architecture', label: 'Architecture', cover: 'architecture.jpg' },
  { id: 'bollards', slug: 'bollards', label: 'Bollards', cover: 'bollards.jpg' },
  { id: 'cameraGens', slug: 'cameraGens', label: 'Camera Gens', cover: 'cameraGens.jpg' },
  { id: 'companies', slug: 'companies', label: 'Companies', cover: 'companies.jpg' },
  { id: 'countries', slug: 'countries', label: 'Countries', cover: 'countries.jpg' },
  { id: 'currencies', slug: 'currencies', label: 'Currencies', cover: 'currencies.jpg' },
  { id: 'domains', slug: 'domains', label: 'Domains', cover: 'domains.jpg' },
  { id: 'drivingSide', slug: 'drivingSide', label: 'Driving Side', cover: 'drivingSide.jpg' },
  { id: 'flags', slug: 'flags', label: 'Flags', cover: 'flags.jpg' },
  { id: 'followCars', slug: 'followCars', label: 'Follow Cars', cover: 'followCars.jpg' },
  { id: 'googleVehicles', slug: 'googleVehicles', label: 'Google Vehicles', cover: 'vehicles.jpg' },
  { id: 'houseNumbers', slug: 'houseNumbers', label: 'House Numbers', cover: 'houseNumbers.jpg' },
  { id: 'licensePlates', slug: 'licensePlates', label: 'License Plates', cover: 'licensePlates.jpg' },
  { id: 'lines', slug: 'lines', label: 'Lines', cover: 'lines.jpg' },
  { id: 'nature', slug: 'nature', label: 'Nature', cover: 'nature.jpg' },
  { id: 'phoneNumbers', slug: 'phoneNumbers', label: 'Phone Numbers', cover: 'phoneNumbers.jpg' },
  { id: 'postBoxes', slug: 'postBoxes', label: 'Post Boxes', cover: 'postBoxes.jpg' },
  { id: 'rifts', slug: 'rifts', label: 'Rifts', cover: 'rifts.jpg' },
  { id: 'sceneries', slug: 'sceneries', label: 'Scenery', cover: 'sceneries.jpg' },
  { id: 'sidewalks', slug: 'sidewalks', label: 'Sidewalks', cover: 'sidewalks.jpg' },
  { id: 'signs', slug: 'signs', label: 'Signs', cover: 'signs.jpg' },
  { id: 'snow', slug: 'snow', label: 'Snow', cover: 'snow.jpg' },
  { id: 'streetSuffix', slug: 'streetSuffix', label: 'Street Suffix', cover: 'streetSuffix.jpg' },
  { id: 'trafficLights', slug: 'trafficLights', label: 'Traffic Lights', cover: 'trafficLights.jpg' },
  { id: 'utilityPoles', slug: 'utilityPoles', label: 'Utility Poles', cover: 'utilityPoles.jpg' },
  { id: 'years', slug: 'years', label: 'Years', cover: 'years.jpg' },
];

const CDN = 'https://ocsc00skc0wokcs8kw8g8k84.geohints.com/storage';
const only = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchHtml(section) {
  const file = path.join(HTML_DIR, `${section.slug}.html`);
  if (fs.existsSync(file) && fs.statSync(file).size > 5000) {
    console.log('cached html', section.slug);
    return;
  }
  const url = `https://r.jina.ai/https://geohints.com/meta/${section.slug}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await execFileAsync('curl.exe', ['-s', '-m', '120', '-H', 'X-Return-Format: html', '-o', file, url], { maxBuffer: 1024 * 1024 });
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      if (size > 5000) {
        console.log('fetched html', section.slug, size);
        return;
      }
      console.log('short response', section.slug, size, 'attempt', attempt);
    } catch (e) {
      console.log('fetch error', section.slug, e.message.slice(0, 80));
    }
    await sleep(4000 * attempt);
  }
}

async function fetchCover(section) {
  const file = path.join(COVER_DIR, section.cover);
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return;
  const url = `${CDN}/metas/${section.cover}`;
  try {
    await execFileAsync('curl.exe', ['-s', '-m', '60', '-o', file, url], { maxBuffer: 1024 * 1024 });
    console.log('fetched cover', section.cover, fs.existsSync(file) ? fs.statSync(file).size : 0);
  } catch (e) {
    console.log('cover error', section.cover, e.message.slice(0, 80));
  }
}

const list = only.length ? SECTIONS.filter((s) => only.includes(s.id)) : SECTIONS;
for (const section of list) {
  await fetchHtml(section);
  await fetchCover(section);
  await sleep(2200);
}

// Subcategory pages for Companies and Google Vehicles (by country view).
const EXTRA = [
  'companies/beer',
  'companies/gasStations',
  'companies/post',
  'googleVehicles/animals',
  'googleVehicles/atvs',
  'googleVehicles/boats',
  'googleVehicles/cableCars',
  'googleVehicles/cars',
  'googleVehicles/motorcycles',
  'googleVehicles/others',
  'googleVehicles/snowmobiles',
  'googleVehicles/trains',
  // GeoHints sign subpages: full photo galleries shown under each sign-type subpage.
  'signs/stop',
  'signs/yield',
  'signs/chevrons',
  'signs/pedestrian',
  'signs/railwayCrossing',
  'signs/animalWarning',
  'signs/roadNumbering',
  'signs/directions',
  'signs/speed',
  'signs/streetNames',
  'signs/backOfSigns',
  'signs/signPosts',
  'signs/citySigns',
  'signs/river',
  'signs/busStop',
  'signs/tramStop',
  'signs/tramSpeed',
];
if (!only.length) {
  for (const sub of EXTRA) {
    const file = path.join(HTML_DIR, sub.replace(/\//g, '_') + '.html');
    if (fs.existsSync(file) && fs.statSync(file).size > 5000) continue;
    const url = `https://r.jina.ai/https://geohints.com/meta/${sub}`;
    try {
      await execFileAsync('curl.exe', ['-s', '-m', '120', '-H', 'X-Return-Format: html', '-o', file, url], { maxBuffer: 1024 * 1024 });
      console.log('fetched extra', sub, fs.existsSync(file) ? fs.statSync(file).size : 0);
    } catch (e) {
      console.log('extra fetch error', sub, e.message.slice(0, 80));
    }
    await sleep(2200);
  }
}
console.log('done', list.length);
