# Meta Atlas

An interactive field guide to GeoGuessr metas, re-cut from [Plonk It](https://www.plonkit.net/guide)'s country guides by **clue type**, with a player-level lens, a cross-meta quiz, full sign-type subpages with photo-pin maps, a picture-led licence-plate key and plate wall, interactive dichotomous keys, and a complete 26-section [GeoHints](https://geohints.com/) library.

Live site (GitHub Pages): **https://shawnaks.github.io/meta-atlas/**

## Run locally

```bash
npm install
npm run dev
# open http://127.0.0.1:5173
```

Production build and preview:

```bash
npm run build
npm run preview
# open http://127.0.0.1:4173
```

Everything the site needs — text, data, imagery and fonts — lives in this folder. It makes no image requests at runtime. Built with Vite `base: './'` and relative asset paths, so the same build works at a domain root or under a GitHub Pages project path.

## Player level (one main dropdown)

The header has a **Player level** dropdown with three cumulative cuts. Every field tab, the quiz pool, Basecamp counts and the Field Manual guidance follow it; the choice persists in `localStorage`.

| Level | What it shows | Clues in the cut |
|---|---|---|
| **New / Beginner** | Starter clues only: sun/driving side guidance, stop & yield signs, iconic national posts, basic camera generations. Basecamp shows a 3-step starter path; the Field Manual opens on the sun question. | 120 |
| **Intermediate** | Starter basics plus country-level metas — all the national bollards, poles, all 568 road signs, plates, road paint, guardrails, landscapes and camera/car metas. | 1,235 |
| **Advanced** | Everything, with deep regional / sub-national cuts sorted first and badged **Deep cut**; the quiz leads with deep cuts. | 1,517 |

Every clue in `atlas.json` carries a `level` tier (1 Starter, 2 Core, 3 Deep). The classifier lives in `scripts/classify.mjs`.

## The tabs

| Tab | What it is | How it is organised |
|---|---|---|
| **Basecamp** | Cover and way in | A dark specimen-board hero, level-specific path, six field-tab tiles (counts follow the level), four secondary entries (Quiz, GeoHints, Country Atlas, Field Manual) and recent guides |
| **Bollards** | Map-first study + quiz + nuance lab | 135 clues / 79 countries. Clickable pins and country polygons (map view never moves on click), country panel with variants, shelf, **dichotomous key**, four curated lookalike pairs with zoomed detail plates, and a level-aware "Quiz me" mode |
| **Poles** | Filterable photo wall | 181 clues / 94 countries. Clickable mini map (pins + shaded countries, no zoom jump), material/detail chips, region chips, search, pagination and side-by-side compare |
| **Signage** | Catalogue shelves + sign-type subpages | 757 clues / 121 countries across Road signs (568), Words & script (82) and Licence plates (107). Road signs carry a **sign-type nav** of 11 types (Stop signs, Yield & give way, Chevrons, Crossings, Warnings, Speed limits, Directional & towns, Route & km markers, Street signs, Signposts & backs, Other signs); each opens its own subpage (`#signage/signs/crossings`) with a world map of **photo pins** showing the actual sign, specimen panel and gallery. The plates shelf has a **picture-led licence-plate key** and a **plate wall** grouping all 299 GeoHints plate cards (321 pictures) into 13 visual families |
| **Roadcraft** | Driving-side map + guardrails | 240 clues / 107 countries. Countries coloured by driving side; clickable pins and polygons without zooming; side filters keep the view; deep links `#roadcraft/left` and `#roadcraft/right`. A **Guardrails** subsection (`#roadcraft/guardrails`, 89 clues / 50 countries) maps one photo pin per country with a specimen panel and searchable gallery |
| **Ground Truth** | Theme-led photo mosaic | 78 clues / 50 countries (landscape, architecture, vegetation). Clickable pins and polygons isolate a country without moving the map; deep links like `#ground/architecture` |
| **Camera & Coverage** | Camera timeline + key | 126 clues / 75 countries across Gen 2, Gen 3, Gen 4, Smallcam, Lowcam, Car meta and Ari & unofficial. Includes a **camera-generation dichotomous key** whose results jump to the matching stop; deep links like `#camera/car` |
| **Quiz** | Cross-meta quiz | General meta (mixed across all families, cycling types so none dominates) or any of 8 specific types: Bollards, Poles, Road signs, Words & script, Licence plates, Roadcraft, Ground, Camera. Four choices per clue, reveal with the full tip, streak tracking; the pool follows the player level |
| **Country Atlas** | The whole guide library on one map | 136 location guides, continent map with clickable polygons and pins that don't move the view, country sheet with level-matched key tells, searchable/sortable directory and four library pages |
| **GeoHints** | Complete 26-section meta library | The GeoHints index: 11 sections link into Meta Atlas deep-dives with sample galleries (licence plates opens the Signage key and wall); 15 are local, searchable copies of the GeoHints sheets (2,449 entries, 1,774 entry images) including Companies, Currencies, Domains, Flags, Follow Cars, Google Vehicles, House Numbers, Phone Numbers, Post Boxes, Rifts, Sidewalks, Snow, Street Suffix, Traffic Lights and Years. The cached plate sheet adds 299 cards / 321 pictures to the Signage plate wall |
| **Field Manual** | The beginner's guide, distilled | Six-question round checklist with level-specific guidance, cockpit/hotkey reference, practice habits and an 18-term glossary |

Deep links work throughout, for example `#bollards`, `#atlas/japan`, `#quiz`, `#signage/plates`, `#signage/signs/crossings`, `#roadcraft/guardrails`, `#camera/lowcam`, `#geohints/flags`, `#geohints/googleVehicles`.

## Dichotomous keys

Three interactive keys walk down numbered couplets and build a visible path; results name the country/lookalike, list the tells, cross-link into the Atlas or the matching camera stop, and can step back or start over.

- **Licence plates** (Signage › Licence plates): a **picture-led key** — every option and result shows example plate photos from the GeoHints plate wall alongside the text (dark plates → shape → blue strip → colour/strip → result, e.g. Netherlands/Luxembourg, Belgium, Portugal, Italy/France, UK, Switzerland/Russia/Iceland, US/Canada, Panama/Brazil…). Below it, the **plate wall** shows all 299 plate cards / 321 pictures in one place, grouped into 13 visual families (EU white, yellow + EU strip, red text, yellow right strip, strips both sides, no blue strip, UK white/yellow, short yellow, blue top band, blue lettering, short plain white, state designs, dark plates) plus an "other" bucket, with family chips, search and load-more.
- **Camera generation** (Camera tab): non-standard coverage → blur → mount height → colour → result (Gen 2, Gen 3, Gen 4, Smallcam, Lowcam, Ari & unofficial). Results jump to that stop.
- **Bollards** (Bollards nuance section): body colour → top shape → wrap/black top → reflector pattern → result, pointing to the lookalike pairs.

## Content in numbers

- **140** Plonk It guide pages read; **5,304** individual tips parsed; **136** location guides + **4** library pages
- **1,517** Plonk It clue placements:
  - 135 bollards (79 countries) · 181 poles (94) · 757 signage (568 signs, 82 language, 107 plates; 121 countries)
  - 240 roadcraft (107; 152 road-line clues, 89 guardrail clues in 50 countries) · 78 ground (30 landscape, 24 architecture, 24 vegetation; 50) · 126 camera (75)
- **Sign types (all 568 signs selected, not capped per country):** 114 street signs · 99 other signs · 90 signposts & backs · 67 directional & towns · 60 chevrons · 57 route & km markers · 35 crossings (pedestrian + railway) · 17 stop · 15 speed limits · 9 warnings · 5 yield
- **Tier split:** 120 Starter · 1,115 Core · 282 Deep
- **GeoHints:** 26 sections; 15 library sheets with **2,449 entries** and **1,774 entry images**, plus the cached **licence-plate sheet** (299 cards, 321 plate pictures) that feeds the Signage plate wall; 26 section covers
- **Local images:** 3,959 WebP/asset files (about 148 MB): 1,670 clue images, 139 covers, 21 manual images, 8 nuance detail plates, 2,121 GeoHints images (2,095 entries + 26 covers)

Plonk It only tags about a quarter of its tips with clue categories, so untagged guides are classified with keyword/scoring rules; sign types, plate families, material traits, camera stops, levels and GeoHints groupings are **reading aids**, not official categories. The original guide text is always shown in full. Sign coverage comes from a coverage audit of 569 sign candidates across 103 countries: every candidate is now kept (568; one non-sign image dropped), which recovers 39 pedestrian/crossing clues and hundreds of other signs a top-2-per-country cap was dropping. Guardrails likewise keep all 89 candidates.

## Source and attribution

- **Plonk It** guide text, tips, covers and clue images: [plonkit.net](https://www.plonkit.net/guide) and the [Beginner's Guide](https://www.plonkit.net/beginners-guide). Rights remain with the Plonk It contributors and original photographers. Images were copied locally via the community mirror [`Currywarrior/geoguessr-guide`](https://github.com/Currywarrior/geoguessr-guide) and direct fallback.
- **GeoHints** section entries, text and imagery: scraped from [geohints.com](https://geohints.com/) and stored locally; rights remain with GeoHints and its contributors. The GeoHints library pages are cached copies of the public sheets.
- Meta Atlas is an independent study companion, not affiliated with Plonk It, GeoHints or GeoGuessr. Clear public reuse with both sites before hosting at scale.

## Project layout

```
.github/workflows/deploy.yml  Build + deploy to GitHub Pages on push to main
index.html                    Vite entry
public/images/                clues, heroes, manual, details, geohints/
src/
  App.jsx                     Hash-routed tab shell + player-level state
  tabs/                       Basecamp, Bollards, Poles, Signage, Roadcraft,
                              Ground, Camera, Quiz, Atlas, GeoHints, Manual
  components/                 Header, WorldMap, ClueMapBoard, PlateFinder, SpecimenDrawer,
                              DichotomousKey, LevelBar, ChapterHead, RichText, TabIcon, Footer
  data/                       atlas.json, geohints.json, bollardNuances.js,
                              dichotomousKeys.js, plateFamilies.js, geohintsIndex.js
  lib/                        levels.js, featureMap.js, signTypes.js
scripts/
  build-atlas.mjs             Plonk It parser, classification, image pipeline
  classify.mjs                Level tiers + curated starter / deep rules
  sign-types.mjs              Road-sign subtype classifier
  fetch-geohints.mjs          GeoHints HTML + cover fetcher (cached)
  build-geohints.mjs          GeoHints parser + image pipeline
  make-nuance-plates.mjs      Builds the 8 bollard lookalike detail plates
  qa.mjs                      Playwright interaction suite
  shoot.mjs                   Screenshot helper
```

## Checks

With the dev server on port 5173 (`npm run dev`):

```bash
npm run qa
```

Drives Chrome through every tab: level switching and persistence across all tabs, quiz categories and deep-cut ordering, map zoom preservation on pin and polygon clicks, clickable country polygons, the 11 sign-type subpages with photo pins and galleries, the visual plate key and plate wall, the guardrails subsection, the nuance lab, all three dichotomous keys, 26 GeoHints sections and deep links, drawers, comparison, search, sort, history and a 390 px overflow pass. See the tail of the run for the latest count; the final verified run passed **182/182** with zero console errors.

## Rebuilding data (optional)

Generated JSON is checked in; you do not need to rebuild it to run or build the site.

- `npm run atlas:data` — re-parses the cached Plonk It scrape at `C:/Users/shawn/AppData/Local/Temp/opencode/plonkit` (override with `PLONK_CACHE`), re-applies clue selection + level tiers + sign subtypes and re-converts images.
- `node scripts/fetch-geohints.mjs` — caches GeoHints meta pages (via r.jina.ai HTML) and cover images at `C:/Users/shawn/AppData/Local/Temp/opencode/geohints` (override with `GEOHINTS_CACHE`). Subcategory pages (`companies/*`, `googleVehicles/*`) are cached alongside them.
- `node scripts/build-geohints.mjs` — parses the GeoHints cache (including the licence-plate sheet, whose cards can hold several labelled plate photos), downloads entry images (falling back to images.weserv.nl when the CDN blocks a folder), converts them to WebP and writes `src/data/geohints.json`.
- `node scripts/make-nuance-plates.mjs` — regenerates the eight detail plates in `public/images/details/`.

## Deploying

Pushing to `main` triggers `.github/workflows/deploy.yml`, which installs dependencies, runs `npm run build` and deploys `dist/` to GitHub Pages. One-time repo setup: Pages source set to **GitHub Actions**.
