import { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight } from 'lucide-react';

/**
 * Interactive key drawn as a tree diagram. `def` comes from
 * src/data/dichotomousKeys.js / plateFamilies.js:
 * { id, kicker, title, intro, start, nodes }. Question nodes have branches
 * ({ key, label, next, images? }); leaf nodes carry a result
 * { title, code, summary, points, link, images? }.
 *
 * The whole tree is visible at once and can be explored like a diagram:
 * questions fold/unfold their branches, branches highlight the route and
 * preview the question or outcome below, and outcomes open the full result card.
 */

function buildInfo(def) {
  const leaves = {};
  const visit = (id) => {
    const node = def.nodes[id];
    if (!node) return [];
    if (node.result) {
      leaves[id] = [id];
      return leaves[id];
    }
    const found = [];
    for (const opt of node.options) found.push(...visit(opt.next));
    leaves[id] = found;
    return found;
  };
  visit(def.start);

  const pathTo = (targetId) => {
    if (!targetId) return null;
    const walk = (id, acc) => {
      if (id === targetId) return acc;
      const node = def.nodes[id];
      if (!node || node.result) return null;
      for (const opt of node.options) {
        const found = walk(opt.next, [...acc, { parentId: id, key: opt.key, label: opt.label, next: opt.next }]);
        if (found) return found;
      }
      return null;
    };
    return walk(def.start, []);
  };

  return { leaves, pathTo };
}

function LeafButton({ id, result, active, onFocus }) {
  return (
    <button
      type="button"
      className={`kt-leaf ${active ? 'is-focus is-path' : ''}`}
      onClick={() => onFocus(id)}
      aria-pressed={active}
    >
      <span className="kt-leaf-mark" aria-hidden="true" />
      <span className="kt-leaf-title">{result.title}</span>
      {result.code && <span className="kt-leaf-code mono">{result.code}</span>}
    </button>
  );
}

function TreeNode({ id, def, collapsed, onToggle, focusId, pathKeys, pathNodes, onBranch, onLeaf, leaves }) {
  const node = def.nodes[id];
  if (!node) return null;
  if (node.result) return <LeafButton id={id} result={node.result} active={focusId === id} onFocus={onLeaf} />;

  const isCollapsed = collapsed.has(id);
  const onPath = pathNodes.has(id);
  const isFocus = focusId === id;
  const outcomeCount = leaves[id]?.length || 0;

  return (
    <div className={`kt-node ${isCollapsed ? 'is-collapsed' : ''}`}>
      <button
        type="button"
        className={`kt-qbtn ${onPath ? 'is-path' : ''} ${isFocus ? 'is-focus' : ''}`}
        aria-expanded={!isCollapsed}
        onClick={() => onToggle(id)}
      >
        <span className="kt-q-chevron" aria-hidden="true">
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
        </span>
        <span className="kt-q-text">{node.question}</span>
        <span className="kt-q-count mono" aria-hidden="true">
          {outcomeCount}
        </span>
      </button>

      {!isCollapsed && (
        <div className="kt-branches">
          {node.options.map((opt) => {
            const branchKey = `${id}:${opt.key}`;
            const on = pathKeys.has(branchKey);
            return (
              <div key={opt.key} className={`kt-branch ${on ? 'is-path' : ''}`}>
                <button type="button" className="kt-branch-btn" onClick={() => onBranch(opt)} aria-pressed={on}>
                  <span className="kt-branch-dot" aria-hidden="true" />
                  <span className="kt-branch-main">
                    <span className="kt-branch-label">{opt.label}</span>
                    {opt.images?.length > 0 && (
                      <span className="kt-thumbs" aria-hidden="true">
                        {opt.images.map((im, i) => (
                          <img key={i} src={im.src} alt="" loading="lazy" />
                        ))}
                      </span>
                    )}
                  </span>
                </button>
                <div className="kt-child">
                  <TreeNode
                    id={opt.next}
                    def={def}
                    collapsed={collapsed}
                    onToggle={onToggle}
                    focusId={focusId}
                    pathKeys={pathKeys}
                    pathNodes={pathNodes}
                    onBranch={onBranch}
                    onLeaf={onLeaf}
                    leaves={leaves}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DichotomousKey({ def, accent = 'var(--lime)' }) {
  const info = useMemo(() => buildInfo(def), [def]);
  const [focusId, setFocusId] = useState(null);
  const [collapsed, setCollapsed] = useState(() => new Set());

  const path = useMemo(() => info.pathTo(focusId), [info, focusId]);
  const pathKeys = useMemo(() => new Set((path || []).map((p) => `${p.parentId}:${p.key}`)), [path]);
  const pathNodes = useMemo(() => new Set([def.start, ...(path || []).map((p) => p.next)]), [def.start, path]);

  const focusNode = focusId ? def.nodes[focusId] : null;
  const focusResult = focusNode?.result || null;
  const outcomeCount = info.leaves[def.start]?.length || 0;
  const questionIds = useMemo(() => Object.keys(def.nodes).filter((id) => !def.nodes[id].result), [def]);
  const questionCount = questionIds.length;
  const allCollapsed = collapsed.size >= questionCount;
  const noneCollapsed = collapsed.size === 0;

  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
        <div className="dkey-treecol">
          <div className="dkey-toolbar">
            <span className="dkey-toolbar-stats mono">
              {questionCount} questions · {outcomeCount} outcomes
            </span>
            <span className="dkey-toolbar-actions">
              <button
                type="button"
                className="dkey-tool"
                onClick={() => setCollapsed(new Set(questionIds))}
                disabled={allCollapsed}
              >
                Collapse all
              </button>
              <button
                type="button"
                className="dkey-tool"
                onClick={() => setCollapsed(new Set())}
                disabled={noneCollapsed}
              >
                Expand all
              </button>
            </span>
          </div>
          <div className="dkey-tree" role="group" aria-label={`${def.title} decision tree`}>
            <TreeNode
              id={def.start}
              def={def}
              collapsed={collapsed}
              onToggle={toggle}
              focusId={focusId}
              pathKeys={pathKeys}
              pathNodes={pathNodes}
              onBranch={(opt) => setFocusId(opt.next)}
              onLeaf={(id) => setFocusId(id)}
              leaves={info.leaves}
            />
          </div>
        </div>

        <aside className="dkey-panel" aria-live="polite" aria-label="Selected branch or outcome">
          {focusResult ? (
            <div className="dkey-result" key={focusId}>
              <div className="dkey-result-head">
                <span className="dkey-result-tag mono">Outcome</span>
                {focusResult.code && <span className="dkey-result-code mono">{focusResult.code}</span>}
              </div>
              <h4>{focusResult.title}</h4>
              {path?.length > 0 && (
                <ol className="dkey-path" aria-label="Branches along this route">
                  {path.map((p) => (
                    <li key={`${p.parentId}-${p.key}`}>{p.label}</li>
                  ))}
                </ol>
              )}
              {focusResult.images?.length > 0 && (
                <div className="dkey-result-gallery">
                  {focusResult.images.map((im, ii) => (
                    <figure key={ii}>
                      <img src={im.src} alt={`${im.label} example`} loading="lazy" />
                      <figcaption>{im.label}</figcaption>
                    </figure>
                  ))}
                </div>
              )}
              {focusResult.summary && <p className="dkey-result-summary">{focusResult.summary}</p>}
              {focusResult.points?.length > 0 && (
                <ul className="dkey-points">
                  {focusResult.points.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              )}
              {focusResult.link && (
                <div className="dkey-result-actions">
                  <a className="dkey-link" href={focusResult.link.href}>
                    {focusResult.link.label} <ArrowUpRight size={15} />
                  </a>
                </div>
              )}
            </div>
          ) : focusNode ? (
            <div className="dkey-branchcard" key={focusId}>
              <div className="dkey-result-head">
                <span className="dkey-result-tag mono">Branch</span>
                <span className="dkey-result-code mono">
                  {info.leaves[focusId]?.length || 0} outcomes
                </span>
              </div>
              <h4>{focusNode.question}</h4>
              {focusNode.hint && <p className="dkey-result-summary">{focusNode.hint}</p>}
              <p className="dkey-panel-note mono">Pick a branch in the tree, or jump to an outcome:</p>
              <div className="dkey-outcomes">
                {(info.leaves[focusId] || []).map((leafId) => (
                  <button key={leafId} type="button" className="dkey-outcome-chip" onClick={() => setFocusId(leafId)}>
                    {def.nodes[leafId].result.title}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="dkey-idle">
              <span className="dkey-result-tag mono">How to read the tree</span>
              <h4>Start at the top and follow the branches.</h4>
              <p className="dkey-result-summary">
                The whole tree is visible at once. Click any branch to light up its route and preview what lies below, or
                click an outcome to read the full result here.
              </p>
              <dl className="dkey-legend">
                <div>
                  <dt>
                    <span className="dkey-legend-q" aria-hidden="true" />
                  </dt>
                  <dd>A question — click it to fold or unfold its branches.</dd>
                </div>
                <div>
                  <dt>
                    <span className="dkey-legend-b" aria-hidden="true" />
                  </dt>
                  <dd>A branch — click it to highlight the route and preview the next step.</dd>
                </div>
                <div>
                  <dt>
                    <span className="dkey-legend-l" aria-hidden="true" />
                  </dt>
                  <dd>An outcome — click it to open the result, pictures and tells.</dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>

      <footer className="dkey-foot mono">
        A reading aid, not a guarantee — confirm against the specimens in the catalogue.
      </footer>
    </section>
  );
}
