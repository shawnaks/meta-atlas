/**
 * Interactive key trees for the Bollards, Signage (licence plates) and
 * Camera tabs. Each key is a small decision tree: question nodes with
 * labelled branches ending in result leaves with tells, pictures and an
 * optional cross-link. The tree is drawn whole and explored like a diagram.
 */
export const DICHOTOMOUS_KEYS = {
  camera: {
    id: 'camera',
    kicker: 'Dichotomous key',
    title: 'Which camera took the photo?',
    intro:
      'Start at the top with image quality and mount height, then colour and blur shape. Follow the branches down to the camera generation or special coverage type.',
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
      'Sort by body colour, top shape, then reflector colour and pattern. Every outcome names the lookalike to compare against in the lab below.',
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
