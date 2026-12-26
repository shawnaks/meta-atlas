# Meta Atlas

## What it is
A local-first, interactive field atlas of GeoGuessr metas for players from beginner to advanced. It re-cuts the Plonk It country guides by clue family, adds a player-level lens, a cross-meta quiz, dichotomous key trees, sign-type and licence-plate visual systems, highway/road numbering, traffic lights, bus stops, street furniture, and a complete 26-section GeoHints library.

## Audience
GeoGuessr players learning to recognise countries and regions from the clues in front of them. The header **Player level** dropdown switches the whole site between New / Beginner (starter clues only), Intermediate (country-level metas) and Advanced (everything, with deep region-guessing cuts sorted first and badged).

## Audience and level guidance
The **Player level** dropdown changes more than the clue count. Every content section opens with a level-specific field briefing and a matching chapter deck: Beginner briefings explain the object from first principles (what a bollard, poletop or chevron is), show a labelled beginner-guide illustration, give three "what to look for" steps and define the key words; Intermediate briefings explain how to sort countries with the clue; Advanced briefings explain regional exceptions and deep-cut terms. The Field Manual glossary defines the field objects as well as community slang. Basecamp, the quiz, the Country Atlas and the Field Manual already carried level-specific guidance and continue to follow the same level.

## Surfaces
Single-page React app with hash routing and eleven tabs: Basecamp, Bollards, Poles, Signage, Roadcraft, Ground Truth, Camera & Coverage, Quiz, Country Atlas, GeoHints, Field Manual. Deep links include `#signage/plates`, `#signage/signs/crossings`, `#signage/signs/road-numbers`, `#signage/signs/traffic-lights`, `#roadcraft/guardrails`, `#roadcraft/furniture`, `#roadcraft/left`, `#camera/car`, `#ground/architecture`, `#geohints/flags` and `#atlas/japan`.

Signage gives every road-sign type its own subpage (13 types, including highway / road numbering, traffic lights and bus & tram stops) with a map that opens zoomed to the first tell and zooms to whatever country's clue you pick; the pins are photographs of the actual sign, alongside a specimen panel and searchable gallery, plus a photo wall of every image GeoHints holds for that type and country (7,428 photos across 18 GeoHints sign sheets; stop signs alone = 352 photos from 122 countries). The clue drawer's locator map, the Bollards map, and the Poles, Roadcraft, Ground and Country Atlas maps all zoom to fit the country a tell refers to instead of showing a dot on a whole-world map; reset returns to the world view. The plates shelf pairs a picture-led licence-plate key with a wall of all 299 GeoHints plate cards grouped into visual families. Roadcraft includes Guardrails (89 clues) and Street furniture (151 clues: street lamps, fire hydrants, kerbs, water tanks, satellite dishes, mailboxes, fences and rock walls) subsections built on the same photo-pin map.

## Country focus
The header **Country** dropdown (All countries + 136 guides grouped by continent, persisted in `localStorage`) turns every field tab into a one-country cut of Meta Atlas and shows an orange focus bar with a Show all countries button. Basecamp tiles/counts/hero swap to that country; Bollards, Poles, Signage, Roadcraft, Ground and Camera pools, maps, stats and side filters all follow it; the quiz pauses while a single country is focused; the Country Atlas shows only that guide and adds a Focus on {country} button when unfocused; GeoHints cuts its sheets and deep-dive counts by matching country names (with aliases). Countries with no clues at the current level show explicit empty states.

## Content sources
- **Plonk It** (plonkit.net) public country guides and Beginner's Guide: text, tips and photographs. Sign, guardrail and street-furniture coverage keeps every candidate clue rather than a per-country cap, including highway-numbering systems such as Eswatini's MR roads, Japan's prefecture shields, the US state highway shields and national road-numbering rules across Europe.
- **GeoHints** (geohints.com): section entries, text and imagery for the 26-section library (Companies, Currencies, Domains, Flags, Follow Cars, Google Vehicles, House Numbers, Licence Plates, Phone Numbers, Post Boxes, Rifts, Sidewalks, Snow, Street Suffix, Traffic Lights, Years and more), including the 17 sign subpage galleries.

Rights remain with the original contributors. This is an independent study companion, not affiliated with Plonk It, GeoHints or GeoGuessr. Check with both sites before broad public reuse.
