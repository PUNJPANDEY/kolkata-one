"""
Graph Engine and Multimodal Journey Generator for KOLKATA ONE.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
import heapq
import math
from typing import List, Dict, Any, Optional, Tuple
from data.locations import LOCATIONS_DB
from data.network import TRANSIT_LINES, WALKING_LINKS
from models.schemas import (
    Location,
    TransitLeg,
    Coordinates,
    SurroundingStop,
    AccessibilityInfo,
    FareDetails,
    ModeFeasibilityItem,
)

# Kolkata Metropolitan Service Area Bounding Box (Howrah, Kolkata, Salt Lake, New Town, Dum Dum, Behala, Garia)
KOLKATA_BOUNDS = {
    "min_lat": 22.38,
    "max_lat": 22.78,
    "min_lng": 88.20,
    "max_lng": 88.55,
}


def is_within_kolkata_bounds(coords: Coordinates) -> bool:
    return (
        KOLKATA_BOUNDS["min_lat"] <= coords.lat <= KOLKATA_BOUNDS["max_lat"]
        and KOLKATA_BOUNDS["min_lng"] <= coords.lng <= KOLKATA_BOUNDS["max_lng"]
    )


def calculate_kolkata_metro_fare(distance_meters: int, line_id: str = "green_line_metro") -> float:
    """Official Kolkata Metro distance-slab tariff (2024-2026)."""
    km = distance_meters / 1000.0
    if km <= 2.0:
        fare = 5.0
    elif km <= 5.0:
        fare = 10.0
    elif km <= 10.0:
        fare = 15.0
    elif km <= 20.0:
        fare = 20.0
    elif km <= 25.0:
        fare = 25.0
    else:
        fare = 30.0
    if "green" in line_id:
        fare = min(fare, 20.0)
    return fare


def build_leg_fare_details(mode: str, fare_inr: float, distance_meters: int = 0) -> FareDetails:
    """Construct transparent FareDetails metadata for a transit leg."""
    m = mode.lower()
    if m == "metro":
        return FareDetails(
            amount_inr=fare_inr,
            fare_type="official",
            pricing_source="Kolkata Metro (KMRC / Metro Railway) Official Distance Slab",
            fare_conditions="Single-journey QR/token tariff; Smart Card users receive standard 10% bonus value.",
            last_updated="Official 2025–2026 Slab",
        )
    if m == "ferry":
        return FareDetails(
            amount_inr=fare_inr,
            fare_type="official",
            pricing_source="WBTIDC Hooghly River Ferry Tariff",
            fare_conditions="Standard passenger jetty ticket per crossing.",
            last_updated="Official 2025–2026 Tariff",
        )
    if m == "train":
        return FareDetails(
            amount_inr=fare_inr,
            fare_type="official",
            pricing_source="Indian Railways (Eastern Railway) Suburban EMU II-Class Slab",
            fare_conditions="Unreserved EMU local ticket; valid for single suburban leg.",
            last_updated="Official EMU Tariff",
        )
    if m == "tram":
        return FareDetails(
            amount_inr=fare_inr,
            fare_type="official",
            pricing_source="WBTC / CTC Heritage Electric Tram Tariff",
            fare_conditions="Flat corridor fare on operational heritage route.",
            last_updated="Official WBTC Tariff",
        )
    if m == "bus":
        return FareDetails(
            amount_inr=fare_inr,
            fare_min_inr=max(10.0, fare_inr - 3.0),
            fare_max_inr=fare_inr + 5.0,
            fare_type="estimated",
            pricing_source="WBTC / West Bengal Stage Carriage Fare Estimate",
            fare_conditions="Non-AC stage fare estimate; AC/Volvo routes cost higher; no live bus ticketing API.",
            last_updated="Estimated Stage Tariff",
        )
    if m == "taxi":
        low = max(35.0, round(fare_inr * 0.9))
        high = round(fare_inr * 1.25)
        return FareDetails(
            amount_inr=fare_inr,
            fare_min_inr=low,
            fare_max_inr=high,
            fare_type="estimated",
            pricing_source="WB Metered Yellow Taxi Base (₹30 first 2km + ₹16/km) & Road Estimate",
            fare_conditions="Estimated metered/cab range; live app-cab surge & availability API not connected.",
            last_updated="Estimated Metered Formula",
        )
    if m == "auto":
        return FareDetails(
            amount_inr=fare_inr,
            fare_min_inr=max(10.0, fare_inr - 5.0),
            fare_max_inr=fare_inr + 5.0,
            fare_type="estimated",
            pricing_source="Kolkata Shared Auto / E-Rickshaw (Toto) Corridor Estimate",
            fare_conditions="Point-to-point shared seat tariff; varies by stage.",
            last_updated="Estimated Feeder Tariff",
        )
    return FareDetails(
        amount_inr=0.0,
        fare_type="official",
        pricing_source="Pedestrian Corridor (Zero Fare)",
        fare_conditions="No transit fare.",
        last_updated="Always Free",
    )


def haversine_meters(c1: Coordinates, c2: Coordinates) -> int:
    """Exact great-circle Haversine distance in meters between two WGS84 coordinates."""
    r = 6371000.0
    lat1, lon1 = math.radians(c1.lat), math.radians(c1.lng)
    lat2, lon2 = math.radians(c2.lat), math.radians(c2.lng)
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    return max(10, int(round(2 * r * math.asin(min(1.0, math.sqrt(a))))))


def _coords_list(coords: List[Coordinates]) -> List[List[float]]:
    return [[round(c.lat, 6), round(c.lng, 6)] for c in coords]


class MultimodalGraphEngine:
    def __init__(self):
        self.locations = LOCATIONS_DB
        self.lines = TRANSIT_LINES
        self.walking_links = WALKING_LINKS
        self._adjacency = self._build_graph_adjacency()

    def _build_graph_adjacency(self) -> Dict[str, List[Dict[str, Any]]]:
        """Build undirected weighted multimodal adjacency list across all verified nodes."""
        adj: Dict[str, List[Dict[str, Any]]] = {loc_id: [] for loc_id in self.locations}

        for line_id, line in self.lines.items():
            stops = line["stops"]
            times_map = line.get("travel_times_between_stops_min", {})
            mode = line["mode"]
            for i in range(len(stops) - 1):
                u, v = stops[i], stops[i + 1]
                if u not in self.locations or v not in self.locations:
                    continue
                t = times_map.get((u, v)) or times_map.get((v, u)) or 4
                dist_m = haversine_meters(self.locations[u].coordinates, self.locations[v].coordinates)
                edge_base = {
                    "line_id": line_id,
                    "line_name": line["name"],
                    "mode": mode,
                    "duration": t,
                    "distance_meters": dist_m,
                    "frequency_min": line.get("frequency_peak_min", line.get("frequency_min", 10)),
                    "status_label": "ESTIMATED" if mode in ("bus", "auto") else "VERIFIED",
                }
                adj[u].append({**edge_base, "to": v})
                adj[v].append({**edge_base, "to": u})

        for link in self.walking_links:
            u, v = link["from"], link["to"]
            if u in self.locations and v in self.locations:
                w_edge = {
                    "line_id": f"walk_{u}_{v}",
                    "line_name": "Pedestrian Connector",
                    "mode": "walking",
                    "duration": link["duration_min"],
                    "distance_meters": link["distance_meters"],
                    "frequency_min": 1,
                    "status_label": "VERIFIED",
                }
                adj[u].append({**w_edge, "to": v})
                adj[v].append({**w_edge, "to": u})

        return adj

    def get_surrounding_stops(self, location_id: str) -> List[SurroundingStop]:
        """Returns verified surrounding stops and feeder hubs for a given location."""
        loc = self.locations.get(location_id)
        if not loc:
            return []
        return loc.surrounding_stops

    def find_nearest_hubs(self, coords: Coordinates, limit: int = 3, max_km: float = 8.0) -> List[Tuple[Location, int]]:
        """Find nearest verified Kolkata transit hubs sorted by Haversine distance."""
        ranked: List[Tuple[Location, int]] = []
        for loc in self.locations.values():
            d_m = haversine_meters(coords, loc.coordinates)
            if d_m <= max_km * 1000:
                ranked.append((loc, d_m))
        ranked.sort(key=lambda pair: pair[1])
        return ranked[:limit]

    def build_surrounding_from_coords(self, coords: Coordinates, limit: int = 3) -> List[SurroundingStop]:
        """Dynamically generate nearby verified transit feeders for any arbitrary coordinate."""
        nearest = self.find_nearest_hubs(coords, limit=limit, max_km=12.0)
        feeders: List[SurroundingStop] = []
        for loc, dist_m in nearest:
            walk_min = max(1, round(dist_m / 75.0))
            primary_mode = loc.available_modes[0] if loc.available_modes else "bus"
            feeders.append(
                SurroundingStop(
                    id=loc.id,
                    name=loc.name,
                    mode=primary_mode,
                    distance_meters=dist_m,
                    walking_min=walk_min,
                    description=f"Nearest verified {loc.zone} hub ({dist_m/1000:.2f} km away, modes: {', '.join(loc.available_modes[:3])}).",
                )
            )
        return feeders

    def synthesize_dynamic_location(
        self,
        name: str,
        coords: Coordinates,
        zone: str = "Kolkata Metropolitan",
        loc_id: Optional[str] = None,
        source: str = "geocoded",
    ) -> Location:
        """Create a Location object for any user-entered / geocoded point."""
        if loc_id and loc_id in self.locations:
            return self.locations[loc_id]
        feeders = self.build_surrounding_from_coords(coords, limit=3)
        near_modes = ["walking", "taxi", "bus"]
        if feeders:
            near_modes = ["auto", "bus", "taxi", "walking"]
        return Location(
            id=loc_id or f"custom_{round(coords.lat, 4)}_{round(coords.lng, 4)}",
            name=name,
            category="custom_point",
            coordinates=coords,
            zone=zone or "Custom Location",
            description=f"User-selected location ({source}) at {coords.lat:.4f}, {coords.lng:.4f}.",
            available_modes=near_modes,
            nearby_landmarks=[f.name for f in feeders],
            surrounding_stops=feeders,
            accessibility=AccessibilityInfo(
                wheelchair_accessible=True,
                tactile_paths=False,
                elevator_present=False,
                escalators=False,
                crowd_index="Moderate",
                data_confidence="ESTIMATED",
            ),
            data_status="ESTIMATED",
        )

    def _finalize_candidate_distances(self, cand: Dict[str, Any]) -> Dict[str, Any]:
        """Ensure every leg and route has real computed distance_meters, polyline geometry, and fare_details."""
        total_dist = 0
        for leg in cand["legs"]:
            if not getattr(leg, "distance_meters", 0):
                leg.distance_meters = haversine_meters(leg.from_coordinates, leg.to_coordinates)
            if not getattr(leg, "geometry", None):
                leg.geometry = _coords_list([leg.from_coordinates, leg.to_coordinates])
            if getattr(leg, "fare_details", None) is None:
                leg.fare_details = build_leg_fare_details(leg.mode, leg.fare_inr, leg.distance_meters)
            total_dist += leg.distance_meters
        cand["total_distance_meters"] = total_dist

        # Aggregate route-level FareDetails
        leg_types = {l.fare_details.fare_type for l in cand["legs"] if l.fare_details}
        if leg_types == {"official"}:
            route_fare_type = "official"
            source = cand["legs"][0].fare_details.pricing_source if cand["legs"] else "Official Tariff"
        elif "official" in leg_types and "estimated" in leg_types:
            route_fare_type = "calculated"
            source = "Official Transit Tariff + Estimated Feeder Fare"
        else:
            route_fare_type = "estimated"
            source = cand["legs"][0].fare_details.pricing_source if cand["legs"] else "Estimated Tariff"

        total_fare = float(cand.get("total_fare_inr", 0.0))
        if len(cand["legs"]) == 1 and cand["legs"][0].fare_details:
            fd = cand["legs"][0].fare_details
            cand["fare_details"] = fd.model_copy(update={"amount_inr": total_fare})
        else:
            cand["fare_details"] = FareDetails(
                amount_inr=round(total_fare, 1),
                fare_type=route_fare_type,
                pricing_source=source,
                fare_conditions="Combined multi-leg transit & feeder estimate; live vehicle API unavailable.",
                last_updated="2025–2026 Tariff Schedule",
            )
        return cand

    def evaluate_mode_feasibility(
        self,
        origin_loc: Location,
        dest_loc: Location,
        candidates: List[Dict[str, Any]],
    ) -> List[ModeFeasibilityItem]:
        """
        Evaluate feasibility for all 8 Kolkata transport modes ("Can't go" system).
        Clearly explains why unavailable modes cannot complete the selected route.
        """
        direct_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)

        mode_labels = {
            "metro": "Kolkata Metro (Green & Blue)",
            "bus": "WBTC & City Buses",
            "taxi": "Yellow Taxi / App Cab",
            "auto": "Shared Auto / E-Rickshaw",
            "tram": "Heritage Electric Tram",
            "train": "Suburban Rail (EMU)",
            "ferry": "Hooghly River Ferry",
            "walking": "Walking",
        }

        infeasible_reasons = {
            "metro": "No supported route found — Origin or destination is beyond 3.5 km feeder reach of mapped Green/Blue Line Metro stations.",
            "bus": "No supported route found — Surface bus corridor mapping unavailable for this pair.",
            "taxi": "Route information incomplete — Could not establish road corridor.",
            "auto": "Can't go using this route — Shared auto corridors only connect mapped transit feeders within 3.5 km of hubs.",
            "tram": "Can't go using this route — Operational Heritage Tram Route 24/25 only connects Esplanade and College Street.",
            "train": "Can't go using this route — Mapped Eastern Railway Suburban EMU corridor serves Sealdah, Bidhannagar, and Dum Dum.",
            "ferry": "Can't go using this route — Hooghly River Ferries only operate between riverfront ghats (Howrah, Fairlie Place, Babu Ghat).",
            "walking": f"Can't go using this route — Straight/road distance (~{direct_m/1000:.1f} km) exceeds practical 8.0 km walking threshold.",
        }

        items: List[ModeFeasibilityItem] = []
        for mode, label in mode_labels.items():
            # Find best candidate that uses this mode as a primary mode (excluding pure taxi/walk when checking rail/tram/etc.)
            matching = [c for c in candidates if mode in c.get("primary_modes", [])]
            if matching:
                best = min(matching, key=lambda c: c["total_duration_minutes"])
                fd: Optional[FareDetails] = best.get("fare_details")
                fare_val = best["total_fare_inr"]
                if fd and fd.fare_min_inr is not None and fd.fare_max_inr is not None and mode == "taxi":
                    fare_disp = f"₹{int(fd.fare_min_inr)}–₹{int(fd.fare_max_inr)}"
                elif fare_val == 0:
                    fare_disp = "₹0 (Free)"
                else:
                    fare_disp = f"₹{int(round(fare_val))}"

                items.append(
                    ModeFeasibilityItem(
                        mode=mode,
                        label=label,
                        status="Available",
                        feasible=True,
                        reason=f"Feasible via {best['title']} (~{best['total_duration_minutes']} min).",
                        fare_display=fare_disp,
                        fare_type=fd.fare_type if fd else "estimated",
                        pricing_source=fd.pricing_source if fd else "Kolkata One Tariff",
                        estimated_duration_min=best["total_duration_minutes"],
                    )
                )
            else:
                status_text = (
                    "No supported route found"
                    if mode in ("metro", "bus")
                    else "Can't go using this route"
                )
                items.append(
                    ModeFeasibilityItem(
                        mode=mode,
                        label=label,
                        status=status_text,
                        feasible=False,
                        reason=infeasible_reasons[mode],
                        fare_display="Unavailable",
                        fare_type="unavailable",
                        pricing_source="Not applicable for this corridor",
                        estimated_duration_min=None,
                    )
                )

        return items

    def find_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        """
        Generates diverse multimodal candidate journeys between two verified hub IDs.
        Handles direct lines, multi-line transfers, ferry-crossings, Dijkstra shortest-path, and feeder networks.
        """
        if origin_id == destination_id:
            return []

        origin = self.locations.get(origin_id)
        dest = self.locations.get(destination_id)
        if not origin or not dest:
            return []

        candidates: List[Dict[str, Any]] = []

        # 1. Direct Single-Line Transit check (e.g., Green Line Metro direct)
        candidates.extend(self._find_direct_line_journeys(origin_id, destination_id))

        # 2. Multimodal River-Ferry Journeys
        if "Riverfront" in [origin.zone, dest.zone] or origin_id.startswith("howrah"):
            candidates.extend(self._find_ferry_integrated_journeys(origin_id, destination_id))

        # 3. Suburban Rail + Auto/Bus Transfer Journeys
        candidates.extend(self._find_suburban_rail_journeys(origin_id, destination_id))

        # 4. Bus Corridor Alternative
        candidates.extend(self._find_bus_corridor_journeys(origin_id, destination_id))

        # 5. Multi-line Metro Interchange
        candidates.extend(self._find_metro_transfer_journeys(origin_id, destination_id))

        # 6. Dijkstra Multimodal Graph Pathfinder (handles ANY hub pair across the entire network)
        candidates.extend(self._find_dijkstra_multimodal_paths(origin_id, destination_id))

        # 7. Taxi / Direct Cab Benchmark Option for verified Kolkata corridor
        candidates.append(self._build_taxi_option(origin.name, origin.coordinates, dest.name, dest.coordinates))

        # Finalize distances & geometries and deduplicate
        unique_candidates = []
        seen_signatures = set()
        for cand in candidates:
            self._finalize_candidate_distances(cand)
            sig = (
                cand["total_duration_minutes"],
                round(cand["total_fare_inr"], 1),
                cand["total_transfers"],
                tuple(cand["primary_modes"]),
            )
            if sig not in seen_signatures:
                seen_signatures.add(sig)
                unique_candidates.append(cand)

        return unique_candidates

    def find_dynamic_journeys(
        self,
        origin_loc: Location,
        dest_loc: Location,
        allowed_modes: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        """
        Compute multimodal journeys between ANY two locations (verified hubs OR arbitrary coordinates).
        Snaps arbitrary origins/destinations to nearest transit hubs and merges access/egress feeder legs.
        """
        if origin_loc.id == dest_loc.id:
            return []

        direct_dist_m = haversine_meters(origin_loc.coordinates, dest_loc.coordinates)
        if direct_dist_m < 40:
            return []

        candidates: List[Dict[str, Any]] = []

        # Case A: Both are verified transit hubs
        if origin_loc.id in self.locations and dest_loc.id in self.locations:
            candidates = self.find_journeys(origin_loc.id, dest_loc.id)
        else:
            # Case B: One or both are dynamic / custom geocoded points
            orig_hub = self.locations.get(origin_loc.id)
            dest_hub = self.locations.get(dest_loc.id)

            near_orig = [(orig_hub, 0)] if orig_hub else self.find_nearest_hubs(origin_loc.coordinates, limit=2, max_km=3.5)
            near_dest = [(dest_hub, 0)] if dest_hub else self.find_nearest_hubs(dest_loc.coordinates, limit=2, max_km=3.5)

            for o_hub, o_dist_m in near_orig:
                for d_hub, d_dist_m in near_dest:
                    if o_hub.id == d_hub.id:
                        continue
                    core_routes = self.find_journeys(o_hub.id, d_hub.id)
                    for core in core_routes[:3]:
                        # Skip pure taxi routes when wrapping inside transit hub stitching
                        if core["primary_modes"] == ["taxi"]:
                            continue
                        wrapped = self._wrap_with_access_egress(
                            core_route=core,
                            orig_loc=origin_loc,
                            o_hub=o_hub,
                            o_dist_m=o_dist_m,
                            dest_loc=dest_loc,
                            d_hub=d_hub,
                            d_dist_m=d_dist_m,
                        )
                        if wrapped:
                            candidates.append(wrapped)

            # Always add direct Road Taxi / Cab estimate & City Bus estimate (when reasonable distance)
            if direct_dist_m <= 120_000:
                candidates.append(
                    self._build_taxi_option(origin_loc.name, origin_loc.coordinates, dest_loc.name, dest_loc.coordinates)
                )
            if direct_dist_m <= 60_000 and (near_orig or near_dest):
                candidates.append(
                    self._build_estimated_bus_option(origin_loc.name, origin_loc.coordinates, dest_loc.name, dest_loc.coordinates)
                )
            if direct_dist_m <= 8_000:
                candidates.append(
                    self._build_walking_option(origin_loc.name, origin_loc.coordinates, dest_loc.name, dest_loc.coordinates)
                )

        # If outside hub reach or no transit routes built yet, include an honest road corridor fallback
        if not candidates and direct_dist_m <= 500_000:
            candidates.append(
                self._build_taxi_option(origin_loc.name, origin_loc.coordinates, dest_loc.name, dest_loc.coordinates)
            )

        for cand in candidates:
            self._finalize_candidate_distances(cand)

        if allowed_modes:
            allowed_set = {m.lower() for m in allowed_modes}
            filtered = [
                c for c in candidates
                if any(m in allowed_set for m in c["primary_modes"])
            ]
            if filtered:
                candidates = filtered

        # Deduplicate cleanly
        unique_candidates = []
        seen = set()
        for cand in candidates:
            sig = (
                cand["title"],
                cand["total_duration_minutes"],
                round(cand["total_fare_inr"], 1),
            )
            if sig not in seen:
                seen.add(sig)
                unique_candidates.append(cand)

        return unique_candidates

    def _make_feeder_leg(
        self,
        leg_id: str,
        from_name: str,
        from_coords: Coordinates,
        to_name: str,
        to_coords: Coordinates,
        dist_m: int,
    ) -> TransitLeg:
        if dist_m <= 750:
            dur = max(2, round(dist_m / 75.0))
            return TransitLeg(
                leg_id=leg_id,
                mode="walking",
                line_name="Pedestrian First/Last-Mile Link",
                from_stop=from_name,
                to_stop=to_name,
                from_coordinates=from_coords,
                to_coordinates=to_coords,
                duration_minutes=dur,
                fare_inr=0.0,
                walking_meters=dist_m,
                distance_meters=dist_m,
                instructions=f"Walk {dist_m}m (~{dur} min) between {from_name} and {to_name}.",
                intermediate_stops=[],
                schedule_frequency_min=1,
                crowd_status="Low",
                status_label="ESTIMATED",
                geometry=_coords_list([from_coords, to_coords]),
            )
        elif dist_m <= 3500:
            dur = max(4, round((dist_m / 1000.0) / 18.0 * 60.0) + 2)
            fare = float(max(10, round((dist_m / 1000.0) * 8.0 / 5.0) * 5))
            return TransitLeg(
                leg_id=leg_id,
                mode="auto",
                line_name="Local Shared Auto / E-Rickshaw (Toto)",
                from_stop=from_name,
                to_stop=to_name,
                from_coordinates=from_coords,
                to_coordinates=to_coords,
                duration_minutes=dur,
                fare_inr=fare,
                walking_meters=60,
                distance_meters=dist_m,
                instructions=f"Board a local shared auto or toto from {from_name} to {to_name} (~{dist_m/1000:.1f} km).",
                intermediate_stops=[],
                schedule_frequency_min=3,
                crowd_status="Moderate",
                status_label="ESTIMATED",
                geometry=_coords_list([from_coords, to_coords]),
            )
        else:
            dur = max(6, round((dist_m / 1000.0) / 22.0 * 60.0) + 3)
            fare = float(max(45, round(30.0 + (dist_m / 1000.0) * 15.0)))
            return TransitLeg(
                leg_id=leg_id,
                mode="taxi",
                line_name="Feeder Cab / Yellow Taxi Connect",
                from_stop=from_name,
                to_stop=to_name,
                from_coordinates=from_coords,
                to_coordinates=to_coords,
                duration_minutes=dur,
                fare_inr=fare,
                walking_meters=30,
                distance_meters=dist_m,
                instructions=f"Take a taxi or app cab {dist_m/1000:.1f} km connecting {from_name} to {to_name}.",
                intermediate_stops=[],
                schedule_frequency_min=5,
                crowd_status="Low",
                status_label="ESTIMATED",
                geometry=_coords_list([from_coords, to_coords]),
            )

    def _wrap_with_access_egress(
        self,
        core_route: Dict[str, Any],
        orig_loc: Location,
        o_hub: Location,
        o_dist_m: int,
        dest_loc: Location,
        d_hub: Location,
        d_dist_m: int,
    ) -> Optional[Dict[str, Any]]:
        legs: List[TransitLeg] = []
        extra_transfers = 0

        if o_dist_m > 80:
            access_leg = self._make_feeder_leg(
                f"access_{core_route['route_id']}",
                orig_loc.name,
                orig_loc.coordinates,
                o_hub.name,
                o_hub.coordinates,
                o_dist_m,
            )
            legs.append(access_leg)
            if access_leg.mode != "walking":
                extra_transfers += 1

        legs.extend([leg.model_copy() for leg in core_route["legs"]])

        if d_dist_m > 80:
            egress_leg = self._make_feeder_leg(
                f"egress_{core_route['route_id']}",
                d_hub.name,
                d_hub.coordinates,
                dest_loc.name,
                dest_loc.coordinates,
                d_dist_m,
            )
            legs.append(egress_leg)
            if egress_leg.mode != "walking":
                extra_transfers += 1

        total_dur = sum(l.duration_minutes for l in legs) + (extra_transfers * 2)
        total_fare = sum(l.fare_inr for l in legs)
        total_walk = sum(l.walking_meters for l in legs)
        modes = []
        for l in legs:
            if l.mode not in modes:
                modes.append(l.mode)

        hub_label = f"via {o_hub.name.split('(')[0].strip()}" if o_dist_m > 80 else ""
        return {
            "route_id": f"dyn_{core_route['route_id']}_{o_hub.id}_{d_hub.id}",
            "title": f"{core_route['title']} {hub_label}".strip(),
            "summary": f"Connects {orig_loc.name} to {dest_loc.name} using Kolkata's verified transit backbone ({o_hub.name} ↔ {d_hub.name}).",
            "primary_modes": modes,
            "total_duration_minutes": total_dur,
            "total_fare_inr": round(total_fare, 1),
            "total_walking_meters": total_walk,
            "total_transfers": core_route["total_transfers"] + extra_transfers,
            "legs": legs,
            "corridor_type": f"Dynamic Multimodal ({core_route['corridor_type']})",
            "data_confidence": "VERIFIED (Transit Backbone) & ESTIMATED (First/Last-Mile Access)",
        }

    def _build_taxi_option(
        self,
        orig_name: str,
        orig_coords: Coordinates,
        dest_name: str,
        dest_coords: Coordinates,
    ) -> Dict[str, Any]:
        straight_m = haversine_meters(orig_coords, dest_coords)
        road_m = int(straight_m * 1.28)
        km = road_m / 1000.0
        est_min = max(8, int(round(km / 21.0 * 60.0 + 4)))
        est_fare = float(max(35, int(round(30.0 + max(0.0, km - 2.0) * 16.0))))
        leg = TransitLeg(
            leg_id="leg_direct_taxi",
            mode="taxi",
            line_name="Kolkata Yellow Taxi / App Cab (Road Estimate)",
            from_stop=orig_name,
            to_stop=dest_name,
            from_coordinates=orig_coords,
            to_coordinates=dest_coords,
            duration_minutes=est_min,
            fare_inr=est_fare,
            walking_meters=40,
            distance_meters=road_m,
            instructions=f"Direct point-to-point taxi/cab ride from {orig_name} to {dest_name} (~{km:.1f} km estimated road distance).",
            intermediate_stops=[],
            schedule_frequency_min=4,
            crowd_status="Private",
            status_label="ESTIMATED",
            geometry=_coords_list([orig_coords, dest_coords]),
        )
        return {
            "route_id": "route_direct_taxi_est",
            "title": "Direct Kolkata Taxi / Cab (Door-to-Door)",
            "summary": f"Door-to-door private cab corridor (~{km:.1f} km) with minimal walking; live cab surge/traffic not connected.",
            "primary_modes": ["taxi"],
            "total_duration_minutes": est_min,
            "total_fare_inr": est_fare,
            "total_walking_meters": 40,
            "total_distance_meters": road_m,
            "total_transfers": 0,
            "legs": [leg],
            "corridor_type": "Direct Road Taxi (Estimated)",
            "data_confidence": "ESTIMATED (Metered Tariff & Road Factor; Live GPS Unavailable)",
        }

    def _build_estimated_bus_option(
        self,
        orig_name: str,
        orig_coords: Coordinates,
        dest_name: str,
        dest_coords: Coordinates,
    ) -> Dict[str, Any]:
        straight_m = haversine_meters(orig_coords, dest_coords)
        road_m = int(straight_m * 1.32)
        km = road_m / 1000.0
        est_min = max(12, int(round(km / 14.0 * 60.0 + 7)))
        est_fare = float(min(45, max(10, int(round(10.0 + km * 1.2)))))
        leg = TransitLeg(
            leg_id="leg_surface_bus_est",
            mode="bus",
            line_name="Surface City Bus Corridor (WBTC / Private Estimate)",
            from_stop=orig_name,
            to_stop=dest_name,
            from_coordinates=orig_coords,
            to_coordinates=dest_coords,
            duration_minutes=est_min,
            fare_inr=est_fare,
            walking_meters=320,
            distance_meters=road_m,
            instructions=f"Board connecting city bus along arterial corridor towards {dest_name} (~{km:.1f} km).",
            intermediate_stops=[],
            schedule_frequency_min=12,
            crowd_status="High",
            status_label="ESTIMATED",
            geometry=_coords_list([orig_coords, dest_coords]),
        )
        return {
            "route_id": "route_estimated_city_bus",
            "title": "Surface City Bus Corridor (Estimated)",
            "summary": f"Budget road corridor option (~{km:.1f} km). Live bus telemetry unavailable; timings reflect typical surface conditions.",
            "primary_modes": ["bus"],
            "total_duration_minutes": est_min,
            "total_fare_inr": est_fare,
            "total_walking_meters": 320,
            "total_distance_meters": road_m,
            "total_transfers": 0,
            "legs": [leg],
            "corridor_type": "Surface Public Bus (Estimated)",
            "data_confidence": "ESTIMATED (Traffic & Route Approximation)",
        }

    def _build_walking_option(
        self,
        orig_name: str,
        orig_coords: Coordinates,
        dest_name: str,
        dest_coords: Coordinates,
    ) -> Dict[str, Any]:
        straight_m = haversine_meters(orig_coords, dest_coords)
        walk_m = int(straight_m * 1.2)
        est_min = max(3, int(round(walk_m / 75.0)))
        leg = TransitLeg(
            leg_id="leg_direct_walking",
            mode="walking",
            line_name="Pedestrian Walking Route",
            from_stop=orig_name,
            to_stop=dest_name,
            from_coordinates=orig_coords,
            to_coordinates=dest_coords,
            duration_minutes=est_min,
            fare_inr=0.0,
            walking_meters=walk_m,
            distance_meters=walk_m,
            instructions=f"Walk {walk_m/1000:.2f} km from {orig_name} to {dest_name}.",
            intermediate_stops=[],
            schedule_frequency_min=1,
            crowd_status="Open",
            status_label="ESTIMATED",
            geometry=_coords_list([orig_coords, dest_coords]),
        )
        return {
            "route_id": "route_direct_walking",
            "title": "Direct Pedestrian Walk",
            "summary": f"Zero-cost zero-emission walk covering {walk_m/1000:.2f} km.",
            "primary_modes": ["walking"],
            "total_duration_minutes": est_min,
            "total_fare_inr": 0.0,
            "total_walking_meters": walk_m,
            "total_distance_meters": walk_m,
            "total_transfers": 0,
            "legs": [leg],
            "corridor_type": "Pedestrian Route",
            "data_confidence": "ESTIMATED (Walking Speed ~4.5 km/h)",
        }

    def _find_dijkstra_multimodal_paths(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        """
        True shortest-path Dijkstra solver across all transit lines and walking links.
        Connects ANY two nodes in LOCATIONS_DB even if they don't match a hardcoded corridor pattern.
        """
        # State: (cost_time, node_id, current_line_id, path_edges)
        pq: List[Tuple[int, int, str, Optional[str], List[Dict[str, Any]]]] = []
        counter = 0
        heapq.heappush(pq, (0, counter, origin_id, None, []))
        best_cost: Dict[Tuple[str, Optional[str]], int] = {}

        found_path: Optional[List[Dict[str, Any]]] = None

        while pq:
            cost, _, u, cur_line, path = heapq.heappop(pq)
            if u == destination_id:
                found_path = path
                break

            state_key = (u, cur_line)
            if state_key in best_cost and best_cost[state_key] <= cost:
                continue
            best_cost[state_key] = cost

            for edge in self._adjacency.get(u, []):
                v = edge["to"]
                # Small transfer penalty (5 min) when changing lines/modes
                transfer_penalty = 0 if (cur_line is None or cur_line == edge["line_id"]) else 5
                next_cost = cost + edge["duration"] + transfer_penalty
                next_state = (v, edge["line_id"])
                if next_state not in best_cost or best_cost[next_state] > next_cost:
                    counter += 1
                    step_record = {**edge, "from": u}
                    heapq.heappush(pq, (next_cost, counter, v, edge["line_id"], path + [step_record]))

        if not found_path:
            return []

        # Merge consecutive edges belonging to the same transit line into clean TransitLegs
        grouped_segments: List[List[Dict[str, Any]]] = []
        for step in found_path:
            if grouped_segments and grouped_segments[-1][-1]["line_id"] == step["line_id"]:
                grouped_segments[-1].append(step)
            else:
                grouped_segments.append([step])

        legs: List[TransitLeg] = []
        modes: List[str] = []
        total_fare = 0.0
        total_walk = 0
        total_duration = 0

        for idx, seg in enumerate(grouped_segments):
            first = seg[0]
            last = seg[-1]
            line_id = first["line_id"]
            mode = first["mode"]
            if mode not in modes:
                modes.append(mode)

            seg_dur = sum(s["duration"] for s in seg)
            seg_dist = sum(s["distance_meters"] for s in seg)
            from_loc = self.locations[first["from"]]
            to_loc = self.locations[last["to"]]
            inter_stops = [self.locations[s["to"]].name for s in seg[:-1]]

            line_meta = self.lines.get(line_id, {})
            if mode == "walking":
                fare = 0.0
                walk_m = seg_dist
                instr = f"Walk {seg_dist}m along pedestrian connector from {from_loc.name} to {to_loc.name}."
            elif mode == "metro":
                fare = calculate_kolkata_metro_fare(seg_dist, line_id)
                walk_m = 120
                instr = f"Board {first['line_name']} at {from_loc.name}. Travel {len(seg)} stop(s) to {to_loc.name}."
            else:
                fare = float(
                    line_meta.get("fare")
                    or line_meta.get("flat_fare")
                    or min(line_meta.get("max_fare", 25.0), line_meta.get("base_fare", 5.0) + max(0, len(seg) - 1) * 3.0)
                )
                walk_m = 120
                instr = f"Board {first['line_name']} at {from_loc.name}. Travel {len(seg)} stop(s) to {to_loc.name}."

            poly_coords = [self.locations[seg[0]["from"]].coordinates] + [self.locations[s["to"]].coordinates for s in seg]

            legs.append(
                TransitLeg(
                    leg_id=f"leg_graph_{idx}_{line_id}",
                    mode=mode,
                    line_name=first["line_name"],
                    from_stop=from_loc.name,
                    to_stop=to_loc.name,
                    from_coordinates=from_loc.coordinates,
                    to_coordinates=to_loc.coordinates,
                    duration_minutes=seg_dur,
                    fare_inr=fare,
                    walking_meters=walk_m,
                    distance_meters=seg_dist,
                    instructions=instr,
                    intermediate_stops=inter_stops,
                    schedule_frequency_min=first["frequency_min"],
                    crowd_status="Moderate",
                    status_label=first["status_label"],
                    geometry=_coords_list(poly_coords),
                )
            )
            total_fare += fare
            total_walk += walk_m
            total_duration += seg_dur

        transfers = max(0, sum(1 for l in legs if l.mode != "walking") - 1)
        total_duration += transfers * 4

        orig_loc = self.locations[origin_id]
        dest_loc = self.locations[destination_id]
        return [{
            "route_id": f"route_graph_{origin_id}_{destination_id}",
            "title": f"Connected {' + '.join(m.title() for m in modes if m != 'walking') or 'Walk'} Corridor",
            "summary": f"Graph-computed optimal multimodal path connecting {orig_loc.name} to {dest_loc.name} across {len(legs)} segment(s).",
            "primary_modes": modes,
            "total_duration_minutes": total_duration,
            "total_fare_inr": total_fare,
            "total_walking_meters": total_walk,
            "total_transfers": transfers,
            "legs": legs,
            "corridor_type": "Multimodal Graph Shortest Path",
            "data_confidence": "VERIFIED (Graph Topology & Official Line Fares)",
        }]

    def _find_direct_line_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        results = []
        for line_id, line in self.lines.items():
            stops = line["stops"]
            if origin_id in stops and destination_id in stops:
                orig_idx = stops.index(origin_id)
                dest_idx = stops.index(destination_id)
                step = 1 if dest_idx > orig_idx else -1
                traversed_stops = stops[orig_idx:dest_idx + step:step]

                total_time = 0
                for i in range(len(traversed_stops) - 1):
                    pair = (traversed_stops[i], traversed_stops[i+1])
                    rev_pair = (traversed_stops[i+1], traversed_stops[i])
                    t = line.get("travel_times_between_stops_min", {}).get(pair) or \
                        line.get("travel_times_between_stops_min", {}).get(rev_pair, 3)
                    total_time += t

                fare = line.get("fare") or line.get("flat_fare") or min(line.get("max_fare", 20.0), line.get("base_fare", 5.0) + (len(traversed_stops) - 1) * 3)

                orig_loc = self.locations[origin_id]
                dest_loc = self.locations[destination_id]
                poly_coords = [self.locations[s].coordinates for s in traversed_stops]
                dist_m = sum(
                    haversine_meters(poly_coords[i], poly_coords[i + 1])
                    for i in range(len(poly_coords) - 1)
                )

                leg = TransitLeg(
                    leg_id=f"leg_direct_{line_id}",
                    mode=line["mode"],
                    line_name=line["name"],
                    from_stop=orig_loc.name,
                    to_stop=dest_loc.name,
                    from_coordinates=orig_loc.coordinates,
                    to_coordinates=dest_loc.coordinates,
                    duration_minutes=total_time,
                    fare_inr=fare,
                    walking_meters=150,
                    distance_meters=dist_m,
                    instructions=f"Board {line['name']} directly at {orig_loc.name}. Travel {len(traversed_stops)-1} stops to {dest_loc.name}.",
                    intermediate_stops=[self.locations[s].name for s in traversed_stops[1:-1]],
                    schedule_frequency_min=line.get("frequency_peak_min", 10),
                    crowd_status="Moderate" if line["mode"] == "metro" else "High",
                    status_label="VERIFIED" if line["mode"] in ("metro", "train", "ferry", "tram") else "ESTIMATED",
                    geometry=_coords_list(poly_coords),
                )

                results.append({
                    "route_id": f"route_direct_{line_id}",
                    "title": f"Direct {line['name']}",
                    "summary": f"Direct non-stop service via {line['operator']} with 0 vehicle transfers.",
                    "primary_modes": [line["mode"]],
                    "total_duration_minutes": total_time + 4, # including station entry/exit
                    "total_fare_inr": fare,
                    "total_walking_meters": 200,
                    "total_transfers": 0,
                    "legs": [leg],
                    "corridor_type": "Direct High-Capacity Line",
                    "data_confidence": "VERIFIED (Official Timetable & Station Geometry)"
                })
        return results

    def _find_ferry_integrated_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        results = []
        valid_dests = ["fairlie_ghat", "mahakaran_metro", "sector_v_metro", "college_more_sector_v", "karunamoyee_hub"]
        if origin_id in ["howrah_station", "howrah_ghat", "howrah_maidan"] and destination_id in valid_dests:
            legs = []
            total_duration = 0
            total_fare = 0.0
            total_walk = 0

            # Leg 1: Walk to Howrah Ghat if starting from Howrah Station
            if origin_id == "howrah_station":
                legs.append(TransitLeg(
                    leg_id="leg_walk_ghat",
                    mode="walking",
                    line_name="Pedestrian Riverfront Corridor",
                    from_stop="Howrah Railway Station Exit 3",
                    to_stop="Howrah Ferry Ghat",
                    from_coordinates=self.locations["howrah_station"].coordinates,
                    to_coordinates=self.locations["howrah_ghat"].coordinates,
                    duration_minutes=4,
                    fare_inr=0.0,
                    walking_meters=280,
                    instructions="Follow the dedicated pedestrian riverfront walkway towards the jetty concourse.",
                    intermediate_stops=[],
                    schedule_frequency_min=1,
                    crowd_status="Moderate",
                    status_label="VERIFIED"
                ))
                total_duration += 4
                total_walk += 280

            # Leg 2: Hooghly Ferry to Fairlie Ghat
            legs.append(TransitLeg(
                leg_id="leg_ferry_cross",
                mode="ferry",
                line_name="Hooghly River Ferry (WBTIDC)",
                from_stop="Howrah Ferry Ghat",
                to_stop="Fairlie Place Ghat",
                from_coordinates=self.locations["howrah_ghat"].coordinates,
                to_coordinates=self.locations["fairlie_ghat"].coordinates,
                duration_minutes=5,
                fare_inr=6.0,
                walking_meters=40,
                instructions="Board ferry at Jetty 1 towards Fairlie Place. Enjoy scenic views of Howrah Bridge without road congestion.",
                intermediate_stops=[],
                schedule_frequency_min=10,
                crowd_status="Low",
                status_label="VERIFIED"
            ))
            total_duration += 8 # 5 min ride + 3 min wait
            total_fare += 6.0

            # Leg 3: Walk from Fairlie to Mahakaran Metro
            legs.append(TransitLeg(
                leg_id="leg_walk_mahakaran",
                mode="walking",
                line_name="Pedestrian Link Strand Rd to Mahakaran",
                from_stop="Fairlie Place Ghat",
                to_stop="Mahakaran Metro Station Gate 1",
                from_coordinates=self.locations["fairlie_ghat"].coordinates,
                to_coordinates=self.locations["mahakaran_metro"].coordinates,
                duration_minutes=5,
                fare_inr=0.0,
                walking_meters=350,
                instructions="Walk east through Fairlie Place past Eastern Railway HQ to Mahakaran Metro entrance.",
                intermediate_stops=[],
                schedule_frequency_min=1,
                crowd_status="Moderate",
                status_label="VERIFIED"
            ))
            total_duration += 5
            total_walk += 350

            # Leg 4: Connect to destination from Mahakaran
            if destination_id in ["sector_v_metro", "college_more_sector_v", "karunamoyee_hub"]:
                dest_metro_id = "sector_v_metro" if destination_id in ["sector_v_metro", "college_more_sector_v"] else "karunamoyee_hub"
                dest_loc = self.locations[dest_metro_id]
                
                legs.append(TransitLeg(
                    leg_id="leg_metro_mahakaran_secv",
                    mode="metro",
                    line_name="Green Line Metro (Mahakaran to Salt Lake)",
                    from_stop="Mahakaran Metro Station",
                    to_stop=dest_loc.name,
                    from_coordinates=self.locations["mahakaran_metro"].coordinates,
                    to_coordinates=dest_loc.coordinates,
                    duration_minutes=21,
                    fare_inr=20.0,
                    walking_meters=100,
                    instructions=f"Board Green Line train towards Salt Lake Sector V. Alight at {dest_loc.name}.",
                    intermediate_stops=["Esplanade Hub", "Sealdah Station", "Phoolbagan", "Salt Lake Stadium", "City Centre"],
                    schedule_frequency_min=8,
                    crowd_status="Moderate",
                    status_label="VERIFIED"
                ))
                total_duration += 21
                total_fare += 20.0

                if destination_id == "college_more_sector_v":
                    legs.append(TransitLeg(
                        leg_id="leg_feeder_secv_college",
                        mode="walking",
                        line_name="Last-Mile Feeder / Walk",
                        from_stop="Sector V Metro Station",
                        to_stop="College More, Sector V",
                        from_coordinates=self.locations["sector_v_metro"].coordinates,
                        to_coordinates=self.locations["college_more_sector_v"].coordinates,
                        duration_minutes=6,
                        fare_inr=0.0,
                        walking_meters=450,
                        instructions="Walk south down Ring Road footpath past RDB Boulevard to College More intersection.",
                        intermediate_stops=[],
                        schedule_frequency_min=1,
                        crowd_status="Moderate",
                        status_label="VERIFIED"
                    ))
                    total_duration += 6
                    total_walk += 450

            results.append({
                "route_id": "route_ferry_metro_combo",
                "title": "Hooghly River Ferry + Green Line Metro",
                "summary": "Picturesque multimodal river transit avoiding road congestion, connecting to high-speed metro at Mahakaran.",
                "primary_modes": ["ferry", "metro", "walking"],
                "total_duration_minutes": total_duration,
                "total_fare_inr": total_fare,
                "total_walking_meters": total_walk,
                "total_transfers": 1,
                "legs": legs,
                "corridor_type": "Waterway + Subterranean Metro",
                "data_confidence": "VERIFIED (Waterways & KMRC schedules)"
            })
        return results

    def _find_suburban_rail_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        results = []
        if destination_id in ["sector_v_metro", "college_more_sector_v", "karunamoyee_hub"]:
            legs = []
            # Connect via Sealdah -> Bidhannagar EMU train + Ultadanga Feeder Auto
            if origin_id in ["sealdah_station", "howrah_station", "esplanade_hub"]:
                if origin_id == "howrah_station":
                    legs.append(TransitLeg(
                        leg_id="leg_howrah_sealdah_metro",
                        mode="metro",
                        line_name="Green Line Metro (Howrah to Sealdah)",
                        from_stop="Howrah Railway Station",
                        to_stop="Sealdah Railway & Metro Complex",
                        from_coordinates=self.locations["howrah_station"].coordinates,
                        to_coordinates=self.locations["sealdah_station"].coordinates,
                        duration_minutes=10,
                        fare_inr=10.0,
                        walking_meters=100,
                        instructions="Take underwater Green Line metro from Howrah Station to Sealdah concourse.",
                        intermediate_stops=["Mahakaran", "Esplanade Hub"],
                        schedule_frequency_min=8,
                        crowd_status="Moderate",
                        status_label="VERIFIED"
                    ))
                
                # Suburban EMU train Sealdah to Bidhannagar Road
                legs.append(TransitLeg(
                    leg_id="leg_suburban_rail_bidhannagar",
                    mode="train",
                    line_name="Eastern Railway Suburban Main EMU",
                    from_stop="Sealdah Station Platform 1-5",
                    to_stop="Bidhannagar Road Railway Station",
                    from_coordinates=self.locations["sealdah_station"].coordinates,
                    to_coordinates=self.locations["bidhannagar_station"].coordinates,
                    duration_minutes=5,
                    fare_inr=5.0,
                    walking_meters=180,
                    instructions="Board any Sealdah North suburban local train (Naihati/Ranaghat/Dankuni). Alight next stop at Bidhannagar Road.",
                    intermediate_stops=[],
                    schedule_frequency_min=5,
                    crowd_status="High",
                    status_label="VERIFIED"
                ))

                # Shared Auto feeder from Ultadanga/Bidhannagar to Sector V
                dest_loc = self.locations[destination_id]
                legs.append(TransitLeg(
                    leg_id="leg_auto_feeder_secv",
                    mode="auto",
                    line_name="Ultadanga - Sector V Shared Auto",
                    from_stop="Bidhannagar Station Auto Depot (Ultadanga)",
                    to_stop=dest_loc.name,
                    from_coordinates=self.locations["bidhannagar_station"].coordinates,
                    to_coordinates=dest_loc.coordinates,
                    duration_minutes=12,
                    fare_inr=20.0,
                    walking_meters=90,
                    instructions=f"Take official 4-seater shared auto from Ultadanga Hudco crossing directly to {dest_loc.name}.",
                    intermediate_stops=["Karunamoyee Bus Hub", "College More"],
                    schedule_frequency_min=2,
                    crowd_status="Moderate",
                    status_label="ESTIMATED"
                ))

                total_time = sum(l.duration_minutes for l in legs) + 8 # transfer buffer
                total_cost = sum(l.fare_inr for l in legs)
                total_walk = sum(l.walking_meters for l in legs)

                results.append({
                    "route_id": "route_suburban_auto_corridor",
                    "title": "Suburban Rail + Ultadanga Shared Auto Feeder",
                    "summary": "Classic local commuter route leveraging rapid Eastern Railway local trains and high-frequency shared autos.",
                    "primary_modes": ["train", "auto", "metro"] if origin_id == "howrah_station" else ["train", "auto"],
                    "total_duration_minutes": total_time,
                    "total_fare_inr": total_cost,
                    "total_walking_meters": total_walk,
                    "total_transfers": 2 if origin_id == "howrah_station" else 1,
                    "legs": legs,
                    "corridor_type": "Suburban Rail & Shared Feeder Auto",
                    "data_confidence": "VERIFIED (ER Rail) & ESTIMATED (Auto Tariff)"
                })
        return results

    def _find_bus_corridor_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        results = []
        # WBTC S-12 / AC-12 corridor
        if origin_id in ["howrah_station", "esplanade_hub", "sealdah_station"] and destination_id in ["sector_v_metro", "college_more_sector_v", "karunamoyee_hub"]:
            orig_loc = self.locations[origin_id]
            dest_loc = self.locations[destination_id]

            # Route 1: Budget Non-AC WBTC City Bus
            bus_time = 62 if origin_id == "howrah_station" else 45
            results.append({
                "route_id": "route_budget_city_bus",
                "title": "Direct WBTC City Bus (Route S-12 / 215A)",
                "summary": "Direct point-to-point surface transit with zero vehicle transfers. Most economical fare across the entire corridor.",
                "primary_modes": ["bus"],
                "total_duration_minutes": bus_time,
                "total_fare_inr": 15.0,
                "total_walking_meters": 180,
                "total_transfers": 0,
                "legs": [
                    TransitLeg(
                        leg_id="leg_bus_direct_wbtc",
                        mode="bus",
                        line_name="Route S-12 City Bus (WBTC)",
                        from_stop=orig_loc.name,
                        to_stop=dest_loc.name,
                        from_coordinates=orig_loc.coordinates,
                        to_coordinates=dest_loc.coordinates,
                        duration_minutes=bus_time,
                        fare_inr=15.0,
                        walking_meters=180,
                        instructions=f"Board Route S-12 bus at {orig_loc.name} terminal. Travel via Howrah Bridge, MG Road, Sealdah, and EM Bypass to {dest_loc.name}.",
                        intermediate_stops=["MG Road", "Sealdah Flyover", "Kankurgachi", "Ultadanga", "Karunamoyee"],
                        schedule_frequency_min=10,
                        crowd_status="High",
                        status_label="ESTIMATED"
                    )
                ],
                "corridor_type": "Direct Surface Bus Route",
                "data_confidence": "ESTIMATED (Subject to peak hour bridge & flyover congestion)"
            })

            # Route 2: Premium AC Express Volvo Bus
            ac_time = 52 if origin_id == "howrah_station" else 38
            results.append({
                "route_id": "route_ac_volvo_express",
                "title": "Air-Conditioned Express Volvo (Route V-1)",
                "summary": "Comfortable air-conditioned coach service connecting Howrah terminal directly to Salt Lake Sector V.",
                "primary_modes": ["bus"],
                "total_duration_minutes": ac_time,
                "total_fare_inr": 35.0,
                "total_walking_meters": 120,
                "total_transfers": 0,
                "legs": [
                    TransitLeg(
                        leg_id="leg_bus_ac_volvo",
                        mode="bus",
                        line_name="Route V-1 AC Volvo Fleet",
                        from_stop=orig_loc.name,
                        to_stop=dest_loc.name,
                        from_coordinates=orig_loc.coordinates,
                        to_coordinates=dest_loc.coordinates,
                        duration_minutes=ac_time,
                        fare_inr=35.0,
                        walking_meters=120,
                        instructions=f"Board AC Volvo V-1 at {orig_loc.name} Stand 4. Relax in climate-controlled seating to {dest_loc.name}.",
                        intermediate_stops=["Strand Road", "Sealdah Flyover", "Ultadanga Hudco", "Karunamoyee"],
                        schedule_frequency_min=15,
                        crowd_status="Moderate",
                        status_label="ESTIMATED"
                    )
                ],
                "corridor_type": "Direct AC Coach",
                "data_confidence": "ESTIMATED (Peak-traffic variation 10-15 min)"
            })
        return results

    def _find_metro_transfer_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        results = []
        # E.g. Dum Dum to Sector V or Park Street to Sector V via Esplanade interchange
        if origin_id in ["dum_dum_station", "park_street_hub", "college_street"] and destination_id in ["sector_v_metro", "karunamoyee_hub", "college_more_sector_v"]:
            orig_loc = self.locations[origin_id]
            dest_loc = self.locations[destination_id]

            legs = [
                TransitLeg(
                    leg_id="leg_blue_line_to_esplanade",
                    mode="metro",
                    line_name="Blue Line North-South Metro",
                    from_stop=orig_loc.name,
                    to_stop="Esplanade Transit Hub",
                    from_coordinates=orig_loc.coordinates,
                    to_coordinates=self.locations["esplanade_hub"].coordinates,
                    duration_minutes=14 if origin_id == "dum_dum_station" else 4,
                    fare_inr=10.0,
                    walking_meters=90,
                    instructions=f"Board Blue Line at {orig_loc.name}. Alight at Esplanade central interchange.",
                    intermediate_stops=["Central", "Chandni Chowk"] if origin_id == "dum_dum_station" else [],
                    schedule_frequency_min=5,
                    crowd_status="High",
                    status_label="VERIFIED"
                ),
                TransitLeg(
                    leg_id="leg_green_line_from_esplanade",
                    mode="metro",
                    line_name="Green Line East-West Metro",
                    from_stop="Esplanade Transit Hub",
                    to_stop=dest_loc.name,
                    from_coordinates=self.locations["esplanade_hub"].coordinates,
                    to_coordinates=dest_loc.coordinates,
                    duration_minutes=18,
                    fare_inr=15.0,
                    walking_meters=140,
                    instructions=f"Walk through the underground concourse corridor to Green Line Platform 2. Board train to {dest_loc.name}.",
                    intermediate_stops=["Sealdah", "Phoolbagan", "Salt Lake Stadium", "City Centre", "Karunamoyee"],
                    schedule_frequency_min=8,
                    crowd_status="Moderate",
                    status_label="VERIFIED"
                )
            ]

            results.append({
                "route_id": f"route_interchange_esplanade_{origin_id}",
                "title": "Blue Line to Green Line via Esplanade Interchange",
                "summary": "Rapid cross-city underground metro transit connecting North/South corridor to East-West IT corridor.",
                "primary_modes": ["metro"],
                "total_duration_minutes": sum(l.duration_minutes for l in legs) + 5, # transfer time
                "total_fare_inr": 25.0,
                "total_walking_meters": 230,
                "total_transfers": 1,
                "legs": legs,
                "corridor_type": "Metro-to-Metro Underground Interchange",
                "data_confidence": "VERIFIED (Integrated Metro Tariff)"
            })
        return results
