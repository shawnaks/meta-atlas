# Meta Atlas — design notes

## Direction

**A roadside survey manual crossed with a field atlas.** GeoGuessr is played by staring at road furniture, road paint and camera artefacts until they read like a map legend. The interface takes its cues from the tools around that: highway signage typography, survey-paper grids, test-chart annotations and field-guide figure plates.

The world is deliberately not a generic dark dashboard. Paper sections carry reading and browsing; dark asphalt sections are the "stage" where the map or camera lives. Each field tab gets a different arrangement of the same six ingredients (title, deck, role, colour, atlas plate, specimen cards), so no two chapters feel like a reskin.

## Palette

| Role | Token | Hex |
|---|---|---|
| Paper ground | `--paper` | `#EEF1E7` (cool green-tinted chalk, not cream) |
| Secondary ground | `--paper-2` / `--paper-3` | `#E3E8DA` / `#D6DDCB` |
| Card white | `--card` | `#F8F9F4` |
| Ink | `--ink` | `#101713` |
| Asphalt stage | `--asphalt` | `#0F1512` |
| Acid lime (Plonk-ish accent) | `--lime` | `#C6F13C` |
| Signal orange | `--orange` | `#FF6B35` |
| Route yellow | `--yellow` | `#FFD23F` |
| Sign blue | `--blue` | `#2D4BF5` |
| Brick / camera red | `--red` | `#E14A2F` (darker `#B9341F` when carrying white text) |
| Ground green | `--green` | `#17A67C` |

Colour does a job in every chapter: Bollards = lime, Poles = orange, Signage = blue, Roadcraft = yellow, Ground = green, Camera = brick red, Atlas = ink + lime, Field Manual = muted mint. Lime is reserved for selection, active states and the atlas highlight.

## Type

- **Display — Barlow Condensed (600/700/800):** condensed grotesque in the highway-signage family. All major headings are uppercase, 0.78–0.92 line-height, tight tracking. Hero maxes around 10.4vw / 10rem.
- **Body — Overpass Variable:** humanist sans designed for road-sign legibility. 16px base, 1.55–1.62 line-height, 65–75ch measures.
- **Mono — Overpass Mono (500/600):** metadata, counts, coordinates, codes, filter labels. Used for measurement, not decoration.
- Fonts are self-hosted through `@fontsource` packages; no Google Fonts request at runtime.

## Recurring components

- **Header:** paper, two rows. Brand mark is a custom globe + orange dot in a lime square. Tabs are real anchors (`#bollards`, …), active = ink block with a 4px accent underline and accent icon. The top row carries the single **Player level** dropdown: an ink pill with a tiny uppercase caption and a paper-on-ink display-font select (green for Beginner, blue for Advanced), collapsing the caption to “level” under 620 px.
- **LevelBar:** slim band inside each chapter header (uses the header's `--ch-fg` / `--ch-muted` / `--ch-accent` vars) showing a level badge, the tier name and counts (`Showing 93 of 135 bollard clues`), explaining what the level cut includes.
- **FieldBrief:** paper card between the chapter header and the section body, driven by `levelBriefs.js` (9 tabs × 3 levels) and the section's chapter deck. Left column: level kicker with a coloured dot, display title, plain-language body, three numbered "what to look for" steps and a tip strip. Right column: beginner-guide figure (beginner only) and a "Words to know" definition list (`dl`). Top rule and tip border use the level colour — green for Beginner, ink for Intermediate, blue for Advanced. Collapses to one column under 860 px; beginner definitions go two-up on desktop and single column on phones. GeoHints shows it on the index only, never on library detail pages.
- **DichotomousKey (tree diagram):** paper card with an 8 px accent top rule and a two-column body. Left: an **interactive tree diagram** with every question, branch and outcome visible at once — nested rows with sibling rails and ticks, chevron question rows with an outcome-count badge, branch pills (dark ink when on the active route) that can carry example thumbnails (`opt.images`), and 45°-rotated diamond leaves with a code chip. A toolbar above the tree shows question/outcome counts and **Collapse all / Expand all** buttons (collapsing folds questions so the tree can be explored branch by branch; everything is expanded by default). Right: a sticky panel that shows the idle "How to read the tree" legend, a **branch preview** (question, hint, outcome shortcut chips) when a branch leads to another question, or the full **outcome card** (tag + code, display title, branch breadcrumb path from the root, picture gallery from `result.images`, tells, link). Clicking a branch lights the route from the root and previews the child; clicking an outcome lights its path and opens the result. Accent varies by host tab (blue for plates, red for camera, lime for bollards); the panel stacks under the tree below 980 px.
- **ChapterHead:** oversized title with an accent icon tile on the left, deck + compact stats row on the right. Themes: light (paper), dark (asphalt), blue, yellow, paper2. No decorative overline/kicker above headings.
- **WorldMap:** custom Equal Earth SVG map (`world-atlas` 110m TopoJSON projected with `d3-geo`), bundled locally. Dark theme for Bollards/Ground, light theme for Poles/Roadcraft/Atlas. Supports drag-pan, wheel/double-click zoom (max 11×), +/−/reset, keyboard-focusable pins, hover/active tooltips, country fills and **focus-to-fit**: `focus = { lng, lat, featureId?, k?, nonce }` precomputes the projected bounding box of each feature's main landmass (polygons ≥ 20% of the largest part, so overseas territories do not blow up the frame) and zooms so that country fills the map (1.35×–11×). If the guide's own point sits outside that box (Alaska, Hawaii, the Azores, Madeira) or the country has no 110m polygon (Singapore, Malta, Hong Kong, small islands), it falls back to a 4.5× point zoom; antimeridian-crossing Russia gets a 2.4× point zoom. Pins can carry a clipped circular **photo** (`pin.image`) so maps of sign types and guardrails show the actual specimen on the pin. No tile server, so it works offline and fills are data-driven.
- **ClueMapBoard:** reusable photo-pin map board for clue subsets (sign-type subpages, guardrails, street furniture): light `WorldMap` with one photo pin per country plus shaded country polygons, a specimen panel on the right (photo, tell, country meta, “Open full clue”), and under it a searchable, region-chipped gallery with load-more and optional empty state. The map opens zoomed to the first country's tell instead of showing the whole world; clicking a pin, shaded country or gallery card selects that country and re-fits the map to it (the current gallery card gets a blue `is-current` ring), and the WorldMap reset button returns to the world view.
- **PlateFinder:** the visual licence-plate system on the plates shelf — the picture-led key tree (via `DichotomousKey`, whose branches and outcomes carry example photos) followed by the plate wall: all GeoHints plate cards grouped into visual families (via `plateFamilyId`) with family chips, search, side-by-side front/back figures and load-more. `plateFamilies.js` holds the family definitions and the key with per-option example countries.
- **SignLibraryWall:** the full GeoHints photo wall shown under each sign-type subpage — merges the mapped GeoHints sign subpages (`sign.gh` in `signTypes.js`), groups photos by country and continent, and offers continent chips, a country picker, search, a 24-at-a-time grid (6 columns on desktop, 2 on mobile), lightbox reuse and load-more. `signLibrary.json` is lazy-loaded as its own chunk so the 7,428-photo index never weighs down first paint. Cards use `object-fit: contain` on white so vector sign drawings and field photos sit together cleanly.
- **SpecimenDrawer:** right-side paper drawer with ink header, large clue photo, full Plonk It tip (RichText), zoom-to-lightbox, source link, and a mini locator map that fits the clue's country from `item.featureId` (point fallback for microstates), so a tell in Thailand shows mainland Southeast Asia rather than a dot on the world. Escape closes, focus is restored to the opener.
- **Zoom-to-fit maps:** every map that belongs to a tell zooms to the tell's country instead of leaving a pin/dot on a whole-world map — the clue drawer locator, the sign-type, guardrail and street-furniture map boards (which open zoomed to their first tell and re-fit on every pin, polygon or gallery card), the Bollards map, and the Poles, Roadcraft, Ground and Country Atlas maps when a country is selected. Reset always returns to the world view.
- **RichText:** small renderer for Plonk It tip text — paragraphs, bullets, bold "highlighter" cues, links, inline code and italics. Paper ink colours are restored when a paper card lives inside a dark stage.
- **Cards/tiles:** squared-ish 3–4px corners, 1.5px ink borders, small soft lifted shadows on hover. Selected cards use ink/lime or a 2px blue ring. No neon glows or gradient text. Gradients only appear as functional raster/diagram content or very low-opacity grid/tint fields.
- **Tab icons:** authored 24px stroke glyphs (compass, bollard, pole, sign, road, mountain, camera, quiz grid, globe, GeoHints grid, book) with a consistent 1.7–1.9 stroke. UI glyphs come from Lucide. No emoji icons.

## Chapter layouts

Every tab except Basecamp and the Field Manual renders the **FieldBrief** immediately below its chapter header, and its deck comes from the same `levelBriefs.js` entry, so the framing changes with the player level before any clue list does.

1. **Basecamp** — dark hero with three rotated photo cards over a radar-grid backdrop, a scrolling clue ticker; a paper2 **level path** band (title, copy, 3 numbered step cards, level badge) whose copy and counts change with the player level; then a 12-column bento index (row 1: 7 + 5 cols, row 2: four 3-col tiles), four secondary cards in a 2×2 grid (Quiz, GeoHints, Country Atlas, Field Manual), recent guides and a manual callout whose copy follows the level.
2. **Bollards** — dark stage: 2-column grid of map (left) and paper specimen panel (right); the map opens zoomed to the France tell, and pins, shaded country polygons and shelf cards all select a country and zoom the map to fit it (reset returns to the world); pinned tooltip stays on the selected country; horizontal shelf of country cards. The paper nuance section holds a dichotomous key, four full-width lookalike cards (pair of full clue photos + pair of zoomed detail plates with baked labels + a “Tell” strip) and three short notes. In-tab quiz swaps the map for photo left / paper question right.
3. **Poles** — paper: 308px sticky filter rail (mini map with pins + peach-shaded clickable polygons that zooms to the isolated country and resets to the world when cleared; trait chips, region chips, search) + 3-column CSS-columns photo wall; fixed compare tray and side-by-side comparison dialog.
4. **Signage** — blue chapter header; three big stacked-on-mobile type tabs; road signs add a bordered **sign-type subnav** (All signs + 13 types with level-filtered counts, empty types dimmed) — stop, yield, chevrons, crossings, warnings, speed limits, directional & towns, road numbering, traffic lights, street signs, signposts & backs, bus & tram stops and other signs; each type is its own hash-routed subpage (`#signage/signs/<type>`) with a back link, title, blurb and count line, a **ClueMapBoard** (photo-pin map zoomed to the first tell and re-fitting on every pin, polygon or gallery-card choice, specimen panel, all-clues gallery with search) and below it a **SignLibraryWall** (the GeoHints photo wall for that type, grouped by country, with continent chips, country picker, search, lightbox and load-more); the all-signs view is a 2-column horizontal specimen catalogue (image left, excerpt + footer right) with region chips, search and load-more in pages of 12; plates swap the catalogue for the picture-led key and the family-grouped plate wall.
5. **Roadcraft** — yellow chapter header; a three-link subnav switches between **Driving side & road lines** (split-panel map choropleth by driving side that opens on the world view and zooms to whichever country pin, polygon or side filter is picked; country panel with leaky bottom edge hinting at scroll; three photo-topped field notes), **Guardrails** (`#roadcraft/guardrails`, the same zoom-to-fit ClueMapBoard over all guardrail clues for the current level) and **Street furniture** (`#roadcraft/furniture`, a ClueMapBoard over the 151-clue furniture set: lamps, hydrants, kerbs, water tanks, satellite dishes, mailboxes, fences and walls).
6. **Ground Truth** — paper2 explorer panel with four theme rows on the left and a dark pin/polygon map on the right that opens on the world view, zooms to the country picked and resets when the country is cleared; 12-column mosaic in repeating 7-item blocks (one 6-col feature + two 3-col items, then four 3-col items). Loads 14 at a time.
7. **Camera & Coverage** — horizontal stop rail (only stops with clues in the current level cut); full-width camera key card; two-column body with sticky explainer card and a paginated 3-column specimen grid (9 at a time). Deep cut specimens carry a small ink/lime “Deep cut” tag in Advanced.
8. **Quiz** — dark stage with a paper2 header; category chips (General meta + 8 meta types) with counts; two-column photo/question board reusing the `.quiz-*` primitives; question tag overlay, type/level sub-line, lettered options, reveal with full RichText and “Study this tab” link.
9. **Country Atlas** — map + continent legend on the left, tall country sheet on the right (cover, code, meta, top tags, key tells filtered by level with a fallback note); the map opens on the world view and zooms to fit the country selected by pin, polygon, directory card or deep link; below: grid toolbar (search, continent chips, sort, surprise) and a 4-column guide directory; card-style library strip.
10. **GeoHints** — dark header; 4-column grid of 26 section cards (cover image, “Deep dive” lime tag or “Library” paper tag, blurb, count, arrow); detail views open on paper with back link, cover + title + pills + stats + link row, then either a sample gallery for deep-dives or subcategory chips, search, continent/group chips and a 2–5 column entry grid for libraries (flag cards with `contain`, company logos on white, text cards for currencies/domains/phone/suffix/years, chip groups for snow).
11. **Field Manual** — editorial reading column with sticky contents rail (chips on mobile): a level guidance box with two link buttons, accordion round checklist (level-specific default question), dark cockpit panel with kbd chips, two-column practice notes, interactive glossary pills + explanation panel, dark outro.

## Motion

- One tab-in animation (`tabIn`: 10px rise + fade, 0.42s ease-out) on chapter change.
- Hover lifts are 2–4px with soft shadows; images scale 1.035–1.045 inside cropped frames.
- Map pins animate their positions with a 0.5s ease-out transform and show a 2.1s pulse ring on the active pin.
- Drawer slides in 0.4s; compare modal, quiz reveal and accordion panels fade/rise.
- The home ticker loops in 42s and pauses on hover.
- All durations collapse under `prefers-reduced-motion: reduce`.

## Accessibility and responsiveness

- Links and buttons carry `aria-current` / `aria-pressed` for the sign-type subnav, Roadcraft subnav, plate-family chips, filter chips and tab buttons; the sign-type subpages and guardrails board reset to page 12 on filter change.
- Real buttons/links, `aria-pressed` on toggle chips and tab buttons, `aria-expanded` on accordions, `aria-current` on the active section, live regions on quiz and atlas/country panels.
- Pins are keyboard operable (`role="button"`, Enter/Space) with a focus-visible hit ring; map zoom controls are labelled buttons. Country polygons carry a `<title>` and `data-fid`; shaded polygons are clickable. Selecting a pin, polygon or tell zooms the map to fit that country (up to 11×); the labelled reset button returns to the world view; hidden pins outside the zoomed viewport are not rendered.
- The player-level dropdown is a labelled native `<select>`; the LevelBar and quiz/key panels expose live regions; key options are real buttons with pressed path state.
- Focus-visible outlines everywhere; dark stages use lime outlines. Skip link to `#main`.
- Breakpoints checked at 1440, 1280, 1024, 768 and 390px: no horizontal overflow, no broken images. Pole/Ground/Signage/Camera/Atlas pages paginate on small screens instead of rendering dozens of full-width cards.
- Root uses `overflow-x: clip` (not hidden) so the sticky header/drawer triggers keep working.

## Asset provenance

- Clue photos, keepsake covers, beginner-guide diagrams and bollard lookalike plates: Plonk It country guides and Beginner's Guide, copied to `public/images/` as WebP. The 8 detail plates in `public/images/details/` are crops generated by `scripts/make-nuance-plates.mjs`. Rights remain with Plonk It and the original photographers.
- GeoHints section covers and library entry images: scraped from geohints.com and stored in `public/images/geohints/` as WebP (via direct CDN or the images.weserv.nl resizer when the CDN blocks a folder). This includes the licence-plate sheet under `public/images/geohints/licensePlates/` (one file per card image, labelled Front/Back where the sheet says so) and the 17 sign subpages under `public/images/geohints/signs/<sub>/` (7,251 files; vector SVG signs rasterised to 360 px WebP, field photos resized to 440 px WebP). Rights remain with GeoHints and its contributors.
- Download route was a community mirror (`Currywarrior/geoguessr-guide`) plus direct fetches for missing files; see `README.md`.
- Icons: Lucide (MIT) + authored SVG glyphs; fonts: Fontsource builds of Barlow Condensed (OFL), Overpass and Overpass Mono (OFL); map geometry: Natural Earth via `world-atlas` (public domain); country metadata: `world-countries`.
