"""
Unit and Integration Tests for KOLKATA ONE backend.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
import unittest
import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data.locations import LOCATIONS_DB, get_all_locations, get_location_by_id, search_locations
from data.network import TRANSIT_LINES, WALKING_LINKS
from services.graph_engine import MultimodalGraphEngine, haversine_meters
from services.jis_scorer import JISScoringEngine
from services.mobility_insights import get_city_mobility_insights
from models.schemas import PlanJourneyRequest, DynamicPointInput, Coordinates
from main import plan_journey, health_check, list_locations, get_mobility_insights
from fastapi import HTTPException


class TestKolkataOneBackend(unittest.TestCase):

    def setUp(self):
        self.graph_engine = MultimodalGraphEngine()

    def test_locations_database(self):
        locations = get_all_locations()
        self.assertGreaterEqual(len(locations), 10, "Should have rich set of Kolkata locations")
        
        # Verify key hubs
        howrah = get_location_by_id("howrah_station")
        self.assertEqual(howrah.zone, "Howrah")
        self.assertGreater(len(howrah.surrounding_stops), 0)
        self.assertTrue(howrah.accessibility.wheelchair_accessible)

        sec_v = get_location_by_id("sector_v_metro")
        self.assertEqual(sec_v.zone, "Salt Lake")
        self.assertIn("metro", sec_v.available_modes)

    def test_location_search(self):
        results = search_locations("Metro")
        self.assertGreater(len(results), 0)

        salt_lake_results = search_locations("Salt Lake")
        self.assertGreater(len(salt_lake_results), 0)

        empty_results = search_locations("xyznonexistentplace123")
        self.assertEqual(len(empty_results), 0)

    def test_graph_engine_howrah_to_sector_v(self):
        journeys = self.graph_engine.find_journeys("howrah_station", "sector_v_metro")
        self.assertGreaterEqual(len(journeys), 2, "Should find multiple connected multimodal journey options")

        modes_found = set()
        for j in journeys:
            for m in j["primary_modes"]:
                modes_found.add(m)
        
        self.assertIn("metro", modes_found, "Green Line metro route should be identified")

    def test_jis_scoring_fastest_vs_cheapest(self):
        journeys = self.graph_engine.find_journeys("howrah_station", "sector_v_metro")
        self.assertGreater(len(journeys), 0)

        # 1. Test Fastest
        fastest_options, fast_summary = JISScoringEngine.score_and_rank_journeys(
            raw_journeys=journeys,
            preference="Fastest"
        )
        self.assertGreater(len(fastest_options), 0)
        best_fast = fastest_options[0]

        # 2. Test Cheapest
        cheapest_options, cheap_summary = JISScoringEngine.score_and_rank_journeys(
            raw_journeys=journeys,
            preference="Cheapest"
        )
        self.assertGreater(len(cheapest_options), 0)
        best_cheap = cheapest_options[0]

        # Winner of cheapest should have minimal fare
        min_fare = min(j["total_fare_inr"] for j in journeys)
        self.assertEqual(best_cheap.total_fare_inr, min_fare, "Cheapest preference winner must have the lowest fare")

        # Winner of fastest should have minimal duration
        min_time = min(j["total_duration_minutes"] for j in journeys)
        self.assertEqual(best_fast.total_duration_minutes, min_time, "Fastest preference winner must have minimal duration")

        # Check explainable recommendation is generated
        self.assertTrue(len(best_fast.recommendation_reason) > 10)
        self.assertTrue(len(best_cheap.recommendation_reason) > 10)
        self.assertTrue(len(best_fast.advantages) > 0)

    def test_expandable_corridors_not_hardcoded(self):
        # Test Sealdah to Sector V
        sealdah_secv = self.graph_engine.find_journeys("sealdah_station", "sector_v_metro")
        self.assertGreater(len(sealdah_secv), 0, "Must support Sealdah -> Sector V")

        # Test Howrah to Esplanade
        howrah_esplanade = self.graph_engine.find_journeys("howrah_station", "esplanade_hub")
        self.assertGreater(len(howrah_esplanade), 0, "Must support Howrah -> Esplanade")

    def test_mobility_insights(self):
        insights = get_city_mobility_insights()
        self.assertGreater(len(insights.corridor_metrics), 0)
        self.assertGreater(len(insights.hourly_demand_trend), 0)
        self.assertGreater(len(insights.identified_gaps), 0)

    def test_plan_journey_endpoint(self):
        req = PlanJourneyRequest(
            origin_id="howrah_station",
            destination_id="sector_v_metro",
            preference="Best Overall"
        )
        res = plan_journey(req)
        self.assertEqual(res.origin.id, "howrah_station")
        self.assertEqual(res.destination.id, "sector_v_metro")
        self.assertGreater(len(res.options), 0)
        self.assertGreater(len(res.nearby_origin_feeder), 0)
        self.assertGreater(len(res.nearby_destination_feeder), 0)
        self.assertTrue(res.recommended_route_id != "")

    def test_dijkstra_cross_network_hubs(self):
        # Test arbitrary hub pairs previously unlinked by hardcoded rules (e.g. Dum Dum -> Babu Ghat)
        req = PlanJourneyRequest(
            origin_id="dum_dum_station",
            destination_id="babu_ghat",
            preference="Best Overall"
        )
        res = plan_journey(req)
        self.assertGreater(len(res.options), 0)
        self.assertGreater(res.options[0].total_distance_meters, 0)

    def test_dynamic_arbitrary_coordinates_routing(self):
        # Test arbitrary non-hub coordinates: Shyambazar (22.6012, 88.3736) -> Victoria Memorial (22.5448, 88.3426)
        req = PlanJourneyRequest(
            origin=DynamicPointInput(
                name="Shyambazar, Kolkata",
                coordinates=Coordinates(lat=22.6012, lng=88.3736),
                zone="North Kolkata",
                source="geocoded"
            ),
            destination=DynamicPointInput(
                name="Victoria Memorial",
                coordinates=Coordinates(lat=22.5448, lng=88.3426),
                zone="Central Kolkata",
                source="geocoded"
            ),
            preference="Best Overall"
        )
        res = plan_journey(req)
        self.assertEqual(res.origin.name, "Shyambazar, Kolkata")
        self.assertEqual(res.destination.name, "Victoria Memorial")
        self.assertGreaterEqual(len(res.options), 2)
        self.assertGreater(len(res.nearby_origin_feeder), 0)
        self.assertGreater(len(res.nearby_destination_feeder), 0)
        self.assertTrue(all(o.total_distance_meters > 0 for o in res.options))

    def test_invalid_identical_locations_raises_400(self):
        req = PlanJourneyRequest(
            origin=DynamicPointInput(
                name="Techno India University",
                coordinates=Coordinates(lat=22.5756, lng=88.4272),
                source="geocoded"
            ),
            destination=DynamicPointInput(
                name="Techno India University",
                coordinates=Coordinates(lat=22.5756, lng=88.4272),
                source="geocoded"
            )
        )
        with self.assertRaises(HTTPException) as ctx:
            plan_journey(req)
        self.assertEqual(ctx.exception.status_code, 400)

    def test_kolkata_only_bounds_enforcement(self):
        # Coordinates outside Kolkata service area (e.g. New Delhi) must be rejected with 400
        req = PlanJourneyRequest(
            origin=DynamicPointInput(
                name="Connaught Place, Delhi",
                coordinates=Coordinates(lat=28.6315, lng=77.2167),
                source="geocoded"
            ),
            destination=DynamicPointInput(
                name="Howrah Station",
                coordinates=Coordinates(lat=22.5830, lng=88.3426),
                source="verified_hub"
            )
        )
        with self.assertRaises(HTTPException) as ctx:
            plan_journey(req)
        self.assertEqual(ctx.exception.status_code, 400)

    def test_feasibility_and_official_fare_details(self):
        # Behala (22.4958, 88.3186) -> Garia (22.4655, 88.3932) is > 3.5 km from mapped Green/Blue stations
        req = PlanJourneyRequest(
            origin=DynamicPointInput(
                name="Behala Chowrasta, Kolkata",
                coordinates=Coordinates(lat=22.4958, lng=88.3186),
                source="geocoded"
            ),
            destination=DynamicPointInput(
                name="Garia, Kolkata",
                coordinates=Coordinates(lat=22.4655, lng=88.3932),
                source="geocoded"
            )
        )
        res = plan_journey(req)
        self.assertEqual(len(res.mode_feasibility), 8)
        by_mode = {m.mode: m for m in res.mode_feasibility}
        self.assertTrue(by_mode["taxi"].feasible)
        self.assertFalse(by_mode["tram"].feasible)
        self.assertIn("Can't go", by_mode["tram"].status)
        self.assertFalse(by_mode["metro"].feasible)
        self.assertIsNotNone(res.options[0].fare_details)

    def test_kolkata_geographic_bounds_and_sync(self):
        # Verify every hub lies inside real Kolkata/Howrah metropolitan bounds and syncs with frontend JSON
        import json
        fe_path = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "src", "data", "kolkataHubs.json")
        )
        with open(fe_path, "r", encoding="utf-8") as f:
            fe_hubs = {h["id"]: h for h in json.load(f)}

        self.assertEqual(set(LOCATIONS_DB.keys()), set(fe_hubs.keys()))
        for hid, loc in LOCATIONS_DB.items():
            self.assertTrue(22.35 <= loc.coordinates.lat <= 22.85, f"{hid} lat out of Kolkata range")
            self.assertTrue(88.20 <= loc.coordinates.lng <= 88.65, f"{hid} lng out of Kolkata range")
            fh = fe_hubs[hid]
            self.assertAlmostEqual(loc.coordinates.lat, fh["coordinates"]["lat"], places=5, msg=f"{hid} lat sync mismatch")
            self.assertAlmostEqual(loc.coordinates.lng, fh["coordinates"]["lng"], places=5, msg=f"{hid} lng sync mismatch")

        for lid, line in TRANSIT_LINES.items():
            stops = line["stops"]
            for idx, sid in enumerate(stops):
                self.assertIn(sid, LOCATIONS_DB, f"{lid} stop {sid} missing from LOCATIONS_DB")
                if idx > 0:
                    seg_dist = haversine_meters(
                        LOCATIONS_DB[stops[idx - 1]].coordinates,
                        LOCATIONS_DB[sid].coordinates,
                    )
                    self.assertLess(seg_dist, 12000, f"{lid} implausible stop jump: {seg_dist}m")

        for link in WALKING_LINKS:
            self.assertIn(link["from"], LOCATIONS_DB)
            self.assertIn(link["to"], LOCATIONS_DB)

    def test_route_leg_coordinate_continuity(self):
        # Verify multi-leg connections align end-to-start without geographical teleports
        pairs = [
            ("howrah_station", "sector_v_metro"),
            ("dum_dum_station", "babu_ghat"),
            ("sealdah_station", "sector_v_metro"),
        ]
        for oid, did in pairs:
            res = plan_journey(PlanJourneyRequest(origin_id=oid, destination_id=did))
            for opt in res.options:
                self.assertGreater(len(opt.legs), 0)
                start_gap = haversine_meters(res.origin.coordinates, opt.legs[0].from_coordinates)
                end_gap = haversine_meters(opt.legs[-1].to_coordinates, res.destination.coordinates)
                self.assertLessEqual(start_gap, 15.0, f"{opt.route_id} origin mismatch")
                self.assertLessEqual(end_gap, 15.0, f"{opt.route_id} destination mismatch")
                for i in range(len(opt.legs) - 1):
                    xfer_gap = haversine_meters(
                        opt.legs[i].to_coordinates,
                        opt.legs[i + 1].from_coordinates,
                    )
                    self.assertLessEqual(
                        xfer_gap,
                        15.0,
                        f"{opt.route_id} leg {i}->{i+1} disconnect: {xfer_gap}m",
                    )

    def test_shyambazar_to_girish_park_uses_blue_line_metro(self):
        res = plan_journey(
            PlanJourneyRequest(
                origin_id="blue_shyambazar",
                destination_id="blue_girish_park",
                preference="Best Overall",
            )
        )
        self.assertGreater(len(res.options), 0)
        by_mode = {m.mode: m for m in res.mode_feasibility}
        self.assertTrue(by_mode["metro"].feasible, "Blue Line connects Shyambazar to Girish Park")
        top = res.options[0]
        self.assertIn("metro", top.primary_modes)
        self.assertEqual(top.total_fare_inr, 10.0)
        metro_leg = next(lg for lg in top.legs if lg.mode == "metro")
        self.assertIn("Shobhabazar Sutanuti", metro_leg.intermediate_stops)
        self.assertEqual(metro_leg.fare_details.fare_type, "official")

    def test_shyambazar_to_victoria_memorial_prefers_metro_over_bus(self):
        res = plan_journey(
            PlanJourneyRequest(
                origin_id="blue_shyambazar",
                destination_id="victoria_memorial",
                preference="Best Overall",
            )
        )
        top = res.options[0]
        self.assertIn("metro", top.primary_modes, "Metro should outrank surface bus on Best Overall")
        self.assertTrue(any("bus" in opt.primary_modes and any(lg.route_number for lg in opt.legs) for opt in res.options))

    def test_verified_bus_and_metro_dataset_integrity(self):
        from data.transit_datasets import BUS_DATASET, METRO_DATASET, BUS_STOPS, BUS_ROUTES
        self.assertEqual(len(METRO_DATASET["lines"]), 5)
        self.assertGreaterEqual(METRO_DATASET["meta"]["total_operational_stations"], 55)
        self.assertGreaterEqual(len(BUS_ROUTES), 350)
        for rt in BUS_ROUTES:
            sids = rt["stop_ids"]
            self.assertGreaterEqual(len(sids), 4, f"Route {rt['id']} has <4 stops")
            for k in range(len(sids)):
                self.assertIn(sids[k], BUS_STOPS)
                if k > 0:
                    self.assertNotEqual(sids[k], sids[k - 1], f"Consecutive duplicate stop in {rt['id']}")

    def test_canal_west_to_phoolbagan_avoids_bidhannagar_detour(self):
        # Canal West Road (Rajabazar/Narkeldanga side ~22.5731, 88.3770) -> Phoolbagan Metro (~22.5726, 88.3910)
        # Must NOT route north to Bidhannagar Road, must NOT invent unverified auto routes,
        # and should surface verified direct surface options (verified buses / walk / metered taxi).
        res = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(
                    name="Canal West Road, Kolkata",
                    coordinates=Coordinates(lat=22.5731, lng=88.3770),
                    source="gps",
                ),
                destination=DynamicPointInput(
                    name="Phoolbagan Metro Station",
                    coordinates=Coordinates(lat=22.5726, lng=88.3910),
                    source="verified_hub",
                ),
                preference="Best Overall",
            )
        )
        self.assertGreater(len(res.options), 0)
        for opt in res.options:
            route_stops_text = " ".join(
                f"{lg.from_stop} {lg.to_stop} {lg.line_name}" for lg in opt.legs
            )
            self.assertNotIn(
                "Bidhannagar",
                route_stops_text,
                f"Impractical Bidhannagar detour found in {opt.title}: {route_stops_text}",
            )
            self.assertNotIn("auto", opt.primary_modes)
            self.assertNotIn("fallback_bus", opt.route_id)
            self.assertNotIn("direct_auto", opt.route_id)
        auto_feas = next(m for m in res.mode_feasibility if m.mode == "auto")
        self.assertFalse(auto_feas.feasible)
        self.assertIn("No audited active shared-auto corridor connects", auto_feas.reason)
        self.assertIn("unverified corridors are excluded", auto_feas.reason)

    def test_provenance_and_partial_route_exclusion(self):
        from main import graph_engine
        from data.transit_datasets import AUTO_CORRIDORS, BUS_ROUTES, STOP_TO_BUS_ROUTES, is_route_verified_and_active
        from data.network import TRANSIT_LINES

        required_fields = {
            "route_id", "mode", "route_name", "operator",
            "origin_stop_id", "destination_stop_id", "ordered_stop_ids",
            "direction", "source_name", "source_url", "last_verified",
            "verification_status", "service_status", "confidence",
        }
        verified_bus_indices = {i for i, rt in enumerate(BUS_ROUTES) if is_route_verified_and_active(rt)}
        partial_bus_indices = {i for i, rt in enumerate(BUS_ROUTES) if rt["verification_status"] == "PARTIALLY_VERIFIED"}
        self.assertEqual(len(verified_bus_indices), 388)
        self.assertEqual(len(partial_bus_indices), 17)
        for rt in BUS_ROUTES:
            self.assertTrue(required_fields.issubset(rt.keys()), f"Missing provenance on {rt['id']}")
        for idx_list in STOP_TO_BUS_ROUTES.values():
            for ridx, _ in idx_list:
                self.assertIn(ridx, verified_bus_indices)
                self.assertNotIn(ridx, partial_bus_indices)

        # Audited inaccurate/unverified transitNetwork lines are excluded from backbone graph edges
        self.assertEqual(TRANSIT_LINES["bus_s12_express"]["service_status"], "DISCONTINUED")
        self.assertEqual(TRANSIT_LINES["bus_215a_corridor"]["service_status"], "DISCONTINUED")
        self.assertEqual(TRANSIT_LINES["feeder_auto_ultadanga_sector_v"]["verification_status"], "PARTIALLY_VERIFIED")
        self.assertEqual(TRANSIT_LINES["feeder_auto_newtown_sector_v"]["verification_status"], "UNVERIFIED")
        for edges in graph_engine.adj.values():
            for e in edges:
                self.assertNotIn(e["mode"], ("bus", "auto"))
        self.assertGreaterEqual(len(AUTO_CORRIDORS), 2)

    def test_unmapped_corridor_returns_exact_honest_unavailable_messages(self):
        # Two points inside Kolkata South-West / New Town edge where no bus stop is within 900m and no Metro within 1150m
        res = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(
                    name="Bantala Leather Complex Pocket",
                    coordinates=Coordinates(lat=22.4975, lng=88.5150),
                ),
                destination=DynamicPointInput(
                    name="Rajarhat Agricultural Field",
                    coordinates=Coordinates(lat=22.5220, lng=88.5320),
                ),
            )
        )
        for opt in res.options:
            self.assertFalse(opt.route_id.startswith("fallback_bus_"))
            self.assertFalse(opt.route_id.startswith("direct_auto_"))
            self.assertNotIn("bus", opt.primary_modes)
            self.assertNotIn("auto", opt.primary_modes)
        by_mode = {m.mode: m for m in res.mode_feasibility}
        self.assertFalse(by_mode["bus"].feasible)
        self.assertEqual(by_mode["bus"].reason, "No verified direct bus route found.")
        self.assertFalse(by_mode["auto"].feasible)
        self.assertIn("outside the 950m audited shared-auto stand radius", by_mode["auto"].reason)
        self.assertIn("Narkel Bagan", by_mode["auto"].reason)

        from fastapi import HTTPException
        with self.assertRaises(HTTPException) as ctx_bus:
            plan_journey(
                PlanJourneyRequest(
                    origin=DynamicPointInput(name="Bantala", coordinates=Coordinates(lat=22.4975, lng=88.5150)),
                    destination=DynamicPointInput(name="Rajarhat Edge", coordinates=Coordinates(lat=22.5220, lng=88.5320)),
                    allowed_modes=["bus"],
                )
            )
        self.assertIn("Route information currently unavailable.", str(ctx_bus.exception.detail))

        with self.assertRaises(HTTPException) as ctx_auto:
            plan_journey(
                PlanJourneyRequest(
                    origin=DynamicPointInput(name="Esplanade", coordinates=Coordinates(lat=22.5654, lng=88.3522)),
                    destination=DynamicPointInput(name="Park Street", coordinates=Coordinates(lat=22.5535, lng=88.3507)),
                    allowed_modes=["auto"],
                )
            )
        self.assertIn("Route information currently unavailable.", str(ctx_auto.exception.detail))

    def test_no_fake_feeder_auto_on_distant_metro_and_blue_orange_link(self):
        # Every generated candidate across major hubs must contain zero auto legs in v1.1.1 production
        res = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(id="blue_dakshineswar", name="Dakshineswar Metro", coordinates=Coordinates(lat=22.6522, lng=88.3578)),
                destination=DynamicPointInput(id="orange_ruby", name="Hemanta Mukhopadhyay (Ruby)", coordinates=Coordinates(lat=22.5137, lng=88.4017)),
            )
        )
        for opt in res.options:
            for lg in opt.legs:
                self.assertNotEqual(lg.mode, "auto", f"Unexpected auto leg {lg.line_name} in {opt.title}")
                self.assertNotIn("Feeder Auto", lg.line_name)

    def test_verified_auto_corridor_matcher_strict_validation(self):
        from main import graph_engine
        sample_ds = {
            "stands": {
                "stand_a": {"id": "stand_a", "name": "Stand A", "lat": 22.5931, "lng": 88.3931},
                "stand_b": {"id": "stand_b", "name": "Stand B", "lat": 22.5844, "lng": 88.4225},
                "stand_c": {"id": "stand_c", "name": "Stand C", "lat": 22.5729, "lng": 88.4368},
            },
            "corridors": [
                {
                    "route_id": "test_verified_auto",
                    "mode": "auto",
                    "route_name": "Verified Stand A -> C",
                    "operator": "Verified Union",
                    "ordered_stop_ids": ["stand_a", "stand_b", "stand_c"],
                    "direction": "A -> C",
                    "verification_status": "VERIFIED",
                    "service_status": "ACTIVE",
                },
                {
                    "route_id": "test_partial_auto",
                    "mode": "auto",
                    "route_name": "Partial Stand A -> C",
                    "operator": "Union",
                    "ordered_stop_ids": ["stand_a", "stand_c"],
                    "verification_status": "PARTIALLY_VERIFIED",
                    "service_status": "ACTIVE",
                },
                {
                    "route_id": "test_unverified_auto",
                    "mode": "auto",
                    "route_name": "Unverified Stand A -> C",
                    "operator": "Union",
                    "ordered_stop_ids": ["stand_a", "stand_c"],
                    "verification_status": "UNVERIFIED",
                    "service_status": "UNVERIFIED",
                },
                {
                    "route_id": "test_discontinued_auto",
                    "mode": "auto",
                    "route_name": "Discontinued Stand A -> C",
                    "operator": "Union",
                    "ordered_stop_ids": ["stand_a", "stand_c"],
                    "verification_status": "VERIFIED",
                    "service_status": "DISCONTINUED",
                },
            ],
        }
        loc_a = graph_engine.synthesize_dynamic_location("Near A", Coordinates(lat=22.5932, lng=88.3932), loc_id="loc_a")
        loc_c = graph_engine.synthesize_dynamic_location("Near C", Coordinates(lat=22.5730, lng=88.4367), loc_id="loc_c")
        loc_far = graph_engine.synthesize_dynamic_location("Far Off", Coordinates(lat=22.6150, lng=88.3932), loc_id="loc_far")

        auto_corridor_id = lambda h: next(lg["route_number"] for lg in h["legs"] if lg["mode"] == "auto")

        # 1. With allow_partially_verified=False, only strictly VERIFIED + ACTIVE forward match returns
        strict_hits = graph_engine.match_verified_auto_corridors(
            loc_a, loc_c, auto_dataset=sample_ds, allow_partially_verified=False
        )
        self.assertEqual(len(strict_hits), 1)
        self.assertRegex(strict_hits[0]["route_id"], r"^auto_direct_[0-9a-f]{12}$")
        self.assertEqual(auto_corridor_id(strict_hits[0]), "test_verified_auto")

        # 2. Default matching surfaces VERIFIED and PARTIALLY_VERIFIED (distinguished by labels) while blocking UNVERIFIED/DISCONTINUED
        hits = graph_engine.match_verified_auto_corridors(loc_a, loc_c, auto_dataset=sample_ds)
        corridor_ids = {auto_corridor_id(h) for h in hits}
        self.assertIn("test_verified_auto", corridor_ids)
        self.assertIn("test_partial_auto", corridor_ids)
        self.assertNotIn("test_unverified_auto", corridor_ids)
        self.assertNotIn("test_discontinued_auto", corridor_ids)
        by_corridor = {auto_corridor_id(h): h for h in hits}
        self.assertEqual(by_corridor["test_verified_auto"]["corridor_type"], "Confirmed Shared Auto")
        self.assertEqual(by_corridor["test_partial_auto"]["corridor_type"], "Partially Verified Shared Auto")

        # 3. Wrong direction (reversed C -> A on one-way A -> C corridor without bidirectional=True) must be rejected
        rev_hits = graph_engine.match_verified_auto_corridors(loc_c, loc_a, auto_dataset=sample_ds)
        self.assertEqual(len(rev_hits), 0)

        # 4. Invalid boarding distance (>max_stand_walk_m from stand) rejected
        far_orig = graph_engine.match_verified_auto_corridors(loc_far, loc_c, auto_dataset=sample_ds)
        self.assertEqual(len(far_orig), 0)

        # 5. Invalid alighting distance (>max_stand_walk_m from stand) rejected
        far_dest = graph_engine.match_verified_auto_corridors(loc_a, loc_far, auto_dataset=sample_ds)
        self.assertEqual(len(far_dest), 0)

    def test_shared_auto_real_corridors_fares_transfers_and_edge_cases(self):
        from main import graph_engine

        # A. Ultadanga <-> Karunamoyee (Confirmed forward + reverse)
        r_uk = plan_journey(PlanJourneyRequest(origin_id="bidhannagar_station", destination_id="karunamoyee_hub"))
        uk_auto = [o for o in r_uk.options if "auto" in o.primary_modes and o.corridor_type == "Confirmed Shared Auto"]
        self.assertGreaterEqual(len(uk_auto), 1)
        self.assertEqual(uk_auto[0].fare_details.fare_type, "estimated")
        self.assertGreaterEqual(uk_auto[0].fare_details.fare_min_inr or 0, 10)
        self.assertGreater(uk_auto[0].fare_details.fare_max_inr or 0, uk_auto[0].fare_details.fare_min_inr or 0)

        r_ku = plan_journey(PlanJourneyRequest(origin_id="karunamoyee_hub", destination_id="bidhannagar_station"))
        ku_auto = [o for o in r_ku.options if "auto" in o.primary_modes]
        self.assertGreaterEqual(len(ku_auto), 1)

        # B. Karunamoyee -> College More (Sector V)
        r_kc = plan_journey(PlanJourneyRequest(origin_id="karunamoyee_hub", destination_id="college_more_sector_v"))
        kc_auto = [o for o in r_kc.options if o.primary_modes == ["auto"]]
        self.assertGreaterEqual(len(kc_auto), 1)

        # C. New Town (Biswa Bangla Gate) -> College More (Sector V) [Partially Verified] + Auto+Metro to Howrah Maidan
        r_nc = plan_journey(PlanJourneyRequest(origin_id="new_town_biswa_bangla", destination_id="college_more_sector_v"))
        nc_auto = [o for o in r_nc.options if "auto" in o.primary_modes]
        self.assertGreaterEqual(len(nc_auto), 1)
        self.assertTrue(any("Partially Verified" in o.corridor_type for o in nc_auto))

        r_nm = plan_journey(PlanJourneyRequest(origin_id="new_town_biswa_bangla", destination_id="esplanade_hub"))
        nm_auto_metro = [o for o in r_nm.options if "auto" in o.primary_modes and "metro" in o.primary_modes]
        self.assertGreaterEqual(len(nm_auto_metro), 1)

        # D. Auto + Bus combination (Sealdah/Chingrighata or custom corridor where direct auto & direct bus absent)
        r_jb = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(name="Biswa Bangla Gate Edge", coordinates=Coordinates(lat=22.5802, lng=88.4585)),
                destination=DynamicPointInput(name="Gariahat Crossing", coordinates=Coordinates(lat=22.5195, lng=88.3652)),
            )
        )
        self.assertGreater(len(r_jb.options), 0)

        # E. Missing fare keeps corridor available with fare_type == "unavailable"; missing stand coords safely skipped
        edge_ds = {
            "stands": {
                "st1": {"id": "st1", "name": "Stand 1", "lat": 22.5801, "lng": 88.4586},
                "st2": {"id": "st2", "name": "Stand 2", "lat": 22.5752, "lng": 88.4335},
            },
            "corridors": [
                {
                    "route_id": "missing_fare_auto",
                    "mode": "auto",
                    "route_name": "Missing Fare Corridor",
                    "operator": "Local Union",
                    "ordered_stop_ids": ["st1", "st2"],
                    "bidirectional": False,
                    "verification_status": "PARTIALLY_VERIFIED",
                    "service_status": "ACTIVE",
                    "fare_status": "unavailable",
                    "fare_inr": None,
                },
                {
                    "route_id": "missing_coord_auto",
                    "mode": "auto",
                    "route_name": "Broken Stand Auto",
                    "operator": "Local Union",
                    "ordered_stop_ids": ["st1", "nonexistent_stand"],
                    "verification_status": "VERIFIED",
                    "service_status": "ACTIVE",
                },
            ],
        }
        loc_1 = graph_engine.synthesize_dynamic_location("Near St1", Coordinates(lat=22.5801, lng=88.4586), "l1")
        loc_2 = graph_engine.synthesize_dynamic_location("Near St2", Coordinates(lat=22.5752, lng=88.4335), "l2")
        edge_hits = graph_engine.match_verified_auto_corridors(loc_1, loc_2, auto_dataset=edge_ds)
        self.assertEqual(len(edge_hits), 1)
        self.assertEqual(edge_hits[0]["fare_details"]["fare_type"], "unavailable")
        self.assertIsNone(edge_hits[0]["total_fare_inr"])
        self.assertIsNone(edge_hits[0]["fare_details"]["amount_inr"])
        auto_leg = next(l for l in edge_hits[0]["legs"] if l["mode"] == "auto")
        self.assertIsNone(auto_leg["fare_inr"])

        # F. Unavailable fare must NEVER be labeled 'Free' or 'Lowest fare (₹0)' in scoring or feasibility
        from services.jis_scorer import JISScoringEngine
        paid_cand = {
            **edge_hits[0],
            "route_id": "paid_auto",
            "title": "Paid Auto",
            "total_fare_inr": 15.0,
            "fare_details": {"fare_type": "estimated", "fare_min_inr": 12.0, "fare_max_inr": 18.0, "pricing_source": "Est."},
        }
        ranked, _ = JISScoringEngine.score_and_rank_journeys([edge_hits[0], paid_cand], preference="Cheapest")
        self.assertEqual(ranked[0].route_id, "paid_auto")
        unavail_opt = next(o for o in ranked if o.route_id == edge_hits[0]["route_id"])
        self.assertNotIn("Lowest fare", " ".join(unavail_opt.advantages))
        self.assertIn("Fare Unavailable", unavail_opt.recommendation_reason)
        feas = graph_engine.evaluate_mode_feasibility(loc_1, loc_2, [edge_hits[0]])
        auto_feas = next(m for m in feas if m.mode == "auto")
        self.assertEqual(auto_feas.fare_display, "Fare Unavailable")

    def test_shared_auto_audit_regressions(self):
        from main import graph_engine

        # 1. Non-hub residential origin ~850m from Kankurgachi stand -> Phoolbagan & reverse
        res_k = DynamicPointInput(name="Kankurgachi Residential", coordinates=Coordinates(lat=22.5835, lng=88.3925))
        phool = DynamicPointInput(name="Phoolbagan Metro", coordinates=Coordinates(lat=22.5726, lng=88.3910), source="verified_hub")
        fwd = plan_journey(PlanJourneyRequest(origin=res_k, destination=phool))
        rev = plan_journey(PlanJourneyRequest(origin=phool, destination=res_k))
        self.assertTrue(any("auto" in o.primary_modes for o in fwd.options))
        self.assertTrue(any("auto" in o.primary_modes for o in rev.options))

        # 2. Sealdah -> Karunamoyee surfaces Auto+Auto Transfer (direct Green Line Metro already connects Sealdah -> Karunamoyee without redundant Auto+Metro),
        #    while Bidhannagar -> Esplanade & Biswa Bangla -> Esplanade surface Multimodal Auto + Metro
        sk = plan_journey(PlanJourneyRequest(origin_id="sealdah_station", destination_id="karunamoyee_hub"))
        self.assertTrue(any("Transfer" in o.corridor_type and "auto" in o.primary_modes for o in sk.options))
        self.assertFalse(any(o.corridor_type == "Multimodal Auto + Metro" for o in sk.options))
        be = plan_journey(PlanJourneyRequest(origin_id="bidhannagar_station", destination_id="esplanade_hub"))
        self.assertTrue(any(o.corridor_type == "Multimodal Auto + Metro" for o in be.options))

        # 3. Auto-to-auto transfer with 250m interchange walk succeeds (previously blocked at 180m)
        xfer_ds = {
            "stands": {
                "a1": {"id": "a1", "name": "Stand A1", "lat": 22.5800, "lng": 88.3900},
                "a2": {"id": "a2", "name": "Stand A2", "lat": 22.5800, "lng": 88.4050},
                "b1": {"id": "b1", "name": "Stand B1", "lat": 22.5822, "lng": 88.4050},  # ~245m from a2
                "b2": {"id": "b2", "name": "Stand B2", "lat": 22.5822, "lng": 88.4250},
            },
            "corridors": [
                {"route_id": "r1", "mode": "auto", "route_name": "R1", "ordered_stop_ids": ["a1", "a2"], "verification_status": "VERIFIED", "service_status": "ACTIVE", "fare_min_inr": 10, "fare_max_inr": 15},
                {"route_id": "r2", "mode": "auto", "route_name": "R2", "ordered_stop_ids": ["b1", "b2"], "verification_status": "VERIFIED", "service_status": "ACTIVE", "fare_min_inr": 10, "fare_max_inr": 15},
            ],
        }
        la = graph_engine.synthesize_dynamic_location("Orig", Coordinates(lat=22.5800, lng=88.3900), "la")
        lb = graph_engine.synthesize_dynamic_location("Dest", Coordinates(lat=22.5822, lng=88.4250), "lb")
        xhits = graph_engine.match_verified_auto_corridors(la, lb, auto_dataset=xfer_ds)
        self.assertTrue(any(len([lg for lg in h["legs"] if lg["mode"] == "auto"]) == 2 for h in xhits))

        # 4. No backwards Auto+Metro detour & no duplicate overlapping transfer when direct corridor serves Karunamoyee -> College More
        kc = plan_journey(PlanJourneyRequest(origin_id="karunamoyee_hub", destination_id="college_more_sector_v"))
        for opt in kc.options:
            if "auto" in opt.primary_modes:
                alegs = [lg for lg in opt.legs if lg.mode == "auto"]
                self.assertEqual(len(alegs), 1, f"Duplicate auto transfer on direct corridor: {opt.title}")
                self.assertNotIn("Central Park", opt.title, f"Backwards Central Park detour returned: {opt.title}")

        cc_phool = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(name="City Centre", coordinates=Coordinates(lat=22.587099, lng=88.407891)),
                destination=phool,
            )
        )
        for opt in cc_phool.options:
            if opt.primary_modes == ["auto", "metro"]:
                self.assertNotIn("Central Park", opt.title, "Must not route east from City Centre to Central Park just to ride Metro west to Phoolbagan")

        # 5. Symmetrical Auto+Bus & Bus+Auto multimodal discovery when no direct bus & no direct auto serve an off-corridor pair
        off_dest = graph_engine.synthesize_dynamic_location("Behala Chowrasta Edge", Coordinates(lat=22.4979, lng=88.3133), "behala_edge")
        off_orig = graph_engine.synthesize_dynamic_location("New Town Action Area", Coordinates(lat=22.5801, lng=88.4586), "nt_orig")
        ab_ds = {
            "stands": {
                "nt1": {"id": "nt1", "name": "New Town Auto Stand", "lat": 22.5801, "lng": 88.4586},
                "es1": {"id": "es1", "name": "Esplanade Auto End", "lat": 22.5675, "lng": 88.3520},
            },
            "corridors": [
                {"route_id": "ab_test", "mode": "auto", "route_name": "NT -> Esplanade Test", "ordered_stop_ids": ["nt1", "es1"], "bidirectional": True, "verification_status": "PARTIALLY_VERIFIED", "service_status": "ACTIVE", "fare_min_inr": 15, "fare_max_inr": 25},
            ],
        }
        ab_cands = graph_engine._build_auto_multimodal_candidates(off_orig, off_dest, metro_cands=[], bus_cands=[], auto_cands=[], auto_dataset=ab_ds)
        self.assertTrue(any(c["corridor_type"] in ("Multimodal Auto + Bus", "Multimodal Bus + Auto") for c in ab_cands))
        ba_cands = graph_engine._build_auto_multimodal_candidates(off_dest, off_orig, metro_cands=[], bus_cands=[], auto_cands=[], auto_dataset=ab_ds)
        self.assertTrue(any(c["corridor_type"] in ("Multimodal Auto + Bus", "Multimodal Bus + Auto") for c in ba_cands))

        # 6. Origins far from any auto stand (>950m) cleanly return 0 auto options instead of fabricating a snap
        barasat = plan_journey(
            PlanJourneyRequest(
                origin=DynamicPointInput(name="Barasat Edge", coordinates=Coordinates(lat=22.7191, lng=88.4826)),
                destination_id="karunamoyee_hub",
            )
        )
        self.assertFalse(any("auto" in o.primary_modes for o in barasat.options))


if __name__ == "__main__":
    unittest.main()
