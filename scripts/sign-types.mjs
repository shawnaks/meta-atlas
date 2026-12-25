/**
 * Classifies each road-sign clue into a sign subtype used by the Signage tab.
 * Order matters: overrides first, then stop/yield, chevrons, directional,
 * route markers, street signs, signposts/backs, warning/limit signs, other.
 */

export const SIGN_TYPES = [
  { id: 'stop-yield', label: 'Stop & yield' },
  { id: 'chevrons', label: 'Chevrons' },
  { id: 'directional', label: 'Directional & towns' },
  { id: 'route-markers', label: 'Route & km markers' },
  { id: 'signposts-backs', label: 'Signposts & backs' },
  { id: 'street-signs', label: 'Street signs' },
  { id: 'warning-limits', label: 'Warnings & limits' },
  { id: 'other', label: 'Other signs' },
];

const OVERRIDES = {
  'argentina|LaPampa_Chevrons_Hint.png': 'chevrons',
  'australia|au_green_signs.webp': 'directional',
  'austria|Bus_stop_signs.png': 'other',
  'belgium|Blue_sign.png': 'other',
  'botswana|Blue_road_signs.png': 'other',
  'brazil|Black_sign_back.png': 'signposts-backs',
  'canada|Canada_less_wordy_signs.png': 'other',
  'canada|Canada_maximum_sign.png': 'warning-limits',
  'south-korea|kr_yellow_road_signs.png': 'warning-limits',
  'estonia|Bus_stop_sign.png': 'other',
  'france|Signs_border.png': 'other',
  'hong-kong|road_signs.png': 'other',
  'ireland|Pedestrian_signs_2.png': 'warning-limits',
  'japan|16.png': 'other',
  'lithuania|Bus_stop_sign_Lithuania.png': 'other',
  'luxembourg|Bus_stop_sign.png': 'other',
  'malta|Valletta_Blue_Signs.png': 'street-signs',
  'norway|no_roadsigns.png': 'other',
  'panama|11.png': 'other',
  'spain|Flat_signpost.png': 'signposts-backs',
  'switzerland|ch_sign_border.png': 'other',
  'thailand|Road_Number_Signs.png': 'directional',
  'vietnam|vn_roadsigncolour.png': 'other',
};

const RULES = [
  {
    id: 'stop-yield',
    re: /\b(stop[ _-]?signs?|yield[ _-]?signs?|give[ -]?way( signs?)?|\balto\b|\bpares?\b)/i,
  },
  { id: 'chevrons', re: /chevron/i },
  {
    id: 'directional',
    re: /(direction(al)?[ _-]?signs?|directionalsign|town[ _-](entry|sign)|entry[ _-]sign|green signs with white arrows|signs with white arrows)/i,
  },
  {
    id: 'route-markers',
    re: /(waystones?|kilomet(re|er)|km[ _-]?markers?|kmmarker|highway[ _-]?shields?|route[ _-]?markers?|route[ _-]?signs?|road[ _-]?markers?|road[ _-]?number[ _-]?signs?)/i,
  },
  {
    id: 'street-signs',
    re: /(street[ _-]?(sign|name)s?|streetsigns?|street-sign|street names?)/i,
  },
  {
    id: 'signposts-backs',
    re: /(sign[ _-]?posts?|singposts?|sign[ _-]?backs?|signbacks?|backs? of (the )?(road )?signs?|backs? painted|on the back|black traffic sign bottom)/i,
  },
  {
    id: 'warning-limits',
    re: /(warning[ _-]?signs?|speed[ _-]?limit|speedsign|speed[ _-]?signs?|pedestrian[ _-]?(crossing[ _-]?)?signs?|crossing[ _-]?signs?|prohibition[ _-]?signs?)/i,
  },
];

const base = (p = '') => String(p).split('/').pop();

export function signTypeFor(t) {
  const key = `${t.slug}|${base(t.sourceImage || t.imageSource || '')}`;
  if (OVERRIDES[key]) return OVERRIDES[key];
  const text = (t.text || []).join(' ');
  const hay = `${text} ${key}`;
  for (const rule of RULES) if (rule.re.test(hay)) return rule.id;
  return 'other';
}
