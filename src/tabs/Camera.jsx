import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import atlasData from '../data/atlas.json';
import ChapterHead from '../components/ChapterHead.jsx';
import LevelBar from '../components/LevelBar.jsx';
import FieldBrief from '../components/FieldBrief.jsx';
import { briefFor } from '../data/levelBriefs.js';
import SpecimenDrawer from '../components/SpecimenDrawer.jsx';
import DichotomousKey from '../components/DichotomousKey.jsx';
import { DICHOTOMOUS_KEYS } from '../data/dichotomousKeys.js';
import { byLevel } from '../lib/levels.js';
import { focusPool, focusGuideFor } from '../lib/countryFocus.js';

const PAGE = 9;
const STOP_LABELS = {
  gen2: 'Gen 2',
  gen3: 'Gen 3',
  gen4: 'Gen 4',
  smallcam: 'Smallcam',
  lowcam: 'Lowcam',
  car: 'Car meta',
  unofficial: 'Ari & unofficial',
  season: 'Season',
};
const GUIDE_MEDIA = {
  gen2: { key: 'cameraGens', caption: 'Camera generations compared, from the Plonk It beginner’s guide.' },
  gen3: { key: 'cameraGens', caption: 'Camera generations compared, from the Plonk It beginner’s guide.' },
  gen4: { key: 'cameraGens', caption: 'Camera generations compared, from the Plonk It beginner’s guide.' },
  smallcam: { key: 'smallcam', caption: 'The smallcam blur: lower mount, rounder halo.' },
  lowcam: { key: 'lowcam', caption: 'Lowcam in Switzerland: crops sit higher than the camera.' },
  car: { key: 'carmetas', caption: 'Street View cars and coverage vehicles.' },
  unofficial: { key: 'coverageMap', caption: 'Where Street View coverage exists, from the beginner’s guide.' },
};

const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`|_/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function excerptOf(item, max = 150) {
  const s = plain(item.text.join(' '));
  if (s.length <= max) return s;
  return `${s.slice(0, max).replace(/\s+\S*$/, '')}…`;
}

export default function Camera({ atlas = atlasData, level = 'intermediate', target = null, country = '' }) {
  const allItems = atlas.tabs.camera;
  const items = useMemo(() => byLevel(focusPool(allItems, country), level), [allItems, level, country]);
  const focusTitle = focusGuideFor(atlas, country)?.title || '';
  const camCountries = new Set(items.map((i) => i.slug)).size;
  const stops = atlas.meta.tabs.camera.stops;
  const manual = atlas.manualImages || {};

  const stopCounts = useMemo(() => {
    const counts = {};
    for (const s of stops) counts[s.id] = items.filter((i) => i.primaryStop === s.id).length;
    return counts;
  }, [items, stops]);
  const availableStops = useMemo(() => stops.filter((s) => stopCounts[s.id] > 0), [stops, stopCounts]);

  const [activeStop, setActiveStop] = useState(() => {
    if (target && stops.some((s) => s.id === target) && items.some((i) => i.primaryStop === target)) return target;
    const first = stops.find((s) => items.some((i) => i.primaryStop === s.id)) || stops[0];
    return first?.id || 'gen2';
  });
  const [visible, setVisible] = useState(PAGE);
  const [drawerItem, setDrawerItem] = useState(null);

  // Deep links like #camera/car or #camera/lowcam.
  useEffect(() => {
    if (target && stops.some((s) => s.id === target) && (stopCounts[target] || 0) > 0) {
      setActiveStop(target);
      setVisible(PAGE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  // If the level cut removes the active stop, move to the first stop with clues.
  useEffect(() => {
    if ((stopCounts[activeStop] || 0) > 0) return;
    const first = stops.find((s) => stopCounts[s.id] > 0);
    if (first) {
      setActiveStop(first.id);
      setVisible(PAGE);
    }
  }, [activeStop, stops, stopCounts]);

  const stop = stops.find((s) => s.id === activeStop) || availableStops[0] || stops[0];
  const stopItems = useMemo(() => items.filter((i) => i.primaryStop === activeStop), [items, activeStop]);
  const shown = stopItems.slice(0, visible);
  const media = GUIDE_MEDIA[activeStop];
  const manualImg = media ? manual[media.key] : null;

  const stopCountries = useMemo(() => new Set(stopItems.map((i) => i.slug)).size, [stopItems]);

  const selectStop = (id) => {
    setActiveStop(id);
    setVisible(PAGE);
  };

  return (
    <div className="camera-tab">
      <ChapterHead
        tabId="camera"
        title="Camera & Coverage"
        theme="light"
        accent="var(--red)"
        deck={briefFor('camera', level).deck}
        stats={[
          { value: items.length, label: 'camera clues' },
          { value: camCountries, label: camCountries === 1 ? 'country' : 'countries' },
          { value: availableStops.length, label: availableStops.length === 1 ? 'camera tell' : 'camera tells' },
        ]}
      >
        <LevelBar level={level} count={items.length} total={allItems.length} noun="camera clues" />
      </ChapterHead>

      <FieldBrief tabId="camera" level={level} atlas={atlas} />

      <section className="camera-section">
        <div className="shell">
          {availableStops.length === 0 ? (
            <div className="poles-empty cam-empty">
              <h2>No camera clues for {focusTitle || 'this cut'} in this cut.</h2>
              <p>
                Switch player level in the header to add more camera clues, or clear the country picker to see every
                generation, mount and car meta.
              </p>
            </div>
          ) : (
            <>
          <div className="cam-rail" role="group" aria-label="Choose a camera tell">
            {availableStops.map((s) => {
              const on = s.id === activeStop;
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`cam-stop ${on ? 'is-on' : ''}`}
                  aria-pressed={on}
                  onClick={() => selectStop(s.id)}
                >
                  <span className="cam-stop-dot" aria-hidden="true" />
                  <span className="cam-stop-label">{s.label}</span>
                  <span className="cam-stop-count">{stopCounts[s.id]}</span>
                </button>
              );
            })}
          </div>

          {level !== 'beginner' && <DichotomousKey def={DICHOTOMOUS_KEYS.camera} accent="var(--red)" />}

          <div className="cam-board">
            <aside className="cam-guide" aria-live="polite">
              <div className="cam-guide-head">
                <span className="mono">Camera tell</span>
                <span className="mono">
                  {stopCountries} {stopCountries === 1 ? 'country' : 'countries'}
                </span>
              </div>
              {manualImg?.src ? (
                <figure className="cam-guide-media">
                  <img key={`${activeStop}-${manualImg.src}`} src={manualImg.src} alt={manualImg.alt || ''} loading="lazy" />
                  <figcaption>{media.caption}</figcaption>
                </figure>
              ) : null}
              <div className="cam-guide-body">
                <h2>{stop.title}</h2>
                <p className="cam-guide-deck">{stop.deck}</p>
                <p className="cam-guide-stat">
                  <b>{stopItems.length}</b> specimens in this cut, spanning <b>{stopCountries}</b>{' '}
                  {stopCountries === 1 ? 'country' : 'countries'}. Open any card for the full clue and its location.
                </p>
                <a
                  className="cam-guide-link"
                  href="https://www.plonkit.net/beginners-guide"
                  target="_blank"
                  rel="noreferrer"
                >
                  Camera &amp; coverage in the beginner’s guide <ArrowUpRight size={15} />
                </a>
              </div>
            </aside>

            <div className="cam-examples">
              <div className="cam-examples-head">
                <h3>Field specimens</h3>
                <span className="mono">
                  Showing {shown.length} of {stopItems.length}
                </span>
              </div>

              <div className="cam-grid">
                {shown.map((item) => {
                  const also = (item.stops || []).filter((id) => id !== item.primaryStop && id !== 'season').slice(0, 2);
                  return (
                    <article key={item.id} className="cam-card">
                      <button
                        type="button"
                        className="cam-card-btn"
                        onClick={() => setDrawerItem(item)}
                        aria-label={`Open ${item.country} camera clue`}
                      >
                        <span className="cam-card-media">
                          <img src={item.image} alt="" loading="lazy" />
                        </span>
                        <span className="cam-card-body">
                          <span className="cam-card-meta">
                            <span className="cam-code">{item.code}</span>
                            <span className="cam-country">{item.country}</span>
                            {level === 'advanced' && item.level === 3 && <span className="deep-tag">Deep cut</span>}
                          </span>
                          <span className="cam-excerpt">{excerptOf(item)}</span>
                          {also.length > 0 && (
                            <span className="cam-also">
                              Also: {also.map((id) => STOP_LABELS[id] || id).join(' · ')}
                            </span>
                          )}
                          <span className="cam-card-foot">
                            <span className="cam-open">
                              Open specimen <ArrowUpRight size={15} />
                            </span>
                          </span>
                        </span>
                      </button>
                    </article>
                  );
                })}
              </div>

              {visible < stopItems.length && (
                <div className="load-more-row">
                  <button type="button" className="btn btn-ink" onClick={() => setVisible((v) => v + PAGE)}>
                    Show {Math.min(PAGE, stopItems.length - visible)} more <ArrowRight size={16} />
                  </button>
                  <span className="mono load-more-count">
                    Showing {shown.length} of {stopItems.length}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="cam-geo-links">
            <p className="mono">Coverage reference sheets</p>
            <div className="cam-geo-link-row">
              <a href="#geohints/years">Coverage years by country <ArrowUpRight size={14} /></a>
              <a href="#geohints/googleVehicles">Google vehicles <ArrowUpRight size={14} /></a>
              <a href="#geohints/followCars">Follow cars <ArrowUpRight size={14} /></a>
              <a href="#geohints/rifts">Coverage rifts <ArrowUpRight size={14} /></a>
            </div>
          </div>
            </>
          )}

          <p className="tab-credit">
            Camera and coverage clues from Plonk It’s public country guides, grouped by the tell each clue leads with.
            Many clues mention more than one camera generation; those cross-references appear as “Also” on each card.
            Beginner’s-guide camera illustrations are reused for the explainer panels.
          </p>
        </div>
      </section>

      <SpecimenDrawer item={drawerItem} onClose={() => setDrawerItem(null)} label="Camera clue" />
    </div>
  );
}
