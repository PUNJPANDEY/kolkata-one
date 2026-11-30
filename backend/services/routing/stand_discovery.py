"""
Auto stand discovery and walking access/exit calculation for KOLKATA ONE v1.2.0.
"""
from typing import Dict, List, Optional, Set

from .geo import haversine_coords
from .graph_loader import AutoRoutingGraph
from .models import NormalizedPoint, StandMatch

DEFAULT_STAND_ACCESS_RADIUS_M = 950


def discover_stands_within_radius(
    point: NormalizedPoint,
    graph: AutoRoutingGraph,
    max_walk_m: float = DEFAULT_STAND_ACCESS_RADIUS_M,
) -> List[StandMatch]:
    active_ids: Set[str] = {sid for c in graph.directed_corridors for sid in c.stop_ids}
    matches: List[StandMatch] = []
    for sid in active_ids:
        st = graph.stands[sid]
        dm = int(round(haversine_coords(point.lat, point.lng, st.lat, st.lng)))
        if dm <= max_walk_m:
            matches.append(StandMatch(stand=st, distance_m=dm))
    matches.sort(key=lambda m: (m.distance_m, m.stand.id))
    return matches


def find_nearest_active_stand(
    point: NormalizedPoint,
    graph: AutoRoutingGraph,
) -> Optional[StandMatch]:
    active_ids: Set[str] = {sid for c in graph.directed_corridors for sid in c.stop_ids}
    best: Optional[StandMatch] = None
    for sid in sorted(active_ids):
        st = graph.stands[sid]
        dm = int(round(haversine_coords(point.lat, point.lng, st.lat, st.lng)))
        if best is None or dm < best.distance_m:
            best = StandMatch(stand=st, distance_m=dm)
    return best


def index_stand_distances(point: NormalizedPoint, graph: AutoRoutingGraph) -> Dict[str, int]:
    return {
        sid: int(round(haversine_coords(point.lat, point.lng, st.lat, st.lng)))
        for sid, st in graph.stands.items()
    }
