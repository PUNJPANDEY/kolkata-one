"""
Deterministic geographic distance & geometry helpers for KOLKATA ONE v1.2.0.
"""
import math
from typing import Dict, Optional, Sequence

from .models import AutoStand

ROAD_CIRCUITY_FACTOR = 1.18
WALK_SPEED_M_PER_MIN = 75.0
AUTO_AVG_SPEED_KMH = 18.0


def haversine_coords(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance in metres between two WGS84 coordinates."""
    r = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2.0) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2.0) ** 2
    return 2.0 * r * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))


def walk_minutes(distance_m: float) -> int:
    if distance_m <= 0:
        return 0
    return max(1, int(round(distance_m / WALK_SPEED_M_PER_MIN)))


def segment_road_distance_m(stop_ids: Sequence[str], stands: Dict[str, AutoStand]) -> int:
    if len(stop_ids) < 2:
        return 0
    total = 0
    for idx in range(len(stop_ids) - 1):
        sa = stands[stop_ids[idx]]
        sb = stands[stop_ids[idx + 1]]
        total += int(round(haversine_coords(sa.lat, sa.lng, sb.lat, sb.lng) * ROAD_CIRCUITY_FACTOR))
    return max(350, total)


def estimate_auto_duration_min(seg_dist_m: int, total_corr_dist_m: int, corridor_avg_min: Optional[int]) -> int:
    if corridor_avg_min and corridor_avg_min > 0 and total_corr_dist_m > 0:
        ratio = min(1.0, max(0.2, seg_dist_m / float(total_corr_dist_m)))
        return max(4, int(round(corridor_avg_min * ratio)))
    return max(5, int(round((seg_dist_m / 1000.0) / AUTO_AVG_SPEED_KMH * 60.0 + 3.0)))


def is_valid_lat_lng(lat: object, lng: object) -> bool:
    if not isinstance(lat, (int, float)) or not isinstance(lng, (int, float)):
        return False
    if math.isnan(lat) or math.isnan(lng) or math.isinf(lat) or math.isinf(lng):
        return False
    return -90.0 <= float(lat) <= 90.0 and -180.0 <= float(lng) <= 180.0


def makes_forward_progress(
    start_lat: float,
    start_lng: float,
    end_lat: float,
    end_lng: float,
    target_lat: float,
    target_lng: float,
    min_progress_m: float = 150.0,
) -> bool:
    d_before = haversine_coords(start_lat, start_lng, target_lat, target_lng)
    d_after = haversine_coords(end_lat, end_lng, target_lat, target_lng)
    return (d_before - d_after) >= min_progress_m
