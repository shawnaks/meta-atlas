/**
 * Classifies each road-sign clue into a sign subtype used by the Signage tab
 * and its sign-type subpages. Order matters: overrides and strong pre-checks
 * first (traffic lights, bus/tram stops), then specific families (stop, yield,
 * chevrons, crossings, speed limits, warnings, road numbering, street signs,
 * directional, signposts/backs) and finally other.
 */

export const SIGN_TYPES = [
  { id: 'stop', label: 'Stop signs' },
  { id: 'yield', label: 'Yield & give way' },
  { id: 'chevrons', label: 'Chevrons' },
  { id: 'crossings', label: 'Crossings' },
  { id: 'warnings', label: 'Warnings' },
  { id: 'speed-limits', label: 'Speed limits' },
  { id: 'directional', label: 'Directional & towns' },
  { id: 'road-numbers', label: 'Road numbering' },
  { id: 'traffic-lights', label: 'Traffic lights' },
  { id: 'street-signs', label: 'Street signs' },
  { id: 'signposts-backs', label: 'Signposts & backs' },
  { id: 'bus-stops', label: 'Bus & tram stops' },
  { id: 'other-signs', label: 'Other signs' },
];

const OVERRIDES = {
  'argentina|LaPampa_Chevrons_Hint.png': 'chevrons',
  'australia|Wa1.PNG': 'signposts-backs',
  'bolivia|1_signpost.png': 'signposts-backs',
  'canada|Bilingual Street Signs.png': 'street-signs',
  'costa-rica|dL93E6u.png': 'signposts-backs',
  'cyprus|Cyprus TownEntry.png': 'directional',
  'france|1_roadnumber.png': 'road-numbers',
  'germany|Germany_SignBacks_Map_V2.png': 'signposts-backs',
  'germany|Germany_SignBacks_map_2_.png': 'signposts-backs',
  'iceland|Iceland-road-numbering-map.png': 'road-numbers',
  'italy|it_blacksignback.png': 'signposts-backs',
  'jersey|UK_style_infrastructure.png': 'other-signs',
  'luxembourg|Town_entry_sign.png': 'directional',
  'malaysia|directionalsign.png': 'directional',
  'netherlands|nl_signedges.png': 'signposts-backs',
  'new-zealand|8uDt5G4.png': 'signposts-backs',
  'romania|ro_townentry.png': 'directional',
  'singapore|Singapore_Sentosa.png': 'signposts-backs',
  'spain|Round_singpost.png': 'signposts-backs',
  'south-africa|za_redsticker.png': 'signposts-backs',
  'sweden|r_C3_B6dgulinfrastruktur.png': 'other-signs',
  'united-states|31us_okmarker.png': 'road-numbers',
  'united-states|wordysigns.png': 'other-signs',
  'vietnam|vn_signpost.png': 'signposts-backs',
  'australia|au_green_signs.webp': 'directional',
  'austria|Bus_stop_signs.png': 'bus-stops',
  'belgium|Blue_sign.png': 'other-signs',
  'botswana|Blue_road_signs.png': 'other-signs',
  'brazil|Black_sign_back.png': 'signposts-backs',
  'canada|Canada_less_wordy_signs.png': 'other-signs',
  'canada|Canada_maximum_sign.png': 'speed-limits',
  'estonia|Bus_stop_sign.png': 'bus-stops',
  'france|Signs_border.png': 'other-signs',
  'hong-kong|road_signs.png': 'other-signs',
  'ireland|Pedestrian_signs_2.png': 'crossings',
  'japan|16.png': 'other-signs',
  'lithuania|Bus_stop_sign_Lithuania.png': 'bus-stops',
  'luxembourg|Bus_stop_sign.png': 'bus-stops',
  'malta|Valletta_Blue_Signs.png': 'street-signs',
  'norway|no_roadsigns.png': 'other-signs',
  'panama|11.png': 'other-signs',
  'south-korea|kr_yellow_road_signs.png': 'warnings',
  'spain|Flat_signpost.png': 'signposts-backs',
  'switzerland|ch_sign_border.png': 'other-signs',
  'thailand|Road_Number_Signs.png': 'road-numbers',
  'vietnam|vn_roadsigncolour.png': 'other-signs',
};

const RULES = [
  {
    id: 'traffic-lights',
    re: /\b(traffic[ _-]?lights?|trafficlight|traffic[ _-]?signals?|stop ?lights?|stoplight)\b/i,
  },
  {
    id: 'stop',
    re: /\b(stop[ _-]?signs?|stop[ _-]?sign\b|\bstopsigns?\b|\bberhenti\b|\balto\b|\bpares?\b|\barr[êe]t\b|\bdur\b|il_stopsign)/i,
  },
  {
    id: 'yield',
    re: /\b(yield[ _-]?signs?|give[ _-]?way(?:[ _-]?signs?)?|priority[ _-]?signs?|cede[ _-]?the[ _-]?way)\b/i,
  },
  { id: 'chevrons', re: /chevron/i },
  {
    id: 'crossings',
    re: /\b(pedestrian|crossing|crosswalk|zebra|railway[ _-]?crossing|railroad[ _-]?crossing|level[ _-]?crossing)\b/i,
  },
  {
    id: 'speed-limits',
    re: /\b(speed[ _-]?limits?|speed[ _-]?signs?|speedsign|speed[ _-]?cameras?|speed[ _-]?traps?|\d{2,3}[ _-]?(?:km\/?h|mph))\b/i,
  },
  {
    id: 'warnings',
    re: /\b(warning[ _-]?signs?|warning sign|hazard|winding[ _-]?road|curve[ _-]?sign|steep[ _-]?(grade|hill)|road[ _-]?narrows|slippery[ _-]?road|animal[ _-]?warning|caution)\b/i,
  },
  {
    id: 'road-numbers',
    re: /\b(road[ _-]?numbers?|route[ _-]?numbers?|highway[ _-]?numbers?|road[ _-]?numbering|highway[ _-]?numbering|route[ _-]?numbering|numbered[ _-]?(?:roads?|routes?|highways?|interstates?)|(?:even|odd)[ -]?numbered|(?:highway|route|road|county|state|interstate)[ _-]?shields?|roadshields?|shields? (?:are|is) (?:used )?(?:for|on|to (?:mark|indicate|show|denote))[^.]{0,30}(?:roads?|routes?|highways?)|prefecture[ _-]?roads?|township[ _-]?roads?|waystones?|milestones?|kilomet(?:er|re)s?|km[ _-]?markers?|kmmarker|hectomet(?:er|re)|bridge[ _-]?markers?|route[ _-]?markers?|road[ _-]?markers?|first[ _-]?digit|roads? (?:that )?(?:start|begin)(?:s|ing)? with (?:the )?(?:letters?|numbers?)|two-letter abbreviation)\b/i,
  },
  {
    id: 'street-signs',
    re: /\b(street[ _-]?(sign|name)s?|streetsigns?|street names?|street ?sign)\b/i,
  },
  {
    id: 'directional',
    re: /\b(direction(?:al)?[ _-]?signs?|directionalsign|direction[ _-]?signs?|town[ _-](entry|entrance|sign)s?|entry[ _-]?signs?|city[ _-]?signs?|green signs? with white arrows|signs? with white arrows)\b/i,
  },
  {
    id: 'signposts-backs',
    re: /\b(sign[ _-]?posts?|singposts?|sign[ _-]?backs?|signbacks?|backs? of (?:the )?(?:regular |road )?signs?|on the back|backs? (?:are|is|painted|have|often)|black traffic sign bottom|sign bottoms?|sign holders?)\b/i,
  },
];

const base = (p = '') => String(p).split('/').pop();

export function signTypeFor(t) {
  const key = `${t.slug}|${base(t.sourceImage || t.imageSource || '')}`;
  if (OVERRIDES[key]) return OVERRIDES[key];
  const text = (t.text || []).join(' ');
  // Bus and tram stops are their own family; keep them out of "stop signs".
  if (/bus[ _-]?stop|busstop|busstopp|busskylt|busskurer|busskur|bus[ _-]?shelter|tram[ _-]?stop|tramstop/i.test(key)) return 'bus-stops';
  if (/^[^.]{0,130}\b(bus|tram)[ _-]?(?:stops?|shelters?)\b/i.test(text)) return 'bus-stops';
  const hay = `${text} ${key}`;
  for (const rule of RULES) if (rule.re.test(hay)) return rule.id;
  return 'other-signs';
}
