"""
Multimodal transport network connections and lines for KOLKATA ONE.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import List, Dict, Any

# Pre-defined operational transit lines in Kolkata
TRANSIT_LINES: Dict[str, Dict[str, Any]] = {
    "green_line_metro": {
        "id": "green_line_metro",
        "name": "Green Line Metro (East-West Underwater Corridor)",
        "mode": "metro",
        "operator": "Kolkata Metro Rail Corporation (KMRC)",
        "fare_type": "distance_slab",
        "base_fare": 5.0,
        "max_fare": 20.0,
        "frequency_peak_min": 8,
        "frequency_offpeak_min": 12,
        "first_train": "06:55",
        "last_train": "21:40",
        "is_underwater": True,
        "stops": [
            "howrah_maidan",
            "howrah_station",
            "mahakaran_metro",
            "esplanade_hub",
            "sealdah_station",
            "phoolbagan_metro",
            "salt_lake_stadium_metro",
            "city_centre_salt_lake",
            "karunamoyee_hub",
            "sector_v_metro"
        ],
        "travel_times_between_stops_min": {
            ("howrah_maidan", "howrah_station"): 3,
            ("howrah_station", "mahakaran_metro"): 3,  # Underwater river tunnel
            ("mahakaran_metro", "esplanade_hub"): 3,
            ("esplanade_hub", "sealdah_station"): 4,
            ("sealdah_station", "phoolbagan_metro"): 4,
            ("phoolbagan_metro", "salt_lake_stadium_metro"): 3,
            ("salt_lake_stadium_metro", "city_centre_salt_lake"): 3,
            ("city_centre_salt_lake", "karunamoyee_hub"): 2,
            ("karunamoyee_hub", "sector_v_metro"): 2
        }
    },

    "blue_line_metro": {
        "id": "blue_line_metro",
        "name": "Blue Line Metro (North-South Heritage Line)",
        "mode": "metro",
        "operator": "Metro Railway Kolkata",
        "fare_type": "distance_slab",
        "base_fare": 5.0,
        "max_fare": 25.0,
        "frequency_peak_min": 5,
        "frequency_offpeak_min": 8,
        "stops": [
            "dum_dum_station",
            "college_street",
            "esplanade_hub",
            "park_street_hub"
        ],
        "travel_times_between_stops_min": {
            ("dum_dum_station", "college_street"): 12,
            ("college_street", "esplanade_hub"): 4,
            ("esplanade_hub", "park_street_hub"): 2
        }
    },

    "ferry_hooghly_cross": {
        "id": "ferry_hooghly_cross",
        "name": "Hooghly River Passenger Ferry Service",
        "mode": "ferry",
        "operator": "West Bengal Transport Infrastructure Dev Corp (WBTIDC)",
        "flat_fare": 6.0,
        "frequency_min": 10,
        "stops": ["howrah_ghat", "fairlie_ghat", "babu_ghat"],
        "travel_times_between_stops_min": {
            ("howrah_ghat", "fairlie_ghat"): 5,
            ("howrah_ghat", "babu_ghat"): 8,
            ("fairlie_ghat", "babu_ghat"): 6
        }
    },

    "bus_s12_express": {
        "id": "bus_s12_express",
        "name": "Route S-12 WBTC Direct City Bus",
        "mode": "bus",
        "operator": "West Bengal Transport Corporation (WBTC)",
        "fare": 15.0,
        "frequency_min": 10,
        "stops": [
            "howrah_station",
            "esplanade_hub",
            "sealdah_station",
            "phoolbagan_metro",
            "bidhannagar_station",
            "karunamoyee_hub",
            "college_more_sector_v",
            "sector_v_metro"
        ],
        "travel_times_between_stops_min": {
            ("howrah_station", "esplanade_hub"): 18,
            ("esplanade_hub", "sealdah_station"): 12,
            ("sealdah_station", "phoolbagan_metro"): 14,
            ("phoolbagan_metro", "bidhannagar_station"): 10,
            ("bidhannagar_station", "karunamoyee_hub"): 12,
            ("karunamoyee_hub", "college_more_sector_v"): 6,
            ("college_more_sector_v", "sector_v_metro"): 3
        }
    },

    "bus_v1_ac": {
        "id": "bus_v1_ac",
        "name": "Route V-1 Premium AC Express Bus",
        "mode": "bus",
        "operator": "WBTC AC Volvo Fleet",
        "fare": 35.0,
        "frequency_min": 15,
        "stops": [
            "howrah_station",
            "mahakaran_metro",
            "bidhannagar_station",
            "karunamoyee_hub",
            "sector_v_metro"
        ],
        "travel_times_between_stops_min": {
            ("howrah_station", "mahakaran_metro"): 12,
            ("mahakaran_metro", "bidhannagar_station"): 24,
            ("bidhannagar_station", "karunamoyee_hub"): 8,
            ("karunamoyee_hub", "sector_v_metro"): 4
        }
    },

    "suburban_rail_eastern": {
        "id": "suburban_rail_eastern",
        "name": "Eastern Railway Suburban EMU",
        "mode": "train",
        "operator": "Eastern Railway (ER)",
        "fare": 5.0,
        "frequency_min": 8,
        "stops": [
            "sealdah_station",
            "bidhannagar_station",
            "dum_dum_station"
        ],
        "travel_times_between_stops_min": {
            ("sealdah_station", "bidhannagar_station"): 5,
            ("bidhannagar_station", "dum_dum_station"): 6
        }
    },

    "heritage_tram_24": {
        "id": "heritage_tram_24",
        "name": "Route 24/25 Heritage Electric Tram",
        "mode": "tram",
        "operator": "Calcutta Tramways Company (CTC/WBTC)",
        "fare": 7.0,
        "frequency_min": 25,
        "stops": [
            "esplanade_hub",
            "college_street"
        ],
        "travel_times_between_stops_min": {
            ("esplanade_hub", "college_street"): 18
        }
    },

    "feeder_auto_ultadanga_sector_v": {
        "id": "feeder_auto_ultadanga_sector_v",
        "name": "Ultadanga - Sector V Shared Auto Feeder",
        "mode": "auto",
        "operator": "Salt Lake Auto Operators Union",
        "fare": 20.0,
        "frequency_min": 2,
        "stops": [
            "bidhannagar_station",
            "karunamoyee_hub",
            "college_more_sector_v",
            "sector_v_metro"
        ],
        "travel_times_between_stops_min": {
            ("bidhannagar_station", "karunamoyee_hub"): 8,
            ("karunamoyee_hub", "college_more_sector_v"): 4,
            ("college_more_sector_v", "sector_v_metro"): 2
        }
    }
}

# Walking and Feeder Cross-Links between nearby hubs
WALKING_LINKS: List[Dict[str, Any]] = [
    {
        "from": "howrah_station",
        "to": "howrah_ghat",
        "distance_meters": 280,
        "duration_min": 4,
        "fare": 0.0,
        "instruction": "Walk via riverfront pedestrian walkway from Exit Gate 3."
    },
    {
        "from": "fairlie_ghat",
        "to": "mahakaran_metro",
        "distance_meters": 350,
        "duration_min": 5,
        "fare": 0.0,
        "instruction": "Walk along Strand Road / Brabourne Road corner into Mahakaran Metro Gate 1."
    },
    {
        "from": "babu_ghat",
        "to": "esplanade_hub",
        "distance_meters": 1100,
        "duration_min": 14,
        "fare": 0.0,
        "instruction": "Pedestrian crossing through Curzon Park to Esplanade Metro Concourse."
    },
    {
        "from": "sector_v_metro",
        "to": "college_more_sector_v",
        "distance_meters": 450,
        "duration_min": 6,
        "fare": 0.0,
        "instruction": "Walk south along Ring Road footpath past RDB Boulevard to College More."
    },
    {
        "from": "college_street",
        "to": "sealdah_station",
        "distance_meters": 800,
        "duration_min": 11,
        "fare": 0.0,
        "instruction": "Walk east along BB Ganguly Street to Sealdah Flyover."
    },
    {
        "from": "howrah_maidan",
        "to": "howrah_station",
        "distance_meters": 1600,
        "duration_min": 20,
        "fare": 0.0,
        "instruction": "Pedestrian walk along GT Road / Howrah Station approach."
    }
]
