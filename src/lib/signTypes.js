/**
 * Display labels, blurbs and ids for the road-sign subtypes classified by
 * scripts/sign-types.mjs. `gh` lists the GeoHints sign-library subpages shown
 * under each sign-type subpage (see src/data/signLibrary.json).
 */
export const SIGN_TYPES = [
  {
    id: 'stop',
    label: 'Stop signs',
    gh: ['stop'],
    blurb:
      'The octagon is easy; the word, font and colour split the countries — ALTO, PARE, ARRÊT, DUR, BERHENTI, ЗОГС and more. Below the Plonk It map: every stop sign GeoHints has on file, country by country.',
  },
  {
    id: 'yield',
    label: 'Yield & give way',
    gh: ['yield'],
    blurb: 'Inverted triangles: YIELD vs GIVE WAY, and the border, text colour and font differences that separate them.',
  },
  {
    id: 'chevrons',
    label: 'Chevrons',
    gh: ['chevrons'],
    blurb: 'Colour schemes and arrow shapes on bends from Albania to New Zealand — one of the most country-specific bits of road furniture.',
  },
  {
    id: 'crossings',
    label: 'Crossings',
    gh: ['pedestrian', 'railwayCrossing'],
    blurb: 'Pedestrian and railway crossing signs: stripe counts, people shapes, signal designs and signs that do not look like the neighbours’. The GeoHints wall covers both pedestrian signs and railway crossings.',
  },
  {
    id: 'warnings',
    label: 'Warnings',
    gh: ['animalWarning'],
    blurb: 'Warning-sign shapes and colours: triangular, diamond, yellow-filled or white-filled — plus the animal-warning silhouettes GeoHints collects.',
  },
  {
    id: 'speed-limits',
    label: 'Speed limits',
    gh: ['speed', 'tramSpeed'],
    blurb: 'Speed-limit units, fonts and border styles — mph vs km/h, words like “maximum”, local number shapes and tram speed signs.',
  },
  {
    id: 'directional',
    label: 'Directional & towns',
    gh: ['directions', 'citySigns'],
    blurb: 'Direction signs and town-entry signs: background colour, arrows, fonts and borders.',
  },
  {
    id: 'road-numbers',
    label: 'Road numbering',
    gh: ['roadNumbering'],
    blurb:
      'Highway names, route shields, numbered-road patterns, km stones and bridge markers. Eswatini’s MR roads, Japan’s prefecture shields, the first-digit regions of Norway, Thailand and Finland — the numbering system is often the fastest regional cut after the flag.',
  },
  {
    id: 'traffic-lights',
    label: 'Traffic lights',
    gh: ['trafficLights'],
    blurb:
      'Housings, mounts, backboards and pole colours. Traffic signals are roadside furniture with their own country style — horizontal vs vertical, striped poles, reflective bands.',
  },
  {
    id: 'street-signs',
    label: 'Street signs',
    gh: ['streetNames'],
    blurb: 'Street-name signs: colours, shapes, mounts, lettering and city-specific designs — plus the full GeoHints street-sign wall.',
  },
  {
    id: 'signposts-backs',
    label: 'Signposts & backs',
    gh: ['backOfSigns', 'signPosts'],
    blurb: 'Signposts, sign backs and attachments — stripes, slots, colours, reflectors and crossbars.',
  },
  {
    id: 'bus-stops',
    label: 'Bus & tram stops',
    gh: ['busStop', 'tramStop'],
    blurb:
      'Bus stop signs, shelters, posts and tram stops. Street furniture that sorts regions quickly — yellow H signs in Germany and Austria, black-and-yellow in Denmark, distinct island designs on Madeira and Réunion.',
  },
  {
    id: 'other-signs',
    label: 'Other signs',
    gh: ['river'],
    blurb: 'Hunting and no-parking signs, keep-left posts, river signs, bilingual notices and everything else on the roadside. Bus and tram stops now have their own shelf.',
  },
];

export const SIGN_TYPE_LABELS = Object.fromEntries(SIGN_TYPES.map((t) => [t.id, t.label]));
export const SIGN_TYPE_BY_ID = Object.fromEntries(SIGN_TYPES.map((t) => [t.id, t]));
export const SIGN_TYPE_IDS = SIGN_TYPES.map((t) => t.id);
