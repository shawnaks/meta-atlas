/**
 * US spelling for Meta Atlas copy and data: converts British forms (-our, -ise,
 * -re, -lled, licence/practise, grey/kerb/tyre, etc.) to US English while
 * preserving case and leaving URLs, asset paths and identifiers untouched.
 */

export const US_SPELLINGS = {
  // -our
  colour: 'color', colours: 'colors', coloured: 'colored', colouring: 'coloring', colourful: 'colorful',
  colourfully: 'colorfully', colourless: 'colorless', colourway: 'colorway', colourways: 'colorways',
  discolour: 'discolor', discoloured: 'discolored', discolours: 'discolors', multicoloured: 'multicolored',
  uncoloured: 'uncolored', recolour: 'recolor', recoloured: 'recolored',
  honour: 'honor', honours: 'honors', honourable: 'honorable', honoured: 'honored',
  behaviour: 'behavior', behaviours: 'behaviors', behavioural: 'behavioral', misbehaviour: 'misbehavior',
  neighbour: 'neighbor', neighbours: 'neighbors', neighbouring: 'neighboring',
  neighbourhood: 'neighborhood', neighbourhoods: 'neighborhoods',
  favourite: 'favorite', favourites: 'favorites', favour: 'favor', favours: 'favors', favoured: 'favored',
  favouring: 'favoring', favourable: 'favorable', favourably: 'favorably', unfavourable: 'unfavorable',
  laboured: 'labored', labouring: 'laboring', humoured: 'humored',
  harbour: 'harbor', harbours: 'harbors', harboured: 'harbored',
  rumour: 'rumor', rumours: 'rumors', endeavour: 'endeavor', endeavours: 'endeavors',
  flavour: 'flavor', flavours: 'flavors', flavoured: 'flavored', vapour: 'vapor', savour: 'savor',
  savoury: 'savory', splendour: 'splendor', armour: 'armor', armoured: 'armored', clamour: 'clamor',
  parlour: 'parlor', tumour: 'tumor', valour: 'valor', vigour: 'vigor', odour: 'odor', odours: 'odors',
  saviour: 'savior',
  // -re
  centre: 'center', centres: 'centers', centred: 'centered', centring: 'centering',
  centrepiece: 'centerpiece', centrepieces: 'centerpieces', centreline: 'centerline', centrepoint: 'centerpoint',
  metre: 'meter', metres: 'meters', kilometre: 'kilometer', kilometres: 'kilometers',
  centimetre: 'centimeter', centimetres: 'centimeters', millimetre: 'millimeter', millimetres: 'millimeters',
  hectometre: 'hectometer', hectometres: 'hectometers', litre: 'liter', litres: 'liters',
  millilitre: 'milliliter', fibre: 'fiber', fibres: 'fibers', theatre: 'theater', theatres: 'theaters',
  calibre: 'caliber', sombre: 'somber', spectre: 'specter', saltpetre: 'saltpeter',
  // -ise / -yse
  organise: 'organize', organised: 'organized', organises: 'organizes', organising: 'organizing',
  organisation: 'organization', organisations: 'organizations', organisational: 'organizational',
  reorganise: 'reorganize', reorganised: 'reorganized',
  recognise: 'recognize', recognised: 'recognized', recognises: 'recognizes', recognising: 'recognizing',
  recognisable: 'recognizable', recognisably: 'recognizably', unrecognisable: 'unrecognizable',
  realise: 'realize', realised: 'realized', realises: 'realizes', realising: 'realizing', realisation: 'realization',
  summarise: 'summarize', summarised: 'summarized', summarises: 'summarizes', summarising: 'summarizing',
  normalise: 'normalize', normalised: 'normalized', normalises: 'normalizes', normalising: 'normalizing',
  normaliser: 'normalizer',
  capitalise: 'capitalize', capitalised: 'capitalized', capitalises: 'capitalizes', capitalising: 'capitalizing',
  optimise: 'optimize', optimised: 'optimized', optimises: 'optimizes', optimising: 'optimizing',
  prioritise: 'prioritize', prioritised: 'prioritized', prioritises: 'prioritizes', prioritising: 'prioritizing',
  apologise: 'apologize', apologised: 'apologized', apologises: 'apologizes', apologising: 'apologizing',
  authorise: 'authorize', authorised: 'authorized', authorises: 'authorizes', authorising: 'authorizing',
  customise: 'customize', customised: 'customized', customises: 'customizes', customising: 'customizing',
  emphasise: 'emphasize', emphasised: 'emphasized', emphasises: 'emphasizes', emphasising: 'emphasizing',
  memorise: 'memorize', memorised: 'memorized', memorises: 'memorizes', memorising: 'memorizing',
  specialise: 'specialize', specialised: 'specialized', specialises: 'specializes', specialising: 'specializing',
  categorise: 'categorize', categorised: 'categorized', categorises: 'categorizes', categorising: 'categorizing',
  visualise: 'visualize', visualised: 'visualized', visualises: 'visualizes', visualising: 'visualizing',
  criticise: 'criticize', criticised: 'criticized', criticises: 'criticizes', criticising: 'criticizing',
  symbolise: 'symbolize', symbolised: 'symbolized', symbolises: 'symbolizes', symbolising: 'symbolizing',
  localise: 'localize', localised: 'localized', localises: 'localizes', localising: 'localizing',
  standardise: 'standardize', standardised: 'standardized', standardises: 'standardizes', standardising: 'standardizing',
  centralise: 'centralize', centralised: 'centralized', centralises: 'centralizes', centralising: 'centralizing',
  maximise: 'maximize', maximised: 'maximized', maximises: 'maximizes', maximising: 'maximizing',
  minimise: 'minimize', minimised: 'minimized', minimises: 'minimizes', minimising: 'minimizing',
  popularise: 'popularize', popularised: 'popularized', stabilise: 'stabilize', stabilised: 'stabilized',
  legalise: 'legalize', legalised: 'legalized', modernise: 'modernize', modernised: 'modernized',
  mobilise: 'mobilize', mobilised: 'mobilized', publicise: 'publicize', publicised: 'publicized',
  characterise: 'characterize', characterised: 'characterized', generalise: 'generalize', generalised: 'generalized',
  synchronise: 'synchronize', synchronised: 'synchronized', computerise: 'computerize', computerised: 'computerized',
  stylise: 'stylize', stylised: 'stylized', utilise: 'utilize', utilised: 'utilized', utilises: 'utilizes',
  utilising: 'utilizing', finalise: 'finalize', finalised: 'finalized', initialise: 'initialize', initialised: 'initialized',
  personalise: 'personalize', personalised: 'personalized', privatise: 'privatize', privatised: 'privatized',
  rationalise: 'rationalize', regularise: 'regularize', revitalise: 'revitalize', scrutinise: 'scrutinize',
  sterilise: 'sterilize', subsidise: 'subsidize', sympathise: 'sympathize', vandalise: 'vandalize', victimise: 'victimize',
  analyse: 'analyze', analysed: 'analyzed', analyses: 'analyzes', analysing: 'analyzing',
  paralyse: 'paralyze', paralysed: 'paralyzed', paralyses: 'paralyzes', catalyse: 'catalyze', catalysed: 'catalyzed',
  // double l
  travelling: 'traveling', travelled: 'traveled', traveller: 'traveler', travellers: 'travelers',
  cancelling: 'canceling', cancelled: 'canceled', labelling: 'labeling', labelled: 'labeled',
  modelling: 'modeling', modelled: 'modeled', fuelling: 'fueling', fuelled: 'fueled',
  levelling: 'leveling', levelled: 'leveled', signalling: 'signaling', signalled: 'signaled',
  dialling: 'dialing', dialled: 'dialed', jeweller: 'jeweler', jewellers: 'jewelers', jewellery: 'jewelry',
  counselling: 'counseling', counselled: 'counseled', counsellor: 'counselor', marvellous: 'marvelous',
  quarrelling: 'quarreling', quarrelled: 'quarreled', shovelling: 'shoveling', shovelled: 'shoveled',
  snorkelling: 'snorkeling', snorkelled: 'snorkeled', tunnelling: 'tunneling', tunnelled: 'tunneled',
  enrol: 'enroll', enrols: 'enrolls', enrolment: 'enrollment', enrolments: 'enrollments',
  fulfil: 'fulfill', fulfils: 'fulfills', fulfilment: 'fulfillment', instalment: 'installment',
  instalments: 'installments', skilful: 'skillful', wilful: 'willful', distil: 'distill', distils: 'distills',
  appal: 'appall', appals: 'appalls',
  // -ogue, -ence, and friends
  catalogue: 'catalog', catalogues: 'catalogs', catalogued: 'cataloged', dialogue: 'dialog', dialogues: 'dialogs',
  analogue: 'analog', analogues: 'analogs', programme: 'program', programmes: 'programs',
  defence: 'defense', defences: 'defenses', offence: 'offense', offences: 'offenses', pretence: 'pretense',
  practise: 'practice', practised: 'practiced', practises: 'practices', practising: 'practicing',
  licence: 'license', licences: 'licenses', licenced: 'licensed',
  grey: 'gray', greys: 'grays', greyed: 'grayed', greying: 'graying', greyer: 'grayer', greyest: 'grayest',
  greyish: 'grayish',
  kerb: 'curb', kerbs: 'curbs', kerbed: 'curbed', kerbside: 'curbside',
  tyre: 'tire', tyres: 'tires', tyred: 'tired',
  plough: 'plow', ploughs: 'plows', ploughed: 'plowed', ploughing: 'plowing',
  mould: 'mold', moulds: 'molds', moulded: 'molded', moulding: 'molding', mouldy: 'moldy',
  smoulder: 'smolder', smoulders: 'smolders', smouldering: 'smoldering',
  moustache: 'mustache', moustaches: 'mustaches', chequerboard: 'checkerboard', chequerboards: 'checkerboards',
  chequered: 'checkered', chequer: 'checker',
  draught: 'draft', draughts: 'drafts', draughty: 'drafty',
  manoeuvre: 'maneuver', manoeuvres: 'maneuvers', manoeuvred: 'maneuvered', manoeuvring: 'maneuvering',
  cheque: 'check', cheques: 'checks', cosy: 'cozy', sceptic: 'skeptic', sceptics: 'skeptics',
  sceptical: 'skeptical', scepticism: 'skepticism', ageing: 'aging', acknowledgement: 'acknowledgment',
  acknowledgements: 'acknowledgments', judgement: 'judgment', judgements: 'judgments', whilst: 'while',
  amongst: 'among', learnt: 'learned', spelt: 'spelled', towards: 'toward', forwards: 'forward',
  pyjamas: 'pajamas', carriageway: 'roadway', carriageways: 'roadways', storey: 'story', storeys: 'stories',
  aluminium: 'aluminum', sulphur: 'sulfur', tonne: 'ton', tonnes: 'tons', gaol: 'jail', oestrogen: 'estrogen',
  paediatric: 'pediatric', anaemia: 'anemia', diarrhoea: 'diarrhea', foetus: 'fetus',
};

const WORD_RE = new RegExp(`\\b(${Object.keys(US_SPELLINGS).join('|')})\\b`, 'gi');
const URL_RE = /(https?:\/\/[^\s)\]"']+)/;

/** Convert British spellings in a single string, preserving case and leaving URLs alone. */
export function toUS(text) {
  if (typeof text !== 'string' || !text) return text;
  return text
    .split(URL_RE)
    .map((part, i) =>
      i % 2
        ? part
        : part.replace(WORD_RE, (m) => {
            const us = US_SPELLINGS[m.toLowerCase()];
            if (!us) return m;
            if (m.length > 1 && m === m.toUpperCase()) return us.toUpperCase();
            return m[0] === m[0].toUpperCase() ? us[0].toUpperCase() + us.slice(1) : us;
          }),
    )
    .join('');
}

// Keys that hold ids, slugs, asset paths or links: never rewrite these.
const SKIP_KEYS = new Set([
  'id', 'slug', 'code', 'featureId', 'iso2', 'cca2', 'tld', 'image', 'images', 'imageSource', 'imageLink',
  'sourceImage', 'sourceUrl', 'heroImage', 'cover', 'src', 'href', 'link', 'url',
]);

const looksLikeAsset = (s) => /^(https?:\/\/|\/?images\/|\.?\/?images\/)/.test(s) || /\.(webp|png|jpe?g|svg|gif)$/i.test(s);

/** Recursively convert every display string in a data tree, skipping ids, paths and links. */
export function toUSDeep(value, key = '') {
  if (typeof value === 'string') return SKIP_KEYS.has(key) || looksLikeAsset(value) ? value : toUS(value);
  if (Array.isArray(value)) return value.map((v) => toUSDeep(v, key));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = toUSDeep(v, k);
    return out;
  }
  return value;
}
