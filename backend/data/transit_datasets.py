"""
Shared loader and fast indexes for Kolkata Metro & Kolkata Bus Route/Stop datasets.
"""
import json
from collections import defaultdict
from pathlib import Path
from typing import Any, Dict, List, Tuple

_BASE = Path(__file__).parent

METRO_DATASET: Dict[str, Any] = json.loads((_BASE / "kolkataMetro.json").read_text(encoding="utf-8"))
BUS_DATASET: Dict[str, Any] = json.loads((_BASE / "kolkataBuses.json").read_text(encoding="utf-8"))
AUTO_DATASET: Dict[str, Any] = json.loads((_BASE / "kolkataAutos.json").read_text(encoding="utf-8"))

BUS_STOPS: Dict[str, Dict[str, Any]] = BUS_DATASET["stops"]
BUS_ROUTES: List[Dict[str, Any]] = BUS_DATASET["routes"]
AUTO_STANDS: Dict[str, Dict[str, Any]] = AUTO_DATASET.get("stands", {})
AUTO_CORRIDORS: List[Dict[str, Any]] = AUTO_DATASET.get("corridors", [])


def is_route_verified_and_active(route: Dict[str, Any]) -> bool:
    return (
        route.get("verification_status") == "VERIFIED"
        and route.get("service_status") == "ACTIVE"
        and len(route.get("ordered_stop_ids") or route.get("stop_ids") or []) >= 2
    )


def is_auto_corridor_usable(route: Dict[str, Any], allow_partially_verified: bool = True) -> bool:
    """Shared-auto corridors require ACTIVE status and VERIFIED (or PARTIALLY_VERIFIED when enabled) provenance."""
    allowed_verif = ("VERIFIED", "PARTIALLY_VERIFIED") if allow_partially_verified else ("VERIFIED",)
    return (
        route.get("verification_status") in allowed_verif
        and route.get("service_status") == "ACTIVE"
        and len(route.get("ordered_stop_ids") or route.get("stop_ids") or []) >= 2
    )


# Index: stop_id -> list of (route_index, stop_position_index) for strictly VERIFIED + ACTIVE routes only
STOP_TO_BUS_ROUTES: Dict[str, List[Tuple[int, int]]] = defaultdict(list)
for _r_idx, _rt in enumerate(BUS_ROUTES):
    if not is_route_verified_and_active(_rt):
        continue
    for _pos, _sid in enumerate(_rt["stop_ids"]):
        STOP_TO_BUS_ROUTES[_sid].append((_r_idx, _pos))
