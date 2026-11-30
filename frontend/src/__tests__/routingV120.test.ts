/**
 * KOLKATA ONE v1.2.0 — Frontend Client, Netlify Production Engine, Unavailable-Fare Null Integrity
 * (Shared Auto, Metro, Bus, Interchange, Taxi & Backbone Paths), Walking/Free Zero-Fare &
 * Map-Independence Regression Test Suite.
 * Executable with Vitest / tsx / Node test runner after `npm install` in frontend/.
 */
import { planDynamicJourney, RoutingApiError, validateJourneyPlanResponse } from '../services/routingService';
import { formatJourneyFareDisplay, formatLegFareDisplay } from '../services/fareUtils';
import { resolveConfidenceLevel } from '../components/DataConfidenceBadge';
import {
  buildAutoRoutingGraph,
  discoverSharedAutoJourneys,
  type AutosDatasetShape,
} from '../../netlify/functions/routing/sharedAutoEngine';
import {
  buildLegFareDetails,
  finalizeCandidate,
  resolveLegFare,
  rollupJourneyFareDetails,
  scoreAndRankOptions,
} from '../../netlify/functions/routing/multimodalEngine';
import type { FareDetails, JourneyOption, PlacePoint, PlanJourneyResponse, TransitLeg, TransitMode } from '../types';

const ORIGIN: PlacePoint = {
  id: 'gariahat_stand',
  name: 'Gariahat Junction',
  coordinates: { lat: 22.51944, lng: 88.36515 },
  zone: 'South Kolkata',
  source: 'verified_hub',
};

const DEST: PlacePoint = {
  id: 'park_circus_stand',
  name: 'Park Circus (7-Point)',
  coordinates: { lat: 22.54361, lng: 88.36676 },
  zone: 'South-Central Kolkata',
  source: 'verified_hub',
};

function assertStrictNull(val: unknown, label: string): void {
  if (val !== null) {
    throw new Error(`Expected ${label} to be strictly null, got ${JSON.stringify(val)}`);
  }
}

function assertEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`Expected ${label} to be ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function makeMockPlanResponse(option: JourneyOption): PlanJourneyResponse {
  return {
    engine_version: '1.2.0',
    dataset_version: '2026-11-29',
    origin: {
      id: ORIGIN.id,
      name: ORIGIN.name,
      category: 'transit_hub',
      coordinates: ORIGIN.coordinates,
      zone: ORIGIN.zone,
      description: '',
      available_modes: ['auto'],
      nearby_landmarks: [],
      surrounding_stops: [],
      accessibility: {
        wheelchair_accessible: true,
        tactile_paths: false,
        elevator_present: false,
        escalators: false,
        crowd_index: 'Moderate',
        data_confidence: 'VERIFIED',
      },
      data_status: 'VERIFIED',
    },
    destination: {
      id: DEST.id,
      name: DEST.name,
      category: 'transit_hub',
      coordinates: DEST.coordinates,
      zone: DEST.zone,
      description: '',
      available_modes: ['auto'],
      nearby_landmarks: [],
      surrounding_stops: [],
      accessibility: {
        wheelchair_accessible: true,
        tactile_paths: false,
        elevator_present: false,
        escalators: false,
        crowd_index: 'Moderate',
        data_confidence: 'VERIFIED',
      },
      data_status: 'VERIFIED',
    },
    preference_applied: 'Best Overall',
    total_options_found: 1,
    recommended_route_id: option.route_id,
    executive_explanation: 'Recommended route',
    options: [option],
    diagnostics: [],
    nearby_origin_feeder: [],
    nearby_destination_feeder: [],
    timestamp: '2026-11-30T15:59:00Z',
  };
}

function makeBaseLeg(mode: TransitMode, legId: string, fd?: FareDetails | null): TransitLeg {
  const resolved = resolveLegFare(mode, fd);
  return {
    leg_id: legId,
    mode,
    line_name: `Test ${mode.toUpperCase()} Service`,
    from_stop: ORIGIN.name,
    to_stop: DEST.name,
    from_coordinates: ORIGIN.coordinates,
    to_coordinates: DEST.coordinates,
    duration_minutes: 12,
    fare_inr: resolved.fare_inr,
    fare_details: resolved.fare_details,
    fare_confidence: resolved.fare_confidence,
    walking_meters: mode === 'walking' ? 280 : 0,
    distance_meters: mode === 'walking' ? 280 : 3200,
    instructions: `Travel by ${mode}.`,
    intermediate_stops: [],
    schedule_frequency_min: mode === 'walking' ? 0 : 8,
    crowd_status: 'Moderate',
    status_label: resolved.fare_confidence === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'VERIFIED',
  };
}

/**
 * 1. Exercises resolveLegFare, finalizeCandidate, rollupJourneyFareDetails, scoreAndRankOptions,
 *    and JSON serialization across ALL transport modes (metro, bus, taxi, auto, ferry, train, tram,
 *    and unknown/fallback modes) when underlying fare data is unavailable — verifying NO mode ever
 *    fabricates 10, 30, or 0 via `||` fallbacks.
 */
export function testAllModesUnavailableFareFallbackPaths(): void {
  const unavailableModes: TransitMode[] = ['metro', 'bus', 'taxi', 'auto', 'ferry', 'train', 'tram'];

  const unknownFd = buildLegFareDetails('unmapped_future_mode', 4.5);
  assertEqual(unknownFd.fare_type, 'unavailable', 'buildLegFareDetails unknown mode fare_type');
  assertEqual(unknownFd.fare_confidence, 'UNAVAILABLE', 'buildLegFareDetails unknown mode fare_confidence');
  assertStrictNull(unknownFd.amount_inr, 'buildLegFareDetails unknown mode amount_inr');
  assertStrictNull(unknownFd.fare_min_inr, 'buildLegFareDetails unknown mode fare_min_inr');
  assertStrictNull(unknownFd.fare_max_inr, 'buildLegFareDetails unknown mode fare_max_inr');

  for (const mode of unavailableModes) {
    // Pass unavailable FareDetails (and also undefined) to simulate missing/unavailable tariff slabs
    for (const inputFd of [unknownFd, undefined, null]) {
      const resolved = resolveLegFare(mode, inputFd);
      assertStrictNull(resolved.fare_inr, `${mode} resolveLegFare.fare_inr (must never become 10/30/0)`);
      assertEqual(resolved.fare_confidence, 'UNAVAILABLE', `${mode} resolveLegFare.fare_confidence`);
      assertEqual(resolved.fare_details.fare_type, 'unavailable', `${mode} fare_details.fare_type`);
      assertEqual(resolved.fare_details.fare_confidence, 'UNAVAILABLE', `${mode} fare_details.fare_confidence`);
      assertStrictNull(resolved.fare_details.amount_inr, `${mode} fare_details.amount_inr`);
      assertStrictNull(resolved.fare_details.fare_min_inr, `${mode} fare_details.fare_min_inr`);
      assertStrictNull(resolved.fare_details.fare_max_inr, `${mode} fare_details.fare_max_inr`);
    }

    // Exercise full pipeline: walk + unavailable mode leg -> finalizeCandidate -> scoreAndRankOptions -> JSON
    const walkLeg = makeBaseLeg('walking', `walk_${mode}`, buildLegFareDetails('walking', 0.25));
    const transitLeg = makeBaseLeg(mode, `${mode}_unavail`, unknownFd);
    const cand = finalizeCandidate(
      `test_${mode}_unavail`,
      `${mode.toUpperCase()} Unavailable Fare Test`,
      'Test Corridor',
      [walkLeg, transitLeg],
      false,
      `${mode} with unavailable fare`
    );

    assertStrictNull(cand.total_fare_inr, `${mode} finalizeCandidate.total_fare_inr`);
    assertStrictNull(cand.fare_details?.amount_inr, `${mode} finalizeCandidate.fare_details.amount_inr`);
    assertStrictNull(cand.fare_details?.fare_min_inr, `${mode} finalizeCandidate.fare_details.fare_min_inr`);
    assertStrictNull(cand.fare_details?.fare_max_inr, `${mode} finalizeCandidate.fare_details.fare_max_inr`);
    assertEqual(cand.fare_details?.fare_type, 'unavailable', `${mode} finalizeCandidate.fare_type`);
    assertEqual(cand.fare_confidence, 'UNAVAILABLE', `${mode} finalizeCandidate.fare_confidence`);

    const { options, executiveExplanation } = scoreAndRankOptions([cand], 'Best Overall');
    const serialized = JSON.parse(JSON.stringify(makeMockPlanResponse(options[0]))) as PlanJourneyResponse;
    const serOpt = serialized.options[0];
    const serTransitLeg = serOpt.legs.find((l) => l.mode === mode);
    if (!serTransitLeg) throw new Error(`Missing serialized ${mode} leg`);

    assertStrictNull(serTransitLeg.fare_inr, `serialized ${mode} TransitLeg.fare_inr`);
    assertStrictNull(serTransitLeg.fare_details?.amount_inr, `serialized ${mode} leg.fare_details.amount_inr`);
    assertStrictNull(serTransitLeg.fare_details?.fare_min_inr, `serialized ${mode} leg.fare_details.fare_min_inr`);
    assertStrictNull(serTransitLeg.fare_details?.fare_max_inr, `serialized ${mode} leg.fare_details.fare_max_inr`);
    assertStrictNull(serOpt.total_fare_inr, `serialized ${mode} JourneyOption.total_fare_inr`);
    assertStrictNull(serOpt.fare_details?.amount_inr, `serialized ${mode} option.fare_details.amount_inr`);
    assertStrictNull(serOpt.fare_details?.fare_min_inr, `serialized ${mode} option.fare_details.fare_min_inr`);
    assertStrictNull(serOpt.fare_details?.fare_max_inr, `serialized ${mode} option.fare_details.fare_max_inr`);
    assertEqual(formatJourneyFareDisplay(serOpt), 'Fare Unavailable', `${mode} UI journey fare display`);
    assertEqual(formatLegFareDisplay(serTransitLeg), 'Fare Unavailable', `${mode} UI leg fare display`);
    if (executiveExplanation.includes('₹0') || executiveExplanation.includes('Free')) {
      throw new Error(`${mode} executiveExplanation leaked ₹0/Free: ${executiveExplanation}`);
    }
  }
}

/**
 * 2. Shared-auto Netlify engine unavailable-fare null integrity across full discovery & JSON serialization.
 */
export function testNetlifyUnavailableFareNullIntegrity(): void {
  const unavailableDataset: AutosDatasetShape = {
    meta: { last_verified: '2026-11-30', source: 'Regression Test' },
    stands: {
      gariahat_stand: { id: 'gariahat_stand', name: 'Gariahat Auto Stand', lat: 22.51944, lng: 88.36515 },
      park_circus_stand: { id: 'park_circus_stand', name: 'Park Circus Auto Stand', lat: 22.54361, lng: 88.36676 },
    },
    corridors: [
      {
        route_id: 'auto_unavail_fare_ts_test',
        mode: 'auto',
        route_name: 'Gariahat – Park Circus Unavailable-Fare Test',
        operator: 'Test Union',
        ordered_stop_ids: ['gariahat_stand', 'park_circus_stand'],
        bidirectional: false,
        verification_status: 'VERIFIED',
        service_status: 'ACTIVE',
        fare_status: 'unavailable',
        fare_inr: null,
        fare_min_inr: null,
        fare_max_inr: null,
        fare_source: 'Unavailable in test',
        last_verified: '2026-11-30',
      },
    ],
  };

  const graph = buildAutoRoutingGraph(unavailableDataset, true);
  const discovery = discoverSharedAutoJourneys({
    origin: { id: ORIGIN.id, name: ORIGIN.name, lat: ORIGIN.coordinates.lat, lng: ORIGIN.coordinates.lng },
    destination: { id: DEST.id, name: DEST.name, lat: DEST.coordinates.lat, lng: DEST.coordinates.lng },
    graph,
  });

  assertEqual(discovery.directCandidates.length, 1, 'directCandidates.length');
  const rawCand = discovery.directCandidates[0];
  const rolledUp = rollupJourneyFareDetails(rawCand.legs);
  assertEqual(rolledUp.fare_type, 'unavailable', 'rollupJourneyFareDetails.fare_type');
  assertStrictNull(rolledUp.amount_inr, 'rollupJourneyFareDetails.amount_inr');
  assertStrictNull(rolledUp.fare_min_inr, 'rollupJourneyFareDetails.fare_min_inr');
  assertStrictNull(rolledUp.fare_max_inr, 'rollupJourneyFareDetails.fare_max_inr');

  const { options } = scoreAndRankOptions([rawCand], 'Best Overall');
  const serialized = JSON.parse(JSON.stringify(makeMockPlanResponse(options[0]))) as PlanJourneyResponse;
  const serOpt = serialized.options[0];
  const serLeg = serOpt.legs.find((l) => l.mode === 'auto');
  if (!serLeg) throw new Error('Expected serialized auto leg.');

  assertStrictNull(serLeg.fare_inr, 'serialized TransitLeg.fare_inr');
  assertStrictNull(serLeg.fare_details?.amount_inr, 'serialized leg.fare_details.amount_inr');
  assertStrictNull(serLeg.fare_details?.fare_min_inr, 'serialized leg.fare_details.fare_min_inr');
  assertStrictNull(serLeg.fare_details?.fare_max_inr, 'serialized leg.fare_details.fare_max_inr');
  assertStrictNull(serOpt.total_fare_inr, 'serialized JourneyOption.total_fare_inr');
  assertStrictNull(serOpt.fare_details?.amount_inr, 'serialized JourneyOption.fare_details.amount_inr');
  assertStrictNull(serOpt.fare_details?.fare_min_inr, 'serialized JourneyOption.fare_details.fare_min_inr');
  assertStrictNull(serOpt.fare_details?.fare_max_inr, 'serialized JourneyOption.fare_details.fare_max_inr');
  assertEqual(formatJourneyFareDisplay(serOpt), 'Fare Unavailable', 'formatJourneyFareDisplay');
  assertEqual(formatLegFareDisplay(serLeg), 'Fare Unavailable', 'formatLegFareDisplay');
  assertEqual(
    resolveConfidenceLevel(serOpt.fare_details, serOpt.data_confidence, false, serOpt.fare_confidence),
    'Fare Unavailable',
    'resolveConfidenceLevel'
  );
}

/**
 * 3. Legitimate walking-only journeys and genuinely free official legs must retain numeric 0.
 */
export function testWalkingOnlyAndFreeOfficialLegsRetainZeroFare(): void {
  // Walking-only journey
  const walkFd = buildLegFareDetails('walking', 0.28);
  const walkRes = resolveLegFare('walking', walkFd);
  assertEqual(walkRes.fare_inr, 0, 'walking resolveLegFare.fare_inr');
  assertEqual(walkRes.fare_confidence, 'VERIFIED', 'walking resolveLegFare.fare_confidence');

  const walkLeg = makeBaseLeg('walking', 'walk_only_0', walkFd);
  const walkCand = finalizeCandidate('walk_direct_test', 'Walk Direct', 'Pedestrian', [walkLeg], false, '280m walk');
  assertEqual(walkCand.total_fare_inr, 0, 'walking finalizeCandidate.total_fare_inr');
  assertEqual(walkCand.fare_details?.amount_inr, 0, 'walking fare_details.amount_inr');
  assertEqual(walkCand.fare_details?.fare_min_inr, 0, 'walking fare_details.fare_min_inr');
  assertEqual(walkCand.fare_details?.fare_max_inr, 0, 'walking fare_details.fare_max_inr');

  const { options: walkOpts } = scoreAndRankOptions([walkCand], 'Best Overall');
  assertEqual(walkOpts[0].total_fare_inr, 0, 'scored walking total_fare_inr');
  assertEqual(formatJourneyFareDisplay(walkOpts[0]), '₹0 (Free)', 'walking journey display');
  assertEqual(formatLegFareDisplay(walkLeg), 'Free', 'walking leg display');

  // Genuinely free official transit leg (e.g. official free interchange/shuttle with amount_inr: 0)
  const freeOfficialFd: FareDetails = {
    amount_inr: 0,
    fare_min_inr: 0,
    fare_max_inr: 0,
    fare_type: 'official',
    fare_confidence: 'VERIFIED',
    pricing_source: 'Official Free Campus Shuttle',
    fare_conditions: 'Free official service',
    last_updated: '2026-11-30',
  };
  const freeRes = resolveLegFare('bus', freeOfficialFd);
  assertEqual(freeRes.fare_inr, 0, 'free official leg fare_inr must preserve numeric 0');
  assertEqual(freeRes.fare_confidence, 'VERIFIED', 'free official leg fare_confidence');
  const freeLeg = makeBaseLeg('bus', 'free_shuttle_0', freeOfficialFd);
  const freeRollup = rollupJourneyFareDetails([freeLeg]);
  assertEqual(freeRollup.amount_inr, 0, 'free official rollup amount_inr');
  assertEqual(freeRollup.fare_type, 'official', 'free official rollup fare_type');
}

/**
 * 4. Map-independent frontend client & error-handling assertions.
 */
export async function runFrontendRoutingV120Assertions(): Promise<void> {
  testAllModesUnavailableFareFallbackPaths();
  testNetlifyUnavailableFareNullIntegrity();
  testWalkingOnlyAndFreeOfficialLegsRetainZeroFare();

  const walkLeg = makeBaseLeg('walking', 'w0', buildLegFareDetails('walking', 0.2));
  const busUnavailLeg = makeBaseLeg('bus', 'b0', buildLegFareDetails('unknown_mode', 3.0));
  const cand = finalizeCandidate('mm_unavail_client', 'Bus Unavailable Test', 'Test', [walkLeg, busUnavailLeg], false, 'Test');
  const { options } = scoreAndRankOptions([cand], 'Best Overall');
  const mockResp = makeMockPlanResponse(options[0]);

  const mockFetch = (async () =>
    new Response(JSON.stringify(mockResp), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as unknown as typeof fetch;

  const plan = await planDynamicJourney(ORIGIN, DEST, 'Best Overall', ['bus'], {
    fetchImpl: mockFetch,
    apiBase: 'http://127.0.0.1:8000/api',
  });
  assertEqual(plan.options.length, 1, 'plan.options.length');
  assertStrictNull(plan.options[0].total_fare_inr, 'client received total_fare_inr');

  let rejectedInvalid = false;
  try {
    await planDynamicJourney(
      { ...ORIGIN, coordinates: { lat: Number.NaN, lng: 88.39 } },
      DEST,
      'Best Overall',
      undefined,
      { fetchImpl: mockFetch, apiBase: 'http://127.0.0.1:8000/api' }
    );
  } catch (err) {
    rejectedInvalid = err instanceof RoutingApiError && err.code === 'INVALID_COORDINATES';
  }
  if (!rejectedInvalid) throw new Error('Expected INVALID_COORDINATES RoutingApiError.');

  let rejectedMalformed = false;
  try {
    validateJourneyPlanResponse({ unexpected: true });
  } catch (err) {
    rejectedMalformed = err instanceof RoutingApiError && err.code === 'MALFORMED_RESPONSE';
  }
  if (!rejectedMalformed) throw new Error('Expected MALFORMED_RESPONSE RoutingApiError.');
}
