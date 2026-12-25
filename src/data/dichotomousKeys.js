/**
 * Interactive dichotomous keys for the Bollards, Signage (licence plates) and
 * Camera tabs. Each key is a small decision tree: question nodes with lettered
 * options, ending in a result leaf with tells and an optional cross-link.
 */
export const DICHOTOMOUS_KEYS = {
  plates: {
    id: 'plates',
    kicker: 'Dichotomous key',
    title: 'Which licence plate is it?',
    intro:
      'Work down the couplets. Each choice narrows the plate by shape, colour and strips — blur hides letters long before it hides colour.',
    start: 'root',
    nodes: {
      root: {
        question: 'Is the plate dark (black or very dark) with light lettering?',
        hint: 'Squint at the overall tone first: blur turns lettering into a pale block, not a readable word.',
        options: [
          { key: 'a', label: 'Yes — a dark plate with light text', next: 'dark' },
          { key: 'b', label: 'No — light or brightly coloured plate', next: 'shape' },
        ],
      },
      dark: {
        result: {
          title: 'Dark plates',
          code: 'Black with white text',
          summary: 'A black plate with white or light text narrows to a small set of countries — check the shape and the number of pale blocks.',
          points: [
            'Macau — black with white text; can be long or square.',
            'Malaysia — black with two white sections that stay visible through the blur.',
            'Singapore — black with white text; British-style white/yellow plates turn up occasionally too.',
            'Indonesia — black with three white sections, usually.',
            'Tunisia — black with white text; military plates carry a small flag.',
          ],
        },
      },
      shape: {
        question: 'What shape is the plate?',
        hint: 'Long and wide is the European / Mercosur look; short and squarer is the Americas, Asia and Oceania default.',
        options: [
          { key: 'a', label: 'Long, wide rectangle (European style)', next: 'long' },
          { key: 'b', label: 'Short, squarer rectangle (Americas / Asia / Oceania style)', next: 'short' },
        ],
      },
      long: {
        question: 'Do you see any blue strips on the plate?',
        hint: 'The EU strip sits at the left edge; a few countries also put a strip on the right, or on both sides.',
        options: [
          { key: 'a', label: 'One blue strip on the left edge', next: 'long_strip' },
          { key: 'b', label: 'Blue strips on both sides', next: 'italy_france' },
          { key: 'c', label: 'No blue strip at all', next: 'long_nostrip' },
        ],
      },
      italy_france: {
        result: {
          title: 'Italy or France',
          code: 'IT / FR',
          summary: 'Blue strips on both sides of a long white plate is unusual: Italy and modern French plates both do it.',
          points: [
            'Italy — blue strips on both sides, with the country code on the right strip.',
            'France — modern plates also have blue strips on both sides; the right strip is a narrower region logo.',
          ],
          link: { href: '#atlas/france', label: 'France in the Atlas' },
        },
      },
      long_strip: {
        question: 'With one blue strip on the left, what stands out most?',
        options: [
          { key: 'a', label: 'The whole plate is yellow', next: 'nl_lu' },
          { key: 'b', label: 'White plate with red lettering', next: 'belgium' },
          { key: 'c', label: 'White plate with a yellow strip on the right edge', next: 'portugal' },
          { key: 'd', label: 'Plain white plate, nothing else obvious', next: 'eu_plain' },
        ],
      },
      nl_lu: {
        result: {
          title: 'Netherlands or Luxembourg',
          code: 'NL / LU',
          summary: 'Long yellow plates with a blue strip on the left edge.',
          points: [
            'Netherlands — long yellow plates with the standard EU blue strip; very common.',
            'Luxembourg — also long yellow with a blue strip, but a small country: expect plenty of French and Belgian cars around.',
          ],
          link: { href: '#atlas/netherlands', label: 'Netherlands in the Atlas' },
        },
      },
      belgium: {
        result: {
          title: 'Belgium',
          code: 'BE',
          summary: 'Belgian plates use red lettering — visible as a red cast even when the characters blur.',
          points: ['Long white plate with red text.', 'White front and back; no yellow rear like the UK.'],
          link: { href: '#atlas/belgium', label: 'Belgium in the Atlas' },
        },
      },
      portugal: {
        result: {
          title: 'Portugal',
          code: 'PT',
          summary: 'Long white plate with a blue strip on the left and a yellow strip on the right edge.',
          points: [
            'The yellow strip sits on the right-hand side — unique in Europe.',
            'Older plates can carry a white-on-blue strip near the right instead.',
          ],
          link: { href: '#atlas/portugal', label: 'Portugal in the Atlas' },
        },
      },
      eu_plain: {
        result: {
          title: 'Most of Europe',
          code: 'EU default',
          summary: 'A plain long white plate with one blue strip is the default across most of Europe — use the country code, stickers or font to go further.',
          points: [
            'Common examples: Germany, Poland, Sweden, Denmark, Finland, Austria, Spain, Ireland, Greece and the Baltics.',
            'France, Italy, Portugal, Belgium, the Netherlands and Luxembourg have their own branches in this key.',
            'Blurred beyond help? Check country stickers, front/rear plate sizes, or the cars around it.',
          ],
          link: { href: '#atlas', label: 'Open the Country Atlas' },
        },
      },
      long_nostrip: {
        question: 'Long plate with no blue strip — which description fits?',
        options: [
          { key: 'a', label: 'Fully white plate with black text', next: 'white_plain' },
          { key: 'b', label: 'White front plate, yellow rear plate', next: 'uk_crown' },
          { key: 'c', label: 'Something else (green band, unusual colour…)', next: 'other_long' },
        ],
      },
      white_plain: {
        result: {
          title: 'Switzerland, Russia or Iceland',
          code: 'CH / RU / IS',
          summary: 'Long plates that are fully white with no EU strip mostly come from these three.',
          points: [
            'Switzerland — fully white, no blue strip, and a small coat of arms on the plate.',
            'Russia — fully white with plain black text and no coat of arms.',
            'Iceland — fully white with blue lettering, so the plate looks pale blue through the blur.',
          ],
          link: { href: '#atlas/switzerland', label: 'Switzerland in the Atlas' },
        },
      },
      uk_crown: {
        result: {
          title: 'United Kingdom & Crown dependencies',
          code: 'UK',
          summary: 'White front plate, yellow rear plate, long shape — with or without a blue strip.',
          points: [
            'United Kingdom — white front, yellow rear; many plates have no blue strip at all.',
            'The same model also appears on Gibraltar, Jersey, Guernsey and the Isle of Man, each with its own details.',
          ],
          link: { href: '#atlas/united-kingdom', label: 'UK in the Atlas' },
        },
      },
      other_long: {
        result: {
          title: 'Unusual long plates',
          code: 'Mixed',
          summary: 'A few long plates fit none of the blue-strip or all-white branches.',
          points: [
            'Eswatini — long with a green band along the bottom.',
            'Cyprus — mixes EU-style white plates with UK-style yellow rear plates.',
            'Macau — black with white text; can be long or square.',
            'Monaco — short plates without a blue strip; French plates are common around them.',
          ],
        },
      },
      short: {
        question: 'What is the main colour of the short plate?',
        options: [
          { key: 'a', label: 'Yellow overall', next: 'short_yellow' },
          { key: 'b', label: 'White or light-coloured', next: 'short_white' },
        ],
      },
      short_yellow: {
        result: {
          title: 'Colombia, Alaska or Israel',
          code: 'CO / US-AK / IL',
          summary: 'Yellow short plates are a strong regional tell — the colour survives even heavy blur.',
          points: [
            'Colombia — yellow plates are almost exclusively Colombian within South America.',
            'Alaska (US) — the most recognisable Alaskan plate is all yellow; Gen 4 also adds a large orange circle.',
            'Israel — a yellow plate with a blue strip on the left.',
          ],
          link: { href: '#atlas/colombia', label: 'Colombia in the Atlas' },
        },
      },
      short_white: {
        question: 'On a short white or light plate, which extra colour or strip do you see?',
        options: [
          { key: 'a', label: 'A blue strip or band across the top', next: 'panama_brazil' },
          { key: 'b', label: 'Blue lettering or an overall light-blue tinge', next: 'cr_bo' },
          { key: 'c', label: 'A colourful state-style design or graphic', next: 'us_canada' },
          { key: 'd', label: 'Plain white with black characters, nothing else', next: 'plain_white' },
        ],
      },
      panama_brazil: {
        result: {
          title: 'Panama or Brazil',
          code: 'PA / BR',
          summary: 'A white plate with a blue band running along the top edge.',
          points: [
            'Panama — short white plate with a horizontal turquoise strip on top; front plates are required.',
            'Brazil — white plate with a blue stripe across the top since 2018; usually longer and wider than Panama’s.',
          ],
          link: { href: '#atlas/panama', label: 'Panama in the Atlas' },
        },
      },
      cr_bo: {
        result: {
          title: 'Costa Rica or Bolivia',
          code: 'CR / BO',
          summary: 'Short white plates whose blue lettering makes the whole plate look faintly blue.',
          points: [
            'Costa Rica — short white plate with blue text; looks light blue through the blur.',
            'Bolivia — short white plate with blue text as well.',
          ],
          link: { href: '#atlas/costa-rica', label: 'Costa Rica in the Atlas' },
        },
      },
      us_canada: {
        result: {
          title: 'United States or Canada',
          code: 'US / CA',
          summary: 'Short plates with their own state or province design — colour and graphics survive the blur.',
          points: [
            'United States — every state has its own design; front plates are common, though not in every state.',
            'Canada — province-specific designs; several provinces do not require front plates.',
            'Hawaii — white plate with a rainbow across the centre.',
            'Mexico — also short with many designs, and front plates are required.',
          ],
          link: { href: '#atlas/united-states', label: 'United States in the Atlas' },
        },
      },
      plain_white: {
        result: {
          title: 'Plain white short plates',
          code: 'South America',
          summary: 'A short plain white plate with black characters is most often South American.',
          points: [
            'Uruguay — plain white with black characters.',
            'Argentina — white plates with black characters; older black plates with a white centre also exist.',
            'Chile — white plates for regular cars; taxis and commercial vehicles use orange.',
            'Puerto Rico — white with blue text; front plates are rare.',
          ],
          link: { href: '#atlas/uruguay', label: 'Uruguay in the Atlas' },
        },
      },
    },
  },

  camera: {
    id: 'camera',
    kicker: 'Dichotomous key',
    title: 'Which camera took the photo?',
    intro:
      'Start with image quality and mount height, then colour and blur shape. Four or five questions sort the common camera generations and special coverage.',
    start: 'root',
    nodes: {
      root: {
        question: 'Is the coverage clearly not from a normal Street View car — on foot, at a fixed tripod, or an official-Ari low-quality camera?',
        hint: 'Trekker and tripod frames show odd heights or fixed viewpoints; official Ari is visibly low quality and noisy.',
        options: [
          { key: 'a', label: 'Yes — trekker, tripod or official-Ari quality', next: 'unofficial' },
          { key: 'b', label: 'No — a normal Street View car frame', next: 'soft' },
        ],
      },
      unofficial: {
        result: {
          title: 'Ari & unofficial coverage',
          code: 'Special coverage',
          summary: 'Coverage that did not come from the standard Google fleet — on foot, fixed in place, or from a visibly low-quality official camera.',
          points: [
            'Official Ari (“shitcam”) — low quality, brownish and noisy: Nepal, Sri Lanka, India, Nigeria, Ecuador, Cambodia.',
            'Trekker — captured on foot: Madagascar, Pakistan, Greenland, Vanuatu, Saint-Pierre and Miquelon.',
            'Tripod — fixed panoramic shots: mainland China.',
            'Rifts in the sky are a Gen 3 stitching glitch, most common in Albania and Montenegro.',
          ],
          link: { href: '#camera/unofficial', label: 'See Ari & unofficial specimens' },
        },
      },
      soft: {
        question: 'Is the whole frame soft and blurry, with a big halo in the sky and a fat circular blur hiding the car?',
        hint: 'Gen 2 is the only common generation where the image itself looks low-detail and softly blurred.',
        options: [
          { key: 'a', label: 'Yes — soft with a big halo and circular blur', next: 'gen2' },
          { key: 'b', label: 'No — the image itself is sharp', next: 'low' },
        ],
      },
      gen2: {
        result: {
          title: 'Generation 2',
          code: 'Gen 2',
          summary: 'Low-detail, soft imagery with a large circular car blur and a halo of colour distortion in the sky.',
          points: [
            'Macau and the Isle of Man are Gen 2 only.',
            'Mexico and Canada also have Gen 2 pockets; Alaska and Hawaii have more than the rest of the US.',
            'Luxembourg mixes Gen 2 and Gen 4; the island of San Domino (Italy) is overcast Gen 2.',
          ],
          link: { href: '#camera/gen2', label: 'See Gen 2 specimens' },
        },
      },
      low: {
        question: 'Sharp image, but the camera sits noticeably low — hedges, crops and guardrails loom high in frame and the blur looks round?',
        options: [
          { key: 'a', label: 'Yes — sharp, but mounted low', next: 'lowcam' },
          { key: 'b', label: 'No — normal camera height', next: 'colour' },
        ],
      },
      lowcam: {
        result: {
          title: 'Lowcam',
          code: 'Low camera',
          summary: 'The camera is mounted lower than usual, so roadside objects sit higher in frame and the blur is round and obvious — but the picture stays sharp.',
          points: [
            'Switzerland — all car coverage is lowcam; it is the classic tell.',
            'Liechtenstein — all coverage is lowcam too.',
            'A few smaller cases: the Campione d’Italia exclave, and a wide-blur Gen 3 car in Taiwan.',
          ],
          link: { href: '#camera/lowcam', label: 'See Lowcam specimens' },
        },
      },
      colour: {
        question: 'Are the colours vivid, saturated and crisp — a modern, phone-like image?',
        hint: 'Gen 3 looks flatter and greyer than Gen 4 even when it is sharp.',
        options: [
          { key: 'a', label: 'No — flatter and greyer', next: 'gen3' },
          { key: 'b', label: 'Yes — vivid and crisp', next: 'gen4q' },
        ],
      },
      gen3: {
        result: {
          title: 'Generation 3',
          code: 'Gen 3',
          summary: 'Sharper than Gen 2 but flatter and greyer than Gen 4 — the bread-and-butter camera for much of the world.',
          points: [
            'Check the car antenna: a grey tape flag on top is common in Czechia and Slovakia.',
            'Rifts in the sky are a Gen 3 glitch in Albania and Montenegro.',
            'Autumn foliage and seasonal Gen 3 coverage turn up in Finland, Serbia and elsewhere.',
          ],
          link: { href: '#camera/gen3', label: 'See Gen 3 specimens' },
        },
      },
      gen4q: {
        question: 'Gen 4 clarity — does the blur form a stubbier circle with a small protrusion, and does the camera sit lower?',
        options: [
          { key: 'a', label: 'Yes — lower mount, stubby round blur', next: 'smallcam' },
          { key: 'b', label: 'No — the standard crisp Gen 4 frame', next: 'gen4' },
        ],
      },
      smallcam: {
        result: {
          title: 'Smallcam',
          code: 'Gen 4 smallcam',
          summary: 'Gen 4 image quality from a smaller, lower camera: a stubby circular blur with a small protrusion.',
          points: [
            'All Gen 4 coverage in India and Albania is smallcam; Montenegro and North Macedonia are smallcam-only for Gen 4 as well.',
            'Also common across Europe: Austria, France, Italy, Portugal, Greece, Finland and more.',
            'Puerto Rico, Hawaii, Alaska and parts of Canada and the US use it too.',
          ],
          link: { href: '#camera/smallcam', label: 'See Smallcam specimens' },
        },
      },
      gen4: {
        result: {
          title: 'Generation 4',
          code: 'Gen 4',
          summary: 'Vivid, saturated and crisp — the current main camera in newer coverage.',
          points: [
            'Visible Gen 4 cars: blue or black in Spain, red or white in Russia, black in Croatia, Hungary and Slovenia.',
            'Trucks and pickups: Kenya, Senegal, Costa Rica and Panama often show a blurred truck.',
            'No blur or car part in sight? Check the country’s camera clues in the grid below.',
          ],
          link: { href: '#camera/gen4', label: 'See Gen 4 specimens' },
        },
      },
    },
  },

  bollards: {
    id: 'bollards',
    kicker: 'Dichotomous key',
    title: 'Which bollard is it?',
    intro:
      'Sort by body colour, top shape, then reflector colour and pattern. Every result names the lookalike to compare against in the lab below.',
    start: 'root',
    nodes: {
      root: {
        question: 'Is most of the post white?',
        hint: 'Judge the main body colour; ignore a black cap or narrow stripes.',
        options: [
          { key: 'a', label: 'Yes — mostly white', next: 'pointed' },
          { key: 'b', label: 'No — yellow, black/striped, green or stone', next: 'notwhite' },
        ],
      },
      pointed: {
        question: 'Is the top sharply pointed, like a pencil?',
        options: [
          { key: 'a', label: 'Yes — a sharp pointed cap', next: 'france' },
          { key: 'b', label: 'No — flat, rounded or wedge-shaped', next: 'wrap' },
        ],
      },
      france: {
        result: {
          title: 'France — or Scotland?',
          code: 'FR / UK',
          summary: 'A round white post with a pointed top and a reflector band wrapping all the way around.',
          points: [
            'France — pointed top; the band can be red or grey, and rare versions have a fully red top.',
            'Scotland (UK) — the same idea, but a rounded, blunt cap on a bulkier red-and-white body.',
            'See pair 01 in the lookalike lab below.',
          ],
          link: { href: '#atlas/france', label: 'France in the Atlas' },
        },
      },
      wrap: {
        question: 'Does a red strip wrap all the way around the top of the post?',
        options: [
          { key: 'a', label: 'Yes — a full red wrap', next: 'wrap_leaf' },
          { key: 'b', label: 'No — reflectors sit on the front/back faces', next: 'blacktop' },
        ],
      },
      wrap_leaf: {
        result: {
          title: 'New Zealand or Poland',
          code: 'NZ / PL',
          summary: 'A red strip that wraps end-to-end around the top of a white post.',
          points: [
            'New Zealand — the red strip wraps the whole top and is visible from both sides, with no plain back.',
            'Poland — also wraps all the way around, but carries a red reflector on the front and a white one on the back.',
            'Australia is close but not a full wrap: short red front reflector, plain grey back.',
          ],
          link: { href: '#atlas/new-zealand', label: 'New Zealand in the Atlas' },
        },
      },
      blacktop: {
        question: 'Does the post have a black top above the white body?',
        options: [
          { key: 'a', label: 'Yes — white body, black top', next: 'blacktop_leaf' },
          { key: 'b', label: 'No — white all the way up', next: 'yellow' },
        ],
      },
      blacktop_leaf: {
        result: {
          title: 'Black-top wedge (Central Europe)',
          code: 'Central Europe',
          summary: 'White body with a black top is the classic Central European wedge — reflector colours split the countries.',
          points: [
            'Italy — triangular outline with a black top; red front reflector, white rear.',
            'Austria — white post, black top; dark red or dark grey reflector.',
            'Slovenia / Croatia — white with a black top; bright red front reflector, white or grey back.',
            'Hungary, Greece, Lithuania — wedge shapes with red, orange or white reflectors; check colour and count.',
          ],
        },
      },
      yellow: {
        question: 'Is there a yellow or orange reflector (or band) on the post?',
        options: [
          { key: 'a', label: 'Yes — yellow or orange', next: 'stripe' },
          { key: 'b', label: 'No — red, white or grey only', next: 'classic' },
        ],
      },
      stripe: {
        question: 'Is there a dark band (an orange stripe) wrapping the post above the reflector?',
        options: [
          { key: 'a', label: 'Yes — a coloured stripe above the reflector', next: 'denmark' },
          { key: 'b', label: 'No — just the reflector', next: 'dots' },
        ],
      },
      denmark: {
        result: {
          title: 'Denmark — or Belgium?',
          code: 'DK / BE',
          summary: 'A white post with a yellow reflector and a dark orange stripe above it.',
          points: [
            'Denmark — dark orange stripe with a rounded yellow reflector underneath.',
            'Belgium — no stripe; a rectangular yellow reflector on the front and white on the back.',
            'See pair 04 in the lookalike lab below.',
          ],
          link: { href: '#atlas/denmark', label: 'Denmark in the Atlas' },
        },
      },
      dots: {
        question: 'Look at the back and front: which pattern fits?',
        options: [
          { key: 'a', label: 'Two white dots on the back', next: 'spain' },
          { key: 'b', label: 'Yellow-orange on the back, white on the front', next: 'chile' },
          { key: 'c', label: 'Yellow rectangular reflector on the front, white on the back', next: 'belgium' },
        ],
      },
      spain: {
        result: {
          title: 'Spain — or Chile?',
          code: 'ES / CL',
          summary: 'A yellow-orange reflector on the front with two white dots on the back is Spanish.',
          points: [
            'Spain — yellow-orange front reflector, two white dots on the back.',
            'Chile flips it: white reflector on the front, yellow-orange on the back.',
            'See pair 02 in the lookalike lab below.',
          ],
          link: { href: '#atlas/spain', label: 'Spain in the Atlas' },
        },
      },
      chile: {
        result: {
          title: 'Chile',
          code: 'CL',
          summary: 'White reflector on the front, yellow-orange on the back — the reverse of Spain.',
          points: [
            'Chilean bollards look like Spanish ones but flip the white and yellow-orange faces.',
            'Regular bollards are somewhat rare in Chile; orange temporary bollards also appear.',
          ],
          link: { href: '#atlas/chile', label: 'Chile in the Atlas' },
        },
      },
      belgium: {
        result: {
          title: 'Belgium',
          code: 'BE',
          summary: 'White post with a rectangular yellow reflector on the front and white on the back — and no orange stripe.',
          points: [
            'Belgium — rectangular yellow front reflector, white back, no stripe.',
            'Denmark has the dark orange stripe and a rounded yellow reflector instead.',
          ],
          link: { href: '#atlas/belgium', label: 'Belgium in the Atlas' },
        },
      },
      classic: {
        result: {
          title: 'Classic white post',
          code: 'Many countries',
          summary: 'A white post with a red or orange front reflector and no yellow/orange is one of the most common designs — check the top, shape and reflector details.',
          points: [
            'Japan — simple white post with circular reflector(s) on top; sometimes black.',
            'Netherlands — simple white post with a red front reflector.',
            'Turkey — rectangular plain white post, thin from the side, red reflector on the front.',
            'Czechia / Slovakia — orange double reflectors on the front, single white on the back.',
            'Finland / Estonia — long baton-like black-and-white posts; Finland has a white rectangular front and two dots on the back.',
          ],
        },
      },
      notwhite: {
        question: 'Is the post striped or banded black-and-white?',
        options: [
          { key: 'a', label: 'Yes — black-and-white stripes or bands', next: 'striped' },
          { key: 'b', label: 'No — a solid colour or stone', next: 'solid' },
        ],
      },
      striped: {
        result: {
          title: 'Black-and-white posts',
          code: 'Striped & banded',
          summary: 'Black-and-white striping or block patterns point to a handful of countries — check the shape and reflector.',
          points: [
            'Thailand — square post with a pointed top and black-and-white stripes.',
            'Indonesia — black-and-white square or circular posts, plus yellow-and-black ones.',
            'South Korea — black-and-white wedge with a round yellow reflector.',
            'Laos — square concrete post with one or more black bands.',
            'Germany — black-and-white posts with white or light-grey reflectors (orange possible).',
          ],
        },
      },
      solid: {
        question: 'Is it a solid yellow post?',
        options: [
          { key: 'a', label: 'Yes — yellow post', next: 'iceland' },
          { key: 'b', label: 'No — green-and-white, stone, concrete or another shape', next: 'misc' },
        ],
      },
      iceland: {
        result: {
          title: 'Iceland',
          code: 'IS',
          summary: 'Uniquely yellow bollards with a white reflector — extremely common across Iceland.',
          points: ['Yellow post with a white reflector.', 'No other European country uses this bright yellow post design.'],
          link: { href: '#atlas/iceland', label: 'Iceland in the Atlas' },
        },
      },
      misc: {
        result: {
          title: 'Stone, concrete & other posts',
          code: 'Mixed',
          summary: 'Posts that do not fit the white, striped or yellow branches.',
          points: [
            'Ireland — green and white bollards; a good clue, though not entirely unique.',
            'Mongolia — white bowling-pin shaped posts with two red stripes near the top.',
            'Sri Lanka — short, wide stone bollards with a black base and white top.',
            'Bangladesh — red-and-white concrete bollards throughout the country.',
            'Mexico — small cylindrical white posts with a black base; yellow reflector sometimes.',
          ],
        },
      },
    },
  },
};
