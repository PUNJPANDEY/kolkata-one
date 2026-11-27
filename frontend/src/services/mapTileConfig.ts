export interface MapTileConfig {
  url: string;
  fallbackUrl: string;
  attribution: string;
  usesCustomDarkTiles: boolean;
  providerLabel: string;
}

/**
 * Resolves tile configuration for Leaflet:
 * - Supports project-owned environment overrides (`VITE_MAP_LIGHT_TILE_URL`,
 *   `VITE_MAP_DARK_TILE_URL`, `VITE_MAP_ATTRIBUTION`) without embedding keys in source.
 * - Defaults to official OpenStreetMap standard tiles (zero API-key watermark) with
 *   a Humanitarian OSM backup mirror and CSS Midnight tile-pane grading for Dark mode.
 */
export function resolveMapTileConfig(isMidnight: boolean): MapTileConfig {
  const envLight = (import.meta.env.VITE_MAP_LIGHT_TILE_URL || '').trim();
  const envDark = (import.meta.env.VITE_MAP_DARK_TILE_URL || '').trim();
  const envAttr = (import.meta.env.VITE_MAP_ATTRIBUTION || '').trim();

  if (isMidnight && envDark) {
    return {
      url: envDark,
      fallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution:
        envAttr ||
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | KOLKATA ONE',
      usesCustomDarkTiles: true,
      providerLabel: 'Custom Dark Map Provider',
    };
  }

  if (!isMidnight && envLight) {
    return {
      url: envLight,
      fallbackUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution:
        envAttr ||
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | KOLKATA ONE',
      usesCustomDarkTiles: false,
      providerLabel: 'Custom Light Map Provider',
    };
  }

  return {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    fallbackUrl: 'https://a.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | KOLKATA ONE',
    usesCustomDarkTiles: false,
    providerLabel: 'OpenStreetMap Standard',
  };
}
