import { levelInfo } from '../lib/levels.js';

/**
 * Per-tab field briefings, written for the active player level.
 * Beginner entries explain the object and the words; intermediate entries
 * explain how to sort countries; advanced entries explain regional reading.
 * `figure` names a beginner-guide illustration in atlas.manualImages.
 */
export const LEVEL_BRIEFS = {
  bollards: {
    beginner: {
      deck: 'A bollard is the short post at the edge of the road. Learn what one looks like first, then use its shape and reflector to name the country.',
      title: 'Start with the post at the roadside.',
      body: 'A bollard (also called a delineator or reflector post) is the short marker standing on the verge, mostly in Europe and the Commonwealth. You do not need every design at once: notice the outline first, then the colour, then where the reflector sits.',
      steps: [
        { label: 'Find it', text: 'Look at the edge of the road. A short post on the verge is a bollard; a tall pole carrying wires is a utility pole (see Poles).' },
        { label: 'Shape first', text: 'Is the top round, flat, pointed or paddle-shaped? The silhouette alone already narrows the region.' },
        { label: 'Reflector second', text: 'Note the reflector colour and where it sits: front, side, wrap-around band, or none. Red, white, amber and none all point to different countries.' },
      ],
      terms: [
        { term: 'Bollard', plain: 'The short post at the edge of the road that marks the verge.' },
        { term: 'Reflector', plain: 'The small coloured plastic or glass piece that shines back at headlights.' },
        { term: 'Verge', plain: 'The strip of grass or gravel between the road and the fence.' },
        { term: 'Delineator', plain: 'Another word for a bollard, used especially in the US and Australia.' },
      ],
      tip: 'The back of the post is a clue too: most are plain grey or black from behind, and some countries paint bands there.',
      figure: 'bollard',
    },
    intermediate: {
      deck: 'Country-level bollards: silhouettes, reflectors and band patterns. Sort by outline, then confirm with reflector side and colour.',
      title: 'Sort by outline, confirm by reflector.',
      body: 'At country level each bollard family has a signature: silhouette, body colour, and a reflector layout that stays the same across the country. Learn the dozen designs you meet most before chasing exceptions.',
      steps: [
        { label: 'Outline', text: 'Round top, flat top, wedge or paddle: match the post to a country family.' },
        { label: 'Reflector layout', text: 'Front reflector, side strip, wrap-around band or none. Colour and position settle lookalikes such as France and Poland.' },
        { label: 'Check the back', text: 'A plain grey back, a black stripe or stickers on the rear confirms the family.' },
      ],
      terms: [
        { term: 'Band', plain: 'A painted or reflective stripe around the post.' },
        { term: 'J6', plain: 'The classic French white bollard with a black band near the top.' },
        { term: 'Wedge', plain: 'A triangular, wedge-shaped post such as the Spanish and Portuguese designs.' },
        { term: 'Paddle', plain: 'A wide, flat, paddle-shaped post found in parts of the US and Australia.' },
      ],
      tip: 'The nuance lab further down has four lookalike pairs. Open one whenever two countries keep sharing the same silhouette.',
    },
    advanced: {
      deck: 'Deep bollard cuts: state, prefecture and city variants, rare reflectors and posts that almost look like a neighbouring country.',
      title: 'Read the exceptions.',
      body: 'Advanced bollards are regional: a state, prefecture or city swaps the reflector, the top or the band. Treat the national design as the baseline and ask what changed — top shape, reflector colour, band position or mount.',
      steps: [
        { label: 'Baseline first', text: 'Name the country design before you look for the regional twist; most rounds still use the national post.' },
        { label: 'Spot the delta', text: 'One altered detail — an orange reflector, a pointed cap, a black band — is usually the whole regional clue.' },
        { label: 'Match the variant', text: 'Check the panel for deep cuts: a handful of states, prefectures and cities field their own posts.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional, state or city variant that only shows at Advanced.' },
        { term: 'Top shape', plain: 'The cap or silhouette at the top of the post, often the regional differentiator.' },
        { term: 'Reflector side', plain: 'Which face carries the reflector; regions sometimes flip it.' },
      ],
      tip: 'If a post matches two countries, look at the mount and the back before you commit.',
    },
  },

  poles: {
    beginner: {
      deck: 'A utility pole carries electricity or telephone wires. Ignore the wires and look at the pole itself: what it is made of and what sits on top.',
      title: 'Look at the pole, not the wires.',
      body: 'Poles are the tall wooden, concrete or metal posts along the road that carry power and phone lines. Beginners only need three things: the material, the top, and any holes, steps or stickers.',
      steps: [
        { label: 'Material', text: 'Wood is common in North America, Scandinavia and Australia; concrete is everywhere in much of Europe and Asia; metal poles and lattice towers stand out.' },
        { label: 'The top', text: 'Look at the poletop: one crossbar, several crossbars, a single spike, or insulators shaped like little hats.' },
        { label: 'Extras', text: 'Climbing steps, holes, numbers, stickers or paint bands are country clues as well.' },
      ],
      terms: [
        { term: 'Utility pole', plain: 'The tall pole carrying electricity or telephone wires.' },
        { term: 'Poletop', plain: 'The very top of the pole: insulators, crossarms and caps.' },
        { term: 'Crossarm', plain: 'A horizontal bar on the pole that carries several wires.' },
        { term: 'Insulator', plain: 'The small glass or ceramic knob that holds a wire to the pole.' },
      ],
      tip: 'You do not need to know what the wires do. Only the pole’s material and outline matter for guessing.',
      figure: 'poles',
    },
    intermediate: {
      deck: 'Country-level poletops, materials and pole hardware. Filter the wall by trait, then compare neighbours side by side.',
      title: 'Material plus poletop equals country.',
      body: 'At country level, pole material and the top assembly are usually enough: concrete with a particular insulator pattern, wood with a certain crossarm, or a distinctive lamp arm. Stickers and numbers add regional detail later.',
      steps: [
        { label: 'Filter by material', text: 'Narrow the wall to wood, concrete or metal; most countries use one predominantly.' },
        { label: 'Check the top', text: 'Count the crossarms and look at the insulators: Brazil, Japan, India and Peru each have signature assemblies.' },
        { label: 'Use the compare tray', text: 'Open two or three poles together to see which detail actually differs.' },
      ],
      terms: [
        { term: 'Transformer', plain: 'The grey can mounted on a pole; its shape and colour can be region-specific.' },
        { term: 'Climbing steps', plain: 'Metal rungs or holes up the pole for line workers.' },
        { term: 'Lamp arm', plain: 'A street-lamp bracket mounted on a utility pole.' },
      ],
      tip: 'Wires cross borders, hardware does not — trust the pole, not the wire layout.',
    },
    advanced: {
      deck: 'Regional poletops, local lamp arms, stickers and street-light designs that pin down states, prefectures and cities.',
      title: 'Go regional on the pole.',
      body: 'Deep pole cuts are about local hardware: a transformer colour, a lamp shape, a bracket or a sticker. These often appear in only one state, prefecture or city, so scan the whole pole from the ground up.',
      steps: [
        { label: 'Sweep the pole', text: 'Base, mid-section, lamp arm and top: a regional variant can sit anywhere on it.' },
        { label: 'Keep the fittings', text: 'Transformers, lamp heads, brackets and steps carry the region; the wires do not.' },
        { label: 'Confirm with furniture', text: 'Poles pair with local street lamps and kerbs, which live in Roadcraft.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional, state or city variant shown at Advanced.' },
        { term: 'Top lights', plain: 'Street lamps mounted on top of the pole rather than on its side.' },
        { term: 'Lamp arm', plain: 'The bracket that holds a street lamp on a utility pole.' },
      ],
      tip: 'One local detail — a sticker, a lamp shape — can be enough at Advanced; use other clues only to confirm.',
    },
  },

  signage: {
    beginner: {
      deck: 'Start with the signs you already recognise: stop signs, give-way signs and the words on signs. Open a sign type, look at real photos and learn the handful that appear in every game.',
      title: 'Start with the signs you already know.',
      body: 'There are 13 sign types on this page. As a beginner, two shapes matter most: stop signs (the red octagon) and yield or give-way signs (the inverted triangle) — plus the starter word and licence-plate clues that come up in the starter cut. Every other sign type opens at Intermediate.',
      steps: [
        { label: 'Read the stop sign', text: 'The word is the giveaway: STOP in many countries, ALTO in Mexico and Central America, PARE in South America and the Caribbean, ARRÊT in Québec, DUR in Turkey, BERHENTI in Malaysia.' },
        { label: 'Then give way', text: 'YIELD in the US and Ireland, GIVE WAY in the UK, and text-colour differences between neighbours such as Australia and New Zealand.' },
        { label: 'Use the photo wall', text: 'Every sign-type page ends with every photo GeoHints has for that type — flick through it to see the same sign across countries.' },
      ],
      terms: [
        { term: 'Stop sign', plain: 'The red octagon with the country’s word for stop.' },
        { term: 'Yield / give way', plain: 'The inverted triangle telling traffic to give way.' },
        { term: 'Chevron', plain: 'The arrow panel placed on a sharp bend.' },
        { term: 'Road numbering', plain: 'The letters and numbers on route signs that name a road.' },
        { term: 'Licence plate', plain: 'The plate on the front or back of a car; colour and shape are a clue too.' },
      ],
      tip: 'At Beginner the signage shelf is stop and yield signs plus starter word and plate clues. Switch Player level in the header when you want every sign type.',
      figure: 'signs',
    },
    intermediate: {
      deck: 'Sign types, road numbering, traffic lights, street signs and plates: compare colours, borders and lettering country by country.',
      title: 'Compare the shape, then the detail.',
      body: 'At Intermediate the whole signage shelf is open: 13 sign types, road numbering, traffic lights, bus stops, plates and the words on signs. Pick a type that keeps appearing in your rounds and learn the differences between neighbouring countries first.',
      steps: [
        { label: 'Shape and colour', text: 'Warning triangles with white or yellow fill, blue or green direction signs, town-entry signs: colour is the first cut.' },
        { label: 'Borders and fonts', text: 'Border colour and thickness, font and text colour split countries that share the same sign.' },
        { label: 'Numbers and plates', text: 'Road numbering and plates both work as country and region codes once you know the pattern.' },
      ],
      terms: [
        { term: 'Route shield', plain: 'The badge or shape that carries a road number.' },
        { term: 'Town-entry sign', plain: 'The sign marking the start of a built-up area.' },
        { term: 'First-digit system', plain: 'Road numbering where the first digit tells you the region.' },
      ],
      tip: 'Open the GeoHints wall under any sign type to flip through every country’s version of the same sign.',
    },
    advanced: {
      deck: 'Regional signs: local road numbering, city street signs, sign backs, bilingual scripts and the odd exceptions that pinpoint an area.',
      title: 'Regional signs, shields and scripts.',
      body: 'At Advanced, signage becomes region-guessing: road-number prefixes that exist in one state or province, city-specific street signs, sign backs and bilingual notices. Use the map on each subpage to find countries with deep cuts, then compare shields and backs.',
      steps: [
        { label: 'Decode the numbers', text: 'First digits, letter prefixes and shield shapes often narrow a country to a state or province.' },
        { label: 'Read the back', text: 'Sign backs, mounts, stickers and reflectors are regional and rarely copied by neighbours.' },
        { label: 'Watch the script', text: 'Regional bilingual signs — Welsh, Sorbian, Basque, Sámi, Tatar and more — point at a specific area.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional sign clue that only appears at Advanced.' },
        { term: 'Shield', plain: 'The shape that carries a route number, such as a US interstate or state shield.' },
        { term: 'Sign back', plain: 'The unpainted rear of a sign, often region-specific.' },
      ],
      tip: 'The GeoHints sign walls do not change with level: the full photo library sits below the map on every type page.',
    },
  },

  roadcraft: {
    beginner: {
      deck: 'What the road itself tells you: which side cars drive on and what colour the centre line is. No reading required.',
      title: 'Read the road before the signs.',
      body: 'Roadcraft means the road surface itself. Two checks take seconds: which side the traffic drives on, and whether the centre line is yellow or white. Guardrails and street furniture join at Intermediate.',
      steps: [
        { label: 'Driving side', text: 'Left-hand traffic is a short list: Britain and Ireland, Japan, Australia, New Zealand, India, much of southern and eastern Africa. Most of the world drives on the right.' },
        { label: 'Line colour', text: 'Yellow centre lines: the Americas, Japan, South Korea, Norway and others. White centre lines: most of Europe, Oceania and much of Africa and Asia.' },
        { label: 'Double or single', text: 'Two lines, one line, dashed or solid — the pattern narrows countries further once you know the colour.' },
      ],
      terms: [
        { term: 'Driving side', plain: 'Whether traffic runs on the left or the right of the road.' },
        { term: 'Centre line', plain: 'The line dividing opposite directions of traffic.' },
        { term: 'Edge line', plain: 'The line marking the outer edge of the road.' },
        { term: 'Dash pattern', plain: 'The length and spacing of the broken centre or edge lines.' },
      ],
      tip: 'If you cannot see a moving car, look at parked cars or sign backs to work out which way traffic flows.',
      figure: 'roadlines',
    },
    intermediate: {
      deck: 'Country-level road paint, driving side, guardrail types and street furniture: lamps, hydrants, kerbs and walls.',
      title: 'Paint, barriers and furniture by country.',
      body: 'At Intermediate the whole Roadcraft tab fills out: driving side, dash and edge-line styles, guardrail families and street furniture. Start with the most reliable — paint and guardrails are set by national standards.',
      steps: [
        { label: 'Centre and edge lines', text: 'Single or double, solid or dashed, and the edge colour (white, yellow or none) separate countries fast; dash length narrows regions.' },
        { label: 'Guardrail family', text: 'Rounded or square, the shape of the end cap, and reflector colour.' },
        { label: 'Street furniture', text: 'Lamps, hydrants, kerbs, water tanks and fences are city and regional clues — useful at Advanced too.' },
      ],
      terms: [
        { term: 'Edge line', plain: 'The line marking the outer edge of the road.' },
        { term: 'Dash pattern', plain: 'The length and spacing of the broken centre or edge lines.' },
        { term: 'A-type / B-type', plain: 'Rounded or square-profile guardrail shapes.' },
        { term: 'Kerb', plain: 'The raised or painted edge between road and pavement.' },
      ],
      tip: 'Use the subnav to switch between driving side and road lines, guardrails, and street furniture.',
    },
    advanced: {
      deck: 'State and regional road paint, local guardrail quirks, painted kerbs and city lamp designs.',
      title: 'Regional paint and local furniture.',
      body: 'Deep Roadcraft cuts are region-guessing clues: a state-specific rumble strip, a regional dash pattern, a city’s street lamps or a province’s kerb paint. Cars and lamp posts travel, so confirm a regional clue with paint or a barrier.',
      steps: [
        { label: 'Trust paint first', text: 'Road markings are maintained locally and change at borders: check dash spacing and edge lines.' },
        { label: 'Then guardrails', text: 'Deep guardrail clues often hinge on the end piece, bolt patterns or reflector placement.' },
        { label: 'Lights and furniture', text: 'Lamp-post shapes and stickers are city or regional; use them when paint is worn or hidden.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional road or street-furniture clue shown at Advanced.' },
        { term: 'Rumble strip', plain: 'The grooved strip cut into the road edge or centre line.' },
        { term: 'Hectometre marker', plain: 'A small roadside marker with distance numbers, often regional in design.' },
      ],
      tip: 'A regional lamp-post design is easy to over-trust — confirm it with paint or a guardrail before committing.',
    },
  },

  ground: {
    beginner: {
      deck: 'When there is no sign in sight, look at the land: mountains or flat fields, trees or palms, and how houses are built.',
      title: 'What the land and rooftops say.',
      body: 'Ground clues are the scenery and buildings around the road. As a beginner, stick to big signals: is it tropical, desert or cold? Are the roofs flat or pointed? A palm, snow or red soil already narrows a continent.',
      steps: [
        { label: 'Landscape', text: 'Flat, hilly, mountain or coast; dry or lush. The horizon and the colour of the soil matter.' },
        { label: 'Vegetation', text: 'Palms, eucalyptus, pines, cacti or banana plants: each points to a region.' },
        { label: 'Architecture', text: 'Roof shape and material, balconies, brick or timber, and how houses sit on the street.' },
      ],
      terms: [
        { term: 'Landscape', plain: 'The shape of the land: mountains, plains, desert or coastline.' },
        { term: 'Vegetation', plain: 'The plants around you — trees, crops and grass.' },
        { term: 'Architecture', plain: 'The styles and materials of buildings and roofs.' },
        { term: 'Soil', plain: 'The colour of the ground: red, dark volcanic, sandy or pale.' },
      ],
      tip: 'Ground clues are weak alone and strong together. Combine a plant, a roof and the horizon before you guess.',
      figure: 'landscape',
    },
    intermediate: {
      deck: 'Country-level landscapes, rooftops and plants: desert, savanna, tropics, mountains, timber or concrete.',
      title: 'Combine land, roof and plant.',
      body: 'At Intermediate you can use ground clues at country level: the trees, roofs and terrain that repeat together. Read them as a trio — vegetation, architecture, landscape — and only then reach for a country.',
      steps: [
        { label: 'Biome first', text: 'Rainforest, savanna, Mediterranean, steppe, boreal or desert narrows to a band of countries.' },
        { label: 'Roofs and buildings', text: 'Tiled or metal roofs, brick or timber, balconies and shutters are country-level architecture.' },
        { label: 'Check soil and verges', text: 'Red soil, volcanic rock, pale sand or grass edges confirm the biome.' },
      ],
      terms: [
        { term: 'Savanna', plain: 'Tropical grassland with scattered trees.' },
        { term: 'Boreal', plain: 'The northern forest belt of pines and spruces.' },
        { term: 'Steppe', plain: 'Dry, flat grassland with few trees.' },
        { term: 'Tiled roof', plain: 'Clay or ceramic roof tiles, common around the Mediterranean and Latin America.' },
      ],
      tip: 'When ground and a road clue disagree, trust the road clue first.',
    },
    advanced: {
      deck: 'Regional ground cuts: which side of a mountain range, which soil, which regional roof or crop pinpoints the area.',
      title: 'Narrow the biome to a region.',
      body: 'At Advanced you region-guess with terrain and local building styles: a specific mountain shape, a regional roof, a crop grown in one valley. Read texture and colour, not just the category.',
      steps: [
        { label: 'Skyline and rock', text: 'Flat-topped mesas, snow-capped cones, red rock or limestone hills often mark one region.' },
        { label: 'Regional building details', text: 'A shutter colour, roof pitch or type of brick can be regional rather than national.' },
        { label: 'Crops and soil', text: 'Vineyards, tea, coffee, rice and olive groves follow climate and tradition, not borders.' },
      ],
      terms: [
        { term: 'Karst', plain: 'Steep limestone hills, often with caves and sinkholes.' },
        { term: 'Mesa', plain: 'A flat-topped mountain or plateau.' },
        { term: 'Deep cut', plain: 'A regional ground clue that only appears at Advanced.' },
      ],
      tip: 'Filter by country on the map first, then let the mosaic show you what changes inside it.',
    },
  },

  camera: {
    beginner: {
      deck: 'Before looking at the place, look at the camera: blurry or sharp, grey or vivid, a halo in the sky or not. Three generations cover most rounds.',
      title: 'What generation is the camera?',
      body: 'Street View images were taken by generations of cameras. Gen 2 is soft with a big halo in the sky; Gen 3 is sharper but grey and dull; Gen 4 is crisp and vivid. The classic Lowcam clue (often Switzerland) also appears in the starter cut.',
      steps: [
        { label: 'Sky and colour', text: 'A bright halo and heavy blur means Gen 2; flat grey colours mean Gen 3; saturated and sharp means Gen 4.' },
        { label: 'Look for the car', text: 'Part of the Street View car, roof rack, antenna or mirror in frame is called car meta.' },
        { label: 'Special coverage', text: 'Lowcam sits lower than usual; Smallcam is smaller and newer; trekkers and tripods are unofficial coverage.' },
      ],
      terms: [
        { term: 'Gen 2 / 3 / 4', plain: 'The three main camera generations: blurry, grey, then vivid.' },
        { term: 'Smallcam', plain: 'A smaller camera with Gen 4 quality and a compact circular blur.' },
        { term: 'Lowcam', plain: 'A camera mounted low on the car, often for privacy.' },
        { term: 'Car meta', plain: 'Identifying a country from the Street View car itself.' },
        { term: 'Trekker', plain: 'A backpack camera used on paths and in unusual places.' },
      ],
      tip: 'At Beginner you see the basic camera generations plus the classic Lowcam clue. Switch level to add Smallcam, car meta, follow cars and trekker coverage.',
      figure: 'cameraGens',
    },
    intermediate: {
      deck: 'Camera generations, colour and car meta at country level: Gen 2, Gen 3, Gen 4, Smallcam, Lowcam and the Street View cars.',
      title: 'Camera and car by country.',
      body: 'At Intermediate, camera clues become country-level: which generation dominates, whether coverage is old or new, and which car is visible. Combine camera with landscape or road clues — camera usually confirms rather than leads.',
      steps: [
        { label: 'Generation and colour', text: 'Gen 2 is soft with purple edges and sun halos; Gen 3 is grey and mid-sharp; Gen 4 is crisp and saturated.' },
        { label: 'Smallcam vs Lowcam', text: 'Smallcam has a stubbier mount and smaller blur; Lowcam really sits lower, with no extra blur.' },
        { label: 'Car meta', text: 'Roof rack, snorkel, antenna, mirrors or a follow car often identify a country on sight.' },
      ],
      terms: [
        { term: 'Car meta', plain: 'Clues from the Google car, follow car or visible vehicle parts.' },
        { term: 'Follow car', plain: 'A second vehicle that trails the Street View car in some countries.' },
        { term: 'Snorkel', plain: 'The raised air intake on a 4x4 seen in some African and Australian coverage.' },
        { term: 'Gen 1', plain: 'The oldest, low-resolution coverage, found in a few places such as the US.' },
      ],
      tip: 'Use the camera-generation key above the grid if you want to walk through the generations step by step.',
    },
    advanced: {
      deck: 'Deep camera and coverage cuts: camera swaps inside a country, rare cars, Smallcam variants, unofficial trekkers and seasonal coverage.',
      title: 'Coverage quirks and regional cars.',
      body: 'At Advanced the camera gives regional hints: a country with a mix of generations, one city with snow or autumn coverage, or a rare car only in national parks. Use those as regional tie-breakers, never as the first clue.',
      steps: [
        { label: 'Check for rare coverage', text: 'Trekker, tripod, Ari and photospheres usually mean a landmark, park or island.' },
        { label: 'Cars and follow cars', text: 'Rare Google vehicles, special paint, mirrors and roof racks can split regions within a country.' },
        { label: 'Season and light', text: 'Snow, dry-season haze, low winter sun and autumn colour record when the image was taken.' },
      ],
      terms: [
        { term: 'Unofficial coverage', plain: 'Trekkers, tripods and photospheres outside the standard Street View fleet.' },
        { term: 'Deep cut', plain: 'A regional camera or coverage clue shown at Advanced.' },
        { term: 'Season', plain: 'When imagery was captured, visible through snow, dry grass or autumn leaves.' },
      ],
      tip: 'One unusual camera can save a round, but check it against the country list before committing.',
    },
  },

  quiz: {
    beginner: {
      deck: 'One photo, four countries. At Beginner every question uses only starter clues, so start with General meta or drill signs, camera generations and bollards.',
      title: 'Learn by answering, not by guessing.',
      body: 'Pick one category or keep General meta on. Read the question, look at the photo and choose one of four countries. The reveal shows the full tip and the country — read why before moving on.',
      steps: [
        { label: 'Start with General meta', text: 'It mixes the simplest clue types so no single family takes over.' },
        { label: 'Name the clue first', text: 'Say what you saw in your head: stop sign, blurry camera, white bollard with a black band.' },
        { label: 'Read the reveal', text: 'The answer card shows the original tell and links to the tab where you can study it.' },
      ],
      terms: [
        { term: 'Category', plain: 'A single clue type, like Road signs, or General meta for a mix.' },
        { term: 'Streak', plain: 'How many correct answers you have in a row.' },
        { term: 'Reveal', plain: 'The answer step that shows the country and the explanation.' },
      ],
      tip: 'Wrong answers cost nothing here. Pick the country you think it is, even when you are unsure.',
    },
    intermediate: {
      deck: 'Country-level quiz across every family. Drill one meta type per session, or let General meta mix bollards, poles, signs, plates, roadcraft, ground and camera.',
      title: 'Drill one family at a time.',
      body: 'Intermediate quizzes draw on every country-level clue. Use single categories to fix a weak spot — sign types, plate colours, road-line colours, camera generations — then General meta to practise switching families within one round.',
      steps: [
        { label: 'Single family', text: 'Pick the category you keep missing. Ten questions in a row is usually enough to see the pattern.' },
        { label: 'Then General', text: 'Mix families so you learn which clue to trust first.' },
        { label: 'Study the reveal', text: 'Every answer links to the tab where the clue lives. Open it whenever you were guessing.' },
      ],
      terms: [
        { term: 'General meta', plain: 'Questions mixed across every clue family.' },
        { term: 'Clue family', plain: 'One tab of the atlas: bollards, poles, signage, roadcraft, ground or camera.' },
        { term: 'Pool', plain: 'The set of questions your player level unlocks.' },
      ],
      tip: 'You can switch Player level in the header at any time — the quiz pool follows it.',
    },
    advanced: {
      deck: 'Deep-cut quiz: regional bollards, local road paint, city signs and camera quirks. General meta leads with Advanced clues.',
      title: 'Test the deep cuts.',
      body: 'At Advanced the quiz draws on every clue and puts deep regional cuts first. Use one category at a time to test regional knowledge, then General meta to practise switching between regional clues and national fallbacks.',
      steps: [
        { label: 'Expect fewer giveaways', text: 'Deep cuts name states, cities, provinces and rare coverage. The country is still the answer here; use the region detail to get there faster.' },
        { label: 'Use the tag', text: 'A Deep cut badge means the clue names a region, city or rare coverage detail.' },
        { label: 'Revisit the tab', text: 'Each reveal links back to the source tab. Open the deep items you missed and read the panel notes.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional clue shown only at Advanced.' },
        { term: 'Region-guess', plain: 'Choosing a spot inside a country rather than just the country.' },
        { term: 'General meta', plain: 'Mixed families, with deep cuts leading.' },
      ],
      tip: 'If a deep-cut question stumps you, narrow by country first — most deep clues are regional refinements of a national tell.',
    },
  },

  atlas: {
    beginner: {
      deck: 'Every Plonk It country guide on one map. Click a country to see every starter clue it has in this cut, grouped by clue type — or search for a flag and a name.',
      title: 'Meet the countries one at a time.',
      body: 'The Atlas keeps all 136 location guides in one place. At Beginner each country sheet lists the guide’s starter clues, grouped by clue type, so you can meet a country before reading a whole guide.',
      steps: [
        { label: 'Search or click', text: 'Click a country on the map or use the search box. The directory below sorts by name, code or continent.' },
        { label: 'Read the starter clues', text: 'Each sheet lists the clues in your cut under Bollards, Road signs, Plates, Roadcraft, Ground and Camera.' },
        { label: 'Open the full guide', text: 'The source link opens Plonk It’s original page when you want every region and exception.' },
      ],
      terms: [
        { term: 'Guide', plain: 'Plonk It’s page for one country or territory.' },
        { term: 'Starter clue', plain: 'A clue in the Beginner cut, listed on the country sheet.' },
        { term: 'Code', plain: 'The two-letter country code shown beside the country name.' },
      ],
      tip: 'Start with big countries you meet often — the US, Canada, Brazil, Russia, Australia, France — then fill in their neighbours.',
    },
    intermediate: {
      deck: 'All 136 guides, searchable and sorted. Each sheet lists the country-level clues in your Intermediate cut, grouped by clue type.',
      title: 'Country sheets as a checklist.',
      body: 'Use the Atlas as a revision list: open a country you keep missing, read its clues grouped by clue family, then open any clue for the full tell. Filters and sorting help you focus on one continent or code.',
      steps: [
        { label: 'Find the country', text: 'Use search, continent chips or the sort toggle in the directory.' },
        { label: 'Check the sheet', text: 'Each sheet lists every clue for that country in your cut, grouped by clue family with counts.' },
        { label: 'Open a clue', text: 'Tap any clue to open its photo, full tip and map locator — study the family that keeps catching you out.' },
      ],
      terms: [
        { term: 'Clue sheet', plain: 'The list of clues for one country inside your level cut.' },
        { term: 'Location guide', plain: 'A guide to a country or territory, as opposed to a library page.' },
        { term: 'Library page', plain: 'A non-country guide such as maps or spillover countries.' },
      ],
      tip: 'If a country has no clues in your cut, the sheet says so — switch level in the header or open the Plonk It guide for its full list.',
    },
    advanced: {
      deck: 'Country sheets listing every clue in the deep library: state, province, city and coverage cuts, badged and sorted first.',
      title: 'Country first, then region.',
      body: 'At Advanced each country sheet lists every clue in the library for that guide — national and regional — with deep cuts badged and sorted first. Check the sheet to see whether a deep clue is national or regional before you bet on it.',
      steps: [
        { label: 'Scan the deep cuts', text: 'Deep clues are badged and listed first inside each clue family.' },
        { label: 'Compare neighbours', text: 'Open two neighbouring countries to see whether the deep clue crosses the border.' },
        { label: 'Follow the source', text: 'The Plonk It link opens the full guide with every region, city and exception.' },
      ],
      terms: [
        { term: 'Deep cut', plain: 'A regional, state, city or coverage clue badged and sorted first at Advanced.' },
        { term: 'Spillover', plain: 'A border area where one country’s roads or signs appear in another.' },
        { term: 'Clue sheet', plain: 'Every clue for one country in your current level cut, grouped by tab.' },
      ],
      tip: 'When a deep cut looks familiar, compare it with the national clue in the same family — the difference is usually one detail.',
    },
  },

  geohints: {
    beginner: {
      deck: 'The full GeoHints meta library in one place: flags, licence plates, signs, traffic lights, house numbers and more, with photos stored locally.',
      title: 'The reference shelf behind every clue.',
      body: 'GeoHints collects hundreds of small reference sheets: flags, plates, currencies, phone numbers, post boxes, signs and many more. As a beginner, start with the sheets that match the starter tabs: flags, licence plates, signs and traffic lights.',
      steps: [
        { label: 'Deep dives vs libraries', text: 'Eleven cards jump to Meta Atlas deep dives built from Plonk It. Fifteen open local copies of scraped GeoHints sheets with search and photos.' },
        { label: 'Search and filter', text: 'Inside a library, use the search box and group chips to jump to a country or continent.' },
        { label: 'Start with the basics', text: 'Flags, licence plates and traffic lights are the quickest wins for new players.' },
      ],
      terms: [
        { term: 'GeoHints', plain: 'A community reference site for GeoGuessr metas.' },
        { term: 'Library', plain: 'A scraped GeoHints sheet stored locally on this site.' },
        { term: 'Deep dive', plain: 'A Meta Atlas preview page that links into our own field tabs.' },
      ],
      tip: 'GeoHints sheets do not follow Player level — everything is open at every level. It is the field tabs that change.',
    },
    intermediate: {
      deck: '26 GeoHints sections, from flags and plates to companies, domains and phone numbers. Search any library and open the matching deep dive.',
      title: 'Look up a country in seconds.',
      body: 'Use GeoHints like a reference desk during rounds or study. When a clue does not match a meta family, look it up here: company brands, house numbers, post boxes, phone codes, currencies and street suffixes.',
      steps: [
        { label: 'Pick the sheet', text: 'Library cards open on paper with search, continent chips and entry cards; the stats show how many entries are inside.' },
        { label: 'Use the local images', text: 'Every entry image is stored locally, so it opens instantly and works offline.' },
        { label: 'Deep dives cover the rest', text: 'Eleven Meta Atlas deep dives summarise our own tabs for bollards, poles, signs, plates, lines, camera and countries.' },
      ],
      terms: [
        { term: 'Entry', plain: 'One item in a sheet: a flag, brand, post box or phone code.' },
        { term: 'Subcategory', plain: 'An extra sheet inside a section, such as Beer, Gas Stations and Post under Companies.' },
        { term: 'Deep dive', plain: 'A Meta Atlas preview page that links into our own field tabs.' },
      ],
      tip: 'Search by country name first; the group chips are faster than scrolling through long sheets.',
    },
    advanced: {
      deck: 'The full reference apparatus: companies, domains, currency, phone codes, house numbers, post boxes, snow, rifts and sidewalk details.',
      title: 'Reference sheets for the last clues.',
      body: 'Advanced players use GeoHints for the odd clues that are hard to classify: a local brand, a domain on a van, a post-box style or a sidewalk pattern. These sheets are raw reference — combine them with the deep cuts in the main tabs.',
      steps: [
        { label: 'Brands and businesses', text: 'The Companies subcategories — Beer, Gas Stations, Post — cover logos and chains by country.' },
        { label: 'Numeric clues', text: 'Dialling codes, web domains, currencies and plates give extra hints when signs are blurred.' },
        { label: 'Small objects', text: 'Post boxes, house numbers, rifts and sidewalk patterns each have their own sheet.' },
      ],
      terms: [
        { term: 'Domain', plain: 'The country-code web suffix on vans and shopfronts.' },
        { term: 'Dialling code', plain: 'The international phone prefix listed per country, like +33 or +81.' },
        { term: 'Rift', plain: 'A stitching seam in Street View coverage.' },
      ],
      tip: 'Sheets stay open at every level — keep them as lookups while you drill deep cuts in the field tabs.',
    },
  },
};

/** Returns the field briefing for a tab at a level, falling back to Intermediate. */
export function briefFor(tabId, level) {
  const set = LEVEL_BRIEFS[tabId];
  if (!set) return null;
  const id = levelInfo(level).id;
  return set[id] || set.intermediate;
}
