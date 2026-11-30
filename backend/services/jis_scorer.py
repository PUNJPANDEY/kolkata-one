"""
Journey Intelligence Score (JIS) Multi-Criteria Engine for KOLKATA ONE v1.2.0.
Handles unavailable fares cleanly as None (never coerces to ₹0 or Free).
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import Dict, Any, List, Optional, Tuple
from models.schemas import JourneyOption, TransitLeg, FareDetails

PREFERENCE_WEIGHTS: Dict[str, Dict[str, float]] = {
    "Fastest": {"duration": 0.52, "cost": 0.14, "walking": 0.14, "transfers": 0.20},
    "Cheapest": {"duration": 0.14, "cost": 0.52, "walking": 0.14, "transfers": 0.20},
    "Least Walking": {"duration": 0.15, "cost": 0.15, "walking": 0.50, "transfers": 0.20},
    "Fewest Transfers": {"duration": 0.20, "cost": 0.15, "walking": 0.15, "transfers": 0.50},
    "Best Overall": {"duration": 0.34, "cost": 0.24, "walking": 0.18, "transfers": 0.24},
}


def _infer_fare_confidence(fd: Dict[str, Any], numeric_fare: Optional[float]) -> str:
    if fd.get("fare_confidence") in ("VERIFIED", "ESTIMATED", "UNAVAILABLE"):
        return str(fd["fare_confidence"])
    ft = fd.get("fare_type")
    if ft == "unavailable" or numeric_fare is None:
        return "UNAVAILABLE"
    if ft in ("official", "live"):
        return "VERIFIED"
    return "ESTIMATED"


def _fare_sort_value(item: Dict[str, Any]) -> Tuple[bool, float]:
    fd = item.get("fare_details") or {}
    val = item.get("total_fare_inr")
    if fd.get("fare_type") == "unavailable" or val is None:
        return (True, float("inf"))
    return (False, float(val))


class JISScoringEngine:
    @staticmethod
    def score_and_rank_journeys(
        raw_journeys: List[Dict[str, Any]],
        preference: str = "Best Overall",
    ) -> Tuple[List[JourneyOption], str]:
        if not raw_journeys:
            return [], "No multimodal paths discovered between the selected locations."

        weights = PREFERENCE_WEIGHTS.get(preference, PREFERENCE_WEIGHTS["Best Overall"])

        max_dur = max(max(j["total_duration_minutes"] for j in raw_journeys), 15)
        known_costs = [
            float(j["total_fare_inr"])
            for j in raw_journeys
            if j.get("total_fare_inr") is not None
            and (j.get("fare_details") or {}).get("fare_type") != "unavailable"
        ]
        max_cost = max(max(known_costs) if known_costs else 30.0, 30.0)
        max_walk = max(max(j["total_walking_meters"] for j in raw_journeys), 1200)
        max_transfers = max(max(j["total_transfers"] for j in raw_journeys), 2)

        scored_results: List[Dict[str, Any]] = []

        for j in raw_journeys:
            dur = j["total_duration_minutes"]
            cost = j.get("total_fare_inr")
            walk = j["total_walking_meters"]
            trans = j["total_transfers"]
            modes = j["primary_modes"]
            is_unverified = bool(j.get("_unverified", False))
            fd_j = j.get("fare_details") or {}
            fare_unavailable = fd_j.get("fare_type") == "unavailable" or cost is None

            dur_norm = 100.0 - ((dur / max_dur) * 75.0) if max_dur > 0 else 100.0
            cost_norm = (
                65.0
                if fare_unavailable
                else (100.0 - ((float(cost) / max_cost) * 78.0) if max_cost > 0 else 100.0)
            )
            walk_norm = 100.0 - ((walk / max_walk) * 65.0) if max_walk > 0 else 100.0
            trans_norm = max(0.0, 100.0 - (trans / max_transfers) * 70.0) if max_transfers > 0 else 100.0

            jis_score = (
                weights["duration"] * dur_norm
                + weights["cost"] * cost_norm
                + weights["walking"] * walk_norm
                + weights["transfers"] * trans_norm
            )

            if preference == "Best Overall":
                total_dist_m = j.get("total_distance_meters", 0)
                if "metro" in modes:
                    jis_score += 9.0 if total_dist_m >= 3800 else 2.0
                elif "ferry" in modes:
                    jis_score += 5.0
                elif "taxi" in modes:
                    jis_score -= 10.0
                if trans == 0 and not is_unverified and modes[:1] != ["taxi"]:
                    jis_score += 4.0
                if is_unverified:
                    jis_score -= 14.0
            elif is_unverified:
                jis_score -= 8.0

            jis_score = round(min(99.5, max(5.0, jis_score)), 1)
            scored_results.append({**j, "jis_score": jis_score})

        if preference == "Fastest":
            scored_results.sort(
                key=lambda x: (x["total_duration_minutes"], -x["jis_score"], _fare_sort_value(x), x["route_id"])
            )
        elif preference == "Cheapest":
            scored_results.sort(
                key=lambda x: (_fare_sort_value(x), x["total_duration_minutes"], -x["jis_score"], x["route_id"])
            )
        elif preference == "Least Walking":
            scored_results.sort(
                key=lambda x: (x["total_walking_meters"], -x["jis_score"], x["total_duration_minutes"], x["route_id"])
            )
        elif preference == "Fewest Transfers":
            scored_results.sort(
                key=lambda x: (x["total_transfers"], -x["jis_score"], x["total_duration_minutes"], x["route_id"])
            )
        else:
            scored_results.sort(
                key=lambda x: (-x["jis_score"], x["total_duration_minutes"], _fare_sort_value(x), x["route_id"])
            )

        min_dur = min(r["total_duration_minutes"] for r in scored_results)
        known_fares = [
            float(r["total_fare_inr"])
            for r in scored_results
            if r.get("total_fare_inr") is not None
            and (r.get("fare_details") or {}).get("fare_type") != "unavailable"
        ]
        min_fare = min(known_fares) if known_fares else None
        min_walk = min(r["total_walking_meters"] for r in scored_results)

        journey_options: List[JourneyOption] = []
        for idx, r in enumerate(scored_results):
            rank = idx + 1
            is_rec = rank == 1
            fd = dict(r.get("fare_details") or {})
            raw_total_fare: Optional[float] = r.get("total_fare_inr")
            is_fare_unavail = fd.get("fare_type") == "unavailable" or raw_total_fare is None
            if is_fare_unavail:
                raw_total_fare = None
                fd["fare_type"] = "unavailable"
                fd["amount_inr"] = None
                fd["fare_min_inr"] = None
                fd["fare_max_inr"] = None
                fd["fare_confidence"] = "UNAVAILABLE"
                fd["display_label"] = "Fare Unavailable"

            fare_conf = "UNAVAILABLE" if is_fare_unavail else (r.get("fare_confidence") or _infer_fare_confidence(fd, raw_total_fare))
            if fd and not fd.get("fare_confidence"):
                fd["fare_confidence"] = fare_conf

            advs: List[str] = []
            if r["total_duration_minutes"] == min_dur:
                advs.append(f"Fastest option ({min_dur} min)")
            if not is_fare_unavail and raw_total_fare is not None and min_fare is not None and raw_total_fare == min_fare:
                advs.append(f"Lowest fare (₹{int(min_fare) if min_fare == int(min_fare) else min_fare})")
            if r["total_walking_meters"] <= min_walk + 50:
                advs.append("Minimal walking distance")
            if r["total_transfers"] == 0:
                advs.append("Direct single-vehicle trip")
            if "metro" in r["primary_modes"]:
                advs.append("Grade-separated Metro avoids surface road congestion")
            elif "ferry" in r["primary_modes"]:
                advs.append("Scenic traffic-free Hooghly river crossing")
            if not advs:
                advs.append("Balanced cost and travel speed")

            disadvs: List[str] = []
            if r["total_walking_meters"] > 750:
                disadvs.append(f"Includes {r['total_walking_meters']}m total walk")
            if r["total_transfers"] >= 2:
                disadvs.append(f"Requires {r['total_transfers']} vehicle transfers")
            if (
                not is_fare_unavail
                and raw_total_fare is not None
                and min_fare is not None
                and raw_total_fare > min_fare * 2.5
                and raw_total_fare > 60
            ):
                disadvs.append("Higher out-of-pocket fare")
            if is_fare_unavail:
                disadvs.append("Official/union fare currently unavailable")
            if r.get("_unverified"):
                disadvs.append("Route number not verified in bus DB")
            if not disadvs:
                disadvs.append("Standard Kolkata peak-hour headway applies")

            sacrifices = []
            if r["total_duration_minutes"] > min_dur + 4:
                sacrifices.append(f"+{r['total_duration_minutes'] - min_dur} min slower than fastest")
            if not is_fare_unavail and raw_total_fare is not None and min_fare is not None and raw_total_fare > min_fare:
                sacrifices.append(f"+₹{int(round(raw_total_fare - min_fare))} vs cheapest")
            if r["total_walking_meters"] > min_walk + 100:
                sacrifices.append(f"+{r['total_walking_meters'] - min_walk}m extra walk")
            sac_text = " • ".join(sacrifices) if sacrifices else "Optimal trade-off across speed, cost, and reliability"

            fare_label = (
                "Unavailable"
                if is_fare_unavail
                else ("Official" if fd.get("fare_type") == "official" else "Estimated")
            )
            fare_summary_txt = (
                "Fare Unavailable"
                if is_fare_unavail or raw_total_fare is None
                else f"₹{int(round(raw_total_fare))} ({fare_label})"
            )
            reason = (
                f"Ranked #{rank} for {preference} (JIS {r['jis_score']}/100): {r['summary']}. "
                f"Total ~{r['total_duration_minutes']} min, {fare_summary_txt}, "
                f"{r['total_transfers']} transfer{'s' if r['total_transfers'] != 1 else ''}, {r['total_walking_meters']}m walk."
            )

            typed_legs = []
            for lg in r["legs"]:
                l_fd = dict(lg.get("fare_details") or {})
                l_fare: Optional[float] = lg.get("fare_inr")
                l_unavail = l_fd.get("fare_type") == "unavailable" or (lg.get("mode") != "walking" and l_fare is None)
                if l_unavail:
                    l_fare = None
                    l_fd["fare_type"] = "unavailable"
                    l_fd["amount_inr"] = None
                    l_fd["fare_min_inr"] = None
                    l_fd["fare_max_inr"] = None
                    l_fd["fare_confidence"] = "UNAVAILABLE"
                    l_fd["display_label"] = "Fare Unavailable"
                l_fc = "UNAVAILABLE" if l_unavail else (lg.get("fare_confidence") or (_infer_fare_confidence(l_fd, l_fare) if l_fd else "ESTIMATED"))
                if l_fd and not l_fd.get("fare_confidence"):
                    l_fd["fare_confidence"] = l_fc
                typed_legs.append(
                    TransitLeg(
                        leg_id=lg["leg_id"],
                        mode=lg["mode"],
                        line_name=lg["line_name"],
                        from_stop=lg["from_stop"],
                        to_stop=lg["to_stop"],
                        from_coordinates=lg["from_coordinates"],
                        to_coordinates=lg["to_coordinates"],
                        duration_minutes=lg["duration_minutes"],
                        fare_inr=l_fare,
                        fare_details=FareDetails(**l_fd) if l_fd else None,
                        walking_meters=lg["walking_meters"],
                        distance_meters=lg.get("distance_meters", 0),
                        instructions=lg["instructions"],
                        intermediate_stops=lg.get("intermediate_stops", []),
                        schedule_frequency_min=lg["schedule_frequency_min"],
                        crowd_status=lg["crowd_status"],
                        status_label=lg.get("status_label", "VERIFIED"),
                        availability_confidence=lg.get("availability_confidence"),
                        fare_confidence=l_fc,
                        corridor_verification_status=lg.get("corridor_verification_status"),
                        warnings=list(lg.get("warnings") or []),
                        geometry=lg.get("geometry"),
                        route_number=lg.get("route_number"),
                        direction=lg.get("direction"),
                        stop_count=lg.get("stop_count"),
                        operator=lg.get("operator"),
                        service_category=lg.get("service_category"),
                        boarding_stop_distance_m=lg.get("boarding_stop_distance_m"),
                        alighting_stop_distance_m=lg.get("alighting_stop_distance_m"),
                    )
                )

            journey_options.append(
                JourneyOption(
                    route_id=r["route_id"],
                    title=r["title"],
                    summary=r["summary"],
                    explanation=r.get("explanation") or reason,
                    primary_modes=r["primary_modes"],
                    total_duration_minutes=r["total_duration_minutes"],
                    total_fare_inr=raw_total_fare,
                    fare_details=FareDetails(**fd) if fd else None,
                    total_walking_meters=r["total_walking_meters"],
                    total_distance_meters=r["total_distance_meters"],
                    total_transfers=r["total_transfers"],
                    jis_score=r["jis_score"],
                    rank=rank,
                    is_recommended=is_rec,
                    is_direct_auto=bool(r.get("is_direct_auto", False)),
                    recommendation_reason=reason,
                    advantages=advs,
                    disadvantages=disadvs,
                    sacrifices=sac_text,
                    legs=typed_legs,
                    corridor_type=r["corridor_type"],
                    environmental_impact=r["environmental_impact"],
                    data_confidence=r["data_confidence"],
                    availability_confidence=r.get("availability_confidence"),
                    fare_confidence=fare_conf,
                    corridor_verification_status=r.get("corridor_verification_status"),
                    warnings=list(r.get("warnings") or []),
                )
            )

        best = journey_options[0]
        best_fare_str = (
            "Fare Unavailable"
            if best.total_fare_inr is None or (best.fare_details and best.fare_details.fare_type == "unavailable")
            else f"₹{int(round(best.total_fare_inr))} ({best.fare_details.fare_type.upper() if best.fare_details else 'EST'})"
        )
        exec_summary = (
            f"Recommended for '{preference}': {best.title} — "
            f"{best.total_duration_minutes} min • {best_fare_str} • "
            f"{best.total_transfers} transfer{'s' if best.total_transfers != 1 else ''}."
        )
        return journey_options, exec_summary
