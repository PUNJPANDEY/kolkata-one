"""
KOLKATA ONE v1.2.0 — Comprehensive Shared-Auto Routing Engine Regression Test Suite.
Tests actual route generation, data integrity, decoupled confidence, multimodal symmetry,
coverage boundaries, anti-redundant-transfer accuracy, and map independence.
"""
import copy
import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from data.transit_datasets import AUTO_DATASET
from models.schemas import Coordinates
from services.graph_engine import MultimodalGraphEngine
from services.jis_scorer import JISScoringEngine
from services.routing import (
    InputValidationError,
    NormalizedPoint,
    SharedAutoRoutingEngine,
    build_auto_routing_graph,
    normalize_allowed_modes,
    normalize_point,
    validate_origin_destination,
)


def _pt(name: str, lat: float, lng: float, pid: str = "") -> NormalizedPoint:
    return NormalizedPoint(id=pid or name.lower().replace(" ", "_"), name=name, lat=lat, lng=lng)


class TestKolkataOneRoutingV120(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = MultimodalGraphEngine()
        cls.auto_engine = cls.engine.auto_engine

    # ---- Dataset Integrity ----
    def test_audited_dataset_counts_and_graph_integrity(self):
        self.assertEqual(len(AUTO_DATASET["corridors"]), 12)
        self.assertEqual(len(AUTO_DATASET["stands"]), 26)
        graph = build_auto_routing_graph(AUTO_DATASET, allow_partially_verified=True)
        self.assertEqual(len(graph.stands), 26)
        self.assertEqual(len(graph.directed_corridors), 22)
        self.assertEqual(len(graph.excluded_corridors), 1)
        self.assertEqual(graph.excluded_corridors[0]["route_id"], "auto_airport_chinar_park_unverified")

    # ---- Required 8 Regression Fixtures ----
    def test_fixture_1_live_gps_origin_to_phoolbagan(self):
        gps_in = self.engine.synthesize_dynamic_location(
            "Live GPS (Kankurgachi Residential)", Coordinates(lat=22.5818, lng=88.3912), "North-East Kolkata", "gps_in", "gps"
        )
        phb = self.engine.synthesize_dynamic_location(
            "Phoolbagan Metro", Coordinates(lat=22.5721, lng=88.3905), "North-East Kolkata", "phb"
        )
        cands = self.engine.match_verified_auto_corridors(gps_in, phb)
        self.assertTrue(len(cands) >= 1)
        self.assertTrue(cands[0]["is_direct_auto"])
        self.assertEqual(cands[0]["corridor_verification_status"], "PARTIALLY_VERIFIED")
        self.assertEqual(cands[0]["fare_confidence"], "ESTIMATED")

        # GPS outside 950m audited coverage -> 0 auto routes + explicit diagnostic
        gps_out = self.engine.synthesize_dynamic_location(
            "Live GPS (Dum Dum Residential)", Coordinates(lat=22.6410, lng=88.4210), "North Kolkata", "gps_out", "gps"
        )
        out_cands = self.engine.match_verified_auto_corridors(gps_out, phb)
        self.assertEqual(len(out_cands), 0)
        self.assertTrue(any(d.code == "ORIGIN_OUTSIDE_AUTO_RADIUS" for d in self.engine.last_auto_diagnostics))

    def test_fixture_2_phoolbagan_to_live_gps_origin(self):
        phb = self.engine.synthesize_dynamic_location(
            "Phoolbagan Metro", Coordinates(lat=22.5721, lng=88.3905), "North-East Kolkata", "phb"
        )
        gps_in = self.engine.synthesize_dynamic_location(
            "Live GPS (Kankurgachi Residential)", Coordinates(lat=22.5818, lng=88.3912), "North-East Kolkata", "gps_in", "gps"
        )
        cands = self.engine.match_verified_auto_corridors(phb, gps_in)
        self.assertTrue(len(cands) >= 1)
        auto_leg = next(l for l in cands[0]["legs"] if l["mode"] == "auto")
        self.assertIn("Phoolbagan", auto_leg["from_stop"])
        self.assertIn("Kankurgachi", auto_leg["to_stop"])

    def test_fixture_3_and_4_kankurgachi_phoolbagan_both_directions(self):
        kkg = self.engine.synthesize_dynamic_location(
            "Kankurgachi", Coordinates(lat=22.57994, lng=88.390444), "North-East Kolkata", "kkg"
        )
        phb = self.engine.synthesize_dynamic_location(
            "Phoolbagan", Coordinates(lat=22.5721, lng=88.3905), "North-East Kolkata", "phb"
        )
        c_fwd = self.engine.match_verified_auto_corridors(kkg, phb)
        c_rev = self.engine.match_verified_auto_corridors(phb, kkg)
        self.assertTrue(len(c_fwd) >= 1)
        self.assertTrue(len(c_rev) >= 1)
        leg_fwd = next(l for l in c_fwd[0]["legs"] if l["mode"] == "auto")
        leg_rev = next(l for l in c_rev[0]["legs"] if l["mode"] == "auto")
        self.assertEqual(leg_fwd["from_stop"], "Kankurgachi Crossing Auto Stand")
        self.assertEqual(leg_fwd["to_stop"], "Phoolbagan Metro Auto Stand")
        self.assertEqual(leg_rev["from_stop"], "Phoolbagan Metro Auto Stand")
        self.assertEqual(leg_rev["to_stop"], "Kankurgachi Crossing Auto Stand")

    def test_fixture_5_and_6_ultadanga_karunamoyee_both_directions(self):
        ult = self.engine.synthesize_dynamic_location(
            "Ultadanga", Coordinates(lat=22.5924, lng=88.3933), "North-East Kolkata", "ult"
        )
        kar = self.engine.synthesize_dynamic_location(
            "Karunamoyee", Coordinates(lat=22.5858, lng=88.42202), "Salt Lake", "kar"
        )
        c_fwd = self.engine.match_verified_auto_corridors(ult, kar)
        c_rev = self.engine.match_verified_auto_corridors(kar, ult)
        self.assertTrue(any(c["corridor_verification_status"] == "VERIFIED" for c in c_fwd))
        self.assertTrue(any(c["corridor_verification_status"] == "VERIFIED" for c in c_rev))
        # Determinism check
        self.assertEqual([c["route_id"] for c in c_fwd], [c["route_id"] for c in self.engine.match_verified_auto_corridors(ult, kar)])

    def test_fixture_7_sealdah_to_karunamoyee(self):
        sealdah = self.engine.locations["sealdah_station"]
        kar = self.engine.locations["karunamoyee_hub"]
        all_routes = self.engine.find_dynamic_journeys(sealdah, kar)
        auto_only = [r for r in all_routes if r["primary_modes"] == ["auto"]]
        self.assertTrue(len(auto_only) >= 1, "Sealdah -> Karunamoyee should discover 1-transfer auto via Ultadanga")
        self.assertEqual(auto_only[0]["total_transfers"], 1)

    def test_fixture_8_jadavpur_8b_to_tollygunge_metro(self):
        jadavpur = self.engine.synthesize_dynamic_location(
            "Jadavpur 8B", Coordinates(lat=22.49565, lng=88.37061), "South Kolkata", "j8b"
        )
        tolly = self.engine.synthesize_dynamic_location(
            "Tollygunge Metro", Coordinates(lat=22.494769, lng=88.345088), "South Kolkata", "tolly"
        )
        cands = self.engine.match_verified_auto_corridors(jadavpur, tolly)
        self.assertTrue(len(cands) >= 1)
        self.assertEqual(cands[0]["corridor_verification_status"], "PARTIALLY_VERIFIED")
        self.assertTrue(len(cands[0]["warnings"]) >= 1)

    # ---- Category A: 950m Boundary Precision ----
    def test_950m_coverage_boundary_precision(self):
        kar = _pt("Karunamoyee", 22.5858, 88.42202)
        inside_pt = _pt("Inside 900m", 22.5924 + (900.0 / 111132.0), 88.3933)
        outside_pt = _pt("Outside 1020m", 22.5924 + (1020.0 / 111132.0), 88.3933)
        res_in = self.auto_engine.discover_auto_journeys(inside_pt, kar, max_stand_walk_m=950.0)
        res_out = self.auto_engine.discover_auto_journeys(outside_pt, kar, max_stand_walk_m=950.0)
        self.assertTrue(len(res_in.direct_candidates) >= 1)
        self.assertEqual(len(res_out.direct_candidates), 0)
        self.assertTrue(any(d.code == "ORIGIN_OUTSIDE_AUTO_RADIUS" for d in res_out.diagnostics))

    # ---- Category B: Multimodal Symmetry & Anti-Redundant-Transfer Accuracy ----
    def test_multimodal_metro_auto_and_auto_metro_not_mutually_suppressed(self):
        jadavpur = self.engine.synthesize_dynamic_location(
            "Jadavpur 8B", Coordinates(lat=22.49565, lng=88.37061), "South Kolkata", "jadavpur_8b_mm"
        )
        esplanade = self.engine.locations["esplanade_hub"]
        routes_am = self.engine.find_dynamic_journeys(jadavpur, esplanade)
        self.assertTrue(any("auto" in r["primary_modes"] and "metro" in r["primary_modes"] for r in routes_am))

        routes_ma = self.engine.find_dynamic_journeys(esplanade, jadavpur)
        self.assertTrue(any("metro" in r["primary_modes"] and "auto" in r["primary_modes"] for r in routes_ma))

    def test_narkel_bagan_to_howrah_honest_feasibility_and_no_redundant_bus_transfer(self):
        """
        Real dataset verification for Narkel Bagan -> Howrah Station:
        - Direct verified buses AC-12 and S-12E already connect Narkel Bagan to Howrah Station (0 transfers).
        - The only auto corridor from Narkel Bagan terminates at Biswa Bangla Gate (1.4 km away),
          which is served by the exact same AC-12 / S-12E buses and has no Metro within 1 km.
        - Therefore, the engine must return the direct verified bus routes, must NOT invent an
          auto corridor to Howrah, and must NOT emit a redundant Auto -> AC-12/S-12E transfer.
        """
        nb = self.engine.synthesize_dynamic_location(
            "Narkel Bagan", Coordinates(lat=22.578636, lng=88.472451), "New Town", "nb_real"
        )
        howrah = self.engine.locations["howrah_station"]
        routes = self.engine.find_dynamic_journeys(nb, howrah)
        direct_buses = [r for r in routes if r["primary_modes"] == ["bus"] and r["total_transfers"] == 0]
        self.assertTrue(len(direct_buses) >= 1, "Expected direct verified bus routes (AC-12 / S-12E) from Narkel Bagan to Howrah")

        # Ensure no fake direct auto or redundant Auto -> same-bus transfer was manufactured
        auto_routes = [r for r in routes if "auto" in r["primary_modes"]]
        self.assertEqual(len(auto_routes), 0, "Should not fabricate auto or redundant Auto->same-bus transfer for Narkel Bagan -> Howrah")
        feas = {f.mode: f for f in self.engine.evaluate_mode_feasibility(nb, howrah, routes)}
        self.assertFalse(feas["auto"].feasible)
        self.assertTrue(any(d.code == "DESTINATION_OUTSIDE_AUTO_RADIUS" for d in self.engine.last_auto_diagnostics))

    def test_genuine_auto_bus_and_bus_auto_multimodal_discovery(self):
        """
        Verifies genuine Auto -> Bus and Bus -> Auto multimodal discovery where an audited
        shared-auto corridor connects to a distinct verified bus route:
        - Sealdah -> Karunamoyee: Auto (Sealdah -> Bidhannagar Rd) + Bus -> Karunamoyee
        - Karunamoyee -> Sealdah: Bus -> Bidhannagar Rd + Auto (Bidhannagar Rd -> Sealdah)
        """
        sealdah = self.engine.locations["sealdah_station"]
        kar = self.engine.locations["karunamoyee_hub"]
        fwd = self.engine.find_dynamic_journeys(sealdah, kar)
        rev = self.engine.find_dynamic_journeys(kar, sealdah)
        self.assertTrue(
            any("auto" in r["primary_modes"] and "bus" in r["primary_modes"] for r in fwd),
            "Expected genuine Auto + Bus multimodal route on Sealdah -> Karunamoyee",
        )
        self.assertTrue(
            any("bus" in r["primary_modes"] and "auto" in r["primary_modes"] for r in rev),
            "Expected genuine Bus + Auto or Auto + Bus multimodal route on Karunamoyee -> Sealdah",
        )

    # ---- Category C: Unverified Rejection, Unidirectional & Decoupled Unavailable Fare ----
    def test_unverified_corridor_rejected_and_unidirectional_enforced(self):
        custom_ds = copy.deepcopy(AUTO_DATASET)
        custom_ds["corridors"].append(
            {
                "route_id": "auto_oneway_nofare_test",
                "mode": "auto",
                "route_name": "One-Way Verified No-Fare Test",
                "operator": "Test Stand",
                "ordered_stop_ids": ["gariahat_stand", "park_circus_stand"],
                "bidirectional": False,
                "verification_status": "VERIFIED",
                "service_status": "ACTIVE",
                "fare_status": "unavailable",
                "fare_inr": None,
                "fare_min_inr": None,
                "fare_max_inr": None,
                "fare_source": "Unavailable in test",
                "last_verified": "2026-11-30",
            }
        )
        eng = SharedAutoRoutingEngine(custom_ds, allow_partially_verified=False)
        gariahat = _pt("Gariahat", 22.51944, 88.36515)
        park_circus = _pt("Park Circus", 22.54361, 88.36676)

        fwd = eng.discover_auto_journeys(gariahat, park_circus)
        self.assertEqual(len(fwd.direct_candidates), 1)
        cand = fwd.direct_candidates[0]
        self.assertEqual(cand["availability_confidence"], "HIGH")
        self.assertEqual(cand["corridor_verification_status"], "VERIFIED")
        self.assertEqual(cand["fare_confidence"], "UNAVAILABLE")
        self.assertEqual(cand["fare_details"]["fare_type"], "unavailable")
        self.assertIsNone(cand["fare_details"]["amount_inr"])
        self.assertEqual(cand["legs"][0]["fare_details"]["display_label"], "Fare Unavailable")

        scored, summary = JISScoringEngine.score_and_rank_journeys(fwd.direct_candidates, "Best Overall")
        self.assertEqual(len(scored), 1)
        self.assertEqual(scored[0].fare_confidence, "UNAVAILABLE")
        self.assertIn("Fare Unavailable", summary)

        rev = eng.discover_auto_journeys(park_circus, gariahat)
        self.assertEqual(len(rev.direct_candidates), 0)

    # ---- Category D: Direct Preservation & Deduplication ----
    def test_direct_auto_preserved_alongside_multimodal_and_scored(self):
        ult = self.engine.locations["bidhannagar_station"]
        kar = self.engine.locations["karunamoyee_hub"]
        raw = self.engine.find_dynamic_journeys(ult, kar)
        scored, _ = JISScoringEngine.score_and_rank_journeys(raw, "Best Overall")
        direct_autos = [o for o in scored if o.is_direct_auto]
        self.assertTrue(len(direct_autos) >= 1)
        rids = [o.route_id for o in scored]
        self.assertEqual(len(rids), len(set(rids)))

    # ---- Category F & G: Failure Handling & Map Independence ----
    def test_failure_handling_invalid_coords_identical_and_outside_bounds(self):
        with self.assertRaises(InputValidationError) as ctx_coord:
            normalize_point("bad", "Bad", 999.0, 88.36)
        self.assertEqual(ctx_coord.exception.code, "INVALID_COORDINATES")

        p1 = normalize_point("a", "A", 22.5721, 88.3905)
        p2 = normalize_point("b", "B", 22.57215, 88.39052)
        with self.assertRaises(InputValidationError) as ctx_same:
            validate_origin_destination(p1, p2)
        self.assertEqual(ctx_same.exception.code, "IDENTICAL_ORIGIN_DESTINATION")

        delhi = normalize_point("del", "Delhi", 28.6139, 77.2090)
        with self.assertRaises(InputValidationError) as ctx_bounds:
            validate_origin_destination(p1, delhi)
        self.assertEqual(ctx_bounds.exception.code, "OUTSIDE_SERVICE_AREA")

        with self.assertRaises(InputValidationError) as ctx_mode:
            normalize_allowed_modes(["helicopter"])
        self.assertEqual(ctx_mode.exception.code, "UNSUPPORTED_MODE")

        with self.assertRaises(ValueError):
            build_auto_routing_graph({"invalid": True})


    def test_unavailable_fare_remains_none_across_all_fields_and_serializers(self):
        """
        Explicitly verifies that an unavailable-fare shared-auto corridor keeps None
        across EVERY response field (raw candidate, Pydantic models, JSON dict, and all
        JIS preference sorts) and NEVER converts unavailable fare to 0.0, ₹0, or Free.
        """
        custom_ds = copy.deepcopy(AUTO_DATASET)
        custom_ds["corridors"].append(
            {
                "route_id": "auto_strict_null_fare_regression",
                "mode": "auto",
                "route_name": "Strict Null-Fare Corridor",
                "operator": "Audit Test Union",
                "ordered_stop_ids": ["gariahat_stand", "park_circus_stand"],
                "bidirectional": False,
                "verification_status": "VERIFIED",
                "service_status": "ACTIVE",
                "fare_status": "unavailable",
                "fare_inr": None,
                "fare_min_inr": None,
                "fare_max_inr": None,
                "fare_source": "Unavailable",
                "last_verified": "2026-11-30",
            }
        )
        eng = SharedAutoRoutingEngine(custom_ds, allow_partially_verified=False)
        gariahat = _pt("Gariahat", 22.51944, 88.36515)
        park_circus = _pt("Park Circus", 22.54361, 88.36676)

        res = eng.discover_auto_journeys(gariahat, park_circus)
        self.assertEqual(len(res.direct_candidates), 1)
        raw = res.direct_candidates[0]

        # 1. Raw candidate checks
        self.assertIsNone(raw["total_fare_inr"])
        self.assertIsNone(raw["fare_details"]["amount_inr"])
        self.assertIsNone(raw["fare_details"]["fare_min_inr"])
        self.assertIsNone(raw["fare_details"]["fare_max_inr"])
        self.assertEqual(raw["fare_details"]["fare_type"], "unavailable")
        self.assertEqual(raw["fare_confidence"], "UNAVAILABLE")

        raw_auto_leg = next(l for l in raw["legs"] if l["mode"] == "auto")
        self.assertIsNone(raw_auto_leg["fare_inr"])
        self.assertIsNone(raw_auto_leg["fare_details"]["amount_inr"])
        self.assertIsNone(raw_auto_leg["fare_details"]["fare_min_inr"])
        self.assertIsNone(raw_auto_leg["fare_details"]["fare_max_inr"])
        self.assertEqual(raw_auto_leg["fare_details"]["fare_type"], "unavailable")
        self.assertEqual(raw_auto_leg["fare_confidence"], "UNAVAILABLE")

        # 2. Paid companion candidate to verify all 5 JIS preference sort orders never crash on None
        paid_cand = copy.deepcopy(raw)
        paid_cand["route_id"] = "auto_paid_companion"
        paid_cand["title"] = "Shared Auto (Paid Companion)"
        paid_cand["total_fare_inr"] = 18.0
        paid_cand["fare_confidence"] = "ESTIMATED"
        paid_cand["fare_details"] = {
            "amount_inr": 18.0,
            "fare_min_inr": 15.0,
            "fare_max_inr": 20.0,
            "fare_type": "estimated",
            "fare_confidence": "ESTIMATED",
            "pricing_source": "Est.",
            "fare_conditions": "Est.",
            "last_updated": "2026-11-30",
        }

        for pref in ("Best Overall", "Fastest", "Cheapest", "Least Walking", "Fewest Transfers"):
            scored, exec_summary = JISScoringEngine.score_and_rank_journeys([raw, paid_cand], preference=pref)
            self.assertEqual(len(scored), 2, f"Route must not be suppressed under preference={pref}")
            if pref == "Cheapest":
                self.assertEqual(scored[0].route_id, "auto_paid_companion")
            unavail_opt = next(o for o in scored if o.route_id == raw["route_id"])

            # Pydantic model field assertions
            self.assertIsNone(unavail_opt.total_fare_inr)
            self.assertIsNotNone(unavail_opt.fare_details)
            self.assertIsNone(unavail_opt.fare_details.amount_inr)
            self.assertIsNone(unavail_opt.fare_details.fare_min_inr)
            self.assertIsNone(unavail_opt.fare_details.fare_max_inr)
            self.assertEqual(unavail_opt.fare_details.fare_type, "unavailable")
            self.assertEqual(unavail_opt.fare_confidence, "UNAVAILABLE")

            typed_auto_leg = next(l for l in unavail_opt.legs if l.mode == "auto")
            self.assertIsNone(typed_auto_leg.fare_inr)
            self.assertIsNotNone(typed_auto_leg.fare_details)
            self.assertIsNone(typed_auto_leg.fare_details.amount_inr)
            self.assertIsNone(typed_auto_leg.fare_details.fare_min_inr)
            self.assertIsNone(typed_auto_leg.fare_details.fare_max_inr)
            self.assertEqual(typed_auto_leg.fare_details.fare_type, "unavailable")
            self.assertEqual(typed_auto_leg.fare_confidence, "UNAVAILABLE")

            # Serialized JSON check (model_dump or dict)
            payload = unavail_opt.model_dump() if hasattr(unavail_opt, "model_dump") else unavail_opt.dict()
            self.assertIsNone(payload["total_fare_inr"])
            self.assertIsNone(payload["fare_details"]["amount_inr"])
            self.assertIsNone(payload["fare_details"]["fare_min_inr"])
            self.assertIsNone(payload["fare_details"]["fare_max_inr"])
            ser_leg = next(l for l in payload["legs"] if l["mode"] == "auto")
            self.assertIsNone(ser_leg["fare_inr"])
            self.assertIsNone(ser_leg["fare_details"]["amount_inr"])
            self.assertIsNone(ser_leg["fare_details"]["fare_min_inr"])
            self.assertIsNone(ser_leg["fare_details"]["fare_max_inr"])

            # Never ₹0 or Free in advantages/reason/summary
            self.assertNotIn("₹0", unavail_opt.recommendation_reason)
            self.assertNotIn("Free", unavail_opt.recommendation_reason)
            self.assertNotIn("Lowest fare", " ".join(unavail_opt.advantages))
            self.assertIn("Fare Unavailable", unavail_opt.recommendation_reason)

        # 3. Feasibility matrix check
        g_loc = self.engine.synthesize_dynamic_location("Gariahat", Coordinates(lat=22.51944, lng=88.36515), "South Kolkata", "g_null")
        p_loc = self.engine.synthesize_dynamic_location("Park Circus", Coordinates(lat=22.54361, lng=88.36676), "South Kolkata", "p_null")
        feas = self.engine.evaluate_mode_feasibility(g_loc, p_loc, [raw])
        auto_feas = next(f for f in feas if f.mode == "auto")
        self.assertEqual(auto_feas.fare_display, "Fare Unavailable")
        self.assertEqual(auto_feas.fare_type, "unavailable")


    def test_walking_only_keeps_zero_fare_and_graph_engine_rollup_keeps_unavailable_none(self):
        """
        Ensures legitimate walking-only journeys still have zero fare (0.0), while
        graph_engine._rollup_journey_fare_details returns None (not 0.0) for unavailable fares.
        """
        from services.graph_engine import _rollup_journey_fare_details
        from services.routing.fare_confidence import rollup_journey_fare

        walk_leg = {
            "leg_id": "walk_only_0",
            "mode": "walking",
            "line_name": "Pedestrian Access",
            "from_stop": "A",
            "to_stop": "B",
            "from_coordinates": {"lat": 22.5721, "lng": 88.3905},
            "to_coordinates": {"lat": 22.5750, "lng": 88.3905},
            "duration_minutes": 4,
            "fare_inr": 0.0,
            "fare_details": {
                "amount_inr": 0.0,
                "fare_min_inr": 0.0,
                "fare_max_inr": 0.0,
                "fare_type": "official",
                "pricing_source": "Pedestrian Access",
                "fare_conditions": "No ticket required",
                "last_updated": "2026-11-30",
            },
            "walking_meters": 320,
            "distance_meters": 320,
            "instructions": "Walk 320m.",
            "intermediate_stops": [],
            "schedule_frequency_min": 0,
            "crowd_status": "Low",
            "status_label": "VERIFIED",
        }
        tot_walk_fare, walk_fd, walk_conf = rollup_journey_fare([walk_leg])
        self.assertEqual(tot_walk_fare, 0.0)
        self.assertEqual(walk_fd["amount_inr"], 0.0)
        self.assertEqual(walk_fd["fare_min_inr"], 0.0)
        self.assertEqual(walk_fd["fare_max_inr"], 0.0)
        self.assertEqual(walk_conf, "VERIFIED")

        ge_walk_fd = _rollup_journey_fare_details([walk_leg])
        self.assertEqual(ge_walk_fd["amount_inr"], 0.0)
        self.assertEqual(ge_walk_fd["fare_min_inr"], 0.0)
        self.assertEqual(ge_walk_fd["fare_max_inr"], 0.0)
        self.assertEqual(ge_walk_fd["fare_type"], "official")

        unavail_leg = {
            **walk_leg,
            "leg_id": "auto_unavail_0",
            "mode": "auto",
            "line_name": "Unavailable Fare Auto",
            "fare_inr": None,
            "fare_details": {
                "amount_inr": None,
                "fare_min_inr": None,
                "fare_max_inr": None,
                "fare_type": "unavailable",
                "pricing_source": "Fare Unavailable",
                "fare_conditions": "Confirm at stand",
                "last_updated": "2026-11-30",
            },
        }
        ge_unavail_fd = _rollup_journey_fare_details([walk_leg, unavail_leg])
        self.assertEqual(ge_unavail_fd["fare_type"], "unavailable")
        self.assertIsNone(ge_unavail_fd["amount_inr"])
        self.assertIsNone(ge_unavail_fd["fare_min_inr"])
        self.assertIsNone(ge_unavail_fd["fare_max_inr"])


    def test_non_auto_unavailable_fare_fallback_paths_preserve_none(self):
        """
        Verifies that unavailable fares on non-auto modes (metro/bus/taxi/unknown) via
        build_leg_fare_details, _finalize_candidate, and JISScoringEngine preserve None
        across every fare field and never fabricate 0.0, 10.0, or 30.0.
        """
        from services.graph_engine import build_leg_fare_details, _make_walk_leg

        unknown_fd = build_leg_fare_details("unmapped_mode", 3.5)
        self.assertEqual(unknown_fd["fare_type"], "unavailable")
        self.assertIsNone(unknown_fd["amount_inr"])
        self.assertIsNone(unknown_fd["fare_min_inr"])
        self.assertIsNone(unknown_fd["fare_max_inr"])

        for mode in ("metro", "bus", "taxi"):
            walk_lg = _make_walk_leg(0, "Origin", "Stop A", Coordinates(lat=22.5721, lng=88.3905), Coordinates(lat=22.5730, lng=88.3905), 100, 2, "Walk 100m.")
            mode_lg = {
                "leg_id": f"{mode}_unavail_0",
                "mode": mode,
                "line_name": f"Test {mode.upper()}",
                "from_stop": "Stop A",
                "to_stop": "Stop B",
                "from_coordinates": {"lat": 22.5730, "lng": 88.3905},
                "to_coordinates": {"lat": 22.5858, "lng": 88.42202},
                "duration_minutes": 15,
                "fare_inr": None,
                "fare_details": unknown_fd,
                "walking_meters": 0,
                "distance_meters": 3500,
                "instructions": f"Take {mode}.",
                "intermediate_stops": [],
                "schedule_frequency_min": 5,
                "crowd_status": "Moderate",
                "status_label": "UNAVAILABLE",
                "fare_confidence": "UNAVAILABLE",
            }
            cand = self.engine._finalize_candidate(
                route_id=f"test_{mode}_unavail",
                title=f"{mode.upper()} Unavailable",
                corridor_type="Test",
                legs=[walk_lg, mode_lg],
                unverified=False,
                summary="Test unavailable fare",
            )
            self.assertIsNone(cand["total_fare_inr"])
            self.assertIsNone(cand["fare_details"]["amount_inr"])
            self.assertIsNone(cand["fare_details"]["fare_min_inr"])
            self.assertIsNone(cand["fare_details"]["fare_max_inr"])

            scored, _ = JISScoringEngine.score_and_rank_journeys([cand], "Best Overall")
            payload = scored[0].model_dump() if hasattr(scored[0], "model_dump") else scored[0].dict()
            self.assertIsNone(payload["total_fare_inr"])
            self.assertIsNone(payload["fare_details"]["amount_inr"])
            self.assertIsNone(payload["fare_details"]["fare_min_inr"])
            self.assertIsNone(payload["fare_details"]["fare_max_inr"])
            ser_leg = next(l for l in payload["legs"] if l["mode"] == mode)
            self.assertIsNone(ser_leg["fare_inr"])
            self.assertIsNone(ser_leg["fare_details"]["amount_inr"])
            self.assertIsNone(ser_leg["fare_details"]["fare_min_inr"])
            self.assertIsNone(ser_leg["fare_details"]["fare_max_inr"])


if __name__ == "__main__":
    unittest.main()
