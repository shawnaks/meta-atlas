import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, MapPin, Maximize2, X } from 'lucide-react';
import RichText from './RichText.jsx';
import WorldMap from './WorldMap.jsx';

export function Lightbox({ item, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  if (!item) return null;
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`${item.country} clue image`} onClick={onClose}>
      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close image">
        <X size={24} strokeWidth={2} />
      </button>
      <figure className="lightbox-figure" onClick={(e) => e.stopPropagation()}>
        <img src={item.image} alt={item.alt || `${item.country} clue photograph`} />
        <figcaption>
          <span>{item.country}</span>
          <span>{item.imageSource || 'Plonk It guide image'}</span>
        </figcaption>
      </figure>
    </div>,
    document.body,
  );
}

export default function SpecimenDrawer({ item, onClose, label = 'Specimen' }) {
  const [zoom, setZoom] = useState(false);
  const closeRef = useRef(null);
  const lastFocus = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const open = Boolean(item);

  useEffect(() => {
    if (!open) return undefined;
    lastFocus.current = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => closeRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (lastFocus.current && typeof lastFocus.current.focus === 'function') {
        lastFocus.current.focus({ preventScroll: true });
      }
    };
  }, [open]);

  useEffect(() => {
    if (!open) setZoom(false);
  }, [open]);

  if (!item) return null;

  const sourceLink = item.imageLink && item.imageLink !== '#' ? item.imageLink : null;
  const hasCoords = Number.isFinite(item.lat) && Number.isFinite(item.lng);

  return createPortal(
    <>
      <div className="drawer-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={`${label}: ${item.country}`}>
        <header className="drawer-head">
          <div>
            <p className="drawer-code">
              {item.code} <span>/</span> {item.continent || (item.cats || [])[0] || 'Field clue'}
            </p>
            <h2>{item.country}</h2>
          </div>
          <button ref={closeRef} type="button" className="icon-btn drawer-close" onClick={onClose} aria-label="Close specimen">
            <X size={22} strokeWidth={2.2} />
          </button>
        </header>

        <div className="drawer-scroll">
          <figure className="drawer-figure">
            <button type="button" className="drawer-figure-btn" onClick={() => setZoom(true)} aria-label="Enlarge image">
              <img src={item.image} alt={item.alt || `${item.country} ${label.toLowerCase()} photograph`} />
              <span className="drawer-zoom">
                <Maximize2 size={15} /> Enlarge
              </span>
            </button>
          </figure>

          <div className="drawer-body">
            <RichText text={item.text} />
            {item.extraNote && <p className="drawer-extra">{item.extraNote}</p>}

            {hasCoords && (
              <div className="drawer-locator">
                <WorldMap
                  theme="light"
                  compact
                  className="locator-map"
                  ariaLabel={`Locator map for ${item.country}`}
                  pins={[{ id: item.id, lng: item.lng, lat: item.lat, label: item.country, active: true }]}
                  focus={{ lng: item.lng, lat: item.lat, featureId: item.featureId || null, nonce: item.id }}
                />
                <div className="drawer-locator-meta">
                  <MapPin size={14} />
                  <span>
                    {Math.abs(item.lat).toFixed(1)}°{item.lat >= 0 ? 'N' : 'S'} · {Math.abs(item.lng).toFixed(1)}°
                    {item.lng >= 0 ? 'E' : 'W'}
                  </span>
                </div>
              </div>
            )}

            <div className="drawer-links">
              <a className="link-btn" href={`https://www.plonkit.net/${item.slug}`} target="_blank" rel="noreferrer">
                Open the {item.country} guide <ArrowUpRight size={15} />
              </a>
              {sourceLink && (
                <a className="link-btn link-btn--quiet" href={sourceLink} target="_blank" rel="noreferrer">
                  Source location <ArrowUpRight size={15} />
                </a>
              )}
            </div>
            <p className="drawer-credit">
              Guide text and photograph from Plonk It’s public {item.country} guide. All clues belong to their original
              contributors.
            </p>
          </div>
        </div>
      </aside>
      {zoom && <Lightbox item={item} onClose={() => setZoom(false)} />}
    </>,
    document.body,
  );
}
