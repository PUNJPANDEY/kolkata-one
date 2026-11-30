import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Map as MapLibreMap,
  AttributionControl,
  LngLatBounds,
  Popup,
  setWorkerUrl,
  type GeoJSONSource,
  type LngLatLike,
  type MapLayerMouseEvent,
  type MapMouseEvent,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  Maximize2,
  Minimize2,
  Crosshair,
  RotateCcw,
  AlertTriangle,
  Plus,
  Minus,
  Compass,
  Layers,
} from 'lucide-react';
import { Coordinates, JourneyOption, LocationItem } from '../types';
import { getModeConfig } from '../services/transportModes';
import { formatLegFareDisplay } from '../services/fareUtils';
import { useKolkataTheme } from '../context/themeCore';
import {
  buildRasterFallbackStyle,
  isWebGLSupported,
  resolveMapTileConfig,
} from '../services/mapTileConfig';
import { Map2DFallback } from './Map2DFallback';

type GeoPointFeature = {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: Record<string, unknown>;
};

type GeoLineFeature = {
  type: 'Feature';
  geometry: { type: 'LineString'; coordinates: [number, number][] };
  properties: Record<string, unknown>;
};

type GeoFeatureCollection = {
  type: 'FeatureCollection';
  features: (GeoPointFeature | GeoLineFeature)[];
};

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

const DEFAULT_CENTER_LNGLAT: [number, number] = [88.388, 22.576];
const HUBS_SRC = 'k1-hubs-src';
const ROUTES_SRC = 'k1-routes-src';
const TRANSFERS_SRC = 'k1-transfers-src';
const ENDPOINTS_SRC = 'k1-endpoints-src';
const LIVE_NAV_SRC = 'k1-live-nav-src';

if (typeof window !== 'undefined' && maplibreWorkerUrl) {
  setWorkerUrl(maplibreWorkerUrl);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function hubCategoryColor(category: string): string {
  if (category === 'metro_station') return '#2B5C8F';
  if (category === 'ferry_ghat') return '#0284C7';
  if (category === 'railway_terminal') return '#0F2442';
  if (category === 'tech_park') return '#D97706';
  return '#64748B';
}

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
  const mapHostElRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const activeBoundsRef = useRef<LngLatBounds | null>(null);
  const currentStyleKeyRef = useRef<string | null>(null);
  const styleReadyRef = useRef(false);
  const rasterFallbackRef = useRef(false);
  const styleErrorCountRef = useRef(0);
  const styleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pickCallbackRef = useRef(onMapPick);
  const pickTargetRef = useRef(pickTarget);
  const selectLocRef = useRef(onSelectLocation);
  const locationsByIdRef = useRef<Map<string, LocationItem>>(new Map());
  const overlayStateRef = useRef({
    origin,
    destination,
    allLocations,
    selectedJourney,
    activeNavPosition,
    isMidnight,
  });

  const [expanded, setExpanded] = useState(false);
  const [tileStatus, setTileStatus] = useState<TileStatus>('ok');
  const [tileRetryNonce, setTileRetryNonce] = useState(0);
  const [tilted, setTilted] = useState(false);
  const [bearingDeg, setBearingDeg] = useState(0);
  const [webglFailed, setWebglFailed] = useState(() => !isWebGLSupported());
  const [fallbackReason, setFallbackReason] = useState<string>(
    'WebGL unavailable — running 2D transit map fallback'
  );

  useEffect(() => {
    pickCallbackRef.current = onMapPick;
    pickTargetRef.current = pickTarget;
    selectLocRef.current = onSelectLocation;
  }, [onMapPick, pickTarget, onSelectLocation]);

  useEffect(() => {
    const mapById = new Map<string, LocationItem>();
    allLocations.forEach((loc) => mapById.set(loc.id, loc));
    locationsByIdRef.current = mapById;
    overlayStateRef.current = {
      origin,
      destination,
      allLocations,
      selectedJourney,
      activeNavPosition,
      isMidnight,
    };
  }, [origin, destination, allLocations, selectedJourney, activeNavPosition, isMidnight]);

  // Escape exits fullscreen map
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded]);

  const buildFeatureCollections = useCallback(() => {
    const st = overlayStateRef.current;

    const hubFeatures: GeoPointFeature[] = st.allLocations
      .filter((loc) => loc.id !== st.origin?.id && loc.id !== st.destination?.id)
      .map((loc) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [loc.coordinates.lng, loc.coordinates.lat],
        },
        properties: {
          id: loc.id,
          name: loc.name,
          zone: loc.zone,
          category: loc.category,
          data_status: loc.data_status,
          description: loc.description.slice(0, 100),
          color: hubCategoryColor(loc.category),
        },
      }));

    const routeFeatures: GeoLineFeature[] = [];
    const transferFeatures: GeoPointFeature[] = [];

    if (st.selectedJourney?.legs && st.selectedJourney.legs.length > 0) {
      st.selectedJourney.legs.forEach((leg, index) => {
        const modeCfg = getModeConfig(leg.mode);
        const hasDetailedGeometry = Boolean(leg.geometry && leg.geometry.length > 2);
        const pathLngLat: [number, number][] =
          leg.geometry && leg.geometry.length >= 2
            ? leg.geometry.map(([lat, lng]) => [lng, lat])
            : [
                [leg.from_coordinates.lng, leg.from_coordinates.lat],
                [leg.to_coordinates.lng, leg.to_coordinates.lat],
              ];

        const isRailOrFerry = ['metro', 'train', 'ferry', 'tram'].includes(leg.mode);
        const dashed =
          leg.mode === 'walking' ||
          leg.mode === 'ferry' ||
          (!hasDetailedGeometry && !isRailOrFerry);

        const alignmentLabel = hasDetailedGeometry
          ? 'OpenStreetMap Corridor Alignment'
          : isRailOrFerry
            ? 'Station-to-Station Corridor'
            : 'Approximate Connector (Road geometry unavailable)';

        routeFeatures.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: pathLngLat },
          properties: {
            legNumber: index + 1,
            lineName: leg.line_name,
            fromStop: leg.from_stop,
            toStop: leg.to_stop,
            durationMin: leg.duration_minutes,
            fareInr: leg.fare_inr,
            fareDisplay: formatLegFareDisplay(leg),
            modeColor: modeCfg.color,
            alignmentLabel,
            dashed,
            width: leg.mode === 'walking' ? 4 : 5.5,
          },
        });

        if (index > 0 && pathLngLat.length > 0) {
          transferFeatures.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: pathLngLat[0] },
            properties: {
              fromStop: leg.from_stop,
              lineName: leg.line_name,
              modeColor: modeCfg.color,
            },
          });
        }
      });
    }

    const endpointFeatures: GeoPointFeature[] = [];
    if (st.origin) {
      endpointFeatures.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [st.origin.coordinates.lng, st.origin.coordinates.lat],
        },
        properties: {
          kind: 'Origin',
          name: st.origin.name,
          color: '#15803D',
        },
      });
    }
    if (st.destination) {
      endpointFeatures.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [st.destination.coordinates.lng, st.destination.coordinates.lat],
        },
        properties: {
          kind: 'Destination',
          name: st.destination.name,
          color: '#C8232C',
        },
      });
    }

    const liveNavFeatures: GeoPointFeature[] = st.activeNavPosition
      ? [
          {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [st.activeNavPosition.lng, st.activeNavPosition.lat],
            },
            properties: {},
          },
        ]
      : [];

    return {
      hubs: { type: 'FeatureCollection' as const, features: hubFeatures },
      routes: { type: 'FeatureCollection' as const, features: routeFeatures },
      transfers: { type: 'FeatureCollection' as const, features: transferFeatures },
      endpoints: { type: 'FeatureCollection' as const, features: endpointFeatures },
      liveNav: { type: 'FeatureCollection' as const, features: liveNavFeatures },
    };
  }, []);

  const ensureAndSyncLayers = useCallback(
    (map: MapLibreMap, fitCamera = false) => {
      if (!styleReadyRef.current) return;
      try {
        if (!map.getStyle()) return;
      } catch {
        return;
      }

      const collections = buildFeatureCollections();
      const dark = overlayStateRef.current.isMidnight;
      const borderStroke = dark ? '#0A1324' : '#FFFDF8';

      const upsertSource = (id: string, data: GeoFeatureCollection) => {
        const existing = map.getSource(id) as GeoJSONSource | undefined;
        if (existing) {
          existing.setData(data as Parameters<GeoJSONSource['setData']>[0]);
        } else {
          map.addSource(id, {
            type: 'geojson',
            data: data as Parameters<GeoJSONSource['setData']>[0],
          });
        }
      };

      upsertSource(HUBS_SRC, collections.hubs);
      upsertSource(ROUTES_SRC, collections.routes);
      upsertSource(TRANSFERS_SRC, collections.transfers);
      upsertSource(ENDPOINTS_SRC, collections.endpoints);
      upsertSource(LIVE_NAV_SRC, collections.liveNav);

      if (!map.getLayer('k1-hubs-layer')) {
        map.addLayer({
          id: 'k1-hubs-layer',
          type: 'circle',
          source: HUBS_SRC,
          paint: {
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4, 14, 6, 17, 7.5],
            'circle-color': ['get', 'color'],
            'circle-stroke-color': borderStroke,
            'circle-stroke-width': 1.5,
            'circle-opacity': 0.9,
          },
        });
      } else {
        map.setPaintProperty('k1-hubs-layer', 'circle-stroke-color', borderStroke);
      }

      if (!map.getLayer('k1-routes-casing')) {
        map.addLayer({
          id: 'k1-routes-casing',
          type: 'line',
          source: ROUTES_SRC,
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': borderStroke,
            'line-width': ['+', ['get', 'width'], 3],
            'line-opacity': 0.85,
          },
        });
      } else {
        map.setPaintProperty('k1-routes-casing', 'line-color', borderStroke);
      }

      if (!map.getLayer('k1-routes-solid')) {
        map.addLayer({
          id: 'k1-routes-solid',
          type: 'line',
          source: ROUTES_SRC,
          filter: ['==', ['get', 'dashed'], false],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'modeColor'],
            'line-width': ['get', 'width'],
            'line-opacity': 0.94,
          },
        });
      }

      if (!map.getLayer('k1-routes-dashed')) {
        map.addLayer({
          id: 'k1-routes-dashed',
          type: 'line',
          source: ROUTES_SRC,
          filter: ['==', ['get', 'dashed'], true],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'modeColor'],
            'line-width': ['get', 'width'],
            'line-opacity': 0.85,
            'line-dasharray': [2.2, 1.8],
          },
        });
      }

      if (!map.getLayer('k1-transfers-layer')) {
        map.addLayer({
          id: 'k1-transfers-layer',
          type: 'circle',
          source: TRANSFERS_SRC,
          paint: {
            'circle-radius': 6.5,
            'circle-color': borderStroke,
            'circle-stroke-color': ['get', 'modeColor'],
            'circle-stroke-width': 3,
          },
        });
      } else {
        map.setPaintProperty('k1-transfers-layer', 'circle-color', borderStroke);
      }

      if (!map.getLayer('k1-endpoints-layer')) {
        map.addLayer({
          id: 'k1-endpoints-layer',
          type: 'circle',
          source: ENDPOINTS_SRC,
          paint: {
            'circle-radius': 9.5,
            'circle-color': ['get', 'color'],
            'circle-stroke-color': '#FFFDF8',
            'circle-stroke-width': 3,
          },
        });
      }

      if (!map.getLayer('k1-live-nav-halo')) {
        map.addLayer({
          id: 'k1-live-nav-halo',
          type: 'circle',
          source: LIVE_NAV_SRC,
          paint: {
            'circle-radius': 16,
            'circle-color': '#C8232C',
            'circle-opacity': 0.22,
          },
        });
      }
      if (!map.getLayer('k1-live-nav-core')) {
        map.addLayer({
          id: 'k1-live-nav-core',
          type: 'circle',
          source: LIVE_NAV_SRC,
          paint: {
            'circle-radius': 8.5,
            'circle-color': '#C8232C',
            'circle-stroke-color': '#FFFDF8',
            'circle-stroke-width': 3,
          },
        });
      }

      if (!fitCamera) return;

      const st = overlayStateRef.current;
      const bounds = new LngLatBounds();
      let hasRouteOrPair = false;

      if (st.selectedJourney?.legs && st.selectedJourney.legs.length > 0) {
        collections.routes.features.forEach((f: GeoLineFeature) => {
          f.geometry.coordinates.forEach((coord: [number, number]) =>
            bounds.extend(coord)
          );
        });
        if (st.origin) bounds.extend([st.origin.coordinates.lng, st.origin.coordinates.lat]);
        if (st.destination)
          bounds.extend([st.destination.coordinates.lng, st.destination.coordinates.lat]);
        hasRouteOrPair = true;
      } else if (st.origin && st.destination) {
        bounds.extend([st.origin.coordinates.lng, st.origin.coordinates.lat]);
        bounds.extend([st.destination.coordinates.lng, st.destination.coordinates.lat]);
        hasRouteOrPair = true;
      } else if (st.origin) {
        activeBoundsRef.current = null;
        map.jumpTo({
          center: [st.origin.coordinates.lng, st.origin.coordinates.lat],
          zoom: 14,
        });
        return;
      } else {
        st.allLocations.forEach((loc) =>
          bounds.extend([loc.coordinates.lng, loc.coordinates.lat])
        );
      }

      if (hasRouteOrPair && !bounds.isEmpty()) {
        activeBoundsRef.current = bounds;
        const ne = bounds.getNorthEast();
        const sw = bounds.getSouthWest();
        const spanDeg = Math.max(Math.abs(ne.lat - sw.lat), Math.abs(ne.lng - sw.lng));
        map.fitBounds(bounds, {
          padding: { top: 58, bottom: 64, left: 46, right: 46 },
          maxZoom: spanDeg < 0.01 ? 16 : 15,
          duration: 0,
        });
      } else if (!bounds.isEmpty()) {
        activeBoundsRef.current = bounds;
        map.fitBounds(bounds, {
          padding: { top: 50, bottom: 50, left: 40, right: 40 },
          maxZoom: 14,
          duration: 0,
        });
      }
    },
    [buildFeatureCollections]
  );

  // Keep a single persistent MapLibre host element across inline <-> fullscreen portal switches
  useLayoutEffect(() => {
    if (webglFailed) return;
    const slot = mapContainerRef.current;
    if (!slot) return;
    if (!mapHostElRef.current) {
      const host = document.createElement('div');
      host.style.width = '100%';
      host.style.height = '100%';
      mapHostElRef.current = host;
    }
    if (mapHostElRef.current.parentNode !== slot) {
      slot.appendChild(mapHostElRef.current);
      if (mapRef.current) {
        try {
          mapRef.current.resize();
        } catch {
          // ignore
        }
      }
    }
  }, [expanded, webglFailed]);

  // Initialize MapLibre GL Map once
  useEffect(() => {
    if (webglFailed) return;
    const container = mapHostElRef.current || mapContainerRef.current;
    if (!container || mapRef.current) return;

    const tileCfg = resolveMapTileConfig(overlayStateRef.current.isMidnight);
    currentStyleKeyRef.current = `${overlayStateRef.current.isMidnight ? 'dark' : 'light'}_${tileRetryNonce}`;
    styleReadyRef.current = false;
    rasterFallbackRef.current = false;
    styleErrorCountRef.current = 0;

    let map: MapLibreMap;
    try {
      map = new MapLibreMap({
        container,
        style: tileCfg.inlineStyle || tileCfg.styleUrl || buildRasterFallbackStyle(tileCfg.rasterFallbackUrl, tileCfg.attribution, overlayStateRef.current.isMidnight),
        center: DEFAULT_CENTER_LNGLAT,
        zoom: 12,
        pitch: 0,
        bearing: 0,
        maxPitch: 52,
        dragRotate: true,
        touchZoomRotate: true,
        attributionControl: false,
      });
    } catch {
      queueMicrotask(() => {
        setFallbackReason('MapLibre WebGL failed to initialize — running 2D fallback');
        setWebglFailed(true);
      });
      return;
    }

    map.addControl(
      new AttributionControl({
        compact: true,
        customAttribution: tileCfg.attribution,
      }),
      'bottom-right'
    );

    const openPopup = (lngLat: LngLatLike, html: string) => {
      if (popupRef.current) popupRef.current.remove();
      popupRef.current = new Popup({ offset: 10, maxWidth: '270px' })
        .setLngLat(lngLat)
        .setHTML(html)
        .addTo(map);
    };

    const clearStyleTimeout = () => {
      if (styleTimeoutRef.current) {
        clearTimeout(styleTimeoutRef.current);
        styleTimeoutRef.current = null;
      }
    };

    const triggerRasterFallback = () => {
      if (rasterFallbackRef.current) return;
      clearStyleTimeout();
      rasterFallbackRef.current = true;
      styleReadyRef.current = false;
      setTileStatus('fallback');
      const cfg = resolveMapTileConfig(overlayStateRef.current.isMidnight);
      try {
        map.setStyle(
          buildRasterFallbackStyle(
            cfg.rasterFallbackUrl,
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix map</a>) | KOLKATA ONE',
            overlayStateRef.current.isMidnight
          )
        );
      } catch {
        setTileStatus('error');
      }
    };

    if (tileCfg.usesVectorTiles) {
      clearStyleTimeout();
      styleTimeoutRef.current = setTimeout(() => {
        if (!styleReadyRef.current && !rasterFallbackRef.current) {
          triggerRasterFallback();
        }
      }, 6000);
    }

    map.on('style.load', () => {
      clearStyleTimeout();
      styleReadyRef.current = true;
      ensureAndSyncLayers(map, true);
    });

    map.on('load', () => {
      clearStyleTimeout();
      styleReadyRef.current = true;
      ensureAndSyncLayers(map, true);
      setTileStatus(rasterFallbackRef.current ? 'fallback' : 'ok');
    });

    map.on('rotate', () => {
      setBearingDeg(Math.round(map.getBearing()));
    });

    map.on('click', (e: MapMouseEvent) => {
      if (pickTargetRef.current && pickCallbackRef.current) {
        pickCallbackRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      }
    });

    map.on('click', 'k1-hubs-layer', (e: MapLayerMouseEvent) => {
      if (pickTargetRef.current) return;
      const feat = e.features?.[0];
      if (!feat?.properties) return;
      const p = feat.properties;
      openPopup(
        e.lngLat,
        `<div style="font-size:12px;min-width:170px;">
          <div style="font-weight:700;">${escapeHtml(String(p.name || ''))}</div>
          <div style="font-size:10px;opacity:0.75;text-transform:uppercase;margin:2px 0 6px;">
            ${escapeHtml(String(p.zone || ''))} • ${escapeHtml(String(p.category || '').replace('_', ' '))} • ${escapeHtml(String(p.data_status || ''))}
          </div>
          <div style="font-size:11px;">${escapeHtml(String(p.description || ''))}...</div>
        </div>`
      );
      const loc = locationsByIdRef.current.get(String(p.id || ''));
      if (loc && selectLocRef.current) selectLocRef.current(loc);
    });

    const handleRouteClick = (e: MapLayerMouseEvent) => {
      if (pickTargetRef.current) return;
      const feat = e.features?.[0];
      if (!feat?.properties) return;
      const p = feat.properties;
      openPopup(
        e.lngLat,
        `<div style="font-size:12px;">
          <div style="font-weight:700;">Leg ${escapeHtml(String(p.legNumber || ''))}: ${escapeHtml(String(p.lineName || ''))}</div>
          <div style="opacity:0.85;font-size:11px;">${escapeHtml(String(p.fromStop || ''))} → ${escapeHtml(String(p.toStop || ''))}</div>
          <div style="margin-top:4px;font-weight:700;">${escapeHtml(String(p.durationMin || ''))} min • ${escapeHtml(String(p.fareDisplay || 'Fare Unavailable'))}</div>
          <div style="margin-top:3px;font-size:10px;opacity:0.75;">${escapeHtml(String(p.alignmentLabel || ''))}</div>
        </div>`
      );
    };
    map.on('click', 'k1-routes-solid', handleRouteClick);
    map.on('click', 'k1-routes-dashed', handleRouteClick);

    map.on('click', 'k1-transfers-layer', (e: MapLayerMouseEvent) => {
      if (pickTargetRef.current) return;
      const feat = e.features?.[0];
      if (!feat?.properties) return;
      openPopup(
        e.lngLat,
        `<div style="font-size:12px;"><b>Transfer Interchange:</b> ${escapeHtml(String(feat.properties.fromStop || ''))}<br/><span style="font-size:11px;">Board ${escapeHtml(String(feat.properties.lineName || ''))}</span></div>`
      );
    });

    map.on('click', 'k1-endpoints-layer', (e: MapLayerMouseEvent) => {
      if (pickTargetRef.current) return;
      const feat = e.features?.[0];
      if (!feat?.properties) return;
      openPopup(
        e.lngLat,
        `<div style="font-size:12px;"><b>${escapeHtml(String(feat.properties.kind || ''))}:</b> ${escapeHtml(String(feat.properties.name || ''))}</div>`
      );
    });

    const interactiveLayers = [
      'k1-hubs-layer',
      'k1-routes-solid',
      'k1-routes-dashed',
      'k1-transfers-layer',
      'k1-endpoints-layer',
    ];
    interactiveLayers.forEach((layerId) => {
      map.on('mouseenter', layerId, () => {
        if (!pickTargetRef.current) map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', layerId, () => {
        map.getCanvas().style.cursor = pickTargetRef.current ? 'crosshair' : '';
      });
    });

    map.on('error', (ev: { error?: { message?: string } }) => {
      const msg = String(ev?.error?.message || '').toLowerCase();
      if (
        msg.includes('webgl') ||
        msg.includes('context') ||
        msg.includes('worker') ||
        msg.includes('failed to initialize')
      ) {
        clearStyleTimeout();
        setFallbackReason('MapLibre WebGL/Worker unavailable — switched to 2D fallback map');
        setWebglFailed(true);
        return;
      }
      styleErrorCountRef.current += 1;
      // Fall back immediately if the vector style itself failed to load (1st error while !styleReadyRef),
      // or after 2 tile/resource errors once a vector style has loaded.
      if (!rasterFallbackRef.current && (!styleReadyRef.current || styleErrorCountRef.current >= 2)) {
        triggerRasterFallback();
      } else if (rasterFallbackRef.current && styleErrorCountRef.current >= 5) {
        setTileStatus('error');
      }
    });

    const canvasEl = map.getCanvas();
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      clearStyleTimeout();
      setFallbackReason('GPU context lost — switched to 2D fallback map');
      setWebglFailed(true);
    };
    const onContextError = () => {
      clearStyleTimeout();
      setFallbackReason('WebGL context creation failed — switched to 2D fallback map');
      setWebglFailed(true);
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextcreationerror', onContextError);

    mapRef.current = map;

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
              const m = mapRef.current;
              if (!m || !mapContainerRef.current || !document.body.contains(mapContainerRef.current))
                return;
              try {
                m.resize();
                if (widthChanged && activeBoundsRef.current && !activeBoundsRef.current.isEmpty()) {
                  m.fitBounds(activeBoundsRef.current, {
                    padding: { top: 54, bottom: 62, left: 44, right: 44 },
                    maxZoom: 15,
                    duration: 0,
                  });
                }
              } catch {
                // ignore resize errors if unmounted
              }
            }, 110);
          })
        : null;
    observer?.observe(container);

    return () => {
      clearStyleTimeout();
      if (resizeTimer) clearTimeout(resizeTimer);
      observer?.disconnect();
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextcreationerror', onContextError);
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
      try {
        map.remove();
      } catch {
        // ignore unmount teardown noise
      }
      mapRef.current = null;
      currentStyleKeyRef.current = null;
    };
  }, [webglFailed, ensureAndSyncLayers, tileRetryNonce]);

  // Switch Cream / Midnight vector style cleanly while preserving overlays
  useEffect(() => {
    const map = mapRef.current;
    if (!map || webglFailed) return;
    const desiredKey = `${isMidnight ? 'dark' : 'light'}_${tileRetryNonce}`;
    if (currentStyleKeyRef.current === desiredKey) return;

    currentStyleKeyRef.current = desiredKey;
    styleReadyRef.current = false;
    rasterFallbackRef.current = false;
    styleErrorCountRef.current = 0;
    setTileStatus('ok');

    if (styleTimeoutRef.current) {
      clearTimeout(styleTimeoutRef.current);
      styleTimeoutRef.current = null;
    }

    const cfg = resolveMapTileConfig(isMidnight);
    if (cfg.usesVectorTiles) {
      styleTimeoutRef.current = setTimeout(() => {
        if (!styleReadyRef.current && !rasterFallbackRef.current && mapRef.current) {
          rasterFallbackRef.current = true;
          styleReadyRef.current = false;
          setTileStatus('fallback');
          try {
            mapRef.current.setStyle(
              buildRasterFallbackStyle(
                cfg.rasterFallbackUrl,
                '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix map</a>) | KOLKATA ONE',
                isMidnight
              )
            );
          } catch {
            setTileStatus('error');
          }
        }
      }, 6000);
    }

    map.setStyle(
      cfg.inlineStyle ||
        cfg.styleUrl ||
        buildRasterFallbackStyle(cfg.rasterFallbackUrl, cfg.attribution, isMidnight)
    );
  }, [isMidnight, tileRetryNonce, webglFailed]);

  // Sync transit overlays & route camera when data changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || webglFailed) return;
    if (styleReadyRef.current) {
      ensureAndSyncLayers(map, true);
    }
  }, [origin, destination, allLocations, selectedJourney, isMidnight, ensureAndSyncLayers, webglFailed]);

  // Fast live-GPS GeoJSON update without resetting camera or rebuilding routes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || webglFailed || !styleReadyRef.current) return;
    const src = map.getSource(LIVE_NAV_SRC) as GeoJSONSource | undefined;
    if (src) {
      src.setData({
        type: 'FeatureCollection',
        features: activeNavPosition
          ? [
              {
                type: 'Feature',
                geometry: {
                  type: 'Point',
                  coordinates: [activeNavPosition.lng, activeNavPosition.lat],
                },
                properties: {},
              },
            ]
          : [],
      } as Parameters<GeoJSONSource['setData']>[0]);
    }
  }, [activeNavPosition, webglFailed]);

  // Sync resize when toggling fullscreen or container height
  useEffect(() => {
    const map = mapRef.current;
    if (!map || webglFailed) return;
    const t = setTimeout(() => {
      if (!mapContainerRef.current || !document.body.contains(mapContainerRef.current)) return;
      try {
        map.resize();
        if (activeBoundsRef.current && !activeBoundsRef.current.isEmpty()) {
          map.fitBounds(activeBoundsRef.current, {
            padding: { top: 56, bottom: 58, left: 46, right: 46 },
            maxZoom: 15,
            duration: 0,
          });
        }
      } catch {
        // ignore
      }
    }, 180);
    return () => clearTimeout(t);
  }, [expanded, height, webglFailed]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.resize();
    if (activeBoundsRef.current && !activeBoundsRef.current.isEmpty()) {
      map.fitBounds(activeBoundsRef.current, {
        padding: { top: 56, bottom: 58, left: 46, right: 46 },
        maxZoom: 15,
        duration: 350,
      });
    } else {
      map.easeTo({ center: DEFAULT_CENTER_LNGLAT, zoom: 12, duration: 350 });
    }
  };

  const handleToggleTilt = () => {
    const map = mapRef.current;
    const next = !tilted;
    setTilted(next);
    if (map) {
      map.easeTo({ pitch: next ? 35 : 0, duration: 320 });
    }
  };

  const handleResetNorth = () => {
    const map = mapRef.current;
    setTilted(false);
    setBearingDeg(0);
    if (map) {
      map.easeTo({ bearing: 0, pitch: 0, duration: 300 });
    }
  };

  if (webglFailed) {
    return (
      <Map2DFallback
        origin={origin}
        destination={destination}
        allLocations={allLocations}
        selectedJourney={selectedJourney}
        activeNavPosition={activeNavPosition}
        pickTarget={pickTarget}
        onMapPick={onMapPick}
        height={height}
        onSelectLocation={onSelectLocation}
        expanded={expanded}
        onToggleExpand={() => setExpanded((e) => !e)}
        fallbackReason={fallbackReason}
        onRetryVector={() => {
          if (isWebGLSupported()) {
            setWebglFailed(false);
            setTileRetryNonce((n) => n + 1);
          }
        }}
      />
    );
  }

  const tileCfg = resolveMapTileConfig(isMidnight);

  const mapNode = (
    <div
      data-testid="interactive-kolkata-map"
      data-map-engine="maplibre-gl"
      data-tile-provider={tileCfg.providerLabel}
      data-tile-status={tileStatus}
      className={`overflow-hidden border transition-all ${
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

      {/* Map Controls: Zoom, Tilt, Reset North, Fit Route, Fullscreen */}
      <div className="absolute top-3 right-3 z-[450] flex flex-wrap items-center justify-end gap-1.5">
        <div
          className="flex items-center rounded-xl border shadow-sm k1-overlay-surface overflow-hidden"
          style={{
            backgroundColor: 'var(--k1-bg-overlay)',
            borderColor: 'var(--k1-border)',
          }}
        >
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 200 })}
            aria-label="Zoom in"
            title="Zoom in"
            className="p-2 border-r cursor-pointer transition-colors"
            style={{ borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 200 })}
            aria-label="Zoom out"
            title="Zoom out"
            className="p-2 cursor-pointer transition-colors"
            style={{ color: 'var(--k1-text-primary)' }}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleTilt}
          title={tilted ? 'Switch to flat top-down view' : 'Tilt camera for corridor perspective'}
          aria-label="Toggle map tilt"
          aria-pressed={tilted}
          className="px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 shadow-sm k1-overlay-surface transition-colors cursor-pointer"
          style={{
            backgroundColor: tilted ? 'var(--k1-primary-soft)' : 'var(--k1-bg-overlay)',
            borderColor: tilted ? 'var(--k1-primary)' : 'var(--k1-border)',
            color: tilted ? 'var(--k1-primary)' : 'var(--k1-text-primary)',
          }}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{tilted ? '35° Tilt' : '2D View'}</span>
        </button>

        {bearingDeg !== 0 && (
          <button
            type="button"
            onClick={handleResetNorth}
            title="Reset compass north"
            aria-label="Reset north"
            className="p-2 rounded-xl border shadow-sm k1-overlay-surface transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--k1-bg-overlay)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-primary)',
            }}
          >
            <Compass
              className="w-4 h-4 transition-transform"
              style={{
                color: 'var(--k1-primary)',
                transform: `rotate(${-bearingDeg}deg)`,
              }}
            />
          </button>
        )}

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
          className="absolute top-3 left-3 z-[450] px-3 py-1.5 rounded-xl border text-[11px] font-bold shadow-md k1-overlay-surface flex items-center gap-2"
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
          className="absolute top-14 sm:top-3 left-1/2 -translate-x-1/2 z-[450] px-4 py-2 rounded-full text-xs font-bold shadow-lg border flex items-center gap-2 whitespace-nowrap"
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

      {/* Compact Map Legend (offset clear of bottom-right MapLibre attribution across mobile & half-width Explore layout) */}
      <div
        className="absolute bottom-14 sm:bottom-11 left-3 right-3 sm:right-auto z-[400] k1-overlay-surface px-3 py-1.5 rounded-xl border shadow-sm text-[11px] flex flex-wrap items-center gap-2.5"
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
          <div className="fixed inset-0 z-[955] bg-black/55 backdrop-blur-xs">{mapNode}</div>,
          document.body
        )}
      </>
    );
  }

  return mapNode;
};
