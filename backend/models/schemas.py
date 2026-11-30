"""
Pydantic schemas for KOLKATA ONE v1.2.0 - Multimodal Urban Mobility Platform.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field


class Coordinates(BaseModel):
    lat: float
    lng: float


class SurroundingStop(BaseModel):
    id: str
    name: str
    mode: str
    distance_meters: int
    walking_min: int
    description: Optional[str] = None


class AccessibilityInfo(BaseModel):
    wheelchair_accessible: bool = True
    tactile_paths: bool = False
    elevator_present: bool = True
    escalators: bool = True
    crowd_index: str = "Moderate"
    data_confidence: str = "VERIFIED"


class Location(BaseModel):
    id: str
    name: str
    category: str
    coordinates: Coordinates
    zone: str
    description: str
    available_modes: List[str]
    nearby_landmarks: List[str]
    surrounding_stops: List[SurroundingStop] = []
    accessibility: AccessibilityInfo
    data_status: Literal["VERIFIED", "ESTIMATED", "SIMULATED"] = "VERIFIED"


class JourneyPreference(str):
    FASTEST = "Fastest"
    CHEAPEST = "Cheapest"
    LEAST_WALKING = "Least Walking"
    FEWEST_TRANSFERS = "Fewest Transfers"
    BEST_OVERALL = "Best Overall"


class DynamicPointInput(BaseModel):
    id: Optional[str] = None
    name: str
    coordinates: Coordinates
    zone: Optional[str] = "Kolkata Metropolitan"
    source: str = "geocoded"


class PlanJourneyRequest(BaseModel):
    origin_id: Optional[str] = None
    destination_id: Optional[str] = None
    origin: Optional[DynamicPointInput] = None
    destination: Optional[DynamicPointInput] = None
    preference: str = "Best Overall"
    departure_time: Optional[str] = "09:00"
    accessibility_needed: Optional[bool] = False
    allowed_modes: Optional[List[str]] = None
    max_walk_m: Optional[int] = Field(default=950, ge=100, le=2000)


class FareDetails(BaseModel):
    amount_inr: Optional[float] = None
    fare_min_inr: Optional[float] = None
    fare_max_inr: Optional[float] = None
    fare_type: Literal["official", "calculated", "estimated", "live", "unavailable"] = "estimated"
    pricing_source: str = "Estimated Corridor Tariff"
    fare_conditions: str = "Subject to standard transit conditions"
    last_updated: str = "2026-11-30"
    fare_confidence: Optional[Literal["VERIFIED", "ESTIMATED", "UNAVAILABLE"]] = None
    display_label: Optional[str] = None


class ModeFeasibilityItem(BaseModel):
    mode: str
    label: str
    status: Literal[
        "Available",
        "Can't go using this route",
        "No supported route found",
        "Fare unavailable",
        "Live data unavailable",
        "Route information incomplete",
    ]
    feasible: bool
    reason: str
    fare_display: str
    fare_type: str
    pricing_source: str
    estimated_duration_min: Optional[int] = None


class CoverageDiagnostic(BaseModel):
    code: str
    message: str
    nearest_stand_name: Optional[str] = None
    nearest_stand_distance_m: Optional[int] = None
    radius_m: int = 950


class TransitLeg(BaseModel):
    leg_id: str
    mode: str
    line_name: str
    from_stop: str
    to_stop: str
    from_coordinates: Coordinates
    to_coordinates: Coordinates
    duration_minutes: int
    fare_inr: Optional[float] = None
    fare_details: Optional[FareDetails] = None
    walking_meters: int = 0
    distance_meters: int = 0
    instructions: str
    intermediate_stops: List[str] = []
    schedule_frequency_min: int = 10
    crowd_status: str = "Moderate"
    status_label: Literal["VERIFIED", "ESTIMATED", "SIMULATED", "UNAVAILABLE"] = "VERIFIED"
    availability_confidence: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    fare_confidence: Optional[Literal["VERIFIED", "ESTIMATED", "UNAVAILABLE"]] = None
    corridor_verification_status: Optional[
        Literal["VERIFIED", "PARTIALLY_VERIFIED", "UNVERIFIED", "NOT_APPLICABLE"]
    ] = None
    warnings: List[str] = []
    geometry: Optional[List[List[float]]] = None
    icon: Optional[str] = None
    route_number: Optional[str] = None
    direction: Optional[str] = None
    stop_count: Optional[int] = None
    operator: Optional[str] = None
    service_category: Optional[str] = None
    boarding_stop_distance_m: Optional[int] = None
    alighting_stop_distance_m: Optional[int] = None


class JourneyOption(BaseModel):
    route_id: str
    title: str
    summary: str
    explanation: Optional[str] = None
    primary_modes: List[str]
    total_duration_minutes: int
    total_fare_inr: Optional[float] = None
    fare_details: Optional[FareDetails] = None
    total_walking_meters: int
    total_distance_meters: int = 0
    total_transfers: int
    jis_score: float = Field(..., description="Journey Intelligence Score out of 100")
    rank: int
    is_recommended: bool = False
    is_direct_auto: bool = False
    recommendation_reason: str
    advantages: List[str]
    disadvantages: List[str]
    sacrifices: str
    legs: List[TransitLeg]
    corridor_type: str = "Multimodal Transit"
    environmental_impact: str = "Low Carbon (Electric Transit)"
    data_confidence: str = "VERIFIED (Metro/Ferry) & ESTIMATED (Traffic)"
    availability_confidence: Optional[Literal["HIGH", "MEDIUM", "LOW"]] = None
    fare_confidence: Optional[Literal["VERIFIED", "ESTIMATED", "UNAVAILABLE"]] = None
    corridor_verification_status: Optional[
        Literal["VERIFIED", "PARTIALLY_VERIFIED", "UNVERIFIED", "NOT_APPLICABLE"]
    ] = None
    warnings: List[str] = []


class PlanJourneyResponse(BaseModel):
    engine_version: str = "1.2.0"
    dataset_version: str = "2026-11-29"
    origin: Location
    destination: Location
    preference_applied: str
    total_options_found: int
    recommended_route_id: str
    executive_explanation: str
    options: List[JourneyOption]
    mode_feasibility: List[ModeFeasibilityItem] = []
    diagnostics: List[CoverageDiagnostic] = []
    nearby_origin_feeder: List[SurroundingStop]
    nearby_destination_feeder: List[SurroundingStop]
    timestamp: str


class CorridorMetric(BaseModel):
    corridor_name: str
    origin_zone: str
    destination_zone: str
    daily_commuters_est: int
    avg_travel_time_min: int
    avg_transfers: float
    bottleneck_score: int
    primary_challenge: str
    recommended_intervention: str


class MobilityInsightsResponse(BaseModel):
    summary: str
    total_monitored_corridors: int
    busiest_peak_hours: str
    corridor_metrics: List[CorridorMetric]
    hourly_demand_trend: List[Dict[str, Any]]
    modal_share: List[Dict[str, Any]]
    transfer_friction_data: List[Dict[str, Any]]
    identified_gaps: List[Dict[str, Any]]
    disclaimer: str
