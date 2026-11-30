"""
Candidate quality validation for KOLKATA ONE v1.2.0.
"""
from typing import Any, Dict, List, Set

from .geo import is_valid_lat_lng
from .models import NormalizedPoint

MAX_TOTAL_WALK_M = 2300


def validate_candidate(
    cand: Dict[str, Any],
    origin: NormalizedPoint,
    destination: NormalizedPoint,
    direct_m: float,
) -> bool:
    legs = cand.get("legs") or []
    if not legs:
        return False

    for lg in legs:
        fc = lg.get("from_coordinates") or {}
        tc = lg.get("to_coordinates") or {}
        if not is_valid_lat_lng(fc.get("lat"), fc.get("lng")) or not is_valid_lat_lng(tc.get("lat"), tc.get("lng")):
            return False

    total_walk = int(cand.get("total_walking_meters", 0))
    if total_walk > MAX_TOTAL_WALK_M:
        return False
    if direct_m > 0 and total_walk >= direct_m * 0.95 and cand.get("primary_modes") != ["walking"]:
        return False

    seen_auto_corridors: Set[str] = set()
    visited_stops: List[str] = []
    for lg in legs:
        if lg.get("mode") == "auto":
            cid = str(lg.get("route_number") or lg.get("leg_id") or "")
            if cid in seen_auto_corridors:
                return False
            seen_auto_corridors.add(cid)
            if lg.get("from_stop") == lg.get("to_stop"):
                return False
        if lg.get("mode") != "walking":
            fs = str(lg.get("from_stop") or "")
            ts = str(lg.get("to_stop") or "")
            if ts in visited_stops:
                return False
            visited_stops.append(fs)

    total_dist = int(cand.get("total_distance_meters", 0))
    if direct_m > 0 and total_dist > direct_m * 2.2 + 1800:
        return False

    for lg in legs:
        if lg.get("mode") == "auto":
            fd = lg.get("fare_details") or {}
            if fd.get("fare_type") == "unavailable" or lg.get("fare_confidence") == "UNAVAILABLE":
                if (
                    lg.get("fare_inr") is not None
                    or fd.get("amount_inr") is not None
                    or fd.get("fare_min_inr") is not None
                    or fd.get("fare_max_inr") is not None
                ):
                    return False
            elif fd.get("amount_inr") == 0 or lg.get("fare_inr") == 0:
                return False

    c_fd = cand.get("fare_details") or {}
    if c_fd.get("fare_type") == "unavailable" or cand.get("fare_confidence") == "UNAVAILABLE":
        if (
            cand.get("total_fare_inr") is not None
            or c_fd.get("amount_inr") is not None
            or c_fd.get("fare_min_inr") is not None
            or c_fd.get("fare_max_inr") is not None
        ):
            return False

    return True
