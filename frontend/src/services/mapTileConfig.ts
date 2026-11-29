import type { StyleSpecification } from 'maplibre-gl';

export interface MapTileConfig {
  styleUrl?: string;
  inlineStyle?: StyleSpecification;
  rasterFallbackUrl: string;
  attribution: string;
  usesVectorTiles: boolean;
  providerLabel: string;
}

const DEFAULT_VECTOR_ATTR =
  '(<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix map</a>) | KOLKATA ONE';
const DEFAULT_RASTER_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (<a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix map</a>) | KOLKATA ONE';

/**
 * Resolves MapLibre GL vector styles using OpenFreeMap (zero API key, MIT, no request cap)
 * with optional project environment overrides and automatic OSM raster fallback.
 */
export function resolveMapTileConfig(isMidnight: boolean): MapTileConfig {
  const envLightStyle = (import.meta.env.VITE_MAP_LIGHT_STYLE_URL || '').trim();
  const envDarkStyle = (import.meta.env.VITE_MAP_DARK_STYLE_URL || '').trim();
  const envLightRaster = (import.meta.env.VITE_MAP_LIGHT_TILE_URL || '').trim();
  const envDarkRaster = (import.meta.env.VITE_MAP_DARK_TILE_URL || '').trim();
  const envAttr = (import.meta.env.VITE_MAP_ATTRIBUTION || '').trim();
  const vectorAttr = envAttr || DEFAULT_VECTOR_ATTR;
  const rasterAttr = envAttr || DEFAULT_RASTER_ATTR;

  if (isMidnight && envDarkStyle) {
    return {
      styleUrl: envDarkStyle,
      rasterFallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: vectorAttr,
      usesVectorTiles: true,
      providerLabel: 'Custom Dark Vector Style',
    };
  }

  if (!isMidnight && envLightStyle) {
    return {
      styleUrl: envLightStyle,
      rasterFallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: vectorAttr,
      usesVectorTiles: true,
      providerLabel: 'Custom Light Vector Style',
    };
  }

  if (isMidnight && envDarkRaster) {
    return {
      inlineStyle: buildRasterFallbackStyle(envDarkRaster, rasterAttr, false),
      rasterFallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: rasterAttr,
      usesVectorTiles: false,
      providerLabel: 'Custom Dark Raster Tiles',
    };
  }

  if (!isMidnight && envLightRaster) {
    return {
      inlineStyle: buildRasterFallbackStyle(envLightRaster, rasterAttr, false),
      rasterFallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: rasterAttr,
      usesVectorTiles: false,
      providerLabel: 'Custom Light Raster Tiles',
    };
  }

  return {
    styleUrl: isMidnight
      ? 'https://tiles.openfreemap.org/styles/dark'
      : 'https://tiles.openfreemap.org/styles/positron',
    rasterFallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: vectorAttr,
    usesVectorTiles: true,
    providerLabel: isMidnight
      ? 'OpenFreeMap Dark (OSM Vector)'
      : 'OpenFreeMap Positron (OSM Vector)',
  };
}

/**
 * Self-contained MapLibre StyleSpecification rendering OSM Standard raster tiles
 * cleanly inside MapLibre GL if vector style/tile endpoints are unreachable.
 */
export function buildRasterFallbackStyle(
  tileUrl: string,
  attribution: string,
  applyDarkTone = false
): StyleSpecification {
  return {
    version: 8,
    name: applyDarkTone ? 'Kolkata One OSM Raster Fallback (Dark)' : 'Kolkata One OSM Raster Fallback',
    sources: {
      osm_raster: {
        type: 'raster',
        tiles: [tileUrl],
        tileSize: 256,
        maxzoom: 19,
        attribution,
      },
    },
    layers: [
      {
        id: 'osm-raster-bg',
        type: 'background',
        paint: {
          'background-color': applyDarkTone ? '#0A1324' : '#FBF7EE',
        },
      },
      {
        id: 'osm-raster-layer',
        type: 'raster',
        source: 'osm_raster',
        paint: applyDarkTone
          ? {
              'raster-brightness-max': 0.55,
              'raster-contrast': 0.15,
              'raster-saturation': -0.35,
            }
          : {
              'raster-opacity': 0.96,
            },
      },
    ],
  };
}

/** Detects whether WebGL context creation succeeds on the current browser / Android WebView. */
export function isWebGLSupported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}
