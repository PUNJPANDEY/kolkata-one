/**
 * KOLKATA ONE v1.2.0 — Authoritative Backend Routing API Client.
 *
 * Replaces the legacy 2,799-line duplicated browser-side routing engine.
 * - Preserves 26fac4b Capacitor native platform API routing (https://kolkata-one.netlify.app/api)
 *   and Vite/Netlify relative `/api` routing.
 * - Works completely independently of MapLibre, WebGL, or map rendering state.
 * - Never fabricates local auto routes or silently swallows backend/schema errors.
 * TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
 */
import { Capacitor } from '@capacitor/core';
import type { PlacePoint, PlanJourneyResponse, TransitMode } from '../types';

const PRODUCTION_API_BASE = 'https://kolkata-one.netlify.app/api';
const REQUEST_TIMEOUT_MS = 8000;

export class RoutingApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'ROUTING_API_ERROR') {
    super(message);
    this.name = 'RoutingApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function resolveRoutingApiBase(): string {
  const envUrl =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string> }).env?.VITE_API_URL
      : undefined;
  if (envUrl && envUrl.trim()) {
    return envUrl.replace(/\/+$/, '');
  }
  return Capacitor.isNativePlatform() ? PRODUCTION_API_BASE : '/api';
}

function isFiniteCoord(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function validateJourneyPlanResponse(data: unknown): PlanJourneyResponse {
  if (!data || typeof data !== 'object') {
    throw new RoutingApiError('Malformed routing API response (expected JSON object).', 502, 'MALFORMED_RESPONSE');
  }
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.options)) {
    throw new RoutingApiError('Malformed routing API response (missing options array).', 502, 'MALFORMED_RESPONSE');
  }
  if (!obj.origin || !obj.destination) {
    throw new RoutingApiError('Malformed routing API response (missing origin or destination).', 502, 'MALFORMED_RESPONSE');
  }
  return obj as unknown as PlanJourneyResponse;
}

async function postJourneyPlan(
  url: string,
  payload: Record<string, unknown>,
  fetchImpl: typeof fetch
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function planDynamicJourney(
  origin: PlacePoint,
  destination: PlacePoint,
  preference = 'Best Overall',
  allowedModes?: TransitMode[],
  opts?: { maxWalkM?: number; fetchImpl?: typeof fetch; apiBase?: string }
): Promise<PlanJourneyResponse> {
  if (
    !origin?.coordinates ||
    !destination?.coordinates ||
    !isFiniteCoord(origin.coordinates.lat, origin.coordinates.lng) ||
    !isFiniteCoord(destination.coordinates.lat, destination.coordinates.lng)
  ) {
    throw new RoutingApiError('Invalid origin or destination coordinates provided.', 422, 'INVALID_COORDINATES');
  }

  const apiBase = (opts?.apiBase || resolveRoutingApiBase()).replace(/\/+$/, '');
  const fetchImpl = opts?.fetchImpl || fetch;

  const payload = {
    origin: {
      id: origin.source === 'verified_hub' ? origin.id : undefined,
      name: origin.name,
      coordinates: origin.coordinates,
      zone: origin.zone,
      source: origin.source,
    },
    destination: {
      id: destination.source === 'verified_hub' ? destination.id : undefined,
      name: destination.name,
      coordinates: destination.coordinates,
      zone: destination.zone,
      source: destination.source,
    },
    preference,
    allowed_modes: allowedModes && allowedModes.length > 0 ? allowedModes : undefined,
    max_walk_m: opts?.maxWalkM ?? 950,
  };

  let resp: Response;
  try {
    resp = await postJourneyPlan(`${apiBase}/v1.2/journeys/plan`, payload, fetchImpl);
    if (resp.status === 404) {
      const ct404 = resp.headers.get('content-type') || '';
      const bodyText = ct404.includes('application/json') ? await resp.clone().text() : '';
      if (!ct404.includes('application/json') || bodyText.includes('Unsupported endpoint') || bodyText.includes('Not Found')) {
        resp = await postJourneyPlan(`${apiBase}/journeys/plan`, payload, fetchImpl);
      }
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new RoutingApiError('Routing service timed out. Please check your connection and retry.', 504, 'TIMEOUT');
    }
    throw new RoutingApiError(
      err instanceof Error
        ? `Unable to reach Kolkata One routing service: ${err.message}`
        : 'Unable to reach Kolkata One routing service.',
      503,
      'NETWORK_ERROR'
    );
  }

  const contentType = resp.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new RoutingApiError(
      `Routing API returned unexpected content type (${resp.status}). Ensure the backend or Netlify API function is running.`,
      resp.status || 502,
      'NON_JSON_RESPONSE'
    );
  }

  let parsed: unknown;
  try {
    parsed = await resp.json();
  } catch {
    throw new RoutingApiError('Routing API returned invalid JSON.', 502, 'INVALID_JSON');
  }

  if (!resp.ok) {
    const detail =
      parsed && typeof parsed === 'object' && typeof (parsed as { detail?: unknown }).detail === 'string'
        ? (parsed as { detail: string }).detail
        : `Routing request failed with HTTP ${resp.status}.`;
    throw new RoutingApiError(detail, resp.status, resp.status === 400 ? 'INVALID_REQUEST' : 'BACKEND_ERROR');
  }

  return validateJourneyPlanResponse(parsed);
}
