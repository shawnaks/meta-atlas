import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { geoEqualEarth, geoGraticule10, geoPath, geoBounds, geoArea } from 'd3-geo';
import { feature } from 'topojson-client';
import worldTopo from 'world-atlas/countries-110m.json';
import { Maximize2, Minus, Plus } from 'lucide-react';

const W = 1000;
const H = 560;
const MAX_K = 11;
const POINT_K = 4.5;
const WIDE_K = 2.4;

const countriesTopo = feature(worldTopo, worldTopo.objects.countries);
const projection = geoEqualEarth()
  .rotate([-10, 0])
  .fitExtent(
    [
      [14, 20],
      [W - 14, H - 24],
    ],
    { type: 'Sphere' },
  );
const pathGenerator = geoPath(projection);

const COUNTRY_PATHS = countriesTopo.features
  .map((f, idx) => ({
    // world-atlas leaves a few tiny features without a numeric id; give each a stable key
    key: f.id != null ? String(f.id) : `noid-${idx}`,
    id: f.id != null ? String(f.id) : '',
    name: f.properties?.name || '',
    d: pathGenerator(f),
  }))
  .filter((c) => c.d);
const NAME_BY_ID = Object.fromEntries(COUNTRY_PATHS.map((c) => [c.id, c.name]));
const GRATICULE = pathGenerator(geoGraticule10());

export function projectPoint(lng, lat) {
  return projection([lng, lat]) || [0, 0];
}

/**
 * Projected bounding box of a feature's main landmass (polygons within 20% of
 * the largest part's area, so overseas territories and Alaska do not blow up
 * the frame). Returns null for features that cross the antimeridian.
 */
function featureBox(f) {
  const geom = f.geometry;
  if (!geom) return null;
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : null;
  if (!polys?.length) return null;
  let parts = polys;
  if (polys.length > 1) {
    const areas = polys.map((p) => geoArea({ type: 'Polygon', coordinates: p }));
    const maxA = Math.max(...areas);
    const main = polys.filter((_, i) => areas[i] >= maxA * 0.2);
    if (main.length) parts = main;
  }
  const b = geoBounds({ type: 'MultiPolygon', coordinates: parts });
  if (!b || b[0][0] > b[1][0]) return null; // crosses the antimeridian
  const w = b[0][0];
  const e = b[1][0];
  const s = b[0][1];
  const n = b[1][1];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const lng of [w, (w + e) / 2, e]) {
    for (const lat of [s, (s + n) / 2, n]) {
      const p = projection([Math.max(-180, Math.min(180, lng)), Math.max(-85, Math.min(85, lat))]);
      if (!p) continue;
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
  }
  if (!Number.isFinite(minX)) return null;
  const bw = Math.max(4, maxX - minX);
  const bh = Math.max(4, maxY - minY);
  const k = Math.min(MAX_K, Math.max(1.35, Math.min((W - 80) / (bw * 1.35), (H - 60) / (bh * 1.35))));
  return { k, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, minX, maxX, minY, maxY };
}

const FEATURE_BOXES = {};
const WIDE_FEATURES = new Set();
for (const f of countriesTopo.features) {
  if (f.id == null) continue;
  const id = String(f.id);
  const box = featureBox(f);
  if (box) FEATURE_BOXES[id] = box;
  else if (f.geometry?.type === 'MultiPolygon') WIDE_FEATURES.add(id);
}

function viewForFocus(focus, fallbackK) {
  const lng = Number(focus.lng);
  const lat = Number(focus.lat);
  const hasPoint = Number.isFinite(lng) && Number.isFinite(lat);
  const fid = focus.featureId != null ? String(focus.featureId) : null;
  const box = fid ? FEATURE_BOXES[fid] : null;
  if (box) {
    // A guide whose point sits outside the main landmass (Alaska, Hawaii, the
    // Azores, Madeira) should zoom to its own point, not the parent country.
    let inside = true;
    if (hasPoint) {
      const [px, py] = projectPoint(lng, lat);
      inside = px >= box.minX - 24 && px <= box.maxX + 24 && py >= box.minY - 24 && py <= box.maxY + 24;
    }
    if (inside) {
      const k = Math.min(MAX_K, Math.max(1.35, focus.k || box.k));
      return clampView({ k, x: W / 2 - box.cx * k, y: H / 2 - box.cy * k });
    }
  }
  if (!hasPoint) return null;
  const [px, py] = projectPoint(lng, lat);
  const base = focus.k || (fid && WIDE_FEATURES.has(fid) && !box ? WIDE_K : fallbackK || POINT_K);
  const k = Math.min(MAX_K, Math.max(1.35, base));
  return clampView({ k, x: W / 2 - px * k, y: H / 2 - py * k });
}

function clampView(next) {
  const k = Math.min(MAX_K, Math.max(1, next.k));
  if (k <= 1.02) return { k: 1, x: 0, y: 0 };
  const limit = 70;
  const minX = W - W * k - limit;
  const maxX = limit;
  const minY = H - H * k - limit;
  const maxY = limit;
  return {
    k,
    x: Math.min(maxX, Math.max(minX, next.x)),
    y: Math.min(maxY, Math.max(minY, next.y)),
  };
}

/**
 * Custom vector world map.
 * pins: [{ id, lng, lat, label, color?, active?, hidden?, meta? }]
 * fills: { [topoId]: cssColor } — also makes those countries clickable
 * focus: { lng, lat, featureId?, k?, nonce } — zooms to fit the feature's
 *   main landmass (falls back to a point zoom when there is no polygon or the
 *   point sits outside it, e.g. Alaska, Hawaii, the Azores, Madeira, Russia).
 */
export default function WorldMap({
  pins = [],
  fills,
  onPinClick,
  onCountryClick,
  onBackgroundClick,
  theme = 'dark',
  focus = null,
  focusZoom = POINT_K,
  resetNonce = 0,
  className = '',
  legend = null,
  children,
  ariaLabel = 'World map',
  compact = false,
}) {
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const clipPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const IMG_R = 15;
  const [hoverPin, setHoverPin] = useState(null);
  const [hoverCountry, setHoverCountry] = useState(null);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);

  const setClampedView = useCallback((next) => {
    setView(clampView(typeof next === 'function' ? next(viewRef.current) : next));
  }, []);

  const zoomAt = useCallback(
    (factor, centerX = W / 2, centerY = H / 2) => {
      setClampedView((v) => {
        const k = Math.min(MAX_K, Math.max(1, v.k * factor));
        const ratio = k / v.k;
        return {
          k,
          x: centerX - (centerX - v.x) * ratio,
          y: centerY - (centerY - v.y) * ratio,
        };
      });
    },
    [setClampedView],
  );

  const reset = useCallback(() => {
    setView({ k: 1, x: 0, y: 0 });
  }, []);

  // reset when parent asks
  useEffect(() => {
    if (resetNonce > 0) reset();
  }, [resetNonce, reset]);

  // focus on a country/tell: fits the feature's main landmass, or a point zoom
  useEffect(() => {
    if (!focus) return;
    const next = viewForFocus(focus, focusZoom);
    if (next) setView(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.lng, focus?.lat, focus?.k, focus?.nonce, focus?.featureId]);

  // native wheel listener so we can prevent page scroll
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * W;
      const cy = ((e.clientY - rect.top) / rect.height) * H;
      zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, cx, cy);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  const svgPoint = (e) => {
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  const onPointerDown = (e) => {
    if (e.button != null && e.button !== 0) return;
    if (e.target.closest?.('.wmap-pin')) return;
    const p = svgPoint(e);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: p.x,
      startY: p.y,
      viewX: viewRef.current.x,
      viewY: viewRef.current.y,
      moved: false,
    };
    suppressClickRef.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const p = svgPoint(e);
    const dx = p.x - d.startX;
    const dy = p.y - d.startY;
    if (!d.moved && Math.hypot(dx, dy) > 4) {
      d.moved = true;
      setDragging(true);
    }
    if (!d.moved) return;
    setClampedView({ k: viewRef.current.k, x: d.viewX + dx, y: d.viewY + dy });
  };

  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    suppressClickRef.current = d.moved;
    dragRef.current = null;
    setDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const renderedPins = useMemo(() => {
    return pins
      .filter((p) => !p.hidden && Number.isFinite(p.lng) && Number.isFinite(p.lat))
      .map((p) => {
        const [px, py] = projectPoint(p.lng, p.lat);
        return {
          ...p,
          sx: px * view.k + view.x,
          sy: py * view.k + view.y,
        };
      })
      .sort((a, b) => Number(Boolean(a.active)) - Number(Boolean(b.active)));
  }, [pins, view]);

  const hovered = hoverPin
    ? renderedPins.find((p) => p.id === hoverPin)
    : renderedPins.find((p) => p.active);
  const hoveredVisible =
    hovered && hovered.sx > -30 && hovered.sx < W + 30 && hovered.sy > -30 && hovered.sy < H + 30;

  const handleCountryClick = (id) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (fills && fills[id] && onCountryClick) onCountryClick(id, NAME_BY_ID[id]);
    else onBackgroundClick?.();
  };

  return (
    <div className={`wmap wmap--${theme} ${dragging ? 'is-dragging' : ''} ${compact ? 'wmap--compact' : ''} ${className}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={ariaLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClick={(e) => {
          if (e.target === svgRef.current || e.target.classList?.contains('wmap-ocean')) {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              return;
            }
            onBackgroundClick?.();
          }
        }}
        onDoubleClick={(e) => {
          if (e.target.closest?.('.wmap-pin')) return;
          const p = svgPoint(e);
          zoomAt(1.6, p.x, p.y);
        }}
      >
        <rect className="wmap-ocean" x="0" y="0" width={W} height={H} />
        <g
          className="wmap-geo"
          transform={`translate(${view.x} ${view.y}) scale(${view.k})`}
        >
          <path className="wmap-graticule" d={GRATICULE} vectorEffect="non-scaling-stroke" />
          {COUNTRY_PATHS.map((c) => {
            const fill = fills?.[c.id];
            const isHover = hoverCountry === c.id;
            const isClickable = Boolean(fill && onCountryClick);
            return (
              <path
                key={c.key}
                data-fid={c.id}
                d={c.d}
                className={`wmap-country ${fill ? 'has-fill' : ''} ${isHover ? 'is-hover' : ''} ${isClickable ? 'is-clickable' : ''}`}
                style={fill ? { fill, fillOpacity: isHover ? 0.82 : 1 } : undefined}
                vectorEffect="non-scaling-stroke"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCountryClick(c.id);
                }}
                onPointerEnter={() => {
                  if (fill) setHoverCountry(c.id);
                }}
                onPointerLeave={() => setHoverCountry((cur) => (cur === c.id ? null : cur))}
              >
                <title>{c.name}</title>
              </path>
            );
          })}
          {hoverCountry && (
            <path
              d={COUNTRY_PATHS.find((c) => c.id === hoverCountry)?.d}
              className="wmap-country-outline"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </g>

        <defs>
          {renderedPins
            .filter((p) => p.image)
            .map((p) => (
              <clipPath key={p.id} id={`${clipPrefix}-${p.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`}>
                <circle cx="0" cy="0" r={p.r || IMG_R} />
              </clipPath>
            ))}
        </defs>

        <g className="wmap-pins">
          {renderedPins.map((p) => {
            const active = Boolean(p.active);
            const visible = p.sx > -20 && p.sx < W + 20 && p.sy > -20 && p.sy < H + 20;
            if (!visible) return null;
            return (
              <g
                key={p.id}
                className={`wmap-pin ${active ? 'is-active' : ''} ${p.dimmed ? 'is-dimmed' : ''}`}
                style={{
                  transform: `translate(${p.sx}px, ${p.sy}px)`,
                  transition: dragging ? 'none' : undefined,
                }}
                data-pin={p.id}
                role={onPinClick ? 'button' : undefined}
                tabIndex={onPinClick ? 0 : undefined}
                aria-label={p.label ? `${p.label}${p.meta ? `, ${p.meta}` : ''}` : p.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  onPinClick?.(p.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onPinClick?.(p.id);
                  }
                }}
                onPointerEnter={() => setHoverPin(p.id)}
                onPointerLeave={() => setHoverPin((cur) => (cur === p.id ? null : cur))}
                onFocus={() => setHoverPin(p.id)}
                onBlur={() => setHoverPin((cur) => (cur === p.id ? null : cur))}
              >
                {p.image ? (
                  <>
                    <circle className="wmap-pin-hit" r="22" />
                    {active && <circle className="wmap-pin-pulse" r="22" />}
                    <circle className="wmap-pin-imgring" r={(p.r || IMG_R) + 1.5} />
                    <image
                      className="wmap-pin-img"
                      href={p.image}
                      x={-(p.r || IMG_R)}
                      y={-(p.r || IMG_R)}
                      width={(p.r || IMG_R) * 2}
                      height={(p.r || IMG_R) * 2}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${clipPrefix}-${p.id.replace(/[^a-zA-Z0-9_-]/g, '_')})`}
                    />
                    {active && <circle className="wmap-pin-imgactive" r={(p.r || IMG_R) + 4.5} />}
                  </>
                ) : (
                  <>
                    <circle className="wmap-pin-hit" r="14" />
                    {active && <circle className="wmap-pin-pulse" r="13" />}
                    <circle
                      className="wmap-pin-dot"
                      r={active ? 6.5 : 5}
                      style={p.color ? { fill: p.color } : undefined}
                    />
                    {p.count > 1 && !compact && (
                      <text className="wmap-pin-count" y="2.8" textAnchor="middle">
                        {p.count}
                      </text>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </g>

        {hovered && hoveredVisible && onPinClick && (
          <g
            className="wmap-tooltip"
            style={{ transform: `translate(${hovered.sx}px, ${hovered.sy}px)` }}
            pointerEvents="none"
          >
            <line x1="0" y1="-12" x2="0" y2="-22" className="wmap-tooltip-line" />
            <g transform={`translate(${hovered.sx > W - 190 ? -160 : 0}, -58)`}>
              <rect x="0" y="0" width="160" height={hovered.meta ? 46 : 34} />
              <text x="10" y="15" className="wmap-tooltip-title">
                {hovered.label}
              </text>
              {hovered.meta && (
                <text x="10" y="33" className="wmap-tooltip-meta">
                  {hovered.meta}
                </text>
              )}
            </g>
          </g>
        )}
      </svg>

      <div className="wmap-controls" aria-label="Map controls">
        <button type="button" onClick={() => zoomAt(1.45)} aria-label="Zoom in" title="Zoom in">
          <Plus size={17} strokeWidth={2.2} />
        </button>
        <button type="button" onClick={() => zoomAt(1 / 1.45)} aria-label="Zoom out" title="Zoom out">
          <Minus size={17} strokeWidth={2.2} />
        </button>
        <button type="button" onClick={reset} aria-label="Reset map view" title="Reset map view">
          <Maximize2 size={15} strokeWidth={2.2} />
        </button>
      </div>

      {legend && <div className="wmap-legend">{legend}</div>}
      {children}
    </div>
  );
}
