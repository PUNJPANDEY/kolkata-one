import { Coordinates, JourneyOption, LocationItem, NavigationStep, TransitMode } from '../types';

export interface RouteCheckpoint {
  cumulativeDistanceM: number;
  instruction: string;
  mode: TransitMode;
  lineName: string;
  legIndex: number;
  coordinates: Coordinates;
}

export interface FlattenedRouteNavigation {
  polyline: [number, number][];
  cumulativeDistancesM: number[];
  totalDistanceM: number;
  checkpoints: RouteCheckpoint[];
  legStartDistancesM: number[];
  legEndDistancesM: number[];
}

export interface RouteLandmarkRef {
  name: string;
  coordinates: Coordinates;
  routeDistanceM: number;
  offsetFromRouteM: number;
}

export interface NextInterchangeInfo {
  stopName: string;
  nextMode: TransitMode;
  nextLineName: string;
  distanceAwayM: number;
}

export interface NavigationProgressSnapshot {
  traveledDistanceM: number;
  remainingDistanceM: number;
  progressPercent: number;
  remainingMinutes: number;
  currentLegIndex: number;
  currentMode: TransitMode;
  currentLineName: string;
  nextStopLabel: string;
  nearbyLandmarkName: string | null;
  nextInterchange: NextInterchangeInfo | null;
  nextInstruction: string;
  distanceToNextStepM: number;
  snappedPosition: Coordinates;
  offRouteDistanceM: number;
  hasArrived: boolean;
}

interface KnownKolkataLandmark {
  name: string;
  coordinates: Coordinates;
}

/**
 * Curated verified Kolkata & Howrah geographic landmarks used strictly when
 * the selected route physically passes within 650 m of their coordinates.
 */
const KOLKATA_CORRIDOR_LANDMARKS: KnownKolkataLandmark[] = [
  { name: 'Howrah Railway Station', coordinates: { lat: 22.5828, lng: 88.3424 } },
  { name: 'Howrah Bridge (Rabindra Setu)', coordinates: { lat: 22.5851, lng: 88.3468 } },
  { name: 'Writers’ Building (BBD Bagh)', coordinates: { lat: 22.5736, lng: 88.3490 } },
  { name: 'Eden Gardens', coordinates: { lat: 22.5646, lng: 88.3433 } },
  { name: 'Shahid Minar / Esplanade', coordinates: { lat: 22.5653, lng: 88.3523 } },
  { name: 'Park Street Crossing', coordinates: { lat: 22.5518, lng: 88.3524 } },
  { name: 'Victoria Memorial', coordinates: { lat: 22.5448, lng: 88.3426 } },
  { name: 'College Street (Boi Para)', coordinates: { lat: 22.5726, lng: 88.3622 } },
  { name: 'Sealdah Railway Complex', coordinates: { lat: 22.5680, lng: 88.3711 } },
  { name: 'Manicktala Crossing', coordinates: { lat: 22.5858, lng: 88.3752 } },
  { name: 'Shyambazar Five-Point Crossing', coordinates: { lat: 22.6012, lng: 88.3736 } },
  { name: 'Bidhannagar / Ultadanga', coordinates: { lat: 22.5913, lng: 88.3910 } },
  { name: 'Salt Lake Stadium', coordinates: { lat: 22.5699, lng: 88.4048 } },
  { name: 'City Centre Salt Lake', coordinates: { lat: 22.5882, lng: 88.4077 } },
  { name: 'Karunamoyee', coordinates: { lat: 22.5864, lng: 88.4215 } },
  { name: 'Salt Lake Sector V', coordinates: { lat: 22.5809, lng: 88.4291 } },
  { name: 'Kalighat / Rashbehari', coordinates: { lat: 22.5174, lng: 88.3463 } },
  { name: 'Behala Chowrasta', coordinates: { lat: 22.4958, lng: 88.3186 } },
  { name: 'Garia More', coordinates: { lat: 22.4655, lng: 88.3932 } },
];

/** Great-circle Haversine distance in meters between two WGS84 points. */
export function haversineMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters: number): string {
  const m = Math.max(0, Math.round(meters));
  if (m < 1000) return `${m} m`;
  return `${(m / 1000).toFixed(m >= 10000 ? 1 : 2)} km`;
}

/**
 * Flatten a multi-leg JourneyOption into a continuous polyline, cumulative distance lookup,
 * and ordered navigation maneuver checkpoints for HUD step/GPS progress tracking.
 */
export function flattenJourneyNavigation(journey: JourneyOption): FlattenedRouteNavigation {
  const polyline: [number, number][] = [];
  const cumulativeDistancesM: number[] = [];
  const checkpoints: RouteCheckpoint[] = [];
  const legStartDistancesM: number[] = [];
  const legEndDistancesM: number[] = [];

  let runningDist = 0;

  journey.legs.forEach((leg, legIdx) => {
    const legPoints: [number, number][] =
      leg.geometry && leg.geometry.length >= 2
        ? leg.geometry
        : [
            [leg.from_coordinates.lat, leg.from_coordinates.lng],
            [leg.to_coordinates.lat, leg.to_coordinates.lng],
          ];

    const legStartDist = runningDist;
    legStartDistancesM.push(legStartDist);

    checkpoints.push({
      cumulativeDistanceM: legStartDist,
      instruction: leg.instructions,
      mode: leg.mode,
      lineName: leg.line_name,
      legIndex: legIdx,
      coordinates: leg.from_coordinates,
    });

    if (leg.steps && leg.steps.length > 0) {
      let stepDist = legStartDist;
      leg.steps.forEach((step: NavigationStep, sIdx: number) => {
        if (sIdx > 0 && step.instruction) {
          checkpoints.push({
            cumulativeDistanceM: stepDist,
            instruction: step.instruction,
            mode: leg.mode,
            lineName: leg.line_name,
            legIndex: legIdx,
            coordinates: step.coordinates,
          });
        }
        stepDist += step.distance_meters;
      });
    }

    const startPolyIdx = polyline.length;
    legPoints.forEach((pt, ptIdx) => {
      if (polyline.length === 0) {
        polyline.push(pt);
        cumulativeDistancesM.push(0);
      } else {
        const last = polyline[polyline.length - 1];
        if (ptIdx === 0 && Math.abs(last[0] - pt[0]) < 1e-6 && Math.abs(last[1] - pt[1]) < 1e-6) {
          return;
        }
        const segLen = haversineMeters(
          { lat: last[0], lng: last[1] },
          { lat: pt[0], lng: pt[1] }
        );
        runningDist += segLen;
        polyline.push(pt);
        cumulativeDistancesM.push(runningDist);
      }
    });

    // Expose genuine intermediate transit stops (e.g. Metro stations / Bus stops) as navigable steps
    if ((!leg.steps || leg.steps.length === 0) && leg.intermediate_stops && leg.intermediate_stops.length > 0) {
      const legSpanM = Math.max(0, runningDist - legStartDist);
      const count = leg.intermediate_stops.length;
      leg.intermediate_stops.forEach((stopName, idx) => {
        const frac = (idx + 1) / (count + 1);
        const targetDist = legStartDist + legSpanM * frac;
        const approxIdx = Math.min(
          polyline.length - 1,
          Math.max(startPolyIdx, Math.round(startPolyIdx + (polyline.length - 1 - startPolyIdx) * frac))
        );
        const coordPt = polyline[approxIdx];
        checkpoints.push({
          cumulativeDistanceM: targetDist,
          instruction: `Approaching ${stopName} (${leg.line_name.split('(')[0].trim()})`,
          mode: leg.mode,
          lineName: leg.line_name,
          legIndex: legIdx,
          coordinates: coordPt
            ? { lat: coordPt[0], lng: coordPt[1] }
            : leg.from_coordinates,
        });
      });
    }

    legEndDistancesM.push(runningDist);
  });

  const lastPt = polyline[polyline.length - 1];
  const lastLeg = journey.legs[journey.legs.length - 1];
  checkpoints.push({
    cumulativeDistanceM: runningDist,
    instruction: lastLeg ? `Arrive at ${lastLeg.to_stop}` : 'Arrived at destination',
    mode: lastLeg?.mode || 'walking',
    lineName: lastLeg?.line_name || 'Arrival',
    legIndex: Math.max(0, journey.legs.length - 1),
    coordinates: lastPt ? { lat: lastPt[0], lng: lastPt[1] } : { lat: 22.5726, lng: 88.3639 },
  });

  checkpoints.sort((a, b) => a.cumulativeDistanceM - b.cumulativeDistanceM);

  return {
    polyline,
    cumulativeDistancesM,
    totalDistanceM: Math.max(1, runningDist),
    checkpoints,
    legStartDistancesM,
    legEndDistancesM,
  };
}

/**
 * Finds only Kolkata landmarks and hubs whose real coordinates lie within 650 m
 * of the selected route polyline, ordered strictly by progression along the route.
 */
export function extractRouteRelevantLandmarks(
  nav: FlattenedRouteNavigation,
  allLocations: LocationItem[] = [],
  maxOffsetM = 650
): RouteLandmarkRef[] {
  if (nav.polyline.length === 0) return [];

  const pool = new Map<string, KnownKolkataLandmark>();
  for (const lm of KOLKATA_CORRIDOR_LANDMARKS) {
    pool.set(lm.name.toLowerCase(), lm);
  }
  for (const loc of allLocations) {
    const cleanName = loc.name.split('(')[0].trim();
    if (!pool.has(cleanName.toLowerCase())) {
      pool.set(cleanName.toLowerCase(), { name: cleanName, coordinates: loc.coordinates });
    }
  }

  const matched: RouteLandmarkRef[] = [];
  pool.forEach((lm) => {
    let bestOffset = Infinity;
    let bestRouteDist = 0;

    for (let i = 0; i < nav.polyline.length; i++) {
      const d = haversineMeters(lm.coordinates, {
        lat: nav.polyline[i][0],
        lng: nav.polyline[i][1],
      });
      if (d < bestOffset) {
        bestOffset = d;
        bestRouteDist = nav.cumulativeDistancesM[i] ?? 0;
      }
    }

    if (bestOffset <= maxOffsetM) {
      matched.push({
        name: lm.name,
        coordinates: lm.coordinates,
        routeDistanceM: bestRouteDist,
        offsetFromRouteM: Math.round(bestOffset),
      });
    }
  });

  matched.sort((a, b) => a.routeDistanceM - b.routeDistanceM);
  return matched;
}

/**
 * Computes snapshot from a genuine route progress distance (manual step advance
 * along the planned route OR orthogonal GPS projection when user grants location access).
 */
export function buildProgressSnapshot(
  nav: FlattenedRouteNavigation,
  journey: JourneyOption,
  traveledM: number,
  snappedPosition: Coordinates,
  offRouteDistanceM = 0,
  routeLandmarks: RouteLandmarkRef[] = []
): NavigationProgressSnapshot {
  const totalM = Math.max(1, nav.totalDistanceM);
  const clampedTraveled = Math.max(0, Math.min(totalM, traveledM));
  const remainingDistanceM = Math.max(0, totalM - clampedTraveled);
  const progressPercent = Math.min(100, Math.max(0, (clampedTraveled / totalM) * 100));
  const hasArrived = remainingDistanceM <= 30 || progressPercent >= 99.5;

  const remainingFraction = remainingDistanceM / totalM;
  const remainingMinutes = hasArrived
    ? 0
    : Math.max(1, Math.round(journey.total_duration_minutes * remainingFraction));

  let activeCp = nav.checkpoints[0];
  let nextCp = nav.checkpoints[nav.checkpoints.length - 1];

  for (let i = 0; i < nav.checkpoints.length; i++) {
    if (nav.checkpoints[i].cumulativeDistanceM <= clampedTraveled + 25) {
      activeCp = nav.checkpoints[i];
      nextCp = nav.checkpoints[Math.min(i + 1, nav.checkpoints.length - 1)];
    } else {
      nextCp = nav.checkpoints[i];
      break;
    }
  }

  const currentLeg = journey.legs[activeCp.legIndex] || journey.legs[0];
  const distanceToNextStepM = Math.max(0, nextCp.cumulativeDistanceM - clampedTraveled);

  // Next interchange: upcoming non-walking leg or mode change after current leg
  let nextInterchange: NextInterchangeInfo | null = null;
  for (let idx = activeCp.legIndex + 1; idx < journey.legs.length; idx++) {
    const upcomingLeg = journey.legs[idx];
    if (upcomingLeg.mode !== currentLeg?.mode || upcomingLeg.line_name !== currentLeg?.line_name) {
      const startM = nav.legStartDistancesM[idx] ?? clampedTraveled;
      nextInterchange = {
        stopName: upcomingLeg.from_stop,
        nextMode: upcomingLeg.mode,
        nextLineName: upcomingLeg.line_name,
        distanceAwayM: Math.max(0, startM - clampedTraveled),
      };
      break;
    }
  }

  // Next stop or relevant Kolkata landmark strictly ahead of current position along the route
  const upcomingLandmark = routeLandmarks.find(
    (lm) => lm.routeDistanceM > clampedTraveled + 120
  );
  let nextStopLabel = journey.legs[journey.legs.length - 1]?.to_stop || 'Destination';
  if (!hasArrived) {
    if (nextCp.instruction.startsWith('Approaching ')) {
      nextStopLabel = nextCp.instruction.replace(/^Approaching\s+/, '').replace(/\s*\([^)]*\)\s*$/, '');
    } else if (upcomingLandmark) {
      nextStopLabel = upcomingLandmark.name;
    } else {
      nextStopLabel = currentLeg?.to_stop || 'Destination';
    }
  }

  const nextInstruction = hasArrived
    ? `Arrived at ${journey.legs[journey.legs.length - 1]?.to_stop || 'Destination'}`
    : activeCp.instruction;

  return {
    traveledDistanceM: clampedTraveled,
    remainingDistanceM,
    progressPercent,
    remainingMinutes,
    currentLegIndex: activeCp.legIndex,
    currentMode: activeCp.mode,
    currentLineName: activeCp.lineName,
    nextStopLabel,
    nearbyLandmarkName: upcomingLandmark ? upcomingLandmark.name : null,
    nextInterchange,
    nextInstruction,
    distanceToNextStepM,
    snappedPosition,
    offRouteDistanceM,
    hasArrived,
  };
}

/**
 * Interpolate exact lat/lng along polyline for a given planned distance offset.
 */
export function interpolatePositionAtDistance(
  nav: FlattenedRouteNavigation,
  targetDistM: number
): Coordinates {
  if (nav.polyline.length === 0) return { lat: 22.5726, lng: 88.3639 };
  if (targetDistM <= 0) return { lat: nav.polyline[0][0], lng: nav.polyline[0][1] };
  if (targetDistM >= nav.totalDistanceM) {
    const last = nav.polyline[nav.polyline.length - 1];
    return { lat: last[0], lng: last[1] };
  }

  for (let i = 0; i < nav.cumulativeDistancesM.length - 1; i++) {
    const d0 = nav.cumulativeDistancesM[i];
    const d1 = nav.cumulativeDistancesM[i + 1];
    if (targetDistM >= d0 && targetDistM <= d1) {
      const segLen = Math.max(0.001, d1 - d0);
      const t = (targetDistM - d0) / segLen;
      const p0 = nav.polyline[i];
      const p1 = nav.polyline[i + 1];
      return {
        lat: p0[0] + (p1[0] - p0[0]) * t,
        lng: p0[1] + (p1[1] - p0[1]) * t,
      };
    }
  }

  const last = nav.polyline[nav.polyline.length - 1];
  return { lat: last[0], lng: last[1] };
}

/**
 * Project live GPS position orthogonally onto the closest route polyline segment
 * so Remaining Distance decreases genuinely as the user moves along the corridor.
 */
export function projectPositionOnRoute(
  gpsPos: Coordinates,
  nav: FlattenedRouteNavigation,
  journey: JourneyOption,
  routeLandmarks: RouteLandmarkRef[] = []
): NavigationProgressSnapshot {
  if (nav.polyline.length < 2) {
    const pos = nav.polyline[0]
      ? { lat: nav.polyline[0][0], lng: nav.polyline[0][1] }
      : gpsPos;
    return buildProgressSnapshot(nav, journey, 0, pos, haversineMeters(gpsPos, pos), routeLandmarks);
  }

  const cosLat = Math.cos((gpsPos.lat * Math.PI) / 180);
  let bestDistToSeg = Infinity;
  let bestTraveledM = 0;
  let bestSnapped: Coordinates = gpsPos;

  for (let i = 0; i < nav.polyline.length - 1; i++) {
    const a = { lat: nav.polyline[i][0], lng: nav.polyline[i][1] };
    const b = { lat: nav.polyline[i + 1][0], lng: nav.polyline[i + 1][1] };

    const ax = a.lng * cosLat;
    const ay = a.lat;
    const bx = b.lng * cosLat;
    const by = b.lat;
    const px = gpsPos.lng * cosLat;
    const py = gpsPos.lat;

    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    }

    const candidate: Coordinates = {
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
    };
    const dist = haversineMeters(gpsPos, candidate);
    if (dist < bestDistToSeg) {
      bestDistToSeg = dist;
      bestSnapped = candidate;
      const segStartM = nav.cumulativeDistancesM[i] ?? 0;
      const segEndM = nav.cumulativeDistancesM[i + 1] ?? segStartM;
      bestTraveledM = segStartM + (segEndM - segStartM) * t;
    }
  }

  return buildProgressSnapshot(nav, journey, bestTraveledM, bestSnapped, bestDistToSeg, routeLandmarks);
}
