"""
Candidate generators for KOLKATA ONE v1.2.0:
- Direct Shared Auto
- Auto -> Auto (1-transfer)
- Auto -> Metro & Metro -> Auto (independent, multi-candidate)
- Auto -> Bus & Bus -> Auto (independent, anti-redundant-bus-transfer guard)
"""
import hashlib
from typing import Any, Callable, Dict, List, Optional, Sequence, Set, Tuple

from .corridor_matcher import match_direct_corridors
from .fare_confidence import assess_auto_leg_fare, assess_availability_confidence, rollup_journey_fare
from .geo import (
    estimate_auto_duration_min,
    haversine_coords,
    makes_forward_progress,
    segment_road_distance_m,
    walk_minutes,
)
from .graph_loader import AutoRoutingGraph, MAX_TRANSFER_WALK_M
from .models import AutoStand, DirectedCorridor, NormalizedPoint


def _deterministic_id(prefix: str, signature: str) -> str:
    digest = hashlib.sha256(signature.encode("utf-8")).hexdigest()[:12]
    return f"{prefix}_{digest}"


def _extract_bus_route_numbers(cands: Sequence[Dict[str, Any]]) -> Set[str]:
    nums: Set[str] = set()
    for c in cands:
        if c.get("total_transfers", 0) != 0:
            continue
        for lg in c.get("legs") or []:
            if lg.get("mode") == "bus" and lg.get("route_number"):
                nums.add(str(lg["route_number"]).strip().upper())
    return nums


def make_walk_leg(
    idx: int,
    from_name: str,
    to_name: str,
    from_lat: float,
    from_lng: float,
    to_lat: float,
    to_lng: float,
    dist_m: int,
    instructions: str,
) -> Dict[str, Any]:
    dur = walk_minutes(dist_m)
    return {
        "leg_id": f"walk_{idx}_{dist_m}",
        "mode": "walking",
        "line_name": "Pedestrian Access",
        "from_stop": from_name,
        "to_stop": to_name,
        "from_coordinates": {"lat": from_lat, "lng": from_lng},
        "to_coordinates": {"lat": to_lat, "lng": to_lng},
        "duration_minutes": dur,
        "fare_inr": 0.0,
        "fare_details": {
            "amount_inr": 0.0,
            "fare_min_inr": 0.0,
            "fare_max_inr": 0.0,
            "fare_type": "official",
            "pricing_source": "Pedestrian Access",
            "fare_conditions": "No fare required",
            "last_updated": "2026-11-30",
        },
        "walking_meters": int(dist_m),
        "distance_meters": int(dist_m),
        "instructions": instructions,
        "intermediate_stops": [],
        "schedule_frequency_min": 0,
        "crowd_status": "Low",
        "status_label": "VERIFIED",
        "availability_confidence": "HIGH",
        "fare_confidence": "VERIFIED",
        "corridor_verification_status": "NOT_APPLICABLE",
        "warnings": [],
        "geometry": [[from_lat, from_lng], [to_lat, to_lng]],
    }


def build_auto_segment_leg(
    corridor: DirectedCorridor,
    seg_ids: Sequence[str],
    stands: Dict[str, AutoStand],
    leg_suffix: str = "",
    boarding_dist_m: Optional[int] = None,
    alighting_dist_m: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    if len(seg_ids) < 2 or any(sid not in stands for sid in seg_ids):
        return None
    s_orig, s_dest = stands[seg_ids[0]], stands[seg_ids[-1]]
    seg_dist_m = segment_road_distance_m(seg_ids, stands)
    dur_min = estimate_auto_duration_min(seg_dist_m, corridor.total_distance_m, corridor.avg_duration_min)
    fare_assess = assess_auto_leg_fare(
        corridor,
        seg_dist_km=seg_dist_m / 1000.0,
        total_corr_km=corridor.total_distance_m / 1000.0,
    )
    avail_conf, verif_status, warnings = assess_availability_confidence(
        [corridor], max_walk_access_m=max(boarding_dist_m or 0, alighting_dist_m or 0), transfer_count=0
    )
    is_partial = verif_status == "PARTIALLY_VERIFIED"
    status_text = "Partially Verified Corridor" if is_partial else "Confirmed Shared Auto Stand"
    fare_val: Optional[float] = float(fare_assess.amount_inr) if fare_assess.amount_inr is not None else None

    return {
        "leg_id": f"auto_{corridor.route_id}{leg_suffix}",
        "mode": "auto",
        "line_name": corridor.route_name,
        "route_number": corridor.route_id,
        "direction": f"{s_orig.name} → {s_dest.name}",
        "stop_count": len(seg_ids) - 1,
        "operator": corridor.operator,
        "service_category": status_text,
        "from_stop": s_orig.name,
        "to_stop": s_dest.name,
        "from_stop_id": s_orig.id,
        "to_stop_id": s_dest.id,
        "from_coordinates": {"lat": s_orig.lat, "lng": s_orig.lng},
        "to_coordinates": {"lat": s_dest.lat, "lng": s_dest.lng},
        "duration_minutes": dur_min,
        "fare_inr": fare_val,
        "fare_details": fare_assess.to_fare_details_dict(),
        "walking_meters": 0,
        "distance_meters": seg_dist_m,
        "boarding_stop_distance_m": boarding_dist_m,
        "alighting_stop_distance_m": alighting_dist_m,
        "instructions": (
            f"Board shared auto ({corridor.route_name}) at {s_orig.name} "
            f"and alight at {s_dest.name}."
        ),
        "intermediate_stops": [stands[sid].name for sid in seg_ids[1:-1]],
        "schedule_frequency_min": 5,
        "crowd_status": "Moderate",
        "status_label": (
            "UNAVAILABLE"
            if fare_assess.fare_confidence == "UNAVAILABLE"
            else ("VERIFIED" if fare_assess.fare_confidence == "VERIFIED" and not is_partial else "ESTIMATED")
        ),
        "availability_confidence": avail_conf,
        "fare_confidence": fare_assess.fare_confidence,
        "corridor_verification_status": verif_status,
        "warnings": warnings,
        "geometry": [[stands[sid].lat, stands[sid].lng] for sid in seg_ids],
    }


def assemble_candidate(
    route_id: str,
    title: str,
    corridor_type: str,
    legs: List[Dict[str, Any]],
    summary: str,
    explanation: str,
    availability_confidence: str,
    corridor_verification_status: str,
    warnings: List[str],
    is_direct_auto: bool = False,
) -> Dict[str, Any]:
    total_dur = sum(int(lg.get("duration_minutes", 0)) for lg in legs)
    total_walk = sum(int(lg.get("walking_meters", 0)) for lg in legs)
    total_dist = sum(int(lg.get("distance_meters", 0)) for lg in legs)
    transit_legs = [lg for lg in legs if lg.get("mode") != "walking"]
    transfers = max(0, len(transit_legs) - 1)
    primary_modes: List[str] = []
    for lg in transit_legs:
        m = lg["mode"]
        if m not in primary_modes:
            primary_modes.append(m)
    if not primary_modes:
        primary_modes = ["walking"]

    total_fare, fare_details, fare_conf = rollup_journey_fare(legs)

    env_impact = (
        "Low Carbon (Metro + Shared Feeder)"
        if "metro" in primary_modes
        else "Shared Low-Footprint Road Feeder"
    )
    verif_prefix = (
        "Confirmed Operating Stand Corridor"
        if corridor_verification_status == "VERIFIED"
        else "Partially Verified Shared Auto"
    )
    data_conf = f"{verif_prefix} • {fare_details['pricing_source']}"

    return {
        "route_id": route_id,
        "title": title,
        "summary": summary,
        "explanation": explanation,
        "primary_modes": primary_modes,
        "total_duration_minutes": total_dur,
        "total_fare_inr": total_fare,
        "fare_details": fare_details,
        "total_walking_meters": total_walk,
        "total_distance_meters": total_dist,
        "total_transfers": transfers,
        "legs": legs,
        "corridor_type": corridor_type,
        "environmental_impact": env_impact,
        "data_confidence": data_conf,
        "availability_confidence": availability_confidence,
        "fare_confidence": fare_conf,
        "corridor_verification_status": corridor_verification_status,
        "is_direct_auto": is_direct_auto,
        "warnings": list(dict.fromkeys(warnings)),
        "_unverified": False,
    }


def generate_direct_auto_candidates(
    origin: NormalizedPoint,
    destination: NormalizedPoint,
    graph: AutoRoutingGraph,
    direct_m: float,
    max_stand_walk_m: float = 950.0,
) -> List[Dict[str, Any]]:
    matches = match_direct_corridors(origin, destination, graph, direct_m, max_stand_walk_m)
    candidates: List[Dict[str, Any]] = []

    for m in matches:
        seg_ids = m.segment_stop_ids
        s_orig = graph.stands[seg_ids[0]]
        s_dest = graph.stands[seg_ids[-1]]
        auto_leg = build_auto_segment_leg(
            m.corridor, seg_ids, graph.stands, leg_suffix="", boarding_dist_m=m.walk_origin_m, alighting_dist_m=m.walk_dest_m
        )
        if not auto_leg:
            continue

        legs: List[Dict[str, Any]] = []
        if m.walk_origin_m > 25:
            legs.append(make_walk_leg(0, origin.name, s_orig.name, origin.lat, origin.lng, s_orig.lat, s_orig.lng, m.walk_origin_m, f"Walk {m.walk_origin_m}m to {s_orig.name}."))
        legs.append(auto_leg)
        if m.walk_dest_m > 25:
            legs.append(make_walk_leg(len(legs), s_dest.name, destination.name, s_dest.lat, s_dest.lng, destination.lat, destination.lng, m.walk_dest_m, f"Walk {m.walk_dest_m}m from {s_dest.name} to {destination.name}."))

        avail_conf, verif_status, warnings = assess_availability_confidence(
            [m.corridor], max_walk_access_m=max(m.walk_origin_m, m.walk_dest_m), transfer_count=0
        )
        is_partial = verif_status == "PARTIALLY_VERIFIED"
        route_id = _deterministic_id("auto_direct", f"{m.corridor.route_id}|{s_orig.id}|{s_dest.id}")
        explanation = (
            f"Direct shared auto on '{m.corridor.route_name}' from {s_orig.name} ({m.walk_origin_m}m access) "
            f"to {s_dest.name} ({m.walk_dest_m}m exit). "
            f"Corridor status: {verif_status}; fare confidence: {auto_leg['fare_confidence']}."
        )
        candidates.append(
            assemble_candidate(
                route_id=route_id,
                title=f"Shared Auto ({m.corridor.route_name})",
                corridor_type="Partially Verified Shared Auto" if is_partial else "Confirmed Shared Auto",
                legs=legs,
                summary=f"{s_orig.name} → {s_dest.name} • {'Partially verified' if is_partial else 'Confirmed operating'}",
                explanation=explanation,
                availability_confidence=avail_conf,
                corridor_verification_status=verif_status,
                warnings=warnings,
                is_direct_auto=True,
            )
        )
    return candidates


def generate_auto_transfer_candidates(
    origin: NormalizedPoint,
    destination: NormalizedPoint,
    graph: AutoRoutingGraph,
    direct_m: float,
    has_direct_auto: bool,
    max_stand_walk_m: float = 950.0,
) -> List[Dict[str, Any]]:
    if has_direct_auto or len(graph.directed_corridors) < 2:
        return []

    raw_best: Dict[Tuple[str, str], Tuple[float, Dict[str, Any]]] = {}

    for c1 in graph.directed_corridors:
        o_hits = []
        for idx, sid in enumerate(c1.stop_ids[:-1]):
            st = graph.stands[sid]
            dm = int(round(haversine_coords(origin.lat, origin.lng, st.lat, st.lng)))
            if dm <= max_stand_walk_m:
                o_hits.append((idx, dm))
        if not o_hits:
            continue

        for c2 in graph.directed_corridors:
            if c1.route_id == c2.route_id:
                continue
            d_hits = []
            for idx, sid in enumerate(c2.stop_ids):
                if idx == 0:
                    continue
                st = graph.stands[sid]
                dm = int(round(haversine_coords(destination.lat, destination.lng, st.lat, st.lng)))
                if dm <= max_stand_walk_m:
                    d_hits.append((idx, dm))
            if not d_hits:
                continue

            for i1, wo in o_hits:
                s_o = graph.stands[c1.stop_ids[i1]]
                if wo > 350 and haversine_coords(s_o.lat, s_o.lng, destination.lat, destination.lng) > direct_m + 550:
                    continue

                for j2, wd in d_hits:
                    s_end = graph.stands[c2.stop_ids[j2]]
                    for k1 in range(i1 + 1, len(c1.stop_ids)):
                        sid1 = c1.stop_ids[k1]
                        st1 = graph.stands[sid1]
                        if haversine_coords(s_o.lat, s_o.lng, st1.lat, st1.lng) < 250:
                            continue
                        if not makes_forward_progress(s_o.lat, s_o.lng, st1.lat, st1.lng, destination.lat, destination.lng, 150.0):
                            continue
                        if direct_m > 0 and haversine_coords(st1.lat, st1.lng, destination.lat, destination.lng) > direct_m + 350:
                            continue

                        valid_neighbors = dict(graph.transfer_links.get(sid1, []))
                        for k2 in range(0, j2):
                            sid2 = c2.stop_ids[k2]
                            if sid2 not in valid_neighbors:
                                continue
                            xfer_m = valid_neighbors[sid2]
                            if xfer_m > MAX_TRANSFER_WALK_M:
                                continue
                            st2 = graph.stands[sid2]
                            if haversine_coords(st2.lat, st2.lng, s_end.lat, s_end.lng) < 250:
                                continue
                            if not makes_forward_progress(st2.lat, st2.lng, s_end.lat, s_end.lng, destination.lat, destination.lng, 150.0):
                                continue
                            if direct_m > 0 and (wo + xfer_m + wd) >= direct_m * 0.92:
                                continue

                            seg1 = c1.stop_ids[i1 : k1 + 1]
                            seg2 = c2.stop_ids[k2 : j2 + 1]
                            if set(seg1[:-1]) & set(seg2[1:]):
                                continue

                            l1 = build_auto_segment_leg(c1, seg1, graph.stands, "_t1", boarding_dist_m=wo)
                            l2 = build_auto_segment_leg(c2, seg2, graph.stands, "_t2", alighting_dist_m=wd)
                            if not l1 or not l2:
                                continue

                            tot_dist = wo + l1["distance_meters"] + xfer_m + l2["distance_meters"] + wd
                            if tot_dist > direct_m * 1.7 + 1200:
                                continue

                            score = l1["duration_minutes"] + l2["duration_minutes"] + (wo + xfer_m + wd) / 75.0
                            pair_key = (c1.route_id, c2.route_id)
                            if pair_key in raw_best and score >= raw_best[pair_key][0]:
                                continue

                            t_legs: List[Dict[str, Any]] = []
                            if wo > 25:
                                t_legs.append(make_walk_leg(0, origin.name, s_o.name, origin.lat, origin.lng, s_o.lat, s_o.lng, wo, f"Walk {wo}m to {s_o.name}."))
                            t_legs.append(l1)
                            if xfer_m > 25:
                                t_legs.append(make_walk_leg(len(t_legs), st1.name, st2.name, st1.lat, st1.lng, st2.lat, st2.lng, xfer_m, f"Walk {xfer_m}m to change shared auto at {st2.name}."))
                            t_legs.append(l2)
                            if wd > 25:
                                t_legs.append(make_walk_leg(len(t_legs), s_end.name, destination.name, s_end.lat, s_end.lng, destination.lat, destination.lng, wd, f"Walk {wd}m from {s_end.name} to {destination.name}."))

                            avail_conf, verif_status, warnings = assess_availability_confidence([c1, c2], max_walk_access_m=max(wo, wd), transfer_count=1)
                            is_partial = verif_status == "PARTIALLY_VERIFIED"
                            route_id = _deterministic_id("auto_xfer", f"{c1.route_id}:{seg1[0]}>{seg1[-1]}|{c2.route_id}:{seg2[0]}>{seg2[-1]}")
                            explanation = f"1-transfer shared auto via {st1.name}: '{c1.route_name}' then '{c2.route_name}' ({xfer_m}m transfer walk)."
                            cand = assemble_candidate(
                                route_id=route_id,
                                title=f"Shared Auto ({s_o.name} → {st1.name} → {s_end.name})",
                                corridor_type="Partially Verified Shared Auto Transfer" if is_partial else "Confirmed Shared Auto Transfer",
                                legs=t_legs,
                                summary=f"Change auto at {st1.name} • {'Partially verified' if is_partial else 'Confirmed stands'}",
                                explanation=explanation,
                                availability_confidence=avail_conf,
                                corridor_verification_status=verif_status,
                                warnings=warnings,
                                is_direct_auto=False,
                            )
                            raw_best[pair_key] = (score, cand)

    ordered = sorted(raw_best.values(), key=lambda x: (x[0], x[1]["route_id"]))
    return [c for _, c in ordered[:2]]


def generate_auto_multimodal_candidates(
    origin: NormalizedPoint,
    destination: NormalizedPoint,
    graph: AutoRoutingGraph,
    direct_m: float,
    metro_cands: Sequence[Dict[str, Any]],
    bus_cands: Sequence[Dict[str, Any]],
    metro_stations: Dict[str, Dict[str, Any]],
    metro_finder: Callable[[NormalizedPoint, NormalizedPoint], List[Dict[str, Any]]],
    bus_finder: Callable[[NormalizedPoint, NormalizedPoint], List[Dict[str, Any]]],
    max_stand_walk_m: float = 950.0,
) -> List[Dict[str, Any]]:
    """
    Rebuilt multimodal Auto+Metro and Auto+Bus generator (v1.2.0):
    1. Evaluates Auto->Metro AND Metro->Auto independently (fixes v1.1.3 Metro->Auto suppression).
    2. Retains top distinct interchange hubs per pattern (fixes single-candidate bottleneck).
    3. Evaluates Auto->Bus AND Bus->Auto independently, while rejecting unnecessary transfers
       onto a bus route number that already departs directly from the origin (or arrives at dest).
    """
    if direct_m < 1400:
        return []

    results: List[Dict[str, Any]] = []
    direct_bus_nums = _extract_bus_route_numbers(bus_cands)

    min_orig_metro_m = min(
        (haversine_coords(origin.lat, origin.lng, st["lat"], st["lng"]) for st in metro_stations.values()),
        default=10**9,
    )
    min_dest_metro_m = min(
        (haversine_coords(destination.lat, destination.lng, st["lat"], st["lng"]) for st in metro_stations.values()),
        default=10**9,
    )
    has_direct_short_metro = any(
        m.get("total_transfers", 0) == 0 and m.get("total_walking_meters", 9999) <= 650
        for m in metro_cands
    )

    # --- A. Auto -> Metro (up to 2 distinct interchange stands) ---
    if not has_direct_short_metro and min_dest_metro_m <= 1200:
        am_by_hub: Dict[str, Tuple[float, Dict[str, Any]]] = {}
        for corr in graph.directed_corridors:
            for i, sid_o in enumerate(corr.stop_ids[:-1]):
                so = graph.stands[sid_o]
                wo = int(round(haversine_coords(origin.lat, origin.lng, so.lat, so.lng)))
                if wo > max_stand_walk_m:
                    continue
                so_to_dest = haversine_coords(so.lat, so.lng, destination.lat, destination.lng)
                if wo > 350 and so_to_dest > direct_m + 450:
                    continue
                for j in range(i + 1, len(corr.stop_ids)):
                    sd = graph.stands[corr.stop_ids[j]]
                    sd_to_dest = haversine_coords(sd.lat, sd.lng, destination.lat, destination.lng)
                    if sd_to_dest >= direct_m * 0.92 or sd_to_dest >= so_to_dest - 150:
                        continue
                    d_metro_dist = min(
                        (haversine_coords(sd.lat, sd.lng, mst["lat"], mst["lng"]) for mst in metro_stations.values()),
                        default=10**9,
                    )
                    if d_metro_dist > 1000:
                        continue
                    stand_pt = NormalizedPoint(id=f"hub_{sd.id}", name=sd.name, lat=sd.lat, lng=sd.lng)
                    m_options = metro_finder(stand_pt, destination)
                    if not m_options:
                        continue
                    m_best = min(m_options, key=lambda x: x["total_duration_minutes"])
                    a_leg = build_auto_segment_leg(corr, corr.stop_ids[i : j + 1], graph.stands, "_am", boarding_dist_m=wo)
                    if not a_leg:
                        continue
                    tot_dist = wo + a_leg["distance_meters"] + m_best["total_distance_meters"]
                    if tot_dist > direct_m * 1.7 + 1600:
                        continue
                    score = a_leg["duration_minutes"] + m_best["total_duration_minutes"] + wo / 75.0
                    if sd.id in am_by_hub and score >= am_by_hub[sd.id][0]:
                        continue
                    comb_legs: List[Dict[str, Any]] = []
                    if wo > 25:
                        comb_legs.append(make_walk_leg(0, origin.name, so.name, origin.lat, origin.lng, so.lat, so.lng, wo, f"Walk {wo}m to {so.name}."))
                    comb_legs.append(a_leg)
                    comb_legs.extend(m_best["legs"])
                    avail_conf, verif_status, warnings = assess_availability_confidence([corr], wo, transfer_count=1)
                    route_id = _deterministic_id("mm_auto_metro", f"{corr.route_id}|{so.id}>{sd.id}|{m_best['route_id']}")
                    cand = assemble_candidate(
                        route_id=route_id,
                        title=f"Shared Auto + Metro (via {sd.name})",
                        corridor_type="Multimodal Auto + Metro",
                        legs=comb_legs,
                        summary=f"{so.name} → {sd.name} (Auto) + Metro to {destination.name}",
                        explanation=f"Shared auto on '{corr.route_name}' to {sd.name}, transferring to Metro toward {destination.name}.",
                        availability_confidence=avail_conf,
                        corridor_verification_status=verif_status,
                        warnings=warnings,
                    )
                    am_by_hub[sd.id] = (score, cand)
        results.extend(c for _, c in sorted(am_by_hub.values(), key=lambda x: (x[0], x[1]["route_id"]))[:2])

    # --- B. Metro -> Auto (evaluated INDEPENDENTLY of Auto -> Metro) ---
    if not has_direct_short_metro and min_orig_metro_m <= 1200:
        ma_by_hub: Dict[str, Tuple[float, Dict[str, Any]]] = {}
        for corr in graph.directed_corridors:
            for j in range(1, len(corr.stop_ids)):
                sd = graph.stands[corr.stop_ids[j]]
                wd = int(round(haversine_coords(destination.lat, destination.lng, sd.lat, sd.lng)))
                if wd > max_stand_walk_m:
                    continue
                for i in range(0, j):
                    so = graph.stands[corr.stop_ids[i]]
                    orig_to_so = haversine_coords(origin.lat, origin.lng, so.lat, so.lng)
                    so_to_dest = haversine_coords(so.lat, so.lng, destination.lat, destination.lng)
                    if orig_to_so >= direct_m * 0.92 or so_to_dest >= direct_m - 150:
                        continue
                    o_metro_dist = min(
                        (haversine_coords(so.lat, so.lng, mst["lat"], mst["lng"]) for mst in metro_stations.values()),
                        default=10**9,
                    )
                    if o_metro_dist > 1000:
                        continue
                    stand_pt = NormalizedPoint(id=f"hub_{so.id}", name=so.name, lat=so.lat, lng=so.lng)
                    m_options = metro_finder(origin, stand_pt)
                    if not m_options:
                        continue
                    m_best = min(m_options, key=lambda x: x["total_duration_minutes"])
                    a_leg = build_auto_segment_leg(corr, corr.stop_ids[i : j + 1], graph.stands, "_ma", alighting_dist_m=wd)
                    if not a_leg:
                        continue
                    tot_dist = m_best["total_distance_meters"] + a_leg["distance_meters"] + wd
                    if tot_dist > direct_m * 1.7 + 1600:
                        continue
                    score = m_best["total_duration_minutes"] + a_leg["duration_minutes"] + wd / 75.0
                    if so.id in ma_by_hub and score >= ma_by_hub[so.id][0]:
                        continue
                    comb_legs = list(m_best["legs"])
                    comb_legs.append(a_leg)
                    if wd > 25:
                        comb_legs.append(make_walk_leg(len(comb_legs), sd.name, destination.name, sd.lat, sd.lng, destination.lat, destination.lng, wd, f"Walk {wd}m from {sd.name} to {destination.name}."))
                    avail_conf, verif_status, warnings = assess_availability_confidence([corr], wd, transfer_count=1)
                    route_id = _deterministic_id("mm_metro_auto", f"{m_best['route_id']}|{corr.route_id}|{so.id}>{sd.id}")
                    cand = assemble_candidate(
                        route_id=route_id,
                        title=f"Metro + Shared Auto (via {so.name})",
                        corridor_type="Multimodal Metro + Auto",
                        legs=comb_legs,
                        summary=f"Metro to {so.name} + Shared Auto → {sd.name}",
                        explanation=f"Metro from {origin.name} to {so.name}, then shared auto on '{corr.route_name}' to {sd.name}.",
                        availability_confidence=avail_conf,
                        corridor_verification_status=verif_status,
                        warnings=warnings,
                    )
                    ma_by_hub[so.id] = (score, cand)
        results.extend(c for _, c in sorted(ma_by_hub.values(), key=lambda x: (x[0], x[1]["route_id"]))[:2])

    # --- C. Auto -> Bus AND Bus -> Auto (independent; rejects redundant same-bus transfers) ---
    if direct_m >= 1800:
        best_direct_bus_dur = min(
            (b.get("total_duration_minutes", 9999) for b in bus_cands if b.get("total_transfers", 0) == 0),
            default=9999,
        )

        best_ab: Optional[Tuple[float, Dict[str, Any]]] = None
        for corr in graph.directed_corridors:
            for i, sid_o in enumerate(corr.stop_ids[:-1]):
                so = graph.stands[sid_o]
                wo = int(round(haversine_coords(origin.lat, origin.lng, so.lat, so.lng)))
                if wo > max_stand_walk_m:
                    continue
                so_to_dest = haversine_coords(so.lat, so.lng, destination.lat, destination.lng)
                if wo > 350 and so_to_dest > direct_m + 450:
                    continue
                for j in range(i + 1, len(corr.stop_ids)):
                    sd = graph.stands[corr.stop_ids[j]]
                    sd_to_dest = haversine_coords(sd.lat, sd.lng, destination.lat, destination.lng)
                    if sd_to_dest >= direct_m * 0.92 or sd_to_dest >= so_to_dest - 150:
                        continue
                    stand_pt = NormalizedPoint(id=f"hub_{sd.id}", name=sd.name, lat=sd.lat, lng=sd.lng)
                    b_options = [
                        b for b in bus_finder(stand_pt, destination)
                        if not (_extract_bus_route_numbers([b]) & direct_bus_nums)
                    ]
                    if not b_options:
                        continue
                    b_best = min(b_options, key=lambda x: x["total_duration_minutes"])
                    a_leg = build_auto_segment_leg(corr, corr.stop_ids[i : j + 1], graph.stands, "_ab", boarding_dist_m=wo)
                    if not a_leg:
                        continue
                    tot_dist = wo + a_leg["distance_meters"] + b_best["total_distance_meters"]
                    if tot_dist > direct_m * 1.65 + 1400:
                        continue
                    tot_dur = a_leg["duration_minutes"] + b_best["total_duration_minutes"] + walk_minutes(wo)
                    if best_direct_bus_dur < 9999 and tot_dur > best_direct_bus_dur + 20:
                        continue
                    score = float(tot_dur)
                    if best_ab is None or score < best_ab[0]:
                        comb_legs = []
                        if wo > 25:
                            comb_legs.append(make_walk_leg(0, origin.name, so.name, origin.lat, origin.lng, so.lat, so.lng, wo, f"Walk {wo}m to {so.name}."))
                        comb_legs.append(a_leg)
                        comb_legs.extend(b_best["legs"])
                        avail_conf, verif_status, warnings = assess_availability_confidence([corr], wo, transfer_count=1)
                        route_id = _deterministic_id("mm_auto_bus", f"{corr.route_id}|{so.id}>{sd.id}|{b_best['route_id']}")
                        best_ab = (
                            score,
                            assemble_candidate(
                                route_id=route_id,
                                title=f"Shared Auto + Bus (via {sd.name})",
                                corridor_type="Multimodal Auto + Bus",
                                legs=comb_legs,
                                summary=f"{so.name} → {sd.name} (Auto) + Bus to {destination.name}",
                                explanation=f"Shared auto on '{corr.route_name}' to {sd.name}, transferring to verified bus toward {destination.name}.",
                                availability_confidence=avail_conf,
                                corridor_verification_status=verif_status,
                                warnings=warnings,
                            ),
                        )
        if best_ab:
            results.append(best_ab[1])

        best_ba: Optional[Tuple[float, Dict[str, Any]]] = None
        for corr in graph.directed_corridors:
            for j in range(1, len(corr.stop_ids)):
                sd = graph.stands[corr.stop_ids[j]]
                wd = int(round(haversine_coords(destination.lat, destination.lng, sd.lat, sd.lng)))
                if wd > max_stand_walk_m:
                    continue
                for i in range(0, j):
                    so = graph.stands[corr.stop_ids[i]]
                    orig_to_so = haversine_coords(origin.lat, origin.lng, so.lat, so.lng)
                    so_to_dest = haversine_coords(so.lat, so.lng, destination.lat, destination.lng)
                    if orig_to_so >= direct_m * 0.92 or so_to_dest >= direct_m - 150:
                        continue
                    stand_pt = NormalizedPoint(id=f"hub_{so.id}", name=so.name, lat=so.lat, lng=so.lng)
                    b_options = [
                        b for b in bus_finder(origin, stand_pt)
                        if not (_extract_bus_route_numbers([b]) & direct_bus_nums)
                    ]
                    if not b_options:
                        continue
                    b_best = min(b_options, key=lambda x: x["total_duration_minutes"])
                    a_leg = build_auto_segment_leg(corr, corr.stop_ids[i : j + 1], graph.stands, "_ba", alighting_dist_m=wd)
                    if not a_leg:
                        continue
                    tot_dist = b_best["total_distance_meters"] + a_leg["distance_meters"] + wd
                    if tot_dist > direct_m * 1.65 + 1400:
                        continue
                    tot_dur = b_best["total_duration_minutes"] + a_leg["duration_minutes"] + walk_minutes(wd)
                    if best_direct_bus_dur < 9999 and tot_dur > best_direct_bus_dur + 20:
                        continue
                    score = float(tot_dur)
                    if best_ba is None or score < best_ba[0]:
                        comb_legs = list(b_best["legs"])
                        comb_legs.append(a_leg)
                        if wd > 25:
                            comb_legs.append(make_walk_leg(len(comb_legs), sd.name, destination.name, sd.lat, sd.lng, destination.lat, destination.lng, wd, f"Walk {wd}m from {sd.name} to {destination.name}."))
                        avail_conf, verif_status, warnings = assess_availability_confidence([corr], wd, transfer_count=1)
                        route_id = _deterministic_id("mm_bus_auto", f"{b_best['route_id']}|{corr.route_id}|{so.id}>{sd.id}")
                        best_ba = (
                            score,
                            assemble_candidate(
                                route_id=route_id,
                                title=f"Bus + Shared Auto (via {so.name})",
                                corridor_type="Multimodal Bus + Auto",
                                legs=comb_legs,
                                summary=f"Bus to {so.name} + Shared Auto → {sd.name}",
                                explanation=f"Verified bus to {so.name}, then shared auto on '{corr.route_name}' to {sd.name}.",
                                availability_confidence=avail_conf,
                                corridor_verification_status=verif_status,
                                warnings=warnings,
                            ),
                        )
        if best_ba:
            results.append(best_ba[1])

    return results
