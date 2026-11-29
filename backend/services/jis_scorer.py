"""
Journey Intelligence Score (JIS) Multi-Criteria Engine for KOLKATA ONE.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import Dict, Any, List, Tuple
from models.schemas import JourneyOption, TransitLeg, FareDetails

PREFERENCE_WEIGHTS: Dict[str, Dict[str, float]] = {
    "Fastest": {"duration": 0.52, "cost": 0.14, "walking": 0.14, "transfers": 0.20},
    "Cheapest": {"duration": 0.14, "cost": 0.52, "walking": 0.14, "transfers": 0.20},
    "Least Walking": {"duration": 0.15, "cost": 0.15, "walking": 0.50, "transfers": 0.20},
    "Fewest Transfers": {"duration": 0.20, "cost": 0.15, "walking": 0.15, "transfers": 0.50},
    "Best Overall": {"duration": 0.34, "cost": 0.24, "walking": 0.18, "transfers": 0.24},
}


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
        max_cost = max(max(j["total_fare_inr"] for j in raw_journeys), 30.0)
        # Anchor max_walk at >=1200m so an ordinary 300-600m Metro walk is never crushed to 0/100
        max_walk = max(max(j["total_walking_meters"] for j in raw_journeys), 1200)
        max_transfers = max(max(j["total_transfers"] for j in raw_journeys), 2)

        scored_results: List[Dict[str, Any]] = []

        for j in raw_journeys:
            dur = j["total_duration_minutes"]
            cost = j["total_fare_inr"]
            walk = j["total_walking_meters"]
            trans = j["total_transfers"]
            modes = j["primary_modes"]
            is_unverified = bool(j.get("_unverified", False))
            fd_j = j.get("fare_details") or {}
            fare_unavailable = fd_j.get("fare_type") == "unavailable"

            dur_norm = 100.0 - ((dur / max_dur) * 75.0) if max_dur > 0 else 100.0
            cost_norm = 50.0 if fare_unavailable else (100.0 - ((cost / max_cost) * 78.0) if max_cost > 0 else 100.0)
            walk_norm = 100.0 - ((walk / max_walk) * 65.0) if max_walk > 0 else 100.0
            trans_norm = max(0.0, 100.0 - (trans / max_transfers) * 70.0) if max_transfers > 0 else 100.0

            jis_score = (
                weights["duration"] * dur_norm
                + weights["cost"] * cost_norm
                + weights["walking"] * walk_norm
                + weights["transfers"] * trans_norm
            )

            # Balanced Best Overall realism adjustments:
            # 1) Dedicated right-of-way rapid transit (Metro / Ferry) avoids surface jam variability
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
                # Never allow an unverified generic surface bus guess to outrank verified routes
                if is_unverified:
                    jis_score -= 14.0
            elif is_unverified:
                jis_score -= 8.0

            jis_score = round(min(99.5, max(5.0, jis_score)), 1)
            scored_results.append({**j, "jis_score": jis_score})

        # Sort primarily by strict preference guarantee when Fastest or Cheapest is active
        if preference == "Fastest":
            scored_results.sort(key=lambda x: (x["total_duration_minutes"], -x["jis_score"], x["total_fare_inr"]))
        elif preference == "Cheapest":
            scored_results.sort(key=lambda x: ((x.get("fare_details") or {}).get("fare_type") == "unavailable", x["total_fare_inr"], x["total_duration_minutes"], -x["jis_score"]))
        elif preference == "Least Walking":
            scored_results.sort(key=lambda x: (x["total_walking_meters"], -x["jis_score"], x["total_duration_minutes"]))
        elif preference == "Fewest Transfers":
            scored_results.sort(key=lambda x: (x["total_transfers"], -x["jis_score"], x["total_duration_minutes"]))
        else:
            scored_results.sort(key=lambda x: (-x["jis_score"], x["total_duration_minutes"], x["total_fare_inr"]))

        min_dur = min(r["total_duration_minutes"] for r in scored_results)
        known_fares = [r["total_fare_inr"] for r in scored_results if (r.get("fare_details") or {}).get("fare_type") != "unavailable"]
        min_fare = min(known_fares) if known_fares else None
        min_walk = min(r["total_walking_meters"] for r in scored_results)
        min_trans = min(r["total_transfers"] for r in scored_results)

        journey_options: List[JourneyOption] = []
        for idx, r in enumerate(scored_results):
            rank = idx + 1
            is_rec = rank == 1
            fd = r.get("fare_details") or {}
            is_fare_unavail = fd.get("fare_type") == "unavailable"

            advs: List[str] = []
            if r["total_duration_minutes"] == min_dur:
                advs.append(f"Fastest option ({min_dur} min)")
            if not is_fare_unavail and min_fare is not None and r["total_fare_inr"] == min_fare:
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
            if not is_fare_unavail and min_fare is not None and r["total_fare_inr"] > min_fare * 2.5 and r["total_fare_inr"] > 60:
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
            if not is_fare_unavail and min_fare is not None and r["total_fare_inr"] > min_fare:
                sacrifices.append(f"+₹{int(round(r['total_fare_inr'] - min_fare))} vs cheapest")
            if r["total_walking_meters"] > min_walk + 100:
                sacrifices.append(f"+{r['total_walking_meters'] - min_walk}m extra walk")
            sac_text = " • ".join(sacrifices) if sacrifices else "Optimal trade-off across speed, cost, and reliability"

            fare_label = "Unavailable" if is_fare_unavail else ("Official" if fd.get("fare_type") == "official" else "Estimated")
            fare_summary_txt = "Fare Unavailable" if is_fare_unavail else f"₹{int(round(r['total_fare_inr']))} ({fare_label})"
            reason = (
                f"Ranked #{rank} for {preference} (JIS {r['jis_score']}/100): {r['summary']}. "
                f"Total ~{r['total_duration_minutes']} min, {fare_summary_txt}, "
                f"{r['total_transfers']} transfer{'s' if r['total_transfers'] != 1 else ''}, {r['total_walking_meters']}m walk."
            )

            typed_legs = [
                TransitLeg(
                    leg_id=lg["leg_id"],
                    mode=lg["mode"],
                    line_name=lg["line_name"],
                    from_stop=lg["from_stop"],
                    to_stop=lg["to_stop"],
                    from_coordinates=lg["from_coordinates"],
                    to_coordinates=lg["to_coordinates"],
                    duration_minutes=lg["duration_minutes"],
                    fare_inr=lg["fare_inr"],
                    fare_details=FareDetails(**lg["fare_details"]) if lg.get("fare_details") else None,
                    walking_meters=lg["walking_meters"],
                    distance_meters=lg.get("distance_meters", 0),
                    instructions=lg["instructions"],
                    intermediate_stops=lg.get("intermediate_stops", []),
                    schedule_frequency_min=lg["schedule_frequency_min"],
                    crowd_status=lg["crowd_status"],
                    status_label=lg.get("status_label", "VERIFIED"),
                    geometry=lg.get("geometry"),
                    route_number=lg.get("route_number"),
                    direction=lg.get("direction"),
                    stop_count=lg.get("stop_count"),
                    operator=lg.get("operator"),
                    service_category=lg.get("service_category"),
                    boarding_stop_distance_m=lg.get("boarding_stop_distance_m"),
                    alighting_stop_distance_m=lg.get("alighting_stop_distance_m"),
                )
                for lg in r["legs"]
            ]

            journey_options.append(
                JourneyOption(
                    route_id=r["route_id"],
                    title=r["title"],
                    summary=r["summary"],
                    primary_modes=r["primary_modes"],
                    total_duration_minutes=r["total_duration_minutes"],
                    total_fare_inr=r["total_fare_inr"],
                    fare_details=FareDetails(**fd) if fd else None,
                    total_walking_meters=r["total_walking_meters"],
                    total_distance_meters=r["total_distance_meters"],
                    total_transfers=r["total_transfers"],
                    jis_score=r["jis_score"],
                    rank=rank,
                    is_recommended=is_rec,
                    recommendation_reason=reason,
                    advantages=advs,
                    disadvantages=disadvs,
                    sacrifices=sac_text,
                    legs=typed_legs,
                    corridor_type=r["corridor_type"],
                    environmental_impact=r["environmental_impact"],
                    data_confidence=r["data_confidence"],
                )
            )

        best = journey_options[0]
        exec_summary = (
            f"Recommended for '{preference}': {best.title} — "
            f"{best.total_duration_minutes} min • ₹{int(round(best.total_fare_inr))} "
            f"({best.fare_details.fare_type.upper() if best.fare_details else 'EST'}) • "
            f"{best.total_transfers} transfer{'s' if best.total_transfers != 1 else ''}."
        )
        return journey_options, exec_summary
