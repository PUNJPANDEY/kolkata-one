import kolkataHubsRaw from '../data/kolkataHubs.json';
import { Coordinates, LocationItem, PlacePoint } from '../types';

export const VERIFIED_KOLKATA_HUBS: LocationItem[] = kolkataHubsRaw as LocationItem[];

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

  // 2. Local verified Kolkata hubs match
  const qLower = trimmed.toLowerCase();
  const localMatches = VERIFIED_KOLKATA_HUBS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(qLower) ||
      loc.zone.toLowerCase().includes(qLower) ||
      loc.nearby_landmarks.some((lm) => lm.toLowerCase().includes(qLower))
  )
    .slice(0, 4)
    .map(hubToPlacePoint);

  if (trimmed.length < 2) {
    return { results: localMatches };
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
 * Reverse geocode a coordinate clicked on map or detected via browser GPS.
 */
export async function reverseGeocodePoint(
  coords: Coordinates,
  source: 'map_pick' | 'gps' = 'map_pick'
): Promise<PlacePoint> {
  const fallback: PlacePoint = {
    id: `${source}_${coords.lat.toFixed(4)}_${coords.lng.toFixed(4)}`,
    name:
      source === 'gps'
        ? `My Current Location (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
        : `Pinned Map Point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
    subtitle: `Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`,
    coordinates: coords,
    zone: source === 'gps' ? 'GPS Location' : 'Map Selection',
    source,
  };

  try {
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${coords.lat}&lon=${coords.lng}`
    );
    if (!res.ok) return fallback;
    const data = await res.json();
    const feat = data?.features?.[0];
    if (!feat) return fallback;
    const props = feat.properties || {};
    const label =
      props.name || props.street || props.district || props.locality || props.city;
    if (!label) return fallback;
    const area = [props.district || props.suburb, props.city || props.state]
      .filter(Boolean)
      .join(', ');
    return {
      ...fallback,
      name: source === 'gps' ? `Current Location: ${label}` : label,
      subtitle: area || fallback.subtitle,
      zone: props.district || props.city || fallback.zone,
    };
  } catch {
    return fallback;
  }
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
        const place = await reverseGeocodePoint(coords, 'gps');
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
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}
