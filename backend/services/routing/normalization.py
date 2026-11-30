"""
Input validation and normalization for KOLKATA ONE v1.2.0.
"""
from typing import Iterable, List, Optional, Set, Tuple

from .geo import haversine_coords, is_valid_lat_lng
from .models import NormalizedPoint

KOLKATA_BOUNDS = {
    "min_lat": 22.35,
    "max_lat": 22.85,
    "min_lng": 88.20,
    "max_lng": 88.65,
}

SUPPORTED_MODES: Set[str] = {
    "auto",
    "bus",
    "metro",
    "walk",
    "walking",
    "ferry",
    "train",
    "tram",
    "taxi",
}

PREFERENCE_ALIASES = {
    "fastest": "Fastest",
    "cheapest": "Cheapest",
    "least walking": "Least Walking",
    "least_walking": "Least Walking",
    "fewest transfers": "Fewest Transfers",
    "fewest_transfers": "Fewest Transfers",
    "best overall": "Best Overall",
    "balanced": "Best Overall",
    "direct_auto": "Best Overall",
}


class InputValidationError(ValueError):
    def __init__(self, code: str, message: str, status_code: int = 400):
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


def is_point_within_kolkata_bounds(lat: float, lng: float) -> bool:
    return (
        KOLKATA_BOUNDS["min_lat"] <= lat <= KOLKATA_BOUNDS["max_lat"]
        and KOLKATA_BOUNDS["min_lng"] <= lng <= KOLKATA_BOUNDS["max_lng"]
    )


def normalize_point(
    loc_id: Optional[str],
    name: str,
    lat: object,
    lng: object,
    zone: Optional[str] = None,
    source: str = "geocoded",
) -> NormalizedPoint:
    if not is_valid_lat_lng(lat, lng):
        raise InputValidationError(
            "INVALID_COORDINATES",
            f"Invalid coordinates ({lat}, {lng}) for '{name}'.",
            status_code=422,
        )
    f_lat, f_lng = float(lat), float(lng)
    clean_name = (name or "").strip() or f"Pinned Location ({f_lat:.4f}, {f_lng:.4f})"
    clean_id = (loc_id or "").strip() or f"dyn_{f_lat:.4f}_{f_lng:.4f}"
    return NormalizedPoint(
        id=clean_id,
        name=clean_name,
        lat=f_lat,
        lng=f_lng,
        zone=(zone or "Kolkata Metropolitan").strip(),
        source=source or "geocoded",
    )


def validate_origin_destination(origin: NormalizedPoint, destination: NormalizedPoint) -> Tuple[float, Optional[str]]:
    if not is_point_within_kolkata_bounds(origin.lat, origin.lng) or not is_point_within_kolkata_bounds(
        destination.lat, destination.lng
    ):
        raise InputValidationError(
            "OUTSIDE_SERVICE_AREA",
            "Kolkata One serves Kolkata & Howrah metropolitan area only. Selected coordinates are outside the Kolkata service area.",
            status_code=400,
        )
    direct_m = haversine_coords(origin.lat, origin.lng, destination.lat, destination.lng)
    if origin.id == destination.id or direct_m < 40.0:
        raise InputValidationError(
            "IDENTICAL_ORIGIN_DESTINATION",
            "Origin and Destination are identical or less than 40 meters apart.",
            status_code=400,
        )
    return direct_m, None


def normalize_allowed_modes(allowed_modes: Optional[Iterable[str]]) -> Optional[List[str]]:
    if not allowed_modes:
        return None
    normalized: List[str] = []
    for raw in allowed_modes:
        m = str(raw).strip().lower()
        if m == "walk":
            m = "walking"
        if m not in SUPPORTED_MODES:
            raise InputValidationError(
                "UNSUPPORTED_MODE",
                f"Unsupported transport mode '{raw}'.",
                status_code=422,
            )
        if m not in normalized:
            normalized.append(m)
    return normalized


def normalize_preference(preference: Optional[str]) -> str:
    if not preference:
        return "Best Overall"
    return PREFERENCE_ALIASES.get(preference.strip().lower(), preference.strip())
