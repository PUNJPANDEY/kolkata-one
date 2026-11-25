import transitNetworkRaw from '../data/transitNetwork.json';
import {
  Coordinates,
  FareDetails,
  JourneyOption,
  LocationItem,
  ModeFeasibilityItem,
  NavigationStep,
  PlacePoint,
  PlanJourneyResponse,
  SurroundingStop,
  TransitLeg,
  TransitMode,
} from '../types';
import { isWithinKolkataBounds, VERIFIED_KOLKATA_HUBS } from './locationService';
import { haversineMeters } from './routeProgress';

interface RawLine {
  id: string;
  name: string;
  mode: TransitMode;
  operator: string;
  fare?: number;
  flat_fare?: number;
  base_fare?: number;
  max_fare?: number;
  frequency_peak_min?: number;
  frequency_min?: number;
  stops: string[];
  travel_times_between_stops_min: Record<string, number>;
}

interface RawWalkingLink {
  from: string;
  to: string;
  distance_meters: number;
  duration_min: number;
  fare: number;
  instruction: string;
}

const NETWORK = transitNetworkRaw as {
  lines: Record<string, RawLine>;
  walking_links: RawWalkingLink[];
};

const HUB_MAP = new Map<string, LocationItem>(
  VERIFIED_KOLKATA_HUBS.map((h) => [h.id, h])
);

const WEIGHTS: Record<
  string,
  { time: number; cost: number; walking: number; transfers: number }
> = {
  Fastest: { time: 0.5, cost: 0.15, walking: 0.15, transfers: 0.2 },
  Cheapest: { time: 0.15, cost: 0.5, walking: 0.15, transfers: 0.2 },
  'Least Walking': { time: 0.15, cost: 0.15, walking: 0.5, transfers: 0.2 },
  'Fewest Transfers': { time: 0.2, cost: 0.15, walking: 0.15, transfers: 0.5 },
  'Best Overall': { time: 0.3, cost: 0.25, walking: 0.2, transfers: 0.25 },
};

interface OsrmRouteResult {
  distanceMeters: number;
  durationMinutes: number;
  geometry: [number, number][];
  steps: NavigationStep[];
}

function formatOsrmInstruction(step: any): string {
  const maneuver = step?.maneuver || {};
  const type = String(maneuver.type || 'continue');
  const modifier = maneuver.modifier ? ` ${maneuver.modifier}` : '';
  const road = step?.name ? ` onto ${step.name}` : '';
  if (type === 'depart') return `Head${modifier}${road || ' forward'}`;
  if (type === 'arrive') return `Arrive at ${step?.name || 'destination'}`;
  if (type === 'roundabout' || type === 'rotary') {
    const exit = maneuver.exit ? ` (take exit ${maneuver.exit})` : '';
    return `Enter roundabout${exit}${road}`;
  }
  const verb = type === 'turn' ? `Turn${modifier}` : `${type}${modifier}`;
  return `${verb.charAt(0).toUpperCase() + verb.slice(1)}${road}`;
}

/**
 * Queries public OSRM OpenStreetMap routing engine (no API key required) with in-memory caching.
 * Returns null if unreachable or if no route exists (sets noRoute=true).
 */
const OSRM_CACHE = new Map<string, { route: OsrmRouteResult | null; noRoute: boolean }>();

async function fetchOsrmRoute(
  from: Coordinates,
  to: Coordinates,
  profile: 'driving' | 'foot',
  mode: TransitMode,
  lineName: string
): Promise<{ route: OsrmRouteResult | null; noRoute: boolean }> {
  const cacheKey = `${profile}:${from.lat.toFixed(4)},${from.lng.toFixed(4)}->${to.lat.toFixed(4)},${to.lng.toFixed(4)}`;
  const cached = OSRM_CACHE.get(cacheKey);
  if (cached) {
    if (!cached.route) return cached;
    return {
      noRoute: false,
      route: {
        ...cached.route,
        steps: cached.route.steps.map((s) => ({ ...s, mode, line_name: lineName })),
      },
    };
  }

  const url =
    `https://router.project-osrm.org/route/v1/${profile}/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}` +
    `?overview=full&geometries=geojson&steps=true`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return { route: null, noRoute: false };
    const data = await res.json();
    if (data?.code === 'NoRoute' || data?.code === 'NoSegment') {
      const noRes = { route: null, noRoute: true };
      OSRM_CACHE.set(cacheKey, noRes);
      return noRes;
    }
    const r = data?.routes?.[0];
    if (!r || !r.geometry?.coordinates) {
      return { route: null, noRoute: true };
    }

    const geometry: [number, number][] = r.geometry.coordinates.map(
      (c: [number, number]) => [c[1], c[0]]
    );
    const steps: NavigationStep[] = [];
    const legSteps = r.legs?.[0]?.steps || [];
    for (const s of legSteps) {
      const loc = s.maneuver?.location;
      if (!Array.isArray(loc) || loc.length < 2) continue;
      steps.push({
        instruction: formatOsrmInstruction(s),
        distance_meters: Math.round(s.distance || 0),
        duration_seconds: Math.round(s.duration || 0),
        coordinates: { lat: loc[1], lng: loc[0] },
        maneuver_type: s.maneuver?.type,
        mode,
        line_name: lineName,
      });
    }

    const success = {
      route: {
        distanceMeters: Math.round(r.distance || haversineMeters(from, to)),
        durationMinutes: Math.max(1, Math.round((r.duration || 60) / 60)),
        geometry,
        steps,
      },
      noRoute: false,
    };
    OSRM_CACHE.set(cacheKey, success);
    return success;
  } catch {
    return { route: null, noRoute: false };
  }
}

function calculateKolkataMetroFare(distanceMeters: number, lineId = 'green_line_metro'): number {
  const km = distanceMeters / 1000;
  let fare = 30;
  if (km <= 2) fare = 5;
  else if (km <= 5) fare = 10;
  else if (km <= 10) fare = 15;
  else if (km <= 20) fare = 20;
  else if (km <= 25) fare = 25;
  return lineId.includes('green') ? Math.min(fare, 20) : fare;
}

function buildClientFareDetails(mode: TransitMode | string, fareInr: number): FareDetails {
  const m = mode.toLowerCase();
  if (m === 'metro') {
    return {
      amount_inr: fareInr,
      fare_type: 'official',
      pricing_source: 'Kolkata Metro (KMRC / Metro Railway) Official Distance Slab',
      fare_conditions: 'Single-journey QR/token tariff; Smart Card carries 10% bonus value.',
      last_updated: 'Official 2025–2026 Slab',
    };
  }
  if (m === 'ferry') {
    return {
      amount_inr: fareInr,
      fare_type: 'official',
      pricing_source: 'WBTIDC Hooghly River Ferry Tariff',
      fare_conditions: 'Standard passenger jetty ticket per crossing.',
      last_updated: 'Official 2025–2026 Tariff',
    };
  }
  if (m === 'train') {
    return {
      amount_inr: fareInr,
      fare_type: 'official',
      pricing_source: 'Eastern Railway Suburban EMU II-Class Slab',
      fare_conditions: 'Unreserved EMU ticket for suburban rail leg.',
      last_updated: 'Official EMU Tariff',
    };
  }
  if (m === 'tram') {
    return {
      amount_inr: fareInr,
      fare_type: 'official',
      pricing_source: 'WBTC / CTC Heritage Tram Tariff',
      fare_conditions: 'Flat corridor fare on operational heritage route.',
      last_updated: 'Official WBTC Tariff',
    };
  }
  if (m === 'bus') {
    return {
      amount_inr: fareInr,
      fare_min_inr: Math.max(10, fareInr - 3),
      fare_max_inr: fareInr + 5,
      fare_type: 'estimated',
      pricing_source: 'WBTC / West Bengal Stage Carriage Estimate',
      fare_conditions: 'Non-AC stage fare estimate; live bus ticketing unavailable.',
      last_updated: 'Estimated Stage Tariff',
    };
  }
  if (m === 'taxi') {
    return {
      amount_inr: fareInr,
      fare_min_inr: Math.max(35, Math.round(fareInr * 0.9)),
      fare_max_inr: Math.round(fareInr * 1.25),
      fare_type: 'estimated',
      pricing_source: 'WB Metered Yellow Taxi Formula (₹30 first 2km + ₹16/km)',
      fare_conditions: 'Estimated metered range; live app-cab surge & availability API not connected.',
      last_updated: 'Estimated Metered Formula',
    };
  }
  if (m === 'auto') {
    return {
      amount_inr: fareInr,
      fare_min_inr: Math.max(10, fareInr - 5),
      fare_max_inr: fareInr + 5,
      fare_type: 'estimated',
      pricing_source: 'Kolkata Shared Auto / Toto Corridor Estimate',
      fare_conditions: 'Point-to-point shared seat tariff.',
      last_updated: 'Estimated Feeder Tariff',
    };
  }
  return {
    amount_inr: 0,
    fare_type: 'official',
    pricing_source: 'Pedestrian Corridor (Zero Fare)',
    fare_conditions: 'Always free.',
    last_updated: 'Always Free',
  };
}

function evaluateClientModeFeasibility(
  origin: PlacePoint,
  destination: PlacePoint,
  candidates: JourneyOption[],
  osrmFailed: boolean
): ModeFeasibilityItem[] {
  const directM = haversineMeters(origin.coordinates, destination.coordinates);
  const modeDefs: Array<{ mode: TransitMode; label: string; infeasibleReason: string }> = [
    {
      mode: 'metro',
      label: 'Kolkata Metro (Green & Blue)',
      infeasibleReason:
        'No supported route found — Origin or destination is beyond 3.5 km feeder reach of mapped Green/Blue Line Metro stations.',
    },
    {
      mode: 'bus',
      label: 'WBTC & City Buses',
      infeasibleReason: osrmFailed
        ? 'Route information incomplete — Road routing API could not verify surface bus corridor.'
        : 'No supported route found — Surface bus corridor unavailable.',
    },
    {
      mode: 'taxi',
      label: 'Yellow Taxi / App Cab',
      infeasibleReason: osrmFailed
        ? 'Route information incomplete — Road routing API unreachable to verify cab route.'
        : 'No supported route found — Road corridor unreachable.',
    },
    {
      mode: 'auto',
      label: 'Shared Auto / E-Rickshaw',
      infeasibleReason:
        "Can't go using this route — Shared auto feeders only operate within 3.5 km of mapped transit hubs.",
    },
    {
      mode: 'tram',
      label: 'Heritage Electric Tram',
      infeasibleReason:
        "Can't go using this route — Operational Heritage Tram Route 24/25 only connects Esplanade and College Street.",
    },
    {
      mode: 'train',
      label: 'Suburban Rail (EMU)',
      infeasibleReason:
        "Can't go using this route — Mapped Eastern Railway Suburban EMU serves Sealdah, Bidhannagar, and Dum Dum.",
    },
    {
      mode: 'ferry',
      label: 'Hooghly River Ferry',
      infeasibleReason:
        "Can't go using this route — Hooghly River Ferries only serve riverfront ghats (Howrah, Fairlie Place, Babu Ghat).",
    },
    {
      mode: 'walking',
      label: 'Walking',
      infeasibleReason:
        directM > 8000
          ? `Can't go using this route — Distance (~${(directM / 1000).toFixed(1)} km) exceeds 8.0 km walking threshold.`
          : 'Route information incomplete — Pedestrian path unavailable.',
    },
  ];

  return modeDefs.map(({ mode, label, infeasibleReason }) => {
    const matching = candidates.filter((c) => c.primary_modes.includes(mode));
    if (matching.length > 0) {
      const best = matching.reduce((a, b) =>
        a.total_duration_minutes <= b.total_duration_minutes ? a : b
      );
      const fd = best.fare_details || buildClientFareDetails(mode, best.total_fare_inr);
      const fareDisp =
        mode === 'taxi' && fd.fare_min_inr && fd.fare_max_inr
          ? `₹${Math.round(fd.fare_min_inr)}–₹${Math.round(fd.fare_max_inr)}`
          : best.total_fare_inr === 0
            ? '₹0 (Free)'
            : `₹${Math.round(best.total_fare_inr)}`;

      return {
        mode,
        label,
        status: 'Available',
        feasible: true,
        reason: `Feasible via ${best.title} (~${best.total_duration_minutes} min).`,
        fare_display: fareDisp,
        fare_type: fd.fare_type,
        pricing_source: fd.pricing_source,
        estimated_duration_min: best.total_duration_minutes,
      };
    }

    const status =
      osrmFailed && (mode === 'taxi' || mode === 'bus')
        ? 'Route information incomplete'
        : mode === 'metro' || mode === 'bus'
          ? 'No supported route found'
          : "Can't go using this route";

    return {
      mode,
      label,
      status,
      feasible: false,
      reason: infeasibleReason,
      fare_display: 'Unavailable',
      fare_type: 'unavailable',
      pricing_source: 'Not applicable for this route',
      estimated_duration_min: null,
    };
  });
}

function buildDynamicFeeders(coords: Coordinates): SurroundingStop[] {
  const ranked = VERIFIED_KOLKATA_HUBS.map((h) => ({
    hub: h,
    dist: Math.round(haversineMeters(coords, h.coordinates)),
  }))
    .filter((item) => item.dist <= 3500)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);

  return ranked.map(({ hub, dist }) => ({
    id: hub.id,
    name: hub.name,
    mode: (hub.available_modes[0] || 'bus') as TransitMode,
    distance_meters: dist,
    walking_min: Math.max(1, Math.round(dist / 75)),
    description: `Nearest verified ${hub.zone} hub (${(dist / 1000).toFixed(2)} km away).`,
  }));
}

function placePointToLocationItem(point: PlacePoint): LocationItem {
  const existing = HUB_MAP.get(point.id);
  if (existing) return existing;
  const feeders = buildDynamicFeeders(point.coordinates);
  return {
    id: point.id,
    name: point.name,
    category: 'custom_point',
    coordinates: point.coordinates,
    zone: point.zone,
    description: point.subtitle || `Selected point (${point.coordinates.lat.toFixed(4)}, ${point.coordinates.lng.toFixed(4)})`,
    available_modes: feeders.length > 0 ? ['auto', 'bus', 'taxi', 'walking'] : ['taxi', 'walking'],
    nearby_landmarks: feeders.map((f) => f.name),
    surrounding_stops: feeders,
    accessibility: {
      wheelchair_accessible: true,
      tactile_paths: false,
      elevator_present: false,
      escalators: false,
      crowd_index: 'Moderate',
      data_confidence: 'ESTIMATED',
    },
    data_status: point.source === 'verified_hub' ? 'VERIFIED' : 'ESTIMATED',
  };
}

interface GraphEdge {
  to: string;
  lineId: string;
  lineName: string;
  mode: TransitMode;
  duration: number;
  distanceMeters: number;
  frequencyMin: number;
  statusLabel: 'VERIFIED' | 'ESTIMATED';
}

function findClientDijkstraRoute(originHubId: string, destHubId: string): JourneyOption | null {
  if (originHubId === destHubId) return null;
  const adj: Record<string, GraphEdge[]> = {};
  VERIFIED_KOLKATA_HUBS.forEach((h) => {
    adj[h.id] = [];
  });

  Object.entries(NETWORK.lines).forEach(([lineId, line]) => {
    for (let i = 0; i < line.stops.length - 1; i++) {
      const u = line.stops[i];
      const v = line.stops[i + 1];
      const hU = HUB_MAP.get(u);
      const hV = HUB_MAP.get(v);
      if (!hU || !hV) continue;
      const t =
        line.travel_times_between_stops_min[`${u}|${v}`] ??
        line.travel_times_between_stops_min[`${v}|${u}`] ??
        4;
      const dist = Math.round(haversineMeters(hU.coordinates, hV.coordinates));
      const base: Omit<GraphEdge, 'to'> = {
        lineId,
        lineName: line.name,
        mode: line.mode,
        duration: t,
        distanceMeters: dist,
        frequencyMin: line.frequency_peak_min ?? line.frequency_min ?? 10,
        statusLabel: line.mode === 'bus' || line.mode === 'auto' ? 'ESTIMATED' : 'VERIFIED',
      };
      adj[u].push({ ...base, to: v });
      adj[v].push({ ...base, to: u });
    }
  });

  NETWORK.walking_links.forEach((link) => {
    if (adj[link.from] && adj[link.to]) {
      const wEdge = {
        lineId: `walk_${link.from}_${link.to}`,
        lineName: 'Pedestrian Connector',
        mode: 'walking' as TransitMode,
        duration: link.duration_min,
        distanceMeters: link.distance_meters,
        frequencyMin: 1,
        statusLabel: 'VERIFIED' as const,
      };
      adj[link.from].push({ ...wEdge, to: link.to });
      adj[link.to].push({ ...wEdge, to: link.from });
    }
  });

  // Simple priority queue via sorted array (graph has 18 nodes)
  type NodeState = { cost: number; node: string; curLine: string | null; path: Array<GraphEdge & { from: string }> };
  const queue: NodeState[] = [{ cost: 0, node: originHubId, curLine: null, path: [] }];
  const bestCost = new Map<string, number>();
  let found: Array<GraphEdge & { from: string }> | null = null;

  while (queue.length > 0) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift()!;
    if (cur.node === destHubId) {
      found = cur.path;
      break;
    }
    const key = `${cur.node}__${cur.curLine || ''}`;
    if ((bestCost.get(key) ?? Infinity) <= cur.cost) continue;
    bestCost.set(key, cur.cost);

    for (const edge of adj[cur.node] || []) {
      const penalty = cur.curLine === null || cur.curLine === edge.lineId ? 0 : 5;
      const nextCost = cur.cost + edge.duration + penalty;
      const nextKey = `${edge.to}__${edge.lineId}`;
      if ((bestCost.get(nextKey) ?? Infinity) > nextCost) {
        queue.push({
          cost: nextCost,
          node: edge.to,
          curLine: edge.lineId,
          path: [...cur.path, { ...edge, from: cur.node }],
        });
      }
    }
  }

  if (!found || found.length === 0) return null;

  // Group consecutive edges on the same line
  const groups: Array<Array<GraphEdge & { from: string }>> = [];
  for (const step of found) {
    const lastGrp = groups[groups.length - 1];
    if (lastGrp && lastGrp[lastGrp.length - 1].lineId === step.lineId) {
      lastGrp.push(step);
    } else {
      groups.push([step]);
    }
  }

  const legs: TransitLeg[] = [];
  const modes: string[] = [];

  groups.forEach((seg, idx) => {
    const first = seg[0];
    const last = seg[seg.length - 1];
    const fromHub = HUB_MAP.get(first.from)!;
    const toHub = HUB_MAP.get(last.to)!;
    if (!modes.includes(first.mode)) modes.push(first.mode);
    const lineMeta = NETWORK.lines[first.lineId];
    const segDur = seg.reduce((s, e) => s + e.duration, 0);
    const segDist = seg.reduce((s, e) => s + e.distanceMeters, 0);
    const interStops = seg.slice(0, -1).map((s) => HUB_MAP.get(s.to)?.name || s.to);
    const poly: [number, number][] = [
      [fromHub.coordinates.lat, fromHub.coordinates.lng],
      ...seg.map((s) => {
        const h = HUB_MAP.get(s.to)!;
        return [h.coordinates.lat, h.coordinates.lng] as [number, number];
      }),
    ];

    const fare =
      first.mode === 'walking'
        ? 0
        : first.mode === 'metro'
          ? calculateKolkataMetroFare(segDist, first.lineId)
          : lineMeta?.fare ??
            lineMeta?.flat_fare ??
            Math.min(
              lineMeta?.max_fare ?? 25,
              (lineMeta?.base_fare ?? 5) + Math.max(0, seg.length - 1) * 3
            );

    legs.push({
      leg_id: `client_leg_${idx}_${first.lineId}`,
      mode: first.mode,
      line_name: first.lineName,
      from_stop: fromHub.name,
      to_stop: toHub.name,
      from_coordinates: fromHub.coordinates,
      to_coordinates: toHub.coordinates,
      duration_minutes: segDur,
      fare_inr: fare,
      fare_details: buildClientFareDetails(first.mode, fare),
      walking_meters: first.mode === 'walking' ? segDist : 120,
      distance_meters: segDist,
      instructions:
        first.mode === 'walking'
          ? `Walk ${segDist}m along pedestrian connector from ${fromHub.name} to ${toHub.name}.`
          : `Board ${first.lineName} at ${fromHub.name}. Travel ${seg.length} stop(s) to ${toHub.name}.`,
      intermediate_stops: interStops,
      schedule_frequency_min: first.frequencyMin,
      crowd_status: first.mode === 'metro' ? 'Moderate' : 'High',
      status_label: first.statusLabel,
      geometry: poly,
    });
  });

  const transfers = Math.max(0, legs.filter((l) => l.mode !== 'walking').length - 1);
  const totalDur = legs.reduce((s, l) => s + l.duration_minutes, 0) + transfers * 4;
  const totalFare = legs.reduce((s, l) => s + l.fare_inr, 0);
  const totalWalk = legs.reduce((s, l) => s + l.walking_meters, 0);
  const totalDist = legs.reduce((s, l) => s + (l.distance_meters || 0), 0);

  return {
    route_id: `client_graph_${originHubId}_${destHubId}`,
    title: `Multimodal ${modes.filter((m) => m !== 'walking').map((m) => m.toUpperCase()).join(' + ') || 'Transit'} Corridor`,
    summary: `Connected Kolkata transit path via ${legs.map((l) => l.line_name.split('(')[0].trim()).join(' → ')}.`,
    primary_modes: modes,
    total_duration_minutes: totalDur,
    total_fare_inr: totalFare,
    total_walking_meters: totalWalk,
    total_distance_meters: totalDist,
    total_transfers: transfers,
    jis_score: 90,
    rank: 1,
    is_recommended: true,
    recommendation_reason: 'Optimal multimodal path discovered across Kolkata transit lines.',
    advantages: ['Verified Kolkata transit network geometry', `${transfers} vehicle transfer(s)`],
    disadvantages: [],
    sacrifices: 'Standard schedule frequency waits apply.',
    legs,
    corridor_type: 'Multimodal Graph Corridor',
    environmental_impact: modes.every((m) => ['metro', 'train', 'tram', 'walking'].includes(m))
      ? 'Low Carbon (Electric Transit)'
      : 'Mixed Urban Transit',
    data_confidence: 'VERIFIED (Published Schedules) & ESTIMATED (Road)',
  };
}

function scoreAndRankOptions(options: JourneyOption[], preference: string): JourneyOption[] {
  if (options.length === 0) return [];
  const w = WEIGHTS[preference] || WEIGHTS['Best Overall'];

  const minDur = Math.min(...options.map((o) => o.total_duration_minutes));
  const maxDur = Math.max(...options.map((o) => o.total_duration_minutes));
  const minCost = Math.min(...options.map((o) => o.total_fare_inr));
  const maxCost = Math.max(...options.map((o) => o.total_fare_inr));
  const minWalk = Math.min(...options.map((o) => o.total_walking_meters));
  const maxWalk = Math.max(...options.map((o) => o.total_walking_meters));
  const minTrans = Math.min(...options.map((o) => o.total_transfers));
  const maxTrans = Math.max(...options.map((o) => o.total_transfers));

  const normRatio = (val: number, min: number, max: number) => {
    if (max === min) return 1.0;
    if (min > 0 && val > 0) return Math.min(1.0, Math.max(0.0, min / val));
    return 1.0 - (val - min) / (max - min);
  };

  const scored = options.map((opt) => {
    const raw =
      normRatio(opt.total_duration_minutes, minDur, maxDur) * w.time +
      normRatio(opt.total_fare_inr, minCost, maxCost) * w.cost +
      normRatio(opt.total_walking_meters, minWalk, maxWalk) * w.walking +
      normRatio(opt.total_transfers, minTrans, maxTrans) * w.transfers;
    const jis = Math.round((35 + raw * 63) * 10) / 10;
    return { ...opt, jis_score: jis };
  });

  scored.sort((a, b) => b.jis_score - a.jis_score);

  return scored.map((opt, idx) => ({
    ...opt,
    rank: idx + 1,
    is_recommended: idx === 0,
    recommendation_reason:
      idx === 0
        ? `Ranked #1 under '${preference}' (${opt.total_duration_minutes} min, ₹${opt.total_fare_inr}, ${opt.total_transfers} transfers).`
        : `Alternative ranked #${idx + 1} (${opt.total_duration_minutes} min, ₹${opt.total_fare_inr}).`,
  }));
}

/**
 * Enrich road/walking legs on the top 4 JourneyOptions with real OSRM street geometry & turn-by-turn steps.
 */
async function enrichLegsWithOsrm(options: JourneyOption[]): Promise<JourneyOption[]> {
  const enriched = await Promise.all(
    options.map(async (opt, idx) => {
      if (idx >= 4) return opt;
      const updatedLegs = await Promise.all(
        opt.legs.map(async (leg) => {
          const isRoadOrWalk = ['taxi', 'bus', 'auto', 'walking'].includes(leg.mode);
          const alreadyDetailed = leg.geometry && leg.geometry.length > 4 && leg.steps && leg.steps.length > 0;
          if (!isRoadOrWalk || alreadyDetailed) return leg;

          const profile = leg.mode === 'walking' ? 'foot' : 'driving';
          const { route } = await fetchOsrmRoute(
            leg.from_coordinates,
            leg.to_coordinates,
            profile,
            leg.mode,
            leg.line_name
          );
          if (!route) return leg;

          return {
            ...leg,
            distance_meters: route.distanceMeters,
            walking_meters: leg.mode === 'walking' ? route.distanceMeters : leg.walking_meters,
            geometry: route.geometry,
            steps: route.steps,
          };
        })
      );

      const totalDistanceM = updatedLegs.reduce(
        (s, l) => s + (l.distance_meters || haversineMeters(l.from_coordinates, l.to_coordinates)),
        0
      );
      return {
        ...opt,
        legs: updatedLegs,
        total_distance_meters: totalDistanceM,
      };
    })
  );

  return enriched;
}

/**
 * Main Dynamic Journey Planning Entrypoint.
 * Works between ANY two valid locations (Kolkata verified hubs, Kolkata addresses, or global addresses).
 */
export async function planDynamicJourney(
  origin: PlacePoint,
  destination: PlacePoint,
  preference: string = 'Best Overall',
  allowedModes?: TransitMode[]
): Promise<PlanJourneyResponse> {
  if (!origin || !destination) {
    throw new Error('Both origin and destination must be selected.');
  }

  if (!isWithinKolkataBounds(origin.coordinates) || !isWithinKolkataBounds(destination.coordinates)) {
    throw new Error(
      'Kolkata One exclusively serves Kolkata & Howrah metropolitan area. Please select locations within Kolkata.'
    );
  }

  const straightDistM = haversineMeters(origin.coordinates, destination.coordinates);
  if (straightDistM < 40 || origin.id === destination.id) {
    throw new Error('Starting location and destination are identical or within 40 meters.');
  }

  const origNearHubs = buildDynamicFeeders(origin.coordinates);
  const destNearHubs = buildDynamicFeeders(destination.coordinates);
  const insideKolkataNetwork = origNearHubs.length > 0 && destNearHubs.length > 0;

  // 1. Try FastAPI backend first when running locally with backend server
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch('/api/journeys/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        origin: {
          id: HUB_MAP.has(origin.id) ? origin.id : undefined,
          name: origin.name,
          coordinates: origin.coordinates,
          zone: origin.zone,
          source: origin.source,
        },
        destination: {
          id: HUB_MAP.has(destination.id) ? destination.id : undefined,
          name: destination.name,
          coordinates: destination.coordinates,
          zone: destination.zone,
          source: destination.source,
        },
        preference,
        allowed_modes: allowedModes && allowedModes.length > 0 ? allowedModes : undefined,
      }),
    });
    clearTimeout(timer);

    if (res.ok) {
      const data: PlanJourneyResponse = await res.json();
      if (data.options && data.options.length > 0) {
        data.options = await enrichLegsWithOsrm(data.options);
        return data;
      }
    } else if (res.status === 400) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || 'Invalid origin/destination pair.');
    }
  } catch (err: any) {
    if (err?.message?.includes('Invalid') || err?.message?.includes('identical')) {
      throw err;
    }
    // Proceed cleanly to client-side dynamic engine + OSRM when backend is unavailable (e.g. static preview)
  }

  // 2. Client-side Dynamic Multimodal + OSRM Engine
  const candidates: JourneyOption[] = [];

  if (insideKolkataNetwork) {
    const oHub = HUB_MAP.get(origNearHubs[0].id)!;
    const dHub = HUB_MAP.get(destNearHubs[0].id)!;
    const oDistM = Math.round(haversineMeters(origin.coordinates, oHub.coordinates));
    const dDistM = Math.round(haversineMeters(dHub.coordinates, destination.coordinates));

    const core = findClientDijkstraRoute(oHub.id, dHub.id);
    if (core) {
      const wrappedLegs: TransitLeg[] = [];
      let extraTransfers = 0;

      if (oDistM > 80) {
        const isWalk = oDistM <= 750;
        const accessMode: TransitMode = isWalk ? 'walking' : oDistM <= 3500 ? 'auto' : 'taxi';
        const dur = isWalk ? Math.max(2, Math.round(oDistM / 75)) : Math.max(4, Math.round((oDistM / 1000) / 18 * 60 + 2));
        const fare = isWalk ? 0 : oDistM <= 3500 ? Math.max(10, Math.round((oDistM / 1000) * 8)) : Math.max(40, Math.round(30 + (oDistM / 1000) * 15));
        if (!isWalk) extraTransfers += 1;
        wrappedLegs.push({
          leg_id: 'client_access',
          mode: accessMode,
          line_name: isWalk ? 'Walk to Transit Hub' : accessMode === 'auto' ? 'Shared Auto / Toto Access' : 'Feeder Cab Connect',
          from_stop: origin.name,
          to_stop: oHub.name,
          from_coordinates: origin.coordinates,
          to_coordinates: oHub.coordinates,
          duration_minutes: dur,
          fare_inr: fare,
          walking_meters: isWalk ? oDistM : 50,
          distance_meters: oDistM,
          instructions: `${isWalk ? 'Walk' : `Take ${accessMode}`} ${(oDistM / 1000).toFixed(2)} km to ${oHub.name}.`,
          intermediate_stops: [],
          schedule_frequency_min: isWalk ? 1 : 3,
          crowd_status: 'Moderate',
          status_label: 'ESTIMATED',
        });
      }

      wrappedLegs.push(...core.legs);

      if (dDistM > 80) {
        const isWalk = dDistM <= 750;
        const egressMode: TransitMode = isWalk ? 'walking' : dDistM <= 3500 ? 'auto' : 'taxi';
        const dur = isWalk ? Math.max(2, Math.round(dDistM / 75)) : Math.max(4, Math.round((dDistM / 1000) / 18 * 60 + 2));
        const fare = isWalk ? 0 : dDistM <= 3500 ? Math.max(10, Math.round((dDistM / 1000) * 8)) : Math.max(40, Math.round(30 + (dDistM / 1000) * 15));
        if (!isWalk) extraTransfers += 1;
        wrappedLegs.push({
          leg_id: 'client_egress',
          mode: egressMode,
          line_name: isWalk ? 'Last-Mile Walk' : egressMode === 'auto' ? 'Last-Mile Shared Auto / Toto' : 'Last-Mile Cab',
          from_stop: dHub.name,
          to_stop: destination.name,
          from_coordinates: dHub.coordinates,
          to_coordinates: destination.coordinates,
          duration_minutes: dur,
          fare_inr: fare,
          walking_meters: isWalk ? dDistM : 50,
          distance_meters: dDistM,
          instructions: `${isWalk ? 'Walk' : `Take ${egressMode}`} ${(dDistM / 1000).toFixed(2)} km to ${destination.name}.`,
          intermediate_stops: [],
          schedule_frequency_min: isWalk ? 1 : 3,
          crowd_status: 'Moderate',
          status_label: 'ESTIMATED',
        });
      }

      const modes = Array.from(new Set(wrappedLegs.map((l) => l.mode)));
      candidates.push({
        ...core,
        route_id: `dyn_multimodal_${oHub.id}_${dHub.id}`,
        title: `Multimodal Transit via ${oHub.name.split('(')[0].trim()}`,
        summary: `Combines Kolkata's verified transit spine with first/last-mile access between ${origin.name} and ${destination.name}.`,
        primary_modes: modes,
        total_duration_minutes: wrappedLegs.reduce((s, l) => s + l.duration_minutes, 0) + extraTransfers * 2,
        total_fare_inr: wrappedLegs.reduce((s, l) => s + l.fare_inr, 0),
        total_walking_meters: wrappedLegs.reduce((s, l) => s + l.walking_meters, 0),
        total_distance_meters: wrappedLegs.reduce((s, l) => s + (l.distance_meters || 0), 0),
        total_transfers: core.total_transfers + extraTransfers,
        legs: wrappedLegs,
      });
    }
  }

  // 3. Query real OSRM Driving Route (supports Taxi & Bus corridor anywhere on the globe)
  const drivingRes = await fetchOsrmRoute(
    origin.coordinates,
    destination.coordinates,
    'driving',
    'taxi',
    'Road Corridor (OSRM Verified Geometry)'
  );
  const osrmFailed = !drivingRes.route && !drivingRes.noRoute;

  if (drivingRes.noRoute && candidates.length === 0) {
    throw new Error(
      'No drivable road or Kolkata transit route could be found between these two locations.'
    );
  }

  if (drivingRes.route) {
    const km = drivingRes.route.distanceMeters / 1000;
    // Taxi option (OSRM real road distance + WB metered estimate)
    const taxiFare = Math.max(35, Math.round(30 + Math.max(0, km - 2) * 16));
    const taxiFareDetails = buildClientFareDetails('taxi', taxiFare);
    candidates.push({
      route_id: 'osrm_direct_taxi',
      title: 'Kolkata Yellow Taxi / Cab (Door-to-Door)',
      summary: `Real OpenStreetMap road corridor (${km.toFixed(1)} km) with turn-by-turn street navigation.`,
      primary_modes: ['taxi'],
      total_duration_minutes: drivingRes.route.durationMinutes,
      total_fare_inr: taxiFare,
      fare_details: taxiFareDetails,
      total_walking_meters: 30,
      total_distance_meters: drivingRes.route.distanceMeters,
      total_transfers: 0,
      jis_score: 80,
      rank: 1,
      is_recommended: false,
      recommendation_reason: 'Door-to-door road journey using live OpenStreetMap street geometry.',
      advantages: [`Door-to-door ${km.toFixed(1)} km road route`, 'Zero vehicle transfers'],
      disadvantages: ['Subject to road congestion; live cab availability unavailable'],
      sacrifices: 'Higher metered fare compared to public metro or bus.',
      legs: [
        {
          leg_id: 'leg_osrm_taxi',
          mode: 'taxi',
          line_name: km > 45 ? 'Intercity Highway / Cab' : 'Yellow Taxi / App Cab',
          from_stop: origin.name,
          to_stop: destination.name,
          from_coordinates: origin.coordinates,
          to_coordinates: destination.coordinates,
          duration_minutes: drivingRes.route.durationMinutes,
          fare_inr: taxiFare,
          walking_meters: 30,
          distance_meters: drivingRes.route.distanceMeters,
          instructions:
            drivingRes.route.steps[0]?.instruction ||
            `Drive ${km.toFixed(1)} km towards ${destination.name}.`,
          intermediate_stops: [],
          schedule_frequency_min: 4,
          crowd_status: 'Private',
          status_label: 'ESTIMATED',
          geometry: drivingRes.route.geometry,
          steps: drivingRes.route.steps,
        },
      ],
      corridor_type: 'Door-to-Door Road Route (OSRM)',
      environmental_impact: 'Standard Road Vehicle',
      data_confidence: 'VERIFIED (OSM Street Geometry) & ESTIMATED (Duration/Fare)',
    });

    // Surface Bus Corridor estimate if inside Kolkata metropolitan region (<= 45 km)
    if (km <= 45) {
      const busMinutes = Math.round(drivingRes.route.durationMinutes * 1.45 + 6);
      const busFare = Math.min(45, Math.max(10, Math.round(10 + km * 1.2)));
      candidates.push({
        route_id: 'osrm_surface_bus',
        title: 'Surface City Bus Corridor (Estimated)',
        summary: `Economical surface road route (${km.toFixed(1)} km) along main thoroughfares.`,
        primary_modes: ['bus'],
        total_duration_minutes: busMinutes,
        total_fare_inr: busFare,
        total_walking_meters: 280,
        total_distance_meters: drivingRes.route.distanceMeters,
        total_transfers: 0,
        jis_score: 78,
        rank: 2,
        is_recommended: false,
        recommendation_reason: `Lowest-cost surface fare (~₹${busFare}) along ${km.toFixed(1)} km road corridor.`,
        advantages: [`Lowest estimated road fare (₹${busFare})`, 'Direct arterial bus corridor'],
        disadvantages: ['Live bus GPS unavailable; slower during peak bridge/junction congestion'],
        sacrifices: `Takes ~${Math.max(5, busMinutes - drivingRes.route.durationMinutes)} mins longer than direct taxi.`,
        legs: [
          {
            leg_id: 'leg_osrm_bus',
            mode: 'bus',
            line_name: 'WBTC / Private City Bus Corridor',
            from_stop: origin.name,
            to_stop: destination.name,
            from_coordinates: origin.coordinates,
            to_coordinates: destination.coordinates,
            duration_minutes: busMinutes,
            fare_inr: busFare,
            walking_meters: 280,
            distance_meters: drivingRes.route.distanceMeters,
            instructions: `Walk to nearest bus stop and travel ${km.toFixed(1)} km towards ${destination.name}.`,
            intermediate_stops: [],
            schedule_frequency_min: 10,
            crowd_status: 'High',
            status_label: 'ESTIMATED',
            geometry: drivingRes.route.geometry,
            steps: drivingRes.route.steps.map((s) => ({ ...s, mode: 'bus' })),
          },
        ],
        corridor_type: 'Surface Public Bus (Estimated)',
        environmental_impact: 'Shared Public Transit',
        data_confidence: 'VERIFIED (OSM Geometry) & ESTIMATED (Bus Timing/Fare)',
      });
    }
  }

  // 4. Walking option if <= 10 km straight line
  if (straightDistM <= 10000) {
    const walkRes = await fetchOsrmRoute(
      origin.coordinates,
      destination.coordinates,
      'foot',
      'walking',
      'Pedestrian Walkway'
    );
    if (walkRes.route && walkRes.route.distanceMeters <= 12000) {
      const walkMin = Math.max(2, Math.round(walkRes.route.distanceMeters / 75));
      candidates.push({
        route_id: 'osrm_walking',
        title: 'Direct Pedestrian Walk',
        summary: `Zero-cost walkable path (${(walkRes.route.distanceMeters / 1000).toFixed(2)} km) via street footpaths.`,
        primary_modes: ['walking'],
        total_duration_minutes: walkMin,
        total_fare_inr: 0,
        total_walking_meters: walkRes.route.distanceMeters,
        total_distance_meters: walkRes.route.distanceMeters,
        total_transfers: 0,
        jis_score: 70,
        rank: 3,
        is_recommended: false,
        recommendation_reason: 'Zero fare and zero transfers via pedestrian footpaths.',
        advantages: ['₹0 fare', 'Zero waiting time or transfers', 'Zero emissions'],
        disadvantages: walkRes.route.distanceMeters > 2000 ? ['Longer walking distance'] : [],
        sacrifices: 'Exposed to outdoor weather conditions.',
        legs: [
          {
            leg_id: 'leg_osrm_walk',
            mode: 'walking',
            line_name: 'Pedestrian Route',
            from_stop: origin.name,
            to_stop: destination.name,
            from_coordinates: origin.coordinates,
            to_coordinates: destination.coordinates,
            duration_minutes: walkMin,
            fare_inr: 0,
            walking_meters: walkRes.route.distanceMeters,
            distance_meters: walkRes.route.distanceMeters,
            instructions:
              walkRes.route.steps[0]?.instruction ||
              `Walk ${(walkRes.route.distanceMeters / 1000).toFixed(2)} km towards ${destination.name}.`,
            intermediate_stops: [],
            schedule_frequency_min: 1,
            crowd_status: 'Open',
            status_label: 'VERIFIED',
            geometry: walkRes.route.geometry,
            steps: walkRes.route.steps,
          },
        ],
        corridor_type: 'Pedestrian Walkway',
        environmental_impact: 'Zero Emissions (Walking)',
        data_confidence: 'VERIFIED (OSM Street Network)',
      });
    }
  }

  if (candidates.length === 0) {
    throw new Error(
      'Unable to reach routing provider (OSRM) and locations are outside Kolkata transit hub coverage. Please check your network connection and retry.'
    );
  }

  const modeFeasibility = evaluateClientModeFeasibility(
    origin,
    destination,
    candidates,
    osrmFailed
  );

  // Apply transport mode filter if user toggled specific modes
  let filtered = candidates;
  if (allowedModes && allowedModes.length > 0) {
    const modeSet = new Set(allowedModes.map((m) => m.toLowerCase()));
    const matched = candidates.filter((c) =>
      c.primary_modes.some((m) => modeSet.has(m.toLowerCase()))
    );
    if (matched.length === 0) {
      throw new Error(
        `Can't go using selected mode(s) (${allowedModes.join(', ')}). Check the Feasibility & Fare Comparison panel below for supported options.`
      );
    }
    filtered = matched;
  }

  const enriched = await enrichLegsWithOsrm(filtered);
  const ranked = scoreAndRankOptions(enriched, preference).map((opt) => ({
    ...opt,
    fare_details:
      opt.fare_details ||
      buildClientFareDetails(opt.primary_modes[0] || 'bus', opt.total_fare_inr),
  }));

  return {
    origin: placePointToLocationItem(origin),
    destination: placePointToLocationItem(destination),
    preference_applied: preference,
    total_options_found: ranked.length,
    recommended_route_id: ranked[0]?.route_id || '',
    executive_explanation: ranked[0]
      ? `Under '${preference}', ${ranked[0].title} achieved ${ranked[0].jis_score}/100 JIS. ${ranked[0].recommendation_reason}`
      : 'No routes generated.',
    options: ranked,
    mode_feasibility: modeFeasibility,
    nearby_origin_feeder: origNearHubs,
    nearby_destination_feeder: destNearHubs,
    timestamp: new Date().toLocaleTimeString(),
  };
}
