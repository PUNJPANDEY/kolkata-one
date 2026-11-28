import kolkataHubsRaw from '../data/kolkataHubs.json';
import kolkataPlacesRaw from '../data/kolkataPlaces.json';
import { Coordinates, LocationItem, PlaceAlternative, PlacePoint } from '../types';

export const VERIFIED_KOLKATA_HUBS: LocationItem[] = kolkataHubsRaw as LocationItem[];

export interface CatalogPlaceEntry {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  zone: string;
  kind: string;
  aliases?: string[];
}

export const KOLKATA_CATALOG_PLACES: CatalogPlaceEntry[] = kolkataPlacesRaw as CatalogPlaceEntry[];

function haversineMetersSimple(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lng2 - lng1);
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return 2 * 6371000 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeKolkataText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\broad\b/g, 'rd')
    .replace(/\bstreet\b/g, 'st')
    .replace(/\bsarani\b/g, 'sarani')
    .replace(/beliaghata/g, 'beleghata')
    .replace(/sovabazar|sobhazabar/g, 'shobhabazar')
    .replace(/shyam bazar/g, 'shyambazar')
    .replace(/dharamtalla|dharmatala/g, 'esplanade')
    .replace(/tollygunj\b/g, 'tollygunge')
    .replace(/b\.?b\.?d\.?\s*bagh?/g, 'bbd bagh')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function catalogPlaceToPlacePoint(p: CatalogPlaceEntry): PlacePoint {
  return {
    id: p.id,
    name: p.name,
    subtitle: p.subtitle,
    coordinates: { lat: p.lat, lng: p.lng },
    zone: p.zone,
    source: 'osm_place',
  };
}

/** Kolkata Metropolitan Service Area Bounding Box (Howrah, Kolkata, Salt Lake, New Town, Dum Dum, Behala, Garia) */
export const KOLKATA_BOUNDS = {
  minLat: 22.38,
  maxLat: 22.78,
  minLng: 88.20,
  maxLng: 88.55,
};

export function isWithinKolkataBounds(coords: Coordinates): boolean {
  return (
    coords.lat >= KOLKATA_BOUNDS.minLat &&
    coords.lat <= KOLKATA_BOUNDS.maxLat &&
    coords.lng >= KOLKATA_BOUNDS.minLng &&
    coords.lng <= KOLKATA_BOUNDS.maxLng
  );
}

export function hubToPlacePoint(hub: LocationItem): PlacePoint {
  return {
    id: hub.id,
    name: hub.name,
    subtitle: `${hub.zone} • Verified Transit Hub`,
    coordinates: hub.coordinates,
    zone: hub.zone,
    source: 'verified_hub',
    available_modes: hub.available_modes,
  };
}

/**
 * Parse raw coordinate input such as "22.5726, 88.3639" or "22.5726 88.3639".
 */
export function parseCoordinateInput(raw: string): Coordinates | null {
  const match = raw
    .trim()
    .match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

export interface SearchLocationsResult {
  results: PlacePoint[];
  error?: string;
}

/**
 * Search any location globally (with Kolkata bias) combining:
 * 1) Coordinate literal parsing
 * 2) Instant verified Kolkata One transit hubs matching query
 * 3) Open-source OpenStreetMap Photon API autocomplete + Nominatim fallback
 */
export async function searchDynamicLocations(
  query: string,
  signal?: AbortSignal
): Promise<SearchLocationsResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { results: VERIFIED_KOLKATA_HUBS.slice(0, 6).map(hubToPlacePoint) };
  }

  // 1. Direct coordinate support (enforcing Kolkata-only service area)
  const parsedCoord = parseCoordinateInput(trimmed);
  if (parsedCoord) {
    if (!isWithinKolkataBounds(parsedCoord)) {
      return {
        results: [],
        error:
          'These coordinates are outside Kolkata One’s Kolkata & Howrah service area. Please enter a location within Kolkata.',
      };
    }
    return {
      results: [
        {
          id: `coord_${parsedCoord.lat.toFixed(4)}_${parsedCoord.lng.toFixed(4)}`,
          name: `Coordinates (${parsedCoord.lat.toFixed(4)}, ${parsedCoord.lng.toFixed(4)})`,
          subtitle: 'Kolkata Service Area • Custom Coordinates',
          coordinates: parsedCoord,
          zone: 'Kolkata Custom',
          source: 'coordinates',
        },
      ],
    };
  }

  // 2. Local verified Kolkata hubs + expanded verified OSM/bus-stop gazetteer match
  const qLower = trimmed.toLowerCase();
  const qNorm = normalizeKolkataText(trimmed);

  const localHubMatches = VERIFIED_KOLKATA_HUBS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(qLower) ||
      normalizeKolkataText(loc.name).includes(qNorm) ||
      loc.zone.toLowerCase().includes(qLower) ||
      loc.nearby_landmarks.some(
        (lm) => lm.toLowerCase().includes(qLower) || normalizeKolkataText(lm).includes(qNorm)
      )
  )
    .slice(0, 4)
    .map(hubToPlacePoint);

  const scoredCatalogMatches: { score: number; place: PlacePoint }[] = [];
  for (const p of KOLKATA_CATALOG_PLACES) {
    const nLower = p.name.toLowerCase();
    const nNorm = normalizeKolkataText(p.name);
    const aliases = p.aliases || [];
    let score = 0;
    if (nLower === qLower || nNorm === qNorm) score = 100;
    else if (nLower.startsWith(qLower) || nNorm.startsWith(qNorm)) score = 85;
    else if (nLower.includes(qLower) || nNorm.includes(qNorm)) score = 68;
    else if (
      aliases.some((al) => {
        const an = normalizeKolkataText(al);
        return al.toLowerCase().includes(qLower) || (qNorm.length >= 3 && an.includes(qNorm));
      })
    ) {
      score = 56;
    }
    if (score > 0) {
      if (p.kind === 'road' || p.kind === 'suburb' || p.kind === 'neighbourhood') score += 6;
      scoredCatalogMatches.push({ score, place: catalogPlaceToPlacePoint(p) });
    }
  }
  scoredCatalogMatches.sort((a, b) => b.score - a.score || a.place.name.length - b.place.name.length);
  const catalogMatches = scoredCatalogMatches.slice(0, 6).map((x) => x.place);

  const localMatches: PlacePoint[] = [...localHubMatches];
  for (const cm of catalogMatches) {
    const dup = localMatches.some(
      (ex) =>
        normalizeKolkataText(ex.name) === normalizeKolkataText(cm.name) &&
        haversineMetersSimple(ex.coordinates.lat, ex.coordinates.lng, cm.coordinates.lat, cm.coordinates.lng) < 400
    );
    if (!dup) localMatches.push(cm);
  }

  if (trimmed.length < 2) {
    return { results: localMatches.slice(0, 6) };
  }

  // 3. Query Photon OSM geocoder strictly bounded to Kolkata Metropolitan Area
  const remoteResults: PlacePoint[] = [];
  let hadNetworkError = false;
  const bbox = `${KOLKATA_BOUNDS.minLng},${KOLKATA_BOUNDS.minLat},${KOLKATA_BOUNDS.maxLng},${KOLKATA_BOUNDS.maxLat}`;

  try {
    const photonUrl =
      `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}` +
      `&lat=22.5726&lon=88.3639&bbox=${bbox}&limit=8&lang=en`;
    const res = await fetch(photonUrl, { signal });
    if (!res.ok) throw new Error(`Geocoder HTTP ${res.status}`);
    const data = await res.json();
    const features = Array.isArray(data?.features) ? data.features : [];
    for (const feat of features) {
      const props = feat?.properties || {};
      const coords = feat?.geometry?.coordinates;
      if (!Array.isArray(coords) || coords.length < 2) continue;
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
      if (!isWithinKolkataBounds({ lat, lng })) continue;
      const name = props.name || props.street || props.city || props.county || trimmed;
      const parts = [
        props.street,
        props.district || props.locality || props.suburb,
        props.city || props.town || props.county,
        props.state,
        props.country,
      ].filter((p: unknown): p is string => typeof p === 'string' && p.length > 0 && p !== name);
      const dedupParts = Array.from(new Set(parts));
      remoteResults.push({
        id: `osm_${props.osm_id || `${lat.toFixed(4)}_${lng.toFixed(4)}`}`,
        name,
        subtitle: dedupParts.join(', ') || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        coordinates: { lat, lng },
        zone: props.district || props.city || props.state || 'External Location',
        source: 'geocoded',
      });
    }
  } catch (err: unknown) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    hadNetworkError = true;
  }

  // Fallback to Nominatim strictly bounded to Kolkata viewbox
  if (remoteResults.length === 0 && trimmed.length >= 3) {
    try {
      const nomUrl =
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(trimmed)}` +
        `&viewbox=${KOLKATA_BOUNDS.minLng},${KOLKATA_BOUNDS.maxLat},${KOLKATA_BOUNDS.maxLng},${KOLKATA_BOUNDS.minLat}&bounded=1&limit=5`;
      const nomRes = await fetch(nomUrl, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (nomRes.ok) {
        hadNetworkError = false;
        const nomData = await nomRes.json();
        if (Array.isArray(nomData)) {
          for (const item of nomData) {
            const lat = parseFloat(item.lat);
            const lng = parseFloat(item.lon);
            if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
            if (!isWithinKolkataBounds({ lat, lng })) continue;
            const fullName = String(item.display_name || trimmed);
            const parts = fullName.split(',').map((s: string) => s.trim());
            const shortName = parts[0] || trimmed;
            remoteResults.push({
              id: `nom_${item.place_id || `${lat.toFixed(4)}_${lng.toFixed(4)}`}`,
              name: shortName,
              subtitle: parts.slice(1, 5).join(', ') || fullName,
              coordinates: { lat, lng },
              zone: parts[1] || 'Geocoded',
              source: 'geocoded',
            });
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') {
        throw err;
      }
      hadNetworkError = true;
    }
  }

  // Merge verified hubs + remote geocoded places without near-duplicate names
  const combined: PlacePoint[] = [...localMatches];
  for (const r of remoteResults) {
    const duplicate = combined.some(
      (c) =>
        c.name.toLowerCase() === r.name.toLowerCase() &&
        Math.abs(c.coordinates.lat - r.coordinates.lat) < 0.005 &&
        Math.abs(c.coordinates.lng - r.coordinates.lng) < 0.005
    );
    if (!duplicate) combined.push(r);
  }

  if (combined.length === 0 && hadNetworkError) {
    return {
      results: [],
      error:
        'Geocoding service unreachable right now. You can enter coordinates (e.g. 22.5726, 88.3639) or pick a location directly on the map.',
    };
  }

  return { results: combined.slice(0, 8) };
}

/**
 * Pure helper to build an accurate street-level label & nearby alternatives
 * from Nominatim address details, Photon features, and local catalog candidates,
 * without ever mutating the raw GPS coordinates.
 */
export function resolveStreetAwareReverseLabel(
  coords: Coordinates,
  options: {
    nominatimData?: {
      display_name?: string;
      name?: string;
      address?: Record<string, string>;
    } | null;
    photonFeatures?: Array<{
      geometry?: { coordinates?: number[] };
      properties?: Record<string, unknown>;
    }>;
    nearbyCatalogPlaces?: CatalogPlaceEntry[];
    source: 'map_pick' | 'gps';
    accuracyMeters?: number;
  }
): PlacePoint {
  const { nominatimData, photonFeatures = [], nearbyCatalogPlaces = [], source, accuracyMeters } = options;

  const addr = nominatimData?.address || {};
  const nomRoad = addr.road || addr.pedestrian || addr.footway || '';
  const nomArea =
    addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || addr.city || 'Kolkata';

  const alternatives: PlaceAlternative[] = [];
  const seenAlt = new Set<string>();
  const addAlt = (label: string, lat: number, lng: number, subtitle?: string) => {
    const clean = label.trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenAlt.has(key)) return;
    seenAlt.add(key);
    alternatives.push({ name: clean, coordinates: { lat, lng }, subtitle });
  };

  let primaryRoad = nomRoad || (nominatimData?.name && nominatimData.name !== nomArea ? nominatimData.name : '');
  let primaryArea = nomArea;

  let photonBestName = '';
  let photonBestDist = Infinity;
  let photonZone = '';
  for (const feat of photonFeatures) {
    const p = feat?.properties || {};
    const gc = feat?.geometry?.coordinates;
    const fLat = Array.isArray(gc) && gc.length >= 2 ? Number(gc[1]) : coords.lat;
    const fLng = Array.isArray(gc) && gc.length >= 2 ? Number(gc[0]) : coords.lng;
    const d = haversineMetersSimple(coords.lat, coords.lng, fLat, fLng);
    const label = String(p.street || p.name || '').trim();
    if (!label) continue;
    addAlt(label, fLat, fLng, String(p.district || p.suburb || p.city || 'Nearby OSM street'));
    if (d < photonBestDist) {
      photonBestDist = d;
      photonBestName = label;
      photonZone = String(p.district || p.suburb || p.city || '');
    }
  }

  const localNear = nearbyCatalogPlaces
    .map((p) => ({ place: p, dist: haversineMetersSimple(coords.lat, coords.lng, p.lat, p.lng) }))
    .filter((x) => x.dist <= 350)
    .sort((a, b) => a.dist - b.dist);

  for (const { place, dist } of localNear) {
    addAlt(place.name, place.lat, place.lng, `~${Math.round(dist)}m away • ${place.zone}`);
  }

  if (!primaryRoad && localNear.length > 0 && localNear[0].dist <= 180 && localNear[0].place.kind === 'road') {
    primaryRoad = localNear[0].place.name;
    primaryArea = localNear[0].place.zone;
  } else if (!primaryRoad && photonBestName) {
    primaryRoad = photonBestName;
    if (photonZone && !primaryArea) primaryArea = photonZone;
  }

  if (/canal (west|east)/i.test(primaryRoad)) {
    const isWest = /canal west/i.test(primaryRoad);
    addAlt(
      isWest ? 'Canal East Road' : 'Canal West Road',
      coords.lat,
      isWest ? Number((coords.lng + 0.0022).toFixed(5)) : Number((coords.lng - 0.0022).toFixed(5)),
      'Opposite bank of Circular Canal — switch if needed'
    );
  }

  const displayName = primaryRoad
    ? primaryArea && !primaryRoad.toLowerCase().includes(primaryArea.toLowerCase())
      ? `${primaryRoad}, ${primaryArea}`
      : primaryRoad
    : nomArea && nomArea !== 'Kolkata'
    ? `${nomArea}, Kolkata`
    : source === 'gps'
    ? `My Current Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
    : `Pinned Map Point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;

  const accNote =
    source === 'gps' && typeof accuracyMeters === 'number' && accuracyMeters > 0
      ? ` • ±${Math.round(accuracyMeters)}m GPS accuracy`
      : '';

  const filteredAlts = alternatives
    .filter((a) => !displayName.toLowerCase().startsWith(a.name.toLowerCase()))
    .slice(0, 4);

  return {
    id: `${source}_${coords.lat.toFixed(5)}_${coords.lng.toFixed(5)}`,
    name: displayName,
    subtitle: `${primaryArea || 'Kolkata'}${accNote}`,
    coordinates: coords,
    zone: primaryArea || (source === 'gps' ? 'GPS Location' : 'Map Selection'),
    source,
    accuracyMeters,
    nearbyAlternatives: filteredAlts.length > 0 ? filteredAlts : undefined,
  };
}

/**
 * Reverse geocode a coordinate clicked on map or detected via browser GPS.
 * Uses street-level Nominatim (zoom=18) + Photon cross-check and preserves exact raw GPS coordinates.
 */
export async function reverseGeocodePoint(
  coords: Coordinates,
  source: 'map_pick' | 'gps' = 'map_pick',
  accuracyMeters?: number
): Promise<PlacePoint> {
  let nominatimData: { display_name?: string; name?: string; address?: Record<string, string> } | null = null;
  let photonFeatures: Array<{ geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> }> = [];

  try {
    const [nomRes, photRes] = await Promise.allSettled([
      fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`,
        { headers: { Accept: 'application/json' } }
      ),
      fetch(`https://photon.komoot.io/reverse?lat=${coords.lat}&lon=${coords.lng}&limit=4&lang=en`),
    ]);

    if (nomRes.status === 'fulfilled' && nomRes.value.ok) {
      nominatimData = await nomRes.value.json();
    }
    if (photRes.status === 'fulfilled' && photRes.value.ok) {
      const pData = await photRes.value.json();
      if (Array.isArray(pData?.features)) photonFeatures = pData.features;
    }
  } catch {
    // Fallback cleanly using local catalog & raw coordinates
  }

  return resolveStreetAwareReverseLabel(coords, {
    nominatimData,
    photonFeatures,
    nearbyCatalogPlaces: KOLKATA_CATALOG_PLACES,
    source,
    accuracyMeters,
  });
}

/**
 * Browser Geolocation wrapper with explicit error messages for permission denied / timeout.
 */
export function detectCurrentLocation(): Promise<PlacePoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser. Please enter a location manually.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const accuracyMeters =
          typeof pos.coords.accuracy === 'number' && !Number.isNaN(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : undefined;
        const place = await reverseGeocodePoint(coords, 'gps', accuracyMeters);
        resolve(place);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. You can search any address or pick a point on the map.'));
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(new Error('Device GPS position is unavailable. Please type your starting location manually.'));
        } else {
          reject(new Error('Location detection timed out. Please search or pick on the map.'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
    );
  });
}
