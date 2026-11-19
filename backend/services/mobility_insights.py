"""
Mobility Gap Intelligence Engine for KOLKATA ONE.
Aggregated city-level urban transit analytics, bottleneck identification, and feeder diagnostics.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import List, Dict, Any
from models.schemas import MobilityInsightsResponse, CorridorMetric


def get_city_mobility_insights() -> MobilityInsightsResponse:
    corridor_metrics: List[CorridorMetric] = [
        CorridorMetric(
            corridor_name="Howrah Station ↔ Salt Lake Sector V (Demonstration Corridor)",
            origin_zone="Howrah",
            destination_zone="Salt Lake",
            daily_commuters_est=185000,
            avg_travel_time_min=34,
            avg_transfers=0.4,
            bottleneck_score=42,  # Drastically reduced by Green Line Metro river crossing!
            primary_challenge="Last-mile dispersal from Sector V & Karunamoyee metro concourse into inner tech parks.",
            recommended_intervention="Deploy high-frequency electric feeder shuttle loops between Sector V Metro Gate 2, College More, and SDF/DLF."
        ),
        CorridorMetric(
            corridor_name="Sealdah Hub ↔ Salt Lake Sector V",
            origin_zone="Central Kolkata",
            destination_zone="Salt Lake",
            daily_commuters_est=240000,
            avg_travel_time_min=22,
            avg_transfers=0.2,
            bottleneck_score=38,
            primary_challenge="Suburban train arrival bursts creating peak platform congestion at Sealdah Metro interchange.",
            recommended_intervention="Dynamic automated fare gate reversal at Sealdah East Concourse during 08:30-10:00 AM."
        ),
        CorridorMetric(
            corridor_name="Ultadanga / Bidhannagar Rd ↔ Sector V IT Corridor",
            origin_zone="North-East Kolkata",
            destination_zone="Salt Lake",
            daily_commuters_est=115000,
            avg_travel_time_min=28,
            avg_transfers=1.2,
            bottleneck_score=78,
            primary_challenge="Shared auto queue overflow at Hudco More blocking road carriage-way and causing 15-min queue times.",
            recommended_intervention="Introduce dedicated high-capacity feeder AC mini-bus loop directly from Bidhannagar Station Platform 1."
        ),
        CorridorMetric(
            corridor_name="Dum Dum / North Kolkata ↔ Central Kolkata / Esplanade",
            origin_zone="North Kolkata",
            destination_zone="Central Kolkata",
            daily_commuters_est=290000,
            avg_travel_time_min=32,
            avg_transfers=0.1,
            bottleneck_score=64,
            primary_challenge="High load factor (over 140% capacity) on Blue Line trains during morning peak hours.",
            recommended_intervention="Short-loop train turnarounds between Dum Dum and Tollygunge at 3-minute peak headways."
        ),
        CorridorMetric(
            corridor_name="Howrah Riverfront ↔ Central Business District (BBD Bagh)",
            origin_zone="Riverfront",
            destination_zone="Central Kolkata",
            daily_commuters_est=95000,
            avg_travel_time_min=18,
            avg_transfers=0.8,
            bottleneck_score=52,
            primary_challenge="Underutilization of river waterways outside peak rush; pedestrian connectivity friction from Fairlie Ghat.",
            recommended_intervention="Integrated smart ticketing linking Hooghly Ferry token with Kolkata Metro One-Card & sheltered walkways."
        )
    ]

    hourly_demand = [
        {"hour": "06:00", "ridership_index": 22, "congestion_pct": 15, "active_fleet_pct": 50},
        {"hour": "07:00", "ridership_index": 48, "congestion_pct": 35, "active_fleet_pct": 75},
        {"hour": "08:00", "ridership_index": 82, "congestion_pct": 68, "active_fleet_pct": 95},
        {"hour": "09:00", "ridership_index": 98, "congestion_pct": 89, "active_fleet_pct": 100},
        {"hour": "10:00", "ridership_index": 94, "congestion_pct": 84, "active_fleet_pct": 100},
        {"hour": "11:00", "ridership_index": 68, "congestion_pct": 55, "active_fleet_pct": 85},
        {"hour": "12:00", "ridership_index": 52, "congestion_pct": 42, "active_fleet_pct": 75},
        {"hour": "13:00", "ridership_index": 46, "congestion_pct": 38, "active_fleet_pct": 70},
        {"hour": "14:00", "ridership_index": 44, "congestion_pct": 36, "active_fleet_pct": 70},
        {"hour": "15:00", "ridership_index": 54, "congestion_pct": 45, "active_fleet_pct": 80},
        {"hour": "16:00", "ridership_index": 72, "congestion_pct": 60, "active_fleet_pct": 90},
        {"hour": "17:00", "ridership_index": 92, "congestion_pct": 82, "active_fleet_pct": 100},
        {"hour": "18:00", "ridership_index": 99, "congestion_pct": 92, "active_fleet_pct": 100},
        {"hour": "19:00", "ridership_index": 88, "congestion_pct": 79, "active_fleet_pct": 95},
        {"hour": "20:00", "ridership_index": 62, "congestion_pct": 50, "active_fleet_pct": 80},
        {"hour": "21:00", "ridership_index": 38, "congestion_pct": 30, "active_fleet_pct": 60},
        {"hour": "22:00", "ridership_index": 20, "congestion_pct": 18, "active_fleet_pct": 40}
    ]

    modal_share = [
        {"mode": "Metro Rail (Green & Blue)", "share_pct": 44, "growth_yoy": "+28%", "fill": "#16B8A6"},
        {"mode": "Public & Private Buses", "share_pct": 26, "growth_yoy": "-6%", "fill": "#FFAA45"},
        {"mode": "Suburban Trains (ER/SER)", "share_pct": 18, "growth_yoy": "+4%", "fill": "#102A43"},
        {"mode": "Feeder Autos & Totos", "share_pct": 8, "growth_yoy": "+12%", "fill": "#16A36A"},
        {"mode": "Hooghly River Ferries", "share_pct": 3, "growth_yoy": "+2%", "fill": "#0284C7"},
        {"mode": "Historic Trams & Others", "share_pct": 1, "growth_yoy": "0%", "fill": "#9333EA"}
    ]

    transfer_friction_data = [
        {"corridor": "Howrah - Salt Lake Direct", "avg_transfers": 0.0, "avg_wait_min": 4, "friction_score": 12},
        {"corridor": "Ferry + Mahakaran Metro", "avg_transfers": 1.0, "avg_wait_min": 7, "friction_score": 28},
        {"corridor": "Sealdah Rail + Shared Auto", "avg_transfers": 1.0, "avg_wait_min": 11, "friction_score": 46},
        {"corridor": "Surface Road Bus Direct", "avg_transfers": 0.0, "avg_wait_min": 14, "friction_score": 58},
        {"corridor": "Multi-corridor Tram + Metro", "avg_transfers": 2.0, "avg_wait_min": 16, "friction_score": 68}
    ]

    identified_gaps = [
        {
            "id": "gap_1",
            "severity": "CRITICAL",
            "zone": "Salt Lake Sector V & Karunamoyee",
            "title": "Last-Mile Dispersal Deficit",
            "metric": "850m average unshaded walking from Metro Gate 2 to tech SEZ offices.",
            "impact": "Causes localized illegal auto hailing and road curb congestion during 09:00 - 10:30 AM.",
            "solution": "Designate dedicated E-Rickshaw (Toto) priority lanes and introduce synchronized campus feeder loop."
        },
        {
            "id": "gap_2",
            "severity": "MODERATE",
            "zone": "Fairlie Place & BBD Bagh Riverfront",
            "title": "Waterway-to-Metro Intermodal Transfer Gap",
            "metric": "350m transfer gap between Fairlie Ghat pier and Mahakaran Metro Gate 1.",
            "impact": "Ferry commuters face uneven footpaths and open traffic crossing along Strand Road.",
            "solution": "Construct an all-weather covered pedestrian skywalk or underground concourse linking the ferry jetty directly to Mahakaran Metro concourse."
        },
        {
            "id": "gap_3",
            "severity": "HIGH",
            "zone": "Bidhannagar Road & Ultadanga Hudco",
            "title": "Suburban Rail Feeder Chokepoint",
            "metric": "Over 45,000 daily commuters transfer between suburban EMU trains and road autos at one single junction.",
            "impact": "Severe bottleneck spillover into VIP Road entrance and 12-18 minute auto boarding queues.",
            "solution": "Establish an organized multi-bay feeder bus terminal on the eastern canal bank with electronic queuing."
        }
    ]

    return MobilityInsightsResponse(
        summary="Citywide urban mobility diagnostics across major Kolkata transit corridors. Aggregated from demonstration models to highlight multimodal efficiency, bottleneck nodes, and intermodal integration opportunities.",
        total_monitored_corridors=len(corridor_metrics),
        busiest_peak_hours="08:30 AM - 10:30 AM & 05:30 PM - 07:30 PM",
        corridor_metrics=corridor_metrics,
        hourly_demand_trend=hourly_demand,
        modal_share=modal_share,
        transfer_friction_data=transfer_friction_data,
        identified_gaps=identified_gaps,
        disclaimer="Note: Visualized figures are based on curated demonstration models and simulated passenger demand datasets for ideathon evaluation. Data clearly delineates verified transit infrastructure from simulated demand estimates."
    )
