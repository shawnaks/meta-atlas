import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import atlas from './data/atlas.json';
import { TABS, TAB_BY_ID } from './tabsConfig.js';
import { DEFAULT_LEVEL, LEVEL_BY_ID } from './lib/levels.js';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import Basecamp from './tabs/Basecamp.jsx';
import Bollards from './tabs/Bollards.jsx';
import Poles from './tabs/Poles.jsx';
import Signage from './tabs/Signage.jsx';
import Roadcraft from './tabs/Roadcraft.jsx';
import Ground from './tabs/Ground.jsx';
import Camera from './tabs/Camera.jsx';
import Quiz from './tabs/Quiz.jsx';
import Atlas from './tabs/Atlas.jsx';
import GeoHints from './tabs/GeoHints.jsx';
import Manual from './tabs/Manual.jsx';

const VALID = new Set(TABS.map((t) => t.id));
const LEVEL_KEY = 'meta-atlas-level';
const COUNTRY_KEY = 'meta-atlas-country';
const COUNTRY_GUIDES = atlas.guides.filter((g) => g.isLocation).sort((a, b) => a.title.localeCompare(b.title));
const COUNTRY_TITLE = Object.fromEntries(COUNTRY_GUIDES.map((g) => [g.slug, g.title]));

function parseHash() {
  const raw = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
  const [first, ...rest] = raw.split('/');
  const tab = VALID.has(first) ? first : 'home';
  return { tab, target: rest.length ? rest.join('/') : null };
}

function readStoredLevel() {
  try {
    const saved = window.localStorage.getItem(LEVEL_KEY);
    return LEVEL_BY_ID[saved] ? saved : DEFAULT_LEVEL;
  } catch {
    return DEFAULT_LEVEL;
  }
}

function readStoredCountry() {
  try {
    const saved = window.localStorage.getItem(COUNTRY_KEY);
    return saved && COUNTRY_TITLE[saved] ? saved : '';
  } catch {
    return '';
  }
}

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [level, setLevel] = useState(readStoredLevel);
  const [country, setCountry] = useState(readStoredCountry);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LEVEL_KEY, level);
    } catch {
      /* storage can be blocked; the dropdown still works for this visit */
    }
    document.documentElement.dataset.level = level;
  }, [level]);

  useEffect(() => {
    try {
      if (country) window.localStorage.setItem(COUNTRY_KEY, country);
      else window.localStorage.removeItem(COUNTRY_KEY);
    } catch {
      /* storage can be blocked; the dropdown still works for this visit */
    }
    document.documentElement.dataset.country = country || 'all';
  }, [country]);

  const { tab, target } = route;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const tabTitle = tab === 'home' ? '' : TAB_BY_ID[tab]?.title || '';
    const countryName = COUNTRY_TITLE[country];
    if (tab === 'home' && !countryName) {
      document.title = 'Meta Atlas — GeoGuessr metas, re-cut by clue';
    } else {
      document.title = [tabTitle, countryName, 'Meta Atlas'].filter(Boolean).join(' · ');
    }
  }, [tab, target, country]);

  const totals = useMemo(
    () => ({
      guides: atlas.meta.guidesRead,
      specimens: atlas.meta.specimens,
      updatedLabel: atlas.meta.updatedLabel,
    }),
    [],
  );

  return (
    <div className={`app app--${tab}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header
        activeTab={tab}
        totals={totals}
        level={level}
        onLevelChange={setLevel}
        country={country}
        countryGuides={COUNTRY_GUIDES}
        onCountryChange={setCountry}
      />
      {country && (
        <div className="focus-bar" role="status">
          <div className="shell focus-bar-inner">
            <span className="focus-bar-tag">Country focus</span>
            <strong>{COUNTRY_TITLE[country]}</strong>
            <span className="focus-bar-text">Every field tab is cut to this country only.</span>
            <button type="button" className="focus-bar-clear" onClick={() => setCountry('')}>
              <X size={13} strokeWidth={2.6} /> Show all countries
            </button>
          </div>
        </div>
      )}
      <main id="main" key={tab} className="tab-view">
        {tab === 'home' && <Basecamp atlas={atlas} level={level} country={country} />}
        {tab === 'bollards' && <Bollards atlas={atlas} level={level} country={country} />}
        {tab === 'poles' && <Poles atlas={atlas} level={level} country={country} />}
        {tab === 'signage' && <Signage atlas={atlas} level={level} target={target} country={country} />}
        {tab === 'roadcraft' && <Roadcraft atlas={atlas} level={level} target={target} country={country} />}
        {tab === 'ground' && <Ground atlas={atlas} level={level} target={target} country={country} />}
        {tab === 'camera' && <Camera atlas={atlas} level={level} target={target} country={country} />}
        {tab === 'quiz' && <Quiz atlas={atlas} level={level} country={country} onCountryChange={setCountry} />}
        {tab === 'atlas' && <Atlas atlas={atlas} targetSlug={target} level={level} country={country} onCountryChange={setCountry} />}
        {tab === 'geohints' && <GeoHints atlas={atlas} level={level} target={target} country={country} onCountryChange={setCountry} />}
        {tab === 'manual' && <Manual atlas={atlas} level={level} />}
      </main>
      <Footer totals={totals} />
    </div>
  );
}
