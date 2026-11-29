import React, { useMemo, useRef, useState } from 'react';
import { Crosshair, Maximize2, Minimize2, Plus, Minus, RotateCcw, AlertTriangle } from 'lucide-react';
import { Coordinates, JourneyOption, LocationItem } from '../types';
import { getModeConfig } from '../services/transportModes';
import { useKolkataTheme } from '../context/themeCore';

interface Map2DFallbackProps {
  origin?: LocationItem | null;
  destination?: LocationItem | null;
  allLocations?: LocationItem[];
  selectedJourney?: JourneyOption | null;
  activeNavPosition?: Coordinates | null;
  pickTarget?: 'origin' | 'destination' | null;
  onMapPick?: (coords: Coordinates) => void;
  height?: string;
  onSelectLocation?: (loc: LocationItem) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  onRetryVector?: () => void;
  fallbackReason?: string;
}

const TILE_SIZE = 256;
const DEFAULT_CENTER: Coordinates = { lat: 22.576, lng: 88.388 };

function clampLat(lat: number): number {
  return Math.max(-85, Math.min(85, lat));
}

function projectToWorld(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const sinLat = Math.sin((clampLat(lat) * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function unprojectFromWorld(x: number, y: number, zoom: number): Coordinates {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

export const Map2DFallback: React.FC<Map2DFallbackProps> = ({
  origin,
  destination,
  allLocations = [],
  selectedJourney,
  activeNavPosition,
  pickTarget = null,
  onMapPick,
  height = '490px',
  onSelectLocation,
  expanded,
  onToggleExpand,
  onRetryVector,
  fallbackReason = 'Vector GPU unavailable — running 2D transit fallback',
}) => {
  const { isMidnight, simpleMode } = useKolkataTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoomOffset, setZoomOffset] = useState(0);
  const [panOffset, setPanOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origDx: number; origDy: number; moved: boolean } | null>(null);

  const fitView = useMemo(() => {
    const pts: Coordinates[] = [];
    if (selectedJourney?.legs) {
      for (const leg of selectedJourney.legs) {
        if (leg.geometry && leg.geometry.length > 0) {
          leg.geometry.forEach(([lat, lng]) => pts.push({ lat, lng }));
        } else {
          pts.push(leg.from_coordinates, leg.to_coordinates);
        }
      }
    }
    if (origin) pts.push(origin.coordinates);
    if (destination) pts.push(destination.coordinates);
    if (pts.length === 0) return { center: DEFAULT_CENTER, zoom: 12 };

    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const center = { lat: (minLat + maxLat) / 2, lng: (minLng + maxLng) / 2 };

    let chosenZoom = 15;
    for (let z = 15; z >= 11; z--) {
      const a = projectToWorld(maxLat, minLng, z);
      const b = projectToWorld(minLat, maxLng, z);
      if (Math.abs(b.x - a.x) <= 520 && Math.abs(b.y - a.y) <= 320) {
        chosenZoom = z;
        break;
      }
      chosenZoom = z;
    }
    return { center, zoom: pts.length === 1 ? 14 : chosenZoom };
  }, [origin, destination, selectedJourney]);

  const zoom = Math.max(10, Math.min(17, fitView.zoom + zoomOffset));
  const width = 900;
  const heightPx = 500;
  const baseCenterPx = projectToWorld(fitView.center.lat, fitView.center.lng, zoom);
  const centerPx = { x: baseCenterPx.x - panOffset.dx, y: baseCenterPx.y - panOffset.dy };

  const toViewport = (c: Coordinates) => {
    const p = projectToWorld(c.lat, c.lng, zoom);
    return {
      x: width / 2 + (p.x - centerPx.x),
      y: heightPx / 2 + (p.y - centerPx.y),
    };
  };

  const tileRange = useMemo(() => {
    const minTileX = Math.floor((centerPx.x - width / 2) / TILE_SIZE);
    const maxTileX = Math.floor((centerPx.x + width / 2) / TILE_SIZE);
    const minTileY = Math.floor((centerPx.y - heightPx / 2) / TILE_SIZE);
    const maxTileY = Math.floor((centerPx.y + heightPx / 2) / TILE_SIZE);
    const tiles: { tx: number; ty: number; left: number; top: number }[] = [];
    const maxIdx = Math.pow(2, zoom);
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      for (let ty = minTileY; ty <= maxTileY; ty++) {
        if (ty < 0 || ty >= maxIdx) continue;
        const wrappedX = ((tx % maxIdx) + maxIdx) % maxIdx;
        tiles.push({
          tx: wrappedX,
          ty,
          left: width / 2 + (tx * TILE_SIZE - centerPx.x),
          top: heightPx / 2 + (ty * TILE_SIZE - centerPx.y),
        });
      }
    }
    return tiles;
  }, [centerPx.x, centerPx.y, zoom]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragRef.current?.moved) return;
    if (!pickTarget || !onMapPick || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const scaleX = width / Math.max(1, rect.width);
    const scaleY = heightPx / Math.max(1, rect.height);
    const vx = (e.clientX - rect.left) * scaleX;
    const vy = (e.clientY - rect.top) * scaleY;
    const wx = centerPx.x + (vx - width / 2);
    const wy = centerPx.y + (vy - heightPx / 2);
    onMapPick(unprojectFromWorld(wx, wy, zoom));
  };

  return (
    <div
      ref={containerRef}
      data-testid="interactive-kolkata-map"
      data-map-engine="2d-fallback"
      data-tile-provider="OpenStreetMap 2D Fallback"
      data-tile-status="fallback"
      className={`overflow-hidden border relative select-none ${
        expanded ? 'fixed inset-3 sm:inset-6 z-[960] rounded-3xl shadow-2xl' : 'w-full rounded-3xl'
      }`}
      style={{
        height: expanded ? undefined : height,
        minHeight: expanded ? undefined : '360px',
        backgroundColor: isMidnight ? '#0D172B' : '#F4EDE0',
        borderColor: 'var(--k1-border)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
      onPointerDown={(e) => {
        dragRef.current = { startX: e.clientX, startY: e.clientY, origDx: panOffset.dx, origDy: panOffset.dy, moved: false };
      }}
      onPointerMove={(e) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
        if (dragRef.current.moved) {
          setPanOffset({ dx: dragRef.current.origDx + dx, dy: dragRef.current.origDy + dy });
        }
      }}
      onPointerUp={() => {
        setTimeout(() => {
          dragRef.current = null;
        }, 0);
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${heightPx}`}
        preserveAspectRatio="xMidYMid slice"
        className={`w-full h-full ${pickTarget ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
        onClick={handleSvgClick}
      >
        <g style={isMidnight ? { filter: 'invert(90%) hue-rotate(180deg) brightness(0.88) contrast(0.9)' } : undefined}>
          {tileRange.map((t) => (
            <image
              key={`${zoom}-${t.tx}-${t.ty}`}
              href={`https://tile.openstreetmap.org/${zoom}/${t.tx}/${t.ty}.png`}
              x={t.left}
              y={t.top}
              width={TILE_SIZE}
              height={TILE_SIZE}
              opacity={0.92}
            />
          ))}
        </g>

        {/* Transit Hub Circles */}
        {allLocations.map((loc) => {
          if (origin?.id === loc.id || destination?.id === loc.id) return null;
          const pt = toViewport(loc.coordinates);
          let markerColor = '#64748B';
          if (loc.category === 'metro_station') markerColor = '#2B5C8F';
          else if (loc.category === 'ferry_ghat') markerColor = '#0284C7';
          else if (loc.category === 'railway_terminal') markerColor = '#0F2442';
          else if (loc.category === 'tech_park') markerColor = '#D97706';
          return (
            <circle
              key={loc.id}
              cx={pt.x}
              cy={pt.y}
              r={5}
              fill={markerColor}
              stroke={isMidnight ? '#0A1324' : '#FFFDF8'}
              strokeWidth={1.5}
              className="cursor-pointer"
              onClick={(ev) => {
                if (pickTarget) return;
                ev.stopPropagation();
                onSelectLocation?.(loc);
              }}
            >
              <title>{loc.name}</title>
            </circle>
          );
        })}

        {/* Selected Route Polylines */}
        {selectedJourney?.legs.map((leg, idx) => {
          const cfg = getModeConfig(leg.mode);
          const coords =
            leg.geometry && leg.geometry.length >= 2
              ? leg.geometry.map(([lat, lng]) => ({ lat, lng }))
              : [leg.from_coordinates, leg.to_coordinates];
          const ptsStr = coords
            .map((c) => {
              const p = toViewport(c);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(' ');
          const isDashed =
            leg.mode === 'walking' || leg.mode === 'ferry' || coords.length <= 2;
          return (
            <g key={`${leg.leg_id}_${idx}`}>
              <polyline
                points={ptsStr}
                fill="none"
                stroke={isMidnight ? '#0A1324' : '#FFFDF8'}
                strokeWidth={leg.mode === 'walking' ? 6 : 8}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.75}
              />
              <polyline
                points={ptsStr}
                fill="none"
                stroke={cfg.color}
                strokeWidth={leg.mode === 'walking' ? 3.5 : 5.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={isDashed ? '8 6' : undefined}
              />
            </g>
          );
        })}

        {/* Origin & Destination Pins */}
        {origin && (() => {
          const p = toViewport(origin.coordinates);
          return <circle cx={p.x} cy={p.y} r={9} fill="#15803D" stroke="#FFFDF8" strokeWidth={3} />;
        })()}
        {destination && (() => {
          const p = toViewport(destination.coordinates);
          return <circle cx={p.x} cy={p.y} r={9} fill="#C8232C" stroke="#FFFDF8" strokeWidth={3} />;
        })()}
        {activeNavPosition && (() => {
          const p = toViewport(activeNavPosition);
          return <circle cx={p.x} cy={p.y} r={8} fill="#C8232C" stroke="#FFFDF8" strokeWidth={3} />;
        })()}
      </svg>

      {/* Top Left 2D Fallback Notice */}
      <div
        data-testid="map-tile-status"
        className="absolute top-3 left-3 z-[450] px-3 py-1.5 rounded-xl border text-[11px] font-bold shadow-md k1-overlay-surface flex items-center gap-2 max-w-[65%]"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border-strong)',
          color: 'var(--k1-amber)',
        }}
      >
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{fallbackReason}</span>
        {onRetryVector && (
          <button
            type="button"
            onClick={onRetryVector}
            className="inline-flex items-center gap-1 underline cursor-pointer shrink-0"
            style={{ color: 'var(--k1-primary)' }}
          >
            <RotateCcw className="w-3 h-3" />
            Retry
          </button>
        )}
      </div>

      {/* Controls */}
      <div className="absolute top-3 right-3 z-[450] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setZoomOffset((z) => Math.min(4, z + 1))}
          aria-label="Zoom in"
          className="p-2 rounded-xl border shadow-sm k1-overlay-surface cursor-pointer"
          style={{ backgroundColor: 'var(--k1-bg-overlay)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoomOffset((z) => Math.max(-3, z - 1))}
          aria-label="Zoom out"
          className="p-2 rounded-xl border shadow-sm k1-overlay-surface cursor-pointer"
          style={{ backgroundColor: 'var(--k1-bg-overlay)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomOffset(0);
            setPanOffset({ dx: 0, dy: 0 });
          }}
          aria-label="Recenter map"
          className="px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 shadow-sm k1-overlay-surface cursor-pointer"
          style={{ backgroundColor: 'var(--k1-bg-overlay)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
        >
          <Crosshair className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
          <span className="hidden sm:inline">{simpleMode ? 'Center Map' : 'Fit Route'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? 'Exit fullscreen map' : 'Expand map'}
          className="p-2 rounded-xl border shadow-sm k1-overlay-surface cursor-pointer"
          style={{ backgroundColor: 'var(--k1-bg-overlay)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
        >
          {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Compact Map Legend */}
      <div
        className="absolute bottom-12 sm:bottom-3 left-3 right-3 sm:right-auto z-[400] k1-overlay-surface px-3 py-1.5 rounded-xl border shadow-sm text-[11px] flex flex-wrap items-center gap-2.5"
        style={{
          backgroundColor: 'var(--k1-bg-overlay)',
          borderColor: 'var(--k1-border)',
          color: 'var(--k1-text-primary)',
        }}
      >
        {simpleMode ? (
          <>
            <span className="flex items-center gap-1 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#15803D' }} />
              Green Dot: Start
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#C8232C' }} />
              Red Dot: Destination
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <span className="w-3 h-1 rounded-full" style={{ backgroundColor: '#2B5C8F' }} />
              Line: Your Route
            </span>
          </>
        ) : (
          <>
            <span className="flex items-center gap-1 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2B5C8F]" /> Metro
            </span>
            <span className="flex items-center gap-1 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C97608]" /> Bus
            </span>
            <span className="flex items-center gap-1 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EAB308]" /> Taxi
            </span>
            <span className="flex items-center gap-1 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" /> Ferry
            </span>
            <span className="flex items-center gap-1 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C8232C]" /> Tram
            </span>
          </>
        )}
      </div>

      {/* Bottom Right Attribution */}
      <div
        className="absolute bottom-2 right-2 z-[400] px-2 py-0.5 rounded-lg text-[10px] border"
        style={{ backgroundColor: 'var(--k1-bg-overlay)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-muted)' }}
      >
        &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap</a> contributors (<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer" className="underline">Fix map</a>)
      </div>
    </div>
  );
};
