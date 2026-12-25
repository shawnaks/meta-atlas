/** Display labels, blurbs and ids for the road-sign subtypes classified by scripts/sign-types.mjs. */
export const SIGN_TYPES = [
  {
    id: 'stop',
    label: 'Stop signs',
    blurb:
      'The octagon is easy; the word, font and colour split the countries — ALTO, PARE, ARRÊT, DUR, BERHENTI and more.',
  },
  {
    id: 'yield',
    label: 'Yield & give way',
    blurb: 'Inverted triangles: YIELD vs GIVE WAY, and the border and font differences that separate them.',
  },
  {
    id: 'chevrons',
    label: 'Chevrons',
    blurb: 'Colour schemes and arrow shapes on bends from Albania to New Zealand — one of the most country-specific bits of road furniture.',
  },
  {
    id: 'crossings',
    label: 'Crossings',
    blurb: 'Pedestrian and railway crossing signs: stripe counts, people shapes, signal designs and signs that do not look like the neighbours’.',
  },
  {
    id: 'warnings',
    label: 'Warnings',
    blurb: 'Warning-sign shapes and colours: triangular, diamond, yellow-filled or white-filled.',
  },
  {
    id: 'speed-limits',
    label: 'Speed limits',
    blurb: 'Speed-limit units, fonts and border styles — mph vs km/h, words like “maximum” and local number shapes.',
  },
  {
    id: 'directional',
    label: 'Directional & towns',
    blurb: 'Direction signs and town-entry signs: background colour, arrows, fonts and borders.',
  },
  {
    id: 'route-markers',
    label: 'Route & km markers',
    blurb: 'Route shields, kilometre markers, waystones and road-number systems.',
  },
  {
    id: 'street-signs',
    label: 'Street signs',
    blurb: 'Street-name signs: colours, shapes, mounts, lettering and city-specific designs.',
  },
  {
    id: 'signposts-backs',
    label: 'Signposts & backs',
    blurb: 'Signposts, sign backs and attachments — stripes, slots, colours, reflectors and crossbars.',
  },
  {
    id: 'other-signs',
    label: 'Other signs',
    blurb: 'Bus stops, one-way and parking signs, distinctive national colours, and everything else on the roadside.',
  },
];

export const SIGN_TYPE_LABELS = Object.fromEntries(SIGN_TYPES.map((t) => [t.id, t.label]));
export const SIGN_TYPE_BY_ID = Object.fromEntries(SIGN_TYPES.map((t) => [t.id, t]));
export const SIGN_TYPE_IDS = SIGN_TYPES.map((t) => t.id);
