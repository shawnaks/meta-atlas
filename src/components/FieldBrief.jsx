import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { briefFor } from '../data/levelBriefs.js';
import { levelInfo } from '../lib/levels.js';
import { TAB_BY_ID } from '../tabsConfig.js';

const BRIEF_KEY = 'meta-atlas-brief';

/** null = follow the level default; otherwise the visitor's explicit open/closed choice. */
function readBriefPref() {
  try {
    const v = window.localStorage.getItem(BRIEF_KEY);
    return v === 'open' || v === 'closed' ? v : null;
  } catch {
    return null;
  }
}

/**
 * Level-aware "field briefing" shown at the top of every section.
 * Beginner: what the object is, what to look for, words defined.
 * Intermediate: how to sort countries with it.
 * Advanced: how to read regional exceptions.
 * Also supplies the section deck via briefFor(tabId, level).deck.
 * Open by default at Beginner; folded to a one-line bar at Intermediate and Advanced
 * (the visitor's fold choice is remembered).
 */
export default function FieldBrief({ tabId, level = 'intermediate', atlas = null }) {
  const info = levelInfo(level);
  const b = briefFor(tabId, level);
  const [pref, setPref] = useState(readBriefPref);
  if (!b) return null;
  const open = pref ? pref === 'open' : info.id === 'beginner';
  const toggle = () => {
    const next = open ? 'closed' : 'open';
    setPref(next);
    try {
      window.localStorage.setItem(BRIEF_KEY, next);
    } catch {
      /* storage can be blocked; the fold still works for this visit */
    }
  };
  const fig = b.figure && atlas?.manualImages?.[b.figure];
  const tabLabel = TAB_BY_ID[tabId]?.label || tabId;
  const kicker = (
    <>
      <i aria-hidden="true" />
      {info.label} briefing
    </>
  );

  return (
    <section className={`brief-band brief-band--${info.id} ${open ? '' : 'is-collapsed'}`} aria-label={`${info.label} briefing: ${tabLabel}`}>
      <div className="shell">
        {open ? (
          <div className="brief" id={`brief-${tabId}`}>
            <div className="brief-main">
              <div className="brief-top">
                <p className="brief-kicker mono">{kicker}</p>
                <button type="button" className="brief-toggle" onClick={toggle} aria-expanded="true" aria-controls={`brief-${tabId}`}>
                  Fold briefing <ChevronUp size={13} />
                </button>
              </div>
              <h2 className="brief-title">{b.title}</h2>
              <p className="brief-body">{b.body}</p>
              {b.steps?.length > 0 && (
                <ol className="brief-steps">
                  {b.steps.map((s, i) => (
                    <li key={s.label}>
                      <span className="brief-step-no mono" aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="brief-step-text">
                        <strong>{s.label}.</strong> {s.text}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {b.tip && (
                <p className="brief-tip">
                  <span className="brief-tip-tag mono">Tip</span>
                  {b.tip}
                </p>
              )}
            </div>

            {(fig || b.terms?.length > 0) && (
              <aside className="brief-aside">
                {fig && (
                  <figure className="brief-figure">
                    <img src={fig.src} alt={fig.alt || ''} loading="lazy" />
                    <figcaption>{fig.alt}</figcaption>
                  </figure>
                )}
                {b.terms?.length > 0 && (
                  <div className="brief-terms">
                    <p className="brief-terms-title mono">Words to know</p>
                    <dl className="brief-terms-list">
                      {b.terms.map((t) => (
                        <div key={t.term} className="brief-term">
                          <dt>{t.term}</dt>
                          <dd>{t.plain}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </aside>
            )}
          </div>
        ) : (
          <div className="brief-slim">
            <p className="brief-kicker mono">{kicker}</p>
            <h2 className="brief-title">{b.title}</h2>
            <button type="button" className="brief-toggle brief-toggle--open" onClick={toggle} aria-expanded="false">
              Read the briefing <ChevronDown size={13} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
