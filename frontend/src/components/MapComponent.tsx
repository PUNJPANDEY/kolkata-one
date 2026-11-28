import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import L from 'leaflet';
import { Maximize2, Minimize2, Crosshair, RotateCcw, AlertTriangle } from 'lucide-react';
import { Coordinates, JourneyOption, LocationItem } from '../types';
import { getModeConfig } from '../services/transportModes';
import { useKolkataTheme } from '../context/themeCore';
import { resolveMapTileConfig } from '../services/mapTileConfig';

interface MapComponentProps {
  origin?: LocationItem | null;
  destination?: LocationItem | null;
  allLocations?: LocationItem[];
  selectedJourney?: JourneyOption | null;
  activeNavPosition?: Coordinates | null;
  pickTarget?: 'origin' | 'destination' | null;
  onMapPick?: (coords: Coordinates) => void;
  height?: string;
  onSelectLocation?: (loc: LocationItem) => void;
}

type TileStatus = 'ok' | 'fallback' | 'error';

export const MapComponent: React.FC<MapComponentProps> = ({
  origin,
  destination,
  allLocations = [],
  selectedJourney,
  activeNavPosition,
  pickTarget = null,
  onMapPick,
  height = '490px',
  onSelectLocation,
}) => {
  const { isMidnight, simpleMode } = useKolkataTheme();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const currentTileUrlRef = useRef<string | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const navMarkerRef = useRef<L.CircleMarker | null>(null);
  const activeBoundsRef = useRef<L.LatLngBounds | null>(null);
  const pickCallbackRef = useRef(onMapPick);
  const pickTargetRef = useRef(pickTarget);
  const [expanded, setExpanded] = useState(false);
  const [tileStatus, setTileStatus] = useState<TileStatus>('ok');
  const [tileRetryNonce, setTileRetryNonce] = useState(0);

  useEffect(() => {
    pickCallbackRef.current = onMapPick;
    pickTargetRef.current = pickTarget;
  }, [onMapPick, pickTarget]);

  // Allow Escape key to exit fullscreen map
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  // Initialize Leaflet Map once + attach ResizeObserver for crisp responsive sizing
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if (!mapInstanceRef.current) {
      const map = L.map(container, {
        center: [22.576, 88.388],
        zoom: 12,
        zoomControl: true,
      });

      map.on('click', (e: L.LeafletMouseEvent) => {
        if (pickTargetRef.current && pickCallbackRef.current) {
          pickCallbackRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let lastWidth = container.clientWidth;
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            const nextWidth = Math.round(entries[0]?.contentRect.width || container.clientWidth);
            const widthChanged = Math.abs(nextWidth - lastWidth) > 24;
            lastWidth = nextWidth;
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
              const m = mapInstanceRef.current;
              if (!m || !mapContainerRef.current || !document.body.contains(mapContainerRef.current)) return;
              try {
                m.invalidateSize({ animate: false });
                if (widthChanged && activeBoundsRef.current?.isValid()) {
                  m.fitBounds(activeBoundsRef.current, {
                    paddingTopLeft: [44, 54],
                    paddingBottomRight: [44, 62],
                    maxZoom: 15,
                    animate: false,
                  });
                }
              } catch {
                // ignore if Leaflet unmounted mid-resize
              }
            }, 110);
          })
        : null;
    observer?.observe(container);

    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      observer?.disconnect();
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.stop();
        } catch {
          // ignore animation stop errors during unmount
        }
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
        navMarkerRef.current = null;
      }
    };
  }, []);

  // Theme-matched authentic geographic tiles with automatic fallback & offline recovery
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const tileCfg = resolveMapTileConfig(isMidnight);
    if (tileRetryNonce === 0 && tileLayerRef.current && currentTileUrlRef.current === tileCfg.url) {
      return;
    }

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    currentTileUrlRef.current = tileCfg.url;
    setTileStatus('ok');

    const layer = L.tileLayer(tileCfg.url, {
      attribution: tileCfg.attribution,
      maxZoom: 19,
    });

    let switchedToFallback = false;
    let fallbackErrors = 0;

    layer.on('tileload', () => {
      setTileStatus(switchedToFallback ? 'fallback' : 'ok');
    });

    layer.on('tileerror', () => {
      if (!switchedToFallback && tileCfg.fallbackUrl !== tileCfg.url) {
        switchedToFallback = true;
        currentTileUrlRef.current = tileCfg.fallbackUrl;
        setTileStatus('fallback');
        layer.setUrl(tileCfg.fallbackUrl);
      } else {
        fallbackErrors += 1;
        if (fallbackErrors >= 3) {
          setTileStatus('error');
        }
      }
    });

    tileLayerRef.current = layer.addTo(map);
  }, [isMidnight, tileRetryNonce]);

  // Recalculate size and preserve active bounds cleanly when toggling fullscreen or container height
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const t = setTimeout(() => {
      if (!mapContainerRef.current || !document.body.contains(mapContainerRef.current)) return;
      try {
        map.invalidateSize({ animate: false });
        if (activeBoundsRef.current?.isValid()) {
          map.fitBounds(activeBoundsRef.current, {
            paddingTopLeft: [46, 56],
            paddingBottomRight: [46, 58],
            maxZoom: 15,
            animate: false,
          });
        }
      } catch {
        // ignore if unmounted
      }
    }, 200);
    return () => clearTimeout(t);
  }, [expanded, height]);

  // Draw Verified Hubs, Route Geometry, Interchange Nodes, and Origin/Destination Pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!map || !layers) return;

    layers.clearLayers();
    const bounds = L.latLngBounds([]);

    allLocations.forEach((loc) => {
      const isOrigin = origin?.id === loc.id;
      const isDest = destination?.id === loc.id;
      if (isOrigin || isDest) return;

      let markerColor = '#64748B';
      if (loc.category === 'metro_station') markerColor = '#2B5C8F';
      else if (loc.category === 'ferry_ghat') markerColor = '#0284C7';
      else if (loc.category === 'railway_terminal') markerColor = '#0F2442';
      else if (loc.category === 'tech_park') markerColor = '#D97706';

      const marker = L.circleMarker([loc.coordinates.lat, loc.coordinates.lng], {
        radius: 5,
        fillColor: markerColor,
        color: isMidnight ? '#0A1324' : '#FFFDF8',
        weight: 1.5,
        opacity: 0.9,
        fillOpacity: 0.85,
      });

      marker.bindPopup(`
        <div style="font-family: inherit; font-size: 12px; min-width: 175px;">
          <div style="font-weight: 700;">${loc.name}</div>
          <div style="font-size: 10px; opacity: 0.75; text-transform: uppercase; margin: 2px 0 6px;">
            ${loc.zone} • ${loc.category.replace('_', ' ')} • ${loc.data_status}
          </div>
          <div style="font-size: 11px;">${loc.description.slice(0, 95)}...</div>
        </div>
      `);

      if (onSelectLocation) {
        marker.on('click', () => onSelectLocation(loc));
      }
      layers.addLayer(marker);
      bounds.extend([loc.coordinates.lat, loc.coordinates.lng]);
    });

    if (selectedJourney && selectedJourney.legs.length > 0) {
      const routeBounds = L.latLngBounds([]);

      selectedJourney.legs.forEach((leg, index) => {
        const modeCfg = getModeConfig(leg.mode);
        const hasDetailedGeometry = Boolean(leg.geometry && leg.geometry.length > 2);
        const pathCoords: [number, number][] =
          leg.geometry && leg.geometry.length >= 2
            ? leg.geometry
            : [
                [leg.from_coordinates.lat, leg.from_coordinates.lng],
                [leg.to_coordinates.lat, leg.to_coordinates.lng],
              ];

        pathCoords.forEach((pt) => routeBounds.extend(pt));

        const isRailOrFerry = ['metro', 'train', 'ferry', 'tram'].includes(leg.mode);
        const dashArray =
          leg.mode === 'walking'
            ? '5, 6'
            : leg.mode === 'ferry'
              ? '7, 6'
              : !hasDetailedGeometry && !isRailOrFerry
                ? '6, 5'
                : undefined;

        const alignmentLabel = hasDetailedGeometry
          ? 'OpenStreetMap Corridor Alignment'
          : isRailOrFerry
            ? 'Station-to-Station Corridor'
            : 'Approximate Connector (Road geometry unavailable)';

        const polyline = L.polyline(pathCoords, {
          color: modeCfg.color,
          weight: leg.mode === 'walking' ? 4 : 6,
          opacity: hasDetailedGeometry || isRailOrFerry ? 0.92 : 0.78,
          dashArray,
          className: dashArray ? undefined : 'k1-route-line',
        });

        polyline.bindPopup(`
          <div style="font-family: inherit; font-size: 12px;">
            <div style="font-weight: 700;">Leg ${index + 1}: ${leg.line_name}</div>
            <div style="opacity: 0.85; font-size: 11px;">${leg.from_stop} → ${leg.to_stop}</div>
            <div style="margin-top: 4px; font-weight: 700;">
              ${leg.duration_minutes} min • ₹${leg.fare_inr}
            </div>
            <div style="margin-top: 3px; font-size: 10px; opacity: 0.75;">
              ${alignmentLabel}
            </div>
          </div>
        `);
        layers.addLayer(polyline);

        // Render transfer interchange nodes explicitly on legs after the first so they never clash with Origin pin
        if (index > 0) {
          const transferNode = L.circleMarker(pathCoords[0], {
            radius: 6.5,
            fillColor: isMidnight ? '#0A1324' : '#FFFDF8',
            color: modeCfg.color,
            weight: 3,
            fillOpacity: 1,
          });
          transferNode.bindPopup(
            `<b>Transfer Interchange:</b> ${leg.from_stop}<br/><span style="font-size:11px;">Board ${leg.line_name}</span>`
          );
          layers.addLayer(transferNode);
        }
      });

      if (origin) {
        routeBounds.extend([origin.coordinates.lat, origin.coordinates.lng]);
      }
      if (destination) {
        routeBounds.extend([destination.coordinates.lat, destination.coordinates.lng]);
      }

      if (routeBounds.isValid()) {
        activeBoundsRef.current = routeBounds;
        const spanDeg = Math.max(
          Math.abs(routeBounds.getNorth() - routeBounds.getSouth()),
          Math.abs(routeBounds.getEast() - routeBounds.getWest())
        );
        map.fitBounds(routeBounds, {
          paddingTopLeft: [46, 56],
          paddingBottomRight: [46, 58],
          maxZoom: spanDeg < 0.01 ? 16 : 15,
          animate: false,
        });
      }
    } else if (origin && destination) {
      const pairBounds = L.latLngBounds([
        [origin.coordinates.lat, origin.coordinates.lng],
        [destination.coordinates.lat, destination.coordinates.lng],
      ]);
      activeBoundsRef.current = pairBounds;
      map.fitBounds(pairBounds, {
        paddingTopLeft: [54, 62],
        paddingBottomRight: [54, 62],
        maxZoom: 15,
        animate: false,
      });
    } else if (origin) {
      map.setView([origin.coordinates.lat, origin.coordinates.lng], 14, { animate: false });
    } else if (bounds.isValid()) {
      activeBoundsRef.current = bounds;
      map.fitBounds(bounds, { paddingTopLeft: [40, 50], paddingBottomRight: [40, 50], animate: false });
    }

    // Draw Origin and Destination pins last so they stay cleanly on top of polylines
    if (origin) {
      const origMarker = L.circleMarker([origin.coordinates.lat, origin.coordinates.lng], {
        radius: 10,
        fillColor: '#15803D',
        color: '#FFFDF8',
        weight: 3,
        opacity: 1,
        fillOpacity: 1,
      });
      origMarker.bindPopup(`<b>Origin:</b> ${origin.name}`);
      layers.addLayer(origMarker);
      origMarker.bringToFront();
    }

    if (destination) {
      const destMarker = L.circleMarker(
        [destination.coordinates.lat, destination.coordinates.lng],
        {
          radius: 10,
          fillColor: '#C8232C',
          color: '#FFFDF8',
          weight: 3,
          opacity: 1,
          fillOpacity: 1,
        }
      );
      destMarker.bindPopup(`<b>Destination:</b> ${destination.name}`);
      layers.addLayer(destMarker);
      destMarker.bringToFront();
    }
  }, [origin, destination, allLocations, selectedJourney, onSelectLocation, isMidnight]);

  // Live Navigation Marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!activeNavPosition) {
      if (navMarkerRef.current) {
        navMarkerRef.current.remove();
        navMarkerRef.current = null;
      }
      return;
    }

    if (!navMarkerRef.current) {
      navMarkerRef.current = L.circleMarker([activeNavPosition.lat, activeNavPosition.lng], {
        radius: 9,
        fillColor: '#C8232C',
        color: '#FFFDF8',
        weight: 3.5,
        fillOpacity: 1,
        pane: 'markerPane',
      }).addTo(map);
      navMarkerRef.current.bindTooltip('Live Position', { direction: 'top' });
    } else {
      navMarkerRef.current.setLatLng([activeNavPosition.lat, activeNavPosition.lng]);
    }
  }, [activeNavPosition]);

  const handleRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.invalidateSize({ animate: false });
    if (activeBoundsRef.current?.isValid()) {
      map.fitBounds(activeBoundsRef.current, {
        paddingTopLeft: [46, 56],
        paddingBottomRight: [46, 58],
        maxZoom: 15,
        animate: false,
      });
    } else {
      map.setView([22.576, 88.388], 12, { animate: false });
    }
  };

  const tileCfg = resolveMapTileConfig(isMidnight);

  const mapNode = (
    <div
      data-testid="interactive-kolkata-map"
      data-tile-provider={tileCfg.providerLabel}
      data-tile-status={tileStatus}
      className={`overflow-hidden border transition-all ${
        isMidnight && !tileCfg.usesCustomDarkTiles ? 'k1-map-midnight-tiles' : ''
      } ${
        expanded
          ? 'fixed inset-3 sm:inset-6 z-[960] rounded-3xl shadow-2xl'
          : 'relative w-full rounded-3xl'
      }`}
      style={{
        backgroundColor: 'var(--k1-bg-surface)',
        borderColor: 'var(--k1-border)',
        boxShadow: 'var(--k1-shadow-card)',
      }}
    >
      <div
        ref={mapContainerRef}
        style={{ height: expanded ? '100%' : height, minHeight: expanded ? '100%' : '360px' }}
        className={`z-0 ${pickTarget ? 'cursor-crosshair' : ''}`}
      />

      {/* Map Controls: Fit Route + Fullscreen */}
      <div className="absolute top-3 right-3 z-[450] flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter map to route"
          aria-label="Recenter map"
          className="px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 shadow-sm k1-overlay-surface transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-overlay)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          <Crosshair className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
          <span className="hidden sm:inline">{simpleMode ? 'Center Map' : 'Fit Route'}</span>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          title={expanded ? 'Exit fullscreen map' : 'Expand map'}
          aria-label={expanded ? 'Exit fullscreen map' : 'Expand map'}
          className="p-2 rounded-xl border shadow-sm k1-overlay-surface transition-colors cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-overlay)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-primary)',
          }}
        >
          {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Tile Fallback / Offline Status Pill */}
      {tileStatus === 'error' && (
        <div
          data-testid="map-tile-status"
          className="absolute top-3 left-14 z-[450] px-3 py-1.5 rounded-xl border text-[11px] font-bold shadow-md k1-overlay-surface flex items-center gap-2"
          style={{
            backgroundColor: 'var(--k1-bg-overlay)',
            borderColor: 'var(--k1-border-strong)',
            color: 'var(--k1-amber)',
          }}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Map background tiles unavailable — route lines remain active.</span>
          <button
            type="button"
            onClick={() => setTileRetryNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 underline cursor-pointer"
            style={{ color: 'var(--k1-primary)' }}
          >
            <RotateCcw className="w-3 h-3" />
            Retry
          </button>
        </div>
      )}

      {/* Map Pick Instruction Banner */}
      {pickTarget && (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[450] px-4 py-2 rounded-full text-xs font-bold shadow-lg border flex items-center gap-2 whitespace-nowrap"
          style={{
            backgroundColor: 'var(--k1-primary)',
            borderColor: '#FFFFFF',
            color: '#FFFFFF',
          }}
        >
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>
            Tap anywhere on Kolkata map to set {pickTarget === 'origin' ? 'Origin' : 'Destination'}
          </span>
        </div>
      )}

      {/* Compact Map Legend (offset clear of 2-line Leaflet attribution on narrow mobile) */}
      <div
        className="absolute bottom-11 sm:bottom-3 left-3 right-3 sm:right-auto z-[400] k1-overlay-surface px-3 py-1.5 rounded-xl border shadow-sm text-[11px] flex flex-wrap items-center gap-2.5"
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
    </div>
  );

  if (expanded && typeof document !== 'undefined') {
    return (
      <>
        <div style={{ height, minHeight: '360px' }} aria-hidden="true" />
        {createPortal(
          <div className="fixed inset-0 z-[955] bg-black/55 backdrop-blur-xs">
            {mapNode}
          </div>,
          document.body
        )}
      </>
    );
  }

  return mapNode;
};
