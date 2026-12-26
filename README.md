# Meta Atlas

An interactive field guide to GeoGuessr metas, re-cut from [Plonk It](https://www.plonkit.net/guide)'s country guides by **clue type**, with a player-level lens, a cross-meta quiz, 13 sign-type subpages with photo-pin maps and full GeoHints sign photo walls, a picture-led license-plate key and plate wall, highway and road-numbering systems, traffic lights, bus stops, street furniture, interactive key trees, and a complete 26-section [GeoHints](https://geohints.com/) library.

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

The header has a **Player level** dropdown with three cumulative cuts. Every field tab, the quiz pool, Basecamp counts and the Field Manual guidance follow it; the choice persists in `localStorage`. A first visit starts on **New / Beginner** (with a plain-language explanation of what the picker changes); returning visitors keep whatever level they last picked.

| Level | What it shows | Clues in the cut |
|---|---|---|
| **New / Beginner** | Starter clues only: sun/driving side guidance, stop & yield signs, starter words and plates, iconic national posts, Lowcam and basic camera generations. Basecamp adds a **Ten countries to learn first** card and a 3-step starter path; the Field Manual opens on the sun question and leads with the "Your first 60 seconds" quickstart. Bollard/camera key trees, the nuance lab, guardrail/street-furniture subpages and zero-count sign types stay locked until Intermediate. | 125 |
| **Intermediate** | Starter basics plus the country-level metas — national bollards, poles, road signs (including road numbering, traffic lights and bus stops), plates, road paint, guardrails, street furniture, landscapes and camera/car metas. Regional/state/city clues are re-tiered into Deep, so this cut stays mostly national. | 1,245 |
| **Advanced** | Everything, with the deep regional / sub-national cuts (565 clues) sorted first and badged **Deep cut**; the quiz leads with deep cuts. | 1,810 |

Every clue in `atlas.json` carries a `level` tier (1 Starter, 2 Core, 3 Deep). The classifier lives in `scripts/classify.mjs`: besides the curated starter/deep lists and regional keyword regex, a place-name pass (`looksRegional`) promotes clues that name a non-country place after a locative phrase ("found in Nevada", "unique to Kansas", "the canton of Glarus") from Core to Deep — 216 regional clues moved out of Intermediate.

Each section also opens with a **level-specific field briefing** (`FieldBrief`, content in `src/data/levelBriefs.js`), and the chapter deck changes with the level. The briefing starts expanded at New / Beginner and folded to a one-line bar at Intermediate and Advanced (`brief-toggle`, remembered in `localStorage` as `meta-atlas-brief`), so the boards stay above the fold once you know the routine:

- **Beginner** — what the clue object actually is (e.g. "a bollard is the short post at the edge of the road"), what to look for in three steps, a labeled illustration from the beginner's guide on every field tab, and a "Words to know" mini-glossary (bollard, reflector, poletop, chevron, route shield, Gen 2/3/4, …). Beginner copy only teaches what the Beginner cut actually shows (e.g. the Signage brief says stop/yield signs plus starter words and plates; the Roadcraft brief covers driving side and lines until guardrails open at Intermediate).
- **Intermediate** — how to sort countries with the clue (outline vs reflector, material vs poletop, shape vs color, paint vs barriers) and the terms that matter for comparing lookalikes.
- **Advanced** — how to read regional exceptions (state and city variants, regional numbering, local furniture, coverage quirks) with deep-cut terminology.

The Field Manual now opens with **Your first 60 seconds** (find the compass and the sun, check the driving side, move for 15–20 seconds then commit, guess somewhere sensible when lost — and what a 5,000-point round means), and its glossary leads with the field objects (bollard, reflector, poletop, chevron, route shield, guardrail, sign back, curb) before the community slang. On Basecamp, a Beginner-only **Ten countries to learn first** card gives one safe tell and one common mix-up for each.

## Country focus (the second header dropdown)

Beside the Player level picker, the header carries a **Country** dropdown: **All countries** plus all 136 location guides grouped into seven continent groups (Africa, Asia, Europe, North America, South America, Oceania, Antarctica). Picking a country stores it in `localStorage` (`meta-atlas-country`), turns the picker orange, adds the country to the page title, and drops an orange **focus bar** under the header — `Country focus · France · Every field tab is cut to this country only` — with a **Show all countries** button. Clearing it from the dropdown, the bar or the quiz restores every tab.

What the focus does:

- **Basecamp** recounts the hero fact, the six field tiles, the intro copy and the recent-guide strip to that country; hero and tile photos come from the country's own clues when it has any.
- **Bollards, Poles, Signage, Roadcraft, Ground, Camera** filter their clue pools (and maps, shelves, walls, counts and empty states) to that country's slug before the player-level lens is applied. Bollards zooms to the country and hides the in-tab quiz; the nuance lab keeps only pairs that involve it. Poles and Ground hide their region filter and zoom the mini map to the country. Roadcraft hides the driving-side toggle. Signage's GeoHints sign photo wall and license-plate wall also cut to that country by matching guide titles against GeoHints country names (with aliases such as Czechia → Czech Republic, Macau → Macao, US guides → United States, Azores/Madeira → Portugal).
- **Quiz** turns into a **country drill** while a single country is focused: flashcards built from that country's clues in the current cut (Show the tell, Next clue, Skip this clue) with a **Show all countries** button, because the multiple-choice quiz needs more than one country.
- **Country Atlas** collapses to that one guide sheet — the map zooms to it, the legend shows its continent, the directory shows one card with no toolbar and the library strip is hidden. When no country is focused, the sheet's footer carries a **Focus on {country}** button that sets the header picker.
- **GeoHints** cuts every library sheet to entries whose title matches the focused country (companies, currencies, domains, flags, phone numbers, post boxes, snow, street suffix, years by country, etc.) and deep-dive cards/stats/samples use the focused country's clues; the by-year toggle hides under focus, and sheets with no match show a clear empty state. The Field Manual stays a generic reference; the focus bar explains the focus applies to the field tabs.
- Countries with no clues at the current level (for example Tanzania at Intermediate) show a purpose-written empty state on every field tab instead of a blank stage.

## The tabs

| Tab | What it is | How it is organized |
|---|---|---|
| **Basecamp** | Cover and way in | A dark specimen-board hero, level-specific path, six field-tab tiles (counts follow the level), the Beginner-only **Ten countries to learn first** card, four secondary entries (Quiz, GeoHints, Country Atlas, Field Manual) and recent guides |
| **Bollards** | Map-first study + quiz + nuance lab | 135 clues / 79 countries. The map opens zoomed to the France tell; clicking a pin, country polygon or shelf card zooms the map to fit that country's tell (reset returns to the world view). Country panel with variants, shelf, **dichotomous key** (Intermediate+), four curated lookalike pairs with zoomed detail plates (Intermediate+), three short habits notes, and an Intermediate+ "Quiz me" mode (hidden under a country focus) |
| **Poles** | Filterable photo wall | 181 clues / 94 countries. Clickable mini map (pins + shaded countries) that zooms to whichever country you pick and resets when cleared; material/detail chips, region chips, search, pagination and side-by-side compare |
| **Signage** | Catalog shelves + 13 sign-type subpages | 899 clues / 122 countries across Road signs (710), Words & script (82) and License plates (107). Road signs carry a **sign-type nav** of 13 types (Stop signs, Yield & give way, Chevrons, Crossings, Warnings, Speed limits, Directional & towns, Road numbering, Traffic lights, Street signs, Signposts & backs, Bus & tram stops, Other signs); each opens its own subpage (`#signage/signs/crossings`) with a world map of **photo pins** that opens zoomed to the first tell and re-fits to whichever country pin, polygon or gallery card you choose (reset returns to the world), a specimen panel, gallery, and a **GeoHints sign photo wall** — every photo GeoHints has for that type, grouped by country with continent chips, country picker, search and lightbox (7,428 photos across 18 GeoHints sign sheets; stop signs alone = 352 photos from 122 countries). The plates shelf has a **picture-led license-plate key** and a **plate wall** grouping all 299 GeoHints plate cards (321 pictures) into 13 visual families |
| **Roadcraft** | Driving-side map, guardrails + street furniture | 240 clues / 107 countries, plus a 151-clue street-furniture set. The driving-side map opens on the world view and zooms to whichever country pin, polygon or side filter you pick (reset returns to the world); every location guide is colored by driving side from its guide data (all 44 left-hand-traffic guides, including those without a roadcraft clue), with an expandable checklist of every left-driving guide and no roadcraft clue required to color a country. Guardrails and Street furniture are locked chips below Intermediate. The **Guardrails** subsection (`#roadcraft/guardrails`, 89 clues / 50 countries) and **Street furniture** subsection (`#roadcraft/furniture`, 151 clues / 58 countries: street lamps, fire hydrants, painted curbs, roof water tanks, satellite dishes, mailboxes, fences and rock walls) each open zoomed to their first tell and re-fit to every pin, polygon or card, with a specimen panel and searchable gallery |
| **Ground Truth** | Theme-led photo mosaic | 78 clues / 50 countries (landscape, architecture, vegetation). Clickable pins and polygons zoom the map in and isolate that country (click again or reset to return to the world); deep links like `#ground/architecture` |
| **Camera & Coverage** | Camera timeline + key | 126 clues / 75 countries across Gen 2, Gen 3, Gen 4, Smallcam, Lowcam, Car meta and Ari & unofficial. Includes a **camera-generation dichotomous key** (Intermediate+) whose results jump to the matching stop, plus coverage reference links to the GeoHints Years, Google vehicles, Follow cars and Rifts sheets; deep links like `#camera/car` |
| **Quiz** | Cross-meta quiz | General meta (mixed across all families, cycling types so none dominates) or any of 8 specific types: Bollards, Poles, Road signs, Words & script, License plates, Roadcraft (road lines, guardrails and street furniture), Ground, Camera. Four choices per clue with **same-continent distractors** wherever the pool allows; composite 1000×491 clue photos are cropped so the embedded locator map never leaks the answer; **Don't know? Show answer** reveals and marks it wrong; per-category totals and best streak persist in `localStorage` (`meta-atlas-quiz-stats`) and missed clues collect in a **Review missed** pool (`meta-atlas-quiz-missed`); **Reset score** clears the category's saved totals. Under a country focus the quiz becomes a reveal-the-tell **country drill** |
| **Country Atlas** | The whole guide library on one map | 136 location guides; the map opens on the world view and zooms to fit the country picked by click, directory card or deep link; the country sheet is a **clue sheet** listing every clue the selected guide has in the current cut, grouped by family (Bollards, Poles, Road signs, Words & script, License plates, Roadcraft & furniture, Ground, Camera) with counts, deep cuts badged and sorted first at Advanced, and an honest empty note for guides with no clues in the cut; searchable/sortable directory and four library pages. Every clue's drawer locator map also zooms to that tell's country |
| **GeoHints** | Complete 26-section meta library | The GeoHints index has a **section search** and labels its cards honestly: 11 **Meta Atlas dives** (preview pages that link to our own field tabs, built from Plonk It, with sample galleries; license plates opens the Signage key and wall) and 15 local, searchable copies of **scraped GeoHints sheets** (2,449 entries, 1,774 entry images) including Companies, Currencies, Domains, Flags, Follow Cars, Google Vehicles, House Numbers, Phone Numbers, Post Boxes, Rifts, Sidewalks, Snow, Street Suffix, Traffic Lights and Years. The Domains sheet leads EU countries with their national ccTLD (e.g. `.fr,.eu`, `.se,.eu`) instead of only `.eu`. The cached plate sheet adds 299 cards / 321 pictures to the Signage plate wall, and the 17 GeoHints sign sheets (7,251 sign photos; 177 more traffic-light photos come from the Traffic Lights sheet) power the sign-type photo walls |
| **Field Manual** | The beginner's guide, distilled | **Your first 60 seconds** quickstart (compass and sun, driving side, when to stop and commit, guessing when lost and what a 5,000-point round means), the six-question round checklist with level-specific guidance, cockpit/hotkey reference, practice habits and a 26-term glossary led by the field objects (bollard, reflector, poletop, chevron, route shield, guardrail, sign back, curb) before the community slang |

Deep links work throughout, for example `#bollards`, `#atlas/japan`, `#quiz`, `#signage/plates`, `#signage/signs/crossings`, `#signage/signs/road-numbers`, `#signage/signs/traffic-lights`, `#roadcraft/guardrails`, `#roadcraft/furniture`, `#camera/lowcam`, `#geohints/flags`, `#geohints/googleVehicles`.

## Key trees (dichotomous keys)

Three interactive **tree diagrams** show the whole key at once instead of stepping through it like a quiz. Questions are boxes at the top of each branch (click one to fold or unfold its branches), branches are the statements in between, and outcomes are diamond leaves. Clicking a branch lights the route from the root and previews the next question, with shortcut chips to every outcome below it; clicking an outcome lights its full path and opens a result card with the branch breadcrumb, example pictures, tells and a cross-link. **Collapse all** folds the tree to the root question so you can explore it one branch at a time; **Expand all** restores the full tree.

- **License plates** (Signage › License plates): a **picture-led key tree** — 7 questions, 20 branches and 14 outcomes, with example plate photos from the GeoHints plate wall on the branches and in the outcome cards (e.g. Netherlands/Luxembourg, Belgium, Portugal, Italy/France, UK, Switzerland/Russia/Iceland, US/Canada, Panama/Brazil…). Below it, the **plate wall** shows all 299 plate cards / 321 pictures in one place, grouped into 13 visual families (EU white, yellow + EU strip, red text, yellow right strip, strips both sides, no blue strip, UK white/yellow, short yellow, blue top band, blue lettering, short plain white, state designs, dark plates) plus an "other" bucket, with family chips, search and load-more.
- **Camera generation** (Camera tab, Intermediate+): 5 questions and 6 outcomes (Gen 2, Gen 3, Gen 4, Smallcam, Lowcam, Ari & unofficial). The outcome card links straight to that camera stop.
- **Bollards** (Bollards nuance section, Intermediate+): 9 questions, 19 branches and 11 outcomes (pointed top → France/Scotland, full red wrap → New Zealand/Poland, reflector pattern → Spain/Chile/Belgium, and so on), pointing to the lookalike pairs below.

## Content in numbers

- **140** Plonk It guide pages read; **5,304** individual tips parsed; **136** location guides + **4** library pages
- **1,810** Plonk It clue placements (1,764 unique clues):
  - 135 bollards (79 countries) · 181 poles (94) · 899 signage (710 signs, 82 language, 107 plates; 122 countries)
  - 240 roadcraft (107; 152 road-line clues, 89 guardrail clues in 50 countries) · 151 street furniture (58) · 78 ground (30 landscape, 24 architecture, 24 vegetation; 50) · 126 camera (75)
- **Sign types (all 710 signs selected, not capped per country):** 125 street signs · 115 road numbering · 112 other signs · 91 signposts & backs · 61 chevrons · 55 directional & towns · 42 crossings (pedestrian + railway) · 40 bus & tram stops · 18 stop · 16 speed limits · 15 traffic lights · 11 warnings · 9 yield
- **Street furniture (151 clues / 58 countries):** street lamps and lamp posts (the largest group), fire hydrants, painted curbs, roof water tanks, satellite dishes, mailboxes, fences (timber, metal, tree, cacti) and rock / retaining walls. 66 clues in 46 countries are Intermediate, 85 are Advanced regional cuts (56 re-tiered by the place-name pass).
- **Tier split:** 125 Starter · 1,120 Core · 565 Deep (cumulative level cuts: 125 / 1,245 / 1,810)
- **GeoHints:** 26 sections; 15 library sheets with **2,449 entries** and **1,774 entry images**; the cached **license-plate sheet** (299 cards, 321 plate pictures) feeding the Signage plate wall; **18 sign sheets** with **7,428 sign photos** (7,251 from the 17 sign subpages + 177 traffic-light photos) feeding the sign-type photo walls — stop signs alone have 352 photos from 122 countries; 26 section covers
- **Local images:** 11,475 WebP/asset files (about 225 MB): 1,935 clue images, 139 covers, 21 manual images, 8 nuance detail plates and 9,372 GeoHints images (2,095 library entries + 7,251 sign-wall photos + 26 covers)

Plonk It only tags about a quarter of its tips with clue categories, so untagged guides are classified with keyword/scoring rules; sign types (including highway / road numbering, traffic lights and bus & tram stops), street furniture, plate families, material traits, camera stops, levels and GeoHints groupings are **reading aids**, not official categories. The original guide text is always shown in full, with spelling normalized to US English (`color`, `center`, `license`, `curb`, `gray`…) by `scripts/us-spelling.mjs`; brand names and asset paths are left untouched.

Sign coverage comes from two audits. The first found that a top-2-per-country cap was dropping hundreds of sign tips (569 candidates, only 187 kept); the second found that the selector itself missed numbering, stop and road-furniture tips — rules excluded any tip mentioning “script”, required a filename match, or ignored numbering vocabulary such as “MR roads”, “D-roads”, “R-roads”, “state highway numbers”, “road shields” and “first digit”. The current selector keeps **710 signs across 108 countries** (including Eswatini’s MR roads, Japan’s prefecture shields, Thailand’s stop signs and the US state highway shields), 9 yield signs (Australia / New Zealand give-way, Belgium priority signs) and 18 stop signs. Guardrails keep all 89 candidates; street furniture keeps 151 curated candidates. GeoHints’ community sign sheets fill the remaining gallery gap: the GeoHints stop sheet alone holds 352 stop-sign photos from 122 countries.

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
  App.jsx                     Hash-routed tab shell + player-level and country-focus state
  tabs/                       Basecamp, Bollards, Poles, Signage, Roadcraft,
                              Ground, Camera, Quiz, Atlas, GeoHints, Manual
  components/                 Header, WorldMap, ClueMapBoard, SignLibraryWall, PlateFinder,
                              SpecimenDrawer, DichotomousKey, FieldBrief, LevelBar, ChapterHead,
                              RichText, TabIcon, Footer
  data/                       atlas.json, geohints.json, signLibrary.json, levelBriefs.js,
                              bollardNuances.js, dichotomousKeys.js, plateFamilies.js,
                              geohintsIndex.js
  lib/                        levels.js, featureMap.js, signTypes.js, countryFocus.js
scripts/
  build-atlas.mjs             Plonk It parser, classification, image pipeline
  classify.mjs                Level tiers + curated starter / deep rules + place-name deep pass
  sign-types.mjs              Road-sign subtype classifier
  fetch-geohints.mjs          GeoHints HTML + cover fetcher (cached)
  build-geohints.mjs          GeoHints parser + image pipeline
  make-nuance-plates.mjs      Builds the 8 bollard lookalike detail plates
  us-spelling.mjs             British → US spelling map + toUS()/toUSDeep() normalizer
  qa.mjs                      Playwright interaction suite
  shoot.mjs                   Screenshot helper
```

## Checks

With the dev server on port 5173 (`npm run dev`):

```bash
npm run qa
```

Drives Chrome through every tab: first-visit default level (New / Beginner, ten-countries card, plain beginner copy), level switching and persistence across all tabs, the 27 level-specific field briefings (beginner definitions, illustrations and terms; intermediate and advanced guidance), folded-brief defaults, toggle and persistence, level-aware chapter decks, beginner locks (zero-count sign types and Roadcraft subnav chips locked, bollard/camera key trees and nuance lab hidden), quiz categories and deep-cut ordering, clickable country polygons, zoom-to-fit maps (every clue drawer locator, sign-type boards, guardrails/furniture boards, Bollards, Poles, Roadcraft, Ground and Atlas zoom to the selected tell's country; reset returns to the world), the full driving-side coloring of every location guide plus the left-hand-traffic checklist, the 13 sign-type subpages with photo pins, galleries and GeoHints photo walls (chip, country-picker, search, lightbox), the road-numbering, traffic-lights and bus-stop subpages, the picture-led plate key tree and plate wall, the guardrails and street-furniture subsections, the nuance lab, all three interactive key trees (whole tree visible, branch previews, outcome cards, fold/unfold, collapse all/expand all), 26 GeoHints sections and deep links (index section search, national ccTLDs in Domains), quiz integrity (same-continent distractors, Show answer, saved scores after leaving the tab, Review missed, Reset score, level-band denominator matching the whole library), the Atlas clue sheet (every in-cut clue grouped by family, deep-cut badges, empty note for Tanzania), the Beginner Field Manual quickstart and glossary order, country focus (137-option continent-grouped header picker, persisted selection, focus bar, every tab's counts/maps/walls/atlas/GeoHints cut to France, country drill with Show the tell / Next clue / counter / Show all countries, empty states for a zero-clue country, clear + restore, focused mobile 390 header), drawers, comparison, search, sort, history and a 390 px overflow pass. See the tail of the run for the latest count; the final verified run passed **282/282** with zero console errors.

## Rebuilding data (optional)

Generated JSON is checked in; you do not need to rebuild it to run or build the site.

- `npm run atlas:data` — re-parses the cached Plonk It scrape at `C:/Users/shawn/AppData/Local/Temp/opencode/plonkit` (override with `PLONK_CACHE`), re-applies clue selection + level tiers + sign subtypes and re-converts images.
- `node scripts/fetch-geohints.mjs` — caches GeoHints meta pages (via r.jina.ai HTML) and cover images at `C:/Users/shawn/AppData/Local/Temp/opencode/geohints` (override with `GEOHINTS_CACHE`). Subcategory pages (`companies/*`, `googleVehicles/*`, `signs/*`) are cached alongside them.
- `node scripts/build-geohints.mjs` — parses the GeoHints cache (including the license-plate sheet, whose cards can hold several labeled plate photos, and the 17 sign subpages), downloads entry images (falling back to images.weserv.nl when the CDN blocks a folder), converts them to WebP and writes `src/data/geohints.json` + `src/data/signLibrary.json` plus `public/images/geohints/signs/`. New sign images are skipped once cached; 7,251 sign photos take a few minutes on a cold cache.
- `node scripts/make-nuance-plates.mjs` — regenerates the eight detail plates in `public/images/details/`.

## Deploying

Pushing to `main` triggers `.github/workflows/deploy.yml`, which installs dependencies, runs `npm run build` and deploys `dist/` to GitHub Pages. One-time repo setup: Pages source set to **GitHub Actions**.
