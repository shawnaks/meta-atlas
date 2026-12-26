/**
 * Country focus: restrict every tab to one guide, and match Plonk It guide
 * titles against the country names used by the GeoHints sheets.
 */

export const CONTINENT_ORDER = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Antarctica'];

/** Keep only clues from one country (or everything when no country is focused). */
export const focusPool = (items, country) => (country ? (items || []).filter((i) => i.slug === country) : items || []);

/** Resolve the focused guide object, or null. */
export const focusGuideFor = (atlas, country) => (country ? atlas.guides.find((g) => g.slug === country && g.isLocation) || null : null);

// Atlas guide titles that differ from the GeoHints country name once both are normalised.
// Region guides share their parent country's GeoHints sheets.
const GEO_ALIASES = {
  'united states of america': 'united states',
  'us virgin islands': 'united states virgin islands',
  'us minor outlying islands': 'united states minor outlying islands',
  'south georgia and sandwich islands': 'south georgia and the south sandwich islands',
  'cocos islands': 'cocos keeling islands',
  antarctica: 'antarctica mcmurdo station',
  macau: 'macao',
  czechia: 'czech republic',
  svalbard: 'svalbard and jan mayen',
  alaska: 'united states',
  hawaii: 'united states',
  azores: 'portugal',
  madeira: 'portugal',
  'israel and the west bank': 'israel',
};

const normGeo = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Normalised, alias-resolved GeoHints country key for an atlas title or GeoHints name. */
export function geoKey(name) {
  const key = normGeo(name);
  return GEO_ALIASES[key] || key;
}

/** True when a GeoHints country name belongs to the given atlas guide title. */
export function geoMatches(guideTitle, geoName) {
  return geoKey(guideTitle) === geoKey(geoName);
}
