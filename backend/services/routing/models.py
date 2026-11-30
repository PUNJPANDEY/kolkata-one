"""
Domain models for KOLKATA ONE v1.2.0 Shared-Auto Routing Engine.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple


@dataclass(frozen=True)
class NormalizedPoint:
    id: str
    name: str
    lat: float
    lng: float
    zone: str = "Kolkata Metropolitan"
    source: str = "geocoded"


@dataclass(frozen=True)
class AutoStand:
    id: str
    name: str
    lat: float
    lng: float


@dataclass(frozen=True)
class DirectedCorridor:
    route_id: str
    route_name: str
    operator: str
    stop_ids: Tuple[str, ...]
    direction_label: str
    is_reverse: bool
    bidirectional: bool
    verification_status: str  # VERIFIED | PARTIALLY_VERIFIED | UNVERIFIED
    service_status: str       # ACTIVE | UNVERIFIED | DISCONTINUED
    fare_status: str          # official | verified | estimated | unavailable
    fare_inr: Optional[float]
    fare_min_inr: Optional[float]
    fare_max_inr: Optional[float]
    fare_source: str
    fare_estimation_method: str
    source_name: str
    last_verified: str
    avg_duration_min: Optional[int]
    total_distance_m: int
    evidence_note: str
    audit_note: str


@dataclass(frozen=True)
class StandMatch:
    stand: AutoStand
    distance_m: int


@dataclass(frozen=True)
class FareAssessment:
    fare_confidence: str      # VERIFIED | ESTIMATED | UNAVAILABLE
    fare_type: str            # official | estimated | unavailable
    amount_inr: Optional[float]
    fare_min_inr: Optional[float]
    fare_max_inr: Optional[float]
    display_label: str
    pricing_source: str
    fare_conditions: str
    last_updated: str

    def to_fare_details_dict(self) -> Dict[str, Any]:
        return {
            "amount_inr": self.amount_inr,
            "fare_min_inr": self.fare_min_inr,
            "fare_max_inr": self.fare_max_inr,
            "fare_type": self.fare_type,
            "pricing_source": self.pricing_source,
            "fare_conditions": self.fare_conditions,
            "last_updated": self.last_updated,
            "fare_confidence": self.fare_confidence,
            "display_label": self.display_label,
        }


@dataclass(frozen=True)
class CoverageDiagnosticItem:
    code: str
    message: str
    nearest_stand_name: Optional[str] = None
    nearest_stand_distance_m: Optional[int] = None
    radius_m: int = 950

    def to_dict(self) -> Dict[str, Any]:
        return {
            "code": self.code,
            "message": self.message,
            "nearest_stand_name": self.nearest_stand_name,
            "nearest_stand_distance_m": self.nearest_stand_distance_m,
            "radius_m": self.radius_m,
        }


@dataclass
class AutoRoutingResult:
    direct_candidates: List[Dict[str, Any]] = field(default_factory=list)
    transfer_candidates: List[Dict[str, Any]] = field(default_factory=list)
    multimodal_candidates: List[Dict[str, Any]] = field(default_factory=list)
    diagnostics: List[CoverageDiagnosticItem] = field(default_factory=list)

    @property
    def all_auto_only(self) -> List[Dict[str, Any]]:
        return self.direct_candidates + self.transfer_candidates

    @property
    def all_candidates(self) -> List[Dict[str, Any]]:
        return self.direct_candidates + self.transfer_candidates + self.multimodal_candidates
