import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT = 'C:/Users/shawn/AppData/Local/Temp/opencode/atlas-review';
fs.mkdirSync(OUT, { recursive: true });

const atlas = JSON.parse(fs.readFileSync(new URL('../src/data/atlas.json', import.meta.url), 'utf8'));
const geohints = JSON.parse(fs.readFileSync(new URL('../src/data/geohints.json', import.meta.url), 'utf8'));
const signLib = JSON.parse(fs.readFileSync(new URL('../src/data/signLibrary.json', import.meta.url), 'utf8'));
const libImgCount = (subs) => subs.reduce((n, s) => n + (signLib.subs[s]?.countries || []).reduce((m, c) => m + c.images.length, 0), 0);
const libCountryCount = (subs) => {
  const set = new Set();
  for (const s of subs) for (const c of signLib.subs[s]?.countries || []) set.add(c.country);
  return set.size;
};
const guideBySlug = new Map(atlas.guides.map((g) => [g.slug, g]));
const allTabs = {
  bollards: atlas.tabs.bollards,
  poles: atlas.tabs.poles,
  signs: atlas.tabs.signage.signs,
  language: atlas.tabs.signage.language,
  plates: atlas.tabs.signage.plates,
  roadcraft: atlas.tabs.roadcraft,
  furniture: atlas.tabs.furniture,
  ground: atlas.tabs.ground,
  camera: atlas.tabs.camera,
};
const tier = (arr, lvl) => arr.filter((i) => i.level <= lvl);
const countriesAt = (arr, lvl) => new Set(tier(arr, lvl).map((i) => i.slug)).size;
const allTier = (lvl) => Object.values(allTabs).reduce((sum, arr) => sum + tier(arr, lvl).length, 0);
const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const keyCluesAll = atlas.guides.filter((g) => g.isLocation).flatMap((g) => g.keyClues);
const sheetFamilies = [
  ['bollards', 'Bollards', atlas.tabs.bollards],
  ['poles', 'Poles', atlas.tabs.poles],
  ['signs', 'Road signs', atlas.tabs.signage.signs],
  ['language', 'Words & script', atlas.tabs.signage.language],
  ['plates', 'License plates', atlas.tabs.signage.plates],
  ['roadcraft', 'Roadcraft & furniture', [...atlas.tabs.roadcraft, ...atlas.tabs.furniture]],
  ['ground', 'Ground', atlas.tabs.ground],
  ['camera', 'Camera', atlas.tabs.camera],
];
const sheetFor = (slug, lvl) => {
  const groups = sheetFamilies
    .map(([id, label, arr]) => ({ id, label, items: arr.filter((i) => i.slug === slug && i.level <= lvl) }))
    .filter((g) => g.items.length);
  return { groups, count: groups.reduce((n, g) => n + g.items.length, 0) };
};
const allTabsTotal = Object.values(allTabs).reduce((n, arr) => n + arr.length, 0);
const countryContinent = (() => {
  const m = {};
  for (const arr of Object.values(allTabs)) for (const it of arr) if (it.country && it.continent && !m[it.country]) m[it.country] = it.continent;
  return m;
})();
const quizPoolAt = (lvl) => {
  const set = new Set();
  for (const arr of Object.values(allTabs)) for (const it of arr) if (it.level <= lvl && it.image && it.country) set.add(`${it.continent}|${it.country}`);
  return set;
};

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));

const results = [];
const check = (name, ok, extra = '') => {
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
};

const pinClick = (scope, slug) =>
  page.evaluate(
    ({ scope, slug }) => {
      const root = document.querySelector(scope) || document;
      const el = root.querySelector(`.wmap-pin[data-pin="${slug}"]`);
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return true;
    },
    { scope, slug },
  );
const polygonClick = (scope, slug) => {
  const fid = guideBySlug.get(slug)?.featureId;
  if (!fid) return Promise.resolve(false);
  return page.evaluate(
    ({ scope, fid }) => {
      const el = document.querySelector(`${scope} .wmap-country[data-fid="${fid}"]`);
      if (!el) return false;
      el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      return true;
    },
    { scope, fid },
  );
};
const geoTransform = (scope) =>
  page.evaluate((scope) => document.querySelector(`${scope} .wmap-geo`)?.getAttribute('transform'), scope);
const zoomMap = async (scope) => {
  await page.evaluate((scope) => {
    const svg = document.querySelector(`${scope} svg`);
    const r = svg.getBoundingClientRect();
    svg.dispatchEvent(
      new WheelEvent('wheel', {
        deltaY: -140,
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, scope);
  await page.waitForTimeout(140);
};
const go = async (hash) => {
  await page.goto('http://127.0.0.1:5173/#' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
};
const setLevel = async (lvl) => {
  await page.selectOption('#player-level', lvl);
  await page.waitForTimeout(380);
};
const zoomOf = async (scope) => {
  const t = (await geoTransform(scope)) || '';
  const m = t.match(/scale\(([^)]+)\)/);
  return m ? Number(m[1]) : 0;
};
const resetMap = async (scope) => {
  await page.evaluate((s) => document.querySelector(`${s} [aria-label="Reset map view"]`)?.click(), scope);
  await page.waitForTimeout(280);
};

/* ------------------------------------------------------------------ */
/* HOME (first visit defaults to beginner; the rest of the suite runs at intermediate) */
/* ------------------------------------------------------------------ */
await go('home');
check('home: first visit defaults to the beginner cut', (await page.inputValue('#player-level')) === 'beginner');
check('home: title is not duplicated on first visit', (await page.title()) === 'Meta Atlas — GeoGuessr metas, re-cut by clue', await page.title());
check(
  'home: beginner hero uses plain labels and shows the Ten countries to learn first card',
  (await page.locator('.first-country').count()) === 10 &&
    /Ten countries to learn first/i.test(await page.locator('.first-countries h2').innerText()) &&
    /Bollard clue/i.test(await page.locator('.hero-board').innerText()) &&
    !/POLE HARDWARE/i.test(await page.locator('.hero-board').innerText()),
  `${await page.locator('.first-country').count()} cards`,
);
check(
  'home: beginner path links to stop signs, the quiz and plain tile copy',
  (await page.locator('.level-step').nth(1).getAttribute('href')) === '#signage/signs/stop' &&
    /short posts at the edge of the road/i.test(await page.locator('.tile--bollards .tell-copy p').innerText()),
);
await page.screenshot({ path: `${OUT}/qa-home-first-visit.png` });
await setLevel('intermediate');
check('home: picker switches to intermediate', (await page.inputValue('#player-level')) === 'intermediate');
check('home: dropdown has three levels', (await page.locator('#player-level option').count()) === 3);
check('home: hero title', (await page.locator('h1').innerText()).includes('TELLS'));
check('home: 6 tell tiles', (await page.locator('.tell-tile').count()) === 6);
check('home: first-countries card hidden above beginner', (await page.locator('.first-countries').count()) === 0);
check('home: 4 secondary entries incl. GeoHints', (await page.locator('.extra-tab').count()) === 4 && (await page.locator('.extra-tab', { hasText: 'GeoHints library' }).count()) === 1);
check('home: intermediate path heading', /toolkit/i.test(await page.locator('.level-path h2').innerText()), await page.locator('.level-path h2').innerText());
await page.locator('.tell-tile.tile--camera').click();
await page.waitForTimeout(500);
check(
  'home -> camera tab navigation',
  page.url().endsWith('#camera') && (await page.locator('h1').innerText()).toLowerCase().includes('camera &'),
  await page.locator('h1').innerText(),
);

/* ------------------------------------------------------------------ */
/* BOLLARDS                                                            */
/* ------------------------------------------------------------------ */
await go('bollards');
const bItems2 = tier(allTabs.bollards, 2);
check(
  'bollards: initial map zooms to the France tell instead of showing the whole world',
  (await zoomOf('.bollard-map')) > 2 && (await page.locator('.bp-head h2').innerText()) === 'FRANCE',
  `scale ${await zoomOf('.bollard-map')}`,
);
check(
  'bollards: level band shows level counts',
  (await page.locator('.level-band-text').innerText()).includes(`Showing ${bItems2.length} of ${allTabs.bollards.length} bollard clues`),
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').slice(0, 80),
);
await resetMap('.bollard-map');
check(
  'bollards: reset returns to the world view with every country pin in the cut',
  (await zoomOf('.bollard-map')) === 1 && (await page.locator('.bollard-map .wmap-pin').count()) === countriesAt(allTabs.bollards, 2),
  `${await page.locator('.bollard-map .wmap-pin').count()} pins vs ${countriesAt(allTabs.bollards, 2)}`,
);
await pinClick('.bollard-map', 'germany');
await page.waitForTimeout(600);
const bAfterPin = await geoTransform('.bollard-map');
check(
  'bollards: pin selects Germany and zooms the map to it',
  (await page.locator('.bp-head h2').innerText()) === 'GERMANY' && (await zoomOf('.bollard-map')) > 2,
  bAfterPin,
);
const bPoly = await polygonClick('.bollard-map', 'mexico');
await page.waitForTimeout(550);
const bAfterPoly = await geoTransform('.bollard-map');
check(
  'bollards: country polygon selects Mexico and zooms the map to it',
  bPoly && (await page.locator('.bp-head h2').innerText()) === 'MEXICO' && (await zoomOf('.bollard-map')) > 1.5 && bAfterPoly !== bAfterPin,
  bAfterPoly,
);
await page.screenshot({ path: `${OUT}/qa-bollards-germany.png` });

await resetMap('.bollard-map');
await pinClick('.bollard-map', 'france');
await page.waitForTimeout(450);
const vcount = await page.locator('.bp-variant').count();
if (vcount > 1) {
  await page.locator('.bp-variant').nth(1).click();
  await page.waitForTimeout(250);
}
check('bollards: variants switch', vcount > 1 && (await page.locator('.bp-variant.is-active').innerText()) === '2', `variants=${vcount}`);

// Lookalike lab (visual nuance plates)
await page.locator('#nuance-title').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
check('bollards: lookalike lab has 4 pairs', (await page.locator('.nuance-card').count()) === 4);
check(
  'bollards: lookalike lab has 8 full photos + 8 detail plates',
  (await page.locator('.nuance-photo').count()) === 8 && (await page.locator('.nuance-detail img').count()) === 8,
);
const nuanceLoaded = await page.evaluate(async () => {
  const imgs = [...document.querySelectorAll('.nuance-detail img, .nuance-photo img')];
  for (const img of imgs) {
    img.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 90));
  }
  await Promise.all(
    imgs.map((img) =>
      img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; }),
    ),
  );
  return imgs.every((img) => img.complete && img.naturalWidth > 0);
});
check('bollards: lookalike photos + plates all load', nuanceLoaded);
await page.locator('.nuance-card').first().scrollIntoViewIfNeeded();
await page.waitForTimeout(350);
await page.screenshot({ path: `${OUT}/qa-bollards-nuance.png` });
await page.locator('.nuance-photo').first().click();
await page.waitForTimeout(450);
check(
  'bollards: nuance photo opens the full clue drawer',
  (await page.locator('.drawer').count()) === 1 && (await page.locator('.drawer-head h2').innerText()) === 'FRANCE',
);
await page.locator('.drawer-close').click();
await page.waitForTimeout(300);

// Bollard key tree (whole tree visible; branches and outcomes are explored, not quizzed)
const bKey = page.locator('.bollard-notes .dkey');
check(
  'bollards: key is a full tree showing every question, branch and outcome at once',
  (await bKey.count()) === 1 &&
    /WHICH BOLLARD IS IT\?/i.test(await bKey.locator('h3').innerText()) &&
    (await bKey.locator('.kt-qbtn').count()) === 9 &&
    (await bKey.locator('.kt-branch-btn').count()) === 19 &&
    (await bKey.locator('.kt-leaf').count()) === 11,
  `${await bKey.locator('.kt-qbtn').count()} questions / ${await bKey.locator('.kt-branch-btn').count()} branches / ${await bKey.locator('.kt-leaf').count()} outcomes`,
);
check('bollards: key tree opens with a how-to-read panel, not a quiz step', /HOW TO READ THE TREE/i.test(await bKey.locator('.dkey-panel').innerText()));
await bKey.locator('.kt-branch-btn', { hasText: 'mostly white' }).click();
await page.waitForTimeout(200);
check(
  'bollards: clicking a branch previews the next question and its outcomes',
  /IS THE TOP SHARPLY POINTED/i.test(await bKey.locator('.dkey-panel h4').innerText()) &&
    (await bKey.locator('.kt-branch.is-path').count()) === 1 &&
    (await bKey.locator('.dkey-outcome-chip').count()) === 8,
  await bKey.locator('.dkey-panel h4').innerText(),
);
await bKey.locator('.kt-branch-btn', { hasText: 'flat, rounded' }).click();
await page.waitForTimeout(180);
await bKey.locator('.kt-branch-btn', { hasText: 'full red wrap' }).click();
await page.waitForTimeout(300);
check(
  'bollards: an outcome lights its route and opens the full result card with the branch path',
  (await bKey.locator('.dkey-result h4').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'new zealand or poland' &&
    (await bKey.locator('.kt-branch.is-path').count()) === 3 &&
    (await bKey.locator('.dkey-path li').count()) === 3 &&
    /NEW ZEALAND OR POLAND/i.test(await bKey.locator('.kt-leaf.is-focus').innerText()),
  await bKey.locator('.dkey-result h4').innerText(),
);
await bKey.locator('.kt-qbtn', { hasText: 'red strip wrap' }).click();
await page.waitForTimeout(200);
check(
  'bollards: clicking a question folds its whole subtree',
  (await bKey.locator('.kt-branch-btn').count()) === 8 &&
    (await bKey.locator('.kt-qbtn').count()) === 5 &&
    (await bKey.locator('.kt-qbtn[aria-expanded="false"]').count()) === 1,
  `${await bKey.locator('.kt-branch-btn').count()} branches / ${await bKey.locator('.kt-qbtn').count()} questions`,
);
await bKey.locator('.kt-qbtn', { hasText: 'red strip wrap' }).click();
await page.waitForTimeout(200);
check('bollards: clicking it again restores the subtree', (await bKey.locator('.kt-branch-btn').count()) === 19 && (await bKey.locator('.kt-qbtn').count()) === 9);
await bKey.locator('.dkey-tool', { hasText: 'Collapse all' }).click();
await page.waitForTimeout(200);
check(
  'bollards: collapse all folds the tree to its root question',
  (await bKey.locator('.kt-qbtn').count()) === 1 && (await bKey.locator('.kt-branch-btn').count()) === 0,
);
await bKey.locator('.kt-qbtn').first().click();
await page.waitForTimeout(180);
check(
  'bollards: unfolding the root shows its two branches while deeper questions stay folded',
  (await bKey.locator('.kt-branch-btn').count()) === 2 && (await bKey.locator('.kt-qbtn').count()) === 3,
  `${await bKey.locator('.kt-qbtn').count()} questions`,
);
await bKey.locator('.dkey-tool', { hasText: 'Expand all' }).click();
await page.waitForTimeout(200);
check(
  'bollards: expand all restores the whole tree',
  (await bKey.locator('.kt-qbtn').count()) === 9 && (await bKey.locator('.kt-branch-btn').count()) === 19 && (await bKey.locator('.kt-leaf').count()) === 11,
);

// In-tab quiz (follows the level pool)
await page.locator('.bollard-map').scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await page.getByRole('button', { name: 'Quiz me' }).click();
await page.waitForTimeout(500);
check('bollards: quiz starts', (await page.locator('.quiz-option').count()) === 4);
await page.locator('.quiz-option').first().click();
await page.waitForTimeout(350);
check('bollards: quiz answer reveals', (await page.locator('.quiz-reveal').count()) === 1);
await page.screenshot({ path: `${OUT}/qa-bollards-quiz.png` });
await page.getByRole('button', { name: /Next bollard/ }).click();
await page.waitForTimeout(300);
check('bollards: next question resets', (await page.locator('.quiz-option').count()) === 4 && (await page.locator('.quiz-reveal').count()) === 0);
await page.getByRole('button', { name: 'Back to the map' }).click();
await page.waitForTimeout(350);
check('bollards: back to study', (await page.locator('.bollard-map').count()) === 1);

/* ------------------------------------------------------------------ */
/* POLES                                                               */
/* ------------------------------------------------------------------ */
await go('poles');
check('poles: initial wall 30', (await page.locator('.pole-card').count()) === 30, String(await page.locator('.pole-card').count()));
await page.locator('.pole-wall .pole-card').first().locator('.pole-compare-btn').click();
await page.locator('.pole-wall .pole-card').nth(1).locator('.pole-compare-btn').click();
await page.waitForTimeout(300);
check('poles: compare tray appears', (await page.locator('.compare-tray').count()) === 1 && (await page.locator('.compare-slot img').count()) === 2);
await page.locator('.compare-tray .compare-go').click();
await page.waitForTimeout(400);
check('poles: compare modal opens', (await page.locator('.compare-dialog').count()) === 1 && (await page.locator('.compare-col').count()) === 2);
await page.screenshot({ path: `${OUT}/qa-poles-compare.png` });
await page.locator('.compare-close').click();
await page.waitForTimeout(250);
await page.locator('.compare-clear').click();
await page.locator('.poles-rail .filter-chip', { hasText: 'Concrete' }).click();
await page.waitForTimeout(300);
const concreteCount = await page.locator('.pole-card').count();
const concreteResult = await page.locator('.poles-result').innerText();
check('poles: concrete filter', concreteCount > 0 && /CONCRETE/i.test(concreteResult), concreteResult.replace(/\s+/g, ' '));
await page.locator('.poles-clear').click();
await page.waitForTimeout(300);
await page.locator('.pole-wall .pole-card-main').first().click();
await page.waitForTimeout(450);
check('poles: specimen drawer opens', (await page.locator('.drawer').count()) === 1 && (await page.locator('.drawer .locator-map').count()) === 1);
await page.screenshot({ path: `${OUT}/qa-poles-drawer.png` });
await page.locator('.drawer-close').click();
await page.waitForTimeout(300);
check('poles: drawer closes', (await page.locator('.drawer').count()) === 0);

await zoomMap('.poles-minimap');
const pTransform = await geoTransform('.poles-minimap');
check('poles: minimap zoomed in by wheel', !/scale\(1\)/.test(pTransform), pTransform);
await pinClick('.poles-minimap', 'sweden');
await page.waitForTimeout(650);
check(
  'poles: pin isolates Sweden and zooms the map to it',
  /SWEDEN/i.test(await page.locator('.poles-result').innerText()) &&
    (await geoTransform('.poles-minimap')) !== pTransform &&
    (await zoomOf('.poles-minimap')) > 2,
  `scale ${await zoomOf('.poles-minimap')}`,
);
const pPoly = await polygonClick('.poles-minimap', 'kenya');
await page.waitForTimeout(550);
check(
  'poles: country polygon isolates Kenya and zooms the map to it',
  pPoly && /KENYA/i.test(await page.locator('.poles-result').innerText()) && (await zoomOf('.poles-minimap')) > 2,
  `scale ${await zoomOf('.poles-minimap')}`,
);
const pPoly2 = await polygonClick('.poles-minimap', 'kenya');
await page.waitForTimeout(450);
check(
  'poles: clicking the polygon again clears the country and resets the map to the world',
  pPoly2 && (await page.locator('.result-tag--country').count()) === 0 && (await zoomOf('.poles-minimap')) === 1,
  await geoTransform('.poles-minimap'),
);
await page.locator('.load-more-row button').click();
await page.waitForTimeout(300);
check('poles: load more adds 30', (await page.locator('.pole-card').count()) === 60, String(await page.locator('.pole-card').count()));

/* ------------------------------------------------------------------ */
/* SIGNAGE                                                             */
/* ------------------------------------------------------------------ */
await go('signage');
const signs2 = tier(allTabs.signs, 2);
const lang2 = tier(allTabs.language, 2);
const plates2 = tier(allTabs.plates, 2);
const signCountriesAll = new Set(allTabs.signs.map((i) => i.slug)).size;
const signTypeCounts = {};
for (const i of allTabs.signs) signTypeCounts[i.signType] = (signTypeCounts[i.signType] || 0) + 1;
check('signage: full sign coverage loaded', allTabs.signs.length >= 700 && signCountriesAll >= 105, `${allTabs.signs.length} signs / ${signCountriesAll} countries`);
check(
  'signage: audit recovered road numbering, traffic lights, bus stops and more stop signs',
  signTypeCounts['road-numbers'] >= 100 &&
    signTypeCounts['traffic-lights'] >= 12 &&
    signTypeCounts['bus-stops'] >= 35 &&
    signTypeCounts.stop >= 18 &&
    signTypeCounts.yield >= 9,
  `road-numbers ${signTypeCounts['road-numbers']}, traffic-lights ${signTypeCounts['traffic-lights']}, bus-stops ${signTypeCounts['bus-stops']}, stop ${signTypeCounts.stop}, yield ${signTypeCounts.yield}`,
);
const crossingAll = allTabs.signs.filter((i) => i.signType === 'crossings');
check(
  'signage: pedestrian + crossing signs are covered',
  crossingAll.length >= 30 && crossingAll.filter((i) => /pedestrian/i.test(i.text.join(' '))).length >= 20,
  `${crossingAll.length} crossing clues`,
);
check('signage: default signs 12 shown', (await page.locator('.sign-card').count()) === 12);
check('signage: sign-type nav has 14 links (All + 13 types)', (await page.locator('.sign-subnav a').count()) === 14, String(await page.locator('.sign-subnav a').count()));
check(
  'signage: level band shows counts',
  (await page.locator('.level-band-text').innerText()).includes(
    `Showing ${signs2.length + lang2.length + plates2.length} of ${allTabs.signs.length + allTabs.language.length + allTabs.plates.length} signage specimens`,
  ),
);

// Sign-type subpage: Crossings — photo pins on the map, panel, gallery
await page.locator('.sign-subnav a', { hasText: 'Crossings' }).click();
await page.waitForTimeout(700);
const crossings2 = signs2.filter((i) => i.signType === 'crossings');
const crossingCountries = new Set(crossings2.map((i) => i.slug)).size;
check(
  'signage: crossings subpage opens via hash route',
  page.url().endsWith('#signage/signs/crossings') && (await page.locator('.stype-head h2').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'crossings',
  page.url(),
);
const crossInitialZoom = await zoomOf('.cmb-map');
check(
  'signage: crossings map opens zoomed to the first tell instead of the whole world',
  crossInitialZoom > 1.5,
  `scale ${crossInitialZoom} on ${await page.locator('.cmb-panel .bp-head h2').innerText()}`,
);
await resetMap('.cmb-map');
check(
  'signage: resetting the crossings map shows every country pin in the cut',
  (await zoomOf('.cmb-map')) === 1 &&
    (await page.locator('.cmb-map .wmap-pin').count()) === crossingCountries &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) === crossingCountries,
  `${await page.locator('.cmb-map .wmap-pin-img').count()} image pins vs ${crossingCountries}`,
);
check(
  'signage: crossings panel shows clue photo + tell',
  (await page.locator('.cmb-panel .bp-img').count()) === 1 && (await page.locator('.cmb-panel .bp-text .rich').innerText()).length > 20,
);
const crossPinTarget = crossings2.find((i) => i.slug === 'germany') ? 'germany' : crossings2[0].slug;
await pinClick('.cmb-map', crossPinTarget);
await page.waitForTimeout(550);
check(
  'signage: crossings photo-pin click selects the country and zooms the map to it',
  (await zoomOf('.cmb-map')) > 1.5 && (await page.locator('.cmb-panel .bp-head h2').innerText()) === guideBySlug.get(crossPinTarget).title.toUpperCase(),
  `scale ${await zoomOf('.cmb-map')} on ${await page.locator('.cmb-panel .bp-head h2').innerText()}`,
);
const primaryByFid = {};
[...atlas.guides.filter((g) => g.isLocation && g.featureId)]
  .sort((a, b) => Number(b.code === b.iso2) - Number(a.code === a.iso2))
  .forEach((g) => {
    if (!primaryByFid[g.featureId]) primaryByFid[g.featureId] = g.slug;
  });
const drawnFids = new Set(await page.evaluate(() => [...document.querySelectorAll('.cmb-map .wmap-country')].map((el) => el.getAttribute('data-fid'))));
const crossPolySlug = [...new Set(crossings2.map((i) => i.slug))].find((s) => {
  const g = guideBySlug.get(s);
  return g?.featureId && primaryByFid[g.featureId] === s && s !== crossPinTarget && drawnFids.has(String(g.featureId));
});
const crossTBeforePoly = await geoTransform('.cmb-map');
const crossPoly = crossPolySlug ? await polygonClick('.cmb-map', crossPolySlug) : false;
await page.waitForTimeout(550);
const crossTAfterPoly = await geoTransform('.cmb-map');
check(
  'signage: crossings shaded country polygon selects that country and zooms the map to it',
  crossPoly &&
    (await page.locator('.cmb-panel .bp-head h2').innerText()) === guideBySlug.get(crossPolySlug).title.toUpperCase() &&
    (await zoomOf('.cmb-map')) > 1.5 &&
    crossTAfterPoly !== crossTBeforePoly,
  `${crossPolySlug || 'no polygon candidate'} — scale ${await zoomOf('.cmb-map')}`,
);
check('signage: crossings gallery shows 12 cards', (await page.locator('.cmb-card').count()) === Math.min(12, crossings2.length), String(await page.locator('.cmb-card').count()));
if (crossings2.length > 12) {
  await page.locator('.cmb-gallery .load-more-row .btn').click();
  await page.waitForTimeout(350);
  check('signage: crossings gallery load more', (await page.locator('.cmb-card').count()) === Math.min(24, crossings2.length), String(await page.locator('.cmb-card').count()));
}
const pedCross2 = crossings2.filter((i) => /pedestrian/i.test(i.text.join(' ')));
await page.locator('.cmb-gallery .cmb-search input').fill('pedestrian');
await page.waitForTimeout(350);
check(
  'signage: crossings gallery search finds pedestrian signs',
  (await page.locator('.cmb-gallery-head p').innerText()).includes(`${pedCross2.length} of`),
  (await page.locator('.cmb-gallery-head p').innerText()).replace(/\s+/g, ' '),
);
const firstPedCard = pedCross2[0];
const crossTBeforeCard = await geoTransform('.cmb-map');
await page.locator('.cmb-card-btn').first().click();
await page.waitForTimeout(650);
check('signage: crossings gallery card opens clue drawer', (await page.locator('.drawer').count()) === 1);
check(
  'signage: crossings gallery card zooms the map board and the drawer locator to its tell',
  (await page.locator('.cmb-panel .bp-head h2').innerText()) === guideBySlug.get(firstPedCard.slug).title.toUpperCase() &&
    (await geoTransform('.cmb-map')) !== crossTBeforeCard &&
    (await zoomOf('.cmb-map')) > 1.5 &&
    (await zoomOf('.drawer .locator-map')) > 1.5,
  `board scale ${await zoomOf('.cmb-map')}, drawer locator scale ${await zoomOf('.drawer .locator-map')}`,
);
await page.locator('.drawer-close').click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${OUT}/qa-signage-crossings.png` });

// Other sign-type deep link: Stop signs
await go('signage/signs/stop');
const stops2 = signs2.filter((i) => i.signType === 'stop');
const stopInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'signage: stop signs deep link loads its subpage, zoomed to its first tell and resettable to the world',
  (await page.locator('.stype-head h2').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'stop signs' &&
    stopInitialZoom > 2 &&
    (await zoomOf('.cmb-map')) === 1 &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) === new Set(stops2.map((i) => i.slug)).size &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) >= 14,
  `${stops2.length} stop clues; initial scale ${stopInitialZoom}`,
);
check('signage: stop subpage marks Stop signs chip active', /stop signs/i.test(await page.locator('.sign-subnav a.is-on').innerText()));

// GeoHints sign library wall on the stop subpage
await page.waitForSelector('.signlib-card', { timeout: 8000 });
const stopLibImgs = libImgCount(['stop']);
const stopLibCountries = libCountryCount(['stop']);
check(
  'signage: stop subpage shows the full GeoHints stop wall',
  (await page.locator('.signlib-card').count()) === 24 &&
    (await page.locator('.signlib-head h3').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'all stop signs on geohints, in one place.' &&
    (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' ').trim().toLowerCase() === `${stopLibImgs.toLocaleString()} photos`,
  `${await page.locator('.signlib-result').innerText()}`,
);
check(
  'signage: stop wall copy reports the full library',
  (await page.locator('.signlib-copy').innerText()).replace(/\s+/g, ' ').includes(`${stopLibImgs.toLocaleString()} stop sign photos from ${stopLibCountries} countries`),
  (await page.locator('.signlib-copy').innerText()).replace(/\s+/g, ' ').slice(0, 90),
);
await page.locator('.signlib-imgbtn').first().click();
await page.waitForTimeout(400);
check(
  'signage: stop wall photo opens the lightbox',
  (await page.locator('.lightbox').count()) === 1 && /geohints\/signs\/stop\//.test(await page.locator('.lightbox-figure img').getAttribute('src')),
  await page.locator('.lightbox-figure img').getAttribute('src'),
);
await page.locator('.lightbox-close').click();
await page.waitForTimeout(300);
check('signage: stop wall lightbox closes', (await page.locator('.lightbox').count()) === 0);
await page.locator('.signlib-select select').selectOption('Netherlands');
await page.waitForTimeout(350);
check(
  'signage: stop wall country picker narrows to one country',
  (await page.locator('.signlib-card').count()) === 1 && /NETHERLANDS/i.test(await page.locator('.signlib-card').innerText()),
  (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.signlib-resultbar .poles-clear').click();
await page.waitForTimeout(300);
await page.locator('.signlib-continents .filter-chip', { hasText: 'Europe' }).click();
await page.waitForTimeout(350);
check(
  'signage: stop wall continent filter narrows the wall',
  /of /i.test(await page.locator('.signlib-result').innerText()) && (await page.locator('.signlib-card').count()) === 24,
  (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.signlib-resultbar .poles-clear').click();
await page.waitForTimeout(250);
await page.locator('.signlib-head .plate-search input').fill('kenya');
await page.waitForTimeout(350);
check(
  'signage: stop wall search finds a country',
  (await page.locator('.signlib-card').count()) >= 1 && /KENYA/i.test(await page.locator('.signlib-grid').innerText()),
  `${await page.locator('.signlib-card').count()} cards`,
);
await page.locator('.signlib-head .plate-search input').fill('');
await page.waitForTimeout(250);
await page.locator('.signlib').scrollIntoViewIfNeeded();
await page.waitForTimeout(350);
await page.locator('.signlib').screenshot({ path: `${OUT}/qa-signlib-stop.png` });

await page.locator('.cmb-card-btn').first().click();
await page.waitForTimeout(400);
check('signage: stop clue drawer shows its tell', (await page.locator('.drawer .rich').innerText()).length > 20);
await page.locator('.drawer-close').click();
await page.waitForTimeout(250);

// Road numbering subpage: Plonk It highway clues + GeoHints road-numbering wall
await go('signage/signs/road-numbers');
await page.waitForSelector('.signlib-card', { timeout: 8000 });
const roadNum2 = signs2.filter((i) => i.signType === 'road-numbers');
const mrClue = allTabs.signs.find((i) => i.slug === 'eswatini' && i.signType === 'road-numbers' && /\bMR\b/.test(i.text.join(' ')));
const roadNumInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'signage: road numbering subpage plots its clues, starts zoomed on its first tell and covers Eswatini MR roads',
  (await page.locator('.stype-head h2').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'road numbering' &&
    roadNumInitialZoom > 1.5 &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) === new Set(roadNum2.map((i) => i.slug)).size &&
    Boolean(mrClue) && mrClue.level <= 2,
  `MR clue level ${mrClue?.level}; initial scale ${roadNumInitialZoom}; pins ${await page.locator('.cmb-map .wmap-pin-img').count()}`,
);
await page.locator('.cmb-gallery .cmb-search input').fill('eswatini');
await page.waitForTimeout(350);
check(
  'signage: road numbering gallery finds the Eswatini MR clue',
  (await page.locator('.cmb-card').count()) >= 1 && /ESWATINI/i.test(await page.locator('.cmb-gallery').innerText()) && /\bMR\b/.test(await page.locator('.cmb-gallery').innerText()),
  (await page.locator('.cmb-card').count()) + ' cards',
);
check(
  'signage: road numbering page shows the GeoHints road-numbering wall',
  (await page.locator('.signlib-head h3').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'all road numbering on geohints, in one place.' &&
    (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' ').trim().toLowerCase() === `${libImgCount(['roadNumbering']).toLocaleString()} photos`,
  (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' '),
);
await page.screenshot({ path: `${OUT}/qa-road-numbering.png` });

// Traffic lights and bus/tram stops are first-class sign types
await go('signage/signs/traffic-lights');
await page.waitForSelector('.signlib-card', { timeout: 8000 });
const tl2 = signs2.filter((i) => i.signType === 'traffic-lights');
const tlInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'signage: traffic lights subpage maps its clues, zooms to its first tell and loads the GeoHints traffic-light wall',
  (await page.locator('.stype-head h2').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'traffic lights' &&
    tlInitialZoom > 1.5 &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) === new Set(tl2.map((i) => i.slug)).size &&
    (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' ').trim().toLowerCase() === `${libImgCount(['trafficLights']).toLocaleString()} photos`,
  `${tl2.length} clues; initial scale ${tlInitialZoom}; ${(await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' ')}`,
);
await go('signage/signs/bus-stops');
await page.waitForSelector('.signlib-card', { timeout: 8000 });
const bus2 = signs2.filter((i) => i.signType === 'bus-stops');
const busInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'signage: bus & tram stops subpage maps its clues, zooms to its first tell and loads the GeoHints bus/tram walls',
  (await page.locator('.stype-head h2').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'bus & tram stops' &&
    busInitialZoom > 1.5 &&
    (await page.locator('.cmb-map .wmap-pin-img').count()) === new Set(bus2.map((i) => i.slug)).size &&
    (await page.locator('.signlib-result').innerText()).replace(/\s+/g, ' ').trim().toLowerCase() === `${libImgCount(['busStop', 'tramStop']).toLocaleString()} photos`,
  `${bus2.length} clues; initial scale ${busInitialZoom}; ${await page.locator('.signlib-copy').innerText()}`.replace(/\s+/g, ' ').slice(0, 130),
);
await page.screenshot({ path: `${OUT}/qa-bus-stops.png` });

// Back to all signs catalog
await go('signage/signs');
check(
  'signage: all signs catalog returns with 12 cards',
  /all signs/i.test(await page.locator('.sign-subnav a.is-on').innerText()) && (await page.locator('.sign-card').count()) === 12,
);
await page.locator('.signage-regions .filter-chip', { hasText: 'Europe' }).click();
await page.waitForTimeout(350);
const euSigns2 = signs2.filter((i) => i.continent === 'Europe');
check('signage: region filter narrows all signs', (await page.locator('.signage-result').innerText()).includes(String(euSigns2.length)), `expected ${euSigns2.length}`);
await page.locator('.active-filters .poles-clear').click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/qa-signage-filter.png` });

await page.locator('.type-tab', { hasText: 'Words & script' }).click();
await page.waitForTimeout(400);
check(
  'signage: words tab count + sign nav hidden',
  (await page.locator('.signage-result').innerText()).includes(String(lang2.length)) && (await page.locator('.sign-subnav').count()) === 0,
  await page.locator('.signage-result').innerText(),
);
await page.locator('.type-tab', { hasText: 'License plates' }).click();
await page.waitForTimeout(400);
check('signage: plates tab count', (await page.locator('.signage-result').innerText()).includes(String(plates2.length)), await page.locator('.signage-result').innerText());
await page.locator('.signage-search input').fill('japan');
await page.waitForTimeout(400);
check('signage: search filters plates', (await page.locator('.sign-card').count()) >= 1 && /JAPAN/i.test(await page.locator('.sign-grid').innerText()));
await page.locator('.signage-search input').fill('');
await page.waitForTimeout(250);
await page.locator('.type-tab', { hasText: 'Road signs' }).click();
await page.waitForTimeout(400);
check(
  'signage: sign nav returns on road signs, reset to All signs',
  (await page.locator('.sign-subnav').count()) === 1 && /all signs/i.test(await page.locator('.sign-subnav a.is-on').innerText()),
);
await page.locator('.signage-random').click();
await page.waitForTimeout(400);
check('signage: surprise me opens drawer', (await page.locator('.drawer').count()) === 1);
await page.locator('.drawer-close').click();
await page.waitForTimeout(250);

// Visual license-plate system: picture-led key + plate wall
await go('signage/plates');
check('signage: deep link opens the plates shelf', /LICENSE PLATES/i.test(await page.locator('.type-tab.is-on').innerText()));
const pKey = page.locator('.dkey');
check(
  'signage: plate visual key is a full tree showing every branch and outcome at once',
  (await pKey.count()) === 1 &&
    /WHICH LICENSE PLATE IS IT\?/i.test(await pKey.locator('h3').innerText()) &&
    (await pKey.locator('.kt-qbtn').count()) === 7 &&
    (await pKey.locator('.kt-branch-btn').count()) === 20 &&
    (await pKey.locator('.kt-leaf').count()) === 14,
  `${await pKey.locator('.kt-qbtn').count()} questions / ${await pKey.locator('.kt-branch-btn').count()} branches / ${await pKey.locator('.kt-leaf').count()} outcomes`,
);
check(
  'signage: plate key branches carry example plate pictures',
  (await pKey.locator('.kt-thumbs img').count()) >= 8 && (await pKey.locator('.kt-leaf', { hasText: 'Netherlands or Luxembourg' }).count()) === 1,
  `${await pKey.locator('.kt-thumbs img').count()} branch pictures`,
);
await pKey.locator('.kt-branch-btn', { hasText: 'light or brightly colored' }).click();
await page.waitForTimeout(180);
check(
  'signage: clicking a plate branch previews the next question with outcome shortcuts',
  /WHAT SHAPE IS THE PLATE\?/i.test(await pKey.locator('.dkey-panel h4').innerText()) &&
    (await pKey.locator('.dkey-outcome-chip').count()) === 13 &&
    (await pKey.locator('.kt-branch.is-path').count()) === 1,
  await pKey.locator('.dkey-panel h4').innerText(),
);
await pKey.locator('.kt-branch-btn', { hasText: 'Long, wide rectangle' }).click();
await page.waitForTimeout(180);
await pKey.locator('.kt-branch-btn', { hasText: 'One blue strip on the left edge' }).click();
await page.waitForTimeout(180);
await pKey.locator('.kt-branch-btn', { hasText: 'The whole plate is yellow' }).click();
await page.waitForTimeout(320);
check(
  'signage: plate tree lights the four-branch route and opens Netherlands or Luxembourg with examples',
  (await pKey.locator('.dkey-result h4').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'netherlands or luxembourg' &&
    (await pKey.locator('.kt-branch.is-path').count()) === 4 &&
    (await pKey.locator('.dkey-path li').count()) === 4 &&
    (await pKey.locator('.dkey-result-gallery img').count()) >= 2,
  await pKey.locator('.dkey-result h4').innerText(),
);
await page.screenshot({ path: `${OUT}/qa-key-plates.png` });
await pKey.locator('.kt-branch-btn', { hasText: 'Short, squarer rectangle' }).click();
await page.waitForTimeout(200);
await pKey.locator('.dkey-outcome-chip', { hasText: 'Colombia, Alaska or Israel' }).click();
await page.waitForTimeout(320);
check(
  'signage: an outcome shortcut chip jumps straight to that leaf and re-lights the three-branch route',
  (await pKey.locator('.dkey-result h4').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'colombia, alaska or israel' &&
    (await pKey.locator('.kt-branch.is-path').count()) === 3,
  await pKey.locator('.dkey-result h4').innerText(),
);
await pKey.locator('.dkey-tool', { hasText: 'Collapse all' }).click();
await page.waitForTimeout(200);
check(
  'signage: collapse all folds the plate tree to its first question',
  (await pKey.locator('.kt-qbtn').count()) === 1 && (await pKey.locator('.kt-branch-btn').count()) === 0 && (await pKey.locator('.kt-leaf').count()) === 0,
);
await pKey.locator('.dkey-tool', { hasText: 'Expand all' }).click();
await page.waitForTimeout(200);
check(
  'signage: expand all restores the full plate tree',
  (await pKey.locator('.kt-qbtn').count()) === 7 && (await pKey.locator('.kt-leaf').count()) === 14,
);

// Plate wall: all plates together, grouped into visual families
const wall = page.locator('.platewall');
check(
  'signage: plate wall shows every plate family',
  (await wall.locator('.plate-fam').count()) >= 14 && (await page.locator('.plate-card').count()) === 18,
  `${await wall.locator('.plate-fam').count()} family chips`,
);
await wall.locator('.plate-fam', { hasText: 'Long yellow' }).click();
await page.waitForTimeout(400);
check(
  'signage: plate family filter shows only that family',
  (await page.locator('.plate-card').count()) === 3 && /LUXEMBOURG/i.test(await page.locator('.plate-grid').innerText()) && /NETHERLANDS/i.test(await page.locator('.plate-grid').innerText()),
  `${await page.locator('.plate-card').count()} cards`,
);
await wall.locator('.plate-fam', { hasText: 'All plates' }).click();
await page.waitForTimeout(300);
await wall.locator('.plate-search input').fill('poland');
await page.waitForTimeout(350);
check('signage: plate search finds a country', (await page.locator('.plate-card').count()) === 1 && /POLAND/i.test(await page.locator('.plate-card').innerText()));
const plateImgsOk = await page.evaluate(async () => {
  const imgs = [...document.querySelectorAll('.plate-card img')];
  for (const img of imgs) {
    img.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 80));
  }
  await Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; }))));
  return imgs.every((i) => i.complete && i.naturalWidth > 0);
});
check('signage: plate wall pictures load', plateImgsOk);
await wall.locator('.plate-search input').fill('');
await page.waitForTimeout(300);
await wall.locator('.plate-fam', { hasText: 'Short state' }).click();
await page.waitForTimeout(350);
await wall.locator('.platewall').scrollIntoViewIfNeeded().catch(() => {});
await wall.screenshot({ path: `${OUT}/qa-platewall.png` });

await page.locator('.type-tab', { hasText: 'Road signs' }).click();
await page.waitForTimeout(350);
check('signage: plate key + wall hide on other shelves', (await page.locator('.dkey').count()) === 0 && (await page.locator('.platewall').count()) === 0);
await page.locator('.type-tab', { hasText: 'License plates' }).click();
await page.waitForTimeout(350);
check('signage: plate key + wall return on the plates shelf', (await page.locator('.dkey').count()) === 1 && (await page.locator('.platewall').count()) === 1);

/* ------------------------------------------------------------------ */
/* ROADCRAFT                                                           */
/* ------------------------------------------------------------------ */
await go('roadcraft');
check('roadcraft: default Japan', (await page.locator('.rc-panel-head h2').innerText()) === 'JAPAN');
check('roadcraft: driving-side world map opens unzoomed', (await zoomOf('.rc-map')) === 1);
const rcFillsAll = await page.locator('.rc-map .wmap-country.has-fill').count();
const leftGuidesQa = atlas.guides.filter((g) => g.isLocation && g.drivesOn === 'left').length;
await page.locator('.rc-left-list summary').click();
const rcLeftText = await page.locator('.rc-left-list').innerText();
check(
  'roadcraft: driving-side map colors every location guide, not only countries with roadcraft clues',
  rcFillsAll > countriesAt(allTabs.roadcraft, 2) + 10 &&
    (await page.locator('.rc-left-list summary').textContent()).toLowerCase().includes(`all ${leftGuidesQa} left-hand-traffic guides`) &&
    /India/.test(rcLeftText) &&
    /Isle of Man/.test(rcLeftText),
  `${rcFillsAll} filled polygons vs ${countriesAt(allTabs.roadcraft, 2)} roadcraft countries; ${leftGuidesQa} left guides`,
);
await pinClick('.rc-map', 'brazil');
await page.waitForTimeout(600);
const rBrazilT = await geoTransform('.rc-map');
check(
  'roadcraft: pin selects Brazil and zooms the map to it',
  (await page.locator('.rc-panel-head h2').innerText()) === 'BRAZIL' && (await zoomOf('.rc-map')) > 1.5,
  rBrazilT,
);
check('roadcraft: driving side banner', /RIGHT/i.test(await page.locator('.rc-side-banner').innerText()));
const rPoly = await polygonClick('.rc-map', 'japan');
await page.waitForTimeout(550);
const rJapanT = await geoTransform('.rc-map');
check(
  'roadcraft: country polygon selects Japan and zooms the map to it',
  rPoly && (await page.locator('.rc-panel-head h2').innerText()) === 'JAPAN' && (await zoomOf('.rc-map')) > 1.5 && rJapanT !== rBrazilT,
  rJapanT,
);
await page.locator('.side-btn--right').click();
await page.waitForTimeout(550);
const rcCountry = await page.locator('.rc-panel-head h2').innerText();
check('roadcraft: right filter changes selection', rcCountry !== 'JAPAN', rcCountry);
check(
  'roadcraft: right filter zooms the map to the newly selected country',
  (await zoomOf('.rc-map')) > 1.5 && (await geoTransform('.rc-map')) !== rJapanT,
  `scale ${await zoomOf('.rc-map')} on ${rcCountry}`,
);
await resetMap('.rc-map');
const rightCountries = new Set(
  tier(allTabs.roadcraft, 2)
    .filter((i) => guideBySlug.get(i.slug)?.drivesOn !== 'left')
    .map((i) => i.slug),
).size;
check(
  'roadcraft: right filter hides left-driving countries from the world map',
  (await page.locator('.rc-map .wmap-pin').count()) === rightCountries && rightCountries < countriesAt(allTabs.roadcraft, 2),
  `${await page.locator('.rc-map .wmap-pin').count()} pins vs ${rightCountries} right-driving countries`,
);
await page.locator('.side-btn--left').click();
await page.waitForTimeout(550);
check(
  'roadcraft: left filter selects a left-driving country and zooms the map to it',
  /LEFT/i.test(await page.locator('.rc-side-banner').innerText()) && (await zoomOf('.rc-map')) > 2,
  `scale ${await zoomOf('.rc-map')} on ${await page.locator('.rc-panel-head h2').innerText()}`,
);
await page.locator('.side-btn--all').click();
await page.waitForTimeout(500);
await resetMap('.rc-map');
const pinOk = await pinClick('.rc-map', 'brazil');
await page.waitForTimeout(650);
check(
  'roadcraft: pin selects Brazil and zooms to it',
  pinOk && (await page.locator('.rc-panel-head h2').innerText()) === 'BRAZIL' && (await zoomOf('.rc-map')) > 1.5,
);
check('roadcraft: driving side banner is right for Brazil', /RIGHT/i.test(await page.locator('.rc-side-banner').innerText()));
await page.screenshot({ path: `${OUT}/qa-roadcraft-brazil.png` });

// Guardrails subsection
const rails2 = tier(allTabs.roadcraft, 2).filter((i) => i.kinds.includes('rail'));
const railCountries2 = new Set(rails2.map((i) => i.slug)).size;
await page.locator('.rc-subnav a', { hasText: 'Guardrails' }).click();
await page.waitForTimeout(650);
check(
  'roadcraft: guardrails subpage opens via hash route',
  page.url().endsWith('#roadcraft/guardrails') &&
    (await page.locator('.rc-guardrails h2').first().innerText()).replace(/\s+/g, ' ').toLowerCase() === 'guardrails.' &&
    /guardrails/i.test(await page.locator('.rc-subnav a.is-on').innerText()),
  page.url(),
);
const railInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'roadcraft: guardrail map starts zoomed on its first tell and plots one photo pin per country',
  railInitialZoom > 1.5 && (await page.locator('.cmb-map .wmap-pin-img').count()) === railCountries2 && railCountries2 >= 40,
  `initial scale ${railInitialZoom}; ${await page.locator('.cmb-map .wmap-pin-img').count()} image pins / ${railCountries2} countries`,
);
check(
  'roadcraft: guardrail panel shows clue photo + tell',
  (await page.locator('.cmb-panel .bp-img').count()) === 1 && (await page.locator('.cmb-panel .bp-text .rich').innerText()).length > 20,
);
check('roadcraft: guardrail gallery shows 12 cards', (await page.locator('.cmb-card').count()) === Math.min(12, rails2.length), String(await page.locator('.cmb-card').count()));
check('roadcraft: guardrail clues include full coverage for the cut', rails2.length >= 40, `${rails2.length} rail clues`);
const railPinTarget = ['germany', 'france', 'japan', 'canada', 'brazil', 'united-states'].find((s) => rails2.some((i) => i.slug === s));
await pinClick('.cmb-map', railPinTarget);
await page.waitForTimeout(550);
check(
  'roadcraft: guardrail photo-pin click selects the country and zooms the map to it',
  (await zoomOf('.cmb-map')) > 1.5 && (await page.locator('.cmb-panel .bp-head h2').innerText()) === guideBySlug.get(railPinTarget).title.toUpperCase(),
  `scale ${await zoomOf('.cmb-map')} on ${await page.locator('.cmb-panel .bp-head h2').innerText()}`,
);
await page.locator('.cmb-gallery .cmb-search input').fill('reflector');
await page.waitForTimeout(350);
check(
  'roadcraft: guardrail gallery search narrows results',
  (await page.locator('.cmb-card').count()) >= 1 && /of/.test(await page.locator('.cmb-gallery-head p').innerText()),
  (await page.locator('.cmb-gallery-head p').innerText()).replace(/\s+/g, ' '),
);
await page.screenshot({ path: `${OUT}/qa-roadcraft-guardrails.png` });

// Street furniture subsection
const furn2 = tier(allTabs.furniture, 2);
const furnCountries2 = new Set(furn2.map((i) => i.slug)).size;
await page.locator('.rc-subnav a', { hasText: 'Street furniture' }).click();
await page.waitForTimeout(650);
check(
  'roadcraft: street furniture subpage opens via hash route',
  page.url().endsWith('#roadcraft/furniture') &&
    (await page.locator('.rc-furniture h2').first().innerText()).replace(/\s+/g, ' ').toLowerCase() === 'street furniture.' &&
    /street furniture/i.test(await page.locator('.rc-subnav a.is-on').innerText()),
  page.url(),
);
const furnInitialZoom = await zoomOf('.cmb-map');
await resetMap('.cmb-map');
check(
  'roadcraft: street furniture map starts zoomed on its first tell and plots one photo pin per country',
  furnInitialZoom > 1.5 && (await page.locator('.cmb-map .wmap-pin-img').count()) === furnCountries2 && furnCountries2 >= 45,
  `initial scale ${furnInitialZoom}; ${await page.locator('.cmb-map .wmap-pin-img').count()} image pins / ${furnCountries2} countries`,
);
check(
  'roadcraft: street furniture covers lamps, hydrants, curbs, water tanks, fences and walls',
  furn2.length >= 50 &&
    /hydrants?/i.test(furn2.map((i) => i.text.join(' ')).join(' ')) &&
    /curbs?\b/i.test(furn2.map((i) => i.text.join(' ')).join(' ')) &&
    /water tanks?\b/i.test(furn2.map((i) => i.text.join(' ')).join(' ')) &&
    /fences?\b/i.test(furn2.map((i) => i.text.join(' ')).join(' ')) &&
    /(rock|stone) walls?\b/i.test(furn2.map((i) => i.text.join(' ')).join(' ')) &&
    /lamps?\b/i.test(furn2.map((i) => i.text.join(' ')).join(' ')),
  `${furn2.length} clues`,
);
check(
  'roadcraft: street furniture panel shows clue photo + tell',
  (await page.locator('.cmb-panel .bp-img').count()) === 1 && (await page.locator('.cmb-panel .bp-text .rich').innerText()).length > 20,
);
check('roadcraft: street furniture gallery shows 12 cards', (await page.locator('.cmb-card').count()) === Math.min(12, furn2.length), String(await page.locator('.cmb-card').count()));
const furnPinTarget = ['united-states', 'kenya', 'australia', 'new-zealand', 'turkey', 'brazil'].find((s) => furn2.some((i) => i.slug === s));
await pinClick('.cmb-map', furnPinTarget);
await page.waitForTimeout(550);
check(
  'roadcraft: street furniture photo-pin click selects the country and zooms the map to it',
  (await zoomOf('.cmb-map')) > 1.5 && (await page.locator('.cmb-panel .bp-head h2').innerText()) === guideBySlug.get(furnPinTarget).title.toUpperCase(),
  `scale ${await zoomOf('.cmb-map')} on ${await page.locator('.cmb-panel .bp-head h2').innerText()}`,
);
await page.locator('.cmb-gallery .cmb-search input').fill('hydrant');
await page.waitForTimeout(350);
check(
  'roadcraft: street furniture gallery search finds hydrants',
  (await page.locator('.cmb-card').count()) >= 1 && /hydrant/i.test(await page.locator('.cmb-gallery').innerText()),
  (await page.locator('.cmb-gallery-head p').innerText()).replace(/\s+/g, ' '),
);
await page.screenshot({ path: `${OUT}/qa-roadcraft-furniture.png` });
await page.locator('.rc-subnav a', { hasText: 'Driving side' }).click();
await page.waitForTimeout(550);
check(
  'roadcraft: subnav returns to driving side + road lines',
  (await page.locator('.rc-stage-head h2').innerText()).toLowerCase().includes('which side') && (await page.locator('.rc-map .wmap-pin-img').count()) === 0,
);

/* ------------------------------------------------------------------ */
/* GROUND                                                              */
/* ------------------------------------------------------------------ */
await go('ground');
check('ground: initial mosaic 14', (await page.locator('.ground-tile').count()) === 14, String(await page.locator('.ground-tile').count()));
const archItems2 = tier(allTabs.ground, 2).filter((i) => i.theme === 'architecture');
await page.locator('.ground-theme-btn', { hasText: 'Architecture' }).click();
await page.waitForTimeout(500);
check(
  'ground: architecture filter count',
  (await page.locator('.ground-tile').count()) === Math.min(14, archItems2.length) &&
    new RegExp(`of ${archItems2.length} architecture clues`, 'i').test(await page.locator('.ground-toolbar').innerText()),
  (await page.locator('.ground-toolbar').innerText()).replace(/\s+/g, ' ').slice(0, 90),
);
await zoomMap('.ground-map');
const gTransform = await geoTransform('.ground-map');
check('ground: map zoomed in by wheel', !/scale\(1\)/.test(gTransform), gTransform);
const gPin = await pinClick('.ground-map', 'rwanda');
await page.waitForTimeout(600);
const rwTiles = await page.locator('.ground-tile').count();
const rwExpected = archItems2.filter((i) => i.slug === 'rwanda').length;
check(
  'ground: pin isolates Rwanda and zooms the map to it',
  gPin &&
    rwTiles === rwExpected &&
    /RWANDA/i.test(await page.locator('.ground-mosaic').innerText()) &&
    (await geoTransform('.ground-map')) !== gTransform &&
    (await zoomOf('.ground-map')) > 2,
  `tiles=${rwTiles}, scale ${await zoomOf('.ground-map')}`,
);
if (rwTiles) {
  await page.locator('.ground-tile-btn').first().click();
  await page.waitForTimeout(350);
  check('ground: drawer opens', (await page.locator('.drawer').count()) === 1);
  await page.locator('.drawer-close').click();
  await page.waitForTimeout(250);
}
const gPoly = await polygonClick('.ground-map', 'turkey');
await page.waitForTimeout(550);
const trExpected = archItems2.filter((i) => i.slug === 'turkey').length;
check(
  'ground: country polygon isolates Turkey and zooms the map to it',
  gPoly &&
    (await page.locator('.ground-tile').count()) === trExpected &&
    /TURKEY/i.test(await page.locator('.ground-mosaic').innerText()) &&
    (await zoomOf('.ground-map')) > 2,
  `tiles=${await page.locator('.ground-tile').count()}, scale ${await zoomOf('.ground-map')}`,
);
await page.screenshot({ path: `${OUT}/qa-ground-arch.png` });

/* ------------------------------------------------------------------ */
/* CAMERA                                                              */
/* ------------------------------------------------------------------ */
await go('camera');
check('camera: 7 stops', (await page.locator('.cam-stop').count()) === 7, String(await page.locator('.cam-stop').count()));
await page.locator('.cam-stop', { hasText: 'Smallcam' }).click();
await page.waitForTimeout(500);
check('camera: smallcam guide', /Smallcam/i.test(await page.locator('.cam-guide-body h2').innerText()) && (await page.locator('.cam-card').count()) === 9);
await page.locator('.cam-card-btn').first().click();
await page.waitForTimeout(350);
check('camera: specimen drawer', (await page.locator('.drawer').count()) === 1);
await page.locator('.drawer-close').click();
await page.locator('.cam-stop', { hasText: 'Ari & unofficial' }).click();
await page.waitForTimeout(500);
check('camera: unofficial stop', /Ari/i.test(await page.locator('.cam-guide-body h2').innerText()) && (await page.locator('.cam-card').count()) > 0, await page.locator('.cam-guide-body h2').innerText());
await page.screenshot({ path: `${OUT}/qa-camera-unofficial.png` });

// Camera key tree: the whole tree is visible; clicking branches lights the route
const cKey = page.locator('.camera-section .dkey');
check(
  'camera: key tree is present with all five questions and six outcomes visible',
  (await cKey.count()) === 1 &&
    /WHICH CAMERA TOOK THE PHOTO\?/i.test(await cKey.locator('h3').innerText()) &&
    (await cKey.locator('.kt-qbtn').count()) === 5 &&
    (await cKey.locator('.kt-leaf').count()) === 6,
  `${await cKey.locator('.kt-qbtn').count()} questions / ${await cKey.locator('.kt-leaf').count()} outcomes`,
);
await cKey.locator('.kt-branch-btn', { hasText: 'normal Street View car frame' }).click();
await page.waitForTimeout(180);
await cKey.locator('.kt-branch-btn', { hasText: 'soft with a big halo' }).click();
await page.waitForTimeout(300);
check(
  'camera: two branches light the route to Generation 2',
  (await cKey.locator('.dkey-result h4').innerText()).replace(/\s+/g, ' ').toLowerCase() === 'generation 2' &&
    (await cKey.locator('.kt-branch.is-path').count()) === 2 &&
    (await cKey.locator('.kt-leaf.is-focus').count()) === 1,
  await cKey.locator('.dkey-result h4').innerText(),
);
await cKey.locator('.dkey-link').click();
await page.waitForTimeout(500);
check('camera: key result link switches to the Gen 2 stop', /GEN 2/i.test(await page.locator('.cam-stop.is-on').innerText()) && page.url().endsWith('#camera/gen2'), page.url());
check(
  'camera: coverage reference links point at the Years, vehicles, follow-car and rift sheets',
  (await page.locator('.cam-geo-links a').evaluateAll((els) => els.map((e) => e.getAttribute('href')))).join(',') ===
    '#geohints/years,#geohints/googleVehicles,#geohints/followCars,#geohints/rifts',
);

/* ------------------------------------------------------------------ */
/* QUIZ (cross-meta)                                                   */
/* ------------------------------------------------------------------ */
await go('quiz');
check('quiz: heading + 9 categories', (await page.locator('h1').innerText()) === 'QUIZ' && (await page.locator('.quiz-cat').count()) === 9);
check(
  'quiz: general meta starts with 4 options',
  /GENERAL META/i.test(await page.locator('.quiz-cat.is-on').innerText()) && (await page.locator('.quiz-option').count()) === 4,
);
const qTag0 = await page.locator('.quizx-tag').innerText();
check('quiz: question is labeled with a meta type', qTag0.length > 2, qTag0);
await page.locator('.quiz-option').first().click();
await page.waitForTimeout(350);
check('quiz: answer reveals the clue text', (await page.locator('.quiz-reveal').count()) === 1 && (await page.locator('.quiz-reveal .rich').innerText()).length > 10);
const qFirstOpts = (await page.locator('.quiz-option-name').allTextContents()).map((s) => s.trim());
const qFirstCorrect = (await page.locator('.quiz-option.is-correct .quiz-option-name').textContent()).trim();
const qCorrectCont = countryContinent[qFirstCorrect];
const qSameContCountries = [...quizPoolAt(2)].filter((x) => x.startsWith(`${qCorrectCont}|`)).length;
const qDistractors = qFirstOpts.filter((c) => c !== qFirstCorrect);
const qSameExpected = Math.min(3, Math.max(0, qSameContCountries - 1));
check(
  'quiz: distractors come from the same continent where the pool allows',
  qDistractors.length === 3 && qDistractors.filter((c) => countryContinent[c] === qCorrectCont).length === qSameExpected,
  `${qFirstCorrect}[${qCorrectCont}] vs ${qDistractors.map((c) => `${c}[${countryContinent[c] || '?'}]`).join(', ')}`,
);
check(
  'quiz: level band counts the whole library including street furniture',
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').includes(`Showing ${allTier(2)} of ${allTabsTotal} quiz clues`),
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').slice(0, 90),
);
await page.getByRole('button', { name: /Next clue/ }).click();
await page.waitForTimeout(350);
check('quiz: next clue resets the options', (await page.locator('.quiz-reveal').count()) === 0 && (await page.locator('.quiz-option').count()) === 4);

let allCatsOk = true;
const catNotes = [];
for (const label of ['Bollards', 'Poles', 'Road signs', 'Words & script', 'License plates', 'Roadcraft', 'Ground', 'Camera']) {
  await page.locator('.quiz-cat', { hasText: label }).first().click();
  await page.waitForTimeout(320);
  const options = await page.locator('.quiz-option').count();
  const on = (await page.locator('.quiz-cat.is-on').innerText()).toLowerCase();
  const distinct = await page.evaluate(() => new Set([...document.querySelectorAll('.quiz-option-name')].map((e) => e.textContent)).size);
  if (options !== 4 || distinct !== 4 || !on.includes(label.toLowerCase())) {
    allCatsOk = false;
    catNotes.push(`${label}:${options}/${distinct}`);
  }
}
check('quiz: every specific meta type gives a 4-option question', allCatsOk, catNotes.join(' '));
await page.locator('.quiz-cat', { hasText: 'Road signs' }).click();
await page.waitForTimeout(320);
check(
  'quiz: category pool count follows the level',
  (await page.locator('.quiz-cat.is-on .quiz-cat-count').innerText()) === String(signs2.length) &&
    /road sign/i.test(await page.locator('.quizx-tag').innerText()),
  (await page.locator('.quiz-cat.is-on').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-cat', { hasText: 'General meta' }).click();
await page.waitForTimeout(320);
await page.locator('.quiz-reset').click();
await page.waitForTimeout(250);
// Start the saved-score / missed-list checks from a clean browser store so earlier random misses do not leak in.
await page.evaluate(() => {
  localStorage.removeItem('meta-atlas-quiz-missed');
  localStorage.removeItem('meta-atlas-quiz-stats');
});
await go('home');
await go('quiz');
await page.locator('.quiz-panel-foot .quiz-back').click();
await page.waitForTimeout(350);
check(
  'quiz: Don’t know? Show answer reveals the answer, counts it as wrong and adds it to Review missed',
  (await page.locator('.quiz-reveal').count()) === 1 &&
    /The reveal/i.test(await page.locator('.quiz-panel h2').innerText()) &&
    (await page.locator('.quiz-option.is-correct').count()) === 1 &&
    (await page.locator('.quiz-cat--review').count()) === 1 &&
    (await page.locator('.quiz-cat--review .quiz-cat-count').innerText()).trim() === '1',
  (await page.locator('.quiz-cats-hint').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-cat--review').click();
await page.waitForTimeout(350);
check(
  'quiz: Review missed switches the pool to the saved miss',
  (await page.locator('.quiz-cat--review.is-on').count()) === 1 &&
    /Reviewing 1 missed clue/i.test(await page.locator('.quiz-cats-hint').innerText()) &&
    (await page.locator('.quiz-reveal').count()) === 0,
  (await page.locator('.quiz-cats-hint').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-cat', { hasText: 'General meta' }).click();
await page.waitForTimeout(350);
await go('home');
await go('quiz');
const cfSavedScore = (await page.locator('.quiz-score').innerText()).replace(/\s+/g, ' ').trim().toLowerCase();
check(
  'quiz: saved score persists after leaving the tab',
  cfSavedScore.startsWith('0/1 correct') && /Saved 0\/1 correct/i.test(await page.locator('.quiz-cats-hint').innerText()),
  `${cfSavedScore} · ${(await page.locator('.quiz-cats-hint').innerText()).replace(/\s+/g, ' ')}`,
);
await page.locator('.quiz-reset').click();
await page.waitForTimeout(300);
const cfResetScore = (await page.locator('.quiz-score').innerText()).replace(/\s+/g, ' ').trim().toLowerCase();
check(
  'quiz: Reset score clears the saved totals for the category',
  cfResetScore.startsWith('0/0') && !/Saved/i.test(await page.locator('.quiz-cats-hint').innerText()),
  cfResetScore,
);

/* ------------------------------------------------------------------ */
/* ATLAS (intermediate): deep link, search, map clicks, sort           */
/* ------------------------------------------------------------------ */
await go('atlas/kenya');
check('atlas: deep link selects Kenya', (await page.locator('.atlas-panel-head h2').innerText()) === 'KENYA', await page.locator('.atlas-panel-head h2').innerText());
const kenyaI = sheetFor('kenya', 2);
const kenyaAll = sheetFor('kenya', 3);
check(
  'atlas: level band shows the selected guide clue-sheet counts',
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').includes(
    `Showing ${kenyaI.count} of ${kenyaAll.count} clues in this guide`,
  ),
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').slice(0, 110),
);
const kenyaGroupCounts = [];
for (const g of kenyaI.groups) {
  kenyaGroupCounts.push(await page.locator('.atlas-sheet-group', { hasText: g.label }).locator('.atlas-clue').count());
}
check(
  'atlas: clue sheet lists every in-cut clue grouped by family',
  (await page.locator('.atlas-clue').count()) === kenyaI.count &&
    (await page.locator('.atlas-sheet-group').count()) === kenyaI.groups.length &&
    kenyaI.groups.every((g, i) => kenyaGroupCounts[i] === g.items.length),
  `${await page.locator('.atlas-clue').count()} clues in ${await page.locator('.atlas-sheet-group').count()} groups vs ${kenyaI.count}/${kenyaI.groups.length}`,
);
await page.locator('.atlas-clue').first().scrollIntoViewIfNeeded();
await page.locator('.atlas-clue').first().click();
await page.waitForTimeout(350);
check('atlas: a clue-sheet card opens the specimen drawer', (await page.locator('.drawer').count()) === 1);
await page.locator('.drawer-close').click();
await page.waitForTimeout(250);
await page.locator('.atlas-search input').fill('japan');
await page.waitForTimeout(350);
check('atlas: search finds Japan', (await page.locator('.atlas-card').count()) === 1 && /JAPAN/i.test(await page.locator('.atlas-card').innerText()));
await page.locator('.atlas-card').first().click();
await page.waitForTimeout(700);
check('atlas: card selects Japan', (await page.locator('.atlas-panel-head h2').innerText()) === 'JAPAN');
await page.locator('.atlas-search input').fill('');
await page.waitForTimeout(350);

// Remount the Atlas tab for a fresh world view so pins + polygons are on screen.
await go('home');
await go('atlas');
check('atlas: map opens on the whole world (no focus zoom)', (await zoomOf('.atlas-map')) === 1);
await page.locator('.atlas-map').scrollIntoViewIfNeeded();
await page.waitForTimeout(250);
await pinClick('.atlas-map', 'germany');
await page.waitForTimeout(600);
const aGermany = await geoTransform('.atlas-map');
check(
  'atlas: pin selects Germany and zooms the map to it',
  (await page.locator('.atlas-panel-head h2').innerText()) === 'GERMANY' && (await zoomOf('.atlas-map')) > 2,
  aGermany,
);
const aPoly = await polygonClick('.atlas-map', 'kenya');
await page.waitForTimeout(550);
const aKenya = await geoTransform('.atlas-map');
check(
  'atlas: country polygon selects Kenya and zooms the map to it',
  aPoly && (await page.locator('.atlas-panel-head h2').innerText()) === 'KENYA' && (await zoomOf('.atlas-map')) > 2 && aKenya !== aGermany,
  aKenya,
);

await page.locator('.atlas-sort select').scrollIntoViewIfNeeded();
await page.locator('.atlas-sort select').selectOption('clues');
await page.waitForTimeout(350);
const firstSorted = await page.locator('.atlas-card-name').first().innerText();
check('atlas: sort by clues', /UNITED STATES/i.test(firstSorted), firstSorted);
check('atlas: library has 4 pages', (await page.locator('.library-card').count()) === 4);
await page.screenshot({ path: `${OUT}/qa-atlas-japan.png`, fullPage: false });

/* ------------------------------------------------------------------ */
/* GEOHINTS: 26-section library + deep links                           */
/* ------------------------------------------------------------------ */
await go('geohints');
check('geohints: heading + 26 section cards', (await page.locator('h1').innerText()) === 'GEOHINTS' && (await page.locator('.geo-card').count()) === 26);
check('geohints: 11 deep dives + 15 libraries', (await page.locator('.geo-card--dive').count()) === 11 && (await page.locator('.geo-card--library').count()) === 15);
const ghCoversOk = await page.evaluate(async () => {
  const imgs = [...document.querySelectorAll('.geo-card-media img')];
  for (const img of imgs) {
    img.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 50));
  }
  await Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = r; i.onerror = r; }))));
  return imgs.every((i) => i.complete && i.naturalWidth > 0);
});
check('geohints: 26 cover images load locally', ghCoversOk && (await page.locator('.geo-card-media img').count()) === 26);
const frDom = geohints.sections.domains.entries.find((e) => e.title === 'France');
const seDom = geohints.sections.domains.entries.find((e) => e.title === 'Sweden');
check(
  'geohints data: EU domain entries lead with their national ccTLD instead of only .eu',
  frDom?.tags.join(',') === '.fr,.eu' && seDom?.tags.join(',') === '.se,.eu',
  `${frDom?.tags.join(',')} | ${seDom?.tags.join(',')}`,
);
await page.locator('.geo-index-tools input').fill('post');
await page.waitForTimeout(300);
const ghSearchCount = await page.locator('.geo-card').count();
check(
  'geohints: index search filters the 26 section cards',
  ghSearchCount >= 1 &&
    ghSearchCount < 26 &&
    /of 26 sections/i.test(await page.locator('.geo-index-tools .geo-result').innerText()),
  `${ghSearchCount} cards · ${await page.locator('.geo-index-tools .geo-result').innerText()}`,
);
await page.locator('.geo-index-tools input').fill('');
await page.waitForTimeout(300);
check('geohints: clearing the section search brings all 26 cards back', (await page.locator('.geo-card').count()) === 26);
await page.screenshot({ path: `${OUT}/qa-geohints-index.png` });

// Flags library: continent filter, search, empty state, pagination
await go('geohints/flags');
check('geohints: flags section opens with 24 entries', (await page.locator('h1').innerText()) === 'FLAGS' && (await page.locator('.geo-entry').count()) === 24);
const flagEntries = geohints.sections.flags.entries;
await page.locator('.geo-groups .filter-chip', { hasText: 'Europe' }).click();
await page.waitForTimeout(350);
const euFlags = flagEntries.filter((e) => e.group === 'Europe').length;
check('geohints: continent filter narrows the library', (await page.locator('.geo-result').innerText()).includes(String(euFlags)), `expected ${euFlags}`);
await page.locator('.geo-search input').fill('switz');
await page.waitForTimeout(350);
check('geohints: search narrows the library', (await page.locator('.geo-entry').count()) === 1 && /SWITZERLAND/i.test(await page.locator('.geo-entry').innerText()));
await page.locator('.geo-search input').fill('zzzz');
await page.waitForTimeout(350);
check('geohints: empty search state offers reset', (await page.locator('.geo-empty').count()) === 1);
await page.screenshot({ path: `${OUT}/qa-geohints-flags.png` });
await page.locator('.geo-empty .btn').click();
await page.waitForTimeout(350);
await page.locator('.load-more-row .btn').click();
await page.waitForTimeout(350);
check('geohints: load more adds 24 entries', (await page.locator('.geo-entry').count()) === 48, String(await page.locator('.geo-entry').count()));

// Google Vehicles subcategories
await go('geohints/googleVehicles');
check('geohints: googleVehicles has 9 subcategories', (await page.locator('.geo-subcat').count()) === 9);
let subOk = true;
const subBad = [];
for (const label of ['Animals', 'ATV', 'Boats', 'Cable Cars', 'Cars', 'Motorcycles', 'Others', 'Snowmobiles', 'Trains']) {
  await page.locator('.geo-subcat', { hasText: label }).first().click();
  await page.waitForTimeout(260);
  const cards = await page.locator('.geo-entry').count();
  const on = await page.locator('.geo-subcat.is-on').innerText();
  if (cards < 1 || !on.toLowerCase().includes(label.toLowerCase())) {
    subOk = false;
    subBad.push(`${label}:${cards}`);
  }
}
check('geohints: every Google Vehicles subcategory loads entries', subOk, subBad.join(' '));

// Companies subcategories + brand lists
await go('geohints/companies');
check('geohints: companies has 3 subcategories', (await page.locator('.geo-subcat').count()) === 3);
check('geohints: company cards list brands + logos', (await page.locator('.geo-brands').count()) >= 10 && (await page.locator('.geo-entry--companies img').count()) >= 10);
await page.locator('.geo-subcat', { hasText: 'Post' }).click();
await page.waitForTimeout(350);
check('geohints: companies subcategory switch works', /POST/i.test(await page.locator('.geo-subcat.is-on').innerText()) && (await page.locator('.geo-brands').count()) > 0);

// Text libraries
await go('geohints/currencies');
const curHay = (e) => `${e.title} ${e.currencies.map((c) => `${c.name} ${c.code} ${c.symbol} ${c.status}`).join(' ')}`.toLowerCase();
await page.locator('.geo-search input').fill('euro');
await page.waitForTimeout(350);
const euroExpected = geohints.sections.currencies.entries.filter((e) => curHay(e).includes('euro')).length;
check('geohints: currency search + rows work', (await page.locator('.geo-result').innerText()).includes(String(euroExpected)) && (await page.locator('.geo-currency-head').count()) >= Math.min(24, euroExpected), `expected ${euroExpected}`);

await go('geohints/domains');
check('geohints: domains render domain chips', (await page.locator('.geo-domain').count()) >= 24 && /\.AL\b/i.test(await page.locator('.geo-entry').first().innerText()));

await go('geohints/phoneNumbers');
check('geohints: phone codes render', (await page.locator('.geo-phone-code').count()) === 24 && (await page.locator('.geo-phone-code').first().innerText()).startsWith('+'));

await go('geohints/streetSuffix');
await page.locator('.geo-search input').fill('japan');
await page.waitForTimeout(350);
check('geohints: street suffix search works', (await page.locator('.geo-entry').count()) === 1 && /JAPAN/i.test(await page.locator('.geo-entry').innerText()) && (await page.locator('.geo-suffix-list dt').count()) > 0);

await go('geohints/snow');
const snowTotal = geohints.sections.snow.groups.reduce((sum, g) => sum + g.countries.length, 0);
check('geohints: snow lists 2 groups with all countries', (await page.locator('.geo-snow-group').count()) === 2 && (await page.locator('.geo-chips span').count()) === snowTotal, String(await page.locator('.geo-chips span').count()));
await page.locator('.geo-search input').fill('bulgaria');
await page.waitForTimeout(300);
check('geohints: snow search filters country chips', (await page.locator('.geo-chips span:not(.geo-muted)').count()) === 1 && /BULGARIA/i.test(await page.locator('.geo-chips span:not(.geo-muted)').innerText()));

await go('geohints/years');
check('geohints: years lists countries by default', (await page.locator('.geo-entry').count()) === 24 && /by country/i.test(await page.locator('.geo-year-toggle .is-on').innerText()));
await page.locator('.geo-year-toggle .filter-chip', { hasText: 'By year' }).click();
await page.waitForTimeout(350);
check('geohints: years switches to by-year', /^20\d\d/.test((await page.locator('.geo-entry').first().innerText()).trim()), (await page.locator('.geo-entry').first().innerText()).replace(/\s+/g, ' ').slice(0, 30));

// Deep-dive section + hash deep links
await go('geohints/bollards');
check(
  'geohints: deep-dive section shows samples + links',
  (await page.locator('h1').innerText()) === 'BOLLARDS' && (await page.locator('.geo-sample').count()) === 8 && (await page.locator('.geo-detail-links a[href="#bollards"]').count()) === 1,
);
await page.screenshot({ path: `${OUT}/qa-geohints-bollards.png` });
await go('geohints/signs');
check('geohints: signs deep-dive links by sign type', (await page.locator('.geo-detail-links a[href="#signage/signs"]').count()) === 1);
await page.locator('.geo-detail-links a[href="#signage/signs"]').click();
await page.waitForTimeout(550);
check('geohints: deep link lands on Signage road signs', /ROAD SIGNS/i.test(await page.locator('.type-tab.is-on').innerText()));

await go('ground/architecture');
check('deep link: ground/architecture applies the theme', /ARCHITECTURE/i.test(await page.locator('.ground-theme-btn.is-on').innerText()));
await go('camera/car');
check('deep link: camera/car opens car meta', /CAR META/i.test(await page.locator('.cam-stop.is-on').innerText()));
await go('roadcraft/right');
check('deep link: roadcraft/right selects right-hand traffic', /RIGHT/i.test(await page.locator('.side-btn.is-on').innerText()) && /RIGHT/i.test(await page.locator('.rc-side-banner').innerText()));
await go('roadcraft/left');
check('deep link: roadcraft/left selects left-hand traffic', /LEFT/i.test(await page.locator('.side-btn.is-on').innerText()) && /LEFT/i.test(await page.locator('.rc-side-banner').innerText()));

/* ------------------------------------------------------------------ */
/* PLAYER LEVEL: beginner                                             */
/* ------------------------------------------------------------------ */
await go('home');
await setLevel('beginner');
check(
  'level: dropdown reflects beginner',
  (await page.inputValue('#player-level')) === 'beginner' && (await page.locator('.level-picker').getAttribute('data-level')) === 'beginner',
);
check(
  'level: Basecamp copy + path change for beginner',
  /New to GeoGuessr/i.test(await page.locator('.hero-deck').innerText()) && /first rounds/i.test(await page.locator('.level-path h2').innerText()),
  await page.locator('.level-path h2').innerText(),
);
check(
  'level: Basecamp tile counts use the beginner cut',
  (await page.locator('.tell-tile.tile--bollards .tell-count').innerText()).toLowerCase().includes(`${tier(allTabs.bollards, 1).length} specimens`),
  (await page.locator('.tell-tile.tile--bollards .tell-count').innerText()).replace(/\s+/g, ' '),
);
check('level: quiz extra tab mentions the level', /New \/ Beginner/i.test(await page.locator('.extra-tab', { hasText: 'Quiz' }).innerText()));
await page.reload({ waitUntil: 'networkidle' });
await page.waitForTimeout(450);
check('level: choice persists after reload', (await page.inputValue('#player-level')) === 'beginner');
await page.screenshot({ path: `${OUT}/qa-home-beginner.png` });

await page.locator('.tab-link', { hasText: 'Bollards' }).click();
await page.waitForTimeout(600);
const bBeginnerZoom = await zoomOf('.bollard-map');
await resetMap('.bollard-map');
check(
  'level beginner: bollards map opens zoomed to its starter tell and its world view shows only starter countries',
  bBeginnerZoom > 2 &&
    (await page.locator('.bollard-map .wmap-pin').count()) === countriesAt(allTabs.bollards, 1) &&
    (await page.locator('.level-band-text').innerText()).includes(`Showing ${tier(allTabs.bollards, 1).length} of ${allTabs.bollards.length} bollard clues`),
  `${await page.locator('.bollard-map .wmap-pin').count()} pins; initial scale ${bBeginnerZoom}`,
);
check(
  'level beginner: bollards hides the key tree and nuance lab until Intermediate',
  (await page.locator('.bollards-tab .dkey').count()) === 0 &&
    (await page.locator('.nuance-card').count()) === 0 &&
    (await page.locator('.bollard-notes-more').count()) === 1,
  `dkey=${await page.locator('.bollards-tab .dkey').count()} nuances=${await page.locator('.nuance-card').count()}`,
);

await page.locator('.tab-link', { hasText: 'Signage' }).click();
await page.waitForTimeout(500);
const starterSigns = tier(allTabs.signs, 1).length;
check(
  'level beginner: signage shows only the starter shelf',
  (await page.locator('.type-tab-count').allInnerTexts()).join(',') === `${starterSigns},10,10` &&
    (await page.locator('.sign-card').count()) === Math.min(12, starterSigns) &&
    /STOP SIGNS/i.test(await page.locator('.sign-grid').innerText()),
  `starter signs=${starterSigns}; tabs=${(await page.locator('.type-tab-count').allInnerTexts()).join(',')}`,
);
check(
  'level beginner: zero-count sign types are locked chips, not dead links',
  (await page.locator('.sign-subnav > *').count()) === 14 &&
    (await page.locator('.sign-subnav a').count()) === 3 &&
    (await page.locator('.sign-subnav .is-empty').count()) === 11,
  `${await page.locator('.sign-subnav a').count()} links, ${await page.locator('.sign-subnav .is-empty').count()} locked types`,
);

await page.locator('.tab-link', { hasText: 'Roadcraft' }).click();
await page.waitForTimeout(500);
check(
  'level beginner: roadcraft locks guardrails and street furniture instead of showing dead tabs',
  (await page.locator('.rc-subnav a').count()) === 1 &&
    (await page.locator('.rc-subnav-locked').count()) === 2 &&
    (await page.locator('.side-toggle').count()) === 1,
  `${await page.locator('.rc-subnav a').count()} links, ${await page.locator('.rc-subnav-locked').count()} locked`,
);

await page.locator('.tab-link', { hasText: 'Camera' }).click();
await page.waitForTimeout(500);
check(
  'level beginner: camera shows only the basic stops and folds the key tree',
  (await page.locator('.cam-stop').count()) === 4 &&
    (await page.locator('.camera-section .dkey').count()) === 0 &&
    (await page.locator('.level-band-text').innerText()).includes(`Showing ${tier(allTabs.camera, 1).length} of ${allTabs.camera.length} camera clues`),
  (await page.locator('.cam-stop').allInnerTexts()).join(' ').replace(/\s+/g, ' '),
);

await page.locator('.tab-link', { hasText: 'Field Manual' }).click();
await page.waitForTimeout(500);
check(
  'level beginner: manual guidance + sun question open',
  /New \/ Beginner/i.test(await page.locator('.manual-level').innerText()) &&
    /Where is the sun\?/i.test(await page.locator('.q-item.is-open .q-title').innerText()),
  await page.locator('.q-item.is-open .q-title').innerText(),
);

await page.locator('.tab-link', { hasText: 'Atlas' }).click();
await page.waitForTimeout(500);
const frBeginnerSheet = sheetFor('france', 1);
check(
  'level beginner: atlas band counts the starter clues in the selected guide',
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').includes(
    `Showing ${frBeginnerSheet.count} of ${sheetFor('france', 3).count} clues in this guide`,
  ),
  (await page.locator('.level-band-text').innerText()).replace(/\s+/g, ' ').slice(0, 110),
);
check(
  'level beginner: France sheet lists its starter clues grouped by family',
  (await page.locator('.atlas-clue').count()) === frBeginnerSheet.count &&
    (await page.locator('.atlas-sheet-group').count()) === frBeginnerSheet.groups.length &&
    (await page.locator('.atlas-no-clues').count()) === 0,
  `clues=${await page.locator('.atlas-clue').count()} groups=${await page.locator('.atlas-sheet-group').count()}`,
);
await page.locator('.atlas-search input').fill('tanzania');
await page.waitForTimeout(350);
await page.locator('.atlas-card').first().click();
await page.waitForTimeout(450);
check(
  'level beginner: a guide with no clues in the cut shows the empty clue-sheet note',
  (await page.locator('.atlas-no-clues').count()) === 1 && (await page.locator('.atlas-clue').count()) === 0,
  await page.locator('.atlas-no-clues').innerText().catch(() => 'none'),
);

await page.locator('.tab-link', { hasText: 'Quiz' }).click();
await page.waitForTimeout(500);
check(
  'level beginner: quiz general pool uses starter clues only',
  (await page.locator('.quiz-cat.is-on .quiz-cat-count').innerText()) === String(allTier(1)) &&
    (await page.locator('.quiz-option').count()) === 4,
  (await page.locator('.quiz-cat.is-on').innerText()).replace(/\s+/g, ' '),
);

/* ------------------------------------------------------------------ */
/* PLAYER LEVEL: advanced                                             */
/* ------------------------------------------------------------------ */
await setLevel('advanced');
await page.locator('.tab-link', { hasText: 'Basecamp' }).click();
await page.waitForTimeout(500);
check(
  'level advanced: Basecamp copy + path change',
  /one corner of a country/i.test(await page.locator('.hero-deck').innerText()) && /Go from country to region/i.test(await page.locator('.level-path h2').innerText()),
  await page.locator('.level-path h2').innerText(),
);
check(
  'level advanced: Basecamp tile counts are complete',
  (await page.locator('.tell-tile.tile--bollards .tell-count').innerText()).toLowerCase().includes(`${allTabs.bollards.length} specimens`),
);

await page.locator('.tab-link', { hasText: 'Atlas' }).click();
await page.waitForTimeout(500);
await page.locator('.atlas-search input').fill('japan');
await page.waitForTimeout(350);
await page.locator('.atlas-card').first().click();
await page.waitForTimeout(500);
const jpSheet = sheetFor('japan', 3);
const jpDeep = jpSheet.groups.reduce((n, g) => n + g.items.filter((i) => i.level === 3).length, 0);
check(
  'level advanced: clue sheet lists every Japan clue with deep cuts badged',
  (await page.locator('.atlas-clue').count()) === jpSheet.count &&
    jpDeep >= 1 &&
    (await page.locator('.atlas-clue .deep-tag').count()) === jpDeep &&
    (await page.locator('.atlas-sheet-group').count()) === jpSheet.groups.length,
  `${await page.locator('.atlas-clue').count()} clues, ${await page.locator('.atlas-clue .deep-tag').count()} badged vs ${jpSheet.count}/${jpDeep}`,
);

await page.locator('.tab-link', { hasText: 'Bollards' }).click();
await page.waitForTimeout(500);
check(
  'level advanced: bollards band shows the full set and its map opens zoomed to its first tell',
  (await page.locator('.level-band-text').innerText()).includes(`Showing ${allTabs.bollards.length} of ${allTabs.bollards.length} bollard clues`) &&
    (await zoomOf('.bollard-map')) > 2,
  `scale ${await zoomOf('.bollard-map')}`,
);
await resetMap('.bollard-map');
await pinClick('.bollard-map', 'japan');
await page.waitForTimeout(550);
check(
  'level advanced: deep regional bollards lead and are badged',
  (await page.locator('.bp-head h2').innerText()) === 'JAPAN' &&
    (await page.locator('.bp-text .deep-tag').count()) === 1 &&
    /DEEP CUT/i.test(await page.locator('.bp-text .deep-tag').innerText()),
  (await page.locator('.bp-head h2').innerText()),
);
await page.screenshot({ path: `${OUT}/qa-bollards-advanced.png` });

await page.locator('.tab-link', { hasText: 'Signage' }).click();
await page.waitForTimeout(500);
check(
  'level advanced: signage deep cuts lead and are badged',
  (await page.locator('.sign-card .deep-tag').count()) >= 1 && /DEEP CUT/i.test(await page.locator('.sign-card').first().innerText()),
);
check(
  'level advanced: sign-type counts are complete',
  (await page.locator('.sign-subnav a.is-on').innerText()).replace(/\s+/g, ' ').trim().toLowerCase() === `all signs ${allTabs.signs.length}`,
  (await page.locator('.sign-subnav a.is-on').innerText()).replace(/\s+/g, ' ').trim(),
);

await page.locator('.tab-link', { hasText: 'Ground' }).click();
await page.waitForTimeout(500);
check('level advanced: ground deep tiles lead and are badged', (await page.locator('.ground-tile .deep-tag').count()) >= 1);

await page.locator('.tab-link', { hasText: 'Roadcraft' }).click();
await page.waitForTimeout(500);
await pinClick('.rc-map', 'brazil');
await page.waitForTimeout(500);
check(
  'level advanced: roadcraft deep clues lead and are badged',
  (await page.locator('.rc-clue .deep-tag').count()) >= 1 && /DEEP CUT/i.test(await page.locator('.rc-clue').first().innerText()),
);

await page.locator('.tab-link', { hasText: 'Camera' }).click();
await page.waitForTimeout(500);
check(
  'level advanced: camera shows the full set and all stops',
  (await page.locator('.level-band-text').innerText()).includes(`Showing ${allTabs.camera.length} of ${allTabs.camera.length} camera clues`) &&
    (await page.locator('.cam-stop').count()) === 7,
);
await page.locator('.cam-stop', { hasText: 'Gen 3' }).click();
await page.waitForTimeout(450);
check('level advanced: camera deep clues lead and are badged', (await page.locator('.cam-card .deep-tag').count()) >= 1);

await page.locator('.tab-link', { hasText: 'Quiz' }).click();
await page.waitForTimeout(500);
check(
  'level advanced: quiz general pool is the full library',
  (await page.locator('.quiz-cat.is-on .quiz-cat-count').innerText()) === String(allTier(3)),
  (await page.locator('.quiz-cat.is-on').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-cat', { hasText: 'Words & script' }).click();
await page.waitForTimeout(450);
check('level advanced: quiz leads with deep cuts', /Deep cut/i.test(await page.locator('.quizx-tag').innerText()), await page.locator('.quizx-tag').innerText());
await page.screenshot({ path: `${OUT}/qa-quiz-advanced.png` });

await setLevel('intermediate');
check('level: reset back to intermediate', (await page.inputValue('#player-level')) === 'intermediate');

/* ------------------------------------------------------------------ */
/* FIELD BRIEFS BY LEVEL                                               */
/* ------------------------------------------------------------------ */
const briefTabs = ['bollards', 'poles', 'signage', 'roadcraft', 'ground', 'camera', 'quiz', 'atlas', 'geohints'];
const briefTitles = {};
for (const lvl of ['beginner', 'intermediate', 'advanced']) {
  await setLevel(lvl);
  for (const tab of briefTabs) {
    await go(tab);
    briefTitles[`${lvl}:${tab}`] = (await page.locator('.brief-title').innerText()).trim();
  }
}
check(
  'briefs: all nine sections show a field brief at every level',
  Object.values(briefTitles).every(Boolean) && Object.keys(briefTitles).length === 27,
  `${Object.keys(briefTitles).length} briefs`,
);
check(
  'briefs: every section has a different brief for beginner, intermediate and advanced',
  briefTabs.every((tab) => new Set(['beginner', 'intermediate', 'advanced'].map((l) => briefTitles[`${l}:${tab}`])).size === 3),
);
await setLevel('beginner');
await go('bollards');
const bBrief = page.locator('.brief-band--beginner');
check(
  'briefs beginner: bollards brief defines bollard, reflector, verge and delineator with three steps',
  (await bBrief.locator('.brief-title').innerText()).toLowerCase() === 'start with the post at the roadside.' &&
    (await bBrief.locator('.brief-steps li').count()) === 3 &&
    (await bBrief.locator('.brief-term').count()) >= 4 &&
    /short post at the edge of the road/i.test(await bBrief.locator('.brief-terms').innerText()),
  (await bBrief.locator('.brief-terms').innerText()).replace(/\s+/g, ' ').slice(0, 90),
);
check(
  'briefs beginner: bollards brief shows a loaded beginner-guide illustration',
  await page.evaluate(() => {
    const img = document.querySelector('.brief-figure img');
    return Boolean(img && img.complete && img.naturalWidth > 0);
  }),
);
const figTabs = {};
for (const tab of ['bollards', 'poles', 'signage', 'roadcraft', 'ground', 'camera']) {
  await go(tab);
  figTabs[tab] = await page.locator('.brief-figure img').count();
}
check(
  'briefs beginner: all six field tabs carry a labeled illustration',
  Object.values(figTabs).every((n) => n === 1),
  JSON.stringify(figTabs),
);
await go('signage');
check(
  'briefs beginner: signage brief explains stop, yield, chevron, road numbering and plates',
  (await page.locator('.brief-term').count()) === 5 &&
    /STOP SIGN/i.test(await page.locator('.brief-terms').innerText()) &&
    /CHEVRON/i.test(await page.locator('.brief-terms').innerText()) &&
    /ROAD NUMBERING/i.test(await page.locator('.brief-terms').innerText()),
);
check(
  'briefs beginner: chapter deck follows the level',
  /Start with the signs you already recognize/i.test(await page.locator('.chapter-deck').innerText()),
  await page.locator('.chapter-deck').innerText(),
);
await setLevel('intermediate');
await go('signage');
check(
  'briefs intermediate: signage brief talks country-level sorting and drops the beginner figure',
  /Compare the shape, then the detail/i.test(await page.locator('.brief-title').innerText()) &&
    (await page.locator('.brief-figure').count()) === 0,
);
check(
  'briefs: Intermediate and Advanced fold the briefing to a slim bar by default',
  (await page.locator('.brief-band.is-collapsed').count()) === 1 &&
    (await page.locator('.brief-terms').count()) === 0 &&
    (await page.locator('.brief-title').innerText()).length > 10,
);
await page.locator('.brief-toggle').click();
await page.waitForTimeout(300);
check(
  'briefs: opening the folded briefing reveals the full card and terms',
  (await page.locator('.brief-band.is-collapsed').count()) === 0 &&
    (await page.locator('.brief-terms').count()) === 1 &&
    (await page.locator('.brief-steps li').count()) === 3,
);
await page.locator('.brief-toggle').click();
await page.waitForTimeout(300);
check('briefs: folding it again remembers the closed choice', (await page.locator('.brief-band.is-collapsed').count()) === 1);
await go('bollards');
check('briefs: the fold choice persists across tabs', (await page.locator('.brief-band.is-collapsed').count()) === 1);
await setLevel('advanced');
await go('roadcraft');
check('briefs: the closed fold choice persists at Advanced too', (await page.locator('.brief-band.is-collapsed').count()) === 1);
await page.locator('.brief-toggle').click();
await page.waitForTimeout(300);
check(
  'briefs advanced: roadcraft brief targets regional paint and local furniture',
  /Regional paint and local furniture/i.test(await page.locator('.brief-title').innerText()) &&
    (await page.locator('.brief-terms').innerText()).length > 30,
);
await go('geohints/flags');
check('briefs: GeoHints library detail pages omit the index brief', (await page.locator('.brief-band').count()) === 0);
await setLevel('intermediate');

/* ------------------------------------------------------------------ */
/* MANUAL + HISTORY (intermediate)                                     */
/* ------------------------------------------------------------------ */
await go('atlas');
await page.waitForTimeout(300);
await go('manual');
check(
  'manual: intermediate guidance + road question open by default',
  /Intermediate/i.test(await page.locator('.manual-level').innerText()) &&
    /Which side of the road\?/i.test(await page.locator('.q-item.is-open .q-title').innerText()),
  await page.locator('.q-item.is-open .q-title').innerText(),
);
check(
  'manual: first 60 seconds quickstart covers compass/sun, moving, committing and scoring',
  (await page.locator('.quickstart-item').count()) === 4 &&
    /compass/i.test(await page.locator('.manual-quickstart').innerText()) &&
    /5,000 points/i.test(await page.locator('.manual-quickstart').innerText()) &&
    /15–20 seconds/i.test(await page.locator('.manual-quickstart').innerText()),
);
check(
  'manual: glossary leads with field objects and opens on Bollard',
  (await page.locator('.glossary-term').first().textContent()).trim().toLowerCase() === 'bollard' &&
    (await page.locator('.glossary-panel h3').textContent()).trim().toLowerCase() === 'bollard' &&
    !/shitcam/i.test(await page.locator('.manual-glossary').innerText()),
);
await page.locator('.q-trigger', { hasText: 'Where is the sun?' }).click();
await page.waitForTimeout(350);
check('manual: Q1 opens', (await page.locator('.q-item.is-open .q-title').innerText()).toLowerCase() === 'where is the sun?');
await page.locator('.glossary-term', { hasText: 'NMPZ' }).click();
await page.waitForTimeout(250);
check('manual: glossary switches', (await page.locator('.glossary-panel h3').innerText()) === 'NMPZ');
check(
  'manual: glossary now defines field objects such as bollard, poletop, chevron, route shield and curb',
  (await page.locator('.glossary-term').count()) >= 26 &&
    /Bollard/i.test(await page.locator('.glossary-terms').innerText()) &&
    /Poletop/i.test(await page.locator('.glossary-terms').innerText()) &&
    /Chevron/i.test(await page.locator('.glossary-terms').innerText()) &&
    /Curb/i.test(await page.locator('.glossary-terms').innerText()),
  `${await page.locator('.glossary-term').count()} terms`,
);
await page.locator('.glossary-term', { hasText: 'Bollard' }).click();
await page.waitForTimeout(250);
check(
  'manual: bollard glossary entry defines the roadside post',
  (await page.locator('.glossary-panel h3').innerText()).toLowerCase() === 'bollard' && /short post/i.test(await page.locator('.glossary-panel').innerText()),
);
await page.screenshot({ path: `${OUT}/qa-manual-q2.png` });
await page.locator('.manual-toc-btn', { hasText: 'The cockpit' }).click();
await page.waitForTimeout(900);
check(
  'manual: TOC scrolls to cockpit',
  await page.evaluate(() => {
    const r = document.getElementById('manual-cockpit').getBoundingClientRect();
    return r.top > 0 && r.top < 300;
  }),
);
await page.screenshot({ path: `${OUT}/qa-manual-cockpit.png` });

await page.goBack();
await page.waitForTimeout(500);
check('history: back returns to atlas', page.url().includes('#atlas'));

/* ------------------------------------------------------------------ */
/* MOBILE OVERFLOW SPOT-CHECK                                          */
/* ------------------------------------------------------------------ */
await page.setViewportSize({ width: 390, height: 844 });
let mobileOverflow = [];
for (const hash of ['home', 'bollards', 'signage', 'signage/signs/crossings', 'signage/signs/stop', 'signage/signs/road-numbers', 'signage/plates', 'roadcraft/guardrails', 'roadcraft/furniture', 'quiz', 'atlas', 'geohints', 'geohints/flags', 'geohints/companies', 'geohints/years']) {
  await go(hash);
  const ox = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (ox > 0) mobileOverflow.push(`${hash}:${ox}`);
}
check('mobile 390: no horizontal overflow on key tabs', mobileOverflow.length === 0, mobileOverflow.join(' '));

/* ------------------------------------------------------------------ */
/* COUNTRY FOCUS                                                       */
/* ------------------------------------------------------------------ */
await page.setViewportSize({ width: 1440, height: 1000 });
const setCountry = async (slug) => {
  await page.selectOption('#country-focus', slug);
  await page.waitForTimeout(480);
};
const cfStatPairs = async () =>
  page.locator('.chapter-stats li').evaluateAll((els) =>
    els.map((e) => `${e.querySelector('b').textContent} ${e.querySelector('span').textContent}`),
  );
const cfFr = (arr) => tier(arr, 2).filter((i) => i.slug === 'france').length;
const frBoll = cfFr(allTabs.bollards);
const frPoles = cfFr(allTabs.poles);
const frSigns = cfFr(allTabs.signs);
const frLang = cfFr(allTabs.language);
const frPlates = cfFr(allTabs.plates);
const frRoad = cfFr(allTabs.roadcraft);
const frFurn = cfFr(allTabs.furniture);
const frGround = cfFr(allTabs.ground);
const frCam = cfFr(allTabs.camera);
await go('home');
await setCountry('');
check(
  'country: header picker has All countries + 136 guides in 7 continent groups',
  (await page.locator('#country-focus option').count()) === 137 &&
    (await page.locator('#country-focus optgroup').count()) === 7 &&
    (await page.locator('#country-focus option').first().getAttribute('value')) === '' &&
    (await page.locator('.focus-bar').count()) === 0,
);
await setCountry('france');
const cfTiles = await page.locator('.tell-tile .tell-count').evaluateAll((els) =>
  els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()),
);
const cfExpect = [frBoll, frPoles, frSigns + frLang + frPlates, frRoad + frFurn, frGround, frCam];
check(
  'country: choosing France shows the focus bar, updates the title and stores the pick',
  /france/i.test(await page.locator('.focus-bar').innerText()) &&
    (await page.title()).includes('France') &&
    (await page.evaluate(() => localStorage.getItem('meta-atlas-country'))) === 'france',
);
check(
  'country: home tiles recount to France only (each clue-bearing tile shows 1 country)',
  cfTiles.length === 6 &&
    cfTiles.every((t, i) => {
      const c = cfExpect[i] > 0 ? 1 : 0;
      return t === `${cfExpect[i]} specimen${cfExpect[i] === 1 ? '' : 's'} ${c} ${c === 1 ? 'country' : 'countries'}`;
    }),
  cfTiles.join(' | '),
);
check(
  'country: home hero fact + recent guide follow the focus',
  /france clues in this cut/i.test(await page.locator('.hero-facts').innerText()) &&
    (await page.locator('.recent-card').count()) === 1 &&
    /france/i.test(await page.locator('.recent-card').innerText()),
  (await page.locator('.hero-facts').innerText()).replace(/\s+/g, ' '),
);

await go('bollards');
await page.waitForTimeout(400);
check(
  'country: bollards map zooms to France and shows only French clues',
  (await page.locator('.bp-head h2').innerText()) === 'FRANCE' &&
    (await zoomOf('.bollard-map')) > 2 &&
    (await page.locator('.bollard-map .wmap-pin').count()) === 1 &&
    (await page.locator('.shelf-card').count()) === 1 &&
    /1 country/i.test(await page.locator('.bollard-map-count').innerText()) &&
    (await page.locator('.segmented button').count()) === 1,
  `pins ${await page.locator('.bollard-map .wmap-pin').count()} shelf ${await page.locator('.shelf-card').count()}`,
);
check(
  'country: bollards stat shows 1 country and the nuance lab only keeps France pairs',
  (await cfStatPairs()).join(' | ') === `${frBoll} bollard specimens | 1 country` &&
    (await page.locator('.nuance-card').count()) === 1 &&
    /france/i.test(await page.locator('.nuance-card').innerText()),
  (await cfStatPairs()).join(' | '),
);

await go('poles');
check(
  'country: poles wall, rail map and counts narrow to France',
  (await page.locator('.pole-card').count()) === frPoles &&
    (await page.locator('.poles-minimap .wmap-pin').count()) === 1 &&
    (await page.locator('.rail-chips--region').count()) === 0 &&
    (await page.locator('.rail-map-count').innerText()).toLowerCase() === '1 country' &&
    (await page.locator('.poles-result').innerText()).includes(String(frPoles)) &&
    (await zoomOf('.poles-minimap')) > 2,
  await page.locator('.poles-result').innerText().then((s) => s.replace(/\s+/g, ' ')),
);

await go('signage');
const cfTypeCounts = await page.locator('.type-tab-count').evaluateAll((els) => els.map((e) => Number(e.textContent)));
check(
  'country: signage shelves keep only French signs, words and plates',
  cfTypeCounts.join(',') === [frSigns, frLang, frPlates].join(',') &&
    (await page.locator('.signage-result').innerText()).toLowerCase().startsWith(`${frSigns} specimen`) &&
    (await page.locator('.sign-subtype', { hasText: 'Stop signs' }).innerText()).replace(/\s+/g, ' ').endsWith(' 0'),
  cfTypeCounts.join(','),
);
await go('signage/signs/stop');
await page.waitForTimeout(900);
check(
  'country: stop-sign subpage keeps its clue board empty and cuts the GeoHints wall to France',
  /No stop signs in this cut/i.test(await page.locator('.cmb-empty').innerText()) &&
    /matching France/i.test(await page.locator('.signlib-copy').innerText()) &&
    (await page.locator('.signlib-result').innerText()).toLowerCase().startsWith('2 photos') &&
    (await page.locator('.signlib-card').count()) === 2,
  `${await page.locator('.signlib-result').innerText()} | ${await page.locator('.cmb-empty h2').innerText()}`,
);
await go('signage/plates');
check(
  'country: plate wall cuts to French plates',
  (await page.locator('.plate-card').count()) === 2 &&
    (await page.locator('.plate-card h4').allInnerTexts()).every((t) => /france/i.test(t)) &&
    /matching France/i.test(await page.locator('.platewall-head').innerText()),
  (await page.locator('.plate-card h4').allInnerTexts()).join(', '),
);

await go('roadcraft');
check(
  'country: roadcraft panel, map and stat narrow to France',
  (await page.locator('.rc-panel-head h2').innerText()) === 'FRANCE' &&
    (await page.locator('.rc-map .wmap-pin').count()) === 1 &&
    (await page.locator('.side-toggle').count()) === 0 &&
    (await page.locator('.rc-panel .rc-clue').count()) === frRoad &&
    (await cfStatPairs()).join(' | ') === `${frRoad} road clues | 1 country | 0 drive on the left | 1 drive on the right`,
  (await cfStatPairs()).join(' | '),
);
await go('roadcraft/furniture');
check(
  'country: street furniture reads France only and lands on its empty state',
  /No street-furniture clues in this cut/i.test(await page.locator('.rc-furniture .poles-empty').innerText()) &&
    (await page.locator('.rc-furniture .cmb-card').count()) === 0,
  await page.locator('.rc-furniture .poles-empty h2').innerText().catch(() => 'none'),
);

await go('ground');
check(
  'country: ground hides the region rail and reports zero French ground clues at Intermediate',
  (await page.locator('.ground-region-block').count()) === 0 &&
    /No ground clues for France in this cut/i.test(await page.locator('.ground-empty h2').innerText()),
  await page.locator('.ground-empty h2').innerText().catch(() => 'none'),
);
await setLevel('advanced');
await page.waitForTimeout(250);
check(
  'country: ground tile mosaic follows France at Advanced',
  (await page.locator('.ground-tile').count()) === 3 && (await page.locator('.ground-region-block').count()) === 0,
  `${await page.locator('.ground-tile').count()} tiles`,
);
await setLevel('intermediate');

await go('camera');
check(
  'country: camera rail keeps only the camera tell France has at Intermediate',
  (await page.locator('.cam-stop').count()) === 1 &&
    (await page.locator('.cam-card').count()) === frCam &&
    (await cfStatPairs()).join(' | ') === `${frCam} camera clues | 1 country | 1 camera tell`,
  `${await page.locator('.cam-stop').count()} stops, ${await page.locator('.cam-card').count()} cards`,
);

await go('quiz');
check(
  'country: quiz becomes a country drill while a single country is focused',
  (await page.locator('.quiz-drill').count()) === 1 &&
    /france/i.test(await page.locator('.quiz-drill').innerText()) &&
    (await page.locator('.quiz-cats').count()) === 0 &&
    (await page.locator('.quiz-drill-reveal').count()) === 0,
  (await page.locator('.quiz-drill-head').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-drill-actions .btn-lime').click();
await page.waitForTimeout(300);
check(
  'country: Show the tell reveals the clue explanation in the drill',
  (await page.locator('.quiz-drill-reveal').count()) === 1 &&
    (await page.locator('.quiz-drill-reveal .rich').innerText()).length > 10 &&
    /1 \/ \d+/.test((await page.locator('.quiz-drill .quiz-score').innerText()).replace(/\s+/g, ' ')),
  (await page.locator('.quiz-drill .quiz-score').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-drill-reveal .btn').click();
await page.waitForTimeout(300);
check(
  'country: Next clue advances the drill counter and hides the tell again',
  /2 \/ \d+/.test((await page.locator('.quiz-drill .quiz-score').innerText()).replace(/\s+/g, ' ')) &&
    (await page.locator('.quiz-drill-reveal').count()) === 0,
  (await page.locator('.quiz-drill .quiz-score').innerText()).replace(/\s+/g, ' '),
);
await page.locator('.quiz-drill-head .quiz-back').click();
await page.waitForTimeout(500);
check(
  'country: Show all countries from the drill clears the focus and restores the quiz',
  (await page.inputValue('#country-focus')) === '' &&
    (await page.locator('.focus-bar').count()) === 0 &&
    (await page.locator('.quiz-cats').count()) === 1 &&
    (await page.locator('.quiz-drill').count()) === 0,
);
await setCountry('france');
check(
  'country: re-picking France reopens the drill with that country’s clues',
  (await page.locator('.quiz-drill').count()) === 1 && /25 clues in this cut/i.test(await page.locator('.quiz-drill-head').innerText()),
  (await page.locator('.quiz-drill-head').innerText()).replace(/\s+/g, ' '),
);

await go('bollards');
await page.waitForTimeout(250);
check(
  'country: France focus survives a full reload',
  (await page.inputValue('#country-focus')) === 'france' &&
    (await page.locator('.bp-head h2').innerText()) === 'FRANCE' &&
    (await page.locator('.focus-bar').count()) === 1,
);

await go('atlas');
check(
  'country: atlas collapses to the single French sheet and drops the directory chrome',
  (await page.locator('.atlas-card').count()) === 1 &&
    /france/i.test(await page.locator('.atlas-card').innerText()) &&
    (await page.locator('.atlas-panel-head h2').innerText()) === 'FRANCE' &&
    (await page.locator('.atlas-toolbar').count()) === 0 &&
    (await page.locator('.atlas-library').count()) === 0 &&
    (await page.locator('.atlas-focus-btn').count()) === 0 &&
    (await page.locator('.atlas-legend-item').count()) === 1 &&
    (await zoomOf('.atlas-map')) > 2,
  (await cfStatPairs()).join(' | '),
);
await page.locator('.focus-bar-clear').click();
await page.waitForTimeout(500);
check(
  'country: clearing from the focus bar restores the full atlas and shows the Focus button',
  (await page.inputValue('#country-focus')) === '' &&
    (await page.locator('.focus-bar').count()) === 0 &&
    (await page.locator('.atlas-card').count()) === 24 &&
    (await page.locator('.atlas-library').count()) === 1 &&
    (await page.locator('.atlas-focus-btn').count()) === 1,
);
await page.locator('.atlas-map').scrollIntoViewIfNeeded();
await pinClick('.atlas-map', 'germany');
await page.waitForTimeout(450);
const cfGermanyPanel = await page.locator('.atlas-panel-head h2').innerText();
await page.locator('.atlas-focus-btn').click();
await page.waitForTimeout(500);
check(
  'country: "Focus on this country" in the atlas sets the header picker and narrows the atlas',
  cfGermanyPanel === 'GERMANY' &&
    (await page.inputValue('#country-focus')) === 'germany' &&
    /germany/i.test(await page.locator('.focus-bar').innerText()) &&
    (await page.locator('.atlas-card').count()) === 1 &&
    /germany/i.test(await page.locator('.atlas-card').innerText()),
  `panel ${cfGermanyPanel}`,
);

await setCountry('france');
await go('geohints');
check(
  'country: GeoHints index shows the focus note and recounts cards to France',
  (await page.locator('.geo-focus-note').count()) === 1 &&
    /france/i.test(await page.locator('.geo-focus-note').innerText()) &&
    /^1 entry$/i.test(
      (
        await page
          .locator('.geo-card')
          .filter({ has: page.locator('.geo-card-title', { hasText: /^Flags$/ }) })
          .locator('.geo-card-foot')
          .innerText()
      ).trim(),
    ),
  await page
    .locator('.geo-card')
    .filter({ has: page.locator('.geo-card-title', { hasText: /^Flags$/ }) })
    .locator('.geo-card-foot')
    .innerText(),
);
await go('geohints/flags');
check(
  'country: GeoHints flags sheet keeps only the French flag',
  (await page.locator('.geo-entry').count()) === 1 &&
    /france/i.test(await page.locator('.geo-entry').innerText()) &&
    /^1 entry$/i.test((await page.locator('.geo-detail-stats').innerText()).replace(/\s+/g, ' ').trim()),
  (await page.locator('.geo-detail-stats').innerText()).replace(/\s+/g, ' '),
);
await go('geohints/years');
check(
  'country: GeoHints years sheet drops the by-year toggle and shows France only',
  (await page.locator('.geo-year-toggle').count()) === 0 &&
    (await page.locator('.geo-entry').count()) === 1 &&
    /france/i.test(await page.locator('.geo-entry').innerText()),
  (await page.locator('.geo-detail-stats').innerText()).replace(/\s+/g, ' '),
);
await go('geohints/bollards');
check(
  'country: GeoHints deep dive stats count only French bollard clues',
  (await page.locator('.geo-detail-stats').innerText()).replace(/\s+/g, ' ').toLowerCase().includes(`${frBoll} bollard clues`),
  (await page.locator('.geo-detail-stats').innerText()).replace(/\s+/g, ' '),
);

await setCountry('tanzania');
await go('bollards');
const cfTzBoll = await page.locator('.bollard-empty-stage .poles-empty h2').innerText().catch(() => 'none');
await go('poles');
const cfTzPoles = await page.locator('.poles-empty h2').innerText().catch(() => 'none');
await go('signage');
const cfTzSigns = await page.locator('.signage-empty h2').innerText().catch(() => 'none');
await go('roadcraft');
const cfTzRoad = await page.locator('.rc-empty h2').innerText().catch(() => 'none');
await go('ground');
const cfTzGround = await page.locator('.ground-empty h2').innerText().catch(() => 'none');
await go('camera');
const cfTzCam = await page.locator('.cam-empty h2').innerText().catch(() => 'none');
check(
  'country: a country with no clues at this level shows a clean empty state on every field tab',
  [cfTzBoll, cfTzPoles, cfTzSigns, cfTzRoad, cfTzGround, cfTzCam].every((t) => /tanzania/i.test(t)),
  [cfTzBoll, cfTzPoles, cfTzSigns, cfTzRoad, cfTzGround, cfTzCam].map((t) => t.replace(/\s+/g, ' ')).join(' | '),
);
await go('quiz');
check(
  'country: quiz drill shows a clean empty state for a country with no clues',
  (await page.locator('.quiz-drill').count()) === 1 && (await page.locator('.quiz-drill .poles-empty').count()) === 1,
);
await page.locator('.focus-bar-clear').click();
await page.waitForTimeout(500);
check(
  'country: clearing from the quiz brings the categories back and empties storage',
  (await page.inputValue('#country-focus')) === '' &&
    (await page.locator('.quiz-cats').count()) === 1 &&
    (await page.locator('.focus-bar').count()) === 0 &&
    (await page.evaluate(() => localStorage.getItem('meta-atlas-country'))) === null,
);

await page.setViewportSize({ width: 390, height: 844 });
await go('home');
await setCountry('france');
let cfMobileBad = [];
for (const hash of ['home', 'bollards', 'poles', 'signage', 'signage/plates', 'signage/signs/stop', 'roadcraft', 'ground', 'camera', 'quiz', 'atlas', 'geohints', 'geohints/flags', 'manual']) {
  await go(hash);
  const ox = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (ox > 0) cfMobileBad.push(`${hash}:${ox}`);
}
check(
  'country: mobile 390 header + every tab stay inside the viewport with France focused',
  cfMobileBad.length === 0 &&
    (await page.evaluate(() => {
      const c = document.querySelector('#country-focus')?.getBoundingClientRect();
      const h = document.querySelector('.site-header')?.getBoundingClientRect();
      return Boolean(c && h && c.width > 60 && c.bottom <= h.bottom + 1);
    })),
  cfMobileBad.join(' '),
);
await page.screenshot({ path: `${OUT}/qa-mobile-country-focus.png` });
await page.locator('.focus-bar-clear').click();
await page.waitForTimeout(400);

console.log(results.join('\n'));
const fails = results.filter((r) => r.startsWith('FAIL'));
console.log(`\n${results.length - fails.length}/${results.length} checks passed`);
console.log('CONSOLE ERRORS:', errors.length, [...new Set(errors)].slice(0, 6));
await browser.close();
process.exit(fails.length ? 1 : 0);
