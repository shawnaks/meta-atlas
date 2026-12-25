export const TABS = [
  { id: 'home', label: 'Basecamp', icon: 'compass', accent: '#C6F13C', title: 'Meta Atlas' },
  { id: 'bollards', label: 'Bollards', icon: 'bollard', accent: '#C6F13C', title: 'Bollards' },
  { id: 'poles', label: 'Poles', icon: 'pole', accent: '#FF6B35', title: 'Poles' },
  { id: 'signage', label: 'Signage', icon: 'sign', accent: '#2D4BF5', title: 'Signage' },
  { id: 'roadcraft', label: 'Roadcraft', icon: 'road', accent: '#FFD23F', title: 'Roadcraft' },
  { id: 'ground', label: 'Ground', icon: 'ground', accent: '#17A67C', title: 'Ground Truth' },
  { id: 'camera', label: 'Camera', icon: 'camera', accent: '#E14A2F', title: 'Camera & Coverage' },
  { id: 'quiz', label: 'Quiz', icon: 'quiz', accent: '#C6F13C', title: 'Quiz' },
  { id: 'atlas', label: 'Atlas', icon: 'globe', accent: '#F3F5EC', title: 'Country Atlas' },
  { id: 'geohints', label: 'GeoHints', icon: 'grid', accent: '#7FD1AE', title: 'GeoHints' },
  { id: 'manual', label: 'Field Manual', icon: 'book', accent: '#B9D8C4', title: 'Field Manual' },
];

export const TAB_BY_ID = Object.fromEntries(TABS.map((t) => [t.id, t]));
