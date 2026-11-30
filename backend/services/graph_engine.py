"""
Multimodal Kolkata Transit Graph Engine, Authoritative Metro Solver,
Verified Bus Route/Stop Matcher, & Honest Fare Calculator.
TEAM AKYA | KOLKATA ONE
"""
import heapq
import math
from typing import Any, Dict, List, Optional, Set, Tuple

from data.locations import LOCATIONS_DB, get_all_locations
from data.network import TRANSIT_LINES, WALKING_LINKS
from data.transit_datasets import (
    AUTO_CORRIDORS,
    AUTO_DATASET,
    AUTO_STANDS,
    BUS_DATASET,
    BUS_ROUTES,
    BUS_STOPS,
    METRO_DATASET,
    STOP_TO_BUS_ROUTES,
    is_auto_corridor_usable,
    is_route_verified_and_active,
)
from models.schemas import (
    AccessibilityInfo,
    Coordinates,
    Location,
    ModeFeasibilityItem,
    SurroundingStop,
)

KOLKATA_BOUNDS = {
    "min_lat": 22.35,
    "max_lat": 22.85,
    "min_lng": 88.20,
    "max_lng": 88.65,
}

DATA_VERIFIED_DATE = METRO_DATASET["meta"].get("last_verified", "2026-11-26")

_METRO_STATIONS: Dict[str, Dict[str, Any]] = METRO_DATASET["stations"]
_METRO_LINES_BY_ID: Dict[str, Dict[str, Any]] = {
    line["line_id"]: line for line in METRO_DATASET["lines"]
}
_METRO_INTERCHANGES: List[Dict[str, Any]] = METRO_DATASET["interchanges"]

_EXISTING_STATION_TO_HUB = {
    "blue_dum_dum": "dum_dum_station",
    "blue_esplanade": "esplanade_hub",
    "blue_park_street": "park_street_hub",
    "green_howrah_maidan": "howrah_maidan",
    "green_howrah": "howrah_station",
    "green_mahakaran": "mahakaran_metro",
    "green_esplanade": "esplanade_hub",
    "green_sealdah": "sealdah_station",
    "green_phoolbagan": "phoolbagan_metro",
    "green_salt_lake_stadium": "salt_lake_stadium_metro",
    "green_karunamoyee": "karunamoyee_hub",
    "green_sector_v": "sector_v_metro",
    "yellow_noapara": "blue_noapara",
}


def haversine_meters(c1: Coordinates, c2: Coordinates) -> float:
    return haversine_coords(c1.lat, c1.lng, c2.lat, c2.lng)


def haversine_coords(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6371000.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def is_within_kolkata_bounds(coords: Coordinates) -> bool:
    return (
        KOLKATA_BOUNDS["min_lat"] <= coords.lat <= KOLKATA_BOUNDS["max_lat"]
        and KOLKATA_BOUNDS["min_lng"] <= coords.lng <= KOLKATA_BOUNDS["max_lng"]
    )


def calculate_kolkata_metro_fare(distance_km: float, line_id: str = "blue_line_metro") -> float:
    """Official Metro Railway Kolkata single-journey Token/QR distance slab."""
    slabs = METRO_DATASET["meta"]["fare_slabs"]
    scheme = _METRO_LINES_BY_ID.get(line_id, {}).get("fare_scheme", "blue_line")
    if line_id in slabs:
        scheme = line_id
    rules = slabs.get(scheme, slabs["blue_line"])
    d = max(0.2, distance_km)
    for row in rules:
        if d <= row["max_km"]:
            return float(row["fare_inr"])
    return float(rules[-1]["fare_inr"])


def calculate_kolkata_bus_fare(distance_km: float, fare_rule: str = "wb_ordinary_bus") -> Tuple[float, float, float]:
    """
    Returns (display_fare_inr, min_inr, max_inr) based on verified WB 2018 statutory
    stage carriage / minibus table or WBTC AC tariff slab. Marked as 'estimated'.
    """
    d = max(0.5, distance_km)
    rules = BUS_DATASET["meta"]["fare_rules"].get(fare_rule) or BUS_DATASET["meta"]["fare_rules"]["wb_ordinary_bus"]
    base_fare = None
    for max_km, price in rules["slabs_km"]:
        if d <= max_km:
            base_fare = float(price)
            break
    if base_fare is None:
        last_km, last_price = rules["slabs_km"][-1]
        if fare_rule == "wb_minibus":
            extra = math.ceil((d - last_km) / 3.0) * 1.0
        elif fare_rule == "wb_ac_bus":
            extra = math.ceil((d - last_km) / 6.0) * 5.0
        else:
            extra = math.ceil((d - last_km) / 4.0) * 1.0
        base_fare = float(last_price + extra)

    offset = float(rules.get("min_est_range_offset", 4))
    max_fare = base_fare + offset
    mid = round(base_fare + (2.0 if fare_rule != "wb_ac_bus" else 0.0))
    return float(mid), base_fare, max_fare


def build_leg_fare_details(
    mode: str,
    distance_km: float,
    line_id: str = "",
    fare_rule: str = "wb_ordinary_bus",
    custom_note: Optional[str] = None,
) -> Dict[str, Any]:
    if mode == "walking":
        return {
            "amount_inr": 0.0,
            "fare_min_inr": 0.0,
            "fare_max_inr": 0.0,
            "fare_type": "official",
            "pricing_source": "Pedestrian Access",
            "fare_conditions": "Zero transit fare",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "metro":
        fare = calculate_kolkata_metro_fare(distance_km, line_id or "blue_line_metro")
        return {
            "amount_inr": fare,
            "fare_min_inr": max(5.0, round(fare * 0.9)),
            "fare_max_inr": fare,
            "fare_type": "official",
            "pricing_source": "Metro Railway Kolkata Official Distance Slab",
            "fare_conditions": custom_note or f"Token/QR ₹{int(fare)}; Smart Card saves ~10% where applicable.",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "ferry":
        return {
            "amount_inr": 6.0,
            "fare_min_inr": 6.0,
            "fare_max_inr": 10.0,
            "fare_type": "official",
            "pricing_source": "WBTIDC Hooghly Launch Tariff",
            "fare_conditions": "Standard passenger ferry ticket (6 AM – 8:30 PM approx.).",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "train":
        fare = 5.0 if distance_km <= 20 else 10.0
        return {
            "amount_inr": fare,
            "fare_min_inr": fare,
            "fare_max_inr": fare,
            "fare_type": "official",
            "pricing_source": "Eastern Railway Suburban EMU Tariff",
            "fare_conditions": "Second-class unreserved suburban EMU fare.",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "tram":
        return {
            "amount_inr": 7.0,
            "fare_min_inr": 7.0,
            "fare_max_inr": 7.0,
            "fare_type": "official",
            "pricing_source": "WBTC Heritage Tram Tariff",
            "fare_conditions": "Operational only on active tram track corridor (Esplanade–College St–Shyambazar).",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "bus":
        mid, mn, mx = calculate_kolkata_bus_fare(distance_km, fare_rule)
        rule_meta = BUS_DATASET["meta"]["fare_rules"].get(fare_rule, BUS_DATASET["meta"]["fare_rules"]["wb_ordinary_bus"])
        return {
            "amount_inr": mid,
            "fare_min_inr": mn,
            "fare_max_inr": mx,
            "fare_type": "estimated",
            "pricing_source": rule_meta["label"],
            "fare_conditions": custom_note or rule_meta["note"],
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "auto":
        amt = 12.0 if distance_km <= 2.2 else (15.0 if distance_km <= 4.0 else 20.0)
        return {
            "amount_inr": amt,
            "fare_min_inr": max(10.0, amt - 2.0),
            "fare_max_inr": amt + 5.0,
            "fare_type": "estimated",
            "pricing_source": "Kolkata Shared Auto Union Tariff (Est.)",
            "fare_conditions": "Fixed per-seat union corridor rate; varies by stand & route.",
            "last_updated": DATA_VERIFIED_DATE,
        }
    if mode == "taxi":
        extra_km = max(0.0, distance_km - 2.0)
        calc = round(30.0 + extra_km * 15.0)
        mn = round(calc * 0.92)
        mx = round(calc * 1.25)
        return {
            "amount_inr": float(calc),
            "fare_min_inr": float(mn),
            "fare_max_inr": float(mx),
            "fare_type": "calculated",
            "pricing_source": "WB Transport Dept. Notification 2529-WT (₹30 base + ₹15/km)",
            "fare_conditions": f"Metered calculation (est. wait/signal variance ₹{mn}–₹{mx}); app cabs vary with demand.",
            "last_updated": DATA_VERIFIED_DATE,
        }
    return {
        "amount_inr": None,
        "fare_type": "unavailable",
        "pricing_source": "Tariff Unavailable",
        "fare_conditions": "Verified fare not available for this mode.",
        "last_updated": DATA_VERIFIED_DATE,
    }


def _coord_dict(coords: Coordinates) -> Dict[str, float]:
    return {"lat": coords.lat, "lng": coords.lng}


def _make_walk_leg(
    idx: int,
    from_name: str,
    to_name: str,
    c1: Coordinates,
    c2: Coordinates,
    walk_m: int,
    duration_min: int,
    instructions: str,
) -> Dict[str, Any]:
    return {
        "leg_id": f"walk_{idx}_{walk_m}",
        "mode": "walking",
        "line_name": "Pedestrian Walk",
        "from_stop": from_name,
        "to_stop": to_name,
        "from_coordinates": _coord_dict(c1),
        "to_coordinates": _coord_dict(c2),
        "duration_minutes": max(1, duration_min),
        "fare_inr": 0.0,
        "fare_details": build_leg_fare_details("walking", walk_m / 1000.0),
        "walking_meters": walk_m,
        "distance_meters": walk_m,
        "instructions": instructions,
        "intermediate_stops": [],
        "schedule_frequency_min": 1,
        "crowd_status": "Low",
        "status_label": "VERIFIED",
        "geometry": [[c1.lat, c1.lng], [c2.lat, c2.lng]],
        "service_category": "Walk",
    }


def _build_auto_leg_fare(
    corr: Dict[str, Any],
    seg_dist_km: float,
    total_corr_dist_km: float,
) -> Dict[str, Any]:
    """Resolves documented > credible range > distance-estimated shared-auto fare, preserving unavailable separately."""
    fare_status = str(corr.get("fare_status") or "").lower()
    is_partial = corr.get("verification_status") == "PARTIALLY_VERIFIED"
    avail_tag = "Partially verified corridor" if is_partial else "Confirmed operating corridor"

    if fare_status == "unavailable":
        return {
            "amount_inr": None,
            "fare_min_inr": None,
            "fare_max_inr": None,
            "fare_type": "unavailable",
            "pricing_source": "Shared Auto Stand Confirmed • Fare Unavailable",
            "fare_conditions": f"{avail_tag}; exact union fare is currently unavailable.",
            "last_updated": DATA_VERIFIED_DATE,
        }

    if fare_status in ("official", "documented") and corr.get("fare_inr") is not None:
        doc_amt = float(corr["fare_inr"])
        return {
            "amount_inr": doc_amt,
            "fare_min_inr": doc_amt,
            "fare_max_inr": doc_amt,
            "fare_type": "official",
            "pricing_source": f"Documented Shared Auto Tariff ({corr.get('source_name', 'RTA')})",
            "fare_conditions": f"{avail_tag}; documented per-seat rate.",
            "last_updated": DATA_VERIFIED_DATE,
        }

    c_min = corr.get("fare_min_inr")
    c_max = corr.get("fare_max_inr")
    c_mid = corr.get("fare_inr")
    ratio = min(1.0, max(0.35, seg_dist_km / max(0.5, total_corr_dist_km))) if total_corr_dist_km > 0 else 1.0

    if c_min is not None and c_max is not None:
        if ratio < 0.72:
            mn = max(10.0, float(round(float(c_min) * (0.55 + 0.45 * ratio))))
            mx = max(mn + 3.0, float(round(float(c_max) * (0.55 + 0.45 * ratio))))
        else:
            mn = float(c_min)
            mx = float(c_max)
        amt = float(round((mn + mx) / 2.0))
        return {
            "amount_inr": amt,
            "fare_min_inr": mn,
            "fare_max_inr": mx,
            "fare_type": "estimated",
            "pricing_source": f"Shared Auto Stand Range (Est. • {avail_tag})",
            "fare_conditions": corr.get("audit_note") or f"{avail_tag}; typical shared per-seat rate ₹{int(mn)}–₹{int(mx)}, not officially fixed.",
            "last_updated": DATA_VERIFIED_DATE,
        }

    if c_mid is not None:
        amt = float(c_mid) if ratio >= 0.72 else max(10.0, float(round(float(c_mid) * (0.55 + 0.45 * ratio))))
        mn = max(10.0, amt - 3.0)
        mx = amt + 5.0
        return {
            "amount_inr": amt,
            "fare_min_inr": mn,
            "fare_max_inr": mx,
            "fare_type": "estimated",
            "pricing_source": f"Shared Auto Commuter Estimate ({avail_tag})",
            "fare_conditions": f"{avail_tag}; approximate range ₹{int(mn)}–₹{int(mx)}, varies by stage and demand.",
            "last_updated": DATA_VERIFIED_DATE,
        }

    # Fallback distance-based estimate from local stage slabs
    base = build_leg_fare_details("auto", seg_dist_km)
    base["fare_conditions"] = f"{avail_tag}; distance-estimated local range, confirm rate at stand."
    return base


def _rollup_journey_fare_details(legs: List[Dict[str, Any]], override_note: Optional[str] = None) -> Dict[str, Any]:
    non_walk_legs = [lg for lg in legs if lg.get("mode") != "walking"]
    paid_legs = [
        lg for lg in non_walk_legs
        if (lg.get("fare_inr") or 0) > 0 or lg.get("fare_details", {}).get("fare_type") == "unavailable"
    ]
    if not paid_legs:
        return {
            "amount_inr": 0.0,
            "fare_min_inr": 0.0,
            "fare_max_inr": 0.0,
            "fare_type": "official",
            "pricing_source": "Pedestrian Route (Free)",
            "fare_conditions": "Zero transit fare",
            "last_updated": DATA_VERIFIED_DATE,
        }

    fare_types = [lg.get("fare_details", {}).get("fare_type", "estimated") for lg in paid_legs]
    total_amt = sum(float(lg.get("fare_inr") or 0) for lg in legs)
    total_min = sum(float(lg.get("fare_details", {}).get("fare_min_inr") or lg.get("fare_inr") or 0) for lg in legs)
    total_max = sum(float(lg.get("fare_details", {}).get("fare_max_inr") or lg.get("fare_inr") or 0) for lg in legs)

    if any(ft == "unavailable" for ft in fare_types):
        top_type = "unavailable"
    elif all(ft == "official" for ft in fare_types):
        top_type = "official"
    elif any(ft == "estimated" for ft in fare_types):
        top_type = "estimated"
    else:
        top_type = "calculated"

    sources = list(dict.fromkeys(
        lg.get("fare_details", {}).get("pricing_source", "Kolkata Transit")
        for lg in paid_legs
    ))
    parts = [
        f"{lg.get('route_number') or lg.get('line_name').split('(')[0].strip()}: "
        + ("Fare unavailable" if lg.get("fare_details", {}).get("fare_type") == "unavailable" else f"₹{int(round(lg['fare_inr']))} ({lg.get('fare_details', {}).get('fare_type', 'est')})")
        for lg in paid_legs
    ]
    return {
        "amount_inr": round(total_amt, 1) if top_type != "unavailable" else 0.0,
        "fare_min_inr": round(total_min, 1) if top_type != "unavailable" else 0.0,
        "fare_max_inr": round(total_max, 1) if top_type != "unavailable" else 0.0,
        "fare_type": top_type,
        "pricing_source": " + ".join(sources[:2]),
        "fare_conditions": override_note or (" • ".join(parts)),
        "last_updated": DATA_VERIFIED_DATE,
    }


class MultimodalGraphEngine:
    def __init__(self):
        self.locations = LOCATIONS_DB
        self.lines = TRANSIT_LINES
        self.walking_links = WALKING_LINKS
        self.adj: Dict[str, List[Dict[str, Any]]] = self._build_graph()

    def _build_graph(self) -> Dict[str, List[Dict[str, Any]]]:
        adj: Dict[str, List[Dict[str, Any]]] = {loc_id: [] for loc_id in self.locations}
        for line_id, line in self.lines.items():
            # Strictly exclude unverified/inactive lines and any summary bus/auto shortcuts;
            # live bus and shared-auto matching is governed exclusively by verified datasets.
            if (
                line.get("verification_status", "VERIFIED") != "VERIFIED"
                or line.get("service_status", "ACTIVE") != "ACTIVE"
                or line.get("mode") in ("bus", "auto")
            ):
                continue
            stops = line["stops"]
            mode = line["mode"]
            freq = line["frequency_min"]
            crowd = line["crowd_status"]
            fare_scheme = line["fare_scheme"]

            for i in range(len(stops) - 1):
                u, v = stops[i], stops[i + 1]
                if u not in self.locations or v not in self.locations:
                    continue
                dist_m = int(haversine_meters(self.locations[u].coordinates, self.locations[v].coordinates))
                if mode == "metro":
                    speed = _METRO_LINES_BY_ID.get(line_id, {}).get("speed_kmh", 34.0)
                    seg_min = max(2, round((dist_m / 1000.0) / speed * 60.0 + 0.5))
                elif mode == "ferry":
                    seg_min = max(6, round(dist_m / 240.0))
                elif mode == "train":
                    seg_min = max(4, round(dist_m / 480.0))
                else:
                    seg_min = max(line.get("avg_segment_min", 6), round((dist_m / 1000.0) / 17.5 * 60.0))

                for a, b in ((u, v), (v, u)):
                    adj[a].append({
                        "to": b,
                        "line_id": line_id,
                        "line_name": line["name"],
                        "mode": mode,
                        "duration": seg_min,
                        "walking_meters": 0,
                        "distance_meters": dist_m,
                        "freq": freq,
                        "crowd": crowd,
                        "fare_scheme": fare_scheme,
                    })

        for w in self.walking_links:
            u, v = w["from"], w["to"]
            if u not in self.locations or v not in self.locations:
                continue
            for a, b in ((u, v), (v, u)):
                adj[a].append({
                    "to": b,
                    "line_id": "walk_link",
                    "line_name": "Pedestrian Interchange Walk",
                    "mode": "walking",
                    "duration": w["duration_min"],
                    "walking_meters": w["walking_meters"],
                    "distance_meters": w["walking_meters"],
                    "freq": 1,
                    "crowd": "Low",
                    "fare_scheme": "walk",
                    "desc": w["description"],
                })
        return adj

    def synthesize_dynamic_location(
        self,
        name: str,
        coords: Coordinates,
        zone: str = "Kolkata Metropolitan",
        loc_id: Optional[str] = None,
        source: str = "geocoded",
    ) -> Location:
        feeders = self.build_surrounding_from_coords(coords)
        modes = list(dict.fromkeys([f.mode for f in feeders] + ["bus", "taxi", "walking"]))
        return Location(
            id=loc_id or f"dyn_{round(coords.lat, 4)}_{round(coords.lng, 4)}",
            name=name,
            category="geocoded_point",
            coordinates=coords,
            zone=zone,
            description=f"Dynamic Kolkata point ({source}) near verified Metro & bus corridors.",
            available_modes=modes,
            nearby_landmarks=[f.name for f in feeders[:3]],
            surrounding_stops=feeders,
            accessibility=AccessibilityInfo(
                wheelchair_accessible=True,
                tactile_paths=False,
                elevator_present=False,
                escalators=False,
                crowd_index="Moderate",
                data_confidence="ESTIMATED" if source != "verified_hub" else "VERIFIED",
            ),
            data_status="VERIFIED" if source == "verified_hub" else "ESTIMATED",
        )

    def get_surrounding_stops(self, loc_id: str) -> List[SurroundingStop]:
        if loc_id in self.locations:
            loc = self.locations[loc_id]
            dynamic = self.build_surrounding_from_coords(loc.coordinates)
            seen = {s.name for s in loc.surrounding_stops}
            merged = list(loc.surrounding_stops) + [s for s in dynamic if s.name not in seen]
            return merged[:6]
        return []

    def build_surrounding_from_coords(self, coords: Coordinates, limit: int = 5) -> List[SurroundingStop]:
        """Dedicated discovery of nearest operational Metro station, Bus stops, and Ferry/Rail hubs."""
        candidates: List[Tuple[int, SurroundingStop]] = []

        # 1. Nearest Operational Metro Station
        metro_near = self.find_nearest_metro_stations(coords, max_m=4500, limit=2)
        for st, dm in metro_near:
            walk_m = max(1, round(dm / 75))
            candidates.append((
                dm,
                SurroundingStop(
                    id=f"metro_{st['id']}",
                    name=f"{st['name']} ({st['short_line']})",
                    mode="metro",
                    distance_meters=dm,
                    walking_min=walk_m,
                    description=f"Operational {st['short_line']} station; {'walkable access' if dm <= 1100 else 'short auto/feeder ride'}.",
                ),
            ))

        # 2. Nearest Verified Bus Stops
        bus_near = self.find_nearest_bus_stops(coords, max_m=1500, limit=2)
        for bst, dm in bus_near:
            walk_m = max(1, round(dm / 75))
            candidates.append((
                dm,
                SurroundingStop(
                    id=f"busstop_{bst['id']}",
                    name=bst["name"],
                    mode="bus",
                    distance_meters=dm,
                    walking_min=walk_m,
                    description="OSM-verified Kolkata bus stop serving stage carriage & WBTC routes.",
                ),
            ))

        # 3. Nearest Ferry / Suburban Rail hub within 2.5 km
        for hub in get_all_locations():
            if not any(m in hub.available_modes for m in ("ferry", "train")):
                continue
            dm = int(haversine_meters(coords, hub.coordinates))
            if dm <= 2500:
                mode = "ferry" if "ferry" in hub.available_modes else "train"
                candidates.append((
                    dm,
                    SurroundingStop(
                        id=f"hub_{hub.id}",
                        name=hub.name,
                        mode=mode,
                        distance_meters=dm,
                        walking_min=max(1, round(dm / 75)),
                        description=f"Verified Kolkata {mode} access hub.",
                    ),
                ))

        candidates.sort(key=lambda x: x[0])
        seen_names: Set[str] = set()
        result: List[SurroundingStop] = []
        for _, item in candidates:
            if item.name in seen_names:
                continue
            seen_names.add(item.name)
            result.append(item)
            if len(result) >= limit:
                break
        return result

    def find_nearest_metro_stations(
        self, coords: Coordinates, max_m: float = 3500.0, limit: int = 3
    ) -> List[Tuple[Dict[str, Any], int]]:
        hits: List[Tuple[int, Dict[str, Any]]] = []
        for st in _METRO_STATIONS.values():
            dm = int(round(haversine_coords(coords.lat, coords.lng, st["lat"], st["lng"])))
            if dm <= max_m:
                hits.append((dm, st))
        hits.sort(key=lambda x: x[0])
        return [(st, dm) for dm, st in hits[:limit]]

    def find_nearest_bus_stops(
        self, coords: Coordinates, max_m: float = 950.0, limit: int = 6
    ) -> List[Tuple[Dict[str, Any], int]]:
        hits: List[Tuple[int, Dict[str, Any]]] = []
        for bst in BUS_STOPS.values():
            dm = int(round(haversine_coords(coords.lat, coords.lng, bst["lat"], bst["lng"])))
            if dm <= max_m:
                hits.append((dm, bst))
        hits.sort(key=lambda x: x[0])
        return [(bst, dm) for dm, bst in hits[:limit]]

    def _find_metro_station_path(self, start_id: str, goal_id: str) -> Optional[List[Dict[str, Any]]]:
        """Shortest station path inside the operational 5-line Metro graph (0 or 1+ interchanges)."""
        if start_id == goal_id:
            return None
        # Build lightweight metro-only adjacency
        m_adj: Dict[str, List[Tuple[str, Dict[str, Any]]]] = {sid: [] for sid in _METRO_STATIONS}
        for line in METRO_DATASET["lines"]:
            sids = line["station_ids"]
            speed = line["speed_kmh"]
            for i in range(len(sids) - 1):
                u, v = sids[i], sids[i + 1]
                su, sv = _METRO_STATIONS[u], _METRO_STATIONS[v]
                seg_m = max(450, int(round(haversine_coords(su["lat"], su["lng"], sv["lat"], sv["lng"]) * 1.08)))
                seg_min = max(2, round((seg_m / 1000.0) / speed * 60.0 + line.get("dwell_min_per_stop", 0.45)))
                for a, b, dir_label in (
                    (u, v, line["termini"]["forward"]),
                    (v, u, line["termini"]["backward"]),
                ):
                    m_adj[a].append((b, {
                        "kind": "ride",
                        "line_id": line["line_id"],
                        "line_name": line["name"],
                        "short_line": line["short_name"],
                        "direction": f"Towards {dir_label}",
                        "duration": seg_min,
                        "distance_meters": seg_m,
                        "freq": line["frequency_min"],
                        "fare_scheme": line["fare_scheme"],
                    }))
        for ix in _METRO_INTERCHANGES:
            u, v = ix["from_station"], ix["to_station"]
            if u in m_adj and v in m_adj:
                m_adj[u].append((v, {
                    "kind": "interchange",
                    "line_id": "metro_interchange",
                    "line_name": ix["note"],
                    "duration": ix["walk_minutes"],
                    "walking_meters": ix["walk_meters"] if ix.get("same_system_transfer", True) else 0,
                    "distance_meters": ix["walk_meters"],
                    "same_system": ix.get("same_system_transfer", True),
                    "note": ix["note"],
                }))

        dist: Dict[str, int] = {start_id: 0}
        prev: Dict[str, Tuple[str, Dict[str, Any]]] = {}
        pq: List[Tuple[int, str]] = [(0, start_id)]
        visited: Set[str] = set()
        while pq:
            cost, u = heapq.heappop(pq)
            if u == goal_id:
                break
            if u in visited:
                continue
            visited.add(u)
            for v, edge in m_adj.get(u, []):
                penalty = 6 if edge["kind"] == "interchange" else 0
                if edge.get("kind") == "interchange" and not edge.get("same_system", True):
                    penalty = 18  # Prefer direct connected lines over broken Kavi Subhash surface hop
                nc = cost + edge["duration"] + penalty
                if nc < dist.get(v, 10**9):
                    dist[v] = nc
                    prev[v] = (u, edge)
                    heapq.heappush(pq, (nc, v))

        if goal_id not in prev:
            return None

        raw_edges: List[Tuple[str, str, Dict[str, Any]]] = []
        cur = goal_id
        while cur != start_id:
            p, edge = prev[cur]
            raw_edges.append((p, cur, edge))
            cur = p
        raw_edges.reverse()

        # Group contiguous ride edges along the same line_id
        grouped: List[Dict[str, Any]] = []
        for u, v, edge in raw_edges:
            if edge["kind"] == "interchange":
                grouped.append({
                    "kind": "interchange",
                    "from_id": u,
                    "to_id": v,
                    "edge": edge,
                })
            else:
                if grouped and grouped[-1]["kind"] == "ride" and grouped[-1]["line_id"] == edge["line_id"]:
                    grp = grouped[-1]
                    grp["station_ids"].append(v)
                    grp["duration"] += edge["duration"]
                    grp["distance_meters"] += edge["distance_meters"]
                else:
                    grouped.append({
                        "kind": "ride",
                        "line_id": edge["line_id"],
                        "line_name": edge["line_name"],
                        "short_line": edge["short_line"],
                        "direction": edge["direction"],
                        "freq": edge["freq"],
                        "fare_scheme": edge["fare_scheme"],
                        "station_ids": [u, v],
                        "duration": edge["duration"],
                        "distance_meters": edge["distance_meters"],
                    })
        return grouped

    @staticmethod
    def _is_detour_access_hub(
        origin: Coordinates, dest: Coordinates, access_point: Coordinates, direct_m: float
    ) -> bool:
        access_m = haversine_coords(origin.lat, origin.lng, access_point.lat, access_point.lng)
        if access_m <= 450:
            return False
        remaining = haversine_coords(access_point.lat, access_point.lng, dest.lat, dest.lng)
        if direct_m < 6000 and remaining > direct_m + access_m * 0.35:
            return True
        return False

    def _build_metro_candidates(self, origin_loc: Location, dest_loc: Location) -> List[Dict[str, Any]]:
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        # Only offer walkable Metro station access (<= 1150m); never fabricate unverified feeder autos.
        max_access_m = 1000.0 if direct_m < 2200 else 1150.0
        orig_metros = self.find_nearest_metro_stations(origin_loc.coordinates, max_m=max_access_m, limit=3)
        dest_metros = self.find_nearest_metro_stations(dest_loc.coordinates, max_m=max_access_m, limit=3)
        if not orig_metros or not dest_metros:
            return []

        best_combos: List[Tuple[float, Dict[str, Any]]] = []
        seen_station_pairs: Set[Tuple[str, str]] = set()

        for ost, dm_orig in orig_metros:
            for dst, dm_dest in dest_metros:
                if ost["id"] == dst["id"]:
                    continue
                if (ost["id"], dst["id"]) in seen_station_pairs:
                    continue
                seen_station_pairs.add((ost["id"], dst["id"]))

                grouped = self._find_metro_station_path(ost["id"], dst["id"])
                if not grouped:
                    continue

                # Avoid absurd Metro detour if feeder + Metro distance >> 2.3x straight line + 1.5km or backtracking
                total_metro_m = sum(g["distance_meters"] for g in grouped if g["kind"] == "ride")
                if dm_orig + dm_dest > direct_m * 0.85 and (dm_orig + dm_dest > 1800 or direct_m < 4500):
                    continue
                if self._is_detour_access_hub(
                    origin_loc.coordinates,
                    dest_loc.coordinates,
                    Coordinates(lat=ost["lat"], lng=ost["lng"]),
                    direct_m,
                ):
                    continue
                if total_metro_m > direct_m * 2.5 + 2500:
                    continue

                legs: List[Dict[str, Any]] = []
                # Access leg from origin to ost (walking only unless verified feeder exists)
                if dm_orig > 1150:
                    continue
                if dm_orig > 15:
                    oc = Coordinates(lat=ost["lat"], lng=ost["lng"])
                    w_min = max(1, round(dm_orig / 75))
                    legs.append(_make_walk_leg(
                        len(legs),
                        origin_loc.name,
                        ost["name"],
                        origin_loc.coordinates,
                        oc,
                        dm_orig,
                        w_min,
                        f"Walk {dm_orig}m ({w_min} min) to {ost['name']} ({ost['short_line']}).",
                    ))

                # Metro ride & interchange legs
                line_titles = []
                ride_idx = 0
                for grp in grouped:
                    if grp["kind"] == "ride":
                        ride_idx += 1
                        sids = grp["station_ids"]
                        s0 = _METRO_STATIONS[sids[0]]
                        s1 = _METRO_STATIONS[sids[-1]]
                        inter_names = [_METRO_STATIONS[sid]["name"].replace(" Metro Station", "") for sid in sids[1:-1]]
                        stop_count = len(sids) - 1
                        dist_km = grp["distance_meters"] / 1000.0
                        wait_min = min(5, max(2, round(grp["freq"] * 0.4)))
                        ride_dur = grp["duration"] + (wait_min if ride_idx == 1 else 2)
                        f_det = build_leg_fare_details("metro", dist_km, line_id=grp["line_id"])
                        via_str = f" (via {', '.join(inter_names[:3])}{'...' if len(inter_names) > 3 else ''})" if inter_names else ""
                        line_titles.append(grp["short_line"])
                        legs.append({
                            "leg_id": f"metro_ride_{grp['line_id']}_{len(legs)}",
                            "mode": "metro",
                            "line_name": grp["line_name"],
                            "route_number": grp["short_line"],
                            "direction": grp["direction"],
                            "stop_count": stop_count,
                            "operator": "Metro Railway Kolkata",
                            "service_category": "Kolkata Metro Rail",
                            "from_stop": s0["name"],
                            "to_stop": s1["name"],
                            "from_coordinates": {"lat": s0["lat"], "lng": s0["lng"]},
                            "to_coordinates": {"lat": s1["lat"], "lng": s1["lng"]},
                            "duration_minutes": ride_dur,
                            "fare_inr": f_det["amount_inr"],
                            "fare_details": f_det,
                            "walking_meters": 0,
                            "distance_meters": grp["distance_meters"],
                            "instructions": (
                                f"Board {grp['short_line']} at {s0['name']} ({grp['direction']}). "
                                f"Ride {stop_count} stop{'s' if stop_count != 1 else ''}{via_str} and exit at {s1['name']}."
                            ),
                            "intermediate_stops": inter_names,
                            "schedule_frequency_min": grp["freq"],
                            "crowd_status": "Moderate-High",
                            "status_label": "VERIFIED",
                            "geometry": [[_METRO_STATIONS[sid]["lat"], _METRO_STATIONS[sid]["lng"]] for sid in sids],
                        })
                    else:
                        u_st = _METRO_STATIONS[grp["from_id"]]
                        v_st = _METRO_STATIONS[grp["to_id"]]
                        edge = grp["edge"]
                        same_sys = edge.get("same_system", True)
                        mode_ix = "walking"
                        f_det = build_leg_fare_details(mode_ix, edge["distance_meters"] / 1000.0)
                        legs.append({
                            "leg_id": f"metro_ix_{len(legs)}",
                            "mode": mode_ix,
                            "line_name": "Metro Interchange" if same_sys else "Surface Station Walk (Kavi Subhash Blue Closed)",
                            "from_stop": u_st["name"],
                            "to_stop": v_st["name"],
                            "from_coordinates": {"lat": u_st["lat"], "lng": u_st["lng"]},
                            "to_coordinates": {"lat": v_st["lat"], "lng": v_st["lng"]},
                            "duration_minutes": edge["duration"] if same_sys else max(16, edge["duration"]),
                            "fare_inr": f_det["amount_inr"],
                            "fare_details": f_det,
                            "walking_meters": edge.get("walking_meters", 0) or edge["distance_meters"],
                            "distance_meters": edge["distance_meters"],
                            "instructions": edge["note"],
                            "intermediate_stops": [],
                            "schedule_frequency_min": 2,
                            "crowd_status": "Moderate",
                            "status_label": "VERIFIED" if same_sys else "ESTIMATED",
                            "geometry": [[u_st["lat"], u_st["lng"]], [v_st["lat"], v_st["lng"]]],
                        })

                # Egress leg from dst to dest_loc
                if dm_dest > 1150:
                    continue
                if dm_dest > 15:
                    dc = Coordinates(lat=dst["lat"], lng=dst["lng"])
                    w_min = max(1, round(dm_dest / 75))
                    legs.append(_make_walk_leg(
                        len(legs),
                        dst["name"],
                        dest_loc.name,
                        dc,
                        dest_loc.coordinates,
                        dm_dest,
                        w_min,
                        f"Exit {dst['name']} and walk {dm_dest}m ({w_min} min) to {dest_loc.name}.",
                    ))

                cand = self._finalize_candidate(
                    route_id=f"metro_{ost['id']}_{dst['id']}",
                    title=f"Kolkata Metro ({' → '.join(line_titles)})",
                    corridor_type="Kolkata Metro Network",
                    legs=legs,
                    unverified=False,
                    summary=f"{ost['name']} → {dst['name']} via {' → '.join(line_titles)}",
                )
                best_combos.append((cand["total_duration_minutes"] + cand["total_transfers"] * 5 + cand["total_walking_meters"] / 200.0, cand))

        best_combos.sort(key=lambda x: x[0])
        if not best_combos:
            return []
        # Return fastest/best metro option plus at most 1 meaningfully distinct second metro alternative (e.g., different access line)
        selected = [best_combos[0][1]]
        first_lines = best_combos[0][1]["title"]
        for _, cand in best_combos[1:]:
            if cand["title"] != first_lines and abs(cand["total_duration_minutes"] - selected[0]["total_duration_minutes"]) <= 12:
                selected.append(cand)
                break
        return selected

    def _estimate_bus_leg_duration(self, dist_m: int, freq_min: int, is_express_or_ac: bool) -> int:
        # Kolkata urban buses average ~14.5 km/h in mixed traffic; AC/EM Bypass express ~18 km/h
        speed_kmh = 18.0 if is_express_or_ac else 14.5
        wait_min = min(7, max(3, round(freq_min * 0.45)))
        return max(5, round((dist_m / 1000.0) / speed_kmh * 60.0 + wait_min))

    def _build_verified_bus_candidates(self, origin_loc: Location, dest_loc: Location) -> List[Dict[str, Any]]:
        """Finds Direct (0 bus transfer) and 1-Transfer numbered routes from the 405-route OSM database."""
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        if direct_m < 250:
            return []

        max_walk_m = 900.0
        orig_stops = self.find_nearest_bus_stops(origin_loc.coordinates, max_m=max_walk_m, limit=14)
        dest_stops = self.find_nearest_bus_stops(dest_loc.coordinates, max_m=max_walk_m, limit=14)
        if not orig_stops or not dest_stops:
            return []

        orig_map = {s["id"]: (s, dm) for s, dm in orig_stops}
        dest_map = {s["id"]: (s, dm) for s, dm in dest_stops}

        direct_matches: List[Tuple[float, Dict[str, Any]]] = []
        seen_route_nums: Set[str] = set()

        for ridx, rt in enumerate(BUS_ROUTES):
            if not is_route_verified_and_active(rt):
                continue
            sids = rt["stop_ids"]
            best_pair = None
            best_score = 10**9
            o_indices = [(i, orig_map[sid][1]) for i, sid in enumerate(sids) if sid in orig_map]
            d_indices = [(j, dest_map[sid][1]) for j, sid in enumerate(sids) if sid in dest_map]
            if not o_indices or not d_indices:
                continue
            for i, d_walk_o in o_indices:
                for j, d_walk_d in d_indices:
                    if j <= i:
                        continue
                    pair_cost = (d_walk_o + d_walk_d) * 1.4 + (j - i) * 45
                    if pair_cost < best_score:
                        best_score = pair_cost
                        best_pair = (i, j, d_walk_o, d_walk_d)
            if best_pair is None:
                continue

            i, j, walk_o, walk_d = best_pair
            seg_ids = sids[i : j + 1]
            seg_dist_m = 0
            for k in range(len(seg_ids) - 1):
                sa, sb = BUS_STOPS[seg_ids[k]], BUS_STOPS[seg_ids[k + 1]]
                seg_dist_m += int(round(haversine_coords(sa["lat"], sa["lng"], sb["lat"], sb["lng"]) * 1.15))
            if seg_dist_m < 300 or seg_dist_m > direct_m * 2.5 + 2000:
                continue

            board_st = BUS_STOPS[seg_ids[0]]
            alight_st = BUS_STOPS[seg_ids[-1]]
            inter_names = [BUS_STOPS[sid]["name"] for sid in seg_ids[1:-1]]
            is_ac = rt["fare_rule"] == "wb_ac_bus"
            bus_dur = self._estimate_bus_leg_duration(seg_dist_m, rt["frequency_min"], is_ac)
            f_det = build_leg_fare_details("bus", seg_dist_m / 1000.0, fare_rule=rt["fare_rule"])

            legs: List[Dict[str, Any]] = []
            if walk_o > 15:
                bc = Coordinates(lat=board_st["lat"], lng=board_st["lng"])
                w_min = max(1, round(walk_o / 75))
                legs.append(_make_walk_leg(
                    0,
                    origin_loc.name,
                    board_st["name"],
                    origin_loc.coordinates,
                    bc,
                    walk_o,
                    w_min,
                    f"Walk {walk_o}m ({w_min} min) to {board_st['name']} Bus Stop.",
                ))

            via_txt = f" via {', '.join(inter_names[:3])}{'...' if len(inter_names) > 3 else ''}" if inter_names else ""
            legs.append({
                "leg_id": f"bus_direct_{rt['id']}",
                "mode": "bus",
                "line_name": f"Route {rt['route_number']} • {rt['service_type']}",
                "route_number": rt["route_number"],
                "direction": rt["direction"],
                "stop_count": len(seg_ids) - 1,
                "operator": rt["operator"],
                "service_category": rt["service_type"],
                "boarding_stop_distance_m": walk_o,
                "alighting_stop_distance_m": walk_d,
                "from_stop": board_st["name"],
                "to_stop": alight_st["name"],
                "from_coordinates": {"lat": board_st["lat"], "lng": board_st["lng"]},
                "to_coordinates": {"lat": alight_st["lat"], "lng": alight_st["lng"]},
                "duration_minutes": bus_dur,
                "fare_inr": f_det["amount_inr"],
                "fare_details": f_det,
                "walking_meters": 0,
                "distance_meters": seg_dist_m,
                "instructions": (
                    f"Board Bus {rt['route_number']} ({rt['direction']}) at {board_st['name']}. "
                    f"Ride {len(seg_ids) - 1} stops{via_txt} and get down at {alight_st['name']}."
                ),
                "intermediate_stops": inter_names,
                "schedule_frequency_min": rt["frequency_min"],
                "crowd_status": "High" if not is_ac else "Moderate",
                "status_label": "VERIFIED",
                "geometry": [[BUS_STOPS[sid]["lat"], BUS_STOPS[sid]["lng"]] for sid in seg_ids],
            })

            if walk_d > 15:
                ac = Coordinates(lat=alight_st["lat"], lng=alight_st["lng"])
                w_min = max(1, round(walk_d / 75))
                legs.append(_make_walk_leg(
                    len(legs),
                    alight_st["name"],
                    dest_loc.name,
                    ac,
                    dest_loc.coordinates,
                    walk_d,
                    w_min,
                    f"Get down at {alight_st['name']} and walk {walk_d}m ({w_min} min) to {dest_loc.name}.",
                ))

            total_rank_metric = (
                sum(lg["duration_minutes"] for lg in legs)
                + (walk_o + walk_d) / 140.0
                + (4.0 if is_ac else 0.0)
            )
            cand = self._finalize_candidate(
                route_id=f"bus_direct_{rt['id']}",
                title=f"Bus {rt['route_number']} ({board_st['name']} → {alight_st['name']})",
                corridor_type=rt["service_type"],
                legs=legs,
                unverified=False,
                summary=f"Direct Bus {rt['route_number']} ({rt['variant']})",
            )
            direct_matches.append((total_rank_metric, cand))

        direct_matches.sort(key=lambda x: x[0])
        selected: List[Dict[str, Any]] = []
        picked_ac = False
        picked_non_ac = False
        for _, cand in direct_matches:
            b_leg = next((lg for lg in cand["legs"] if lg["mode"] == "bus"), None)
            rnum = (b_leg or {}).get("route_number", "")
            if rnum in seen_route_nums:
                continue
            is_ac = "AC" in cand["corridor_type"]
            if len(selected) == 0:
                selected.append(cand)
                seen_route_nums.add(rnum)
                picked_ac = picked_ac or is_ac
                picked_non_ac = picked_non_ac or (not is_ac)
            elif len(selected) == 1:
                if (not picked_ac and is_ac) or (not picked_non_ac and not is_ac) or len(direct_matches) >= 2:
                    selected.append(cand)
                    seen_route_nums.add(rnum)
            if len(selected) >= 2:
                break

        # Search 1-Transfer Bus if we have fewer than 2 direct routes
        if len(selected) < 2 and direct_m > 1800:
            one_xfer = self._find_one_transfer_bus_candidate(origin_loc, dest_loc, orig_stops[:6], dest_stops[:6], direct_m)
            if one_xfer:
                selected.append(one_xfer)

        return selected

    def _find_one_transfer_bus_candidate(
        self,
        origin_loc: Location,
        dest_loc: Location,
        orig_stops: List[Tuple[Dict[str, Any], int]],
        dest_stops: List[Tuple[Dict[str, Any], int]],
        direct_m: float,
    ) -> Optional[Dict[str, Any]]:
        # Map stops reachable on first bus from origin stops
        reach1: Dict[str, Tuple[int, int, str, int, int]] = {}  # transfer_sid -> (ridx1, i_orig, orig_sid, i_xfer, walk_o)
        for s_o, walk_o in orig_stops:
            oid = s_o["id"]
            for ridx1, i_orig in STOP_TO_BUS_ROUTES.get(oid, []):
                sids1 = BUS_ROUTES[ridx1]["stop_ids"]
                for i_x in range(i_orig + 1, len(sids1)):
                    xid = sids1[i_x]
                    if xid not in reach1 or (walk_o + (i_x - i_orig) * 100) < (reach1[xid][4] + (reach1[xid][3] - reach1[xid][1]) * 100):
                        reach1[xid] = (ridx1, i_orig, oid, i_x, walk_o)

        best_combo = None
        best_cost = 10**9

        for s_d, walk_d in dest_stops:
            did = s_d["id"]
            for ridx2, i_dest in STOP_TO_BUS_ROUTES.get(did, []):
                sids2 = BUS_ROUTES[ridx2]["stop_ids"]
                for i_x2 in range(0, i_dest):
                    xid = sids2[i_x2]
                    if xid not in reach1:
                        continue
                    ridx1, i_orig, oid, i_x1, walk_o = reach1[xid]
                    if ridx1 == ridx2 or BUS_ROUTES[ridx1]["route_number"] == BUS_ROUTES[ridx2]["route_number"]:
                        continue
                    stops_total = (i_x1 - i_orig) + (i_dest - i_x2)
                    score = walk_o + walk_d + stops_total * 280
                    if score < best_cost:
                        best_cost = score
                        best_combo = (ridx1, i_orig, i_x1, oid, walk_o, ridx2, i_x2, i_dest, did, walk_d, xid)

        if best_combo is None:
            return None

        ridx1, i_orig, i_x1, oid, walk_o, ridx2, i_x2, i_dest, did, walk_d, xid = best_combo
        rt1, rt2 = BUS_ROUTES[ridx1], BUS_ROUTES[ridx2]
        seg1 = rt1["stop_ids"][i_orig : i_x1 + 1]
        seg2 = rt2["stop_ids"][i_x2 : i_dest + 1]

        def seg_dist(seg: List[str]) -> int:
            tot = 0
            for k in range(len(seg) - 1):
                sa, sb = BUS_STOPS[seg[k]], BUS_STOPS[seg[k + 1]]
                tot += int(round(haversine_coords(sa["lat"], sa["lng"], sb["lat"], sb["lng"]) * 1.15))
            return max(400, tot)

        d1 = seg_dist(seg1)
        d2 = seg_dist(seg2)
        if d1 + d2 > direct_m * 2.5 + 3000:
            return None

        s_orig = BUS_STOPS[oid]
        s_xfer = BUS_STOPS[xid]
        s_dest = BUS_STOPS[did]

        legs: List[Dict[str, Any]] = []
        if walk_o > 15:
            legs.append(_make_walk_leg(
                0,
                origin_loc.name,
                s_orig["name"],
                origin_loc.coordinates,
                Coordinates(lat=s_orig["lat"], lng=s_orig["lng"]),
                walk_o,
                max(1, round(walk_o / 75)),
                f"Walk {walk_o}m to {s_orig['name']} Bus Stop.",
            ))

        fd1 = build_leg_fare_details("bus", d1 / 1000.0, fare_rule=rt1["fare_rule"])
        inter1 = [BUS_STOPS[s]["name"] for s in seg1[1:-1]]
        legs.append({
            "leg_id": f"bus_xfer_1_{rt1['id']}",
            "mode": "bus",
            "line_name": f"Route {rt1['route_number']} • {rt1['service_type']}",
            "route_number": rt1["route_number"],
            "direction": rt1["direction"],
            "stop_count": len(seg1) - 1,
            "operator": rt1["operator"],
            "service_category": rt1["service_type"],
            "from_stop": s_orig["name"],
            "to_stop": s_xfer["name"],
            "from_coordinates": {"lat": s_orig["lat"], "lng": s_orig["lng"]},
            "to_coordinates": {"lat": s_xfer["lat"], "lng": s_xfer["lng"]},
            "duration_minutes": self._estimate_bus_leg_duration(d1, rt1["frequency_min"], rt1["fare_rule"] == "wb_ac_bus"),
            "fare_inr": fd1["amount_inr"],
            "fare_details": fd1,
            "walking_meters": 0,
            "distance_meters": d1,
            "instructions": f"Board Bus {rt1['route_number']} ({rt1['direction']}) at {s_orig['name']} for {len(seg1) - 1} stops; alight at interchange {s_xfer['name']}.",
            "intermediate_stops": inter1,
            "schedule_frequency_min": rt1["frequency_min"],
            "crowd_status": "Moderate-High",
            "status_label": "VERIFIED",
            "geometry": [[BUS_STOPS[s]["lat"], BUS_STOPS[s]["lng"]] for s in seg1],
        })

        fd2 = build_leg_fare_details("bus", d2 / 1000.0, fare_rule=rt2["fare_rule"])
        inter2 = [BUS_STOPS[s]["name"] for s in seg2[1:-1]]
        legs.append({
            "leg_id": f"bus_xfer_2_{rt2['id']}",
            "mode": "bus",
            "line_name": f"Route {rt2['route_number']} • {rt2['service_type']}",
            "route_number": rt2["route_number"],
            "direction": rt2["direction"],
            "stop_count": len(seg2) - 1,
            "operator": rt2["operator"],
            "service_category": rt2["service_type"],
            "from_stop": s_xfer["name"],
            "to_stop": s_dest["name"],
            "from_coordinates": {"lat": s_xfer["lat"], "lng": s_xfer["lng"]},
            "to_coordinates": {"lat": s_dest["lat"], "lng": s_dest["lng"]},
            "duration_minutes": self._estimate_bus_leg_duration(d2, rt2["frequency_min"], rt2["fare_rule"] == "wb_ac_bus"),
            "fare_inr": fd2["amount_inr"],
            "fare_details": fd2,
            "walking_meters": 0,
            "distance_meters": d2,
            "instructions": f"Transfer at {s_xfer['name']} to Bus {rt2['route_number']} ({rt2['direction']}) for {len(seg2) - 1} stops; alight at {s_dest['name']}.",
            "intermediate_stops": inter2,
            "schedule_frequency_min": rt2["frequency_min"],
            "crowd_status": "Moderate-High",
            "status_label": "VERIFIED",
            "geometry": [[BUS_STOPS[s]["lat"], BUS_STOPS[s]["lng"]] for s in seg2],
        })

        if walk_d > 15:
            legs.append(_make_walk_leg(
                len(legs),
                s_dest["name"],
                dest_loc.name,
                Coordinates(lat=s_dest["lat"], lng=s_dest["lng"]),
                dest_loc.coordinates,
                walk_d,
                max(1, round(walk_d / 75)),
                f"Walk {walk_d}m from {s_dest['name']} Bus Stop to {dest_loc.name}.",
            ))

        return self._finalize_candidate(
            route_id=f"bus_1xfer_{rt1['route_number']}_{rt2['route_number']}",
            title=f"Bus {rt1['route_number']} → {rt2['route_number']} (via {s_xfer['name']})",
            corridor_type="2-Bus Transfer Corridor",
            legs=legs,
            unverified=False,
            summary=f"{s_orig['name']} → {s_xfer['name']} → {s_dest['name']}",
        )

    def _dijkstra_hub_route(self, start_hub: str, end_hub: str, penalty_modes: Set[str]) -> Optional[List[Tuple[str, str, Dict[str, Any]]]]:
        dist: Dict[str, float] = {start_hub: 0.0}
        prev: Dict[str, Tuple[str, Dict[str, Any]]] = {}
        pq: List[Tuple[float, str]] = [(0.0, start_hub)]
        visited: Set[str] = set()
        while pq:
            d, u = heapq.heappop(pq)
            if u == end_hub:
                break
            if u in visited:
                continue
            visited.add(u)
            for edge in self.adj.get(u, []):
                weight = float(edge["duration"])
                if edge["mode"] in penalty_modes:
                    weight += 65.0
                if edge["mode"] == "walking":
                    weight += edge["walking_meters"] / 250.0
                if d + weight < dist.get(edge["to"], 10**9):
                    dist[edge["to"]] = d + weight
                    prev[edge["to"]] = (u, edge)
        if end_hub not in prev:
            return None
        path: List[Tuple[str, str, Dict[str, Any]]] = []
        cur = end_hub
        while cur != start_hub:
            p, e = prev[cur]
            path.append((p, cur, e))
            cur = p
        path.reverse()
        return path

    def _compress_dijkstra_path(self, path: List[Tuple[str, str, Dict[str, Any]]]) -> List[Dict[str, Any]]:
        if not path:
            return []
        legs: List[Dict[str, Any]] = []
        for idx, (u, v, edge) in enumerate(path):
            if legs and legs[-1]["_line_id"] == edge["line_id"] and edge["mode"] != "walking":
                last = legs[-1]
                last["to_stop"] = self.locations[v].name
                last["to_coordinates"] = _coord_dict(self.locations[v].coordinates)
                last["duration_minutes"] += edge["duration"]
                last["distance_meters"] += edge["distance_meters"]
                last["intermediate_stops"].append(self.locations[u].name)
                last["geometry"].append([self.locations[v].coordinates.lat, self.locations[v].coordinates.lng])
            else:
                lu, lv = self.locations[u], self.locations[v]
                legs.append({
                    "_line_id": edge["line_id"],
                    "_fare_scheme": edge["fare_scheme"],
                    "leg_id": f"graph_{idx}_{edge['line_id']}",
                    "mode": edge["mode"],
                    "line_name": edge["line_name"],
                    "from_stop": lu.name,
                    "to_stop": lv.name,
                    "from_coordinates": _coord_dict(lu.coordinates),
                    "to_coordinates": _coord_dict(lv.coordinates),
                    "duration_minutes": edge["duration"],
                    "fare_inr": 0.0,
                    "walking_meters": edge["walking_meters"],
                    "distance_meters": edge["distance_meters"],
                    "instructions": edge.get("desc") or f"Take {edge['line_name']} from {lu.name} to {lv.name}.",
                    "intermediate_stops": [],
                    "schedule_frequency_min": edge["freq"],
                    "crowd_status": edge["crowd"],
                    "status_label": "VERIFIED" if edge["mode"] in ("metro", "ferry", "train", "tram", "walking") else "ESTIMATED",
                    "geometry": [[lu.coordinates.lat, lu.coordinates.lng], [lv.coordinates.lat, lv.coordinates.lng]],
                })

        for lg in legs:
            dist_km = lg["distance_meters"] / 1000.0
            f_det = build_leg_fare_details(lg["mode"], dist_km, line_id=lg["_line_id"])
            lg["fare_inr"] = float(f_det["amount_inr"] or 0.0)
            lg["fare_details"] = f_det
            if lg["mode"] != "walking":
                wait_m = min(5, max(2, round(lg["schedule_frequency_min"] * 0.4)))
                lg["duration_minutes"] += wait_m
                stops_n = len(lg["intermediate_stops"]) + 1
                lg["stop_count"] = stops_n
                via_str = f" via {', '.join(lg['intermediate_stops'][:3])}" if lg["intermediate_stops"] else ""
                lg["instructions"] = (
                    f"Board {lg['line_name']} at {lg['from_stop']}. "
                    f"Travel {stops_n} stop{'s' if stops_n != 1 else ''}{via_str} to {lg['to_stop']}."
                )
            del lg["_line_id"]
            del lg["_fare_scheme"]
        return legs

    def _find_nearest_graph_hubs(self, coords: Coordinates, limit: int = 3) -> List[Tuple[str, int]]:
        hits = [
            (int(round(haversine_meters(coords, loc.coordinates))), hid)
            for hid, loc in self.locations.items()
        ]
        hits.sort(key=lambda x: x[0])
        return [(hid, dm) for dm, hid in hits[:limit]]

    def _build_special_backbone_candidates(self, origin_loc: Location, dest_loc: Location) -> List[Dict[str, Any]]:
        """Generates Ferry, Suburban Rail, Heritage Tram, and Feeder+Hub multimodal candidates."""
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        orig_hubs = self._find_nearest_graph_hubs(origin_loc.coordinates, limit=3)
        dest_hubs = self._find_nearest_graph_hubs(dest_loc.coordinates, limit=3)
        if not orig_hubs or not dest_hubs:
            return []

        results: List[Dict[str, Any]] = []
        variants = [
            ("Ferry / Rail Priority", {"bus", "auto", "tram"}),
            ("Suburban / Auto Express", {"metro", "ferry", "tram"}),
            ("Heritage Tram / Rail", {"metro", "auto"}),
        ]

        seen_sigs: Set[str] = set()
        for label, penalty in variants:
            # Try closest eligible hub pairs within 2.5km (without backtracking)
            for ohid, dm_o in orig_hubs:
                if dm_o > 2500:
                    continue
                if self._is_detour_access_hub(
                    origin_loc.coordinates, dest_loc.coordinates, self.locations[ohid].coordinates, direct_m
                ):
                    continue
                for dhid, dm_d in dest_hubs:
                    if dm_d > 2500 or ohid == dhid:
                        continue
                    if self._is_detour_access_hub(
                        dest_loc.coordinates, origin_loc.coordinates, self.locations[dhid].coordinates, direct_m
                    ):
                        continue
                    if dm_o + dm_d > direct_m * 0.9 and direct_m < 5000:
                        continue
                    path = self._dijkstra_hub_route(ohid, dhid, penalty)
                    if not path:
                        continue
                    core_legs = self._compress_dijkstra_path(path)
                    modes_used = [lg["mode"] for lg in core_legs if lg["mode"] != "walking"]
                    if not modes_used or all(m == "metro" for m in modes_used):
                        continue  # Metro-only is handled by the full 57-station Metro solver above
                    if "bus" in modes_used and all(m == "bus" for m in modes_used):
                        continue  # Verified Bus solver already provides exact route numbers!

                    legs: List[Dict[str, Any]] = []
                    o_hub = self.locations[ohid]
                    d_hub = self.locations[dhid]
                    if dm_o > 1150 or dm_d > 1150:
                        continue
                    if dm_o > 15:
                        legs.append(_make_walk_leg(0, origin_loc.name, o_hub.name, origin_loc.coordinates, o_hub.coordinates, dm_o, max(1, round(dm_o / 75)), f"Walk {dm_o}m to {o_hub.name}."))
                    legs.extend(core_legs)
                    if dm_d > 15:
                        legs.append(_make_walk_leg(len(legs), d_hub.name, dest_loc.name, d_hub.coordinates, dest_loc.coordinates, dm_d, max(1, round(dm_d / 75)), f"Walk {dm_d}m from {d_hub.name} to {dest_loc.name}."))

                    sig = "|".join(lg["line_name"] for lg in legs if lg["mode"] != "walking")
                    total_leg_dist_m = sum(int(lg.get("distance_meters") or 0) for lg in legs)
                    if total_leg_dist_m > direct_m * 1.85 + 1400:
                        continue
                    if sig in seen_sigs:
                        continue
                    seen_sigs.add(sig)
                    title_modes = " + ".join(dict.fromkeys(m.title() for m in modes_used))
                    results.append(self._finalize_candidate(
                        route_id=f"bb_{label.lower().replace(' ', '_').replace('/', '_')}_{ohid}_{dhid}",
                        title=f"Multimodal ({title_modes})",
                        corridor_type="Multimodal Transit",
                        legs=legs,
                        unverified=False,
                        summary=f"{origin_loc.name} → {dest_loc.name} via {title_modes}",
                    ))
                    break
                else:
                    continue
                break
        return results

    def _build_direct_surface_fallbacks(
        self, origin_loc: Location, dest_loc: Location, has_verified_bus: bool
    ) -> List[Dict[str, Any]]:
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        road_m = max(350, int(round(direct_m * 1.32)))
        results: List[Dict[str, Any]] = []

        # 1. Direct Metered Taxi (always available anywhere in Kolkata)
        taxi_km = road_m / 1000.0
        taxi_dur = max(7, round((taxi_km / 20.5) * 60.0 + 4))
        t_fare = build_leg_fare_details("taxi", taxi_km)
        results.append(self._finalize_candidate(
            route_id=f"direct_taxi_{origin_loc.id}_{dest_loc.id}",
            title="Direct Yellow Metered Taxi / Cab",
            corridor_type="Door-to-Door Road Cab",
            legs=[{
                "leg_id": "taxi_direct_0",
                "mode": "taxi",
                "line_name": "Kolkata Metered Yellow Taxi / App Cab",
                "from_stop": origin_loc.name,
                "to_stop": dest_loc.name,
                "from_coordinates": _coord_dict(origin_loc.coordinates),
                "to_coordinates": _coord_dict(dest_loc.coordinates),
                "duration_minutes": taxi_dur,
                "fare_inr": t_fare["amount_inr"],
                "fare_details": t_fare,
                "walking_meters": 0,
                "distance_meters": road_m,
                "instructions": (
                    f"Take a metered yellow taxi or cab directly from {origin_loc.name} to {dest_loc.name} "
                    f"(~{round(taxi_km, 1)} km via road; ₹30 first 2 km + ₹15/km calculated tariff)."
                ),
                "intermediate_stops": [],
                "schedule_frequency_min": 2,
                "crowd_status": "Private",
                "status_label": "ESTIMATED",
                "geometry": [[origin_loc.coordinates.lat, origin_loc.coordinates.lng], [dest_loc.coordinates.lat, dest_loc.coordinates.lng]],
                "service_category": "Metered Yellow Taxi",
            }],
            unverified=False,
            summary=f"Door-to-door taxi ({round(taxi_km, 1)} km)",
        ))

        # No unverified fallback buses or proximity-guessed shared-auto corridors are synthesized here.
        # Shared-auto candidates come strictly from match_verified_auto_corridors (VERIFIED + ACTIVE stands).

        # 2. Direct Walking (strictly capped at 7 km; routes across Hooghly river must cross Howrah Bridge)
        crosses_hooghly = (origin_loc.coordinates.lng < 88.344) != (dest_loc.coordinates.lng < 88.344)
        walk_base_m = direct_m
        if crosses_hooghly:
            bridge = Coordinates(lat=22.5851, lng=88.3468)
            walk_base_m = haversine_meters(origin_loc.coordinates, bridge) + haversine_meters(bridge, dest_loc.coordinates)
        if walk_base_m <= 7000:
            walk_km = walk_base_m * 1.15 / 1000.0
            walk_m = max(60, int(round(walk_base_m * 1.15)))
            walk_dur = max(2, round(walk_m / 75))
            results.append(self._finalize_candidate(
                route_id=f"direct_walk_{origin_loc.id}_{dest_loc.id}",
                title="Direct Pedestrian Walk" + (" (via Howrah Bridge)" if crosses_hooghly else ""),
                corridor_type="Zero-Cost Pedestrian Route",
                legs=[_make_walk_leg(
                    0,
                    origin_loc.name,
                    dest_loc.name,
                    origin_loc.coordinates,
                    dest_loc.coordinates,
                    walk_m,
                    walk_dur,
                    (
                        f"Walk directly ({round(walk_km, 1)} km via Howrah Bridge, ~{walk_dur} min)"
                        if crosses_hooghly
                        else f"Walk directly ({round(walk_km, 1)} km, ~{walk_dur} min)"
                    )
                    + f" from {origin_loc.name} to {dest_loc.name}.",
                )],
                unverified=False,
                summary=f"{walk_m}m pedestrian walk",
            ))

        return results

    def _finalize_candidate(
        self,
        route_id: str,
        title: str,
        corridor_type: str,
        legs: List[Dict[str, Any]],
        unverified: bool,
        summary: str,
    ) -> Dict[str, Any]:
        # Remove negligible <=15m synthetic hops only if adjacent legs connect smoothly
        transit_legs = [lg for lg in legs if lg["mode"] != "walking"]
        primary_modes = list(dict.fromkeys(lg["mode"] for lg in transit_legs)) or ["walking"]
        total_dur = sum(int(lg["duration_minutes"]) for lg in legs)
        total_fare = round(sum(float(lg["fare_inr"] or 0.0) for lg in legs), 1)
        total_walk = sum(int(lg.get("walking_meters") or 0) for lg in legs)
        total_dist = sum(int(lg.get("distance_meters") or 0) for lg in legs)
        transfers = max(0, len(transit_legs) - 1)
        fare_details = _rollup_journey_fare_details(legs)

        if primary_modes == ["taxi"]:
            env = "Standard Fossil/Road Vehicle"
        elif primary_modes == ["walking"]:
            env = "Zero Emission (Walking)"
        elif all(m in ("metro", "train", "tram") for m in primary_modes):
            env = "Low Carbon (Electric Rail Transit)"
        else:
            env = "Low Carbon Shared Transit"

        return {
            "route_id": route_id,
            "title": title,
            "summary": summary,
            "primary_modes": primary_modes,
            "total_duration_minutes": max(1, total_dur),
            "total_fare_inr": total_fare,
            "fare_details": fare_details,
            "total_walking_meters": total_walk,
            "total_distance_meters": total_dist,
            "total_transfers": transfers,
            "legs": legs,
            "corridor_type": corridor_type,
            "environmental_impact": env,
            "data_confidence": (
                f"ESTIMATED Corridor (Unverified Route #) • Checked {DATA_VERIFIED_DATE}"
                if unverified
                else f"{fare_details['pricing_source']} • Verified {DATA_VERIFIED_DATE}"
            ),
            "_unverified": unverified,
        }

    @staticmethod
    def _valid_auto_stand(st: Any) -> bool:
        if not isinstance(st, dict):
            return False
        lat, lng = st.get("lat"), st.get("lng")
        return isinstance(lat, (int, float)) and isinstance(lng, (int, float)) and -90 <= lat <= 90 and -180 <= lng <= 180

    @classmethod
    def _build_auto_segment_leg(
        cls,
        corr: Dict[str, Any],
        seg_ids: List[str],
        stands: Dict[str, Any],
        leg_id_suffix: str = "",
        total_corr_dist_m: Optional[int] = None,
    ) -> Optional[Dict[str, Any]]:
        if len(seg_ids) < 2 or any(not cls._valid_auto_stand(stands.get(sid)) for sid in seg_ids):
            return None
        s_orig, s_dest = stands[seg_ids[0]], stands[seg_ids[-1]]
        seg_dist_m = 0
        for k in range(len(seg_ids) - 1):
            sa, sb = stands[seg_ids[k]], stands[seg_ids[k + 1]]
            seg_dist_m += int(round(haversine_coords(sa["lat"], sa["lng"], sb["lat"], sb["lng"]) * 1.18))
        seg_dist_m = max(400, seg_dist_m)
        corr_total_km = (total_corr_dist_m / 1000.0) if total_corr_dist_m else (seg_dist_m / 1000.0)
        dur_min = max(5, round((seg_dist_m / 1000.0) / 18.0 * 60.0 + 3))
        a_fare = _build_auto_leg_fare(corr, seg_dist_m / 1000.0, corr_total_km)
        is_partial = corr.get("verification_status") == "PARTIALLY_VERIFIED"
        status_text = "Partially Verified Corridor" if is_partial else "Confirmed Shared Auto Stand"
        fare_val = float(a_fare["amount_inr"]) if a_fare.get("amount_inr") is not None else 0.0
        direction = f"{s_orig['name']} → {s_dest['name']}"
        return {
            "leg_id": f"auto_{corr['route_id']}{leg_id_suffix}",
            "mode": "auto",
            "line_name": corr.get("route_name", corr["route_id"]),
            "route_number": corr.get("route_number") or corr["route_id"],
            "direction": corr.get("direction", direction),
            "stop_count": len(seg_ids) - 1,
            "operator": corr.get("operator", "Kolkata Shared Auto Union"),
            "service_category": status_text,
            "from_stop": s_orig["name"],
            "to_stop": s_dest["name"],
            "from_coordinates": {"lat": s_orig["lat"], "lng": s_orig["lng"]},
            "to_coordinates": {"lat": s_dest["lat"], "lng": s_dest["lng"]},
            "duration_minutes": dur_min,
            "fare_inr": fare_val,
            "fare_details": a_fare,
            "walking_meters": 0,
            "distance_meters": seg_dist_m,
            "instructions": (
                f"Board shared auto ({corr.get('route_name', corr['route_id'])}) at {s_orig['name']} "
                f"and alight at {s_dest['name']}."
            ),
            "intermediate_stops": [stands[sid]["name"] for sid in seg_ids[1:-1]],
            "schedule_frequency_min": 5,
            "crowd_status": "Moderate",
            "status_label": "VERIFIED" if a_fare.get("fare_type") == "official" else "ESTIMATED",
            "geometry": [[stands[sid]["lat"], stands[sid]["lng"]] for sid in seg_ids],
        }

    def match_verified_auto_corridors(
        self,
        origin_loc: Location,
        dest_loc: Location,
        auto_dataset: Optional[Dict[str, Any]] = None,
        max_stand_walk_m: float = 950.0,
        allow_partially_verified: bool = True,
    ) -> List[Dict[str, Any]]:
        """Matches ACTIVE VERIFIED & PARTIALLY_VERIFIED shared-auto stands (direct + 1-transfer), honoring directionality."""
        ds = auto_dataset if auto_dataset is not None else AUTO_DATASET
        stands = ds.get("stands", AUTO_STANDS)
        corridors = ds.get("corridors", AUTO_CORRIDORS)
        results: List[Dict[str, Any]] = []
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)

        # Collect usable directional stand sequences per corridor
        dir_entries: List[Tuple[Dict[str, Any], List[str], int]] = []
        for corr in corridors:
            if not is_auto_corridor_usable(corr, allow_partially_verified=allow_partially_verified):
                continue
            raw_ids = list(corr.get("ordered_stop_ids") or corr.get("stop_ids") or [])
            if len(raw_ids) < 2 or any(not self._valid_auto_stand(stands.get(sid)) for sid in raw_ids):
                continue
            total_corr_dist_m = sum(
                int(round(haversine_coords(stands[raw_ids[k]]["lat"], stands[raw_ids[k]]["lng"], stands[raw_ids[k + 1]]["lat"], stands[raw_ids[k + 1]]["lng"]) * 1.18))
                for k in range(len(raw_ids) - 1)
            )
            dir_entries.append((corr, raw_ids, total_corr_dist_m))
            if corr.get("bidirectional") is True:
                dir_entries.append((corr, list(reversed(raw_ids)), total_corr_dist_m))

        best_direct_seen: Set[str] = set()
        for corr, stop_ids, total_corr_dist_m in dir_entries:
            o_hits: List[Tuple[int, int]] = []
            d_hits: List[Tuple[int, int]] = []
            for idx, sid in enumerate(stop_ids):
                st = stands[sid]
                dm_o = int(round(haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, st["lat"], st["lng"])))
                dm_d = int(round(haversine_coords(dest_loc.coordinates.lat, dest_loc.coordinates.lng, st["lat"], st["lng"])))
                if dm_o <= max_stand_walk_m:
                    o_hits.append((idx, dm_o))
                if dm_d <= max_stand_walk_m:
                    d_hits.append((idx, dm_d))

            if not o_hits or not d_hits:
                continue

            best_pair: Optional[Tuple[int, int, int, int]] = None
            best_cost = 10**9
            for i, wo in o_hits:
                s_o = stands[stop_ids[i]]
                board_to_dest_m = haversine_coords(s_o["lat"], s_o["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                if wo > 350 and board_to_dest_m > direct_m + 450:
                    continue
                for j, wd in d_hits:
                    if j <= i:
                        continue
                    if direct_m > 0 and (wo + wd) >= direct_m * 0.90:
                        continue
                    cost = wo + wd + (j - i) * 50
                    if cost < best_cost:
                        best_cost = cost
                        best_pair = (i, j, wo, wd)

            if not best_pair:
                continue

            i, j, wo, wd = best_pair
            seg_ids = stop_ids[i : j + 1]
            s_orig, s_dest = stands[seg_ids[0]], stands[seg_ids[-1]]
            pair_key = f"{corr['route_id']}_{s_orig['id']}_{s_dest['id']}"
            if pair_key in best_direct_seen:
                continue
            best_direct_seen.add(pair_key)

            auto_leg = self._build_auto_segment_leg(corr, seg_ids, stands, total_corr_dist_m=total_corr_dist_m)
            if not auto_leg:
                continue
            legs: List[Dict[str, Any]] = []
            if wo > 25:
                legs.append(_make_walk_leg(
                    0, origin_loc.name, s_orig["name"], origin_loc.coordinates,
                    Coordinates(lat=s_orig["lat"], lng=s_orig["lng"]), wo, max(1, round(wo / 75)),
                    f"Walk {wo}m to {s_orig['name']}.",
                ))
            legs.append(auto_leg)
            if wd > 25:
                legs.append(_make_walk_leg(
                    len(legs), s_dest["name"], dest_loc.name,
                    Coordinates(lat=s_dest["lat"], lng=s_dest["lng"]), dest_loc.coordinates,
                    wd, max(1, round(wd / 75)), f"Walk {wd}m from {s_dest['name']} to {dest_loc.name}.",
                ))
            is_partial = corr.get("verification_status") == "PARTIALLY_VERIFIED"
            cand = self._finalize_candidate(
                route_id=f"auto_{pair_key}",
                title=f"Shared Auto ({corr.get('route_name', corr['route_id'])})",
                corridor_type="Partially Verified Shared Auto" if is_partial else "Confirmed Shared Auto",
                legs=legs,
                unverified=False,
                summary=f"{s_orig['name']} → {s_dest['name']} • {'Partially verified' if is_partial else 'Confirmed operating'}",
            )
            if is_partial:
                cand["data_confidence"] = f"Partially Verified Shared Auto • {auto_leg['fare_details']['pricing_source']}"
            else:
                cand["data_confidence"] = f"Confirmed Operating Stand Corridor • {auto_leg['fare_details']['pricing_source']}"
            results.append(cand)

        # Check 1-transfer auto+auto connections only when no direct active auto corridor already serves both
        if not results and len(dir_entries) >= 2:
            best_transfer_cand: Optional[Dict[str, Any]] = None
            best_transfer_score = 10**9
            for c1, seq1, tot1 in dir_entries:
                o_candidates = [
                    (idx, int(round(haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, stands[sid]["lat"], stands[sid]["lng"]))))
                    for idx, sid in enumerate(seq1[:-1])
                ]
                o_candidates = [(idx, d) for idx, d in o_candidates if d <= max_stand_walk_m]
                if not o_candidates:
                    continue
                for c2, seq2, tot2 in dir_entries:
                    if c1["route_id"] == c2["route_id"]:
                        continue
                    d_candidates = [
                        (idx, int(round(haversine_coords(dest_loc.coordinates.lat, dest_loc.coordinates.lng, stands[sid]["lat"], stands[sid]["lng"]))))
                        for idx, sid in enumerate(seq2) if idx > 0
                    ]
                    d_candidates = [(idx, d) for idx, d in d_candidates if d <= max_stand_walk_m]
                    if not d_candidates:
                        continue
                    for i1, wo in o_candidates:
                        s_o = stands[seq1[i1]]
                        if wo > 350 and haversine_coords(s_o["lat"], s_o["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng) > direct_m + 550:
                            continue
                        for j2, wd in d_candidates:
                            for k1 in range(i1 + 1, len(seq1)):
                                st1 = stands[seq1[k1]]
                                if haversine_coords(s_o["lat"], s_o["lng"], st1["lat"], st1["lng"]) < 250:
                                    continue
                                if direct_m > 0 and haversine_coords(st1["lat"], st1["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng) > direct_m + 350:
                                    continue
                                for k2 in range(0, j2):
                                    st2 = stands[seq2[k2]]
                                    st2_end = stands[seq2[j2]]
                                    if haversine_coords(st2["lat"], st2["lng"], st2_end["lat"], st2_end["lng"]) < 250:
                                        continue
                                    xfer_m = int(round(haversine_coords(st1["lat"], st1["lng"], st2["lat"], st2["lng"])))
                                    if xfer_m > 350:
                                        continue
                                    if direct_m > 0 and (wo + xfer_m + wd) >= direct_m * 0.92:
                                        continue
                                    seg1 = seq1[i1 : k1 + 1]
                                    seg2 = seq2[k2 : j2 + 1]
                                    if set(seg1[:-1]) & set(seg2[1:]):
                                        continue
                                    l1 = self._build_auto_segment_leg(c1, seg1, stands, "_t1", total_corr_dist_m=tot1)
                                    l2 = self._build_auto_segment_leg(c2, seg2, stands, "_t2", total_corr_dist_m=tot2)
                                    if not l1 or not l2:
                                        continue
                                    tot_dist = wo + l1["distance_meters"] + xfer_m + l2["distance_meters"] + wd
                                    if tot_dist > direct_m * 1.7 + 1200:
                                        continue
                                    score = l1["duration_minutes"] + l2["duration_minutes"] + round((wo + xfer_m + wd) / 75.0)
                                    if score < best_transfer_score:
                                        best_transfer_score = score
                                        t_legs: List[Dict[str, Any]] = []
                                        if wo > 25:
                                            t_legs.append(_make_walk_leg(0, origin_loc.name, st1_0 := stands[seg1[0]]["name"], origin_loc.coordinates, Coordinates(lat=stands[seg1[0]]["lat"], lng=stands[seg1[0]]["lng"]), wo, max(1, round(wo / 75)), f"Walk {wo}m to {st1_0}."))
                                        t_legs.append(l1)
                                        if xfer_m > 25:
                                            t_legs.append(_make_walk_leg(len(t_legs), st1["name"], st2["name"], Coordinates(lat=st1["lat"], lng=st1["lng"]), Coordinates(lat=st2["lat"], lng=st2["lng"]), xfer_m, max(1, round(xfer_m / 75)), f"Walk {xfer_m}m to change auto at {st2['name']}."))
                                        t_legs.append(l2)
                                        if wd > 25:
                                            t_legs.append(_make_walk_leg(len(t_legs), stands[seg2[-1]]["name"], dest_loc.name, Coordinates(lat=stands[seg2[-1]]["lat"], lng=stands[seg2[-1]]["lng"]), dest_loc.coordinates, wd, max(1, round(wd / 75)), f"Walk {wd}m from {stands[seg2[-1]]['name']} to {dest_loc.name}."))
                                        any_partial = c1.get("verification_status") == "PARTIALLY_VERIFIED" or c2.get("verification_status") == "PARTIALLY_VERIFIED"
                                        best_transfer_cand = self._finalize_candidate(
                                            route_id=f"auto_xfer_{c1['route_id']}_{c2['route_id']}",
                                            title=f"Shared Auto ({stands[seg1[0]]['name']} → {st1['name']} → {stands[seg2[-1]]['name']})",
                                            corridor_type="Partially Verified Shared Auto Transfer" if any_partial else "Confirmed Shared Auto Transfer",
                                            legs=t_legs,
                                            unverified=False,
                                            summary=f"Change auto at {st1['name']} • {'Partially verified' if any_partial else 'Confirmed stands'}",
                                        )
                                        best_transfer_cand["data_confidence"] = (
                                            "Partially Verified Auto Transfer • Est. Union Range" if any_partial else "Confirmed Stand Transfer • Est. Union Range"
                                        )
            if best_transfer_cand:
                results.append(best_transfer_cand)
        return results

    def _build_auto_multimodal_candidates(
        self,
        origin_loc: Location,
        dest_loc: Location,
        metro_cands: List[Dict[str, Any]],
        bus_cands: List[Dict[str, Any]],
        auto_cands: List[Dict[str, Any]],
        auto_dataset: Optional[Dict[str, Any]] = None,
        max_stand_walk_m: float = 950.0,
    ) -> List[Dict[str, Any]]:
        """Builds practical Auto+Metro and Auto+Bus multimodal options from active auto stands."""
        ds = auto_dataset if auto_dataset is not None else AUTO_DATASET
        stands = ds.get("stands", AUTO_STANDS)
        corridors = ds.get("corridors", AUTO_CORRIDORS)
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        if direct_m < 1400:
            return []

        usable: List[Tuple[Dict[str, Any], List[str], int]] = []
        for corr in corridors:
            if not is_auto_corridor_usable(corr, allow_partially_verified=True):
                continue
            raw_ids = list(corr.get("ordered_stop_ids") or corr.get("stop_ids") or [])
            if len(raw_ids) < 2 or any(not self._valid_auto_stand(stands.get(sid)) for sid in raw_ids):
                continue
            tot_m = sum(
                int(round(haversine_coords(stands[raw_ids[k]]["lat"], stands[raw_ids[k]]["lng"], stands[raw_ids[k + 1]]["lat"], stands[raw_ids[k + 1]]["lng"]) * 1.18))
                for k in range(len(raw_ids) - 1)
            )
            usable.append((corr, raw_ids, tot_m))
            if corr.get("bidirectional") is True:
                usable.append((corr, list(reversed(raw_ids)), tot_m))

        min_orig_metro_m = min(
            (haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, st["lat"], st["lng"]) for st in _METRO_STATIONS.values()),
            default=10**9,
        )
        min_dest_metro_m = min(
            (haversine_coords(dest_loc.coordinates.lat, dest_loc.coordinates.lng, st["lat"], st["lng"]) for st in _METRO_STATIONS.values()),
            default=10**9,
        )

        results: List[Dict[str, Any]] = []
        best_auto_metro: Optional[Dict[str, Any]] = None
        best_am_score = 10**9
        has_direct_short_metro = any(
            m.get("total_transfers", 0) == 0 and m.get("total_walking_meters", 9999) <= 650
            for m in metro_cands
        )

        # Case A: Origin reaches Auto Stand -> Auto -> Stand near Metro -> Metro -> Destination
        if not has_direct_short_metro and min_dest_metro_m <= 1200:
            for corr, seq, tot_m in usable:
                for i, sid_o in enumerate(seq[:-1]):
                    so = stands[sid_o]
                    wo = int(round(haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, so["lat"], so["lng"])))
                    if wo > max_stand_walk_m:
                        continue
                    so_to_dest = haversine_coords(so["lat"], so["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                    for j in range(i + 1, len(seq)):
                        sd = stands[seq[j]]
                        sd_to_dest = haversine_coords(sd["lat"], sd["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                        if sd_to_dest >= direct_m * 0.92 or sd_to_dest >= so_to_dest - 150:
                            continue
                        d_metro_dist = min(
                            (haversine_coords(sd["lat"], sd["lng"], mst["lat"], mst["lng"]) for mst in _METRO_STATIONS.values()),
                            default=10**9,
                        )
                        if d_metro_dist > 1000:
                            continue
                        stand_loc = self.synthesize_dynamic_location(sd["name"], Coordinates(lat=sd["lat"], lng=sd["lng"]), f"hub_{sd['id']}")
                        m_options = self._build_metro_candidates(stand_loc, dest_loc)
                        if not m_options:
                            continue
                        m_best = min(m_options, key=lambda x: x["total_duration_minutes"])
                        a_leg = self._build_auto_segment_leg(corr, seq[i : j + 1], stands, "_am", total_corr_dist_m=tot_m)
                        if not a_leg:
                            continue
                        tot_dist = wo + a_leg["distance_meters"] + m_best["total_distance_meters"]
                        if tot_dist > direct_m * 1.7 + 1600:
                            continue
                        score = a_leg["duration_minutes"] + m_best["total_duration_minutes"] + round(wo / 75.0)
                        if score < best_am_score:
                            best_am_score = score
                            comb_legs: List[Dict[str, Any]] = []
                            if wo > 25:
                                comb_legs.append(_make_walk_leg(0, origin_loc.name, so["name"], origin_loc.coordinates, Coordinates(lat=so["lat"], lng=so["lng"]), wo, max(1, round(wo / 75)), f"Walk {wo}m to {so['name']}."))
                            comb_legs.append(a_leg)
                            comb_legs.extend(m_best["legs"])
                            best_auto_metro = self._finalize_candidate(
                                route_id=f"mm_auto_metro_{corr['route_id']}_{so['id']}_{sd['id']}",
                                title=f"Shared Auto + Metro (via {sd['name']})",
                                corridor_type="Multimodal Auto + Metro",
                                legs=comb_legs,
                                unverified=False,
                                summary=f"{so['name']} → {sd['name']} (Auto) + Metro to {dest_loc.name}",
                            )

        # Case B: Origin -> Metro -> Metro near Auto Stand -> Auto -> Destination
        if not has_direct_short_metro and not best_auto_metro and min_orig_metro_m <= 1200:
            for corr, seq, tot_m in usable:
                for j in range(1, len(seq)):
                    sd = stands[seq[j]]
                    wd = int(round(haversine_coords(dest_loc.coordinates.lat, dest_loc.coordinates.lng, sd["lat"], sd["lng"])))
                    if wd > max_stand_walk_m:
                        continue
                    for i in range(0, j):
                        so = stands[seq[i]]
                        orig_to_so = haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, so["lat"], so["lng"])
                        so_to_dest = haversine_coords(so["lat"], so["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                        if orig_to_so >= direct_m * 0.92 or so_to_dest >= direct_m - 150:
                            continue
                        o_metro_dist = min(
                            (haversine_coords(so["lat"], so["lng"], mst["lat"], mst["lng"]) for mst in _METRO_STATIONS.values()),
                            default=10**9,
                        )
                        if o_metro_dist > 1000:
                            continue
                        stand_loc = self.synthesize_dynamic_location(so["name"], Coordinates(lat=so["lat"], lng=so["lng"]), f"hub_{so['id']}")
                        m_options = self._build_metro_candidates(origin_loc, stand_loc)
                        if not m_options:
                            continue
                        m_best = min(m_options, key=lambda x: x["total_duration_minutes"])
                        a_leg = self._build_auto_segment_leg(corr, seq[i : j + 1], stands, "_ma", total_corr_dist_m=tot_m)
                        if not a_leg:
                            continue
                        tot_dist = m_best["total_distance_meters"] + a_leg["distance_meters"] + wd
                        if tot_dist > direct_m * 1.7 + 1600:
                            continue
                        score = m_best["total_duration_minutes"] + a_leg["duration_minutes"] + round(wd / 75.0)
                        if score < best_am_score:
                            best_am_score = score
                            comb_legs = list(m_best["legs"])
                            comb_legs.append(a_leg)
                            if wd > 25:
                                comb_legs.append(_make_walk_leg(len(comb_legs), sd["name"], dest_loc.name, Coordinates(lat=sd["lat"], lng=sd["lng"]), dest_loc.coordinates, wd, max(1, round(wd / 75)), f"Walk {wd}m from {sd['name']} to {dest_loc.name}."))
                            best_auto_metro = self._finalize_candidate(
                                route_id=f"mm_metro_auto_{corr['route_id']}_{so['id']}_{sd['id']}",
                                title=f"Metro + Shared Auto (via {so['name']})",
                                corridor_type="Multimodal Metro + Auto",
                                legs=comb_legs,
                                unverified=False,
                                summary=f"Metro to {so['name']} + Shared Auto → {sd['name']}",
                            )

        if best_auto_metro:
            results.append(best_auto_metro)

        # Case C: Auto + Verified Bus (both Auto->Bus and Bus->Auto) when no direct verified Bus and no direct Auto connect both points
        has_direct_bus = any(b.get("total_transfers", 0) == 0 for b in bus_cands)
        if not has_direct_bus and not auto_cands and direct_m >= 1800:
            best_ab: Optional[Dict[str, Any]] = None
            best_ab_score = 10**9
            for corr, seq, tot_m in usable:
                for i, sid_o in enumerate(seq[:-1]):
                    so = stands[sid_o]
                    wo = int(round(haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, so["lat"], so["lng"])))
                    if wo > max_stand_walk_m:
                        continue
                    so_to_dest = haversine_coords(so["lat"], so["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                    for j in range(i + 1, len(seq)):
                        sd = stands[seq[j]]
                        sd_to_dest = haversine_coords(sd["lat"], sd["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                        if sd_to_dest >= direct_m * 0.92 or sd_to_dest >= so_to_dest - 150:
                            continue
                        stand_loc = self.synthesize_dynamic_location(sd["name"], Coordinates(lat=sd["lat"], lng=sd["lng"]), f"hub_{sd['id']}")
                        b_options = self._build_verified_bus_candidates(stand_loc, dest_loc)
                        if not b_options:
                            continue
                        b_best = min(b_options, key=lambda x: x["total_duration_minutes"])
                        a_leg = self._build_auto_segment_leg(corr, seq[i : j + 1], stands, "_ab", total_corr_dist_m=tot_m)
                        if not a_leg:
                            continue
                        tot_dist = wo + a_leg["distance_meters"] + b_best["total_distance_meters"]
                        if tot_dist > direct_m * 1.65 + 1400:
                            continue
                        score = a_leg["duration_minutes"] + b_best["total_duration_minutes"] + round(wo / 75.0)
                        if score < best_ab_score:
                            best_ab_score = score
                            comb_legs = []
                            if wo > 25:
                                comb_legs.append(_make_walk_leg(0, origin_loc.name, so["name"], origin_loc.coordinates, Coordinates(lat=so["lat"], lng=so["lng"]), wo, max(1, round(wo / 75)), f"Walk {wo}m to {so['name']}."))
                            comb_legs.append(a_leg)
                            comb_legs.extend(b_best["legs"])
                            best_ab = self._finalize_candidate(
                                route_id=f"mm_auto_bus_{corr['route_id']}_{so['id']}_{sd['id']}",
                                title=f"Shared Auto + Bus (via {sd['name']})",
                                corridor_type="Multimodal Auto + Bus",
                                legs=comb_legs,
                                unverified=False,
                                summary=f"{so['name']} → {sd['name']} (Auto) + Bus to {dest_loc.name}",
                            )
            for corr, seq, tot_m in usable:
                for j in range(1, len(seq)):
                    sd = stands[seq[j]]
                    wd = int(round(haversine_coords(dest_loc.coordinates.lat, dest_loc.coordinates.lng, sd["lat"], sd["lng"])))
                    if wd > max_stand_walk_m:
                        continue
                    for i in range(0, j):
                        so = stands[seq[i]]
                        orig_to_so = haversine_coords(origin_loc.coordinates.lat, origin_loc.coordinates.lng, so["lat"], so["lng"])
                        so_to_dest = haversine_coords(so["lat"], so["lng"], dest_loc.coordinates.lat, dest_loc.coordinates.lng)
                        if orig_to_so >= direct_m * 0.92 or so_to_dest >= direct_m - 150:
                            continue
                        stand_loc = self.synthesize_dynamic_location(so["name"], Coordinates(lat=so["lat"], lng=so["lng"]), f"hub_{so['id']}")
                        b_options = self._build_verified_bus_candidates(origin_loc, stand_loc)
                        if not b_options:
                            continue
                        b_best = min(b_options, key=lambda x: x["total_duration_minutes"])
                        a_leg = self._build_auto_segment_leg(corr, seq[i : j + 1], stands, "_ba", total_corr_dist_m=tot_m)
                        if not a_leg:
                            continue
                        tot_dist = b_best["total_distance_meters"] + a_leg["distance_meters"] + wd
                        if tot_dist > direct_m * 1.65 + 1400:
                            continue
                        score = b_best["total_duration_minutes"] + a_leg["duration_minutes"] + round(wd / 75.0)
                        if score < best_ab_score:
                            best_ab_score = score
                            comb_legs = list(b_best["legs"])
                            comb_legs.append(a_leg)
                            if wd > 25:
                                comb_legs.append(_make_walk_leg(len(comb_legs), sd["name"], dest_loc.name, Coordinates(lat=sd["lat"], lng=sd["lng"]), dest_loc.coordinates, wd, max(1, round(wd / 75)), f"Walk {wd}m from {sd['name']} to {dest_loc.name}."))
                            best_ab = self._finalize_candidate(
                                route_id=f"mm_bus_auto_{corr['route_id']}_{so['id']}_{sd['id']}",
                                title=f"Bus + Shared Auto (via {so['name']})",
                                corridor_type="Multimodal Bus + Auto",
                                legs=comb_legs,
                                unverified=False,
                                summary=f"Bus to {so['name']} + Shared Auto → {sd['name']}",
                            )
            if best_ab:
                results.append(best_ab)

        return results

    def find_journeys(self, orig_id: str, dest_id: str) -> List[Dict[str, Any]]:
        if orig_id not in self.locations or dest_id not in self.locations:
            return []
        return self.find_dynamic_journeys(self.locations[orig_id], self.locations[dest_id])

    def find_dynamic_journeys(
        self,
        origin_loc: Location,
        dest_loc: Location,
        allowed_modes: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        metro_cands = self._build_metro_candidates(origin_loc, dest_loc)
        bus_cands = self._build_verified_bus_candidates(origin_loc, dest_loc)
        auto_cands = self.match_verified_auto_corridors(origin_loc, dest_loc)
        auto_multi_cands = self._build_auto_multimodal_candidates(
            origin_loc, dest_loc, metro_cands, bus_cands, auto_cands
        )
        backbone_cands = self._build_special_backbone_candidates(origin_loc, dest_loc)
        surface_cands = self._build_direct_surface_fallbacks(origin_loc, dest_loc, has_verified_bus=len(bus_cands) > 0)

        combined = metro_cands + bus_cands + auto_cands + auto_multi_cands + backbone_cands + surface_cands
        deduped: List[Dict[str, Any]] = []
        seen_signatures: Set[str] = set()
        for cand in combined:
            sig = cand["title"] + "|" + str(cand["total_duration_minutes"]) + "|" + str(cand["total_fare_inr"])
            if sig in seen_signatures:
                continue
            seen_signatures.add(sig)
            deduped.append(cand)

        if allowed_modes:
            allowed_set = {m.lower() for m in allowed_modes}
            deduped = [
                c for c in deduped
                if any(m in allowed_set for m in c["primary_modes"])
            ]
        return deduped

    def evaluate_mode_feasibility(
        self, origin_loc: Location, dest_loc: Location, candidates: List[Dict[str, Any]]
    ) -> List[ModeFeasibilityItem]:
        """Honest evaluation across all 8 Kolkata transport modes."""
        modes_order = [
            ("metro", "Metro Rail"),
            ("bus", "City / AC Bus"),
            ("ferry", "Hooghly Ferry"),
            ("train", "Suburban Rail"),
            ("tram", "Heritage Tram"),
            ("auto", "Auto / Feeder"),
            ("taxi", "Yellow Taxi / Cab"),
            ("walking", "Walking"),
        ]
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        near_m_orig = self.find_nearest_metro_stations(origin_loc.coordinates, max_m=1150, limit=1)
        near_m_dest = self.find_nearest_metro_stations(dest_loc.coordinates, max_m=1150, limit=1)
        near_tram_orig = any(haversine_meters(origin_loc.coordinates, self.locations[s].coordinates) <= 950 for s in ["esplanade_hub", "college_street", "blue_shyambazar"] if s in self.locations)
        near_tram_dest = any(haversine_meters(dest_loc.coordinates, self.locations[s].coordinates) <= 950 for s in ["esplanade_hub", "college_street", "blue_shyambazar"] if s in self.locations)
        near_ferry_orig = any(haversine_meters(origin_loc.coordinates, self.locations[s].coordinates) <= 1150 for s in ["howrah_ghat", "fairlie_ghat", "babu_ghat"] if s in self.locations)
        near_ferry_dest = any(haversine_meters(dest_loc.coordinates, self.locations[s].coordinates) <= 1150 for s in ["howrah_ghat", "fairlie_ghat", "babu_ghat"] if s in self.locations)

        results: List[ModeFeasibilityItem] = []
        for m_key, m_label in modes_order:
            matching = [
                c for c in candidates
                if m_key in c["primary_modes"] and not c.get("_unverified", False)
            ]

            if matching:
                best = min(matching, key=lambda x: x["total_duration_minutes"])
                fd = best["fare_details"]
                ft = fd.get("fare_type", "estimated")
                fare_txt = (
                    "Fare Unavailable"
                    if ft == "unavailable"
                    else (
                        "Free"
                        if best["total_fare_inr"] == 0 and all(m == "walking" for m in best["primary_modes"])
                        else (
                            f"₹{int(round(fd['fare_min_inr']))}–₹{int(round(fd['fare_max_inr']))}"
                            if ft in ("estimated", "calculated") and fd.get("fare_min_inr") and fd.get("fare_max_inr") and fd["fare_max_inr"] > fd["fare_min_inr"]
                            else f"₹{int(round(best['total_fare_inr']))}"
                        )
                    )
                )
                extra_name = ""
                if m_key == "bus":
                    bl = next((lg for lg in best["legs"] if lg["mode"] == "bus" and lg.get("route_number")), None)
                    if bl:
                        extra_name = f" (e.g. Route {bl['route_number']})"
                results.append(ModeFeasibilityItem(
                    mode=m_key,
                    label=m_label,
                    status="Available",
                    feasible=True,
                    reason=f"Verified corridor available{extra_name} via {best['corridor_type']}.",
                    fare_display=fare_txt,
                    fare_type=ft,
                    pricing_source=fd.get("pricing_source", "Kolkata Transit"),
                    estimated_duration_min=best["total_duration_minutes"],
                ))
                continue

            if m_key == "metro":
                if near_m_orig and near_m_dest and near_m_orig[0][0]["id"] != near_m_dest[0][0]["id"]:
                    reason = (
                        f"{near_m_orig[0][0]['short_line']} ({near_m_orig[0][0]['name']}) does not directly connect "
                        f"to {near_m_dest[0][0]['short_line']} ({near_m_dest[0][0]['name']}) on the active Metro network."
                    )
                else:
                    reason = f"No connected operational Metro path covers both {origin_loc.name} and {dest_loc.name} within station access range."
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="Can't go using this route", feasible=False,
                    reason=reason, fare_display="Unavailable", fare_type="unavailable",
                    pricing_source="Metro Railway Kolkata Official Slabs",
                ))
            elif m_key == "ferry":
                reason = (
                    "Origin and destination do not flank active WBTIDC Hooghly Launch Ferry piers."
                    if not (near_ferry_orig and near_ferry_dest)
                    else "River crossing route does not directly bridge these points."
                )
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="Can't go using this route", feasible=False,
                    reason=reason, fare_display="Unavailable", fare_type="unavailable",
                    pricing_source="WBTIDC Hooghly Launch Tariff",
                ))
            elif m_key == "tram":
                reason = (
                    "Active Heritage Tram operates only along Esplanade – College Street – Shyambazar (Route 5)."
                    if not (near_tram_orig and near_tram_dest)
                    else "No direct operational tram alignment connects both points."
                )
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="Can't go using this route", feasible=False,
                    reason=reason, fare_display="Unavailable", fare_type="unavailable",
                    pricing_source="WBTC Heritage Tram Tariff",
                ))
            elif m_key == "train":
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="No supported route found", feasible=False,
                    reason=f"No direct Eastern Suburban EMU corridor links {origin_loc.name} and {dest_loc.name}.",
                    fare_display="Unavailable", fare_type="unavailable", pricing_source="Eastern Railway EMU Tariff",
                ))
            elif m_key == "bus":
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="No supported route found", feasible=False,
                    reason="No verified direct bus route found.",
                    fare_display="Unavailable", fare_type="unavailable", pricing_source="WB Transport Dept. / Verified OSM Bus Network",
                ))
            elif m_key == "auto":
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="No supported route found", feasible=False,
                    reason="Shared-auto service not verified for this journey.",
                    fare_display="Unavailable", fare_type="unavailable", pricing_source="WB Transport Dept. RTA Framework",
                ))
            elif m_key == "walking":
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="Can't go using this route", feasible=False,
                    reason=f"Direct distance (~{round(direct_m / 1000, 1)} km) exceeds 7 km safe pedestrian threshold.",
                    fare_display="Unavailable", fare_type="unavailable", pricing_source="Pedestrian Threshold (>7 km)",
                ))
            else:
                results.append(ModeFeasibilityItem(
                    mode=m_key, label=m_label, status="No supported route found", feasible=False,
                    reason="Route information currently unavailable.",
                    fare_display="Unavailable", fare_type="unavailable", pricing_source="Local Transit Estimate",
                ))

        return results
