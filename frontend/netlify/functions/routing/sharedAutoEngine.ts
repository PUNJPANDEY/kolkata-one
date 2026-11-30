/**
 * KOLKATA ONE v1.2.0 — Server-Side Shared-Auto Routing Engine (Netlify Functions).
 * Strict architectural parity with backend/services/routing/:
 * - Authoritative directed corridor graph (never invents stands, corridors, or reverse directions)
 * - 950m stand access radius + nearest-stand coverage diagnostics
 * - Independent availability_confidence and fare_confidence (unknown fare never becomes ₹0 or FREE)
 * - Independent Auto->Metro & Metro->Auto (multi-candidate) and Auto<->Bus with anti-redundant-bus guard
 * - Deterministic route IDs, quality validation, and direct shared-auto preservation
 * TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
 */
import type {
  AvailabilityConfidence,
  CorridorVerificationStatus,
  CoverageDiagnostic,
  FareConfidence,
  FareDetails,
  TransitLeg,
} from '../../../src/types';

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
  route_number?: string;
  operator?: string;
  origin_stop_id?: string;
  destination_stop_id?: string;
  ordered_stop_ids?: string[];
  stop_ids?: string[];
  direction?: string;
  bidirectional?: boolean;
  source_name?: string;
  last_verified?: string;
  verification_status: string;
  service_status: string;
  confidence?: string;
  fare_status?: string;
  fare_inr?: number | null;
  fare_min_inr?: number | null;
  fare_max_inr?: number | null;
  fare_source?: string;
  fare_estimation_method?: string;
  avg_duration_min?: number | null;
  evidence_note?: string;
  audit_note?: string;
}

export interface AutosDatasetShape {
  meta?: { source?: string; last_verified?: string; policy?: string };
  stands: Record<string, AutoStandEntry>;
  corridors: AutoCorridorEntry[];
}

export interface NormalizedAutoPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface DirectedAutoCorridor {
  routeId: string;
  routeName: string;
  operator: string;
  stopIds: string[];
  directionLabel: string;
  isReverse: boolean;
  bidirectional: boolean;
  verificationStatus: 'VERIFIED' | 'PARTIALLY_VERIFIED';
  fareStatus: string;
  fareInr: number | null;
  fareMinInr: number | null;
  fareMaxInr: number | null;
  fareSource: string;
  fareEstimationMethod: string;
  sourceName: string;
  lastVerified: string;
  avgDurationMin: number | null;
  totalDistanceM: number;
  auditNote: string;
}

export interface AutoRoutingGraph {
  datasetVersion: string;
  stands: Record<string, AutoStandEntry>;
  directedCorridors: DirectedAutoCorridor[];
  excludedCorridors: Array<{ routeId: string; reason: string }>;
  transferLinks: Record<string, Array<{ standId: string; walkM: number }>>;
}

export interface RawAutoCandidate {
  route_id: string;
  title: string;
  summary: string;
  explanation: string;
  primary_modes: string[];
  total_duration_minutes: number;
  total_fare_inr: number | null;
  fare_details: FareDetails;
  total_walking_meters: number;
  total_distance_meters: number;
  total_transfers: number;
  legs: TransitLeg[];
  corridor_type: string;
  environmental_impact: string;
  data_confidence: string;
  availability_confidence: AvailabilityConfidence;
  fare_confidence: FareConfidence;
  corridor_verification_status: CorridorVerificationStatus;
  is_direct_auto: boolean;
  warnings: string[];
  _unverified?: boolean;
}

export interface AutoDiscoveryOutput {
  directCandidates: RawAutoCandidate[];
  transferCandidates: RawAutoCandidate[];
  multimodalCandidates: RawAutoCandidate[];
  diagnostics: CoverageDiagnostic[];
}

const ROAD_CIRCUITY = 1.18;
const MAX_TRANSFER_WALK_M = 350;
const MAX_TOTAL_WALK_M = 2300;
export const DEFAULT_AUTO_STAND_RADIUS_M = 950;

export function haversineMetersCoords(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const p1 = (lat1 * Math.PI) / 180;
  const p2 = (lat2 * Math.PI) / 180;
  const dp = ((lat2 - lat1) * Math.PI) / 180;
  const dl = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function deterministicHash(input: string): string {
  // Deterministic 48-bit FNV-1a hex digest (no Node crypto dependency needed)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(4, '0').slice(0, 4);
}

function isValidStand(st: unknown): st is AutoStandEntry {
  if (!st || typeof st !== 'object') return false;
  const s = st as Record<string, unknown>;
  return (
    typeof s.lat === 'number' &&
    typeof s.lng === 'number' &&
    Number.isFinite(s.lat) &&
    Number.isFinite(s.lng) &&
    s.lat >= -90 &&
    s.lat <= 90 &&
    s.lng >= -180 &&
    s.lng <= 180
  );
}

function walkMinutes(distM: number): number {
  if (distM <= 0) return 0;
  return Math.max(1, Math.round(distM / 75));
}

function segmentRoadDistanceM(stopIds: string[], stands: Record<string, AutoStandEntry>): number {
  if (stopIds.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < stopIds.length - 1; i++) {
    const a = stands[stopIds[i]];
    const b = stands[stopIds[i + 1]];
    total += Math.round(haversineMetersCoords(a.lat, a.lng, b.lat, b.lng) * ROAD_CIRCUITY);
  }
  return Math.max(350, total);
}

function estimateAutoDurationMin(segDistM: number, totalCorrDistM: number, avgMin: number | null): number {
  if (avgMin && avgMin > 0 && totalCorrDistM > 0) {
    const ratio = Math.min(1.0, Math.max(0.2, segDistM / totalCorrDistM));
    return Math.max(4, Math.round(avgMin * ratio));
  }
  return Math.max(5, Math.round(((segDistM / 1000) / 18) * 60 + 3));
}

function makesForwardProgress(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
  targetLat: number,
  targetLng: number,
  minProgressM = 150
): boolean {
  const before = haversineMetersCoords(startLat, startLng, targetLat, targetLng);
  const after = haversineMetersCoords(endLat, endLng, targetLat, targetLng);
  return before - after >= minProgressM;
}

export function buildAutoRoutingGraph(
  dataset: AutosDatasetShape,
  allowPartiallyVerified = true
): AutoRoutingGraph {
  const stands: Record<string, AutoStandEntry> = {};
  for (const [sid, st] of Object.entries(dataset.stands || {})) {
    if (isValidStand(st)) {
      stands[sid] = { id: st.id || sid, name: st.name || sid, lat: st.lat, lng: st.lng };
    }
  }

  const allowedVerif = new Set(allowPartiallyVerified ? ['VERIFIED', 'PARTIALLY_VERIFIED'] : ['VERIFIED']);
  const directedCorridors: DirectedAutoCorridor[] = [];
  const excludedCorridors: Array<{ routeId: string; reason: string }> = [];

  for (const corr of dataset.corridors || []) {
    const verif = String(corr.verification_status || 'UNVERIFIED').toUpperCase();
    const svc = String(corr.service_status || 'UNVERIFIED').toUpperCase();
    const rawIds = [...(corr.ordered_stop_ids || corr.stop_ids || [])];

    if (!allowedVerif.has(verif) || svc !== 'ACTIVE') {
      excludedCorridors.push({
        routeId: corr.route_id,
        reason: corr.audit_note || corr.evidence_note || `Excluded (${verif}/${svc})`,
      });
      continue;
    }

    if (rawIds.length < 2 || rawIds.some((sid) => !stands[sid])) {
      excludedCorridors.push({ routeId: corr.route_id, reason: 'Missing or invalid stand coordinates.' });
      continue;
    }

    const totalDistM = segmentRoadDistanceM(rawIds, stands);
    const isBidir = corr.bidirectional === true;
    const makeDir = (seq: string[], isRev: boolean): DirectedAutoCorridor => ({
      routeId: corr.route_id,
      routeName: corr.route_name || corr.route_id,
      operator: corr.operator || 'Kolkata Shared Auto Union',
      stopIds: seq,
      directionLabel: `${stands[seq[0]].name} → ${stands[seq[seq.length - 1]].name}`,
      isReverse: isRev,
      bidirectional: isBidir,
      verificationStatus: verif === 'VERIFIED' ? 'VERIFIED' : 'PARTIALLY_VERIFIED',
      fareStatus: String(corr.fare_status || 'estimated').toLowerCase(),
      fareInr: typeof corr.fare_inr === 'number' ? corr.fare_inr : null,
      fareMinInr: typeof corr.fare_min_inr === 'number' ? corr.fare_min_inr : null,
      fareMaxInr: typeof corr.fare_max_inr === 'number' ? corr.fare_max_inr : null,
      fareSource: corr.fare_source || corr.source_name || 'Kolkata Shared Auto Registry',
      fareEstimationMethod: corr.fare_estimation_method || '',
      sourceName: corr.source_name || 'Kolkata Shared Auto Registry',
      lastVerified: corr.last_verified || dataset.meta?.last_verified || '2026-11-29',
      avgDurationMin: typeof corr.avg_duration_min === 'number' ? corr.avg_duration_min : null,
      totalDistanceM: totalDistM,
      auditNote: corr.audit_note || '',
    });

    directedCorridors.push(makeDir(rawIds, false));
    if (isBidir) {
      directedCorridors.push(makeDir([...rawIds].reverse(), true));
    }
  }

  const activeStandIds = Array.from(new Set(directedCorridors.flatMap((c) => c.stopIds))).sort();
  const transferLinks: Record<string, Array<{ standId: string; walkM: number }>> = {};
  for (const sid of activeStandIds) {
    transferLinks[sid] = [{ standId: sid, walkM: 0 }];
  }
  for (let i = 0; i < activeStandIds.length; i++) {
    const a = stands[activeStandIds[i]];
    for (let j = i + 1; j < activeStandIds.length; j++) {
      const b = stands[activeStandIds[j]];
      const dm = Math.round(haversineMetersCoords(a.lat, a.lng, b.lat, b.lng));
      if (dm <= MAX_TRANSFER_WALK_M) {
        transferLinks[a.id].push({ standId: b.id, walkM: dm });
        transferLinks[b.id].push({ standId: a.id, walkM: dm });
      }
    }
  }

  return {
    datasetVersion: dataset.meta?.last_verified || '2026-11-29',
    stands,
    directedCorridors,
    excludedCorridors,
    transferLinks,
  };
}

function assessAvailability(
  corridors: DirectedAutoCorridor[],
  maxWalkM: number,
  transferCount: number
): { avail: AvailabilityConfidence; verif: 'VERIFIED' | 'PARTIALLY_VERIFIED'; warnings: string[] } {
  const warnings: string[] = [];
  const anyPartial = corridors.some((c) => c.verificationStatus === 'PARTIALLY_VERIFIED');
  const verif: 'VERIFIED' | 'PARTIALLY_VERIFIED' = anyPartial ? 'PARTIALLY_VERIFIED' : 'VERIFIED';

  for (const c of corridors) {
    if (c.verificationStatus === 'PARTIALLY_VERIFIED') {
      const note = c.auditNote || `${c.routeName} is partially verified; local stand bays or segmentation may vary.`;
      warnings.push(`Partially verified corridor (${c.routeName}): ${note}`);
    }
  }
  if (maxWalkM >= 750) {
    warnings.push(`Includes a ${maxWalkM}m walk to/from the nearest audited shared-auto stand.`);
  }

  let avail: AvailabilityConfidence = 'MEDIUM';
  if (!anyPartial && transferCount === 0 && maxWalkM <= 700) {
    avail = 'HIGH';
  } else if (anyPartial && (transferCount > 0 || maxWalkM >= 750)) {
    avail = 'LOW';
  }
  return { avail, verif, warnings: Array.from(new Set(warnings)) };
}

function assessAutoFare(
  corr: DirectedAutoCorridor,
  segDistKm: number,
  totalCorrKm: number
): { fareDetails: FareDetails; fareConfidence: FareConfidence } {
  const hasAny = corr.fareInr !== null || corr.fareMinInr !== null || corr.fareMaxInr !== null;
  const availTag = corr.verificationStatus === 'PARTIALLY_VERIFIED' ? 'Partially Verified Corridor' : 'Verified Corridor';

  if (corr.fareStatus === 'unavailable' || !hasAny) {
    return {
      fareConfidence: 'UNAVAILABLE',
      fareDetails: {
        amount_inr: null,
        fare_min_inr: null,
        fare_max_inr: null,
        fare_type: 'unavailable',
        fare_confidence: 'UNAVAILABLE',
        display_label: 'Fare Unavailable',
        pricing_source: `${availTag} • Fare Unavailable`,
        fare_conditions:
          corr.fareEstimationMethod || 'Confirmed fare data is unavailable for this corridor; verify locally at the auto stand.',
        last_updated: corr.lastVerified,
      },
    };
  }

  const ratio = totalCorrKm > 0.2 && segDistKm > 0 ? Math.min(1.0, Math.max(0.35, segDistKm / totalCorrKm)) : 1.0;

  if ((corr.fareStatus === 'official' || corr.fareStatus === 'verified') && corr.fareInr !== null) {
    const val = Math.round(corr.fareInr * 100) / 100;
    const lo = corr.fareMinInr !== null ? corr.fareMinInr : val;
    const hi = corr.fareMaxInr !== null ? corr.fareMaxInr : val;
    return {
      fareConfidence: 'VERIFIED',
      fareDetails: {
        amount_inr: val,
        fare_min_inr: lo,
        fare_max_inr: hi,
        fare_type: 'official',
        fare_confidence: 'VERIFIED',
        display_label: Math.round(hi) > Math.round(lo) ? `₹${Math.round(lo)}–₹${Math.round(hi)}` : `₹${Math.round(val)}`,
        pricing_source: `Verified Shared-Auto Tariff (${corr.sourceName})`,
        fare_conditions: corr.fareEstimationMethod || 'Documented shared-auto stage fare.',
        last_updated: corr.lastVerified,
      },
    };
  }

  if (corr.fareMinInr !== null && corr.fareMaxInr !== null && corr.fareMaxInr >= corr.fareMinInr) {
    const sMin = Math.max(10, Math.round(corr.fareMinInr * ratio));
    const sMax = Math.max(sMin, Math.round(corr.fareMaxInr * ratio));
    const sMid = Math.round((sMin + sMax) / 2);
    return {
      fareConfidence: 'ESTIMATED',
      fareDetails: {
        amount_inr: sMid,
        fare_min_inr: sMin,
        fare_max_inr: sMax,
        fare_type: 'estimated',
        fare_confidence: 'ESTIMATED',
        display_label: sMax > sMin ? `₹${sMin}–₹${sMax} (Estimated)` : `₹${sMid} (Estimated)`,
        pricing_source: `Estimated Shared-Auto Range (${corr.fareSource})`,
        fare_conditions: corr.fareEstimationMethod || 'Estimated union stage range; verify at stand.',
        last_updated: corr.lastVerified,
      },
    };
  }

  const baseNumeric = corr.fareInr ?? corr.fareMinInr ?? corr.fareMaxInr;
  if (baseNumeric === null) {
    return {
      fareConfidence: 'UNAVAILABLE',
      fareDetails: {
        amount_inr: null,
        fare_min_inr: null,
        fare_max_inr: null,
        fare_type: 'unavailable',
        fare_confidence: 'UNAVAILABLE',
        display_label: 'Fare Unavailable',
        pricing_source: `${availTag} • Fare Unavailable`,
        fare_conditions:
          corr.fareEstimationMethod || 'Confirmed fare data is unavailable for this corridor; verify locally at the auto stand.',
        last_updated: corr.lastVerified,
      },
    };
  }
  const est = Math.max(10, Math.round(baseNumeric * ratio));
  return {
    fareConfidence: 'ESTIMATED',
    fareDetails: {
      amount_inr: est,
      fare_min_inr: est,
      fare_max_inr: est,
      fare_type: 'estimated',
      fare_confidence: 'ESTIMATED',
      display_label: `₹${est} (Estimated)`,
      pricing_source: `Estimated Shared-Auto Fare (${corr.fareSource})`,
      fare_conditions: corr.fareEstimationMethod || 'Estimated commuter stage fare; verify at stand.',
      last_updated: corr.lastVerified,
    },
  };
}

function makeWalkLeg(
  idx: number,
  fromName: string,
  toName: string,
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  distM: number,
  instructions: string
): TransitLeg {
  return {
    leg_id: `walk_${idx}_${distM}`,
    mode: 'walking',
    line_name: 'Pedestrian Access',
    from_stop: fromName,
    to_stop: toName,
    from_coordinates: { lat: fromLat, lng: fromLng },
    to_coordinates: { lat: toLat, lng: toLng },
    duration_minutes: walkMinutes(distM),
    fare_inr: 0,
    fare_details: {
      amount_inr: 0,
      fare_min_inr: 0,
      fare_max_inr: 0,
      fare_type: 'official',
      fare_confidence: 'VERIFIED',
      display_label: 'Free',
      pricing_source: 'Pedestrian Access',
      fare_conditions: 'No fare required',
      last_updated: '2026-11-30',
    },
    walking_meters: Math.round(distM),
    distance_meters: Math.round(distM),
    instructions,
    intermediate_stops: [],
    schedule_frequency_min: 0,
    crowd_status: 'Low',
    status_label: 'VERIFIED',
    availability_confidence: 'HIGH',
    fare_confidence: 'VERIFIED',
    corridor_verification_status: 'NOT_APPLICABLE',
    warnings: [],
    geometry: [
      [fromLat, fromLng],
      [toLat, toLng],
    ],
  };
}

function buildAutoLeg(
  corr: DirectedAutoCorridor,
  segIds: string[],
  stands: Record<string, AutoStandEntry>,
  suffix = '',
  boardDistM?: number,
  alightDistM?: number
): TransitLeg | null {
  if (segIds.length < 2 || segIds.some((sid) => !stands[sid])) return null;
  const sOrig = stands[segIds[0]];
  const sDest = stands[segIds[segIds.length - 1]];
  const segDistM = segmentRoadDistanceM(segIds, stands);
  const durMin = estimateAutoDurationMin(segDistM, corr.totalDistanceM, corr.avgDurationMin);
  const { fareDetails, fareConfidence } = assessAutoFare(corr, segDistM / 1000, corr.totalDistanceM / 1000);
  const { avail, verif, warnings } = assessAvailability([corr], Math.max(boardDistM || 0, alightDistM || 0), 0);
  const isPartial = verif === 'PARTIALLY_VERIFIED';

  return {
    leg_id: `auto_${corr.routeId}${suffix}`,
    mode: 'auto',
    line_name: corr.routeName,
    route_number: corr.routeId,
    direction: `${sOrig.name} → ${sDest.name}`,
    stop_count: segIds.length - 1,
    operator: corr.operator,
    service_category: isPartial ? 'Partially Verified Corridor' : 'Confirmed Shared Auto Stand',
    from_stop: sOrig.name,
    to_stop: sDest.name,
    from_coordinates: { lat: sOrig.lat, lng: sOrig.lng },
    to_coordinates: { lat: sDest.lat, lng: sDest.lng },
    duration_minutes: durMin,
    fare_inr: typeof fareDetails.amount_inr === 'number' ? fareDetails.amount_inr : null,
    fare_details: fareDetails,
    walking_meters: 0,
    distance_meters: segDistM,
    boarding_stop_distance_m: boardDistM,
    alighting_stop_distance_m: alightDistM,
    instructions: `Board shared auto (${corr.routeName}) at ${sOrig.name} and alight at ${sDest.name}.`,
    intermediate_stops: segIds.slice(1, -1).map((sid) => stands[sid].name),
    schedule_frequency_min: 5,
    crowd_status: 'Moderate',
    status_label:
      fareConfidence === 'UNAVAILABLE'
        ? 'UNAVAILABLE'
        : fareConfidence === 'VERIFIED' && !isPartial
        ? 'VERIFIED'
        : 'ESTIMATED',
    availability_confidence: avail,
    fare_confidence: fareConfidence,
    corridor_verification_status: verif,
    warnings,
    geometry: segIds.map((sid) => [stands[sid].lat, stands[sid].lng]),
  };
}

function rollupFare(legs: TransitLeg[]): { totalFare: number | null; fareDetails: FareDetails; fareConfidence: FareConfidence } {
  const transit = legs.filter((l) => l.mode !== 'walking');
  if (transit.length === 0) {
    return {
      totalFare: 0,
      fareConfidence: 'VERIFIED',
      fareDetails: {
        amount_inr: 0,
        fare_min_inr: 0,
        fare_max_inr: 0,
        fare_type: 'official',
        fare_confidence: 'VERIFIED',
        display_label: 'Free',
        pricing_source: 'Pedestrian Access',
        fare_conditions: 'Walking route — no ticket required.',
        last_updated: '2026-11-30',
      },
    };
  }

  const types = transit.map((l) => l.fare_details?.fare_type || 'estimated');
  const sources = Array.from(new Set(transit.map((l) => l.fare_details?.pricing_source || 'Kolkata Transit')));
  if (
    types.includes('unavailable') ||
    transit.some(
      (l) =>
        l.fare_confidence === 'UNAVAILABLE' ||
        l.fare_inr == null ||
        (l.fare_details != null && l.fare_details.amount_inr == null)
    )
  ) {
    return {
      totalFare: null,
      fareConfidence: 'UNAVAILABLE',
      fareDetails: {
        amount_inr: null,
        fare_min_inr: null,
        fare_max_inr: null,
        fare_type: 'unavailable',
        fare_confidence: 'UNAVAILABLE',
        display_label: 'Fare Unavailable',
        pricing_source: sources.slice(0, 2).join(' + '),
        fare_conditions: 'Fare data unavailable for one or more transit legs; confirm locally before boarding.',
        last_updated: '2026-11-30',
      },
    };
  }

  let totAmt = 0;
  let totMin = 0;
  let totMax = 0;
  for (const lg of transit) {
    const fd = lg.fare_details;
    const amt = typeof fd?.amount_inr === 'number' ? fd.amount_inr : (typeof lg.fare_inr === 'number' ? lg.fare_inr : 0);
    const lo = typeof fd?.fare_min_inr === 'number' ? fd.fare_min_inr : amt;
    const hi = typeof fd?.fare_max_inr === 'number' ? fd.fare_max_inr : amt;
    totAmt += amt;
    totMin += lo;
    totMax += hi;
  }

  const allOfficial = types.every((t) => t === 'official');
  const fareConfidence: FareConfidence = allOfficial ? 'VERIFIED' : 'ESTIMATED';
  return {
    totalFare: Math.round(totAmt * 100) / 100,
    fareConfidence,
    fareDetails: {
      amount_inr: Math.round(totAmt * 100) / 100,
      fare_min_inr: Math.round(totMin * 100) / 100,
      fare_max_inr: Math.round(totMax * 100) / 100,
      fare_type: allOfficial ? 'official' : 'estimated',
      fare_confidence: fareConfidence,
      display_label:
        Math.round(totMax) > Math.round(totMin)
          ? `₹${Math.round(totMin)}–₹${Math.round(totMax)}${allOfficial ? '' : ' (Estimated)'}`
          : `₹${Math.round(totAmt)}${allOfficial ? '' : ' (Estimated)'}`,
      pricing_source: sources.slice(0, 2).join(' + '),
      fare_conditions: allOfficial
        ? 'Official published fares across all legs.'
        : 'Includes estimated shared-auto or road transit fares; confirm at stand.',
      last_updated: '2026-11-30',
    },
  };
}

function assembleCandidate(params: {
  routeId: string;
  title: string;
  corridorType: string;
  legs: TransitLeg[];
  summary: string;
  explanation: string;
  availabilityConfidence: AvailabilityConfidence;
  corridorVerificationStatus: CorridorVerificationStatus;
  warnings: string[];
  isDirectAuto?: boolean;
}): RawAutoCandidate {
  const { legs } = params;
  const totalDur = legs.reduce((s, l) => s + (l.duration_minutes || 0), 0);
  const totalWalk = legs.reduce((s, l) => s + (l.walking_meters || 0), 0);
  const totalDist = legs.reduce((s, l) => s + (l.distance_meters || 0), 0);
  const transit = legs.filter((l) => l.mode !== 'walking');
  const primaryModes: string[] = [];
  for (const l of transit) {
    if (!primaryModes.includes(l.mode)) primaryModes.push(l.mode);
  }
  if (primaryModes.length === 0) primaryModes.push('walking');

  const { totalFare, fareDetails, fareConfidence } = rollupFare(legs);
  const verifPrefix =
    params.corridorVerificationStatus === 'VERIFIED'
      ? 'Confirmed Operating Stand Corridor'
      : 'Partially Verified Shared Auto';

  return {
    route_id: params.routeId,
    title: params.title,
    summary: params.summary,
    explanation: params.explanation,
    primary_modes: primaryModes,
    total_duration_minutes: totalDur,
    total_fare_inr: totalFare,
    fare_details: fareDetails,
    total_walking_meters: totalWalk,
    total_distance_meters: totalDist,
    total_transfers: Math.max(0, transit.length - 1),
    legs,
    corridor_type: params.corridorType,
    environmental_impact: primaryModes.includes('metro')
      ? 'Low Carbon (Metro + Shared Feeder)'
      : 'Shared Low-Footprint Road Feeder',
    data_confidence: `${verifPrefix} • ${fareDetails.pricing_source}`,
    availability_confidence: params.availabilityConfidence,
    fare_confidence: fareConfidence,
    corridor_verification_status: params.corridorVerificationStatus,
    is_direct_auto: Boolean(params.isDirectAuto),
    warnings: Array.from(new Set(params.warnings)),
    _unverified: false,
  };
}

function validateCandidate(cand: RawAutoCandidate, directM: number): boolean {
  if (!cand.legs.length) return false;
  if (cand.total_walking_meters > MAX_TOTAL_WALK_M) return false;
  if (directM > 0 && cand.total_walking_meters >= directM * 0.95 && cand.primary_modes[0] !== 'walking') {
    return false;
  }
  if (directM > 0 && cand.total_distance_meters > directM * 2.2 + 1800) {
    return false;
  }
  const seenAuto = new Set<string>();
  const visitedStops: string[] = [];
  for (const lg of cand.legs) {
    if (lg.mode === 'auto') {
      const cid = lg.route_number || lg.leg_id;
      if (seenAuto.has(cid) || lg.from_stop === lg.to_stop) return false;
      seenAuto.add(cid);
      if (lg.fare_details?.fare_type === 'unavailable' || lg.fare_confidence === 'UNAVAILABLE') {
        if (
          lg.fare_inr !== null ||
          lg.fare_details?.amount_inr != null ||
          lg.fare_details?.fare_min_inr != null ||
          lg.fare_details?.fare_max_inr != null
        ) {
          return false;
        }
      } else if (lg.fare_details?.amount_inr === 0 || lg.fare_inr === 0) {
        return false;
      }
    }
    if (lg.mode !== 'walking') {
      if (visitedStops.includes(lg.to_stop)) return false;
      visitedStops.push(lg.from_stop);
    }
  }
  if (cand.fare_details?.fare_type === 'unavailable' || cand.fare_confidence === 'UNAVAILABLE') {
    if (
      cand.total_fare_inr !== null ||
      cand.fare_details?.amount_inr != null ||
      cand.fare_details?.fare_min_inr != null ||
      cand.fare_details?.fare_max_inr != null
    ) {
      return false;
    }
  }
  return true;
}

function dedupCandidates(cands: RawAutoCandidate[]): RawAutoCandidate[] {
  const sorted = [...cands].sort(
    (a, b) =>
      (a.is_direct_auto ? 0 : 1) - (b.is_direct_auto ? 0 : 1) ||
      a.total_duration_minutes - b.total_duration_minutes ||
      a.total_walking_meters - b.total_walking_meters ||
      a.route_id.localeCompare(b.route_id)
  );
  const out: RawAutoCandidate[] = [];
  const seen = new Set<string>();
  for (const c of sorted) {
    const sig = c.legs
      .filter((l) => l.mode !== 'walking')
      .map((l) => `${l.mode}:${l.route_number || l.line_name}:${l.from_stop}->${l.to_stop}`)
      .join('|');
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(c);
  }
  return out;
}

function extractDirectBusNumbers(busCands: Array<{ total_transfers: number; legs: TransitLeg[] }>): Set<string> {
  const nums = new Set<string>();
  for (const b of busCands) {
    if (b.total_transfers !== 0) continue;
    for (const lg of b.legs) {
      if (lg.mode === 'bus' && lg.route_number) {
        nums.add(lg.route_number.trim().toUpperCase());
      }
    }
  }
  return nums;
}

export function discoverSharedAutoJourneys(params: {
  origin: NormalizedAutoPoint;
  destination: NormalizedAutoPoint;
  graph: AutoRoutingGraph;
  maxStandWalkM?: number;
  metroCands?: Array<{ total_transfers: number; total_walking_meters: number; total_duration_minutes: number; total_distance_meters: number; route_id: string; legs: TransitLeg[] }>;
  busCands?: Array<{ total_transfers: number; total_walking_meters: number; total_duration_minutes: number; total_distance_meters: number; route_id: string; legs: TransitLeg[] }>;
  metroStations?: Record<string, { lat: number; lng: number }>;
  metroFinder?: (a: NormalizedAutoPoint, b: NormalizedAutoPoint) => Array<{ total_duration_minutes: number; total_distance_meters: number; route_id: string; legs: TransitLeg[] }>;
  busFinder?: (a: NormalizedAutoPoint, b: NormalizedAutoPoint) => Array<{ total_transfers: number; total_duration_minutes: number; total_distance_meters: number; route_id: string; legs: TransitLeg[] }>;
}): AutoDiscoveryOutput {
  const { origin, destination, graph } = params;
  const maxWalkM = params.maxStandWalkM ?? DEFAULT_AUTO_STAND_RADIUS_M;
  const directM = haversineMetersCoords(origin.lat, origin.lng, destination.lat, destination.lng);
  const activeStandIds = Array.from(new Set(graph.directedCorridors.flatMap((c) => c.stopIds))).sort();

  const nearestStand = (pt: NormalizedAutoPoint): { stand: AutoStandEntry; distanceM: number } | null => {
    let best: { stand: AutoStandEntry; distanceM: number } | null = null;
    for (const sid of activeStandIds) {
      const st = graph.stands[sid];
      const dm = Math.round(haversineMetersCoords(pt.lat, pt.lng, st.lat, st.lng));
      if (!best || dm < best.distanceM) best = { stand: st, distanceM: dm };
    }
    return best;
  };

  const diagnostics: CoverageDiagnostic[] = [];
  const nearO = nearestStand(origin);
  const nearD = nearestStand(destination);
  if (!nearO || nearO.distanceM > maxWalkM) {
    diagnostics.push({
      code: 'ORIGIN_OUTSIDE_AUTO_RADIUS',
      message: `Origin '${origin.name}' is outside the ${maxWalkM}m audited shared-auto stand radius${
        nearO ? ` (nearest audited stand: ${nearO.stand.name}, ${nearO.distanceM}m away).` : '.'
      }`,
      nearest_stand_name: nearO?.stand.name ?? null,
      nearest_stand_distance_m: nearO?.distanceM ?? null,
      radius_m: maxWalkM,
    });
  }
  if (!nearD || nearD.distanceM > maxWalkM) {
    diagnostics.push({
      code: 'DESTINATION_OUTSIDE_AUTO_RADIUS',
      message: `Destination '${destination.name}' is outside the ${maxWalkM}m audited shared-auto stand radius${
        nearD ? ` (nearest audited stand: ${nearD.stand.name}, ${nearD.distanceM}m away).` : '.'
      }`,
      nearest_stand_name: nearD?.stand.name ?? null,
      nearest_stand_distance_m: nearD?.distanceM ?? null,
      radius_m: maxWalkM,
    });
  }

  // 1. Direct shared-auto candidates
  const rawDirect: RawAutoCandidate[] = [];
  const seenPairs = new Set<string>();
  for (const corr of graph.directedCorridors) {
    const oHits: Array<{ idx: number; dm: number }> = [];
    const dHits: Array<{ idx: number; dm: number }> = [];
    corr.stopIds.forEach((sid, idx) => {
      const st = graph.stands[sid];
      const dmo = Math.round(haversineMetersCoords(origin.lat, origin.lng, st.lat, st.lng));
      const dmd = Math.round(haversineMetersCoords(destination.lat, destination.lng, st.lat, st.lng));
      if (dmo <= maxWalkM) oHits.push({ idx, dm: dmo });
      if (dmd <= maxWalkM) dHits.push({ idx, dm: dmd });
    });
    if (!oHits.length || !dHits.length) continue;

    let best: { i: number; j: number; wo: number; wd: number; cost: number } | null = null;
    for (const o of oHits) {
      const so = graph.stands[corr.stopIds[o.idx]];
      const boardToDest = haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng);
      if (o.dm > 350 && boardToDest > directM + 450) continue;
      for (const d of dHits) {
        if (d.idx <= o.idx) continue;
        const sd = graph.stands[corr.stopIds[d.idx]];
        const alightToDest = haversineMetersCoords(sd.lat, sd.lng, destination.lat, destination.lng);
        if (alightToDest >= boardToDest - 100) continue;
        if (directM > 0 && o.dm + d.dm >= directM * 0.9) continue;
        const cost = o.dm + d.dm + (d.idx - o.idx) * 45;
        if (!best || cost < best.cost) {
          best = { i: o.idx, j: d.idx, wo: o.dm, wd: d.dm, cost };
        }
      }
    }
    if (!best) continue;
    const segIds = corr.stopIds.slice(best.i, best.j + 1);
    const sOrig = graph.stands[segIds[0]];
    const sDest = graph.stands[segIds[segIds.length - 1]];
    const pKey = `${corr.routeId}|${sOrig.id}|${sDest.id}`;
    if (seenPairs.has(pKey)) continue;
    seenPairs.add(pKey);

    const autoLeg = buildAutoLeg(corr, segIds, graph.stands, '', best.wo, best.wd);
    if (!autoLeg) continue;
    const legs: TransitLeg[] = [];
    if (best.wo > 25) {
      legs.push(makeWalkLeg(0, origin.name, sOrig.name, origin.lat, origin.lng, sOrig.lat, sOrig.lng, best.wo, `Walk ${best.wo}m to ${sOrig.name}.`));
    }
    legs.push(autoLeg);
    if (best.wd > 25) {
      legs.push(makeWalkLeg(legs.length, sDest.name, destination.name, sDest.lat, sDest.lng, destination.lat, destination.lng, best.wd, `Walk ${best.wd}m from ${sDest.name} to ${destination.name}.`));
    }
    const { avail, verif, warnings } = assessAvailability([corr], Math.max(best.wo, best.wd), 0);
    const isPartial = verif === 'PARTIALLY_VERIFIED';
    rawDirect.push(
      assembleCandidate({
        routeId: `auto_direct_${deterministicHash(pKey)}`,
        title: `Shared Auto (${corr.routeName})`,
        corridorType: isPartial ? 'Partially Verified Shared Auto' : 'Confirmed Shared Auto',
        legs,
        summary: `${sOrig.name} → ${sDest.name} • ${isPartial ? 'Partially verified' : 'Confirmed operating'}`,
        explanation: `Direct shared auto on '${corr.routeName}' from ${sOrig.name} (${best.wo}m access) to ${sDest.name} (${best.wd}m exit). Corridor: ${verif}; Fare: ${autoLeg.fare_confidence}.`,
        availabilityConfidence: avail,
        corridorVerificationStatus: verif,
        warnings,
        isDirectAuto: true,
      })
    );
  }
  const directCandidates = dedupCandidates(rawDirect.filter((c) => validateCandidate(c, directM)));

  // 2. 1-transfer Auto -> Auto (only when no direct auto covers both points)
  const rawXfer: Array<{ score: number; cand: RawAutoCandidate }> = [];
  if (directCandidates.length === 0 && graph.directedCorridors.length >= 2) {
    const byPair = new Map<string, { score: number; cand: RawAutoCandidate }>();
    for (const c1 of graph.directedCorridors) {
      const oHits = c1.stopIds
        .slice(0, -1)
        .map((sid, idx) => ({ idx, dm: Math.round(haversineMetersCoords(origin.lat, origin.lng, graph.stands[sid].lat, graph.stands[sid].lng)) }))
        .filter((x) => x.dm <= maxWalkM);
      if (!oHits.length) continue;

      for (const c2 of graph.directedCorridors) {
        if (c1.routeId === c2.routeId) continue;
        const dHits = c2.stopIds
          .map((sid, idx) => ({ idx, dm: Math.round(haversineMetersCoords(destination.lat, destination.lng, graph.stands[sid].lat, graph.stands[sid].lng)) }))
          .filter((x) => x.idx > 0 && x.dm <= maxWalkM);
        if (!dHits.length) continue;

        for (const o of oHits) {
          const so = graph.stands[c1.stopIds[o.idx]];
          if (o.dm > 350 && haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng) > directM + 550) continue;
          for (const d of dHits) {
            const sEnd = graph.stands[c2.stopIds[d.idx]];
            for (let k1 = o.idx + 1; k1 < c1.stopIds.length; k1++) {
              const sid1 = c1.stopIds[k1];
              const st1 = graph.stands[sid1];
              if (haversineMetersCoords(so.lat, so.lng, st1.lat, st1.lng) < 250) continue;
              if (!makesForwardProgress(so.lat, so.lng, st1.lat, st1.lng, destination.lat, destination.lng, 150)) continue;
              if (directM > 0 && haversineMetersCoords(st1.lat, st1.lng, destination.lat, destination.lng) > directM + 350) continue;

              const neighbors = new Map((graph.transferLinks[sid1] || []).map((n) => [n.standId, n.walkM]));
              for (let k2 = 0; k2 < d.idx; k2++) {
                const sid2 = c2.stopIds[k2];
                const xferM = neighbors.get(sid2);
                if (xferM === undefined || xferM > MAX_TRANSFER_WALK_M) continue;
                const st2 = graph.stands[sid2];
                if (haversineMetersCoords(st2.lat, st2.lng, sEnd.lat, sEnd.lng) < 250) continue;
                if (!makesForwardProgress(st2.lat, st2.lng, sEnd.lat, sEnd.lng, destination.lat, destination.lng, 150)) continue;
                if (directM > 0 && o.dm + xferM + d.dm >= directM * 0.92) continue;

                const seg1 = c1.stopIds.slice(o.idx, k1 + 1);
                const seg2 = c2.stopIds.slice(k2, d.idx + 1);
                const seg1Set = new Set(seg1.slice(0, -1));
                if (seg2.slice(1).some((s) => seg1Set.has(s))) continue;

                const l1 = buildAutoLeg(c1, seg1, graph.stands, '_t1', o.dm);
                const l2 = buildAutoLeg(c2, seg2, graph.stands, '_t2', undefined, d.dm);
                if (!l1 || !l2) continue;
                const totDist = o.dm + (l1.distance_meters || 0) + xferM + (l2.distance_meters || 0) + d.dm;
                if (totDist > directM * 1.7 + 1200) continue;

                const score = l1.duration_minutes + l2.duration_minutes + (o.dm + xferM + d.dm) / 75;
                const pairKey = `${c1.routeId}|${c2.routeId}`;
                const prev = byPair.get(pairKey);
                if (prev && score >= prev.score) continue;

                const legs: TransitLeg[] = [];
                if (o.dm > 25) legs.push(makeWalkLeg(0, origin.name, so.name, origin.lat, origin.lng, so.lat, so.lng, o.dm, `Walk ${o.dm}m to ${so.name}.`));
                legs.push(l1);
                if (xferM > 25) legs.push(makeWalkLeg(legs.length, st1.name, st2.name, st1.lat, st1.lng, st2.lat, st2.lng, xferM, `Walk ${xferM}m to change shared auto at ${st2.name}.`));
                legs.push(l2);
                if (d.dm > 25) legs.push(makeWalkLeg(legs.length, sEnd.name, destination.name, sEnd.lat, sEnd.lng, destination.lat, destination.lng, d.dm, `Walk ${d.dm}m from ${sEnd.name} to ${destination.name}.`));

                const { avail, verif, warnings } = assessAvailability([c1, c2], Math.max(o.dm, d.dm), 1);
                const isPartial = verif === 'PARTIALLY_VERIFIED';
                byPair.set(pairKey, {
                  score,
                  cand: assembleCandidate({
                    routeId: `auto_xfer_${deterministicHash(`${c1.routeId}:${seg1[0]}>${seg1[seg1.length - 1]}|${c2.routeId}:${seg2[0]}>${seg2[seg2.length - 1]}`)}`,
                    title: `Shared Auto (${so.name} → ${st1.name} → ${sEnd.name})`,
                    corridorType: isPartial ? 'Partially Verified Shared Auto Transfer' : 'Confirmed Shared Auto Transfer',
                    legs,
                    summary: `Change auto at ${st1.name} • ${isPartial ? 'Partially verified' : 'Confirmed stands'}`,
                    explanation: `1-transfer shared auto via ${st1.name}: '${c1.routeName}' then '${c2.routeName}' (${xferM}m transfer walk).`,
                    availabilityConfidence: avail,
                    corridorVerificationStatus: verif,
                    warnings,
                  }),
                });
              }
            }
          }
        }
      }
    }
    rawXfer.push(...Array.from(byPair.values()).sort((a, b) => a.score - b.score).slice(0, 2));
  }
  const transferCandidates = dedupCandidates(rawXfer.map((x) => x.cand).filter((c) => validateCandidate(c, directM)));

  // 3. Multimodal Auto<->Metro & Auto<->Bus
  const rawMulti: RawAutoCandidate[] = [];
  if (directM >= 1400 && params.metroStations && params.metroFinder && params.busFinder) {
    const metroCands = params.metroCands || [];
    const busCands = params.busCands || [];
    const directBusNums = extractDirectBusNumbers(busCands);
    const metroVals = Object.values(params.metroStations);
    const minOrigMetroM = metroVals.length ? Math.min(...metroVals.map((s) => haversineMetersCoords(origin.lat, origin.lng, s.lat, s.lng))) : 1e9;
    const minDestMetroM = metroVals.length ? Math.min(...metroVals.map((s) => haversineMetersCoords(destination.lat, destination.lng, s.lat, s.lng))) : 1e9;
    const hasDirectShortMetro = metroCands.some((m) => m.total_transfers === 0 && m.total_walking_meters <= 650);

    // 3A. Auto -> Metro (up to 2 distinct hubs)
    if (!hasDirectShortMetro && minDestMetroM <= 1200) {
      const byHub = new Map<string, { score: number; cand: RawAutoCandidate }>();
      for (const corr of graph.directedCorridors) {
        for (let i = 0; i < corr.stopIds.length - 1; i++) {
          const so = graph.stands[corr.stopIds[i]];
          const wo = Math.round(haversineMetersCoords(origin.lat, origin.lng, so.lat, so.lng));
          if (wo > maxWalkM) continue;
          const soToDest = haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng);
          if (wo > 350 && soToDest > directM + 450) continue;
          for (let j = i + 1; j < corr.stopIds.length; j++) {
            const sd = graph.stands[corr.stopIds[j]];
            const sdToDest = haversineMetersCoords(sd.lat, sd.lng, destination.lat, destination.lng);
            if (sdToDest >= directM * 0.92 || sdToDest >= soToDest - 150) continue;
            const dMetro = Math.min(...metroVals.map((s) => haversineMetersCoords(sd.lat, sd.lng, s.lat, s.lng)));
            if (dMetro > 1000) continue;
            const mOpts = params.metroFinder({ id: `hub_${sd.id}`, name: sd.name, lat: sd.lat, lng: sd.lng }, destination);
            if (!mOpts.length) continue;
            const mBest = mOpts.reduce((a, b) => (b.total_duration_minutes < a.total_duration_minutes ? b : a));
            const aLeg = buildAutoLeg(corr, corr.stopIds.slice(i, j + 1), graph.stands, '_am', wo);
            if (!aLeg) continue;
            if (wo + (aLeg.distance_meters || 0) + mBest.total_distance_meters > directM * 1.7 + 1600) continue;
            const score = aLeg.duration_minutes + mBest.total_duration_minutes + wo / 75;
            const prev = byHub.get(sd.id);
            if (prev && score >= prev.score) continue;
            const legs: TransitLeg[] = [];
            if (wo > 25) legs.push(makeWalkLeg(0, origin.name, so.name, origin.lat, origin.lng, so.lat, so.lng, wo, `Walk ${wo}m to ${so.name}.`));
            legs.push(aLeg, ...mBest.legs);
            const { avail, verif, warnings } = assessAvailability([corr], wo, 1);
            byHub.set(sd.id, {
              score,
              cand: assembleCandidate({
                routeId: `mm_auto_metro_${deterministicHash(`${corr.routeId}|${so.id}>${sd.id}|${mBest.route_id}`)}`,
                title: `Shared Auto + Metro (via ${sd.name})`,
                corridorType: 'Multimodal Auto + Metro',
                legs,
                summary: `${so.name} → ${sd.name} (Auto) + Metro to ${destination.name}`,
                explanation: `Shared auto on '${corr.routeName}' to ${sd.name}, transferring to Metro toward ${destination.name}.`,
                availabilityConfidence: avail,
                corridorVerificationStatus: verif,
                warnings,
              }),
            });
          }
        }
      }
      rawMulti.push(...Array.from(byHub.values()).sort((a, b) => a.score - b.score).slice(0, 2).map((x) => x.cand));
    }

    // 3B. Metro -> Auto (independent of Auto -> Metro)
    if (!hasDirectShortMetro && minOrigMetroM <= 1200) {
      const byHub = new Map<string, { score: number; cand: RawAutoCandidate }>();
      for (const corr of graph.directedCorridors) {
        for (let j = 1; j < corr.stopIds.length; j++) {
          const sd = graph.stands[corr.stopIds[j]];
          const wd = Math.round(haversineMetersCoords(destination.lat, destination.lng, sd.lat, sd.lng));
          if (wd > maxWalkM) continue;
          for (let i = 0; i < j; i++) {
            const so = graph.stands[corr.stopIds[i]];
            const origToSo = haversineMetersCoords(origin.lat, origin.lng, so.lat, so.lng);
            const soToDest = haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng);
            if (origToSo >= directM * 0.92 || soToDest >= directM - 150) continue;
            const oMetro = Math.min(...metroVals.map((s) => haversineMetersCoords(so.lat, so.lng, s.lat, s.lng)));
            if (oMetro > 1000) continue;
            const mOpts = params.metroFinder(origin, { id: `hub_${so.id}`, name: so.name, lat: so.lat, lng: so.lng });
            if (!mOpts.length) continue;
            const mBest = mOpts.reduce((a, b) => (b.total_duration_minutes < a.total_duration_minutes ? b : a));
            const aLeg = buildAutoLeg(corr, corr.stopIds.slice(i, j + 1), graph.stands, '_ma', undefined, wd);
            if (!aLeg) continue;
            if (mBest.total_distance_meters + (aLeg.distance_meters || 0) + wd > directM * 1.7 + 1600) continue;
            const score = mBest.total_duration_minutes + aLeg.duration_minutes + wd / 75;
            const prev = byHub.get(so.id);
            if (prev && score >= prev.score) continue;
            const legs: TransitLeg[] = [...mBest.legs, aLeg];
            if (wd > 25) legs.push(makeWalkLeg(legs.length, sd.name, destination.name, sd.lat, sd.lng, destination.lat, destination.lng, wd, `Walk ${wd}m from ${sd.name} to ${destination.name}.`));
            const { avail, verif, warnings } = assessAvailability([corr], wd, 1);
            byHub.set(so.id, {
              score,
              cand: assembleCandidate({
                routeId: `mm_metro_auto_${deterministicHash(`${mBest.route_id}|${corr.routeId}|${so.id}>${sd.id}`)}`,
                title: `Metro + Shared Auto (via ${so.name})`,
                corridorType: 'Multimodal Metro + Auto',
                legs,
                summary: `Metro to ${so.name} + Shared Auto → ${sd.name}`,
                explanation: `Metro from ${origin.name} to ${so.name}, then shared auto on '${corr.routeName}' to ${sd.name}.`,
                availabilityConfidence: avail,
                corridorVerificationStatus: verif,
                warnings,
              }),
            });
          }
        }
      }
      rawMulti.push(...Array.from(byHub.values()).sort((a, b) => a.score - b.score).slice(0, 2).map((x) => x.cand));
    }

    // 3C. Auto -> Bus AND Bus -> Auto (anti-redundant-bus-transfer guard)
    if (directM >= 1800) {
      const bestDirectBusDur = busCands
        .filter((b) => b.total_transfers === 0)
        .reduce((m, b) => Math.min(m, b.total_duration_minutes), 9999);

      let bestAb: { score: number; cand: RawAutoCandidate } | null = null;
      for (const corr of graph.directedCorridors) {
        for (let i = 0; i < corr.stopIds.length - 1; i++) {
          const so = graph.stands[corr.stopIds[i]];
          const wo = Math.round(haversineMetersCoords(origin.lat, origin.lng, so.lat, so.lng));
          if (wo > maxWalkM) continue;
          const soToDest = haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng);
          if (wo > 350 && soToDest > directM + 450) continue;
          for (let j = i + 1; j < corr.stopIds.length; j++) {
            const sd = graph.stands[corr.stopIds[j]];
            const sdToDest = haversineMetersCoords(sd.lat, sd.lng, destination.lat, destination.lng);
            if (sdToDest >= directM * 0.92 || sdToDest >= soToDest - 150) continue;
            const bOpts = params
              .busFinder({ id: `hub_${sd.id}`, name: sd.name, lat: sd.lat, lng: sd.lng }, destination)
              .filter((b) => {
                const nums = extractDirectBusNumbers([b]);
                return !Array.from(nums).some((n) => directBusNums.has(n));
              });
            if (!bOpts.length) continue;
            const bBest = bOpts.reduce((a, b) => (b.total_duration_minutes < a.total_duration_minutes ? b : a));
            const aLeg = buildAutoLeg(corr, corr.stopIds.slice(i, j + 1), graph.stands, '_ab', wo);
            if (!aLeg) continue;
            if (wo + (aLeg.distance_meters || 0) + bBest.total_distance_meters > directM * 1.65 + 1400) continue;
            const totDur = aLeg.duration_minutes + bBest.total_duration_minutes + walkMinutes(wo);
            if (bestDirectBusDur < 9999 && totDur > bestDirectBusDur + 20) continue;
            if (bestAb && totDur >= bestAb.score) continue;
            const legs: TransitLeg[] = [];
            if (wo > 25) legs.push(makeWalkLeg(0, origin.name, so.name, origin.lat, origin.lng, so.lat, so.lng, wo, `Walk ${wo}m to ${so.name}.`));
            legs.push(aLeg, ...bBest.legs);
            const { avail, verif, warnings } = assessAvailability([corr], wo, 1);
            bestAb = {
              score: totDur,
              cand: assembleCandidate({
                routeId: `mm_auto_bus_${deterministicHash(`${corr.routeId}|${so.id}>${sd.id}|${bBest.route_id}`)}`,
                title: `Shared Auto + Bus (via ${sd.name})`,
                corridorType: 'Multimodal Auto + Bus',
                legs,
                summary: `${so.name} → ${sd.name} (Auto) + Bus to ${destination.name}`,
                explanation: `Shared auto on '${corr.routeName}' to ${sd.name}, transferring to verified bus toward ${destination.name}.`,
                availabilityConfidence: avail,
                corridorVerificationStatus: verif,
                warnings,
              }),
            };
          }
        }
      }
      if (bestAb) rawMulti.push(bestAb.cand);

      let bestBa: { score: number; cand: RawAutoCandidate } | null = null;
      for (const corr of graph.directedCorridors) {
        for (let j = 1; j < corr.stopIds.length; j++) {
          const sd = graph.stands[corr.stopIds[j]];
          const wd = Math.round(haversineMetersCoords(destination.lat, destination.lng, sd.lat, sd.lng));
          if (wd > maxWalkM) continue;
          for (let i = 0; i < j; i++) {
            const so = graph.stands[corr.stopIds[i]];
            const origToSo = haversineMetersCoords(origin.lat, origin.lng, so.lat, so.lng);
            const soToDest = haversineMetersCoords(so.lat, so.lng, destination.lat, destination.lng);
            if (origToSo >= directM * 0.92 || soToDest >= directM - 150) continue;
            const bOpts = params
              .busFinder(origin, { id: `hub_${so.id}`, name: so.name, lat: so.lat, lng: so.lng })
              .filter((b) => {
                const nums = extractDirectBusNumbers([b]);
                return !Array.from(nums).some((n) => directBusNums.has(n));
              });
            if (!bOpts.length) continue;
            const bBest = bOpts.reduce((a, b) => (b.total_duration_minutes < a.total_duration_minutes ? b : a));
            const aLeg = buildAutoLeg(corr, corr.stopIds.slice(i, j + 1), graph.stands, '_ba', undefined, wd);
            if (!aLeg) continue;
            if (bBest.total_distance_meters + (aLeg.distance_meters || 0) + wd > directM * 1.65 + 1400) continue;
            const totDur = bBest.total_duration_minutes + aLeg.duration_minutes + walkMinutes(wd);
            if (bestDirectBusDur < 9999 && totDur > bestDirectBusDur + 20) continue;
            if (bestBa && totDur >= bestBa.score) continue;
            const legs: TransitLeg[] = [...bBest.legs, aLeg];
            if (wd > 25) legs.push(makeWalkLeg(legs.length, sd.name, destination.name, sd.lat, sd.lng, destination.lat, destination.lng, wd, `Walk ${wd}m from ${sd.name} to ${destination.name}.`));
            const { avail, verif, warnings } = assessAvailability([corr], wd, 1);
            bestBa = {
              score: totDur,
              cand: assembleCandidate({
                routeId: `mm_bus_auto_${deterministicHash(`${bBest.route_id}|${corr.routeId}|${so.id}>${sd.id}`)}`,
                title: `Bus + Shared Auto (via ${so.name})`,
                corridorType: 'Multimodal Bus + Auto',
                legs,
                summary: `Bus to ${so.name} + Shared Auto → ${sd.name}`,
                explanation: `Verified bus to ${so.name}, then shared auto on '${corr.routeName}' to ${sd.name}.`,
                availabilityConfidence: avail,
                corridorVerificationStatus: verif,
                warnings,
              }),
            };
          }
        }
      }
      if (bestBa) rawMulti.push(bestBa.cand);
    }
  }
  const multimodalCandidates = dedupCandidates(rawMulti.filter((c) => validateCandidate(c, directM)));

  if (!directCandidates.length && !transferCandidates.length && !multimodalCandidates.length && !diagnostics.length) {
    diagnostics.push({
      code: 'NO_CONNECTED_AUTO_CORRIDOR',
      message: `No audited active shared-auto corridor connects '${origin.name}' to '${destination.name}' in the required direction (11 active audited corridors in dataset; unverified corridors are excluded).`,
      radius_m: maxWalkM,
    });
  }

  return { directCandidates, transferCandidates, multimodalCandidates, diagnostics };
}
