"""
KOLKATA ONE - FastAPI Backend Application.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from models.schemas import (
    Location,
    PlanJourneyRequest,
    PlanJourneyResponse,
    MobilityInsightsResponse
)
from data.locations import get_all_locations, get_location_by_id, search_locations, LOCATIONS_DB
from data.network import TRANSIT_LINES, WALKING_LINKS
from services.graph_engine import MultimodalGraphEngine
from services.jis_scorer import JISScoringEngine
from services.mobility_insights import get_city_mobility_insights

app = FastAPI(
    title="KOLKATA ONE API",
    description="Multimodal Urban Mobility Intelligence Platform for Kolkata. Team AKYA.",
    version="1.0.0"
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
    """Searches supported Kolkata locations."""
    return search_locations(q)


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
    Discovers surrounding stops, generates multimodal route alternatives,
    evaluates Journey Intelligence Score (JIS), and produces explainable recommendations.
    """
    if req.origin_id == req.destination_id:
        raise HTTPException(
            status_code=400,
            detail="Origin and Destination cannot be the same location."
        )

    try:
        origin_loc = get_location_by_id(req.origin_id)
        dest_loc = get_location_by_id(req.destination_id)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))

    # 1. Discover surrounding feeder stops for origin & destination
    origin_feeders = graph_engine.get_surrounding_stops(req.origin_id)
    dest_feeders = graph_engine.get_surrounding_stops(req.destination_id)

    # 2. Generate multimodal connected candidate routes
    raw_routes = graph_engine.find_journeys(req.origin_id, req.destination_id)

    if not raw_routes:
        raise HTTPException(
            status_code=404,
            detail="No connected multimodal route could be constructed for this pair."
        )

    # 3. Score, rank, and explain with JIS Engine
    scored_options, exec_summary = JISScoringEngine.score_and_rank_journeys(
        raw_journeys=raw_routes,
        preference=req.preference
    )

    recommended_id = scored_options[0].route_id if scored_options else ""

    return PlanJourneyResponse(
        origin=origin_loc,
        destination=dest_loc,
        preference_applied=req.preference,
        total_options_found=len(scored_options),
        recommended_route_id=recommended_id,
        executive_explanation=exec_summary,
        options=scored_options,
        nearby_origin_feeder=origin_feeders,
        nearby_destination_feeder=dest_feeders,
        timestamp=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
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
