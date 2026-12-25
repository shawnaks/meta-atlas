/** Display labels for the road-sign subtypes classified by scripts/sign-types.mjs. */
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

export const SIGN_TYPE_LABELS = Object.fromEntries(SIGN_TYPES.map((t) => [t.id, t.label]));
