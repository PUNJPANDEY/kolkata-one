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

BUS_STOPS: Dict[str, Dict[str, Any]] = BUS_DATASET["stops"]
BUS_ROUTES: List[Dict[str, Any]] = BUS_DATASET["routes"]

# Index: stop_id -> list of (route_index, stop_position_index)
STOP_TO_BUS_ROUTES: Dict[str, List[Tuple[int, int]]] = defaultdict(list)
for _r_idx, _rt in enumerate(BUS_ROUTES):
    for _pos, _sid in enumerate(_rt["stop_ids"]):
        STOP_TO_BUS_ROUTES[_sid].append((_r_idx, _pos))
