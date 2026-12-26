/**
 * Assigns a difficulty tier to every clue specimen:
 *   1 = Starter  — the must-know basics for a new player
 *   2 = Core     — national-level country metas
 *   3 = Deep     — regional / sub-national region-guessing clues
 *
 * Used by build-atlas.mjs. Tiers are a reading aid drawn from the clue text
 * and a small curated starter list, not official Plonk It categories.
 */
import { signTypeFor } from './sign-types.mjs';
import worldCountries from 'world-countries';

export const TIER = { STARTER: 1, CORE: 2, DEEP: 3 };

const base = (p = '') => String(p).split('/').pop();
export const itemKey = (t) => `${t.slug}|${base(t.sourceImage || t.imageSource || '')}`;
const plain = (text = []) =>
  text
    .join(' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ');

/* [slug, filename RegExp] — staple national clues every new player should meet first. */
const STARTER = {
  bollards: [
    ['france', /^Bollard\.png$/i],
    ['united-kingdom', /^Bollard\.png$/i],
    ['iceland', /Iceland_Bollard/i],
    ['ireland', /^Bollards\.png$/i],
    ['italy', /it_bollard/i],
    ['germany', /Germany_Bollard_v2/i],
    ['netherlands', /Dutch_bollard/i],
    ['belgium', /Belgium_Bollards/i],
    ['denmark', /^Bollard\.png$/i],
    ['sweden', /^pollare\.png$/i],
    ['norway', /no_bollard/i],
    ['finland', /Untitled_design6/i],
    ['poland', /Poland-bollard/i],
    ['austria', /Austria_or_Slovenia/i],
    ['spain', /Spain_bollards/i],
    ['japan', /^13\.png$/i],
    ['south-korea', /kr_regular_bollards/i],
    ['thailand', /2022-12-22_41/i],
    ['indonesia', /Dont_guess_Thailand_or_U/i],
    ['turkey', /tr_bollard/i],
    ['australia', /Australian_bollard/i],
    ['new-zealand', /NZ_Bollard/i],
  ],
  poles: [
    ['united-states', /^poles\.png$/i],
    ['japan', /^9\.png$/i],
    ['south-korea', /kr_pole_marking/i],
    ['united-kingdom', /Pole_steps/i],
    ['netherlands', /Lack_of_utility_poles/i],
    ['france', /French_poletop/i],
    ['italy', /it_concretepole/i],
    ['poland', /Poland-poles-comp2/i],
    ['czechia', /cz_poletops/i],
    ['finland', /Finland_snowpole/i],
    ['russia', /Russian_pole\.png/i],
    ['portugal', /ladderpole/i],
    ['india', /in_pole\.png/i],
    ['thailand', /th_square_poles/i],
    ['philippines', /1_octopole/i],
    ['mexico', /mx_octopole/i],
    ['argentina', /Argentina_concrete_poles/i],
    ['new-zealand', /NZ_poles/i],
    ['greece', /gr_poletop/i],
  ],
  language: [
    ['united-states', /americanspelling/i],
    ['canada', /Canada_British_English/i],
    ['brazil', /Portuguese\.png/i],
    ['egypt', /Arabic\.png/i],
    ['greece', /gr_language/i],
    ['russia', /cyrillic/i],
    ['japan', /^5\.png$/i],
    ['south-korea', /kr_script/i],
    ['germany', /German\.png/i],
    ['france', /1_language/i],
  ],
  plates: [
    ['united-states', /us_licenceplates_map/i],
    ['united-kingdom', /United_Kingdom_License_P/i],
    ['france', /1_licenceplate2/i],
    ['netherlands', /Netherlands_plate/i],
    ['italy', /it_licenceplate/i],
    ['switzerland', /Switzerland_License_Plat/i],
    ['japan', /^11\.png$/i],
    ['china', /cn_licenceplate/i],
    ['brazil', /Brazil_License_Plate/i],
    ['kenya', /Kenya_License_Plate/i],
  ],
  roadcraft: [
    ['united-states', /road_lines\.png/i],
    ['canada', /Road_lines\.png/i],
    ['brazil', /doubleyellow/i],
    ['argentina', /Argentina_roadlines/i],
    ['mexico', /mx_roadlines/i],
    ['australia', /round\.png/i],
    ['japan', /^12\.png$/i],
    ['south-korea', /kr_yellow_middle_line/i],
    ['thailand', /th_concrete_roads/i],
    ['netherlands', /Road_lines\.png/i],
    ['poland', /Poland-road-lines/i],
    ['italy', /it_roadlines/i],
    ['france', /Long_dashes/i],
    ['south-africa', /Road_lines\.png/i],
  ],
  ground: [
    ['botswana', /bw_landscape/i],
    ['ghana', /ghana_landscape/i],
    ['mali', /Arid_landscape/i],
    ['tunisia', /oliveplantations/i],
    ['cambodia', /Stilt_houses/i],
    ['albania', /Italian_style_buildings/i],
    ['greece', /gr_minichurches/i],
    ['hungary', /hu_houses/i],
    ['turkey', /tr_apartmentblocks/i],
    ['russia', /urbanapartmentblock/i],
    ['netherlands', /Tree-lined_roads_2/i],
    ['costa-rica', /cr_landscape/i],
    ['brazil', /redtile/i],
    ['singapore', /raintrees/i],
    ['united-states', /mobile_home/i],
  ],
  camera: [
    ['macau', /^gen2\.png$/i],
    ['mexico', /mx_gen2/i],
    ['canada', /Canada_gen_2/i],
    ['czechia', /cz_antenna/i],
    ['spain', /Gen_4_cars/i],
    ['switzerland', /^Lowcam\.png$/i],
  ],
};

/* Regional cues that mark a clue as a deep-cut, region-guessing tell. */
const DEEP_RE = new RegExp(
  [
    '\\b(prefecture|province|provincial|county|municipality|oblast|krai|district)\\b',
    '\\bstates? of [A-Z]',
    "\\bstate's\\b",
    '\\b[A-Z][a-z]+ (region|province|prefecture|state|county|peninsula|island|valley|mountains|plain|plains)\\b',
    '\\b(island|islands|peninsula) of [A-Z]',
    '\\bregion(s)? of [A-Z]',
    '\\b(north|south|east|west|centre|center) of (the country|[A-Z][a-z]+)',
    '\\b(northern|southern|eastern|western|central) (part|half|coast|region|province|state|island|slope|lowland|highland|border|tip|end|side|area|valley|desert|plain|plains|peninsula|provinces|states|islands)',
    '\\b(northern|southern|eastern|western) [A-Z][a-z]+',
    '\\b(in|on|along|near|around|from) the (far )?(north|south|east|west|centre|center|interior|highlands|lowlands|coast|border)\\b',
    '\\b(certain|some) (parts|areas|regions) of\\b',
    '\\b(city|town|village|port|capital) of [A-Z]',
    '\\bcity cent(er|re)\\b',
    '\\b(downtown|suburbs?|outskirts|harbou?r|waterfront|old town)\\b',
    '\\b[A-Z]{1,3}[- ]?\\d{1,3}\\b',
    '\\b(road|highway|route|motorway|autobahn|autoroute|interstate)\\s?\\d{1,3}\\b',
  ].join('|'),
);

const DEEP_KEYS = new Set([
  // bollards
  'united-states|Wyoming_Bollard.png',
  'united-states|Utah_bollard.png',
  'united-states|black paddle bollard.png',
  'united-states|Wisconsin_Bollard_Hint.png',
  'reunion|City_Bollards.png',
  'australia|short_bollard.png',
  'australia|WA_bollard.png',
  'australia|WA_stripy_bollard.png',
  'australia|qld_bollard.png',
  'new-zealand|nz_blackstripedbollard.png',
  'canada|Alberta_bollard.png',
  'canada|Canada_Map16.png',
  'canada|Quebec_bollard_v2.png',
  'germany|Baden_bollard.png',
  'cyprus|Cyprus Paphos Forest.png',
  'ukraine|Polish_bollards.png',
  'united-kingdom|Indicator-template-UK1.png',
  'sweden|sk_C3_A5ne_pollare.png',
  'indonesia|Copy_of_Copy_of_Indonesia_hint_2.png',
  'mexico|mx_nayaritbollard.png',
  // poles
  'united-states|23us_wisconsinmichiganpolesticker.png',
  'south-africa|WC_A_shape_pole_tops.png',
  'south-africa|Kwasulu_Natal_Pole_TOp.png',
  'australia|Stobie_pole.png',
  'new-zealand|nz_metalextentionpole.png',
  'brazil|br_polesupport.png',
  'colombia|Colombia_Antiqoia_pole_meta.png',
  'dominican-republic|Santo_Domingo_Striped_Poles.png',
  'canada|Perpendicular_Insulators.png',
  'canada|Infrastructure_-_SK_Alternating_Pole_Tops.png',
  'japan|Japan Pole Reflector.jpg',
  'thailand|oneinsulator.png',
  'croatia|long_bois.png',
  'north-macedonia|City-Stickers-FYROM.png',
  'india|in_gujaratholeypole.png',
  'mexico|mx_asymmetricpoles.png',
  'indonesia|Nusa_poles.png',
  'philippines|2_manilapoletop.png',
  'uganda|ug_queenlizpavedroad.png',
  // signs
  'united-states|Doubled_Signpost.png',
  'argentina|LaPampa_Chevrons_Hint.png',
  'japan|37.png',
  'taiwan|chevroncurve2.png',
  'laos|la_luangprabangsignback.png',
  'dominican-republic|Santo_Domingo_ADN_Signs.png',
  'united-arab-emirates|ae_dubaisign.png',
  'thailand|chiangraistreetsign.png',
  'belarus|Street_signs.png',
  'kazakhstan|Kazakhstan_Street_Signs_V3.png',
  'isle-of-man|8.png',
  'liechtenstein|Arrow_Signs.png',
  'liechtenstein|Blue_Signs_Outline.png',
  'malta|Valletta_Blue_Signs.png',
  'belgium|Belgium_Warning_Signs.png',
  // language
  'india|in_languagehindi.png',
  'belgium|talenmap2_nobg.png',
  'switzerland|ch_languages.png',
  'united-kingdom|Welsh.png',
  // plates
  'australia|aus_license_plates.png',
  'south-africa|ZA-map21.png',
  'canada|ca_license_plates_updated.png.png',
  'germany|b3579ba53fa81de27ea0f3a4bea4a72b--german-heraldry-german-symbols.jpg',
  'alaska|ak_licenceplates.png',
  'hawaii|hi_plate.png',
  'pakistan|pk_licenceplate.png',
  // roadcraft
  'united-states|Wide_lines_updated.png',
  'australia|NSW_guardrail_ending.png',
  'brazil|NEroads.png',
  'peru|3.28b.png',
  'canada|ca_albertaguardrail.png',
  'laos|Conservation_area_map1.png',
  'philippines|2_baguioconcreteguardrail.png',
  'mongolia|3._townchoibalsan.png',
  'oman|22.png',
  'belarus|by_pavement.png',
  'cyprus|Cyprus Blue Lines.png',
  'ireland|Donegal_Gen_4_roads.png',
  'malta|Gozo_Guardrails.png',
  'north-macedonia|Strumica-Kerbs-FYROM.png',
  'mexico|mx_tabascowhitelines.png',
  'spain|Roadlines_infographic.png',
  'spain|Ceuta_guardrail.png',
  'lebanon|lb_beirutcoast.png',
  // ground
  'france|2_brittanyhouses.png',
  'united-states|rocky_mtn_final.png',
  'indonesia|id_oilpalm_v2.png',
  'uganda|ug_kidepo.png',
  'indonesia|Sumba_Savannah_gen4.png',
  'france|2_sunflower.png',
  'panama|panamacity_new.png',
  'new-zealand|nz_fruitfarms.png',
  // camera
  'italy|it_exclave.png',
  'indonesia|Black_Car_Gen_3_Map_Hint.png',
  'france|3_gen3antenna.jpeg',
  'montenegro|me_riftmap_v2.png',
  'russia|18.png',
  'uganda|ug_npcar.png',
  'uruguay|uru_truck_distr.png',
]);

/* Sub-national place cues: a capitalized place name after a locative phrase that
 * is not a country, continent, language or demonym ("found in Nevada", "unique to
 * Kansas", "in the canton of Glarus"). Catches state/province/prefecture/city
 * tells that DEEP_RE misses while leaving national mentions at Core. */
const REGION_COUNTRY_NAMES = (() => {
  const names = new Set();
  for (const c of worldCountries) {
    for (const n of [c.name.common, c.name.official, c.region, c.subregion, ...(c.altSpellings || [])]) {
      if (n) names.add(String(n).toLowerCase());
    }
  }
  return names;
})();

const PLACE_STOP = new Set(
  (
    'english spanish french german italian dutch portuguese russian arabic chinese japanese korean turkish greek polish ' +
    'swedish norwegian danish finnish czech hungarian romanian bulgarian serbian croatian thai vietnamese indonesian malay ' +
    'hindi persian hebrew georgian armenian latin cyrillic google street view earth shell toyota honda ford total esso audi ' +
    'bmw mercedes volkswagen nissan mazda subaru suzuki mitsubishi chevrolet tesla hyundai kia volvo peugeot renault fiat ' +
    'opel skoda seat dacia summer winter autumn spring january february march april may june july august september october ' +
    'november december monday tuesday wednesday thursday friday saturday sunday generation note notes tip north south east ' +
    'west northern southern eastern western central america europe asia africa oceania antarctic arctic atlantic pacific ' +
    'indian mediterranean baltic balkan caribbean scandinavia siberia patagonia amazon sahara alps himalayas rockies andes ' +
    'urals its it they this that these those there here most many some all both each every no not only also often usually ' +
    'sometimes rarely always never one two three four five six seven eight nine ten first second third last next other ' +
    'another same such than then when where which while with without within across through during before after above below ' +
    'between among around near along inside outside over under again further once very just about into onto upon from per ' +
    'via meta atlas plonk geohints geoguessr streetview maps map camera gen generations car cars truck trucks follow walking ' +
    'trekker tripod smallcam lowcam ari official unofficial region regions state states city cities town towns village county ' +
    'province district area zone side part national parks park step steps catalan basque galician welsh scottish irish breton ' +
    'corsican alsatian frisian flemish kurdish tamil punjabi bengali urdu marathi telugu malayalam kannada sinhala tibetan ' +
    'mongolian kazakh uzbek tajik turkmen kyrgyz azeri pashto dari amharic swahili zulu xhosa afrikaans somali hausa yoruba ' +
    'igbo malagasy maori hawaiian samoan tongan fijian'
  ).split(/\s+/),
);

const PLACE_RE =
  /\b(?:in|on|near|around|across|throughout|outside|within|unique to|found only in|only in|native to|specific to|endemic to|exclusive to)\s+(?:the\s+)?(?:(?:canton|state|province|region|department|prefecture|county|district|oblast|krai|commune|municipality)\s+of\s+)?((?:[A-Z][A-Za-zÀ-ÿ'-]+)(?:\s+[A-Z][A-Za-zÀ-ÿ'-]+){0,3})/g;

const DEMONYM_RE = /(ian|ean|ese|ish|ic|ist|i)$/i;

export function looksRegional(plainText = '') {
  PLACE_RE.lastIndex = 0;
  let m;
  while ((m = PLACE_RE.exec(plainText))) {
    const words = m[1].split(/\s+/);
    let prefix = '';
    let rejected = false;
    for (let k = 1; k <= words.length; k++) {
      prefix = words.slice(0, k).join(' ').toLowerCase();
      if (REGION_COUNTRY_NAMES.has(prefix)) {
        rejected = true;
        break;
      }
    }
    if (rejected) continue;
    const first = words[0];
    const low = first.toLowerCase();
    if (low.length < 3 || PLACE_STOP.has(low) || REGION_COUNTRY_NAMES.has(low) || DEMONYM_RE.test(first)) continue;
    return true;
  }
  return false;
}

const NOT_DEEP_KEYS = new Set([
  // bollards
  'azores|portugueseinfra_az.png',
  'san-marino|San_Marino_Italian_infrastructure.png',
  'uruguay|Bollards_and_barriers.png',
  'france|Medium_bollard.png',
  'france|Rare_bollard.png',
  'mexico|mx_bollard.png',
  'sri-lanka|Bollard.png',
  'cambodia|Bollards.png',
  'kazakhstan|7.png',
  // poles
  'madeira|portugueseinfra_ma.png',
  'uruguay|Trident_pole.png',
  'hungary|hu_pole.png',
  'vietnam|vn_trapezoidpoletop.png',
  'south-africa|Bird_poles.png',
  'argentina|Argentina_wooden_poles.png',
  'peru|Peru_pole_paint.png',
  'eswatini|Copy_of_Untitled_Design__2830_29.png',
  'costa-rica|cr_insulator2',
  'indonesia|Copy_of_IndoPoles_copy.png',
  'indonesia|If_you_are_reading_this_have_a_nice_day.png',
  // signs
  'south-africa|Road_signs2.png',
  'south-africa|Chevrons.png',
  'australia|au_green_signs.webp',
  'albania|Chevron.png',
  'jersey|Cycling_route_signs.png',
  'netherlands|Street_sign.png',
  // language
  'south-africa|Languages.png',
  'bangladesh|bd_language.png',
  'sri-lanka|Sri_Lanka_scripts.png',
  'andorra|Andorra_Catalan.png',
  'austria|at_language.png',
  'hungary|hu_language.png',
  'jersey|French_locality_names.png',
  'netherlands|nl_language.png',
  // plates
  'botswana|Botswana_License_Plate.png',
  'namibia|0.png',
  'croatia|Croatia_License_Plate.png',
  // roadcraft
  'lesotho|Road_lines.png',
  'lesotho|Triple_road_lines.png',
  'namibia|3.png',
  'turkey|tr_guardrails.png',
  'faroe-islands|fo_reflector.png',
  'greece|gr_yellowroadlines.png',
  'san-marino|San_Marino_divided_road.png',
  'australia|au_strips.webp',
  'cocos-islands|Bantam_Pavement.png',
  'cocos-islands|Runway.png',
  'hawaii|hi_reflector.png',
  'us-minor-outlying-islands|midway_roughrunway.png',
  'israel-west-bank|ilps_guardrails.png',
  'montenegro|me_abguardrail.png',
  // ground
  'reunion|General_Landscape.png',
  'lesotho|Lesotho_mountains.png',
  'albania|Landscape.png',
  'montenegro|General_Landscape.png',
  'russia|birchtree.png',
  'pitcairn-islands|pn_adamstown.png',
  'vanuatu|Village.png',
  // camera
  'albania|Smallcam.png',
  'montenegro|Smallcam.png',
  'north-macedonia|Smallcam.png',
  'lesotho|Car_meta.png',
  'serbia|image.png',
  'south-africa|Untitled_design20.png',
]);

export function tabForTip(t) {
  const tags = t.tags || [];
  if (tags.includes('bollard')) return 'bollards';
  if (tags.includes('pole')) return 'poles';
  if (tags.includes('language')) return 'language';
  if (tags.includes('license plates')) return 'plates';
  if (tags.includes('chevron/sign')) return 'signs';
  if (tags.includes('roadline') || tags.includes('guardrail')) return 'roadcraft';
  if (tags.includes('landscape') || tags.includes('architecture') || tags.includes('vegetation')) return 'ground';
  if (tags.includes('coverage') || tags.includes('moving info')) return 'camera';
  return null;
}

export function classifyLevel(t, tab, extras = {}) {
  const kind = tab || tabForTip(t);
  const slug = t.slug;
  const file = base(t.sourceImage || t.imageSource || '');
  const key = `${slug}|${file}`;

  const starterRules = kind === 'signs' ? STARTER.signs : STARTER[kind];
  if (starterRules && starterRules.some(([s, re]) => s === slug && re.test(file))) return TIER.STARTER;
  if (kind === 'signs' && ['stop', 'yield'].includes(signTypeFor(t))) return TIER.STARTER;

  const stop = extras.primaryStop || t._stop || '';
  if (DEEP_KEYS.has(key)) return TIER.DEEP;
  if (NOT_DEEP_KEYS.has(key)) return TIER.CORE;
  if (DEEP_RE.test(plain(t.text || []))) return TIER.DEEP;
  if (looksRegional(plain(t.text || []))) return TIER.DEEP;
  return TIER.CORE;
}
