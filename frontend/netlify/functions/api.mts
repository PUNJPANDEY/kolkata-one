import {
  VERIFIED_KOLKATA_HUBS,
  hubToPlacePoint,
  isWithinKolkataBounds,
} from '../../src/services/locationService';
import { FALLBACK_INSIGHTS } from '../../src/services/api';
import { computeLocalJourneyPlan } from '../../src/services/routingService';
import { haversineMeters } from '../../src/services/routeProgress';
import type { LocationItem, PlacePoint, TransitMode } from '../../src/types';

function resolvePlacePoint(
  point?: Partial<PlacePoint>,
  hubId?: string
): PlacePoint | null {
  if (point?.id) {
    const known = VERIFIED_KOLKATA_HUBS.find((h) => h.id === point.id);
    if (known) return hubToPlacePoint(known);
  }
  if (hubId) {
    const known = VERIFIED_KOLKATA_HUBS.find((h) => h.id === hubId);
    if (known) return hubToPlacePoint(known);
    return null;
  }
  if (
    point &&
    typeof point.name === 'string' &&
    point.coordinates &&
    typeof point.coordinates.lat === 'number' &&
    typeof point.coordinates.lng === 'number'
  ) {
    return {
      id: point.id || `dyn_${point.coordinates.lat.toFixed(4)}_${point.coordinates.lng.toFixed(4)}`,
      name: point.name,
      subtitle: point.subtitle || `${point.zone || 'Kolkata'} • Location`,
      coordinates: point.coordinates,
      zone: point.zone || 'Custom',
      source: point.source || 'geocoded',
      available_modes: point.available_modes,
    };
  }
  return null;
}

function searchHubs(query: string): LocationItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return VERIFIED_KOLKATA_HUBS;
  return VERIFIED_KOLKATA_HUBS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.zone.toLowerCase().includes(q) ||
      loc.nearby_landmarks.some((lm) => lm.toLowerCase().includes(q)) ||
      loc.available_modes.some((m) => m.toLowerCase().includes(q))
  );
}

/**
 * Netlify Functions backend handler serving `/api/*` directly alongside the SPA.
 * Ensures zero 404/HTML-rewrite errors for `/api/health`, `/api/locations`,
 * `/api/mobility-insights`, and `/api/journeys/plan` on kolkata-one.netlify.app.
 */
export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204 });
  }

  if (req.method === 'GET' && path === '/api/health') {
    return Response.json({
      status: 'healthy',
      service: 'KOLKATA ONE Transit Intelligence Platform',
      team: 'AKYA',
      tagline: 'ONE CITY. CONNECTED MOVEMENT.',
      active_locations_count: VERIFIED_KOLKATA_HUBS.length,
      dynamic_geocoding_enabled: true,
      timestamp: new Date().toISOString(),
    });
  }

  if (req.method === 'GET' && path === '/api/locations') {
    const zone = url.searchParams.get('zone');
    const list = zone
      ? VERIFIED_KOLKATA_HUBS.filter((l) => l.zone.toLowerCase() === zone.toLowerCase())
      : VERIFIED_KOLKATA_HUBS;
    return Response.json(list);
  }

  if (req.method === 'GET' && path === '/api/locations/search') {
    const q = url.searchParams.get('q') || '';
    return Response.json(searchHubs(q));
  }

  if (req.method === 'GET' && path.startsWith('/api/locations/')) {
    const locId = decodeURIComponent(path.slice('/api/locations/'.length));
    const found = VERIFIED_KOLKATA_HUBS.find((l) => l.id === locId);
    if (!found) {
      return Response.json({ detail: `Location '${locId}' not found.` }, { status: 404 });
    }
    return Response.json(found);
  }

  if (req.method === 'GET' && path === '/api/mobility-insights') {
    return Response.json(FALLBACK_INSIGHTS);
  }

  if (req.method === 'POST' && path === '/api/journeys/plan') {
    let body: {
      origin?: Partial<PlacePoint>;
      origin_id?: string;
      destination?: Partial<PlacePoint>;
      destination_id?: string;
      preference?: string;
      allowed_modes?: TransitMode[];
    };

    try {
      body = await req.json();
    } catch {
      return Response.json({ detail: 'Invalid JSON request body.' }, { status: 400 });
    }

    const origin = resolvePlacePoint(body.origin, body.origin_id);
    const destination = resolvePlacePoint(body.destination, body.destination_id);

    if (!origin || !destination) {
      return Response.json(
        { detail: 'Origin and destination locations or coordinates must be provided.' },
        { status: 400 }
      );
    }

    if (
      !isWithinKolkataBounds(origin.coordinates) ||
      !isWithinKolkataBounds(destination.coordinates)
    ) {
      return Response.json(
        {
          detail:
            'Kolkata One serves Kolkata & Howrah metropolitan area only. Selected coordinates are outside the Kolkata service area.',
        },
        { status: 400 }
      );
    }

    if (
      origin.id === destination.id ||
      haversineMeters(origin.coordinates, destination.coordinates) < 40
    ) {
      return Response.json(
        { detail: 'Origin and Destination are identical or less than 40 meters apart.' },
        { status: 400 }
      );
    }

    try {
      const plan = await computeLocalJourneyPlan(
        origin,
        destination,
        body.preference || 'Best Overall',
        body.allowed_modes
      );
      return Response.json(plan);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to plan journey.';
      const status = message.includes("Can't go") ? 404 : 500;
      return Response.json({ detail: message }, { status });
    }
  }

  return Response.json({ detail: `Unsupported endpoint: ${req.method} ${path}` }, { status: 404 });
};

export const config = {
  path: '/api/*',
};
