"""
Deterministic deduplication and direct-auto preservation for KOLKATA ONE v1.2.0.
"""
from typing import Any, Dict, List, Sequence, Set


def _leg_signature(cand: Dict[str, Any]) -> str:
    parts = []
    for lg in cand.get("legs") or []:
        if lg.get("mode") == "walking":
            continue
        parts.append(
            f"{lg.get('mode')}:{lg.get('route_number') or lg.get('line_name')}:{lg.get('from_stop')}->{lg.get('to_stop')}"
        )
    return "|".join(parts) or cand.get("title", "")


def deduplicate_candidates(candidates: Sequence[Dict[str, Any]]) -> List[Dict[str, Any]]:
    ordered = sorted(
        candidates,
        key=lambda c: (
            0 if c.get("is_direct_auto") else 1,
            int(c.get("total_duration_minutes", 9999)),
            int(c.get("total_walking_meters", 9999)),
            str(c.get("route_id", "")),
        ),
    )
    deduped: List[Dict[str, Any]] = []
    seen_sigs: Set[str] = set()
    for cand in ordered:
        sig = _leg_signature(cand)
        if sig in seen_sigs:
            continue
        seen_sigs.add(sig)
        deduped.append(cand)
    return deduped
