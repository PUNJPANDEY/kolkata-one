import {
  VERIFIED_KOLKATA_HUBS,
  hubToPlacePoint,
  isWithinKolkataBounds,
} from '../../src/services/locationService';
import { FALLBACK_INSIGHTS } from '../../src/services/api';
import { computeServerJourneyPlan } from './routing/multimodalEngine';
import { haversineMeters } from '../../src/services/routeProgress';
import type { LocationItem, PlacePoint, TransitMode } from '../../src/types';
import releaseManifestRaw from '../../public/release-manifest.json';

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
 * `/api/mobility-insights`, `/api/releases/latest`, and `/api/journeys/plan`.
 */
export default async (req: Request): Promise<Response> => {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, '');

  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  const json = (data: unknown, init?: ResponseInit) =>
    Response.json(data, {
      ...init,
      headers: {
        ...corsHeaders,
        ...(init?.headers || {}),
      },
    });

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method === 'GET' && path === '/api/health') {
    return json({
      status: 'healthy',
      service: 'KOLKATA ONE Transit Intelligence Platform',
      team: 'AKYA',
      tagline: 'ONE CITY. CONNECTED MOVEMENT.',
      active_locations_count: VERIFIED_KOLKATA_HUBS.length,
      engine_version: '1.2.0',
      dynamic_geocoding_enabled: true,
      timestamp: new Date().toISOString(),
    });
  }

  if (req.method === 'GET' && path === '/api/locations') {
    const zone = url.searchParams.get('zone');
    const list = zone
      ? VERIFIED_KOLKATA_HUBS.filter((l) => l.zone.toLowerCase() === zone.toLowerCase())
      : VERIFIED_KOLKATA_HUBS;
    return json(list);
  }

  if (req.method === 'GET' && path === '/api/locations/search') {
    const q = url.searchParams.get('q') || '';
    return json(searchHubs(q));
  }

  if (req.method === 'GET' && path.startsWith('/api/locations/')) {
    const locId = decodeURIComponent(path.slice('/api/locations/'.length));
    const found = VERIFIED_KOLKATA_HUBS.find((l) => l.id === locId);
    if (!found) {
      return json({ detail: `Location '${locId}' not found.` }, { status: 404 });
    }
    return json(found);
  }

  if (req.method === 'GET' && path === '/api/mobility-insights') {
    return json(FALLBACK_INSIGHTS);
  }

  if (req.method === 'GET' && path === '/api/releases/latest') {
    const manifest = releaseManifestRaw as Record<string, unknown>;
    try {
      const res = await fetch('https://api.github.com/repos/PUNJPANDEY/kolkata-one/releases/latest', {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'KolkataOne-UpdateService/1.2.0' },
      });
      if (res.ok) {
        const gh = (await res.json()) as {
          tag_name?: string;
          name?: string;
          body?: string;
          published_at?: string;
          html_url?: string;
          draft?: boolean;
          prerelease?: boolean;
          assets?: Array<{ name?: string; browser_download_url?: string }>;
        };
        if (gh.tag_name && !gh.draft && !gh.prerelease) {
          const versionName = gh.tag_name.replace(/^v/i, '').trim();
          const apkAsset = (gh.assets || []).find((a) => String(a.name || '').toLowerCase().endsWith('.apk'));
          const notes = String(gh.body || '')
            .split('\n')
            .map((l) => l.replace(/^[-*•]\s*/, '').trim())
            .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('Direct Android'))
            .slice(0, 6);
          return Response.json(
            {
              versionName,
              versionCode: Number(manifest.versionCode || 3),
              tagName: gh.tag_name,
              releaseTitle: gh.name || `Kolkata One ${gh.tag_name}`,
              releaseDescription: notes[0] || String(manifest.releaseDescription || ''),
              releaseNotes: notes.length > 0 ? notes : (manifest.releaseNotes as string[]) || [],
              releaseDate: String(gh.published_at || manifest.releaseDate || '').slice(0, 10),
              apkDownloadUrl:
                apkAsset?.browser_download_url ||
                `https://github.com/PUNJPANDEY/kolkata-one/releases/download/${gh.tag_name}/KolkataOne-${gh.tag_name}.apk`,
              webUpdateUrl: `https://kolkata-one.netlify.app/?update=1&version=${encodeURIComponent(versionName)}`,
              releaseUrl: gh.html_url || `https://github.com/PUNJPANDEY/kolkata-one/releases/tag/${gh.tag_name}`,
              releaseStatus: 'published',
            },
            { headers: { ...corsHeaders, 'Cache-Control': 'public, max-age=120' } }
          );
        }
      }
    } catch {
      // Fallback cleanly to bundled release manifest
    }
    return Response.json(
      {
        ...manifest,
        releaseUrl: `https://github.com/PUNJPANDEY/kolkata-one/releases/tag/${String(manifest.tagName || 'v1.1.1')}`,
      },
      { headers: { ...corsHeaders, 'Cache-Control': 'public, max-age=120' } }
    );
  }

  if (req.method === 'POST' && (path === '/api/journeys/plan' || path === '/api/v1.2/journeys/plan')) {
    const isV120Endpoint = path === '/api/v1.2/journeys/plan';
    let body: {
      origin?: Partial<PlacePoint>;
      origin_id?: string;
      destination?: Partial<PlacePoint>;
      destination_id?: string;
      preference?: string;
      allowed_modes?: TransitMode[];
      max_walk_m?: number;
    };

    try {
      body = await req.json();
    } catch {
      return json({ detail: 'Invalid JSON request body.' }, { status: 400 });
    }

    const origin = resolvePlacePoint(body.origin, body.origin_id);
    const destination = resolvePlacePoint(body.destination, body.destination_id);

    if (!origin || !destination) {
      return json(
        { detail: 'Origin and destination locations or coordinates must be provided.' },
        { status: 400 }
      );
    }

    if (
      !isWithinKolkataBounds(origin.coordinates) ||
      !isWithinKolkataBounds(destination.coordinates)
    ) {
      return json(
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
      return json(
        { detail: 'Origin and Destination are identical or less than 40 meters apart.' },
        { status: 400 }
      );
    }

    // Optional explicit FastAPI upstream override (never assumed; defaults to built-in Netlify v1.2.0 engine)
    const explicitFastApi =
      typeof process !== 'undefined' && process.env?.KOLKATA_ONE_FASTAPI_URL
        ? process.env.KOLKATA_ONE_FASTAPI_URL.replace(/\/+$/, '')
        : '';
    if (explicitFastApi) {
      try {
        const upstream = await fetch(`${explicitFastApi}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        if (upstream.ok) {
          return json(await upstream.json());
        }
      } catch {
        // Fall through cleanly to bundled authoritative Netlify v1.2.0 engine
      }
    }

    try {
      const plan = await computeServerJourneyPlan(
        origin,
        destination,
        body.preference || 'Best Overall',
        body.allowed_modes,
        {
          maxWalkM: typeof body.max_walk_m === 'number' ? body.max_walk_m : 950,
          allowEmptyResponse: isV120Endpoint,
        }
      );
      return json(plan);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to plan journey.';
      const status = message.includes("Can't go") ? 404 : 500;
      return json({ detail: message }, { status });
    }
  }

  return json({ detail: `Unsupported endpoint: ${req.method} ${path}` }, { status: 404 });
};

export const config = {
  path: '/api/*',
};
