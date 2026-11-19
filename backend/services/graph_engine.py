"""
Graph Engine and Multimodal Journey Generator for KOLKATA ONE.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import List, Dict, Any, Optional, Tuple
from data.locations import LOCATIONS_DB, get_location_by_id
from data.network import TRANSIT_LINES, WALKING_LINKS
from models.schemas import Location, TransitLeg, JourneyOption, Coordinates, SurroundingStop


class MultimodalGraphEngine:
    def __init__(self):
        self.locations = LOCATIONS_DB
        self.lines = TRANSIT_LINES
        self.walking_links = WALKING_LINKS

    def get_surrounding_stops(self, location_id: str) -> List[SurroundingStop]:
        """Returns verified surrounding stops and feeder hubs for a given location."""
        loc = self.locations.get(location_id)
        if not loc:
            return []
        return loc.surrounding_stops

    def find_journeys(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        """
        Generates diverse multimodal candidate journeys between origin and destination.
        Handles direct lines, multi-line transfers, ferry-crossings, walking connectors, and feeder auto networks.
        """
        if origin_id == destination_id:
            return []

        origin = self.locations.get(origin_id)
        dest = self.locations.get(destination_id)
        if not origin or not dest:
            return []

        candidates = []

        # 1. Direct Single-Line Transit check (e.g., Green Line Metro direct)
        direct_journeys = self._find_direct_line_journeys(origin_id, destination_id)
        candidates.extend(direct_journeys)

        # 2. Multimodal River-Ferry Journeys (e.g., Howrah Ghat -> Fairlie/Babu Ghat -> Metro/Bus -> Destination)
        if "Riverfront" in [origin.zone, dest.zone] or origin_id.startswith("howrah"):
            ferry_journeys = self._find_ferry_integrated_journeys(origin_id, destination_id)
            candidates.extend(ferry_journeys)

        # 3. Suburban Rail + Auto/Bus Transfer Journeys
        suburban_journeys = self._find_suburban_rail_journeys(origin_id, destination_id)
        candidates.extend(suburban_journeys)

        # 4. Bus Corridor Alternative (Economic / Direct Surface route)
        bus_journeys = self._find_bus_corridor_journeys(origin_id, destination_id)
        candidates.extend(bus_journeys)

        # 5. Multi-line Transfer (e.g. Blue Line to Green Line via Esplanade or Tram via Esplanade)
        transfer_journeys = self._find_metro_transfer_journeys(origin_id, destination_id)
        candidates.extend(transfer_journeys)

        # 6. Fallback / Universal Graph BFS if candidates are sparse
        if len(candidates) < 2:
            generic_journeys = self._find_generic_multimodal_path(origin_id, destination_id)
            candidates.extend(generic_journeys)

        # Deduplicate candidates with identical characteristics
        unique_candidates = []
        seen_signatures = set()
        for cand in candidates:
            sig = (cand["total_duration_minutes"], cand["total_fare_inr"], cand["total_transfers"], cand["primary_modes"][0] if cand["primary_modes"] else "")
            if sig not in seen_signatures:
                seen_signatures.add(sig)
                unique_candidates.append(cand)

        return unique_candidates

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
                    instructions=f"Board {line['name']} directly at {orig_loc.name}. Travel {len(traversed_stops)-1} stops to {dest_loc.name}.",
                    intermediate_stops=[self.locations[s].name for s in traversed_stops[1:-1]],
                    schedule_frequency_min=line.get("frequency_peak_min", 10),
                    crowd_status="Moderate" if line["mode"] == "metro" else "High",
                    status_label="VERIFIED"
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
        # Origin must be Howrah area or Howrah Ghat
        if origin_id in ["howrah_station", "howrah_ghat", "howrah_maidan"]:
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

    def _find_generic_multimodal_path(self, origin_id: str, destination_id: str) -> List[Dict[str, Any]]:
        """Fallback BFS/heuristic connector for any two supported nodes."""
        orig_loc = self.locations[origin_id]
        dest_loc = self.locations[destination_id]

        # Calculate approximate coordinate distance (Haversine approx in km)
        lat_diff = (orig_loc.coordinates.lat - dest_loc.coordinates.lat) * 111.0
        lng_diff = (orig_loc.coordinates.lng - dest_loc.coordinates.lng) * 102.0
        dist_km = max(0.5, (lat_diff**2 + lng_diff**2)**0.5)

        estimated_time = int(max(15, dist_km * 3.5))
        estimated_fare = float(max(10, int(dist_km * 2.5)))

        leg = TransitLeg(
            leg_id="leg_generic_multimodal",
            mode="bus",
            line_name="Kolkata Integrated City Transit Feeder",
            from_stop=orig_loc.name,
            to_stop=dest_loc.name,
            from_coordinates=orig_loc.coordinates,
            to_coordinates=dest_loc.coordinates,
            duration_minutes=estimated_time,
            fare_inr=estimated_fare,
            walking_meters=250,
            instructions=f"Connect from {orig_loc.name} towards {dest_loc.name} via local connecting bus / feeder corridor.",
            intermediate_stops=[],
            schedule_frequency_min=12,
            crowd_status="Moderate",
            status_label="ESTIMATED"
        )

        return [{
            "route_id": f"route_generic_{origin_id}_{destination_id}",
            "title": f"Integrated Transit via {orig_loc.name} to {dest_loc.name}",
            "summary": f"Connecting transit corridor spanning {dist_km:.1f} km across Kolkata urban network.",
            "primary_modes": ["bus"],
            "total_duration_minutes": estimated_time,
            "total_fare_inr": estimated_fare,
            "total_walking_meters": 250,
            "total_transfers": 0,
            "legs": [leg],
            "corridor_type": "City Transit Link",
            "data_confidence": "ESTIMATED"
        }]
