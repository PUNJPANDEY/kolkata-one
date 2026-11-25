import { Coordinates, JourneyOption, NavigationStep, TransitMode } from '../types';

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
}

export interface NavigationProgressSnapshot {
  traveledDistanceM: number;
  remainingDistanceM: number;
  progressPercent: number;
  remainingMinutes: number;
  currentLegIndex: number;
  currentMode: TransitMode;
  currentLineName: string;
  nextInstruction: string;
  distanceToNextStepM: number;
  snappedPosition: Coordinates;
  offRouteDistanceM: number;
  hasArrived: boolean;
}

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
 * and ordered navigation maneuver checkpoints for live HUD progress tracking.
 */
export function flattenJourneyNavigation(journey: JourneyOption): FlattenedRouteNavigation {
  const polyline: [number, number][] = [];
  const cumulativeDistancesM: number[] = [];
  const checkpoints: RouteCheckpoint[] = [];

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

    // Add leg boarding/start checkpoint
    checkpoints.push({
      cumulativeDistanceM: legStartDist,
      instruction: leg.instructions,
      mode: leg.mode,
      lineName: leg.line_name,
      legIndex: legIdx,
      coordinates: leg.from_coordinates,
    });

    // If leg has detailed OSRM steps, append turn-by-turn checkpoints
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

    legPoints.forEach((pt, ptIdx) => {
      if (polyline.length === 0) {
        polyline.push(pt);
        cumulativeDistancesM.push(0);
      } else {
        const last = polyline[polyline.length - 1];
        // Avoid duplicating identical junction coordinate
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
  };
}

/**
 * Computes snapshot from a route progress fraction [0, 1] (used by Route Preview / Simulation
 * and as a shared formatter after GPS orthogonal projection).
 */
export function buildProgressSnapshot(
  nav: FlattenedRouteNavigation,
  journey: JourneyOption,
  traveledM: number,
  snappedPosition: Coordinates,
  offRouteDistanceM = 0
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

  // Find active checkpoint and next upcoming checkpoint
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

  const distanceToNextStepM = Math.max(0, nextCp.cumulativeDistanceM - clampedTraveled);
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
    nextInstruction,
    distanceToNextStepM,
    snappedPosition,
    offRouteDistanceM,
    hasArrived,
  };
}

/**
 * Interpolate exact lat/lng along polyline for a given traveled distance.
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
 * so Remaining Distance decreases dynamically as the user moves along the route.
 */
export function projectPositionOnRoute(
  gpsPos: Coordinates,
  nav: FlattenedRouteNavigation,
  journey: JourneyOption
): NavigationProgressSnapshot {
  if (nav.polyline.length < 2) {
    const pos = nav.polyline[0]
      ? { lat: nav.polyline[0][0], lng: nav.polyline[0][1] }
      : gpsPos;
    return buildProgressSnapshot(nav, journey, 0, pos, haversineMeters(gpsPos, pos));
  }

  const cosLat = Math.cos((gpsPos.lat * Math.PI) / 180);
  let bestDistToSeg = Infinity;
  let bestTraveledM = 0;
  let bestSnapped: Coordinates = gpsPos;

  for (let i = 0; i < nav.polyline.length - 1; i++) {
    const a = { lat: nav.polyline[i][0], lng: nav.polyline[i][1] };
    const b = { lat: nav.polyline[i + 1][0], lng: nav.polyline[i + 1][1] };

    // Local planar equirectangular projection in meters relative to A
    const bx = (b.lng - a.lng) * cosLat * 111320;
    const by = (b.lat - a.lat) * 110540;
    const px = (gpsPos.lng - a.lng) * cosLat * 111320;
    const py = (gpsPos.lat - a.lat) * 110540;

    const lenSq = bx * bx + by * by;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (px * bx + py * by) / lenSq)) : 0;

    const projCoord: Coordinates = {
      lat: a.lat + (b.lat - a.lat) * t,
      lng: a.lng + (b.lng - a.lng) * t,
    };
    const dToSeg = haversineMeters(gpsPos, projCoord);

    if (dToSeg < bestDistToSeg) {
      bestDistToSeg = dToSeg;
      const segStart = nav.cumulativeDistancesM[i];
      const segEnd = nav.cumulativeDistancesM[i + 1];
      bestTraveledM = segStart + (segEnd - segStart) * t;
      bestSnapped = projCoord;
    }
  }

  return buildProgressSnapshot(nav, journey, bestTraveledM, bestSnapped, bestDistToSeg);
}
