"""
Verified Transit Hub, Metro Station & Landmark Database for KOLKATA ONE.
Loaded directly from verified shared JSON (`kolkataHubs.json`) to maintain
strict parity with the TypeScript client & Netlify Functions engine.
"""
import json
from pathlib import Path
from typing import Dict, List

from models.schemas import Location

_DATA_FILE = Path(__file__).with_name("kolkataHubs.json")
_RAW_HUBS = json.loads(_DATA_FILE.read_text(encoding="utf-8"))

LOCATIONS_DB: Dict[str, Location] = {
    item["id"]: Location(**item) for item in _RAW_HUBS
}


def get_all_locations() -> List[Location]:
    return list(LOCATIONS_DB.values())


def get_location_by_id(loc_id: str) -> Location:
    if loc_id not in LOCATIONS_DB:
        raise KeyError(f"Location ID '{loc_id}' not found in Kolkata transit database.")
    return LOCATIONS_DB[loc_id]


def search_locations(query: str) -> List[Location]:
    q = query.strip().lower()
    if not q:
        return get_all_locations()

    results = []
    for loc in LOCATIONS_DB.values():
        if (
            q in loc.name.lower()
            or q in loc.zone.lower()
            or q in loc.category.lower()
            or any(q in lm.lower() for lm in loc.nearby_landmarks)
            or any(q in mode.lower() for mode in loc.available_modes)
        ):
            results.append(loc)
    return results
