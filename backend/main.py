"""
KOLKATA ONE - FastAPI Backend Application.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
import json
import urllib.parse
import urllib.request
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from models.schemas import (
    Location,
    Coordinates,
    PlanJourneyRequest,
    PlanJourneyResponse,
    MobilityInsightsResponse
)
from data.locations import get_all_locations, get_location_by_id, search_locations, LOCATIONS_DB
from data.network import TRANSIT_LINES, WALKING_LINKS
from services.graph_engine import (
    MultimodalGraphEngine,
    haversine_meters,
    is_within_kolkata_bounds,
    KOLKATA_BOUNDS,
)
from services.jis_scorer import JISScoringEngine
from services.mobility_insights import get_city_mobility_insights

app = FastAPI(
    title="KOLKATA ONE API",
    description="Multimodal Urban Mobility Intelligence Platform for Kolkata. Team AKYA.",
    version="1.2.0"
)

# CORS setup for seamless React integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize engines
graph_engine = MultimodalGraphEngine()


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "KOLKATA ONE Transit Intelligence Platform",
        "team": "AKYA",
        "tagline": "ONE CITY. CONNECTED MOVEMENT.",
        "active_locations_count": len(LOCATIONS_DB),
        "engine_version": "1.2.0",
        "dataset_version": graph_engine.auto_engine.graph.dataset_version,
        "dynamic_geocoding_enabled": True,
        "timestamp": datetime.now().isoformat()
    }


@app.get("/api/locations", response_model=List[Location])
def list_locations(zone: Optional[str] = None):
    """Returns supported Kolkata locations with verified coordinates and surrounding stops."""
    locations = get_all_locations()
    if zone:
        locations = [l for l in locations if l.zone.lower() == zone.lower()]
    return locations


@app.get("/api/locations/search", response_model=List[Location])
def search_locations_endpoint(q: str = Query("", description="Search by name, landmark, mode or zone")):
    """Searches supported Kolkata verified hub locations."""
    return search_locations(q)


@app.get("/api/geocode/search")
def dynamic_geocode_search(q: str = Query(..., min_length=2), limit: int = Query(8, ge=1, le=15)):
    """
    Hybrid location search combining Kolkata One verified hubs with OpenStreetMap Photon geocoding.
    Supports any arbitrary neighbourhood, street, landmark, city, or address.
    """
    results: List[Dict[str, Any]] = []
    local_matches = search_locations(q)
    for loc in local_matches[:4]:
        results.append({
            "id": loc.id,
            "name": loc.name,
            "subtitle": f"{loc.zone} • Verified Transit Hub",
            "coordinates": {"lat": loc.coordinates.lat, "lng": loc.coordinates.lng},
            "zone": loc.zone,
            "source": "verified_hub",
            "available_modes": loc.available_modes,
        })

    # Query Photon OSM Geocoder (no key required, strictly bounded to Kolkata Metropolitan Service Area)
    try:
        bbox = f"{KOLKATA_BOUNDS['min_lng']},{KOLKATA_BOUNDS['min_lat']},{KOLKATA_BOUNDS['max_lng']},{KOLKATA_BOUNDS['max_lat']}"
        url = (
            f"https://photon.komoot.io/api/?q={urllib.parse.quote(q)}"
            f"&lat=22.5726&lon=88.3639&bbox={bbox}&limit={limit}&lang=en"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "KolkataOne/2.0"})
        with urllib.request.urlopen(req, timeout=5.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            for feat in data.get("features", []):
                props = feat.get("properties", {})
                coords = feat.get("geometry", {}).get("coordinates", [])
                if len(coords) < 2:
                    continue
                lng, lat = float(coords[0]), float(coords[1])
                if not is_within_kolkata_bounds(Coordinates(lat=lat, lng=lng)):
                    continue
                name = props.get("name") or props.get("street") or props.get("city") or q
                parts = [
                    props.get("street"),
                    props.get("district") or props.get("locality") or props.get("suburb"),
                    props.get("city") or props.get("town") or props.get("county"),
                    props.get("state"),
                    props.get("country"),
                ]
                subtitle = ", ".join(dict.fromkeys(p for p in parts if p and p != name))
                results.append({
                    "id": f"osm_{props.get('osm_id', f'{lat:.4f}_{lng:.4f}')}",
                    "name": name,
                    "subtitle": subtitle or f"{lat:.4f}, {lng:.4f}",
                    "coordinates": {"lat": lat, "lng": lng},
                    "zone": props.get("district") or props.get("city") or props.get("state") or "Custom",
                    "source": "geocoded",
                    "available_modes": [],
                })
    except Exception:
        # Gracefully return verified hub matches if external geocoder is offline
        pass

    return results[:limit]


@app.get("/api/geocode/reverse")
def reverse_geocode(lat: float = Query(...), lng: float = Query(...)):
    """Reverse geocodes map-picked or GPS coordinates via Photon OSM."""
    try:
        url = f"https://photon.komoot.io/reverse?lat={lat}&lon={lng}"
        req = urllib.request.Request(url, headers={"User-Agent": "KolkataOne/2.0"})
        with urllib.request.urlopen(req, timeout=5.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            features = data.get("features", [])
            if features:
                props = features[0].get("properties", {})
                name = props.get("name") or props.get("street") or props.get("district") or props.get("city")
                area = props.get("district") or props.get("city") or props.get("state") or "Custom Point"
                if name:
                    return {
                        "name": name,
                        "subtitle": f"{area} ({lat:.4f}, {lng:.4f})",
                        "coordinates": {"lat": lat, "lng": lng},
                        "zone": area,
                    }
    except Exception:
        pass

    return {
        "name": f"Pinned Location ({lat:.4f}, {lng:.4f})",
        "subtitle": f"Coordinates: {lat:.4f}, {lng:.4f}",
        "coordinates": {"lat": lat, "lng": lng},
        "zone": "Custom Pin",
    }


@app.get("/api/locations/{location_id}", response_model=Location)
def get_location_details(location_id: str):
    """Retrieves detailed profile, surrounding stops, and accessibility for a specific location."""
    try:
        return get_location_by_id(location_id)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Location '{location_id}' not found.")


@app.post("/api/journeys/plan", response_model=PlanJourneyResponse)
def plan_journey(req: PlanJourneyRequest):
    """
    Multimodal Journey Planning Engine.
    Supports both verified hub IDs and arbitrary dynamic coordinates.
    Discovers surrounding stops, generates multimodal route alternatives,
    evaluates Journey Intelligence Score (JIS), and produces explainable recommendations.
    """
    origin_loc: Optional[Location] = None
    dest_loc: Optional[Location] = None

    # Resolve origin
    if req.origin:
        if req.origin.id and req.origin.id in LOCATIONS_DB:
            origin_loc = LOCATIONS_DB[req.origin.id]
        else:
            origin_loc = graph_engine.synthesize_dynamic_location(
                name=req.origin.name,
                coords=req.origin.coordinates,
                zone=req.origin.zone or "Custom",
                loc_id=req.origin.id,
                source=req.origin.source,
            )
    elif req.origin_id:
        try:
            origin_loc = get_location_by_id(req.origin_id)
        except KeyError as e:
            raise HTTPException(status_code=404, detail=str(e))
    else:
        raise HTTPException(status_code=400, detail="Origin location or coordinates must be provided.")

    # Resolve destination
    if req.destination:
        if req.destination.id and req.destination.id in LOCATIONS_DB:
            dest_loc = LOCATIONS_DB[req.destination.id]
        else:
            dest_loc = graph_engine.synthesize_dynamic_location(
                name=req.destination.name,
                coords=req.destination.coordinates,
                zone=req.destination.zone or "Custom",
                loc_id=req.destination.id,
                source=req.destination.source,
            )
    elif req.destination_id:
        try:
            dest_loc = get_location_by_id(req.destination_id)
        except KeyError as e:
            raise HTTPException(status_code=404, detail=str(e))
    else:
        raise HTTPException(status_code=400, detail="Destination location or coordinates must be provided.")

    if not is_within_kolkata_bounds(origin_loc.coordinates) or not is_within_kolkata_bounds(dest_loc.coordinates):
        raise HTTPException(
            status_code=400,
            detail="Kolkata One serves Kolkata & Howrah metropolitan area only. Selected coordinates are outside the Kolkata service area."
        )

    if origin_loc.id == dest_loc.id or haversine_meters(origin_loc.coordinates, dest_loc.coordinates) < 40:
        raise HTTPException(
            status_code=400,
            detail="Origin and Destination are identical or less than 40 meters apart."
        )

    # 1. Discover surrounding feeder stops dynamically or from verified DB
    origin_feeders = (
        graph_engine.get_surrounding_stops(origin_loc.id)
        if origin_loc.id in LOCATIONS_DB
        else graph_engine.build_surrounding_from_coords(origin_loc.coordinates)
    )
    dest_feeders = (
        graph_engine.get_surrounding_stops(dest_loc.id)
        if dest_loc.id in LOCATIONS_DB
        else graph_engine.build_surrounding_from_coords(dest_loc.coordinates)
    )

    # 2. Generate multimodal connected candidate routes & full 8-mode feasibility matrix
    all_raw_routes = graph_engine.find_dynamic_journeys(
        origin_loc=origin_loc,
        dest_loc=dest_loc,
        allowed_modes=None,
        max_stand_walk_m=float(req.max_walk_m or 950),
    )
    feasibility = graph_engine.evaluate_mode_feasibility(origin_loc, dest_loc, all_raw_routes)

    raw_routes = all_raw_routes
    if req.allowed_modes:
        allowed_set = {m.lower() for m in req.allowed_modes}
        raw_routes = [
            c for c in all_raw_routes
            if any(m in allowed_set for m in c["primary_modes"])
        ]

    if not raw_routes:
        raise HTTPException(
            status_code=404,
            detail="Route information currently unavailable. No verified route found for the selected transport mode(s) between these Kolkata locations."
        )

    # 3. Score, rank, and explain with JIS Engine
    scored_options, exec_summary = JISScoringEngine.score_and_rank_journeys(
        raw_journeys=raw_routes,
        preference=req.preference
    )

    recommended_id = scored_options[0].route_id if scored_options else ""

    return PlanJourneyResponse(
        engine_version="1.2.0",
        dataset_version=graph_engine.auto_engine.graph.dataset_version,
        origin=origin_loc,
        destination=dest_loc,
        preference_applied=req.preference,
        total_options_found=len(scored_options),
        recommended_route_id=recommended_id,
        executive_explanation=exec_summary,
        options=scored_options,
        mode_feasibility=feasibility,
        diagnostics=list(graph_engine.last_auto_diagnostics),
        nearby_origin_feeder=origin_feeders,
        nearby_destination_feeder=dest_feeders,
        timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )


@app.post("/api/v1.2/journeys/plan", response_model=PlanJourneyResponse)
def plan_journey_v120(req: PlanJourneyRequest):
    """
    v1.2.0 structured journey planning endpoint: returns 200 OK with empty options[]
    and structured coverage diagnostics when no routes match the requested mode filter.
    """
    try:
        return plan_journey(req)
    except HTTPException as exc:
        if exc.status_code != 404:
            raise
        origin_loc = (
            LOCATIONS_DB[req.origin.id]
            if (req.origin and req.origin.id in LOCATIONS_DB)
            else (
                graph_engine.synthesize_dynamic_location(req.origin.name, req.origin.coordinates, req.origin.zone or "Custom", req.origin.id, req.origin.source)
                if req.origin
                else get_location_by_id(req.origin_id or "")
            )
        )
        dest_loc = (
            LOCATIONS_DB[req.destination.id]
            if (req.destination and req.destination.id in LOCATIONS_DB)
            else (
                graph_engine.synthesize_dynamic_location(req.destination.name, req.destination.coordinates, req.destination.zone or "Custom", req.destination.id, req.destination.source)
                if req.destination
                else get_location_by_id(req.destination_id or "")
            )
        )
        all_raw_routes = graph_engine.find_dynamic_journeys(
            origin_loc=origin_loc, dest_loc=dest_loc, allowed_modes=None, max_stand_walk_m=float(req.max_walk_m or 950)
        )
        feasibility = graph_engine.evaluate_mode_feasibility(origin_loc, dest_loc, all_raw_routes)
        return PlanJourneyResponse(
            engine_version="1.2.0",
            dataset_version=graph_engine.auto_engine.graph.dataset_version,
            origin=origin_loc,
            destination=dest_loc,
            preference_applied=req.preference,
            total_options_found=0,
            recommended_route_id="",
            executive_explanation=str(exc.detail),
            options=[],
            mode_feasibility=feasibility,
            diagnostics=list(graph_engine.last_auto_diagnostics),
            nearby_origin_feeder=graph_engine.build_surrounding_from_coords(origin_loc.coordinates),
            nearby_destination_feeder=graph_engine.build_surrounding_from_coords(dest_loc.coordinates),
            timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        )


@app.get("/api/mobility-insights", response_model=MobilityInsightsResponse)
def get_mobility_insights():
    """Aggregated city-level urban mobility analytics, bottleneck detection, and transit gap diagnostics."""
    return get_city_mobility_insights()


@app.get("/api/network-graph")
def get_network_graph():
    """Returns the full transit network topology for map visualization."""
    return {
        "locations": get_all_locations(),
        "lines": TRANSIT_LINES,
        "walking_links": WALKING_LINKS
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
