/**
 * KOLKATA ONE — Unified Multimodal Routing, Authoritative Metro Solver,
 * Verified Bus Route/Stop Matcher, Mode Feasibility, & JIS Scorer (Client + Netlify Parity).
 * TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
 */
import kolkataHubsRaw from '../../../src/data/kolkataHubs.json';
import networkRaw from '../../../src/data/transitNetwork.json';
import metroRaw from '../../../src/data/kolkataMetro.json';
import busRaw from '../../../src/data/kolkataBuses.json';
import autosRaw from '../../../src/data/kolkataAutos.json';
import {
  buildAutoRoutingGraph,
  discoverSharedAutoJourneys,
  type AutosDatasetShape as V120AutosDatasetShape,
} from './sharedAutoEngine';
import type { CoverageDiagnostic, FareConfidence } from '../../../src/types';
import {
  Coordinates,
  FareDetails,
  JourneyOption,
  LocationItem,
  ModeFeasibilityItem,
  PlacePoint,
  PlanJourneyResponse,
  SurroundingStop,
  TransitLeg,
  TransitMode,
} from '../../../src/types';
import { isWithinKolkataBounds } from '../../../src/services/locationService';

const VERIFIED_HUBS = kolkataHubsRaw as LocationItem[];

interface MetroStationEntry {
  id: string;
  name: string;
  line_id: string;
  line_name: string;
  short_line: string;
  lat: number;
  lng: number;
  zone: string;
  order: number;
  km_from_start: number;
  aliases: string[];
  status: string;
}

interface MetroLineEntry {
  line_id: string;
  name: string;
  short_name: string;
  color: string;
  status: string;
  frequency_min: number;
  fare_scheme: string;
  speed_kmh: number;
  dwell_min_per_stop: number;
  status_note: string;
  station_ids: string[];
  termini: { forward: string; backward: string };
}

interface MetroInterchangeEntry {
  from_station: string;
  to_station: string;
  walk_meters: number;
  walk_minutes: number;
  same_system_transfer: boolean;
  note: string;
}

interface BusStopEntry {
  id: string;
  name: string;
  lat: number;
  lng: number;
  zone: string;
  source: string;
  near_metro_ids?: string[];
}

interface BusRouteEntry {
  id: string;
  route_number: string;
  variant: string;
  service_type: string;
  operator: string;
  direction: string;
  from_stop_name: string;
  to_stop_name: string;
  stop_ids: string[];
  distance_km: number;
  frequency_min: number;
  fare_rule: string;
  confidence: string;
  osm_relation_id: number;
  last_verified: string;
  verification_status?: string;
  service_status?: string;
}

export interface AutoStandEntry {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface AutoCorridorEntry {
  route_id: string;
  mode: string;
  route_name: string;
  operator: string;
  origin_stop_id: string;
  destination_stop_id: string;
  ordered_stop_ids: string[];
  direction: string;
  bidirectional?: boolean;
  source_name: string;
  source_url: string;
  last_verified: string;
  verification_status: string;
  service_status: string;
  confidence: string;
  fare_status?: string;
  fare_inr?: number | null;
  fare_min_inr?: number | null;
  fare_max_inr?: number | null;
  avg_duration_min?: number;
  audit_note?: string;
}

export interface AutosDatasetShape {
  stands: Record<string, AutoStandEntry>;
  corridors: AutoCorridorEntry[];
}

const METRO_DATA = metroRaw as {
  meta: {
    source: string;
    last_verified: string;
    fare_slabs: Record<string, { max_km: number; fare_inr: number }[]>;
  };
  lines: MetroLineEntry[];
  stations: Record<string, MetroStationEntry>;
  interchanges: MetroInterchangeEntry[];
};

const BUS_DATA = busRaw as {
  meta: {
    source: string;
    last_verified: string;
    fare_rules: Record<
      string,
      {
        label: string;
        slabs_km: number[][];
        extra_per_4km_inr?: number;
        extra_per_3km_inr?: number;
        extra_per_6km_inr?: number;
        min_est_range_offset: number;
        fare_type: string;
        note: string;
      }
    >;
  };
  stops: Record<string, BusStopEntry>;
  routes: BusRouteEntry[];
};

const NETWORK = networkRaw as {
  lines: Record<
    string,
    {
      line_id: string;
      name: string;
      mode: TransitMode;
      frequency_min: number;
      crowd_status: string;
      stops: string[];
      avg_segment_min: number;
      fare_scheme: string;
      verification_status?: string;
      service_status?: string;
    }
  >;
  walking_links: {
    from: string;
    to: string;
    walking_meters: number;
    duration_min: number;
    description: string;
  }[];
};

const AUTOS_DATA = autosRaw as AutosDatasetShape;
const AUTHORITATIVE_AUTO_GRAPH = buildAutoRoutingGraph(autosRaw as unknown as V120AutosDatasetShape);

function isRouteVerifiedAndActive(rt: {
  verification_status?: string;
  service_status?: string;
  ordered_stop_ids?: string[];
  stop_ids?: string[];
}): boolean {
  const seq = rt.ordered_stop_ids || rt.stop_ids || [];
  return (
    rt.verification_status === 'VERIFIED' &&
    rt.service_status === 'ACTIVE' &&
    seq.length >= 2
  );
}

const DATA_VERIFIED_DATE = METRO_DATA.meta.last_verified || '2026-11-26';
const METRO_LINES_BY_ID: Record<string, MetroLineEntry> = Object.fromEntries(
  METRO_DATA.lines.map((l) => [l.line_id, l])
);

const STOP_TO_BUS_ROUTES: Map<string, [number, number][]> = (() => {
  const map = new Map<string, [number, number][]>();
  BUS_DATA.routes.forEach((rt, ridx) => {
    if (!isRouteVerifiedAndActive(rt)) return;
    rt.stop_ids.forEach((sid, pos) => {
      const list = map.get(sid);
      if (list) list.push([ridx, pos]);
      else map.set(sid, [[ridx, pos]]);
    });
  });
  return map;
})();

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMetersCoords(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const p1 = toRad(lat1);
  const p2 = toRad(lat2);
  const dp = toRad(lat2 - lat1);
  const dl = toRad(lng2 - lng1);
  const a =
    Math.sin(dp / 2) * Math.sin(dp / 2) +
    Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateKolkataMetroFare(distanceKm: number, lineId = 'blue_line_metro'): number {
  const slabs = METRO_DATA.meta.fare_slabs;
  const scheme = METRO_LINES_BY_ID[lineId]?.fare_scheme || (slabs[lineId] ? lineId : 'blue_line');
  const rules = slabs[scheme] || slabs.blue_line;
  const d = Math.max(0.2, distanceKm);
  for (const row of rules) {
    if (d <= row.max_km) return row.fare_inr;
  }
  return rules[rules.length - 1].fare_inr;
}

export function calculateKolkataBusFare(
  distanceKm: number,
  fareRule = 'wb_ordinary_bus'
): { mid: number; min: number; max: number } {
  const d = Math.max(0.5, distanceKm);
  const rules = BUS_DATA.meta.fare_rules[fareRule] || BUS_DATA.meta.fare_rules.wb_ordinary_bus;
  let baseFare: number | null = null;
  for (const [maxKm, price] of rules.slabs_km) {
    if (d <= maxKm) {
      baseFare = price;
      break;
    }
  }
  if (baseFare === null) {
    const [lastKm, lastPrice] = rules.slabs_km[rules.slabs_km.length - 1];
    const stepKm = fareRule === 'wb_minibus' ? 3 : fareRule === 'wb_ac_bus' ? 6 : 4;
    const stepFare = fareRule === 'wb_ac_bus' ? 5 : 1;
    baseFare = lastPrice + Math.ceil((d - lastKm) / stepKm) * stepFare;
  }
  const offset = rules.min_est_range_offset || 4;
  const max = baseFare + offset;
  const mid = Math.round(baseFare + (fareRule !== 'wb_ac_bus' ? 2 : 0));
  return { mid, min: baseFare, max };
}

export function buildLegFareDetails(
  mode: string,
  distanceKm: number,
  lineId = '',
  fareRule = 'wb_ordinary_bus',
  customNote?: string
): FareDetails {
  if (mode === 'walking') {
    return {
      amount_inr: 0,
      fare_min_inr: 0,
      fare_max_inr: 0,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      display_label: 'Free',
      pricing_source: 'Pedestrian Access',
      fare_conditions: 'Zero transit fare',
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'metro') {
    const fare = calculateKolkataMetroFare(distanceKm, lineId || 'blue_line_metro');
    return {
      amount_inr: fare,
      fare_min_inr: Math.max(5, Math.round(fare * 0.9)),
      fare_max_inr: fare,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      pricing_source: 'Metro Railway Kolkata Official Distance Slab',
      fare_conditions:
        customNote || `Token/QR ₹${fare}; Smart Card saves ~10% where applicable.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'ferry') {
    return {
      amount_inr: 6,
      fare_min_inr: 6,
      fare_max_inr: 10,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      pricing_source: 'WBTIDC Hooghly Launch Tariff',
      fare_conditions: 'Standard passenger ferry ticket (6 AM – 8:30 PM approx.).',
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'train') {
    const fare = distanceKm <= 20 ? 5 : 10;
    return {
      amount_inr: fare,
      fare_min_inr: fare,
      fare_max_inr: fare,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      pricing_source: 'Eastern Railway Suburban EMU Tariff',
      fare_conditions: 'Second-class unreserved suburban EMU fare.',
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'tram') {
    return {
      amount_inr: 7,
      fare_min_inr: 7,
      fare_max_inr: 7,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      pricing_source: 'WBTC Heritage Tram Tariff',
      fare_conditions: 'Operational only on active tram track corridor (Esplanade–College St–Shyambazar).',
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'bus') {
    const { mid, min, max } = calculateKolkataBusFare(distanceKm, fareRule);
    const ruleMeta =
      BUS_DATA.meta.fare_rules[fareRule] || BUS_DATA.meta.fare_rules.wb_ordinary_bus;
    return {
      amount_inr: mid,
      fare_min_inr: min,
      fare_max_inr: max,
      fare_type: 'estimated',
      fare_confidence: 'ESTIMATED',
      pricing_source: ruleMeta.label,
      fare_conditions: customNote || ruleMeta.note,
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'auto') {
    const amt = distanceKm <= 2.2 ? 12 : distanceKm <= 4.0 ? 15 : 20;
    return {
      amount_inr: amt,
      fare_min_inr: Math.max(10, amt - 2),
      fare_max_inr: amt + 5,
      fare_type: 'estimated',
      fare_confidence: 'ESTIMATED',
      pricing_source: 'Kolkata Shared Auto Union Tariff (Est.)',
      fare_conditions: 'Fixed per-seat union corridor rate; varies by stand & route.',
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  if (mode === 'taxi') {
    const extraKm = Math.max(0, distanceKm - 2.0);
    const calc = Math.round(30 + extraKm * 15);
    const min = Math.round(calc * 0.92);
    const max = Math.round(calc * 1.25);
    return {
      amount_inr: calc,
      fare_min_inr: min,
      fare_max_inr: max,
      fare_type: 'calculated',
      fare_confidence: 'ESTIMATED',
      pricing_source: 'WB Transport Dept. Notification 2529-WT (₹30 base + ₹15/km)',
      fare_conditions: `Metered calculation (est. wait/signal variance ₹${min}–₹${max}); app cabs vary with demand.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }
  return {
    amount_inr: null,
    fare_min_inr: null,
    fare_max_inr: null,
    fare_type: 'unavailable',
    fare_confidence: 'UNAVAILABLE',
    display_label: 'Fare Unavailable',
    pricing_source: 'Tariff Unavailable',
    fare_conditions: 'Verified fare not available for this mode.',
    last_updated: DATA_VERIFIED_DATE,
  };
}

/**
 * Authoritative null-safe leg fare resolver for every transport mode.
 * - Preserves 0 for walking and genuinely free official legs.
 * - Preserves strict null whenever fare data is unavailable (never invents 10, 30, or 0).
 * - Guarantees fare_inr, fare_details, and fare_confidence stay mutually consistent.
 */
export function resolveLegFare(
  mode: TransitMode | string,
  fareDetails?: FareDetails | null
): { fare_inr: number | null; fare_details: FareDetails; fare_confidence: FareConfidence } {
  if (mode === 'walking' && fareDetails?.fare_type !== 'unavailable') {
    const walkFd: FareDetails = {
      ...(fareDetails || {
        pricing_source: 'Pedestrian Access',
        fare_conditions: 'Zero transit fare',
        last_updated: DATA_VERIFIED_DATE,
      }),
      amount_inr: 0,
      fare_min_inr: 0,
      fare_max_inr: 0,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      display_label: 'Free',
    };
    return { fare_inr: 0, fare_details: walkFd, fare_confidence: 'VERIFIED' };
  }

  const isUnavailable =
    !fareDetails ||
    fareDetails.fare_type === 'unavailable' ||
    fareDetails.fare_confidence === 'UNAVAILABLE' ||
    typeof fareDetails.amount_inr !== 'number' ||
    !Number.isFinite(fareDetails.amount_inr);

  if (isUnavailable) {
    const unavailFd: FareDetails = {
      ...(fareDetails || {
        pricing_source: 'Tariff Unavailable',
        fare_conditions: 'Verified fare not available for this mode.',
        last_updated: DATA_VERIFIED_DATE,
      }),
      amount_inr: null,
      fare_min_inr: null,
      fare_max_inr: null,
      fare_type: 'unavailable',
      fare_confidence: 'UNAVAILABLE',
      display_label: 'Fare Unavailable',
    };
    return { fare_inr: null, fare_details: unavailFd, fare_confidence: 'UNAVAILABLE' };
  }

  const amt = fareDetails.amount_inr as number;
  const conf: FareConfidence =
    fareDetails.fare_confidence ||
    (fareDetails.fare_type === 'official' || fareDetails.fare_type === 'live' ? 'VERIFIED' : 'ESTIMATED');
  return {
    fare_inr: amt,
    fare_confidence: conf,
    fare_details: {
      ...fareDetails,
      amount_inr: amt,
      fare_confidence: conf,
    },
  };
}

function makeWalkLeg(
  idx: number,
  fromName: string,
  toName: string,
  c1: Coordinates,
  c2: Coordinates,
  walkMeters: number,
  durationMin: number,
  instructions: string
): TransitLeg {
  return {
    leg_id: `walk_${idx}_${walkMeters}`,
    mode: 'walking',
    line_name: 'Pedestrian Walk',
    from_stop: fromName,
    to_stop: toName,
    from_coordinates: { lat: c1.lat, lng: c1.lng },
    to_coordinates: { lat: c2.lat, lng: c2.lng },
    duration_minutes: Math.max(1, durationMin),
    ...resolveLegFare('walking', buildLegFareDetails('walking', walkMeters / 1000)),
    walking_meters: walkMeters,
    distance_meters: walkMeters,
    instructions,
    intermediate_stops: [],
    schedule_frequency_min: 1,
    crowd_status: 'Low',
    status_label: 'VERIFIED',
    geometry: [
      [c1.lat, c1.lng],
      [c2.lat, c2.lng],
    ],
    service_category: 'Walk',
  };
}

function isAutoCorridorUsable(
  rt: { verification_status?: string; service_status?: string; ordered_stop_ids?: string[] },
  allowPartiallyVerified = true
): boolean {
  const verif = rt.verification_status;
  const okVerif = allowPartiallyVerified
    ? verif === 'VERIFIED' || verif === 'PARTIALLY_VERIFIED'
    : verif === 'VERIFIED';
  return okVerif && rt.service_status === 'ACTIVE' && Array.isArray(rt.ordered_stop_ids) && rt.ordered_stop_ids.length >= 2;
}

function buildAutoLegFare(
  corr: AutoCorridorEntry,
  segDistKm: number,
  totalCorrDistKm: number
): FareDetails {
  const fareStatus = (corr.fare_status || '').toLowerCase();
  const isPartial = corr.verification_status === 'PARTIALLY_VERIFIED';
  const availTag = isPartial ? 'Partially verified corridor' : 'Confirmed operating corridor';

  if (fareStatus === 'unavailable') {
    return {
      amount_inr: null,
      fare_min_inr: null,
      fare_max_inr: null,
      fare_type: 'unavailable',
      fare_confidence: 'UNAVAILABLE',
      display_label: 'Fare Unavailable',
      pricing_source: 'Shared Auto Stand Confirmed • Fare Unavailable',
      fare_conditions: `${availTag}; exact union fare is currently unavailable.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  if ((fareStatus === 'official' || fareStatus === 'documented') && typeof corr.fare_inr === 'number') {
    return {
      amount_inr: corr.fare_inr,
      fare_min_inr: corr.fare_inr,
      fare_max_inr: corr.fare_inr,
      fare_type: 'official',
      pricing_source: `Documented Shared Auto Tariff (${corr.source_name || 'RTA'})`,
      fare_conditions: `${availTag}; documented per-seat rate.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  const ratio =
    totalCorrDistKm > 0 ? Math.min(1, Math.max(0.35, segDistKm / Math.max(0.5, totalCorrDistKm))) : 1;

  if (typeof corr.fare_min_inr === 'number' && typeof corr.fare_max_inr === 'number') {
    const scale = ratio < 0.72 ? 0.55 + 0.45 * ratio : 1;
    const mn = ratio < 0.72 ? Math.max(10, Math.round(corr.fare_min_inr * scale)) : corr.fare_min_inr;
    const mx = ratio < 0.72 ? Math.max(mn + 3, Math.round(corr.fare_max_inr * scale)) : corr.fare_max_inr;
    return {
      amount_inr: Math.round((mn + mx) / 2),
      fare_min_inr: mn,
      fare_max_inr: mx,
      fare_type: 'estimated',
      pricing_source: `Shared Auto Stand Range (Est. • ${availTag})`,
      fare_conditions:
        corr.audit_note ||
        `${availTag}; typical shared per-seat rate ₹${mn}–₹${mx}, not officially fixed.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  if (typeof corr.fare_inr === 'number') {
    const scale = ratio < 0.72 ? 0.55 + 0.45 * ratio : 1;
    const amt = ratio < 0.72 ? Math.max(10, Math.round(corr.fare_inr * scale)) : corr.fare_inr;
    const mn = Math.max(10, amt - 3);
    const mx = amt + 5;
    return {
      amount_inr: amt,
      fare_min_inr: mn,
      fare_max_inr: mx,
      fare_type: 'estimated',
      pricing_source: `Shared Auto Commuter Estimate (${availTag})`,
      fare_conditions: `${availTag}; approximate range ₹${mn}–₹${mx}, varies by stage and demand.`,
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  const base = buildLegFareDetails('auto', segDistKm);
  base.fare_conditions = `${availTag}; distance-estimated local range, confirm rate at stand.`;
  return base;
}

export function rollupJourneyFareDetails(legs: TransitLeg[]): FareDetails {
  const nonWalk = legs.filter((lg) => lg.mode !== 'walking');
  // 1. Legitimate walking-only route -> zero official fare
  if (nonWalk.length === 0) {
    return {
      amount_inr: 0,
      fare_min_inr: 0,
      fare_max_inr: 0,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      display_label: 'Free',
      pricing_source: 'Pedestrian Route (Free)',
      fare_conditions: 'Zero transit fare',
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  const hasUnavailable = nonWalk.some(
    (lg) =>
      lg.fare_details?.fare_type === 'unavailable' ||
      lg.fare_confidence === 'UNAVAILABLE' ||
      lg.fare_inr == null ||
      (lg.fare_details != null && lg.fare_details.amount_inr == null)
  );

  // 2. Any unavailable non-walking leg -> entire journey fare is strictly null / UNAVAILABLE
  if (hasUnavailable) {
    const sources = Array.from(
      new Set(nonWalk.map((lg) => lg.fare_details?.pricing_source || 'Kolkata Transit'))
    );
    const parts = nonWalk.map((lg) => {
      const label = lg.route_number || lg.line_name.split('(')[0].trim();
      const ft = lg.fare_details?.fare_type || 'est';
      if (ft === 'unavailable' || lg.fare_confidence === 'UNAVAILABLE' || lg.fare_inr == null) {
        return `${label}: Fare unavailable`;
      }
      return `${label}: ₹${Math.round(lg.fare_inr)} (${ft})`;
    });
    return {
      amount_inr: null,
      fare_min_inr: null,
      fare_max_inr: null,
      fare_type: 'unavailable',
      fare_confidence: 'UNAVAILABLE',
      display_label: 'Fare Unavailable',
      pricing_source: sources.slice(0, 2).join(' + '),
      fare_conditions: parts.join(' • '),
      last_updated: DATA_VERIFIED_DATE,
    };
  }

  // 3. All non-walking legs have finite numeric fares (including genuinely free official legs with 0)
  const fTypes = nonWalk.map((lg) => lg.fare_details?.fare_type || 'estimated');
  const totalAmt = legs.reduce((acc, lg) => acc + (typeof lg.fare_inr === 'number' ? lg.fare_inr : 0), 0);
  const totalMin = legs.reduce(
    (acc, lg) => acc + (typeof lg.fare_details?.fare_min_inr === 'number' ? lg.fare_details.fare_min_inr : typeof lg.fare_inr === 'number' ? lg.fare_inr : 0),
    0
  );
  const totalMax = legs.reduce(
    (acc, lg) => acc + (typeof lg.fare_details?.fare_max_inr === 'number' ? lg.fare_details.fare_max_inr : typeof lg.fare_inr === 'number' ? lg.fare_inr : 0),
    0
  );
  let topType: FareDetails['fare_type'] = 'calculated';
  if (fTypes.every((ft) => ft === 'official')) topType = 'official';
  else if (fTypes.some((ft) => ft === 'estimated')) topType = 'estimated';

  const sources = Array.from(
    new Set(nonWalk.map((lg) => lg.fare_details?.pricing_source || 'Kolkata Transit'))
  );
  const parts = nonWalk.map((lg) => {
    const label = lg.route_number || lg.line_name.split('(')[0].trim();
    const ft = lg.fare_details?.fare_type || 'est';
    const val = lg.fare_inr as number;
    return val === 0 && ft === 'official' ? `${label}: Free (official)` : `${label}: ₹${Math.round(val)} (${ft})`;
  });

  return {
    amount_inr: Math.round(totalAmt * 10) / 10,
    fare_min_inr: Math.round(totalMin * 10) / 10,
    fare_max_inr: Math.round(totalMax * 10) / 10,
    fare_type: topType,
    fare_confidence: topType === 'official' ? 'VERIFIED' : 'ESTIMATED',
    display_label: totalAmt === 0 && topType === 'official' ? 'Free' : undefined,
    pricing_source: sources.slice(0, 2).join(' + '),
    fare_conditions: parts.join(' • '),
    last_updated: DATA_VERIFIED_DATE,
  };
}

function findNearestMetroStations(
  coords: Coordinates,
  maxM = 3500,
  limit = 3
): { station: MetroStationEntry; distanceMeters: number }[] {
  const hits: { station: MetroStationEntry; distanceMeters: number }[] = [];
  for (const st of Object.values(METRO_DATA.stations)) {
    const dm = Math.round(haversineMetersCoords(coords.lat, coords.lng, st.lat, st.lng));
    if (dm <= maxM) hits.push({ station: st, distanceMeters: dm });
  }
  hits.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return hits.slice(0, limit);
}

function findNearestBusStops(
  coords: Coordinates,
  maxM = 950,
  limit = 6
): { stop: BusStopEntry; distanceMeters: number }[] {
  const hits: { stop: BusStopEntry; distanceMeters: number }[] = [];
  for (const bst of Object.values(BUS_DATA.stops)) {
    const dm = Math.round(haversineMetersCoords(coords.lat, coords.lng, bst.lat, bst.lng));
    if (dm <= maxM) hits.push({ stop: bst, distanceMeters: dm });
  }
  hits.sort((a, b) => a.distanceMeters - b.distanceMeters);
  return hits.slice(0, limit);
}

function buildDynamicFeeders(coords: Coordinates, limit = 5): SurroundingStop[] {
  const ranked: { dm: number; item: SurroundingStop }[] = [];

  for (const { station, distanceMeters } of findNearestMetroStations(coords, 4500, 2)) {
    ranked.push({
      dm: distanceMeters,
      item: {
        id: `metro_${station.id}`,
        name: `${station.name} (${station.short_line})`,
        mode: 'metro',
        distance_meters: distanceMeters,
        walking_min: Math.max(1, Math.round(distanceMeters / 75)),
        description: `Operational ${station.short_line} station; ${
          distanceMeters <= 1100 ? 'walkable access' : 'short auto/feeder ride'
        }.`,
      },
    });
  }

  for (const { stop, distanceMeters } of findNearestBusStops(coords, 1500, 2)) {
    ranked.push({
      dm: distanceMeters,
      item: {
        id: `busstop_${stop.id}`,
        name: stop.name,
        mode: 'bus',
        distance_meters: distanceMeters,
        walking_min: Math.max(1, Math.round(distanceMeters / 75)),
        description: 'OSM-verified Kolkata bus stop serving stage carriage & WBTC routes.',
      },
    });
  }

  for (const hub of VERIFIED_HUBS) {
    if (!hub.available_modes.some((m) => m === 'ferry' || m === 'train')) continue;
    const dm = Math.round(
      haversineMetersCoords(coords.lat, coords.lng, hub.coordinates.lat, hub.coordinates.lng)
    );
    if (dm <= 2500) {
      const mode: TransitMode = hub.available_modes.includes('ferry') ? 'ferry' : 'train';
      ranked.push({
        dm,
        item: {
          id: `hub_${hub.id}`,
          name: hub.name,
          mode,
          distance_meters: dm,
          walking_min: Math.max(1, Math.round(dm / 75)),
          description: `Verified Kolkata ${mode} access hub.`,
        },
      });
    }
  }

  ranked.sort((a, b) => a.dm - b.dm);
  const seen = new Set<string>();
  const res: SurroundingStop[] = [];
  for (const r of ranked) {
    if (seen.has(r.item.name)) continue;
    seen.add(r.item.name);
    res.push(r.item);
    if (res.length >= limit) break;
  }
  return res;
}

type MetroEdge =
  | {
      kind: 'ride';
      line_id: string;
      line_name: string;
      short_line: string;
      direction: string;
      duration: number;
      distance_meters: number;
      freq: number;
      fare_scheme: string;
    }
  | {
      kind: 'interchange';
      duration: number;
      walking_meters: number;
      distance_meters: number;
      same_system: boolean;
      note: string;
    };

type MetroGroupedSeg =
  | {
      kind: 'ride';
      line_id: string;
      line_name: string;
      short_line: string;
      direction: string;
      freq: number;
      fare_scheme: string;
      station_ids: string[];
      duration: number;
      distance_meters: number;
    }
  | {
      kind: 'interchange';
      from_id: string;
      to_id: string;
      edge: Extract<MetroEdge, { kind: 'interchange' }>;
    };

function findMetroStationPath(startId: string, goalId: string): MetroGroupedSeg[] | null {
  if (startId === goalId) return null;

  const adj: Record<string, { to: string; edge: MetroEdge }[]> = {};
  for (const sid of Object.keys(METRO_DATA.stations)) adj[sid] = [];

  for (const line of METRO_DATA.lines) {
    const sids = line.station_ids;
    for (let i = 0; i < sids.length - 1; i++) {
      const u = sids[i];
      const v = sids[i + 1];
      const su = METRO_DATA.stations[u];
      const sv = METRO_DATA.stations[v];
      const segM = Math.max(
        450,
        Math.round(haversineMetersCoords(su.lat, su.lng, sv.lat, sv.lng) * 1.08)
      );
      const segMin = Math.max(
        2,
        Math.round((segM / 1000 / line.speed_kmh) * 60 + (line.dwell_min_per_stop || 0.45))
      );
      adj[u].push({
        to: v,
        edge: {
          kind: 'ride',
          line_id: line.line_id,
          line_name: line.name,
          short_line: line.short_name,
          direction: `Towards ${line.termini.forward}`,
          duration: segMin,
          distance_meters: segM,
          freq: line.frequency_min,
          fare_scheme: line.fare_scheme,
        },
      });
      adj[v].push({
        to: u,
        edge: {
          kind: 'ride',
          line_id: line.line_id,
          line_name: line.name,
          short_line: line.short_name,
          direction: `Towards ${line.termini.backward}`,
          duration: segMin,
          distance_meters: segM,
          freq: line.frequency_min,
          fare_scheme: line.fare_scheme,
        },
      });
    }
  }

  for (const ix of METRO_DATA.interchanges) {
    if (adj[ix.from_station] && adj[ix.to_station]) {
      adj[ix.from_station].push({
        to: ix.to_station,
        edge: {
          kind: 'interchange',
          duration: ix.walk_minutes,
          walking_meters: ix.same_system_transfer ? ix.walk_meters : 0,
          distance_meters: ix.walk_meters,
          same_system: ix.same_system_transfer,
          note: ix.note,
        },
      });
    }
  }

  const dist: Record<string, number> = { [startId]: 0 };
  const prev: Record<string, { u: string; edge: MetroEdge }> = {};
  const pq: [number, string][] = [[0, startId]];
  const visited = new Set<string>();

  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0]);
    const [cost, u] = pq.shift()!;
    if (u === goalId) break;
    if (visited.has(u)) continue;
    visited.add(u);
    for (const item of adj[u] || []) {
      const penalty =
        item.edge.kind === 'interchange' ? (item.edge.same_system ? 6 : 18) : 0;
      const nc = cost + item.edge.duration + penalty;
      if (nc < (dist[item.to] ?? 1e9)) {
        dist[item.to] = nc;
        prev[item.to] = { u, edge: item.edge };
        pq.push([nc, item.to]);
      }
    }
  }

  if (!prev[goalId]) return null;

  const raw: { u: string; v: string; edge: MetroEdge }[] = [];
  let cur = goalId;
  while (cur !== startId) {
    const p = prev[cur];
    raw.push({ u: p.u, v: cur, edge: p.edge });
    cur = p.u;
  }
  raw.reverse();

  const grouped: MetroGroupedSeg[] = [];
  for (const step of raw) {
    if (step.edge.kind === 'interchange') {
      grouped.push({ kind: 'interchange', from_id: step.u, to_id: step.v, edge: step.edge });
    } else {
      const prevGrp = grouped[grouped.length - 1];
      if (prevGrp && prevGrp.kind === 'ride' && prevGrp.line_id === step.edge.line_id) {
        prevGrp.station_ids.push(step.v);
        prevGrp.duration += step.edge.duration;
        prevGrp.distance_meters += step.edge.distance_meters;
      } else {
        grouped.push({
          kind: 'ride',
          line_id: step.edge.line_id,
          line_name: step.edge.line_name,
          short_line: step.edge.short_line,
          direction: step.edge.direction,
          freq: step.edge.freq,
          fare_scheme: step.edge.fare_scheme,
          station_ids: [step.u, step.v],
          duration: step.edge.duration,
          distance_meters: step.edge.distance_meters,
        });
      }
    }
  }
  return grouped;
}

interface RawCandidate extends Omit<JourneyOption, 'jis_score' | 'rank' | 'is_recommended' | 'recommendation_reason' | 'advantages' | 'disadvantages' | 'sacrifices'> {
  total_distance_meters: number;
  _unverified?: boolean;
}

export function finalizeCandidate(
  routeId: string,
  title: string,
  corridorType: string,
  legs: TransitLeg[],
  unverified: boolean,
  summary: string
): RawCandidate {
  const transitLegs = legs.filter((lg) => lg.mode !== 'walking');
  const primaryModes = Array.from(new Set(transitLegs.map((lg) => lg.mode))) as string[];
  if (primaryModes.length === 0) primaryModes.push('walking');
  const totalDur = Math.max(
    1,
    legs.reduce((s, lg) => s + lg.duration_minutes, 0)
  );
  const hasUnavailableLeg = legs.some(
    (lg) =>
      lg.fare_details?.fare_type === 'unavailable' ||
      lg.fare_confidence === 'UNAVAILABLE' ||
      (lg.mode !== 'walking' && (lg.fare_inr == null || (lg.fare_details != null && lg.fare_details.amount_inr == null)))
  );
  const totalFare: number | null = hasUnavailableLeg
    ? null
    : Math.round(legs.reduce((s, lg) => s + (typeof lg.fare_inr === 'number' ? lg.fare_inr : 0), 0) * 10) / 10;
  const totalWalk = legs.reduce((s, lg) => s + (lg.walking_meters || 0), 0);
  const totalDist = legs.reduce((s, lg) => s + (lg.distance_meters || 0), 0);
  const transfers = Math.max(0, transitLegs.length - 1);
  const fareDetails = rollupJourneyFareDetails(legs);

  let env = 'Low Carbon Shared Transit';
  if (primaryModes.length === 1 && primaryModes[0] === 'taxi') {
    env = 'Standard Fossil/Road Vehicle';
  } else if (primaryModes.length === 1 && primaryModes[0] === 'walking') {
    env = 'Zero Emission (Walking)';
  } else if (primaryModes.every((m) => m === 'metro' || m === 'train' || m === 'tram')) {
    env = 'Low Carbon (Electric Rail Transit)';
  }

  return {
    route_id: routeId,
    title,
    summary,
    primary_modes: primaryModes,
    total_duration_minutes: totalDur,
    total_fare_inr: totalFare,
    fare_details: fareDetails,
    fare_confidence: fareDetails.fare_confidence,
    total_walking_meters: totalWalk,
    total_distance_meters: totalDist,
    total_transfers: transfers,
    legs,
    corridor_type: corridorType,
    environmental_impact: env,
    data_confidence: unverified
      ? `ESTIMATED Corridor (Unverified Route #) • Checked ${DATA_VERIFIED_DATE}`
      : `${fareDetails.pricing_source} • Verified ${DATA_VERIFIED_DATE}`,
    _unverified: unverified,
  };
}

function isDetourAccessHub(
  origin: Coordinates,
  dest: Coordinates,
  accessPoint: Coordinates,
  directM: number
): boolean {
  const accessM = haversineMetersCoords(origin.lat, origin.lng, accessPoint.lat, accessPoint.lng);
  if (accessM <= 450) return false;
  const remainingFromHub = haversineMetersCoords(accessPoint.lat, accessPoint.lng, dest.lat, dest.lng);
  // Reject hubs that move significantly away from the destination on short/medium trips
  if (directM < 6000 && remainingFromHub > directM + accessM * 0.35) {
    return true;
  }
  return false;
}

function buildMetroCandidates(origin: PlacePoint, dest: PlacePoint): RawCandidate[] {
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );
  // Only offer walkable Metro station access (<= 1150m); never fabricate unverified feeder autos.
  const maxAccessM = directM < 2200 ? 1000 : 1150;
  const origMetros = findNearestMetroStations(origin.coordinates, maxAccessM, 3);
  const destMetros = findNearestMetroStations(dest.coordinates, maxAccessM, 3);
  if (origMetros.length === 0 || destMetros.length === 0) return [];

  const combos: { score: number; cand: RawCandidate }[] = [];
  const seenPairs = new Set<string>();

  for (const { station: ost, distanceMeters: dmOrig } of origMetros) {
    for (const { station: dst, distanceMeters: dmDest } of destMetros) {
      if (ost.id === dst.id) continue;
      const pk = `${ost.id}|${dst.id}`;
      if (seenPairs.has(pk)) continue;
      seenPairs.add(pk);

      const grouped = findMetroStationPath(ost.id, dst.id);
      if (!grouped) continue;

      const totalMetroM = grouped
        .filter((g): g is Extract<MetroGroupedSeg, { kind: 'ride' }> => g.kind === 'ride')
        .reduce((s, g) => s + g.distance_meters, 0);

      if (dmOrig + dmDest > directM * 0.85 && (dmOrig + dmDest > 1800 || directM < 4500)) continue;
      if (isDetourAccessHub(origin.coordinates, dest.coordinates, { lat: ost.lat, lng: ost.lng }, directM)) continue;
      if (totalMetroM > directM * 2.5 + 2500) continue;

      if (dmOrig > 1150 || dmDest > 1150) continue;

      const legs: TransitLeg[] = [];
      if (dmOrig > 15) {
        const oc = { lat: ost.lat, lng: ost.lng };
        const wMin = Math.max(1, Math.round(dmOrig / 75));
        legs.push(
          makeWalkLeg(
            legs.length,
            origin.name,
            ost.name,
            origin.coordinates,
            oc,
            dmOrig,
            wMin,
            `Walk ${dmOrig}m (${wMin} min) to ${ost.name} (${ost.short_line}).`
          )
        );
      }

      const lineTitles: string[] = [];
      let rideIdx = 0;
      for (const grp of grouped) {
        if (grp.kind === 'ride') {
          rideIdx++;
          const s0 = METRO_DATA.stations[grp.station_ids[0]];
          const s1 = METRO_DATA.stations[grp.station_ids[grp.station_ids.length - 1]];
          const interNames = grp.station_ids
            .slice(1, -1)
            .map((sid) => METRO_DATA.stations[sid].name.replace(' Metro Station', ''));
          const stopCount = grp.station_ids.length - 1;
          const waitMin = Math.min(5, Math.max(2, Math.round(grp.freq * 0.4)));
          const rideDur = grp.duration + (rideIdx === 1 ? waitMin : 2);
          const fd = buildLegFareDetails('metro', grp.distance_meters / 1000, grp.line_id);
          const via =
            interNames.length > 0
              ? ` (via ${interNames.slice(0, 3).join(', ')}${interNames.length > 3 ? '...' : ''})`
              : '';
          lineTitles.push(grp.short_line);
          legs.push({
            leg_id: `metro_ride_${grp.line_id}_${legs.length}`,
            mode: 'metro',
            line_name: grp.line_name,
            route_number: grp.short_line,
            direction: grp.direction,
            stop_count: stopCount,
            operator: 'Metro Railway Kolkata',
            service_category: 'Kolkata Metro Rail',
            from_stop: s0.name,
            to_stop: s1.name,
            from_coordinates: { lat: s0.lat, lng: s0.lng },
            to_coordinates: { lat: s1.lat, lng: s1.lng },
            duration_minutes: rideDur,
            ...resolveLegFare('metro', fd),
            walking_meters: 0,
            distance_meters: grp.distance_meters,
            instructions: `Board ${grp.short_line} at ${s0.name} (${grp.direction}). Ride ${stopCount} stop${
              stopCount !== 1 ? 's' : ''
            }${via} and exit at ${s1.name}.`,
            intermediate_stops: interNames,
            schedule_frequency_min: grp.freq,
            crowd_status: 'Moderate-High',
            status_label: 'VERIFIED',
            geometry: grp.station_ids.map((sid) => [
              METRO_DATA.stations[sid].lat,
              METRO_DATA.stations[sid].lng,
            ]),
          });
        } else {
          const uSt = METRO_DATA.stations[grp.from_id];
          const vSt = METRO_DATA.stations[grp.to_id];
          const sameSys = grp.edge.same_system;
          const ixMode: TransitMode = 'walking';
          const fd = buildLegFareDetails(ixMode, grp.edge.distance_meters / 1000);
          legs.push({
            leg_id: `metro_ix_${legs.length}`,
            mode: ixMode,
            line_name: sameSys
              ? 'Metro Interchange'
              : 'Surface Station Walk (Kavi Subhash Blue Closed)',
            from_stop: uSt.name,
            to_stop: vSt.name,
            from_coordinates: { lat: uSt.lat, lng: uSt.lng },
            to_coordinates: { lat: vSt.lat, lng: vSt.lng },
            duration_minutes: sameSys ? grp.edge.duration : Math.max(16, grp.edge.duration),
            ...resolveLegFare(ixMode, fd),
            walking_meters: grp.edge.walking_meters || grp.edge.distance_meters,
            distance_meters: grp.edge.distance_meters,
            instructions: grp.edge.note,
            intermediate_stops: [],
            schedule_frequency_min: 2,
            crowd_status: 'Moderate',
            status_label: sameSys ? 'VERIFIED' : 'ESTIMATED',
            geometry: [
              [uSt.lat, uSt.lng],
              [vSt.lat, vSt.lng],
            ],
          });
        }
      }

      if (dmDest > 15) {
        const dc = { lat: dst.lat, lng: dst.lng };
        const wMin = Math.max(1, Math.round(dmDest / 75));
        legs.push(
          makeWalkLeg(
            legs.length,
            dst.name,
            dest.name,
            dc,
            dest.coordinates,
            dmDest,
            wMin,
            `Exit ${dst.name} and walk ${dmDest}m (${wMin} min) to ${dest.name}.`
          )
        );
      }

      const cand = finalizeCandidate(
        `metro_${ost.id}_${dst.id}`,
        `Kolkata Metro (${lineTitles.join(' → ')})`,
        'Kolkata Metro Network',
        legs,
        false,
        `${ost.name} → ${dst.name} via ${lineTitles.join(' → ')}`
      );
      combos.push({
        score: cand.total_duration_minutes + cand.total_transfers * 5 + cand.total_walking_meters / 200,
        cand,
      });
    }
  }

  combos.sort((a, b) => a.score - b.score);
  if (combos.length === 0) return [];
  const selected = [combos[0].cand];
  const firstTitle = combos[0].cand.title;
  for (const c of combos.slice(1)) {
    if (
      c.cand.title !== firstTitle &&
      Math.abs(c.cand.total_duration_minutes - selected[0].total_duration_minutes) <= 12
    ) {
      selected.push(c.cand);
      break;
    }
  }
  return selected;
}

function estimateBusDuration(distM: number, freqMin: number, isAc: boolean): number {
  const speedKmh = isAc ? 18.0 : 14.5;
  const waitMin = Math.min(7, Math.max(3, Math.round(freqMin * 0.45)));
  return Math.max(5, Math.round((distM / 1000 / speedKmh) * 60 + waitMin));
}

function buildVerifiedBusCandidates(origin: PlacePoint, dest: PlacePoint): RawCandidate[] {
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );
  if (directM < 250) return [];

  const origStops = findNearestBusStops(origin.coordinates, 900, 14);
  const destStops = findNearestBusStops(dest.coordinates, 900, 14);
  if (origStops.length === 0 || destStops.length === 0) return [];

  const origMap = new Map(origStops.map((x) => [x.stop.id, x]));
  const destMap = new Map(destStops.map((x) => [x.stop.id, x]));

  const directMatches: { metric: number; cand: RawCandidate }[] = [];

  for (const rt of BUS_DATA.routes) {
    if (!isRouteVerifiedAndActive(rt)) continue;
    const sids = rt.stop_ids;
    const oIndices: [number, number][] = [];
    const dIndices: [number, number][] = [];
    sids.forEach((sid, idx) => {
      const mo = origMap.get(sid);
      if (mo) oIndices.push([idx, mo.distanceMeters]);
      const md = destMap.get(sid);
      if (md) dIndices.push([idx, md.distanceMeters]);
    });
    if (oIndices.length === 0 || dIndices.length === 0) continue;

    let bestPair: [number, number, number, number] | null = null;
    let bestCost = 1e9;
    for (const [i, wo] of oIndices) {
      for (const [j, wd] of dIndices) {
        if (j <= i) continue;
        const cost = (wo + wd) * 1.4 + (j - i) * 45;
        if (cost < bestCost) {
          bestCost = cost;
          bestPair = [i, j, wo, wd];
        }
      }
    }
    if (!bestPair) continue;

    const [i, j, walkO, walkD] = bestPair;
    const segIds = sids.slice(i, j + 1);
    let segDistM = 0;
    for (let k = 0; k < segIds.length - 1; k++) {
      const sa = BUS_DATA.stops[segIds[k]];
      const sb = BUS_DATA.stops[segIds[k + 1]];
      segDistM += Math.round(haversineMetersCoords(sa.lat, sa.lng, sb.lat, sb.lng) * 1.15);
    }
    if (segDistM < 300 || segDistM > directM * 2.5 + 2000) continue;

    const boardSt = BUS_DATA.stops[segIds[0]];
    const alightSt = BUS_DATA.stops[segIds[segIds.length - 1]];
    const interNames = segIds.slice(1, -1).map((sid) => BUS_DATA.stops[sid].name);
    const isAc = rt.fare_rule === 'wb_ac_bus';
    const busDur = estimateBusDuration(segDistM, rt.frequency_min, isAc);
    const fd = buildLegFareDetails('bus', segDistM / 1000, '', rt.fare_rule);

    const legs: TransitLeg[] = [];
    if (walkO > 15) {
      const wMin = Math.max(1, Math.round(walkO / 75));
      legs.push(
        makeWalkLeg(
          0,
          origin.name,
          boardSt.name,
          origin.coordinates,
          { lat: boardSt.lat, lng: boardSt.lng },
          walkO,
          wMin,
          `Walk ${walkO}m (${wMin} min) to ${boardSt.name} Bus Stop.`
        )
      );
    }

    const viaTxt =
      interNames.length > 0
        ? ` via ${interNames.slice(0, 3).join(', ')}${interNames.length > 3 ? '...' : ''}`
        : '';

    legs.push({
      leg_id: `bus_direct_${rt.id}`,
      mode: 'bus',
      line_name: `Route ${rt.route_number} • ${rt.service_type}`,
      route_number: rt.route_number,
      direction: rt.direction,
      stop_count: segIds.length - 1,
      operator: rt.operator,
      service_category: rt.service_type,
      boarding_stop_distance_m: walkO,
      alighting_stop_distance_m: walkD,
      from_stop: boardSt.name,
      to_stop: alightSt.name,
      from_coordinates: { lat: boardSt.lat, lng: boardSt.lng },
      to_coordinates: { lat: alightSt.lat, lng: alightSt.lng },
      duration_minutes: busDur,
      ...resolveLegFare('bus', fd),
      walking_meters: 0,
      distance_meters: segDistM,
      instructions: `Board Bus ${rt.route_number} (${rt.direction}) at ${boardSt.name}. Ride ${
        segIds.length - 1
      } stops${viaTxt} and get down at ${alightSt.name}.`,
      intermediate_stops: interNames,
      schedule_frequency_min: rt.frequency_min,
      crowd_status: isAc ? 'Moderate' : 'High',
      status_label: 'VERIFIED',
      geometry: segIds.map((sid) => [BUS_DATA.stops[sid].lat, BUS_DATA.stops[sid].lng]),
    });

    if (walkD > 15) {
      const wMin = Math.max(1, Math.round(walkD / 75));
      legs.push(
        makeWalkLeg(
          legs.length,
          alightSt.name,
          dest.name,
          { lat: alightSt.lat, lng: alightSt.lng },
          dest.coordinates,
          walkD,
          wMin,
          `Get down at ${alightSt.name} and walk ${walkD}m (${wMin} min) to ${dest.name}.`
        )
      );
    }

    const cand = finalizeCandidate(
      `bus_direct_${rt.id}`,
      `Bus ${rt.route_number} (${boardSt.name} → ${alightSt.name})`,
      rt.service_type,
      legs,
      false,
      `Direct Bus ${rt.route_number} (${rt.variant})`
    );
    directMatches.push({
      metric:
        legs.reduce((s, lg) => s + lg.duration_minutes, 0) +
        (walkO + walkD) / 140 +
        (isAc ? 4 : 0),
      cand,
    });
  }

  directMatches.sort((a, b) => a.metric - b.metric);
  const selected: RawCandidate[] = [];
  const seenRnums = new Set<string>();
  let pickedAc = false;
  let pickedNonAc = false;
  for (const item of directMatches) {
    const rnum = item.cand.legs.find((lg) => lg.mode === 'bus')?.route_number || '';
    if (seenRnums.has(rnum)) continue;
    const isAc = item.cand.corridor_type.includes('AC');
    if (selected.length === 0) {
      selected.push(item.cand);
      seenRnums.add(rnum);
      pickedAc = pickedAc || isAc;
      pickedNonAc = pickedNonAc || !isAc;
    } else if (
      selected.length === 1 &&
      ((!pickedAc && isAc) || (!pickedNonAc && !isAc) || directMatches.length >= 2)
    ) {
      selected.push(item.cand);
      seenRnums.add(rnum);
    }
    if (selected.length >= 2) break;
  }

  if (selected.length < 2 && directM > 1800) {
    const oneXfer = findOneTransferBusCandidate(
      origin,
      dest,
      origStops.slice(0, 6),
      destStops.slice(0, 6),
      directM
    );
    if (oneXfer) selected.push(oneXfer);
  }

  return selected;
}

function findOneTransferBusCandidate(
  origin: PlacePoint,
  dest: PlacePoint,
  origStops: { stop: BusStopEntry; distanceMeters: number }[],
  destStops: { stop: BusStopEntry; distanceMeters: number }[],
  directM: number
): RawCandidate | null {
  const reach1 = new Map<string, [number, number, string, number, number]>();
  for (const { stop: sO, distanceMeters: walkO } of origStops) {
    for (const [ridx1, iOrig] of STOP_TO_BUS_ROUTES.get(sO.id) || []) {
      const sids1 = BUS_DATA.routes[ridx1].stop_ids;
      for (let iX = iOrig + 1; iX < sids1.length; iX++) {
        const xid = sids1[iX];
        const prev = reach1.get(xid);
        const cost = walkO + (iX - iOrig) * 100;
        if (!prev || cost < prev[4] + (prev[3] - prev[1]) * 100) {
          reach1.set(xid, [ridx1, iOrig, sO.id, iX, walkO]);
        }
      }
    }
  }

  let best: [number, number, number, string, number, number, number, number, string, number, string] | null =
    null;
  let bestCost = 1e9;

  for (const { stop: sD, distanceMeters: walkD } of destStops) {
    for (const [ridx2, iDest] of STOP_TO_BUS_ROUTES.get(sD.id) || []) {
      const sids2 = BUS_DATA.routes[ridx2].stop_ids;
      for (let iX2 = 0; iX2 < iDest; iX2++) {
        const xid = sids2[iX2];
        const r1 = reach1.get(xid);
        if (!r1) continue;
        const [ridx1, iOrig, oid, iX1, walkO] = r1;
        if (
          ridx1 === ridx2 ||
          BUS_DATA.routes[ridx1].route_number === BUS_DATA.routes[ridx2].route_number
        ) {
          continue;
        }
        const cost = walkO + walkD + (iX1 - iOrig + (iDest - iX2)) * 280;
        if (cost < bestCost) {
          bestCost = cost;
          best = [ridx1, iOrig, iX1, oid, walkO, ridx2, iX2, iDest, sD.id, walkD, xid];
        }
      }
    }
  }

  if (!best) return null;
  const [ridx1, iOrig, iX1, oid, walkO, ridx2, iX2, iDest, did, walkD, xid] = best;
  const rt1 = BUS_DATA.routes[ridx1];
  const rt2 = BUS_DATA.routes[ridx2];
  const seg1 = rt1.stop_ids.slice(iOrig, iX1 + 1);
  const seg2 = rt2.stop_ids.slice(iX2, iDest + 1);

  const calcSegDist = (seg: string[]) => {
    let tot = 0;
    for (let k = 0; k < seg.length - 1; k++) {
      const sa = BUS_DATA.stops[seg[k]];
      const sb = BUS_DATA.stops[seg[k + 1]];
      tot += Math.round(haversineMetersCoords(sa.lat, sa.lng, sb.lat, sb.lng) * 1.15);
    }
    return Math.max(400, tot);
  };

  const d1 = calcSegDist(seg1);
  const d2 = calcSegDist(seg2);
  if (d1 + d2 > directM * 2.5 + 3000) return null;

  const sOrig = BUS_DATA.stops[oid];
  const sXfer = BUS_DATA.stops[xid];
  const sDest = BUS_DATA.stops[did];

  const legs: TransitLeg[] = [];
  if (walkO > 15) {
    legs.push(
      makeWalkLeg(
        0,
        origin.name,
        sOrig.name,
        origin.coordinates,
        { lat: sOrig.lat, lng: sOrig.lng },
        walkO,
        Math.max(1, Math.round(walkO / 75)),
        `Walk ${walkO}m to ${sOrig.name} Bus Stop.`
      )
    );
  }

  const fd1 = buildLegFareDetails('bus', d1 / 1000, '', rt1.fare_rule);
  legs.push({
    leg_id: `bus_xfer1_${rt1.id}`,
    mode: 'bus',
    line_name: `Route ${rt1.route_number} • ${rt1.service_type}`,
    route_number: rt1.route_number,
    direction: rt1.direction,
    stop_count: seg1.length - 1,
    operator: rt1.operator,
    service_category: rt1.service_type,
    from_stop: sOrig.name,
    to_stop: sXfer.name,
    from_coordinates: { lat: sOrig.lat, lng: sOrig.lng },
    to_coordinates: { lat: sXfer.lat, lng: sXfer.lng },
    duration_minutes: estimateBusDuration(d1, rt1.frequency_min, rt1.fare_rule === 'wb_ac_bus'),
    ...resolveLegFare('bus', fd1),
    walking_meters: 0,
    distance_meters: d1,
    instructions: `Board Bus ${rt1.route_number} (${rt1.direction}) at ${sOrig.name} for ${
      seg1.length - 1
    } stops; alight at interchange ${sXfer.name}.`,
    intermediate_stops: seg1.slice(1, -1).map((s) => BUS_DATA.stops[s].name),
    schedule_frequency_min: rt1.frequency_min,
    crowd_status: 'Moderate-High',
    status_label: 'VERIFIED',
    geometry: seg1.map((s) => [BUS_DATA.stops[s].lat, BUS_DATA.stops[s].lng]),
  });

  const fd2 = buildLegFareDetails('bus', d2 / 1000, '', rt2.fare_rule);
  legs.push({
    leg_id: `bus_xfer2_${rt2.id}`,
    mode: 'bus',
    line_name: `Route ${rt2.route_number} • ${rt2.service_type}`,
    route_number: rt2.route_number,
    direction: rt2.direction,
    stop_count: seg2.length - 1,
    operator: rt2.operator,
    service_category: rt2.service_type,
    from_stop: sXfer.name,
    to_stop: sDest.name,
    from_coordinates: { lat: sXfer.lat, lng: sXfer.lng },
    to_coordinates: { lat: sDest.lat, lng: sDest.lng },
    duration_minutes: estimateBusDuration(d2, rt2.frequency_min, rt2.fare_rule === 'wb_ac_bus'),
    ...resolveLegFare('bus', fd2),
    walking_meters: 0,
    distance_meters: d2,
    instructions: `Transfer at ${sXfer.name} to Bus ${rt2.route_number} (${rt2.direction}) for ${
      seg2.length - 1
    } stops; alight at ${sDest.name}.`,
    intermediate_stops: seg2.slice(1, -1).map((s) => BUS_DATA.stops[s].name),
    schedule_frequency_min: rt2.frequency_min,
    crowd_status: 'Moderate-High',
    status_label: 'VERIFIED',
    geometry: seg2.map((s) => [BUS_DATA.stops[s].lat, BUS_DATA.stops[s].lng]),
  });

  if (walkD > 15) {
    legs.push(
      makeWalkLeg(
        legs.length,
        sDest.name,
        dest.name,
        { lat: sDest.lat, lng: sDest.lng },
        dest.coordinates,
        walkD,
        Math.max(1, Math.round(walkD / 75)),
        `Walk ${walkD}m from ${sDest.name} Bus Stop to ${dest.name}.`
      )
    );
  }

  return finalizeCandidate(
    `bus_1xfer_${rt1.route_number}_${rt2.route_number}`,
    `Bus ${rt1.route_number} → ${rt2.route_number} (via ${sXfer.name})`,
    '2-Bus Transfer Corridor',
    legs,
    false,
    `${sOrig.name} → ${sXfer.name} → ${sDest.name}`
  );
}

function buildSpecialBackboneCandidates(origin: PlacePoint, dest: PlacePoint): RawCandidate[] {
  // Build backbone graph for Ferry, Suburban Rail, Heritage Tram, and Feeder+Hub trips
  const hubMap = new Map(VERIFIED_HUBS.map((h) => [h.id, h]));
  interface BBEdge {
    to: string;
    line_id: string;
    line_name: string;
    mode: TransitMode;
    duration: number;
    walking_meters: number;
    distance_meters: number;
    freq: number;
    crowd: string;
    desc?: string;
  }
  const adj = new Map<string, BBEdge[]>();
  for (const h of VERIFIED_HUBS) adj.set(h.id, []);

  for (const [lid, line] of Object.entries(NETWORK.lines)) {
    // Exclude unverified/inactive corridors and summary bus/auto shortcuts;
    // bus and shared-auto matching is governed exclusively by verified datasets.
    if (
      (line.verification_status && line.verification_status !== 'VERIFIED') ||
      (line.service_status && line.service_status !== 'ACTIVE') ||
      line.mode === 'bus' ||
      line.mode === 'auto'
    ) {
      continue;
    }
    for (let i = 0; i < line.stops.length - 1; i++) {
      const u = hubMap.get(line.stops[i]);
      const v = hubMap.get(line.stops[i + 1]);
      if (!u || !v) continue;
      const distM = Math.round(
        haversineMetersCoords(u.coordinates.lat, u.coordinates.lng, v.coordinates.lat, v.coordinates.lng)
      );
      const segMin =
        line.mode === 'metro'
          ? Math.max(2, Math.round((distM / 1000 / 34) * 60 + 0.5))
          : line.mode === 'ferry'
          ? Math.max(6, Math.round(distM / 240))
          : line.mode === 'train'
          ? Math.max(4, Math.round(distM / 480))
          : Math.max(line.avg_segment_min || 6, Math.round((distM / 1000 / 16) * 60));

      adj.get(u.id)?.push({
        to: v.id,
        line_id: lid,
        line_name: line.name,
        mode: line.mode,
        duration: segMin,
        walking_meters: 0,
        distance_meters: distM,
        freq: line.frequency_min,
        crowd: line.crowd_status,
      });
      adj.get(v.id)?.push({
        to: u.id,
        line_id: lid,
        line_name: line.name,
        mode: line.mode,
        duration: segMin,
        walking_meters: 0,
        distance_meters: distM,
        freq: line.frequency_min,
        crowd: line.crowd_status,
      });
    }
  }

  for (const w of NETWORK.walking_links) {
    if (!hubMap.has(w.from) || !hubMap.has(w.to)) continue;
    for (const [a, b] of [
      [w.from, w.to],
      [w.to, w.from],
    ]) {
      adj.get(a)?.push({
        to: b,
        line_id: 'walk_link',
        line_name: 'Pedestrian Interchange Walk',
        mode: 'walking',
        duration: w.duration_min,
        walking_meters: w.walking_meters,
        distance_meters: w.walking_meters,
        freq: 1,
        crowd: 'Low',
        desc: w.description,
      });
    }
  }

  const nearHubs = (c: Coordinates) =>
    VERIFIED_HUBS.map((h) => ({
      hub: h,
      dm: Math.round(haversineMetersCoords(c.lat, c.lng, h.coordinates.lat, h.coordinates.lng)),
    }))
      .sort((a, b) => a.dm - b.dm)
      .slice(0, 3);

  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );
  const origHubs = nearHubs(origin.coordinates);
  const destHubs = nearHubs(dest.coordinates);
  const results: RawCandidate[] = [];
  const seenSig = new Set<string>();

  const variants: { label: string; penalty: Set<TransitMode> }[] = [
    { label: 'Ferry_Rail', penalty: new Set<TransitMode>(['bus', 'auto', 'tram']) },
    { label: 'Suburban_Auto', penalty: new Set<TransitMode>(['metro', 'ferry', 'tram']) },
    { label: 'Tram_Rail', penalty: new Set<TransitMode>(['metro', 'auto']) },
  ];

  for (const variant of variants) {
    let foundVariant = false;
    for (const { hub: oh, dm: dmO } of origHubs) {
      if (dmO > 2500 || foundVariant) continue;
      if (isDetourAccessHub(origin.coordinates, dest.coordinates, oh.coordinates, directM)) continue;
      for (const { hub: dh, dm: dmD } of destHubs) {
        if (dmD > 2500 || oh.id === dh.id) continue;
        if (isDetourAccessHub(dest.coordinates, origin.coordinates, dh.coordinates, directM)) continue;
        if (dmO + dmD > directM * 0.9 && directM < 5000) continue;

        const dist: Record<string, number> = { [oh.id]: 0 };
        const prev: Record<string, { u: string; e: BBEdge }> = {};
        const pq: [number, string][] = [[0, oh.id]];
        const vis = new Set<string>();

        while (pq.length > 0) {
          pq.sort((a, b) => a[0] - b[0]);
          const [d, u] = pq.shift()!;
          if (u === dh.id) break;
          if (vis.has(u)) continue;
          vis.add(u);
          for (const e of adj.get(u) || []) {
            let w = e.duration;
            if (variant.penalty.has(e.mode)) w += 65;
            if (e.mode === 'walking') w += e.walking_meters / 250;
            if (d + w < (dist[e.to] ?? 1e9)) {
              dist[e.to] = d + w;
              prev[e.to] = { u, e };
              pq.push([d + w, e.to]);
            }
          }
        }
        if (!prev[dh.id]) continue;

        const path: { u: string; v: string; e: BBEdge }[] = [];
        let cur = dh.id;
        while (cur !== oh.id) {
          const p = prev[cur];
          path.push({ u: p.u, v: cur, e: p.e });
          cur = p.u;
        }
        path.reverse();

        // Compress path
        interface TempLeg {
          _line_id: string;
          leg: TransitLeg;
        }
        const core: TempLeg[] = [];
        path.forEach(({ u, v, e }, idx) => {
          const hu = hubMap.get(u)!;
          const hv = hubMap.get(v)!;
          const prevCore = core[core.length - 1];
          if (prevCore && prevCore._line_id === e.line_id && e.mode !== 'walking') {
            prevCore.leg.to_stop = hv.name;
            prevCore.leg.to_coordinates = { lat: hv.coordinates.lat, lng: hv.coordinates.lng };
            prevCore.leg.duration_minutes += e.duration;
            prevCore.leg.distance_meters = (prevCore.leg.distance_meters || 0) + e.distance_meters;
            prevCore.leg.intermediate_stops.push(hu.name);
            prevCore.leg.geometry?.push([hv.coordinates.lat, hv.coordinates.lng]);
          } else {
            core.push({
              _line_id: e.line_id,
              leg: {
                leg_id: `bb_${idx}_${e.line_id}`,
                mode: e.mode,
                line_name: e.line_name,
                from_stop: hu.name,
                to_stop: hv.name,
                from_coordinates: { lat: hu.coordinates.lat, lng: hu.coordinates.lng },
                to_coordinates: { lat: hv.coordinates.lat, lng: hv.coordinates.lng },
                duration_minutes: e.duration,
                fare_inr: e.mode === 'walking' ? 0 : null,
                walking_meters: e.walking_meters,
                distance_meters: e.distance_meters,
                instructions: e.desc || `Take ${e.line_name} from ${hu.name} to ${hv.name}.`,
                intermediate_stops: [],
                schedule_frequency_min: e.freq,
                crowd_status: e.crowd,
                status_label: e.mode === 'bus' || e.mode === 'auto' ? 'ESTIMATED' : 'VERIFIED',
                geometry: [
                  [hu.coordinates.lat, hu.coordinates.lng],
                  [hv.coordinates.lat, hv.coordinates.lng],
                ],
              },
            });
          }
        });

        const coreLegs = core.map(({ _line_id, leg }) => {
          const fd = buildLegFareDetails(leg.mode, (leg.distance_meters || 0) / 1000, _line_id);
          const resolved = resolveLegFare(leg.mode, fd);
          leg.fare_inr = resolved.fare_inr;
          leg.fare_details = resolved.fare_details;
          leg.fare_confidence = resolved.fare_confidence;
          if (leg.mode !== 'walking') {
            const waitM = Math.min(5, Math.max(2, Math.round(leg.schedule_frequency_min * 0.4)));
            leg.duration_minutes += waitM;
            const stopsN = leg.intermediate_stops.length + 1;
            leg.stop_count = stopsN;
            const via = leg.intermediate_stops.length
              ? ` via ${leg.intermediate_stops.slice(0, 3).join(', ')}`
              : '';
            leg.instructions = `Board ${leg.line_name} at ${leg.from_stop}. Travel ${stopsN} stop${
              stopsN !== 1 ? 's' : ''
            }${via} to ${leg.to_stop}.`;
          }
          return leg;
        });

        const modesUsed = coreLegs.filter((l) => l.mode !== 'walking').map((l) => l.mode);
        if (modesUsed.length === 0 || modesUsed.every((m) => m === 'metro') || modesUsed.every((m) => m === 'bus')) {
          continue;
        }

        const legs: TransitLeg[] = [];
        if (dmO > 1150 || dmD > 1150) continue;
        if (dmO > 15) {
          legs.push(
            makeWalkLeg(
              0,
              origin.name,
              oh.name,
              origin.coordinates,
              oh.coordinates,
              dmO,
              Math.max(1, Math.round(dmO / 75)),
              `Walk ${dmO}m to ${oh.name}.`
            )
          );
        }

        legs.push(...coreLegs);

        if (dmD > 15) {
          legs.push(
            makeWalkLeg(
              legs.length,
              dh.name,
              dest.name,
              dh.coordinates,
              dest.coordinates,
              dmD,
              Math.max(1, Math.round(dmD / 75)),
              `Walk ${dmD}m from ${dh.name} to ${dest.name}.`
            )
          );
        }

        const sig = legs
          .filter((l) => l.mode !== 'walking')
          .map((l) => l.line_name)
          .join('|');
        const totalLegDistM = legs.reduce((s, lg) => s + (lg.distance_meters || 0), 0);
        if (totalLegDistM > directM * 1.85 + 1400) continue;
        if (!seenSig.has(sig)) {
          seenSig.add(sig);
          const uniqueModes = Array.from(
            new Set(modesUsed.map((m) => m.charAt(0).toUpperCase() + m.slice(1)))
          );
          results.push(
            finalizeCandidate(
              `bb_${variant.label}_${oh.id}_${dh.id}`,
              `Multimodal (${uniqueModes.join(' + ')})`,
              'Multimodal Transit',
              legs,
              false,
              `${origin.name} → ${dest.name} via ${uniqueModes.join(' + ')}`
            )
          );
          foundVariant = true;
          break;
        }
      }
    }
  }
  return results;
}

function buildDirectSurfaceFallbacks(
  origin: PlacePoint,
  dest: PlacePoint,
  hasVerifiedBus: boolean
): RawCandidate[] {
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );
  const roadM = Math.max(350, Math.round(directM * 1.32));
  const results: RawCandidate[] = [];

  const taxiKm = roadM / 1000;
  const taxiDur = Math.max(7, Math.round((taxiKm / 20.5) * 60 + 4));
  const tFare = buildLegFareDetails('taxi', taxiKm);
  results.push(
    finalizeCandidate(
      `direct_taxi_${origin.id}_${dest.id}`,
      'Direct Yellow Metered Taxi / Cab',
      'Door-to-Door Road Cab',
      [
        {
          leg_id: 'taxi_direct_0',
          mode: 'taxi',
          line_name: 'Kolkata Metered Yellow Taxi / App Cab',
          from_stop: origin.name,
          to_stop: dest.name,
          from_coordinates: origin.coordinates,
          to_coordinates: dest.coordinates,
          duration_minutes: taxiDur,
          ...resolveLegFare('taxi', tFare),
          walking_meters: 0,
          distance_meters: roadM,
          instructions: `Take a metered yellow taxi or cab directly from ${origin.name} to ${
            dest.name
          } (~${taxiKm.toFixed(1)} km via road; ₹30 first 2 km + ₹15/km calculated tariff).`,
          intermediate_stops: [],
          schedule_frequency_min: 2,
          crowd_status: 'Private',
          status_label: 'ESTIMATED',
          geometry: [
            [origin.coordinates.lat, origin.coordinates.lng],
            [dest.coordinates.lat, dest.coordinates.lng],
          ],
          service_category: 'Metered Yellow Taxi',
        },
      ],
      false,
      `Door-to-door taxi (${taxiKm.toFixed(1)} km)`
    )
  );

  // Never synthesize unverified fallback buses or proximity-guessed shared-auto corridors.
  // Verified shared-auto candidates come strictly from matchVerifiedAutoCorridors().

  const crossesHooghly =
    (origin.coordinates.lng < 88.344) !== (dest.coordinates.lng < 88.344);

  const walkBaseM = crossesHooghly
    ? haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, 22.5851, 88.3468) +
      haversineMetersCoords(22.5851, 88.3468, dest.coordinates.lat, dest.coordinates.lng)
    : directM;

  if (walkBaseM <= 7000) {
    const walkM = Math.max(60, Math.round(walkBaseM * 1.15));
    const walkDur = Math.max(2, Math.round(walkM / 75));
    results.push(
      finalizeCandidate(
        `direct_walk_${origin.id}_${dest.id}`,
        `Direct Pedestrian Walk${crossesHooghly ? ' (via Howrah Bridge)' : ''}`,
        'Zero-Cost Pedestrian Route',
        [
          makeWalkLeg(
            0,
            origin.name,
            dest.name,
            origin.coordinates,
            dest.coordinates,
            walkM,
            walkDur,
            `Walk directly (${(walkM / 1000).toFixed(1)} km${
              crossesHooghly ? ' via Howrah Bridge' : ''
            }, ~${walkDur} min) from ${origin.name} to ${dest.name}.`
          ),
        ],
        false,
        `${walkM}m pedestrian walk`
      )
    );
  }

  return results;
}

const PREFERENCE_WEIGHTS: Record<
  string,
  { duration: number; cost: number; walking: number; transfers: number }
> = {
  Fastest: { duration: 0.52, cost: 0.14, walking: 0.14, transfers: 0.2 },
  Cheapest: { duration: 0.14, cost: 0.52, walking: 0.14, transfers: 0.2 },
  'Least Walking': { duration: 0.15, cost: 0.15, walking: 0.5, transfers: 0.2 },
  'Fewest Transfers': { duration: 0.2, cost: 0.15, walking: 0.15, transfers: 0.5 },
  'Best Overall': { duration: 0.34, cost: 0.24, walking: 0.18, transfers: 0.24 },
};

export function scoreAndRankOptions(
  rawJourneys: RawCandidate[],
  preference: string
): { options: JourneyOption[]; executiveExplanation: string } {
  if (rawJourneys.length === 0) {
    return {
      options: [],
      executiveExplanation: 'No multimodal paths discovered between the selected locations.',
    };
  }
  const weights = PREFERENCE_WEIGHTS[preference] || PREFERENCE_WEIGHTS['Best Overall'];
  const maxDur = Math.max(...rawJourneys.map((j) => j.total_duration_minutes), 15);
  const knownCosts = rawJourneys
    .filter((j) => j.fare_details?.fare_type !== 'unavailable' && typeof j.total_fare_inr === 'number')
    .map((j) => j.total_fare_inr as number);
  const maxCost = Math.max(...knownCosts, 30);
  const maxWalk = Math.max(...rawJourneys.map((j) => j.total_walking_meters), 1200);
  const maxTrans = Math.max(...rawJourneys.map((j) => j.total_transfers), 2);

  const fareSortNum = (j: { total_fare_inr: number | null; fare_details?: FareDetails }): number =>
    j.fare_details?.fare_type === 'unavailable' || j.total_fare_inr == null
      ? Number.POSITIVE_INFINITY
      : j.total_fare_inr;

  const scored = rawJourneys.map((j) => {
    const fareUnavailable = j.fare_details?.fare_type === 'unavailable' || j.total_fare_inr == null;
    const durNorm = 100 - (j.total_duration_minutes / maxDur) * 75;
    const costNorm = fareUnavailable ? 65 : 100 - ((j.total_fare_inr as number) / maxCost) * 78;
    const walkNorm = 100 - (j.total_walking_meters / maxWalk) * 65;
    const transNorm = Math.max(0, 100 - (j.total_transfers / maxTrans) * 70);

    let score =
      weights.duration * durNorm +
      weights.cost * costNorm +
      weights.walking * walkNorm +
      weights.transfers * transNorm;

    if (preference === 'Best Overall') {
      if (j.primary_modes.includes('metro')) {
        score += (j.total_distance_meters ?? 0) >= 3800 ? 9 : 2;
      } else if (j.primary_modes.includes('ferry')) {
        score += 5;
      } else if (j.primary_modes.includes('taxi')) {
        score -= 10;
      }
      if (j.total_transfers === 0 && !j._unverified && j.primary_modes[0] !== 'taxi') {
        score += 4;
      }
      if (j._unverified) score -= 14;
    } else if (j._unverified) {
      score -= 8;
    }

    const clamped = Math.round(Math.min(99.5, Math.max(5.0, score)) * 10) / 10;
    return { ...j, jis_score: clamped };
  });

  if (preference === 'Fastest') {
    scored.sort(
      (a, b) =>
        a.total_duration_minutes - b.total_duration_minutes ||
        b.jis_score - a.jis_score ||
        fareSortNum(a) - fareSortNum(b)
    );
  } else if (preference === 'Cheapest') {
    scored.sort(
      (a, b) =>
        Number(a.fare_details?.fare_type === 'unavailable' || a.total_fare_inr == null) - Number(b.fare_details?.fare_type === 'unavailable' || b.total_fare_inr == null) ||
        fareSortNum(a) - fareSortNum(b) ||
        a.total_duration_minutes - b.total_duration_minutes ||
        b.jis_score - a.jis_score
    );
  } else if (preference === 'Least Walking') {
    scored.sort(
      (a, b) =>
        a.total_walking_meters - b.total_walking_meters ||
        b.jis_score - a.jis_score ||
        a.total_duration_minutes - b.total_duration_minutes
    );
  } else if (preference === 'Fewest Transfers') {
    scored.sort(
      (a, b) =>
        a.total_transfers - b.total_transfers ||
        b.jis_score - a.jis_score ||
        a.total_duration_minutes - b.total_duration_minutes
    );
  } else {
    scored.sort(
      (a, b) =>
        b.jis_score - a.jis_score ||
        a.total_duration_minutes - b.total_duration_minutes ||
        fareSortNum(a) - fareSortNum(b)
    );
  }

  const minDur = Math.min(...scored.map((r) => r.total_duration_minutes));
  const knownFares = scored
    .filter((r) => r.fare_details?.fare_type !== 'unavailable' && typeof r.total_fare_inr === 'number')
    .map((r) => r.total_fare_inr as number);
  const minFare = knownFares.length > 0 ? Math.min(...knownFares) : null;
  const minWalk = Math.min(...scored.map((r) => r.total_walking_meters));

  const options: JourneyOption[] = scored.map((r, idx) => {
    const rank = idx + 1;
    const isFareUnavail = r.fare_details?.fare_type === 'unavailable' || r.total_fare_inr == null;
    const advs: string[] = [];
    if (r.total_duration_minutes === minDur) advs.push(`Fastest option (${minDur} min)`);
    if (!isFareUnavail && minFare !== null && r.total_fare_inr === minFare) advs.push(`Lowest fare (₹${minFare})`);
    if (r.total_walking_meters <= minWalk + 50) advs.push('Minimal walking distance');
    if (r.total_transfers === 0) advs.push('Direct single-vehicle trip');
    if (r.primary_modes.includes('metro')) advs.push('Grade-separated Metro avoids surface road congestion');
    else if (r.primary_modes.includes('ferry')) advs.push('Scenic traffic-free Hooghly river crossing');
    if (advs.length === 0) advs.push('Balanced cost and travel speed');

    const disadvs: string[] = [];
    if (r.total_walking_meters > 750) disadvs.push(`Includes ${r.total_walking_meters}m total walk`);
    if (r.total_transfers >= 2) disadvs.push(`Requires ${r.total_transfers} vehicle transfers`);
    if (!isFareUnavail && minFare !== null && typeof r.total_fare_inr === 'number' && r.total_fare_inr > minFare * 2.5 && r.total_fare_inr > 60) {
      disadvs.push('Higher out-of-pocket fare');
    }
    if (isFareUnavail) disadvs.push('Official/union fare currently unavailable');
    if (r._unverified) disadvs.push('Route number not verified in bus DB');
    if (disadvs.length === 0) disadvs.push('Standard Kolkata peak-hour headway applies');

    const sacParts: string[] = [];
    if (r.total_duration_minutes > minDur + 4) {
      sacParts.push(`+${r.total_duration_minutes - minDur} min slower than fastest`);
    }
    if (!isFareUnavail && minFare !== null && typeof r.total_fare_inr === 'number' && r.total_fare_inr > minFare) {
      sacParts.push(`+₹${Math.round(r.total_fare_inr - minFare)} vs cheapest`);
    }
    if (r.total_walking_meters > minWalk + 100) {
      sacParts.push(`+${r.total_walking_meters - minWalk}m extra walk`);
    }
    const sacText =
      sacParts.length > 0
        ? sacParts.join(' • ')
        : 'Optimal trade-off across speed, cost, and reliability';

    const fareLabel = isFareUnavail ? 'Unavailable' : r.fare_details?.fare_type === 'official' ? 'Official' : 'Estimated';
    const fareSummaryTxt = isFareUnavail || r.total_fare_inr == null ? 'Fare Unavailable' : `₹${Math.round(r.total_fare_inr)} (${fareLabel})`;
    const { _unverified, ...cleanOpt } = r;
    const normalizedLegs = cleanOpt.legs.map((lg) => {
      const legUnavail =
        lg.mode !== 'walking' &&
        (lg.fare_details?.fare_type === 'unavailable' || lg.fare_confidence === 'UNAVAILABLE' || lg.fare_inr == null);
      if (!legUnavail) return lg;
      return {
        ...lg,
        fare_inr: null,
        fare_confidence: 'UNAVAILABLE' as const,
        fare_details: {
          ...(lg.fare_details || {
            pricing_source: 'Fare Unavailable',
            fare_conditions: 'Confirm locally at stand.',
            last_updated: DATA_VERIFIED_DATE,
          }),
          amount_inr: null,
          fare_min_inr: null,
          fare_max_inr: null,
          fare_type: 'unavailable' as const,
          fare_confidence: 'UNAVAILABLE' as const,
          display_label: 'Fare Unavailable',
        },
      };
    });
    const normalizedFareDetails = isFareUnavail
      ? {
          ...(cleanOpt.fare_details || {
            pricing_source: 'Fare Unavailable',
            fare_conditions: 'Confirm locally before boarding.',
            last_updated: DATA_VERIFIED_DATE,
          }),
          amount_inr: null,
          fare_min_inr: null,
          fare_max_inr: null,
          fare_type: 'unavailable' as const,
          fare_confidence: 'UNAVAILABLE' as const,
          display_label: 'Fare Unavailable',
        }
      : cleanOpt.fare_details;

    return {
      ...cleanOpt,
      legs: normalizedLegs,
      total_fare_inr: isFareUnavail ? null : cleanOpt.total_fare_inr,
      fare_details: normalizedFareDetails,
      fare_confidence: isFareUnavail ? ('UNAVAILABLE' as const) : cleanOpt.fare_confidence,
      rank,
      is_recommended: rank === 1,
      recommendation_reason: `Ranked #${rank} for ${preference} (JIS ${r.jis_score}/100): ${
        r.summary
      }. Total ~${r.total_duration_minutes} min, ${fareSummaryTxt}, ${
        r.total_transfers
      } transfer${r.total_transfers !== 1 ? 's' : ''}, ${r.total_walking_meters}m walk.`,
      advantages: advs,
      disadvantages: disadvs,
      sacrifices: sacText,
    };
  });

  const best = options[0];
  const bestFareSummary =
    best.total_fare_inr == null || best.fare_details?.fare_type === 'unavailable'
      ? 'Fare Unavailable'
      : `₹${Math.round(best.total_fare_inr)} (${best.fare_details?.fare_type.toUpperCase() || 'EST'})`;
  const executiveExplanation = `Recommended for '${preference}': ${best.title} — ${
    best.total_duration_minutes
  } min • ${bestFareSummary} • ${best.total_transfers} transfer${best.total_transfers !== 1 ? 's' : ''}.`;

  return { options, executiveExplanation };
}

function evaluateModeFeasibility(
  origin: PlacePoint,
  dest: PlacePoint,
  candidates: RawCandidate[]
): ModeFeasibilityItem[] {
  const modesOrder: [TransitMode, string][] = [
    ['metro', 'Metro Rail'],
    ['bus', 'City / AC Bus'],
    ['ferry', 'Hooghly Ferry'],
    ['train', 'Suburban Rail'],
    ['tram', 'Heritage Tram'],
    ['auto', 'Auto / Feeder'],
    ['taxi', 'Yellow Taxi / Cab'],
    ['walking', 'Walking'],
  ];
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );
  const nearMOrig = findNearestMetroStations(origin.coordinates, 1150, 1);
  const nearMDest = findNearestMetroStations(dest.coordinates, 1150, 1);
  const hubById = new Map(VERIFIED_HUBS.map((h) => [h.id, h]));

  const nearHub = (c: Coordinates, ids: string[], maxM: number) =>
    ids.some((id) => {
      const h = hubById.get(id);
      return (
        h &&
        haversineMetersCoords(c.lat, c.lng, h.coordinates.lat, h.coordinates.lng) <= maxM
      );
    });

  const nearTramOrig = nearHub(origin.coordinates, ['esplanade_hub', 'college_street', 'blue_shyambazar'], 950);
  const nearTramDest = nearHub(dest.coordinates, ['esplanade_hub', 'college_street', 'blue_shyambazar'], 950);
  const nearFerryOrig = nearHub(origin.coordinates, ['howrah_ghat', 'fairlie_ghat', 'babu_ghat'], 1150);
  const nearFerryDest = nearHub(dest.coordinates, ['howrah_ghat', 'fairlie_ghat', 'babu_ghat'], 1150);

  return modesOrder.map(([mKey, mLabel]) => {
    const matching = candidates.filter(
      (c) => c.primary_modes.includes(mKey) && !c._unverified
    );
    if (matching.length > 0) {
      const best = [...matching].sort(
        (a, b) => a.total_duration_minutes - b.total_duration_minutes
      )[0];
      const fd = best.fare_details!;
      const ft = fd.fare_type;
      const fareTxt =
        ft === 'unavailable' || best.total_fare_inr == null
          ? 'Fare Unavailable'
          : best.total_fare_inr === 0 && best.primary_modes.every((m) => m === 'walking')
          ? 'Free'
          : (ft === 'estimated' || ft === 'calculated') &&
            fd.fare_min_inr &&
            fd.fare_max_inr &&
            fd.fare_max_inr > fd.fare_min_inr
          ? `₹${Math.round(fd.fare_min_inr)}–₹${Math.round(fd.fare_max_inr)}`
          : `₹${Math.round(best.total_fare_inr as number)}`;
      const bl = mKey === 'bus' ? best.legs.find((l) => l.mode === 'bus' && l.route_number) : null;
      const extraName = bl ? ` (e.g. Route ${bl.route_number})` : '';
      return {
        mode: mKey,
        label: mLabel,
        status: 'Available',
        feasible: true,
        reason: `Verified corridor available${extraName} via ${best.corridor_type}.`,
        fare_display: fareTxt,
        fare_type: ft,
        pricing_source: fd.pricing_source,
        estimated_duration_min: best.total_duration_minutes,
      };
    }

    if (mKey === 'metro') {
      const reason =
        nearMOrig.length > 0 &&
        nearMDest.length > 0 &&
        nearMOrig[0].station.id !== nearMDest[0].station.id
          ? `${nearMOrig[0].station.short_line} (${nearMOrig[0].station.name}) does not directly connect to ${nearMDest[0].station.short_line} (${nearMDest[0].station.name}) on the active Metro network.`
          : `No connected operational Metro path covers both ${origin.name} and ${dest.name} within station access range.`;
      return {
        mode: mKey,
        label: mLabel,
        status: "Can't go using this route",
        feasible: false,
        reason,
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'Metro Railway Kolkata Official Slabs',
      };
    }
    if (mKey === 'ferry') {
      return {
        mode: mKey,
        label: mLabel,
        status: "Can't go using this route",
        feasible: false,
        reason:
          nearFerryOrig && nearFerryDest
            ? 'River crossing route does not directly bridge these points.'
            : 'Origin and destination do not flank active WBTIDC Hooghly Launch Ferry piers.',
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'WBTIDC Hooghly Launch Tariff',
      };
    }
    if (mKey === 'tram') {
      return {
        mode: mKey,
        label: mLabel,
        status: "Can't go using this route",
        feasible: false,
        reason:
          nearTramOrig && nearTramDest
            ? 'No direct operational tram alignment connects both points.'
            : 'Active Heritage Tram operates only along Esplanade – College Street – Shyambazar (Route 5).',
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'WBTC Heritage Tram Tariff',
      };
    }
    if (mKey === 'train') {
      return {
        mode: mKey,
        label: mLabel,
        status: 'No supported route found',
        feasible: false,
        reason: `No direct Eastern Suburban EMU corridor links ${origin.name} and ${dest.name}.`,
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'Eastern Railway EMU Tariff',
      };
    }
    if (mKey === 'bus') {
      return {
        mode: mKey,
        label: mLabel,
        status: 'No supported route found',
        feasible: false,
        reason: 'No verified direct bus route found.',
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'WB Transport Dept. / Verified OSM Bus Network',
      };
    }
    if (mKey === 'auto') {
      return {
        mode: mKey,
        label: mLabel,
        status: 'No supported route found',
        feasible: false,
        reason: 'Shared-auto service not verified for this journey.',
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'WB Transport Dept. RTA Framework',
      };
    }
    if (mKey === 'walking') {
      return {
        mode: mKey,
        label: mLabel,
        status: "Can't go using this route",
        feasible: false,
        reason: `Direct distance (~${(directM / 1000).toFixed(1)} km) exceeds 7 km safe pedestrian threshold.`,
        fare_display: 'Unavailable',
        fare_type: 'unavailable',
        pricing_source: 'Pedestrian Threshold (>7 km)',
      };
    }
    return {
      mode: mKey,
      label: mLabel,
      status: 'No supported route found',
      feasible: false,
      reason: 'Route information currently unavailable.',
      fare_display: 'Unavailable',
      fare_type: 'unavailable',
      pricing_source: 'Local Transit Estimate',
    };
  });
}

function toLocationItem(point: PlacePoint, feeders: SurroundingStop[]): LocationItem {
  const known = VERIFIED_HUBS.find((h) => h.id === point.id);
  if (known) return known;
  return {
    id: point.id,
    name: point.name,
    category: 'geocoded_point',
    coordinates: point.coordinates,
    zone: point.zone || 'Kolkata Metropolitan',
    description: `Dynamic Kolkata point (${point.source}) near verified Metro & bus corridors.`,
    available_modes: Array.from(
      new Set([...feeders.map((f) => f.mode), 'bus', 'taxi', 'walking'])
    ) as TransitMode[],
    nearby_landmarks: feeders.slice(0, 3).map((f) => f.name),
    surrounding_stops: feeders,
    accessibility: {
      wheelchair_accessible: true,
      tactile_paths: false,
      elevator_present: false,
      escalators: false,
      crowd_index: 'Moderate',
      data_confidence: point.source === 'verified_hub' ? 'VERIFIED' : 'ESTIMATED',
    },
    data_status: point.source === 'verified_hub' ? 'VERIFIED' : 'ESTIMATED',
  };
}

function isValidAutoStand(st: AutoStandEntry | undefined): st is AutoStandEntry {
  return Boolean(
    st &&
      typeof st.lat === 'number' &&
      Number.isFinite(st.lat) &&
      typeof st.lng === 'number' &&
      Number.isFinite(st.lng) &&
      st.lat >= -90 &&
      st.lat <= 90 &&
      st.lng >= -180 &&
      st.lng <= 180
  );
}

function buildAutoSegmentLeg(
  corr: AutoCorridorEntry,
  segIds: string[],
  stands: Record<string, AutoStandEntry>,
  legSuffix = '',
  totalCorrDistM?: number
): TransitLeg | null {
  if (segIds.length < 2 || segIds.some((sid) => !isValidAutoStand(stands[sid]))) {
    return null;
  }
  const sOrig = stands[segIds[0]];
  const sDest = stands[segIds[segIds.length - 1]];
  let segDistM = 0;
  for (let k = 0; k < segIds.length - 1; k++) {
    const sa = stands[segIds[k]];
    const sb = stands[segIds[k + 1]];
    segDistM += Math.round(haversineMetersCoords(sa.lat, sa.lng, sb.lat, sb.lng) * 1.18);
  }
  segDistM = Math.max(400, segDistM);
  const corrTotalKm = totalCorrDistM ? totalCorrDistM / 1000 : segDistM / 1000;
  const durMin = Math.max(5, Math.round((segDistM / 1000 / 18) * 60 + 3));
  const aFare = buildAutoLegFare(corr, segDistM / 1000, corrTotalKm);
  const isPartial = corr.verification_status === 'PARTIALLY_VERIFIED';

  return {
    leg_id: `auto_${corr.route_id}${legSuffix}`,
    mode: 'auto',
    line_name: corr.route_name,
    route_number: corr.route_id,
    direction: corr.direction || `${sOrig.name} → ${sDest.name}`,
    stop_count: segIds.length - 1,
    operator: corr.operator || 'Kolkata Shared Auto Union',
    service_category: isPartial ? 'Partially Verified Corridor' : 'Confirmed Shared Auto Stand',
    from_stop: sOrig.name,
    to_stop: sDest.name,
    from_coordinates: { lat: sOrig.lat, lng: sOrig.lng },
    to_coordinates: { lat: sDest.lat, lng: sDest.lng },
    duration_minutes: durMin,
    ...resolveLegFare('auto', aFare),
    walking_meters: 0,
    distance_meters: segDistM,
    instructions: `Board shared auto (${corr.route_name}) at ${sOrig.name} and alight at ${sDest.name}.`,
    intermediate_stops: segIds.slice(1, -1).map((sid) => stands[sid].name),
    schedule_frequency_min: 5,
    crowd_status: 'Moderate',
    status_label: aFare.fare_type === 'unavailable' ? 'UNAVAILABLE' : aFare.fare_type === 'official' ? 'VERIFIED' : 'ESTIMATED',
    geometry: segIds.map((sid) => [stands[sid].lat, stands[sid].lng] as [number, number]),
  };
}

export function matchVerifiedAutoCorridors(
  origin: PlacePoint,
  dest: PlacePoint,
  autoDatasetOverride?: AutosDatasetShape,
  maxStandWalkM = 950,
  allowPartiallyVerified = true
): RawCandidate[] {
  const ds = autoDatasetOverride ?? AUTOS_DATA;
  const stands = ds.stands || {};
  const corridors = ds.corridors || [];
  const results: RawCandidate[] = [];
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    dest.coordinates.lat,
    dest.coordinates.lng
  );

  const dirEntries: Array<{ corr: AutoCorridorEntry; stopIds: string[]; totM: number }> = [];
  for (const corr of corridors) {
    if (!isAutoCorridorUsable(corr, allowPartiallyVerified)) continue;
    const rawIds = corr.ordered_stop_ids || [];
    if (rawIds.length < 2 || rawIds.some((sid) => !isValidAutoStand(stands[sid]))) continue;
    let totM = 0;
    for (let k = 0; k < rawIds.length - 1; k++) {
      totM += Math.round(
        haversineMetersCoords(stands[rawIds[k]].lat, stands[rawIds[k]].lng, stands[rawIds[k + 1]].lat, stands[rawIds[k + 1]].lng) *
          1.18
      );
    }
    dirEntries.push({ corr, stopIds: rawIds, totM });
    if (corr.bidirectional === true) {
      dirEntries.push({ corr, stopIds: [...rawIds].reverse(), totM });
    }
  }

  const seenPairs = new Set<string>();
  for (const { corr, stopIds, totM } of dirEntries) {
    const oHits: [number, number][] = [];
    const dHits: [number, number][] = [];
    stopIds.forEach((sid, idx) => {
      const st = stands[sid];
      const dmO = Math.round(haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, st.lat, st.lng));
      const dmD = Math.round(haversineMetersCoords(dest.coordinates.lat, dest.coordinates.lng, st.lat, st.lng));
      if (dmO <= maxStandWalkM) oHits.push([idx, dmO]);
      if (dmD <= maxStandWalkM) dHits.push([idx, dmD]);
    });
    if (oHits.length === 0 || dHits.length === 0) continue;

    let bestPair: [number, number, number, number] | null = null;
    let bestCost = 1e9;
    for (const [i, wo] of oHits) {
      const sO = stands[stopIds[i]];
      const boardToDestM = haversineMetersCoords(sO.lat, sO.lng, dest.coordinates.lat, dest.coordinates.lng);
      if (wo > 350 && boardToDestM > directM + 450) continue;
      for (const [j, wd] of dHits) {
        if (j <= i) continue;
        if (directM > 0 && wo + wd >= directM * 0.9) continue;
        const cost = wo + wd + (j - i) * 50;
        if (cost < bestCost) {
          bestCost = cost;
          bestPair = [i, j, wo, wd];
        }
      }
    }
    if (!bestPair) continue;

    const [i, j, wo, wd] = bestPair;
    const segIds = stopIds.slice(i, j + 1);
    const sOrig = stands[segIds[0]];
    const sDest = stands[segIds[segIds.length - 1]];
    const pairKey = `${corr.route_id}_${sOrig.id}_${sDest.id}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);

    const autoLeg = buildAutoSegmentLeg(corr, segIds, stands, '', totM);
    if (!autoLeg) continue;

    const legs: TransitLeg[] = [];
    if (wo > 25) {
      legs.push(makeWalkLeg(0, origin.name, sOrig.name, origin.coordinates, { lat: sOrig.lat, lng: sOrig.lng }, wo, Math.max(1, Math.round(wo / 75)), `Walk ${wo}m to ${sOrig.name}.`));
    }
    legs.push(autoLeg);
    if (wd > 25) {
      legs.push(makeWalkLeg(legs.length, sDest.name, dest.name, { lat: sDest.lat, lng: sDest.lng }, dest.coordinates, wd, Math.max(1, Math.round(wd / 75)), `Walk ${wd}m from ${sDest.name} to ${dest.name}.`));
    }
    const isPartial = corr.verification_status === 'PARTIALLY_VERIFIED';
    const cand = finalizeCandidate(
      `auto_${pairKey}`,
      `Shared Auto (${corr.route_name})`,
      isPartial ? 'Partially Verified Shared Auto' : 'Confirmed Shared Auto',
      legs,
      false,
      `${sOrig.name} → ${sDest.name} • ${isPartial ? 'Partially verified' : 'Confirmed operating'}`
    );
    cand.data_confidence = isPartial
      ? `Partially Verified Shared Auto • ${autoLeg.fare_details?.pricing_source}`
      : `Confirmed Operating Stand Corridor • ${autoLeg.fare_details?.pricing_source}`;
    results.push(cand);
  }

  // 1-transfer Auto+Auto connection only when no direct active auto corridor serves the pair
  if (results.length === 0 && dirEntries.length >= 2) {
    let bestTransfer: RawCandidate | null = null;
    let bestScore = 1e9;
    for (const e1 of dirEntries) {
      const oHits = e1.stopIds
        .slice(0, -1)
        .map((sid, idx) => [idx, Math.round(haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, stands[sid].lat, stands[sid].lng))] as [number, number])
        .filter(([, d]) => d <= maxStandWalkM);
      if (oHits.length === 0) continue;

      for (const e2 of dirEntries) {
        if (e1.corr.route_id === e2.corr.route_id) continue;
        const dHits = e2.stopIds
          .map((sid, idx) => [idx, Math.round(haversineMetersCoords(dest.coordinates.lat, dest.coordinates.lng, stands[sid].lat, stands[sid].lng))] as [number, number])
          .filter(([idx, d]) => idx > 0 && d <= maxStandWalkM);
        if (dHits.length === 0) continue;

        for (const [i1, wo] of oHits) {
          const sO = stands[e1.stopIds[i1]];
          if (wo > 350 && haversineMetersCoords(sO.lat, sO.lng, dest.coordinates.lat, dest.coordinates.lng) > directM + 550) continue;
          for (const [j2, wd] of dHits) {
            for (let k1 = i1 + 1; k1 < e1.stopIds.length; k1++) {
              const st1 = stands[e1.stopIds[k1]];
              if (haversineMetersCoords(sO.lat, sO.lng, st1.lat, st1.lng) < 250) continue;
              if (directM > 0 && haversineMetersCoords(st1.lat, st1.lng, dest.coordinates.lat, dest.coordinates.lng) > directM + 350) continue;
              for (let k2 = 0; k2 < j2; k2++) {
                const st2 = stands[e2.stopIds[k2]];
                const st2End = stands[e2.stopIds[j2]];
                if (haversineMetersCoords(st2.lat, st2.lng, st2End.lat, st2End.lng) < 250) continue;
                const xferM = Math.round(haversineMetersCoords(st1.lat, st1.lng, st2.lat, st2.lng));
                if (xferM > 350) continue;
                if (directM > 0 && wo + xferM + wd >= directM * 0.92) continue;
            const seg1 = e1.stopIds.slice(i1, k1 + 1);
            const seg2 = e2.stopIds.slice(k2, j2 + 1);
            if (seg1.slice(0, -1).some((sid) => seg2.slice(1).includes(sid))) continue;
            const l1 = buildAutoSegmentLeg(e1.corr, seg1, stands, '_t1', e1.totM);
            const l2 = buildAutoSegmentLeg(e2.corr, seg2, stands, '_t2', e2.totM);
            if (!l1 || !l2) continue;
            const totDist = wo + (l1.distance_meters || 0) + xferM + (l2.distance_meters || 0) + wd;
            if (totDist > directM * 1.7 + 1200) continue;
            const score = l1.duration_minutes + l2.duration_minutes + Math.round((wo + xferM + wd) / 75);
            if (score < bestScore) {
              bestScore = score;
              const tLegs: TransitLeg[] = [];
              const sBoard = stands[seg1[0]];
              const sAlight = stands[seg2[seg2.length - 1]];
              if (wo > 25) tLegs.push(makeWalkLeg(0, origin.name, sBoard.name, origin.coordinates, { lat: sBoard.lat, lng: sBoard.lng }, wo, Math.max(1, Math.round(wo / 75)), `Walk ${wo}m to ${sBoard.name}.`));
              tLegs.push(l1);
              if (xferM > 25) tLegs.push(makeWalkLeg(tLegs.length, st1.name, st2.name, { lat: st1.lat, lng: st1.lng }, { lat: st2.lat, lng: st2.lng }, xferM, Math.max(1, Math.round(xferM / 75)), `Walk ${xferM}m to change auto at ${st2.name}.`));
              tLegs.push(l2);
              if (wd > 25) tLegs.push(makeWalkLeg(tLegs.length, sAlight.name, dest.name, { lat: sAlight.lat, lng: sAlight.lng }, dest.coordinates, wd, Math.max(1, Math.round(wd / 75)), `Walk ${wd}m from ${sAlight.name} to ${dest.name}.`));
              const anyPartial = e1.corr.verification_status === 'PARTIALLY_VERIFIED' || e2.corr.verification_status === 'PARTIALLY_VERIFIED';
              bestTransfer = finalizeCandidate(
                `auto_xfer_${e1.corr.route_id}_${e2.corr.route_id}`,
                `Shared Auto (${sBoard.name} → ${st1.name} → ${sAlight.name})`,
                anyPartial ? 'Partially Verified Shared Auto Transfer' : 'Confirmed Shared Auto Transfer',
                tLegs,
                false,
                `Change auto at ${st1.name} • ${anyPartial ? 'Partially verified' : 'Confirmed stands'}`
              );
              bestTransfer.data_confidence = anyPartial
                ? 'Partially Verified Auto Transfer • Est. Union Range'
                : 'Confirmed Stand Transfer • Est. Union Range';
                }
              }
            }
          }
        }
      }
    }
    if (bestTransfer) results.push(bestTransfer);
  }

  return results;
}

function buildAutoMultimodalCandidates(
  origin: PlacePoint,
  dest: PlacePoint,
  metroCands: RawCandidate[],
  busCands: RawCandidate[],
  autoCands: RawCandidate[],
  autoDatasetOverride?: AutosDatasetShape,
  maxStandWalkM = 950
): RawCandidate[] {
  const ds = autoDatasetOverride ?? AUTOS_DATA;
  const stands = ds.stands || {};
  const corridors = ds.corridors || [];
  const directM = haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, dest.coordinates.lat, dest.coordinates.lng);
  if (directM < 1400) return [];

  const usable: Array<{ corr: AutoCorridorEntry; seq: string[]; totM: number }> = [];
  for (const corr of corridors) {
    if (!isAutoCorridorUsable(corr, true)) continue;
    const rawIds = corr.ordered_stop_ids || [];
    if (rawIds.length < 2 || rawIds.some((sid) => !isValidAutoStand(stands[sid]))) continue;
    let totM = 0;
    for (let k = 0; k < rawIds.length - 1; k++) {
      totM += Math.round(haversineMetersCoords(stands[rawIds[k]].lat, stands[rawIds[k]].lng, stands[rawIds[k + 1]].lat, stands[rawIds[k + 1]].lng) * 1.18);
    }
    usable.push({ corr, seq: rawIds, totM });
    if (corr.bidirectional === true) usable.push({ corr, seq: [...rawIds].reverse(), totM });
  }

  const metroStations = Object.values(METRO_DATA.stations);
  const nearestMetroDist = (c: Coordinates) =>
    metroStations.reduce((mn, st) => Math.min(mn, haversineMetersCoords(c.lat, c.lng, st.lat, st.lng)), 1e9);

  const minOrigMetro = nearestMetroDist(origin.coordinates);
  const minDestMetro = nearestMetroDist(dest.coordinates);
  const results: RawCandidate[] = [];

  let bestAM: RawCandidate | null = null;
  let bestScore = 1e9;
  const hasDirectShortMetro = metroCands.some(
    (m) => m.total_transfers === 0 && m.total_walking_meters <= 650
  );

  if (!hasDirectShortMetro && minDestMetro <= 1200) {
    for (const { corr, seq, totM } of usable) {
      for (let i = 0; i < seq.length - 1; i++) {
        const so = stands[seq[i]];
        const wo = Math.round(haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, so.lat, so.lng));
        if (wo > maxStandWalkM) continue;
        const soToDest = haversineMetersCoords(so.lat, so.lng, dest.coordinates.lat, dest.coordinates.lng);
        for (let j = i + 1; j < seq.length; j++) {
          const sd = stands[seq[j]];
          const sdToDest = haversineMetersCoords(sd.lat, sd.lng, dest.coordinates.lat, dest.coordinates.lng);
          if (sdToDest >= directM * 0.92 || sdToDest >= soToDest - 150) continue;
          if (nearestMetroDist({ lat: sd.lat, lng: sd.lng }) > 1000) continue;
          const standPt: PlacePoint = { id: `hub_${sd.id}`, name: sd.name, coordinates: { lat: sd.lat, lng: sd.lng }, zone: 'Kolkata', source: 'verified_hub' };
          const mOpts = buildMetroCandidates(standPt, dest);
          if (mOpts.length === 0) continue;
          const mBest = [...mOpts].sort((a, b) => a.total_duration_minutes - b.total_duration_minutes)[0];
          const aLeg = buildAutoSegmentLeg(corr, seq.slice(i, j + 1), stands, '_am', totM);
          if (!aLeg) continue;
          const totDist = wo + (aLeg.distance_meters || 0) + (mBest.total_distance_meters || 0);
          if (totDist > directM * 1.7 + 1600) continue;
          const score = aLeg.duration_minutes + mBest.total_duration_minutes + Math.round(wo / 75);
          if (score < bestScore) {
            bestScore = score;
            const combLegs: TransitLeg[] = [];
            if (wo > 25) combLegs.push(makeWalkLeg(0, origin.name, so.name, origin.coordinates, { lat: so.lat, lng: so.lng }, wo, Math.max(1, Math.round(wo / 75)), `Walk ${wo}m to ${so.name}.`));
            combLegs.push(aLeg, ...mBest.legs);
            bestAM = finalizeCandidate(
              `mm_auto_metro_${corr.route_id}_${so.id}_${sd.id}`,
              `Shared Auto + Metro (via ${sd.name})`,
              'Multimodal Auto + Metro',
              combLegs,
              false,
              `${so.name} → ${sd.name} (Auto) + Metro to ${dest.name}`
            );
          }
        }
      }
    }
  }
  if (!hasDirectShortMetro && !bestAM && minOrigMetro <= 1200) {
    for (const { corr, seq, totM } of usable) {
      for (let j = 1; j < seq.length; j++) {
        const sd = stands[seq[j]];
        const wd = Math.round(haversineMetersCoords(dest.coordinates.lat, dest.coordinates.lng, sd.lat, sd.lng));
        if (wd > maxStandWalkM) continue;
        for (let i = 0; i < j; i++) {
          const so = stands[seq[i]];
          const origToSo = haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, so.lat, so.lng);
          const soToDest = haversineMetersCoords(so.lat, so.lng, dest.coordinates.lat, dest.coordinates.lng);
          if (origToSo >= directM * 0.92 || soToDest >= directM - 150) continue;
          if (nearestMetroDist({ lat: so.lat, lng: so.lng }) > 1000) continue;
          const standPt: PlacePoint = { id: `hub_${so.id}`, name: so.name, coordinates: { lat: so.lat, lng: so.lng }, zone: 'Kolkata', source: 'verified_hub' };
          const mOpts = buildMetroCandidates(origin, standPt);
          if (mOpts.length === 0) continue;
          const mBest = [...mOpts].sort((a, b) => a.total_duration_minutes - b.total_duration_minutes)[0];
          const aLeg = buildAutoSegmentLeg(corr, seq.slice(i, j + 1), stands, '_ma', totM);
          if (!aLeg) continue;
          const totDist = (mBest.total_distance_meters || 0) + (aLeg.distance_meters || 0) + wd;
          if (totDist > directM * 1.7 + 1600) continue;
          const score = mBest.total_duration_minutes + aLeg.duration_minutes + Math.round(wd / 75);
          if (score < bestScore) {
            bestScore = score;
            const combLegs: TransitLeg[] = [...mBest.legs, aLeg];
            if (wd > 25) combLegs.push(makeWalkLeg(combLegs.length, sd.name, dest.name, { lat: sd.lat, lng: sd.lng }, dest.coordinates, wd, Math.max(1, Math.round(wd / 75)), `Walk ${wd}m from ${sd.name} to ${dest.name}.`));
            bestAM = finalizeCandidate(
              `mm_metro_auto_${corr.route_id}_${so.id}_${sd.id}`,
              `Metro + Shared Auto (via ${so.name})`,
              'Multimodal Metro + Auto',
              combLegs,
              false,
              `Metro to ${so.name} + Shared Auto → ${sd.name}`
            );
          }
        }
      }
    }
  }
  if (bestAM) results.push(bestAM);

  const hasDirectBus = busCands.some((b) => b.total_transfers === 0);
  if (!hasDirectBus && autoCands.length === 0 && directM >= 1800) {
    let bestAB: RawCandidate | null = null;
    let bestABScore = 1e9;
    for (const { corr, seq, totM } of usable) {
      for (let i = 0; i < seq.length - 1; i++) {
        const so = stands[seq[i]];
        const wo = Math.round(haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, so.lat, so.lng));
        if (wo > maxStandWalkM) continue;
        const soToDest = haversineMetersCoords(so.lat, so.lng, dest.coordinates.lat, dest.coordinates.lng);
        for (let j = i + 1; j < seq.length; j++) {
          const sd = stands[seq[j]];
          const sdToDest = haversineMetersCoords(sd.lat, sd.lng, dest.coordinates.lat, dest.coordinates.lng);
          if (sdToDest >= directM * 0.92 || sdToDest >= soToDest - 150) continue;
          const standPt: PlacePoint = { id: `hub_${sd.id}`, name: sd.name, coordinates: { lat: sd.lat, lng: sd.lng }, zone: 'Kolkata', source: 'verified_hub' };
          const bOpts = buildVerifiedBusCandidates(standPt, dest);
          if (bOpts.length === 0) continue;
          const bBest = [...bOpts].sort((a, b) => a.total_duration_minutes - b.total_duration_minutes)[0];
          const aLeg = buildAutoSegmentLeg(corr, seq.slice(i, j + 1), stands, '_ab', totM);
          if (!aLeg) continue;
          const totDist = wo + (aLeg.distance_meters || 0) + (bBest.total_distance_meters || 0);
          if (totDist > directM * 1.65 + 1400) continue;
          const score = aLeg.duration_minutes + bBest.total_duration_minutes + Math.round(wo / 75);
          if (score < bestABScore) {
            bestABScore = score;
            const combLegs: TransitLeg[] = [];
            if (wo > 25) combLegs.push(makeWalkLeg(0, origin.name, so.name, origin.coordinates, { lat: so.lat, lng: so.lng }, wo, Math.max(1, Math.round(wo / 75)), `Walk ${wo}m to ${so.name}.`));
            combLegs.push(aLeg, ...bBest.legs);
            bestAB = finalizeCandidate(
              `mm_auto_bus_${corr.route_id}_${so.id}_${sd.id}`,
              `Shared Auto + Bus (via ${sd.name})`,
              'Multimodal Auto + Bus',
              combLegs,
              false,
              `${so.name} → ${sd.name} (Auto) + Bus to ${dest.name}`
            );
          }
        }
      }
    }
    for (const { corr, seq, totM } of usable) {
      for (let j = 1; j < seq.length; j++) {
        const sd = stands[seq[j]];
        const wd = Math.round(haversineMetersCoords(dest.coordinates.lat, dest.coordinates.lng, sd.lat, sd.lng));
        if (wd > maxStandWalkM) continue;
        for (let i = 0; i < j; i++) {
          const so = stands[seq[i]];
          const origToSo = haversineMetersCoords(origin.coordinates.lat, origin.coordinates.lng, so.lat, so.lng);
          const soToDest = haversineMetersCoords(so.lat, so.lng, dest.coordinates.lat, dest.coordinates.lng);
          if (origToSo >= directM * 0.92 || soToDest >= directM - 150) continue;
          const standPt: PlacePoint = { id: `hub_${so.id}`, name: so.name, coordinates: { lat: so.lat, lng: so.lng }, zone: 'Kolkata', source: 'verified_hub' };
          const bOpts = buildVerifiedBusCandidates(origin, standPt);
          if (bOpts.length === 0) continue;
          const bBest = [...bOpts].sort((a, b) => a.total_duration_minutes - b.total_duration_minutes)[0];
          const aLeg = buildAutoSegmentLeg(corr, seq.slice(i, j + 1), stands, '_ba', totM);
          if (!aLeg) continue;
          const totDist = (bBest.total_distance_meters || 0) + (aLeg.distance_meters || 0) + wd;
          if (totDist > directM * 1.65 + 1400) continue;
          const score = bBest.total_duration_minutes + aLeg.duration_minutes + Math.round(wd / 75);
          if (score < bestABScore) {
            bestABScore = score;
            const combLegs: TransitLeg[] = [...bBest.legs, aLeg];
            if (wd > 25) combLegs.push(makeWalkLeg(combLegs.length, sd.name, dest.name, { lat: sd.lat, lng: sd.lng }, dest.coordinates, wd, Math.max(1, Math.round(wd / 75)), `Walk ${wd}m from ${sd.name} to ${dest.name}.`));
            bestAB = finalizeCandidate(
              `mm_bus_auto_${corr.route_id}_${so.id}_${sd.id}`,
              `Bus + Shared Auto (via ${so.name})`,
              'Multimodal Bus + Auto',
              combLegs,
              false,
              `Bus to ${so.name} + Shared Auto → ${sd.name}`
            );
          }
        }
      }
    }
    if (bestAB) results.push(bestAB);
  }

  return results;
}

export async function computeServerJourneyPlan(
  origin: PlacePoint,
  destination: PlacePoint,
  preference = 'Best Overall',
  allowedModes?: TransitMode[],
  optionsConfig?: { maxWalkM?: number; allowEmptyResponse?: boolean }
): Promise<PlanJourneyResponse> {
  const maxWalkM = optionsConfig?.maxWalkM ?? 950;
  if (!isWithinKolkataBounds(origin.coordinates) || !isWithinKolkataBounds(destination.coordinates)) {
    throw new Error(
      'Kolkata One serves Kolkata & Howrah metropolitan area only. Selected coordinates are outside the Kolkata service area.'
    );
  }
  const directM = haversineMetersCoords(
    origin.coordinates.lat,
    origin.coordinates.lng,
    destination.coordinates.lat,
    destination.coordinates.lng
  );
  if (origin.id === destination.id || directM < 40) {
    throw new Error('Origin and Destination are identical or less than 40 meters apart.');
  }

  const originFeeders = buildDynamicFeeders(origin.coordinates);
  const destFeeders = buildDynamicFeeders(destination.coordinates);

  const metroCands = buildMetroCandidates(origin, destination);
  const busCands = buildVerifiedBusCandidates(origin, destination);
  const autoOut = discoverSharedAutoJourneys({
    origin: { id: origin.id, name: origin.name, lat: origin.coordinates.lat, lng: origin.coordinates.lng },
    destination: { id: destination.id, name: destination.name, lat: destination.coordinates.lat, lng: destination.coordinates.lng },
    graph: AUTHORITATIVE_AUTO_GRAPH,
    maxStandWalkM: maxWalkM,
    metroCands,
    busCands,
    metroStations: METRO_DATA.stations,
    metroFinder: (a, b) =>
      buildMetroCandidates(
        { id: a.id, name: a.name, coordinates: { lat: a.lat, lng: a.lng }, zone: 'Kolkata', source: 'geocoded' },
        { id: b.id, name: b.name, coordinates: { lat: b.lat, lng: b.lng }, zone: 'Kolkata', source: 'geocoded' }
      ),
    busFinder: (a, b) =>
      buildVerifiedBusCandidates(
        { id: a.id, name: a.name, coordinates: { lat: a.lat, lng: a.lng }, zone: 'Kolkata', source: 'geocoded' },
        { id: b.id, name: b.name, coordinates: { lat: b.lat, lng: b.lng }, zone: 'Kolkata', source: 'geocoded' }
      ),
  });
  const autoCands = [...autoOut.directCandidates, ...autoOut.transferCandidates] as unknown as RawCandidate[];
  const autoMultiCands = autoOut.multimodalCandidates as unknown as RawCandidate[];
  const autoDiagnostics: CoverageDiagnostic[] =
    autoCands.length === 0 && autoMultiCands.length === 0 ? autoOut.diagnostics : [];
  const backboneCands = buildSpecialBackboneCandidates(origin, destination);
  const surfaceCands = buildDirectSurfaceFallbacks(origin, destination, busCands.length > 0);

  const combined = [...metroCands, ...busCands, ...autoCands, ...autoMultiCands, ...backboneCands, ...surfaceCands];
  const deduped: RawCandidate[] = [];
  const seenSig = new Set<string>();
  for (const c of combined) {
    const sig = `${c.title}|${c.total_duration_minutes}|${c.total_fare_inr}`;
    if (!seenSig.has(sig)) {
      seenSig.add(sig);
      deduped.push(c);
    }
  }

  const feasibility = evaluateModeFeasibility(origin, destination, deduped);
  let filtered = deduped;
  if (allowedModes && allowedModes.length > 0) {
    const allowedSet = new Set(allowedModes.map((m) => m.toLowerCase()));
    filtered = deduped.filter((c) => c.primary_modes.some((m) => allowedSet.has(m)));
  }

  const enrichedFeasibility = feasibility.map((item) => {
    if (item.mode === 'auto' && !item.feasible && autoDiagnostics.length > 0) {
      return {
        ...item,
        reason: autoDiagnostics[0].message,
        pricing_source: 'Kolkata One Audited Shared-Auto Registry (v1.2.0)',
      };
    }
    return item;
  });

  if (filtered.length === 0) {
    const emptyMsg =
      autoDiagnostics[0]?.message ||
      'Route information currently unavailable. No verified route found for the selected transport modes between these Kolkata locations.';
    if (optionsConfig?.allowEmptyResponse) {
      return {
        engine_version: '1.2.0',
        dataset_version: AUTHORITATIVE_AUTO_GRAPH.datasetVersion,
        origin: toLocationItem(origin, originFeeders),
        destination: toLocationItem(destination, destFeeders),
        preference_applied: preference,
        total_options_found: 0,
        recommended_route_id: '',
        executive_explanation: emptyMsg,
        options: [],
        mode_feasibility: enrichedFeasibility,
        diagnostics: autoDiagnostics,
        nearby_origin_feeder: originFeeders,
        nearby_destination_feeder: destFeeders,
        timestamp: new Date().toISOString(),
      };
    }
    throw new Error(emptyMsg);
  }

  const { options, executiveExplanation } = scoreAndRankOptions(filtered, preference);
  const rawById = new Map(filtered.map((c) => [c.route_id, c as unknown as Record<string, unknown>]));
  const enrichedOptions = options.map((opt) => {
    const raw = rawById.get(opt.route_id);
    if (!raw) return opt;
    return {
      ...opt,
      explanation: (raw.explanation as string | undefined) || opt.recommendation_reason,
      is_direct_auto: Boolean(raw.is_direct_auto),
      availability_confidence: raw.availability_confidence as JourneyOption['availability_confidence'],
      fare_confidence:
        (raw.fare_confidence as JourneyOption['fare_confidence']) ||
        (opt.fare_details?.fare_type === 'unavailable'
          ? 'UNAVAILABLE'
          : opt.fare_details?.fare_type === 'official'
          ? 'VERIFIED'
          : 'ESTIMATED'),
      corridor_verification_status: raw.corridor_verification_status as JourneyOption['corridor_verification_status'],
      warnings: Array.isArray(raw.warnings) ? (raw.warnings as string[]) : [],
    };
  });

  return {
    engine_version: '1.2.0',
    dataset_version: AUTHORITATIVE_AUTO_GRAPH.datasetVersion,
    origin: toLocationItem(origin, originFeeders),
    destination: toLocationItem(destination, destFeeders),
    preference_applied: preference,
    total_options_found: enrichedOptions.length,
    recommended_route_id: enrichedOptions[0]?.route_id || '',
    executive_explanation: executiveExplanation,
    options: enrichedOptions,
    mode_feasibility: enrichedFeasibility,
    diagnostics: autoDiagnostics,
    nearby_origin_feeder: originFeeders,
    nearby_destination_feeder: destFeeders,
    timestamp: new Date().toISOString(),
  };
}


export const computeLocalJourneyPlan = computeServerJourneyPlan;
