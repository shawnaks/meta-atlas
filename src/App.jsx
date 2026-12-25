import { useEffect, useMemo, useState } from 'react';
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

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [level, setLevel] = useState(readStoredLevel);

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

  const { tab, target } = route;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.title = `${TAB_BY_ID[tab]?.title || 'Meta Atlas'} — Meta Atlas`;
  }, [tab, target]);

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
      <Header activeTab={tab} totals={totals} level={level} onLevelChange={setLevel} />
      <main id="main" key={tab} className="tab-view">
        {tab === 'home' && <Basecamp atlas={atlas} level={level} />}
        {tab === 'bollards' && <Bollards atlas={atlas} level={level} />}
        {tab === 'poles' && <Poles atlas={atlas} level={level} />}
        {tab === 'signage' && <Signage atlas={atlas} level={level} target={target} />}
        {tab === 'roadcraft' && <Roadcraft atlas={atlas} level={level} target={target} />}
        {tab === 'ground' && <Ground atlas={atlas} level={level} target={target} />}
        {tab === 'camera' && <Camera atlas={atlas} level={level} target={target} />}
        {tab === 'quiz' && <Quiz atlas={atlas} level={level} />}
        {tab === 'atlas' && <Atlas atlas={atlas} targetSlug={target} level={level} />}
        {tab === 'geohints' && <GeoHints atlas={atlas} level={level} target={target} />}
        {tab === 'manual' && <Manual atlas={atlas} level={level} />}
      </main>
      <Footer totals={totals} />
    </div>
  );
}
