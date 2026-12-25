import { TAB_BY_ID } from '../tabsConfig.js';
import TabIcon from './TabIcon.jsx';

export default function ChapterHead({ tabId, title, deck, accent, theme = 'light', stats = [], children, className = '' }) {
  const tab = TAB_BY_ID[tabId];
  return (
    <header className={`chapter-head chapter-head--${theme} ${className}`} style={{ '--ch-accent': accent || tab?.accent || 'var(--lime)' }}>
      <div className="shell chapter-head-inner">
        <div className="chapter-title-wrap">
          <span className="chapter-icon" aria-hidden="true">
            <TabIcon name={tab?.icon || 'compass'} size={32} />
          </span>
          <h1>{title}</h1>
        </div>
        <div className="chapter-side">
          {deck && <p className="chapter-deck">{deck}</p>}
          {stats.length > 0 && (
            <ul className="chapter-stats" aria-label="Section summary">
              {stats.map((s) => (
                <li key={s.label}>
                  <b>{s.value}</b>
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {children}
    </header>
  );
}
