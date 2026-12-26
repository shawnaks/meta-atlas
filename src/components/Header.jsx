import { useMemo } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { TABS } from '../tabsConfig.js';
import { LEVELS, levelInfo } from '../lib/levels.js';
import { CONTINENT_ORDER } from '../lib/countryFocus.js';
import TabIcon from './TabIcon.jsx';

function BrandMark() {
  return (
    <svg className="brand-mark" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" fill="var(--lime)" />
      <circle cx="20" cy="20" r="10.5" fill="none" stroke="var(--ink)" strokeWidth="1.9" />
      <path d="M9.5 20h21M20 9.5c3.3 3.1 4.8 6.6 4.8 10.5S23.3 27.4 20 30.5c-3.3-3.1-4.8-6.6-4.8-10.5S16.7 12.6 20 9.5Z" fill="none" stroke="var(--ink)" strokeWidth="1.7" />
      <circle cx="28" cy="12" r="4.6" fill="var(--orange)" stroke="var(--ink)" strokeWidth="1.8" />
    </svg>
  );
}

export default function Header({ activeTab, totals, level, onLevelChange, country = '', countryGuides = [], onCountryChange }) {
  const info = levelInfo(level);
  const countryGroups = useMemo(
    () =>
      CONTINENT_ORDER.map((c) => ({ continent: c, guides: countryGuides.filter((g) => g.continent === c) })).filter(
        (g) => g.guides.length,
      ),
    [countryGuides],
  );
  return (
    <header className="site-header">
      <div className="shell header-top">
        <a className="brand" href="#home" aria-label="Meta Atlas — home">
          <BrandMark />
          <span className="brand-word">Meta Atlas</span>
          <span className="brand-sub">GeoGuessr metas, re-cut by clue</span>
        </a>
        <div className="header-aside">
          <label className="level-picker" data-level={info.id}>
            <span className="level-picker-cap">
              <span className="level-cap-long">Player </span>level
            </span>
            <span className="level-picker-field">
              <select
                id="player-level"
                value={info.id}
                onChange={(e) => onLevelChange(e.target.value)}
                aria-label="Player level — changes how many and which clues every tab shows"
                title="Player level sets how deep every tab goes: New / Beginner = plain-language starter clues, Intermediate = country-level metas, Advanced = everything with deep regional cuts first."
              >
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
            </span>
          </label>
          <label className={`country-picker ${country ? 'is-on' : ''}`}>
            <span className="level-picker-cap country-cap">Country</span>
            <span className="level-picker-field">
              <select
                id="country-focus"
                value={country}
                onChange={(e) => onCountryChange?.(e.target.value)}
                aria-label="Country focus — restricts every tab to one country"
              >
                <option value="">All countries</option>
                {countryGroups.map(({ continent, guides }) => (
                  <optgroup key={continent} label={continent}>
                    {guides.map((g) => (
                      <option key={g.slug} value={g.slug}>
                        {g.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <ChevronDown size={15} strokeWidth={2.4} aria-hidden="true" />
            </span>
          </label>
          <span className="header-count">
            <strong>{totals.guides}</strong> guides indexed
          </span>
          <a className="header-source" href="https://www.plonkit.net/guide" target="_blank" rel="noreferrer">
            Source: Plonk It <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
      <nav className="tabbar" aria-label="Atlas sections">
        <div className="shell tabbar-inner">
          {TABS.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <a
                key={tab.id}
                href={`#${tab.id}`}
                className={`tab-link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                style={{ '--tab-accent': tab.accent }}
              >
                <TabIcon name={tab.icon} size={20} />
                <span>{tab.label}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
