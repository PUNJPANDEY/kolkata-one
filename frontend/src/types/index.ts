export interface Coordinates {
  lat: number;
  lng: number;
}

export type TransitMode =
  | 'metro'
  | 'bus'
  | 'taxi'
  | 'auto'
  | 'tram'
  | 'train'
  | 'ferry'
  | 'walking';

export type DataConfidence = 'VERIFIED' | 'ESTIMATED' | 'SIMULATED' | 'UNAVAILABLE' | 'COMMUNITY_REPORTED';

export type ConfidenceBadgeLevel = 'Verified' | 'Estimated' | 'Community Reported';

export type PlaceSource =
  | 'verified_hub'
  | 'osm_place'
  | 'geocoded'
  | 'map_pick'
  | 'gps'
  | 'coordinates';

export interface PlaceAlternative {
  name: string;
  subtitle?: string;
  coordinates: Coordinates;
  distanceMeters?: number;
}

export interface PlacePoint {
  id: string;
  name: string;
  subtitle?: string;
  coordinates: Coordinates;
  zone: string;
  source: PlaceSource;
  available_modes?: string[];
  accuracyMeters?: number;
  nearbyAlternatives?: PlaceAlternative[];
}

export interface NavigationStep {
  instruction: string;
  distance_meters: number;
  duration_seconds: number;
  coordinates: Coordinates;
  maneuver_type?: string;
  mode: TransitMode;
  line_name?: string;
}

export interface SurroundingStop {
  id: string;
  name: string;
  mode: TransitMode;
  distance_meters: number;
  walking_min: number;
  description?: string;
}

export interface AccessibilityInfo {
  wheelchair_accessible: boolean;
  tactile_paths: boolean;
  elevator_present: boolean;
  escalators: boolean;
  crowd_index: 'Low' | 'Moderate' | 'High' | 'Severe';
  data_confidence: DataConfidence;
}

export interface LocationItem {
  id: string;
  name: string;
  category: string;
  coordinates: Coordinates;
  zone: string;
  description: string;
  available_modes: string[];
  nearby_landmarks: string[];
  surrounding_stops: SurroundingStop[];
  accessibility: AccessibilityInfo;
  data_status: DataConfidence;
}

export type AvailabilityConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type FareConfidence = 'VERIFIED' | 'ESTIMATED' | 'UNAVAILABLE';
export type CorridorVerificationStatus = 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'UNVERIFIED' | 'NOT_APPLICABLE';

export interface CoverageDiagnostic {
  code: string;
  message: string;
  nearest_stand_name?: string | null;
  nearest_stand_distance_m?: number | null;
  radius_m?: number;
}

export type FareType = 'official' | 'calculated' | 'estimated' | 'live' | 'unavailable';

export interface FareDetails {
  amount_inr?: number | null;
  fare_min_inr?: number | null;
  fare_max_inr?: number | null;
  fare_type: FareType;
  pricing_source: string;
  fare_conditions: string;
  last_updated: string;
  fare_confidence?: FareConfidence;
  display_label?: string;
}

export type FeasibilityStatus =
  | 'Available'
  | "Can't go using this route"
  | 'No supported route found'
  | 'Fare unavailable'
  | 'Live data unavailable'
  | 'Route information incomplete';

export interface ModeFeasibilityItem {
  mode: TransitMode | string;
  label: string;
  status: FeasibilityStatus;
  feasible: boolean;
  reason: string;
  fare_display: string;
  fare_type: FareType;
  pricing_source: string;
  estimated_duration_min?: number | null;
}

export interface TransitLeg {
  leg_id: string;
  mode: TransitMode;
  line_name: string;
  from_stop: string;
  to_stop: string;
  from_coordinates: Coordinates;
  to_coordinates: Coordinates;
  duration_minutes: number;
  fare_inr: number | null;
  fare_details?: FareDetails;
  walking_meters: number;
  distance_meters?: number;
  instructions: string;
  intermediate_stops: string[];
  schedule_frequency_min: number;
  crowd_status: string;
  status_label: DataConfidence;
  availability_confidence?: AvailabilityConfidence;
  fare_confidence?: FareConfidence;
  corridor_verification_status?: CorridorVerificationStatus;
  warnings?: string[];
  geometry?: [number, number][];
  steps?: NavigationStep[];
  route_number?: string;
  direction?: string;
  stop_count?: number;
  operator?: string;
  service_category?: string;
  boarding_stop_distance_m?: number;
  alighting_stop_distance_m?: number;
}

export interface JourneyOption {
  route_id: string;
  title: string;
  summary: string;
  primary_modes: string[];
  total_duration_minutes: number;
  total_fare_inr: number | null;
  fare_details?: FareDetails;
  total_walking_meters: number;
  total_distance_meters?: number;
  total_transfers: number;
  jis_score: number;
  rank: number;
  is_recommended: boolean;
  recommendation_reason: string;
  advantages: string[];
  disadvantages: string[];
  sacrifices: string;
  legs: TransitLeg[];
  corridor_type: string;
  environmental_impact: string;
  data_confidence: string;
  explanation?: string;
  is_direct_auto?: boolean;
  availability_confidence?: AvailabilityConfidence;
  fare_confidence?: FareConfidence;
  corridor_verification_status?: CorridorVerificationStatus;
  warnings?: string[];
}

export interface PlanJourneyResponse {
  engine_version?: string;
  dataset_version?: string;
  diagnostics?: CoverageDiagnostic[];
  origin: LocationItem;
  destination: LocationItem;
  preference_applied: string;
  total_options_found: number;
  recommended_route_id: string;
  executive_explanation: string;
  options: JourneyOption[];
  mode_feasibility?: ModeFeasibilityItem[];
  nearby_origin_feeder: SurroundingStop[];
  nearby_destination_feeder: SurroundingStop[];
  timestamp: string;
}

export interface CorridorMetric {
  corridor_name: string;
  origin_zone: string;
  destination_zone: string;
  daily_commuters_est: number;
  avg_travel_time_min: number;
  avg_transfers: number;
  bottleneck_score: number;
  primary_challenge: string;
  recommended_intervention: string;
}

export interface MobilityInsightsResponse {
  summary: string;
  total_monitored_corridors: number;
  busiest_peak_hours: string;
  corridor_metrics: CorridorMetric[];
  hourly_demand_trend: Array<{
    hour: string;
    ridership_index: number;
    congestion_pct: number;
    active_fleet_pct: number;
  }>;
  modal_share: Array<{
    mode: string;
    share_pct: number;
    growth_yoy: string;
    fill: string;
  }>;
  transfer_friction_data: Array<{
    corridor: string;
    avg_transfers: number;
    avg_wait_min: number;
    friction_score: number;
  }>;
  identified_gaps: Array<{
    id: string;
    severity: 'CRITICAL' | 'HIGH' | 'MODERATE';
    zone: string;
    title: string;
    metric: string;
    impact: string;
    solution: string;
  }>;
  disclaimer: string;
}
