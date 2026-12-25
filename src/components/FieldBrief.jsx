import { briefFor } from '../data/levelBriefs.js';
import { levelInfo } from '../lib/levels.js';
import { TAB_BY_ID } from '../tabsConfig.js';

/**
 * Level-aware "field briefing" shown at the top of every section.
 * Beginner: what the object is, what to look for, words defined.
 * Intermediate: how to sort countries with it.
 * Advanced: how to read regional exceptions.
 * Also supplies the section deck via briefFor(tabId, level).deck.
 */
export default function FieldBrief({ tabId, level = 'intermediate', atlas = null }) {
  const info = levelInfo(level);
  const b = briefFor(tabId, level);
  if (!b) return null;
  const fig = b.figure && atlas?.manualImages?.[b.figure];
  const tabLabel = TAB_BY_ID[tabId]?.label || tabId;

  return (
    <section className={`brief-band brief-band--${info.id}`} aria-label={`${info.label} briefing: ${tabLabel}`}>
      <div className="shell">
        <div className="brief">
          <div className="brief-main">
            <p className="brief-kicker mono">
              <i aria-hidden="true" />
              {info.label} briefing
            </p>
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
      </div>
    </section>
  );
}
