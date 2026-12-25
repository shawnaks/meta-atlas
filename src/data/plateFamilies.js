/**
 * Licence-plate visual system data: visual families for the plate wall and
 * the picture-led key. GeoHints plate cards are matched to families by country
 * name; anything unmatched lands in "Other distinctive plates".
 */
export const PLATE_FAMILIES = [
  {
    id: 'eu-white',
    label: 'Long white · blue strip left',
    short: 'EU white',
    hint: 'The EU default: long white plate with a blue band on the left edge. Split them with the country code, stickers and font.',
    countries: [
      'Germany',
      'Poland',
      'Sweden',
      'Austria',
      'Spain',
      'Denmark',
      'Finland',
      'Ireland',
      'Greece',
      'Czech Republic',
      'Slovakia',
      'Slovenia',
      'Estonia',
      'Latvia',
      'Lithuania',
      'Hungary',
      'Romania',
      'Bulgaria',
      'Croatia',
      'Norway',
      'Malta',
      'Cyprus',
    ],
  },
  {
    id: 'eu-yellow',
    label: 'Long yellow · blue strip',
    short: 'Yellow + EU strip',
    hint: 'A yellow plate with the blue strip on the left is almost always the Netherlands — Luxembourg uses the same idea but is a small, rare fleet.',
    countries: ['Netherlands', 'Luxembourg'],
  },
  {
    id: 'eu-red',
    label: 'White · red lettering',
    short: 'Red text',
    hint: 'Belgium prints red characters on long white plates. The red cast survives the blur even when the letters do not.',
    countries: ['Belgium'],
  },
  {
    id: 'eu-right',
    label: 'Blue left · yellow strip right',
    short: 'Yellow right strip',
    hint: 'Portugal is the European plate with a yellow strip on the right-hand edge (older plates use a white-on-blue strip there).',
    countries: ['Portugal'],
  },
  {
    id: 'eu-both',
    label: 'Blue strips both sides',
    short: 'Both-side strips',
    hint: 'Two blue strips on a long white plate means Italy or France. Italy keeps a blue “I” strip on the right; modern French plates put a narrower region logo there.',
    countries: ['Italy', 'France'],
  },
  {
    id: 'eu-plain',
    label: 'Long white · no blue strip',
    short: 'No blue strip',
    hint: 'Fully white long plates without an EU strip: Switzerland (coat of arms), Russia (plain black text), Iceland (blue lettering looks pale blue).',
    countries: ['Switzerland', 'Russia', 'Iceland'],
  },
  {
    id: 'uk',
    label: 'White front · yellow rear',
    short: 'UK model',
    hint: 'White front plate, yellow rear plate — with or without a blue strip. The UK and its Crown dependencies (Gibraltar, Jersey, Isle of Man) follow this model.',
    countries: ['United Kingdom', 'Gibraltar', 'Isle of Man', 'Jersey'],
  },
  {
    id: 'short-yellow',
    label: 'Short yellow',
    short: 'Short yellow',
    hint: 'Colombia is yellow across South America; Israel pairs yellow with a blue strip on the left. Alaska’s all-yellow US plate is another.',
    countries: ['Colombia', 'Israel'],
  },
  {
    id: 'short-topband',
    label: 'Short white · blue band on top',
    short: 'Blue top band',
    hint: 'Panama has a short white plate with a turquoise strip on top; Brazil’s Mercosur plate has a blue band across the top too.',
    countries: ['Panama', 'Brazil'],
  },
  {
    id: 'short-bluetext',
    label: 'Short white · blue lettering',
    short: 'Blue lettering',
    hint: 'Blue characters on a short white plate make the whole plate look faintly blue through the blur: Costa Rica and Bolivia.',
    countries: ['Costa Rica', 'Bolivia'],
  },
  {
    id: 'short-plain',
    label: 'Short plain white',
    short: 'Plain white',
    hint: 'Plain white with black characters: Uruguay, Argentina and Chile (Chile uses orange for taxis and commercial vehicles).',
    countries: ['Uruguay', 'Argentina', 'Chile'],
  },
  {
    id: 'short-state',
    label: 'Short state / province designs',
    short: 'State designs',
    hint: 'Short plates with their own state or province artwork: the United States, Canada and Mexico. Front-plate rules vary by state/province.',
    countries: ['United States', 'Canada', 'Mexico'],
  },
  {
    id: 'dark',
    label: 'Dark plates · light text',
    short: 'Dark plates',
    hint: 'Black plates with white text: Malaysia (two white sections), Singapore, Indonesia (three white sections) and Tunisia.',
    countries: ['Malaysia', 'Singapore', 'Indonesia', 'Tunisia'],
  },
];

const FAMILY_BY_COUNTRY = Object.fromEntries(
  PLATE_FAMILIES.flatMap((f) => f.countries.map((c) => [c, f.id])),
);

export function plateFamilyId(country) {
  return FAMILY_BY_COUNTRY[country] || 'other';
}

/** Visual key tree for licence plates. Each branch/outcome can list example countries for picture thumbnails. */
export const PLATE_KEY = {
  id: 'plates',
  kicker: 'Visual key',
  title: 'Which licence plate is it?',
  intro:
    'Follow the branches from the top — every branch shows example plates, and every outcome also appears as a picture family in the plate wall below.',
  start: 'root',
  nodes: {
    root: {
      question: 'Is the plate dark (black or very dark) with light lettering?',
      hint: 'Squint at the overall tone first: blur turns lettering into a pale block, not a readable word.',
      options: [
        { key: 'a', label: 'Yes — a dark plate with light text', next: 'dark', exampleCountries: ['Malaysia', 'Singapore', 'Tunisia'] },
        { key: 'b', label: 'No — light or brightly coloured plate', next: 'shape', exampleCountries: ['Germany', 'United States'] },
      ],
    },
    dark: {
      result: {
        title: 'Dark plates',
        code: 'Black with white text',
        summary: 'A black plate with white or light text narrows to a small set of countries — check the shape and the number of pale blocks.',
        countries: ['Malaysia', 'Singapore', 'Indonesia', 'Tunisia'],
        points: [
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
        { key: 'a', label: 'Long, wide rectangle (European style)', next: 'long', exampleCountries: ['Germany', 'France'] },
        { key: 'b', label: 'Short, squarer rectangle (Americas / Asia / Oceania style)', next: 'short', exampleCountries: ['United States', 'Japan'] },
      ],
    },
    long: {
      question: 'Do you see any blue strips on the plate?',
      hint: 'The EU strip sits at the left edge; a few countries put a strip on the right or on both sides.',
      options: [
        { key: 'a', label: 'One blue strip on the left edge', next: 'long_strip', exampleCountries: ['Germany', 'Sweden'] },
        { key: 'b', label: 'Blue strips on both sides', next: 'italy_france', exampleCountries: ['Italy', 'France'] },
        { key: 'c', label: 'No blue strip at all', next: 'long_nostrip', exampleCountries: ['Switzerland', 'United Kingdom'] },
      ],
    },
    italy_france: {
      result: {
        title: 'Italy or France',
        code: 'IT / FR',
        summary: 'Blue strips on both sides of a long white plate is unusual: Italy and modern French plates both do it.',
        countries: ['Italy', 'France'],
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
        { key: 'a', label: 'The whole plate is yellow', next: 'nl_lu', exampleCountries: ['Netherlands', 'Luxembourg'] },
        { key: 'b', label: 'White plate with red lettering', next: 'belgium', exampleCountries: ['Belgium'] },
        { key: 'c', label: 'White plate with a yellow strip on the right edge', next: 'portugal', exampleCountries: ['Portugal'] },
        { key: 'd', label: 'Plain white plate, nothing else obvious', next: 'eu_plain', exampleCountries: ['Germany', 'Spain', 'Poland'] },
      ],
    },
    nl_lu: {
      result: {
        title: 'Netherlands or Luxembourg',
        code: 'NL / LU',
        summary: 'Long yellow plates with a blue strip on the left edge.',
        countries: ['Netherlands', 'Luxembourg'],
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
        countries: ['Belgium'],
        points: ['Long white plate with red text.', 'White front and back; no yellow rear like the UK.'],
        link: { href: '#atlas/belgium', label: 'Belgium in the Atlas' },
      },
    },
    portugal: {
      result: {
        title: 'Portugal',
        code: 'PT',
        summary: 'Long white plate with a blue strip on the left and a yellow strip on the right edge.',
        countries: ['Portugal'],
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
        countries: ['Germany', 'Poland', 'Spain', 'Sweden'],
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
        { key: 'a', label: 'Fully white plate with black text', next: 'white_plain', exampleCountries: ['Switzerland', 'Russia', 'Iceland'] },
        { key: 'b', label: 'White front plate, yellow rear plate', next: 'uk_crown', exampleCountries: ['United Kingdom', 'Isle of Man'] },
        { key: 'c', label: 'Something else (green band, unusual colour…)', next: 'other_long', exampleCountries: ['Cyprus', 'Monaco'] },
      ],
    },
    white_plain: {
      result: {
        title: 'Switzerland, Russia or Iceland',
        code: 'CH / RU / IS',
        summary: 'Long plates that are fully white with no EU strip mostly come from these three.',
        countries: ['Switzerland', 'Russia', 'Iceland'],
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
        countries: ['United Kingdom', 'Isle of Man', 'Jersey', 'Gibraltar'],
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
        countries: ['Cyprus', 'Eswatini', 'Monaco'],
        points: [
          'Eswatini — long with a green band along the bottom.',
          'Cyprus — mixes EU-style white plates with UK-style yellow rear plates.',
          'Monaco — short plates without a blue strip; French plates are common around them.',
          'Macau — black with white text; can be long or square.',
        ],
      },
    },
    short: {
      question: 'What is the main colour of the short plate?',
      options: [
        { key: 'a', label: 'Yellow overall', next: 'short_yellow', exampleCountries: ['Colombia', 'Israel'] },
        { key: 'b', label: 'White or light-coloured', next: 'short_white', exampleCountries: ['United States', 'Brazil'] },
      ],
    },
    short_yellow: {
      result: {
        title: 'Colombia, Alaska or Israel',
        code: 'CO / US-AK / IL',
        summary: 'Yellow short plates are a strong regional tell — the colour survives even heavy blur.',
        countries: ['Colombia', 'Israel'],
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
        { key: 'a', label: 'A blue strip or band across the top', next: 'panama_brazil', exampleCountries: ['Panama', 'Brazil'] },
        { key: 'b', label: 'Blue lettering or an overall light-blue tinge', next: 'cr_bo', exampleCountries: ['Costa Rica', 'Bolivia'] },
        { key: 'c', label: 'A colourful state-style design or graphic', next: 'us_canada', exampleCountries: ['United States', 'Canada'] },
        { key: 'd', label: 'Plain white with black characters, nothing else', next: 'plain_white', exampleCountries: ['Uruguay', 'Argentina'] },
      ],
    },
    panama_brazil: {
      result: {
        title: 'Panama or Brazil',
        code: 'PA / BR',
        summary: 'A white plate with a blue band running along the top edge.',
        countries: ['Panama', 'Brazil'],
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
        countries: ['Costa Rica', 'Bolivia'],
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
        countries: ['United States', 'Canada', 'Mexico'],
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
        countries: ['Uruguay', 'Argentina', 'Chile'],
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
};
