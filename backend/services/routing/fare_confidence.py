"""
Independent Availability Confidence & Fare Confidence Model for KOLKATA ONE v1.2.0.
"""
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .models import DirectedCorridor, FareAssessment


def assess_availability_confidence(
    corridors: Sequence[DirectedCorridor],
    max_walk_access_m: int,
    transfer_count: int = 0,
) -> Tuple[str, str, List[str]]:
    warnings: List[str] = []
    any_partial = any(c.verification_status == "PARTIALLY_VERIFIED" for c in corridors)
    verif_status = "PARTIALLY_VERIFIED" if any_partial else "VERIFIED"

    for c in corridors:
        if c.verification_status == "PARTIALLY_VERIFIED":
            note = c.audit_note or f"{c.route_name} is partially verified; local stand bays or segmentation may vary."
            warnings.append(f"Partially verified corridor ({c.route_name}): {note}")

    if max_walk_access_m >= 750:
        warnings.append(
            f"Includes a {max_walk_access_m}m walk to/from the nearest audited shared-auto stand."
        )

    if not any_partial and transfer_count == 0 and max_walk_access_m <= 700:
        avail = "HIGH"
    elif any_partial and (transfer_count > 0 or max_walk_access_m >= 750):
        avail = "LOW"
    else:
        avail = "MEDIUM"

    return avail, verif_status, list(dict.fromkeys(warnings))


def assess_auto_leg_fare(
    corridor: DirectedCorridor,
    seg_dist_km: float,
    total_corr_km: Optional[float] = None,
) -> FareAssessment:
    f_status = corridor.fare_status
    has_any_numeric = any(
        v is not None for v in (corridor.fare_inr, corridor.fare_min_inr, corridor.fare_max_inr)
    )
    avail_tag = "Partially Verified Corridor" if corridor.verification_status == "PARTIALLY_VERIFIED" else "Verified Corridor"

    if f_status == "unavailable" or not has_any_numeric:
        return FareAssessment(
            fare_confidence="UNAVAILABLE",
            fare_type="unavailable",
            amount_inr=None,
            fare_min_inr=None,
            fare_max_inr=None,
            display_label="Fare Unavailable",
            pricing_source=f"{avail_tag} • Fare Unavailable",
            fare_conditions=corridor.fare_estimation_method or "Confirmed fare data is unavailable for this corridor; verify locally at the auto stand.",
            last_updated=corridor.last_verified,
        )

    ratio = 1.0
    if total_corr_km and total_corr_km > 0.2 and seg_dist_km > 0:
        ratio = min(1.0, max(0.35, seg_dist_km / total_corr_km))

    if f_status in ("official", "verified") and corridor.fare_inr is not None:
        val = round(corridor.fare_inr, 2)
        lo = round(corridor.fare_min_inr, 2) if corridor.fare_min_inr is not None else val
        hi = round(corridor.fare_max_inr, 2) if corridor.fare_max_inr is not None else val
        disp = f"₹{int(round(lo))}–₹{int(round(hi))}" if round(hi) > round(lo) else f"₹{int(round(val))}"
        return FareAssessment(
            fare_confidence="VERIFIED",
            fare_type="official",
            amount_inr=val,
            fare_min_inr=lo,
            fare_max_inr=hi,
            display_label=disp,
            pricing_source=f"Verified Shared-Auto Tariff ({corridor.source_name})",
            fare_conditions=corridor.fare_estimation_method or "Documented shared-auto stage fare.",
            last_updated=corridor.last_verified,
        )

    f_min = corridor.fare_min_inr
    f_max = corridor.fare_max_inr
    f_val = corridor.fare_inr
    if f_min is not None and f_max is not None and f_max >= f_min:
        s_min = max(10.0, round(f_min * ratio))
        s_max = max(s_min, round(f_max * ratio))
        s_mid = round((s_min + s_max) / 2.0)
        disp = (
            f"₹{int(s_min)}–₹{int(s_max)} (Estimated)"
            if s_max > s_min
            else f"₹{int(s_mid)} (Estimated)"
        )
        return FareAssessment(
            fare_confidence="ESTIMATED",
            fare_type="estimated",
            amount_inr=float(s_mid),
            fare_min_inr=float(s_min),
            fare_max_inr=float(s_max),
            display_label=disp,
            pricing_source=f"Estimated Shared-Auto Range ({corridor.fare_source})",
            fare_conditions=corridor.fare_estimation_method or "Estimated union stage range; verify at stand.",
            last_updated=corridor.last_verified,
        )

    base_num = f_val if f_val is not None else (f_min if f_min is not None else f_max)
    if base_num is None:
        return FareAssessment(
            fare_confidence="UNAVAILABLE",
            fare_type="unavailable",
            amount_inr=None,
            fare_min_inr=None,
            fare_max_inr=None,
            display_label="Fare Unavailable",
            pricing_source=f"{avail_tag} • Fare Unavailable",
            fare_conditions=corridor.fare_estimation_method or "Confirmed fare data is unavailable for this corridor; verify locally at the auto stand.",
            last_updated=corridor.last_verified,
        )
    est_val = max(10.0, round(base_num * ratio))
    return FareAssessment(
        fare_confidence="ESTIMATED",
        fare_type="estimated",
        amount_inr=float(est_val),
        fare_min_inr=float(est_val),
        fare_max_inr=float(est_val),
        display_label=f"₹{int(est_val)} (Estimated)",
        pricing_source=f"Estimated Shared-Auto Fare ({corridor.fare_source})",
        fare_conditions=corridor.fare_estimation_method or "Estimated commuter stage fare; verify at stand.",
        last_updated=corridor.last_verified,
    )


def rollup_journey_fare(legs: Sequence[Dict[str, Any]]) -> Tuple[Optional[float], Dict[str, Any], str]:
    transit_legs = [lg for lg in legs if lg.get("mode") != "walking"]
    if not transit_legs:
        return (
            0.0,
            {
                "amount_inr": 0.0,
                "fare_min_inr": 0.0,
                "fare_max_inr": 0.0,
                "fare_type": "official",
                "pricing_source": "Pedestrian Access (No Ticket Required)",
                "fare_conditions": "Walking route — no transit fare required.",
                "last_updated": "2026-11-30",
            },
            "VERIFIED",
        )

    types = [(lg.get("fare_details") or {}).get("fare_type", "estimated") for lg in transit_legs]
    if any(t == "unavailable" for t in types) or any(
        lg.get("fare_confidence") == "UNAVAILABLE"
        or lg.get("fare_inr") is None
        or (lg.get("fare_details") is not None and lg["fare_details"].get("amount_inr") is None)
        for lg in transit_legs
    ):
        sources = list(dict.fromkeys((lg.get("fare_details") or {}).get("pricing_source", "Transit Tariff") for lg in transit_legs))
        return (
            None,
            {
                "amount_inr": None,
                "fare_min_inr": None,
                "fare_max_inr": None,
                "fare_type": "unavailable",
                "fare_confidence": "UNAVAILABLE",
                "display_label": "Fare Unavailable",
                "pricing_source": " + ".join(sources[:2]),
                "fare_conditions": "Fare data unavailable for one or more transit legs; confirm locally before boarding.",
                "last_updated": "2026-11-30",
            },
            "UNAVAILABLE",
        )

    total_amt = 0.0
    total_min = 0.0
    total_max = 0.0
    for lg in transit_legs:
        fd = lg.get("fare_details") or {}
        amt = float(fd["amount_inr"]) if fd.get("amount_inr") is not None else float(lg["fare_inr"])
        lo = float(fd["fare_min_inr"]) if fd.get("fare_min_inr") is not None else amt
        hi = float(fd["fare_max_inr"]) if fd.get("fare_max_inr") is not None else amt
        total_amt += amt
        total_min += lo
        total_max += hi

    all_official = all(t == "official" for t in types)
    fare_type = "official" if all_official else "estimated"
    fare_conf = "VERIFIED" if all_official else "ESTIMATED"
    sources = list(dict.fromkeys((lg.get("fare_details") or {}).get("pricing_source", "Kolkata Transit") for lg in transit_legs))

    return (
        round(total_amt, 2),
        {
            "amount_inr": round(total_amt, 2),
            "fare_min_inr": round(total_min, 2),
            "fare_max_inr": round(total_max, 2),
            "fare_type": fare_type,
            "pricing_source": " + ".join(sources[:2]),
            "fare_conditions": (
                "Official published fares across all legs."
                if all_official
                else "Includes estimated shared-auto or road transit fares; confirm at stand."
            ),
            "last_updated": "2026-11-30",
        },
        fare_conf,
    )
