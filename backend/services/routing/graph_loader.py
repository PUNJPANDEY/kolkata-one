"""
Authoritative Directed Shared-Auto Routing Graph Loader for KOLKATA ONE v1.2.0.
Never invents stands, corridors, or reverse directions.
"""
import logging
from dataclasses import dataclass, field
from typing import Any, Dict, List, Tuple

from .geo import haversine_coords, is_valid_lat_lng, segment_road_distance_m
from .models import AutoStand, DirectedCorridor

logger = logging.getLogger("kolkata_one.routing.graph_loader")

MAX_TRANSFER_WALK_M = 350


@dataclass
class AutoRoutingGraph:
    dataset_version: str
    stands: Dict[str, AutoStand]
    directed_corridors: List[DirectedCorridor]
    excluded_corridors: List[Dict[str, Any]]
    transfer_links: Dict[str, List[Tuple[str, int]]] = field(default_factory=dict)


def build_auto_routing_graph(
    auto_dataset: Dict[str, Any],
    allow_partially_verified: bool = True,
) -> AutoRoutingGraph:
    if not isinstance(auto_dataset, dict):
        raise ValueError("Shared-auto dataset must be a JSON object.")

    meta = auto_dataset.get("meta") or {}
    dataset_version = str(meta.get("last_verified") or meta.get("source") or "kolkataAutos-v1.2.0")

    raw_stands = auto_dataset.get("stands")
    raw_corridors = auto_dataset.get("corridors")
    if not isinstance(raw_stands, dict) or not isinstance(raw_corridors, list):
        raise ValueError("Shared-auto dataset missing required 'stands' dict or 'corridors' list.")

    stands: Dict[str, AutoStand] = {}
    for sid, st in raw_stands.items():
        if not isinstance(st, dict):
            logger.warning("Skipping malformed auto stand entry: %s", sid)
            continue
        lat, lng = st.get("lat"), st.get("lng")
        if not is_valid_lat_lng(lat, lng):
            logger.warning("Skipping auto stand '%s' with invalid coordinates (%s, %s)", sid, lat, lng)
            continue
        stands[sid] = AutoStand(
            id=str(st.get("id") or sid),
            name=str(st.get("name") or sid),
            lat=float(lat),
            lng=float(lng),
        )

    allowed_verif = {"VERIFIED", "PARTIALLY_VERIFIED"} if allow_partially_verified else {"VERIFIED"}
    directed_corridors: List[DirectedCorridor] = []
    excluded_corridors: List[Dict[str, Any]] = []

    for corr in raw_corridors:
        if not isinstance(corr, dict):
            continue
        route_id = str(corr.get("route_id") or "")
        verif = str(corr.get("verification_status") or "UNVERIFIED").upper()
        svc = str(corr.get("service_status") or "UNVERIFIED").upper()
        stop_ids = list(corr.get("ordered_stop_ids") or corr.get("stop_ids") or [])

        if verif not in allowed_verif or svc != "ACTIVE":
            excluded_corridors.append({
                "route_id": route_id,
                "route_name": corr.get("route_name", route_id),
                "verification_status": verif,
                "service_status": svc,
                "reason": corr.get("audit_note") or corr.get("evidence_note") or f"Excluded ({verif}/{svc})",
            })
            continue

        if len(stop_ids) < 2 or any(sid not in stands for sid in stop_ids):
            missing = [sid for sid in stop_ids if sid not in stands]
            logger.warning("Excluding corridor '%s' due to missing/invalid stands: %s", route_id, missing)
            excluded_corridors.append({
                "route_id": route_id,
                "route_name": corr.get("route_name", route_id),
                "verification_status": verif,
                "service_status": svc,
                "reason": f"Missing or invalid stand coordinates: {', '.join(missing)}",
            })
            continue

        total_dist_m = segment_road_distance_m(stop_ids, stands)
        is_bidir = corr.get("bidirectional") is True

        def _make_directed(seq: List[str], is_rev: bool) -> DirectedCorridor:
            s_start, s_end = stands[seq[0]], stands[seq[-1]]
            return DirectedCorridor(
                route_id=route_id,
                route_name=str(corr.get("route_name") or route_id),
                operator=str(corr.get("operator") or "Kolkata Shared Auto Union"),
                stop_ids=tuple(seq),
                direction_label=f"{s_start.name} → {s_end.name}",
                is_reverse=is_rev,
                bidirectional=is_bidir,
                verification_status=verif,
                service_status=svc,
                fare_status=str(corr.get("fare_status") or "estimated").lower(),
                fare_inr=float(corr["fare_inr"]) if isinstance(corr.get("fare_inr"), (int, float)) else None,
                fare_min_inr=float(corr["fare_min_inr"]) if isinstance(corr.get("fare_min_inr"), (int, float)) else None,
                fare_max_inr=float(corr["fare_max_inr"]) if isinstance(corr.get("fare_max_inr"), (int, float)) else None,
                fare_source=str(corr.get("fare_source") or corr.get("source_name") or "Kolkata Shared Auto Registry"),
                fare_estimation_method=str(corr.get("fare_estimation_method") or ""),
                source_name=str(corr.get("source_name") or "Kolkata Shared Auto Registry"),
                last_verified=str(corr.get("last_verified") or meta.get("last_verified") or "2026-11-29"),
                avg_duration_min=int(corr["avg_duration_min"]) if isinstance(corr.get("avg_duration_min"), (int, float)) else None,
                total_distance_m=total_dist_m,
                evidence_note=str(corr.get("evidence_note") or ""),
                audit_note=str(corr.get("audit_note") or ""),
            )

        directed_corridors.append(_make_directed(stop_ids, False))
        if is_bidir:
            directed_corridors.append(_make_directed(list(reversed(stop_ids)), True))

    active_stand_ids = sorted({sid for c in directed_corridors for sid in c.stop_ids})
    transfer_links: Dict[str, List[Tuple[str, int]]] = {sid: [] for sid in active_stand_ids}
    for i, sid_a in enumerate(active_stand_ids):
        sa = stands[sid_a]
        transfer_links[sid_a].append((sid_a, 0))
        for sid_b in active_stand_ids[i + 1:]:
            sb = stands[sid_b]
            dm = int(round(haversine_coords(sa.lat, sa.lng, sb.lat, sb.lng)))
            if dm <= MAX_TRANSFER_WALK_M:
                transfer_links[sid_a].append((sid_b, dm))
                transfer_links[sid_b].append((sid_a, dm))

    return AutoRoutingGraph(
        dataset_version=dataset_version,
        stands=stands,
        directed_corridors=directed_corridors,
        excluded_corridors=excluded_corridors,
        transfer_links=transfer_links,
    )
