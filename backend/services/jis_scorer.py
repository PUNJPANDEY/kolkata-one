"""
Journey Intelligence Score (JIS) Engine & Explainable Recommendation System.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import List, Dict, Any, Tuple
from models.schemas import JourneyOption, JourneyPreference


# User preference weight matrix as per system specifications:
# Time, Cost, Walking, Transfers
PREFERENCE_WEIGHTS: Dict[str, Dict[str, float]] = {
    JourneyPreference.FASTEST: {
        "time": 0.50,
        "cost": 0.15,
        "walking": 0.15,
        "transfers": 0.20
    },
    JourneyPreference.CHEAPEST: {
        "time": 0.15,
        "cost": 0.50,
        "walking": 0.15,
        "transfers": 0.20
    },
    JourneyPreference.LEAST_WALKING: {
        "time": 0.15,
        "cost": 0.15,
        "walking": 0.50,
        "transfers": 0.20
    },
    JourneyPreference.FEWEST_TRANSFERS: {
        "time": 0.20,
        "cost": 0.15,
        "walking": 0.15,
        "transfers": 0.50
    },
    JourneyPreference.BEST_OVERALL: {
        "time": 0.30,
        "cost": 0.25,
        "walking": 0.20,
        "transfers": 0.25
    }
}


class JISScoringEngine:
    """
    Computes normalized multi-criteria Journey Intelligence Scores (JIS)
    and produces explainable, transparent recommendation narratives.
    """

    @classmethod
    def score_and_rank_journeys(
        cls,
        raw_journeys: List[Dict[str, Any]],
        preference: str = JourneyPreference.BEST_OVERALL
    ) -> Tuple[List[JourneyOption], str]:
        if not raw_journeys:
            return [], "No journey alternatives available for this origin and destination."

        # Canonicalize preference
        weights = PREFERENCE_WEIGHTS.get(preference, PREFERENCE_WEIGHTS[JourneyPreference.BEST_OVERALL])

        # Find min and max bounds for normalization across the candidate set
        durations = [j["total_duration_minutes"] for j in raw_journeys]
        costs = [j["total_fare_inr"] for j in raw_journeys]
        walkings = [j["total_walking_meters"] for j in raw_journeys]
        transfers = [j["total_transfers"] for j in raw_journeys]

        min_dur, max_dur = min(durations), max(durations)
        min_cost, max_cost = min(costs), max(costs)
        min_walk, max_walk = min(walkings), max(walkings)
        min_trans, max_trans = min(transfers), max(transfers)

        scored_list = []

        for j in raw_journeys:
            # Outlier-resistant ratio normalization for cost/time (lower is better: 1.0 = best)
            # Prevents a high-fare taxi outlier from compressing ₹15 vs ₹20 transit comparisons.
            def normalize_cost_metric(val: float, v_min: float, v_max: float) -> float:
                if v_max == v_min:
                    return 1.0
                if v_min > 0 and val > 0:
                    return max(0.0, min(1.0, v_min / val))
                return 1.0 - ((val - v_min) / (v_max - v_min))

            norm_time = normalize_cost_metric(j["total_duration_minutes"], min_dur, max_dur)
            norm_cost = normalize_cost_metric(j["total_fare_inr"], min_cost, max_cost)
            norm_walk = normalize_cost_metric(j["total_walking_meters"], min_walk, max_walk)
            norm_trans = normalize_cost_metric(j["total_transfers"], min_trans, max_trans)

            # Weighted sum in [0.0, 1.0], scaled to 100-point scale
            raw_score = (
                norm_time * weights["time"] +
                norm_cost * weights["cost"] +
                norm_walk * weights["walking"] +
                norm_trans * weights["transfers"]
            )

            # Scale and clamp between 35.0 and 98.0 for realistic UX presentation
            final_score = round(35.0 + (raw_score * 63.0), 1)

            scored_list.append({
                "data": j,
                "score": final_score,
                "norm_time": norm_time,
                "norm_cost": norm_cost,
                "norm_walk": norm_walk,
                "norm_trans": norm_trans
            })

        # Rank descending by JIS score
        scored_list.sort(key=lambda x: x["score"], reverse=True)

        # Generate structured explanations and options
        journey_options: List[JourneyOption] = []
        top_option = scored_list[0]

        for rank_idx, item in enumerate(scored_list, start=1):
            d = item["data"]
            is_winner = (rank_idx == 1)

            advantages, disadvantages, reason, sacrifices = cls._generate_explanation(
                item=item,
                all_items=scored_list,
                preference=preference,
                is_winner=is_winner
            )

            leg_dist_sum = sum(getattr(l, "distance_meters", 0) or 0 for l in d["legs"])
            total_distance_m = d.get("total_distance_meters") or leg_dist_sum

            opt = JourneyOption(
                route_id=d["route_id"],
                title=d["title"],
                summary=d["summary"],
                primary_modes=d["primary_modes"],
                total_duration_minutes=d["total_duration_minutes"],
                total_fare_inr=d["total_fare_inr"],
                fare_details=d.get("fare_details"),
                total_walking_meters=d["total_walking_meters"],
                total_distance_meters=total_distance_m,
                total_transfers=d["total_transfers"],
                jis_score=item["score"],
                rank=rank_idx,
                is_recommended=is_winner,
                recommendation_reason=reason,
                advantages=advantages,
                disadvantages=disadvantages,
                sacrifices=sacrifices,
                legs=d["legs"],
                corridor_type=d.get("corridor_type", "Multimodal Corridor"),
                environmental_impact="Zero Direct Emissions (Electric Rail)" if all(m in ["metro", "tram", "train", "walking"] for m in d["primary_modes"]) else "Standard Urban Transit",
                data_confidence=d.get("data_confidence", "VERIFIED")
            )
            journey_options.append(opt)

        executive_summary = (
            f"Under your '{preference}' preference, {top_option['data']['title']} achieved the highest "
            f"Journey Intelligence Score ({top_option['score']}/100). {journey_options[0].recommendation_reason}"
        )

        return journey_options, executive_summary

    @classmethod
    def _generate_explanation(
        cls,
        item: Dict[str, Any],
        all_items: List[Dict[str, Any]],
        preference: str,
        is_winner: bool
    ) -> Tuple[List[str], List[str], str, str]:
        d = item["data"]
        dur = d["total_duration_minutes"]
        fare = d["total_fare_inr"]
        walk = d["total_walking_meters"]
        trans = d["total_transfers"]

        # Benchmarks
        fastest_item = min(all_items, key=lambda x: x["data"]["total_duration_minutes"])
        cheapest_item = min(all_items, key=lambda x: x["data"]["total_fare_inr"])
        least_walk_item = min(all_items, key=lambda x: x["data"]["total_walking_meters"])
        min_trans_item = min(all_items, key=lambda x: x["data"]["total_transfers"])

        advantages = []
        disadvantages = []

        # Evaluate time
        if dur == fastest_item["data"]["total_duration_minutes"]:
            advantages.append(f"Fastest option on the corridor ({dur} mins total).")
        elif dur - fastest_item["data"]["total_duration_minutes"] <= 10:
            advantages.append(f"Competitive transit duration ({dur} mins).")
        else:
            disadvantages.append(f"Takes {dur - fastest_item['data']['total_duration_minutes']} mins longer than the quickest alternative.")

        # Evaluate cost
        if fare == cheapest_item["data"]["total_fare_inr"]:
            advantages.append(f"Lowest estimated fare (₹{fare:.0f}).")
        elif fare - cheapest_item["data"]["total_fare_inr"] <= 10:
            advantages.append(f"Economical fare at ₹{fare:.0f}.")
        else:
            disadvantages.append(f"Cost is ₹{fare - cheapest_item['data']['total_fare_inr']:.0f} higher than the cheapest budget alternative.")

        # Evaluate walking
        if walk == least_walk_item["data"]["total_walking_meters"]:
            advantages.append(f"Minimum pedestrian effort ({walk}m total walking).")
        elif walk <= 300:
            advantages.append(f"Very light walking footprint ({walk}m).")
        else:
            disadvantages.append(f"Requires {walk}m of walking between stops and platforms.")

        # Evaluate transfers
        if trans == 0:
            advantages.append("Seamless 0-transfer single vehicle trip.")
        elif trans == 1:
            advantages.append("Only 1 straightforward vehicle transfer.")
        else:
            disadvantages.append(f"Requires {trans} transit transfers along the corridor.")

        # Recommendation Rationale
        if is_winner:
            if preference == JourneyPreference.FASTEST:
                reason = (
                    f"Selected as the #1 route because it minimizes commute time to {dur} minutes. "
                    f"Prioritizes high-speed right-of-way transit."
                )
                sacrifices = (
                    f"Compared to budget road transit, you pay ₹{fare - cheapest_item['data']['total_fare_inr']:.0f} extra, "
                    f"but save {cheapest_item['data']['total_duration_minutes'] - dur} minutes of road congestion."
                ) if fare > cheapest_item["data"]["total_fare_inr"] else "Optimal on both speed and convenience."

            elif preference == JourneyPreference.CHEAPEST:
                reason = (
                    f"Selected as the top route because it offers the lowest out-of-pocket travel fare of ₹{fare:.0f}. "
                    f"Ideal for budget-conscious daily commuters."
                )
                sacrifices = (
                    f"You sacrifice {dur - fastest_item['data']['total_duration_minutes']} minutes compared to the rapid metro alternative "
                    f"in exchange for paying only ₹{fare:.0f}."
                ) if dur > fastest_item["data"]["total_duration_minutes"] else "No sacrifices: top economy with rapid speed."

            elif preference == JourneyPreference.LEAST_WALKING:
                reason = (
                    f"Selected because it requires only {walk}m of walking, maximizing accessibility and comfort."
                )
                sacrifices = (
                    f"May involve a slightly longer transit wait or ₹{fare - cheapest_item['data']['total_fare_inr']:.0f} fare difference "
                    f"to keep walking minimal."
                )

            elif preference == JourneyPreference.FEWEST_TRANSFERS:
                reason = (
                    f"Recommended because it eliminates transfer friction with {trans} transfers. "
                    f"Board once and travel directly to your destination stop."
                )
                sacrifices = (
                    f"Takes {dur - fastest_item['data']['total_duration_minutes']} mins more than multi-modal express transfers."
                    if dur > fastest_item["data"]["total_duration_minutes"] else "Zero transfers without sacrificing speed."
                )

            else:  # BEST_OVERALL
                reason = (
                    f"Recommended as the Best Overall balance: fast {dur}-minute transit, affordable ₹{fare:.0f} fare, "
                    f"and only {trans} transfer."
                )
                sacrifices = (
                    f"Well-balanced compromise across time, cost and effort without extreme penalties."
                )
        else:
            reason = (
                f"Ranked as an alternative option. Offers distinct trade-offs between duration ({dur} min) "
                f"and fare (₹{fare:.0f})."
            )
            sacrifices = f"Trade-offs compared to the top recommendation: duration difference of {dur - top_dur(all_items)} mins."

        return advantages, disadvantages, reason, sacrifices


def top_dur(items: List[Dict[str, Any]]) -> int:
    return items[0]["data"]["total_duration_minutes"] if items else 0
