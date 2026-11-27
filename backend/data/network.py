"""
Core Transit Corridor & Pedestrian Interchange Graph for KOLKATA ONE.
Loaded directly from verified shared JSON (`transitNetwork.json`) to preserve
strict parity with frontend/Netlify routing.
"""
import json
from pathlib import Path
from typing import Any, Dict, List

_NETWORK_FILE = Path(__file__).with_name("transitNetwork.json")
_RAW_NETWORK = json.loads(_NETWORK_FILE.read_text(encoding="utf-8"))

TRANSIT_LINES: Dict[str, Dict[str, Any]] = _RAW_NETWORK["lines"]
WALKING_LINKS: List[Dict[str, Any]] = _RAW_NETWORK["walking_links"]
