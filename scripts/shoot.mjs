import { chromium } from 'playwright';
import fs from 'node:fs';
const OUT = 'C:/Users/shawn/AppData/Local/Temp/opencode/atlas-review';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const width = Number(process.env.WIDTH || 1440), height = Number(process.env.HEIGHT || 1000);
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
const tabs = process.argv.slice(2);
for (const hash of (tabs.length ? tabs : ['home'])) {
  await page.goto('http://127.0.0.1:5173/#' + hash, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    const step = Math.round(window.innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise(r => setTimeout(r, 110));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise(r => setTimeout(r, 350));
    window.scrollTo(0, 0);
    document.documentElement.style.scrollBehavior = '';
    await new Promise(r => setTimeout(r, 250));
  });
  await page.waitForTimeout(500);
  const name = hash.replace(/\W+/g, '_');
  await page.screenshot({ path: `${OUT}/${name}-${width}-fold.png` });
  await page.screenshot({ path: `${OUT}/${name}-${width}-full.png`, fullPage: true });
  const info = await page.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    brokenImgs: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src.split('/').slice(-2).join('/')).slice(0, 8),
    pendingImgs: [...document.images].filter(i => !i.complete).length,
    imgCount: document.images.length,
    nonLocalImgs: [...document.images].filter(i => /^https?:/.test(i.src) && !i.src.startsWith('http://127.0.0.1')).length,
    headerTop: Math.round(document.querySelector('.site-header').getBoundingClientRect().top),
    h1: document.querySelector('h1')?.textContent?.slice(0, 48),
  }));
  console.log(hash, JSON.stringify(info));
}
if (errors.length) console.log('CONSOLE ERRORS:', [...new Set(errors)].slice(0, 6));
await browser.close();
