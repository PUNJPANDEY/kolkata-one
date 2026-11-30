"""
Corridor matching and direction/reachability validation for KOLKATA ONE v1.2.0.
"""
from dataclasses import dataclass
from typing import List, Optional, Tuple

from .geo import haversine_coords
from .graph_loader import AutoRoutingGraph
from .models import DirectedCorridor, NormalizedPoint


@dataclass(frozen=True)
class DirectCorridorMatch:
    corridor: DirectedCorridor
    board_idx: int
    alight_idx: int
    walk_origin_m: int
    walk_dest_m: int

    @property
    def segment_stop_ids(self) -> Tuple[str, ...]:
        return self.corridor.stop_ids[self.board_idx : self.alight_idx + 1]


def match_direct_corridors(
    origin: NormalizedPoint,
    destination: NormalizedPoint,
    graph: AutoRoutingGraph,
    direct_m: float,
    max_stand_walk_m: float = 950.0,
) -> List[DirectCorridorMatch]:
    matches: List[DirectCorridorMatch] = []
    seen_pairs = set()

    for corr in graph.directed_corridors:
        o_hits: List[Tuple[int, int]] = []
        d_hits: List[Tuple[int, int]] = []
        for idx, sid in enumerate(corr.stop_ids):
            st = graph.stands[sid]
            dm_o = int(round(haversine_coords(origin.lat, origin.lng, st.lat, st.lng)))
            dm_d = int(round(haversine_coords(destination.lat, destination.lng, st.lat, st.lng)))
            if dm_o <= max_stand_walk_m:
                o_hits.append((idx, dm_o))
            if dm_d <= max_stand_walk_m:
                d_hits.append((idx, dm_d))

        if not o_hits or not d_hits:
            continue

        best: Optional[DirectCorridorMatch] = None
        best_cost = 10**9

        for i, wo in o_hits:
            s_o = graph.stands[corr.stop_ids[i]]
            board_to_dest = haversine_coords(s_o.lat, s_o.lng, destination.lat, destination.lng)
            if wo > 350 and board_to_dest > direct_m + 450:
                continue

            for j, wd in d_hits:
                if j <= i:
                    continue
                s_d = graph.stands[corr.stop_ids[j]]
                alight_to_dest = haversine_coords(s_d.lat, s_d.lng, destination.lat, destination.lng)
                if alight_to_dest >= board_to_dest - 100:
                    continue
                if direct_m > 0 and (wo + wd) >= direct_m * 0.90:
                    continue

                cost = wo + wd + (j - i) * 45
                if cost < best_cost:
                    best_cost = cost
                    best = DirectCorridorMatch(
                        corridor=corr,
                        board_idx=i,
                        alight_idx=j,
                        walk_origin_m=wo,
                        walk_dest_m=wd,
                    )

        if best is None:
            continue

        pair_key = (corr.route_id, corr.stop_ids[best.board_idx], corr.stop_ids[best.alight_idx])
        if pair_key in seen_pairs:
            continue
        seen_pairs.add(pair_key)
        matches.append(best)

    matches.sort(key=lambda m: (m.walk_origin_m + m.walk_dest_m, m.corridor.route_id))
    return matches
