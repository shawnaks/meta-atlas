/**
 * Builds the close-up "nuance" plates used by the Bollards lookalike lab.
 * Each plate is a 720x450 card with one or two zoomed crops and an ink label.
 * Source photos are the local WebP clue images in public/images/clues.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public', 'images', 'details');
const CLUES = path.join(ROOT, 'public', 'images', 'clues');
fs.mkdirSync(OUT, { recursive: true });

const PLATES = [
  {
    out: 'pointed-vs-blunt-france.webp',
    src: 'images-france-bollard-ce41882f.webp',
    regions: [{ box: [0.05, 0.04, 0.24, 0.36], label: 'POINTED CAP' }],
  },
  {
    out: 'pointed-vs-blunt-scotland.webp',
    src: 'images-united-kingdom-indicator-template-u-2290a395.webp',
    regions: [{ box: [0.07, 0.13, 0.22, 0.36], label: 'ROUND, BLUNT CAP' }],
  },
  {
    out: 'spain-chile-spain.webp',
    src: 'images-spain-spain-bollards-840bbb29.webp',
    regions: [
      { box: [0.16, 0.35, 0.20, 0.32], label: 'FRONT · YELLOW-ORANGE' },
      { box: [0.63, 0.35, 0.21, 0.32], label: 'BACK · TWO WHITE DOTS' },
    ],
  },
  {
    out: 'spain-chile-chile.webp',
    src: 'images-chile-bollard-e2bdd37e.webp',
    regions: [
      { box: [0.15, 0.27, 0.20, 0.32], label: 'FRONT · WHITE' },
      { box: [0.65, 0.27, 0.20, 0.32], label: 'BACK · YELLOW-ORANGE' },
    ],
  },
  {
    out: 'australia-nz-australia.webp',
    src: 'images-australia-australian-bollard-7ff3fbd3.webp',
    regions: [
      { box: [0.13, 0.33, 0.21, 0.34], label: 'FRONT · RED STOPS SHORT' },
      { box: [0.63, 0.33, 0.21, 0.34], label: 'BACK · PLAIN GRAY' },
    ],
  },
  {
    out: 'australia-nz-nz.webp',
    src: 'images-new-zealand-nz-bollard-af1111ee.webp',
    regions: [
      { box: [0.17, 0.27, 0.21, 0.34], label: 'FRONT · RED WRAPS ROUND' },
      { box: [0.63, 0.27, 0.21, 0.34], label: 'BACK · END TO END' },
    ],
  },
  {
    out: 'denmark-belgium-denmark.webp',
    src: 'images-denmark-bollard-5ec0155e.webp',
    regions: [{ box: [0.38, 0.16, 0.22, 0.36], label: 'ORANGE STRIPE + ROUND REFLECTOR' }],
  },
  {
    out: 'denmark-belgium-belgium.webp',
    src: 'images-belgium-belgium-bollards-7e0791bc.webp',
    regions: [{ box: [0.04, 0.22, 0.53, 0.36], label: 'NO STRIPE · RECTANGULAR REFLECTOR' }],
  },
];

const W = 720;
const H = 468;
const IMG_H = 366;
const TOP = 16;
const BG = { r: 241, g: 243, b: 236, alpha: 1 };

async function buildPlate(plate) {
  const srcPath = path.join(CLUES, plate.src);
  const meta = await sharp(srcPath).metadata();
  const n = plate.regions.length;
  const areaW = n === 1 ? 660 : 334;
  const lefts = n === 1 ? [30] : [20, 366];
  const composites = [];

  for (let i = 0; i < n; i++) {
    const { box, label } = plate.regions[i];
    const left = Math.round(box[0] * meta.width);
    const top = Math.round(box[1] * meta.height);
    const width = Math.round(box[2] * meta.width);
    const height = Math.round(box[3] * meta.height);
    const crop = await sharp(srcPath)
      .extract({ left, top, width, height })
      .resize({ width: areaW, height: IMG_H, fit: 'contain', background: '#ffffff' })
      .png()
      .toBuffer();
    const cm = await sharp(crop).metadata();
    const x = lefts[i] + Math.round((areaW - cm.width) / 2);
    const y = TOP + Math.round((IMG_H - cm.height) / 2);
    composites.push({ input: crop, left: x, top: y });

    // label pill (font scales down for long labels)
    const fontSize = Math.min(21, Math.max(13, Math.floor((areaW - 26) / (label.length * 0.62))));
    const pillW = Math.min(areaW, Math.round(label.length * fontSize * 0.64 + 28));
    const pillH = 40;
    const cx = lefts[i] + areaW / 2;
    const px = Math.round(cx - pillW / 2);
    composites.push({
      input: Buffer.from(
        `<svg width="${pillW + 4}" height="${pillH + 8}" xmlns="http://www.w3.org/2000/svg">` +
          `<rect x="1" y="3" width="${pillW}" height="${pillH}" rx="3" fill="#101713"/>` +
          `<text x="${pillW / 2 + 1}" y="${Math.round(pillH / 2 + fontSize * 0.36) + 2}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="${fontSize}" letter-spacing="0.3" fill="#f8f9f4">${label}</text>` +
          `</svg>`,
      ),
      left: px - 2,
      top: 398,
    });
  }

  await sharp({ create: { width: W, height: H, channels: 3, background: BG } })
    .composite(composites)
    .webp({ quality: 88 })
    .toFile(path.join(OUT, plate.out));
  console.log('built', plate.out);
}

for (const p of PLATES) await buildPlate(p);
