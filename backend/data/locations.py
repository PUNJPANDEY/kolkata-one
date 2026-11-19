"""
KOLKATA ONE - Comprehensive Location Dataset.
Real verified Kolkata transit coordinates, feeder hubs, and accessibility information.
TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.
"""
from typing import Dict, List
from models.schemas import Location, Coordinates, SurroundingStop, AccessibilityInfo

LOCATIONS_DB: Dict[str, Location] = {
    "howrah_station": Location(
        id="howrah_station",
        name="Howrah Railway Station",
        category="railway_terminal",
        coordinates=Coordinates(lat=22.5830, lng=88.3426),
        zone="Howrah",
        description="India's busiest railway complex, terminus for Eastern & South Eastern Railways with integrated underwater Green Line Metro access and river ferry terminals.",
        available_modes=["train", "metro", "bus", "ferry", "auto", "walking"],
        nearby_landmarks=["Howrah Bridge (Rabindra Setu)", "Rail Museum", "Howrah AC Market", "Burrabazar Ghat (across river)"],
        surrounding_stops=[
            SurroundingStop(
                id="howrah_metro",
                name="Howrah Metro Station (Subsurface Concourse)",
                mode="metro",
                distance_meters=120,
                walking_min=2,
                description="Direct underground concourse connected to Platforms 1-14 with elevator & escalator banks."
            ),
            SurroundingStop(
                id="howrah_ghat",
                name="Howrah Ferry Ghat",
                mode="ferry",
                distance_meters=280,
                walking_min=4,
                description="High-frequency Hooghly river ferry connecting to Fairlie Place, Babu Ghat & Armenian Ghat."
            ),
            SurroundingStop(
                id="howrah_bus_stand",
                name="Howrah Station Bus Terminus",
                mode="bus",
                distance_meters=180,
                walking_min=3,
                description="Long-distance and city bus depot (CSTC, WBTC, private buses across Kolkata & suburbs)."
            ),
            SurroundingStop(
                id="howrah_maidan",
                name="Howrah Maidan Metro",
                mode="metro",
                distance_meters=1600,
                walking_min=20,
                description="Western terminus of Green Line Metro, accessible via 6-minute feeder auto or toto."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Severe",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "howrah_maidan": Location(
        id="howrah_maidan",
        name="Howrah Maidan Metro Station",
        category="metro_station",
        coordinates=Coordinates(lat=22.5901, lng=88.3245),
        zone="Howrah",
        description="Western terminal station of Green Line East-West Metro, serving the administrative and commercial heart of Howrah city.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["Howrah Municipal Corporation", "Sharat Sadan", "Howrah District Hospital"],
        surrounding_stops=[
            SurroundingStop(
                id="maidan_bus_depot",
                name="Howrah Maidan Bus Stop",
                mode="bus",
                distance_meters=100,
                walking_min=1,
                description="Frequent bus links towards Shibpur, Santragachi, and Kona Expressway."
            ),
            SurroundingStop(
                id="maidan_auto_stand",
                name="Maidan Auto & Toto Stand",
                mode="auto",
                distance_meters=80,
                walking_min=1,
                description="Local feeder routes connecting Shibpur Tram Depot and Kadamtala."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "howrah_ghat": Location(
        id="howrah_ghat",
        name="Howrah Ferry Ghat",
        category="ferry_ghat",
        coordinates=Coordinates(lat=22.5842, lng=88.3468),
        zone="Riverfront",
        description="Historic Hooghly river ferry pier providing scenic, un-congested cross-river connectivity to central Kolkata business district.",
        available_modes=["ferry", "walking"],
        nearby_landmarks=["Hooghly Riverfront Promenade", "Howrah Bridge Eastern Pier"],
        surrounding_stops=[
            SurroundingStop(
                id="howrah_station_walk",
                name="Howrah Railway Station Exit Gate 3",
                mode="walking",
                distance_meters=280,
                walking_min=4,
                description="Connected via paved, well-lit riverfront pedestrian walkway."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=False,
            tactile_paths=False,
            elevator_present=False,
            escalators=False,
            crowd_index="Moderate",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "fairlie_ghat": Location(
        id="fairlie_ghat",
        name="Fairlie Place Ghat",
        category="ferry_ghat",
        coordinates=Coordinates(lat=22.5732, lng=88.3475),
        zone="Riverfront",
        description="Key riverfront ferry terminus adjacent to BBD Bagh (Dalhousie Square) and Eastern Railway headquarters.",
        available_modes=["ferry", "bus", "walking"],
        nearby_landmarks=["Fairlie Place ER HQ", "Customs House", "Millennium Park", "Mahakaran Metro"],
        surrounding_stops=[
            SurroundingStop(
                id="mahakaran_metro_from_ghat",
                name="Mahakaran Metro Station",
                mode="metro",
                distance_meters=350,
                walking_min=5,
                description="Short 5-minute walk along Strand Road / Brabourne Road corner."
            ),
            SurroundingStop(
                id="strand_road_bus_stop",
                name="Strand Road Bus Stop",
                mode="bus",
                distance_meters=150,
                walking_min=2,
                description="Buses heading toward Esplanade, Babughat, and North Kolkata."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=False,
            tactile_paths=False,
            elevator_present=False,
            escalators=False,
            crowd_index="Moderate",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "mahakaran_metro": Location(
        id="mahakaran_metro",
        name="Mahakaran Metro Station (BBD Bagh)",
        category="metro_station",
        coordinates=Coordinates(lat=22.5714, lng=88.3498),
        zone="Central Kolkata",
        description="Key subterranean Green Line station situated in Kolkata's historic colonial administrative centre (formerly Writers' Building / Dalhousie).",
        available_modes=["metro", "bus", "ferry", "tram", "walking"],
        nearby_landmarks=["Writers' Building", "Lal Dighi", "St. John's Church", "RBI Kolkata", "GPO (General Post Office)"],
        surrounding_stops=[
            SurroundingStop(
                id="bbd_bagh_bus_depot",
                name="BBD Bagh Bus Terminus",
                mode="bus",
                distance_meters=220,
                walking_min=3,
                description="Comprehensive central bus hub connecting north, south and east Kolkata."
            ),
            SurroundingStop(
                id="fairlie_ghat_walk",
                name="Fairlie Place Ferry Ghat",
                mode="ferry",
                distance_meters=350,
                walking_min=5,
                description="Quick pedestrian pathway to cross-river ferry."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "babu_ghat": Location(
        id="babu_ghat",
        name="Babu Ghat & Strand Road",
        category="transit_hub",
        coordinates=Coordinates(lat=22.5645, lng=88.3411),
        zone="Riverfront",
        description="Major Hooghly river ferry pier and inter-district interstate bus terminal on Strand Road.",
        available_modes=["ferry", "bus", "walking"],
        nearby_landmarks=["Eden Gardens", "Fort William", "Millennium Park II"],
        surrounding_stops=[
            SurroundingStop(
                id="babu_ghat_bus",
                name="Babughat Bus Stand",
                mode="bus",
                distance_meters=100,
                walking_min=1,
                description="Direct express buses to Salt Lake, Newtown, and suburbs."
            ),
            SurroundingStop(
                id="esplanade_walk_bg",
                name="Esplanade Transit Hub",
                mode="walking",
                distance_meters=1100,
                walking_min=14,
                description="Walkable via Auckland Road and Curzon Park."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=False,
            tactile_paths=False,
            elevator_present=False,
            escalators=False,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "esplanade_hub": Location(
        id="esplanade_hub",
        name="Esplanade Transit Hub & Metro Interchange",
        category="transit_hub",
        coordinates=Coordinates(lat=22.5648, lng=88.3518),
        zone="Central Kolkata",
        description="The multi-modal core of Kolkata public transport. Tri-line metro interchange (Blue Line, Green Line, Purple Line) plus state bus terminus & historic tram depot.",
        available_modes=["metro", "bus", "tram", "auto", "walking"],
        nearby_landmarks=["Shahid Minar", "New Market (SS Hogg Market)", "Tipu Sultan Mosque", "Curzon Park", "KC Das Sweets"],
        surrounding_stops=[
            SurroundingStop(
                id="esplanade_green_line",
                name="Esplanade Green Line Underground Concourse",
                mode="metro",
                distance_meters=60,
                walking_min=1,
                description="Direct underground transition corridor to Howrah/Sealdah/Sector V platforms."
            ),
            SurroundingStop(
                id="esplanade_blue_line",
                name="Esplanade Blue Line Platform",
                mode="metro",
                distance_meters=90,
                walking_min=1,
                description="North-South Metro connecting Dum Dum to Kavi Subhash."
            ),
            SurroundingStop(
                id="esplanade_bus_depot",
                name="Esplanade CSTC/WBTC Bus Depot",
                mode="bus",
                distance_meters=140,
                walking_min=2,
                description="Over 60 city and express routes departing continuously."
            ),
            SurroundingStop(
                id="esplanade_tram_terminus",
                name="Esplanade Historic Tram Terminus",
                mode="tram",
                distance_meters=200,
                walking_min=3,
                description="Heritage tram route to College Street and Shyambazar."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Severe",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "sealdah_station": Location(
        id="sealdah_station",
        name="Sealdah Railway & Metro Complex",
        category="railway_terminal",
        coordinates=Coordinates(lat=22.5672, lng=88.3712),
        zone="Central Kolkata",
        description="Major suburban rail gateway serving millions of daily commuters from North & South 24 Parganas, fully integrated with Green Line Metro.",
        available_modes=["train", "metro", "bus", "auto", "tram", "walking"],
        nearby_landmarks=["Sealdah Court", "Koley Market", "NRS Medical College & Hospital", "Baithakkhana Market"],
        surrounding_stops=[
            SurroundingStop(
                id="sealdah_metro_subway",
                name="Sealdah Green Line Metro Entrance",
                mode="metro",
                distance_meters=80,
                walking_min=1,
                description="Air-conditioned direct pedestrian tunnel from South & North suburban train concourse."
            ),
            SurroundingStop(
                id="sealdah_flyover_bus_stop",
                name="Sealdah Flyover Bus Stop",
                mode="bus",
                distance_meters=150,
                walking_min=2,
                description="Buses heading to Salt Lake (215A, S-22), Ultadanga, and Central Ave."
            ),
            SurroundingStop(
                id="sealdah_auto_feeder",
                name="Sealdah Auto Stand (BB Ganguly St)",
                mode="auto",
                distance_meters=110,
                walking_min=2,
                description="Shared auto services to Moulali, Rajabazar, and Phoolbagan."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Severe",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "phoolbagan_metro": Location(
        id="phoolbagan_metro",
        name="Phoolbagan Metro Station",
        category="metro_station",
        coordinates=Coordinates(lat=22.5701, lng=88.3912),
        zone="Central Kolkata",
        description="First operational underground Green Line station on the eastern section, located at the bustling Phoolbagan-Kankurgachi intersection.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["Gurudas College", "ESI Hospital Manicktala", "VIP Market Kankurgachi"],
        surrounding_stops=[
            SurroundingStop(
                id="phoolbagan_crossing_bus",
                name="Phoolbagan Crossing Bus Stop",
                mode="bus",
                distance_meters=50,
                walking_min=1,
                description="Bus connections along CIT Road and EM Bypass."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Moderate",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "salt_lake_stadium_metro": Location(
        id="salt_lake_stadium_metro",
        name="Salt Lake Stadium Metro Station",
        category="metro_station",
        coordinates=Coordinates(lat=22.5709, lng=88.4048),
        zone="Salt Lake",
        description="Elevated Green Line station right at the western entrance of Vivekananda Yuba Bharati Krirangan (Salt Lake Stadium) on EM Bypass.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["Salt Lake Stadium (VYBK)", "AMRI Hospital", "Hyatt Regency", "Salt Lake Gate 1"],
        surrounding_stops=[
            SurroundingStop(
                id="em_bypass_stadium_stop",
                name="EM Bypass Stadium Gate Bus Stop",
                mode="bus",
                distance_meters=80,
                walking_min=1,
                description="High-frequency buses on EM Bypass connecting Garia, Ruby, Ultadanga, Airport."
            ),
            SurroundingStop(
                id="stadium_auto_stand",
                name="Gate 1 Auto Stand",
                mode="auto",
                distance_meters=100,
                walking_min=1,
                description="Feeder autos inside Salt Lake blocks (IB, JC, KB)."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Moderate",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "karunamoyee_hub": Location(
        id="karunamoyee_hub",
        name="Karunamoyee Bus & Metro Hub",
        category="transit_hub",
        coordinates=Coordinates(lat=22.5866, lng=88.4208),
        zone="Salt Lake",
        description="The civic and transit epicenter of Salt Lake City, combining elevated Green Line metro, long-distance intercity bus terminal, and local feeder auto corridors.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["Central Park Salt Lake", "Mayukh Bhavan", "Bikash Bhavan", "Salt Lake Central Bus Terminus"],
        surrounding_stops=[
            SurroundingStop(
                id="karunamoyee_metro_stn",
                name="Karunamoyee Elevated Metro Concourse",
                mode="metro",
                distance_meters=50,
                walking_min=1,
                description="Elevated Green Line station directly connected to the bus terminal precinct."
            ),
            SurroundingStop(
                id="karunamoyee_bus_terminal",
                name="Karunamoyee Central Bus Terminal",
                mode="bus",
                distance_meters=120,
                walking_min=2,
                description="Terminus for government AC buses (V-1, AC-12, AC-4A) and express airport coaches."
            ),
            SurroundingStop(
                id="karunamoyee_auto_line",
                name="Karunamoyee - Sector V Feeder Auto Line",
                mode="auto",
                distance_meters=70,
                walking_min=1,
                description="Dedicated continuous high-frequency auto queue into College More and Sector V tech campuses."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "sector_v_metro": Location(
        id="sector_v_metro",
        name="Salt Lake Sector V Metro Station",
        category="metro_station",
        coordinates=Coordinates(lat=22.5802, lng=88.4332),
        zone="Salt Lake",
        description="Eastern terminal of the Green Line East-West Metro, serving Eastern India's largest Information Technology and Electronics park.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["RDB Boulevard", "Techno India University", "Webel Bhavan", "TCS Gitobitan", "Infinity Think Tank"],
        surrounding_stops=[
            SurroundingStop(
                id="college_more_walk",
                name="College More Intersection",
                mode="walking",
                distance_meters=450,
                walking_min=6,
                description="Central commercial junction of Sector V with restaurants and bank branches."
            ),
            SurroundingStop(
                id="sector_v_bus_stop",
                name="Sector V Metro Gate 2 Bus Stop",
                mode="bus",
                distance_meters=90,
                walking_min=1,
                description="Buses towards Newtown, Rajarhat, Airport, and Garia."
            ),
            SurroundingStop(
                id="sector_v_toto_stand",
                name="Sector V E-Rickshaw (Toto) Line",
                mode="auto",
                distance_meters=60,
                walking_min=1,
                description="Last-mile electric totos connecting DLF 1, Wipro, and Ecospace gates."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "college_more_sector_v": Location(
        id="college_more_sector_v",
        name="College More, Sector V",
        category="tech_park",
        coordinates=Coordinates(lat=22.5756, lng=88.4328),
        zone="Salt Lake",
        description="The beating heart of Salt Lake Sector V IT district. High pedestrian footfall, tech offices, colleges and multi-cuisine hubs.",
        available_modes=["bus", "auto", "metro", "walking"],
        nearby_landmarks=["IEM Campus", "Techno India Main", "RDB Mall", "Cognizant Techno Complex", "SDF Building"],
        surrounding_stops=[
            SurroundingStop(
                id="college_more_bus_stn",
                name="College More Main Bus Stop",
                mode="bus",
                distance_meters=30,
                walking_min=1,
                description="Over 35 bus routes stopping toward Howrah, Sealdah, Jadavpur, and Garia."
            ),
            SurroundingStop(
                id="sector_v_metro_walk",
                name="Salt Lake Sector V Metro Station",
                mode="metro",
                distance_meters=450,
                walking_min=6,
                description="Pleasant footpath connection to elevated metro station."
            ),
            SurroundingStop(
                id="college_more_auto_hub",
                name="College More Auto Hub",
                mode="auto",
                distance_meters=50,
                walking_min=1,
                description="Autos to Ultadanga, Bidhannagar Station, and Karunamoyee."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=False,
            elevator_present=False,
            escalators=False,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "bidhannagar_station": Location(
        id="bidhannagar_station",
        name="Bidhannagar Road Railway Station (Ultadanga)",
        category="railway_terminal",
        coordinates=Coordinates(lat=22.5936, lng=88.3924),
        zone="Salt Lake",
        description="Crucial suburban railway interchange on the Sealdah Main & North sections, providing massive commuter feeder flow into Salt Lake and Newtown.",
        available_modes=["train", "bus", "auto", "tram", "walking"],
        nearby_landmarks=["Ultadanga Hudco More", "Telengabagan", "Mani Square Mall", "Subhash Sarobar"],
        surrounding_stops=[
            SurroundingStop(
                id="ultadanga_hudco_bus",
                name="Ultadanga Hudco More Bus Stop",
                mode="bus",
                distance_meters=180,
                walking_min=2,
                description="Massive transport interchange for buses running directly into Sector V."
            ),
            SurroundingStop(
                id="bidhannagar_auto_depot",
                name="Ultadanga - Sector V Shared Auto Stand",
                mode="auto",
                distance_meters=120,
                walking_min=2,
                description="Popular shared 4-passenger auto corridor reaching Sector V in 10-14 minutes."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=False,
            elevator_present=False,
            escalators=True,
            crowd_index="Severe",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "dum_dum_station": Location(
        id="dum_dum_station",
        name="Dum Dum Junction & Metro",
        category="transit_hub",
        coordinates=Coordinates(lat=22.6225, lng=88.3789),
        zone="North Kolkata",
        description="Northern multimodal gateway connecting Suburban Rail (Sealdah North) with the Blue Line Metro.",
        available_modes=["train", "metro", "bus", "auto", "walking"],
        nearby_landmarks=["Dum Dum Cantonment", "Jessore Road", "Nagerbazar"],
        surrounding_stops=[
            SurroundingStop(
                id="dumdum_metro_gate",
                name="Dum Dum Metro Platform Gate",
                mode="metro",
                distance_meters=50,
                walking_min=1,
                description="Cross-platform interchange between Eastern Railway and Blue Line Metro."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Severe",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "city_centre_salt_lake": Location(
        id="city_centre_salt_lake",
        name="City Centre Salt Lake & Metro",
        category="metro_station",
        coordinates=Coordinates(lat=22.5888, lng=88.4082),
        zone="Salt Lake",
        description="Green Line elevated station directly facing Charles Correa designed City Centre 1 mall.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["City Centre 1 Mall", "DC Block Park", "Salt Lake Central Park North"],
        surrounding_stops=[
            SurroundingStop(
                id="city_centre_bus_stop",
                name="CC1 Main Gate Bus Stop",
                mode="bus",
                distance_meters=80,
                walking_min=1,
                description="Buses serving CA, BF, and Karunamoyee."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=True,
            crowd_index="Moderate",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "college_street": Location(
        id="college_street",
        name="College Street (Boi Para)",
        category="landmark",
        coordinates=Coordinates(lat=22.5760, lng=88.3639),
        zone="Central Kolkata",
        description="The world's largest second-hand book market and historic intellectual hub.",
        available_modes=["tram", "bus", "auto", "walking"],
        nearby_landmarks=["University of Calcutta", "Presidency University", "Indian Coffee House", "Sanskrit College"],
        surrounding_stops=[
            SurroundingStop(
                id="college_street_tram",
                name="College Street Tram Track",
                mode="tram",
                distance_meters=20,
                walking_min=1,
                description="Operational heritage tram line connecting to Esplanade and Shyambazar."
            ),
            SurroundingStop(
                id="central_metro_walk",
                name="Central Metro Station (Blue Line)",
                mode="metro",
                distance_meters=450,
                walking_min=6,
                description="Accessible via Chittaranjan Avenue."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=False,
            tactile_paths=False,
            elevator_present=False,
            escalators=False,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    ),

    "park_street_hub": Location(
        id="park_street_hub",
        name="Park Street & Chowringhee",
        category="transit_hub",
        coordinates=Coordinates(lat=22.5518, lng=88.3524),
        zone="South Kolkata",
        description="Kolkata's premier dining, nightlife, and cultural avenue, served by Blue Line metro.",
        available_modes=["metro", "bus", "auto", "walking"],
        nearby_landmarks=["Asiatic Society", "Flurys", "Allen Park", "St. Xavier's College", "Indian Museum"],
        surrounding_stops=[
            SurroundingStop(
                id="park_street_metro",
                name="Park Street Metro Station",
                mode="metro",
                distance_meters=40,
                walking_min=1,
                description="Blue Line station with four entry gates along Jawaharlal Nehru Road."
            )
        ],
        accessibility=AccessibilityInfo(
            wheelchair_accessible=True,
            tactile_paths=True,
            elevator_present=True,
            escalators=False,
            crowd_index="High",
            data_confidence="VERIFIED"
        ),
        data_status="VERIFIED"
    )
}


def get_all_locations() -> List[Location]:
    return list(LOCATIONS_DB.values())


def get_location_by_id(loc_id: str) -> Location:
    if loc_id not in LOCATIONS_DB:
        raise KeyError(f"Location ID '{loc_id}' not found in Kolkata transit database.")
    return LOCATIONS_DB[loc_id]


def search_locations(query: str) -> List[Location]:
    q = query.strip().lower()
    if not q:
        return get_all_locations()
    
    results = []
    for loc in LOCATIONS_DB.values():
        if (q in loc.name.lower() or 
            q in loc.zone.lower() or 
            q in loc.category.lower() or 
            any(q in lm.lower() for lm in loc.nearby_landmarks) or
            any(q in mode.lower() for mode in loc.available_modes)):
            results.append(loc)
    return results
