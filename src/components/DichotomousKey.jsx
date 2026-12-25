import { useState } from 'react';
import { ArrowRight, ArrowUpRight, RotateCcw, Undo2 } from 'lucide-react';

/**
 * Interactive dichotomous key. `def` comes from src/data/dichotomousKeys.js:
 * { id, kicker, title, intro, start, nodes }. Question nodes have options
 * ({ key, label, next }); leaf nodes carry a result { title, code, summary,
 * points, link }.
 */
export default function DichotomousKey({ def, accent = 'var(--lime)' }) {
  const [path, setPath] = useState([]);
  const currentId = path.length ? path[path.length - 1].next : def.start;
  const node = def.nodes[currentId];
  if (!node) return null;
  const result = node.result || null;

  const choose = (opt) => setPath((p) => [...p, { key: opt.key, label: opt.label, next: opt.next }]);
  const back = () => setPath((p) => p.slice(0, -1));
  const reset = () => setPath([]);

  return (
    <section className="dkey" style={{ '--dkey-accent': accent }} aria-labelledby={`dkey-title-${def.id}`}>
      <header className="dkey-head">
        <div className="dkey-head-copy">
          <p className="dkey-kicker mono">{def.kicker || 'Dichotomous key'}</p>
          <h3 id={`dkey-title-${def.id}`}>{def.title}</h3>
        </div>
        <p className="dkey-intro">{def.intro}</p>
      </header>

      <div className="dkey-body">
        <div className="dkey-step" aria-live="polite">
          {result ? (
            <div className="dkey-result">
              <div className="dkey-result-head">
                <span className="dkey-result-tag mono">Likely match</span>
                {result.code && <span className="dkey-result-code mono">{result.code}</span>}
              </div>
              <h4>{result.title}</h4>
              {result.summary && <p className="dkey-result-summary">{result.summary}</p>}
              {result.images?.length > 0 && (
                <div className="dkey-result-gallery">
                  {result.images.map((im, ii) => (
                    <figure key={ii}>
                      <img src={im.src} alt={`${im.label} example`} loading="lazy" />
                      <figcaption>{im.label}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              {result.points?.length > 0 && (
                <ul className="dkey-points">
                  {result.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
              <div className="dkey-result-actions">
                {result.link && (
                  <a className="dkey-link" href={result.link.href}>
                    {result.link.label} <ArrowUpRight size={15} />
                  </a>
                )}
                <button type="button" className="dkey-btn" onClick={reset}>
                  <RotateCcw size={13} /> Start over
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="dkey-couplet mono">Couplet {path.length + 1}</p>
              <h4 className="dkey-question">{node.question}</h4>
              {node.hint && <p className="dkey-hint">{node.hint}</p>}
              <div className="dkey-options" role="group" aria-label={node.question}>
                {node.options.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`dkey-option ${opt.images?.length ? 'has-pics' : ''}`}
                    onClick={() => choose(opt)}
                  >
                    <span className="dkey-letter">{opt.key}</span>
                    <span className="dkey-option-main">
                      <span className="dkey-option-label">{opt.label}</span>
                      {opt.images?.length > 0 && (
                        <span className="dkey-option-thumbs" aria-hidden="true">
                          {opt.images.map((im, ii) => (
                            <img key={ii} src={im.src} alt="" loading="lazy" />
                          ))}
                        </span>
                      )}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <aside className="dkey-side" aria-label="Your path through the key">
          <div className="dkey-side-head">
            <span className="mono">Your path</span>
            {path.length > 0 && (
              <span className="dkey-side-actions">
                <button type="button" className="dkey-btn" onClick={back}>
                  <Undo2 size={13} /> Back
                </button>
                <button type="button" className="dkey-btn" onClick={reset}>
                  <RotateCcw size={13} /> Start over
                </button>
              </span>
            )}
          </div>
          {path.length === 0 ? (
            <p className="dkey-trail-empty">
              Start at couplet 1 and pick the statement that fits the photo. Blur hides detail, so choose the closest
              match.
            </p>
          ) : (
            <ol className="dkey-trail">
              {path.map((p, i) => (
                <li key={i}>
                  <span className="dkey-trail-key">{p.key}</span>
                  <span>{p.label}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      <footer className="dkey-foot mono">
        A reading aid, not a guarantee — confirm against the specimens in the catalogue.
      </footer>
    </section>
  );
}
