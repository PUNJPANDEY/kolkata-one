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
from data.network import TRANSIT_LINES
from services.graph_engine import MultimodalGraphEngine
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


if __name__ == "__main__":
    unittest.main()
