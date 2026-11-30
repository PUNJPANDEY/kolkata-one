"""
Authoritative Shared-Auto Routing Engine Orchestrator for KOLKATA ONE v1.2.0.
Completely independent of MapLibre, WebGL, or any frontend rendering layer.
"""
import logging
from typing import Any, Callable, Dict, List, Optional, Sequence

from .dedup_ranker import deduplicate_candidates
from .generators import (
    generate_auto_multimodal_candidates,
    generate_auto_transfer_candidates,
    generate_direct_auto_candidates,
)
from .geo import haversine_coords
from .graph_loader import AutoRoutingGraph, build_auto_routing_graph
from .models import AutoRoutingResult, CoverageDiagnosticItem, NormalizedPoint
from .stand_discovery import (
    DEFAULT_STAND_ACCESS_RADIUS_M,
    discover_stands_within_radius,
    find_nearest_active_stand,
)
from .validator import validate_candidate

logger = logging.getLogger("kolkata_one.routing.engine")


class SharedAutoRoutingEngine:
    ENGINE_VERSION = "1.2.0"

    def __init__(self, auto_dataset: Dict[str, Any], allow_partially_verified: bool = True):
        self.graph: AutoRoutingGraph = build_auto_routing_graph(
            auto_dataset, allow_partially_verified=allow_partially_verified
        )

    def discover_auto_journeys(
        self,
        origin: NormalizedPoint,
        destination: NormalizedPoint,
        max_stand_walk_m: float = DEFAULT_STAND_ACCESS_RADIUS_M,
        metro_cands: Sequence[Dict[str, Any]] = (),
        bus_cands: Sequence[Dict[str, Any]] = (),
        metro_stations: Optional[Dict[str, Dict[str, Any]]] = None,
        metro_finder: Optional[Callable[[NormalizedPoint, NormalizedPoint], List[Dict[str, Any]]]] = None,
        bus_finder: Optional[Callable[[NormalizedPoint, NormalizedPoint], List[Dict[str, Any]]]] = None,
    ) -> AutoRoutingResult:
        direct_m = haversine_coords(origin.lat, origin.lng, destination.lat, destination.lng)
        origin_stands = discover_stands_within_radius(origin, self.graph, max_stand_walk_m)
        dest_stands = discover_stands_within_radius(destination, self.graph, max_stand_walk_m)

        diagnostics: List[CoverageDiagnosticItem] = []

        if not origin_stands:
            nearest_o = find_nearest_active_stand(origin, self.graph)
            diagnostics.append(
                CoverageDiagnosticItem(
                    code="ORIGIN_OUTSIDE_AUTO_RADIUS",
                    message=(
                        f"Origin '{origin.name}' is outside the {int(max_stand_walk_m)}m audited shared-auto stand radius"
                        + (
                            f" (nearest audited stand: {nearest_o.stand.name}, {nearest_o.distance_m}m away)."
                            if nearest_o
                            else "."
                        )
                    ),
                    nearest_stand_name=nearest_o.stand.name if nearest_o else None,
                    nearest_stand_distance_m=nearest_o.distance_m if nearest_o else None,
                    radius_m=int(max_stand_walk_m),
                )
            )

        if not dest_stands:
            nearest_d = find_nearest_active_stand(destination, self.graph)
            diagnostics.append(
                CoverageDiagnosticItem(
                    code="DESTINATION_OUTSIDE_AUTO_RADIUS",
                    message=(
                        f"Destination '{destination.name}' is outside the {int(max_stand_walk_m)}m audited shared-auto stand radius"
                        + (
                            f" (nearest audited stand: {nearest_d.stand.name}, {nearest_d.distance_m}m away)."
                            if nearest_d
                            else "."
                        )
                    ),
                    nearest_stand_name=nearest_d.stand.name if nearest_d else None,
                    nearest_stand_distance_m=nearest_d.distance_m if nearest_d else None,
                    radius_m=int(max_stand_walk_m),
                )
            )

        raw_direct = generate_direct_auto_candidates(origin, destination, self.graph, direct_m, max_stand_walk_m)
        direct_valid = deduplicate_candidates(
            [c for c in raw_direct if validate_candidate(c, origin, destination, direct_m)]
        )

        raw_xfer = generate_auto_transfer_candidates(
            origin, destination, self.graph, direct_m, has_direct_auto=len(direct_valid) > 0, max_stand_walk_m=max_stand_walk_m
        )
        xfer_valid = deduplicate_candidates(
            [c for c in raw_xfer if validate_candidate(c, origin, destination, direct_m)]
        )

        multi_valid: List[Dict[str, Any]] = []
        if metro_stations is not None and metro_finder is not None and bus_finder is not None:
            raw_multi = generate_auto_multimodal_candidates(
                origin=origin,
                destination=destination,
                graph=self.graph,
                direct_m=direct_m,
                metro_cands=metro_cands,
                bus_cands=bus_cands,
                metro_stations=metro_stations,
                metro_finder=metro_finder,
                bus_finder=bus_finder,
                max_stand_walk_m=max_stand_walk_m,
            )
            multi_valid = deduplicate_candidates(
                [c for c in raw_multi if validate_candidate(c, origin, destination, direct_m)]
            )

        if not direct_valid and not xfer_valid and not multi_valid and not diagnostics:
            diagnostics.append(
                CoverageDiagnosticItem(
                    code="NO_CONNECTED_AUTO_CORRIDOR",
                    message=(
                        f"No audited active shared-auto corridor connects '{origin.name}' to '{destination.name}' "
                        f"in the required direction (11 active audited corridors in dataset; unverified corridors are excluded)."
                    ),
                    radius_m=int(max_stand_walk_m),
                )
            )

        logger.info(
            "v1.2.0 AutoRouting: %s -> %s | direct=%d xfer=%d multimodal=%d diagnostics=%d",
            origin.name, destination.name, len(direct_valid), len(xfer_valid), len(multi_valid), len(diagnostics),
        )
        return AutoRoutingResult(
            direct_candidates=direct_valid,
            transfer_candidates=xfer_valid,
            multimodal_candidates=multi_valid,
            diagnostics=diagnostics,
        )
