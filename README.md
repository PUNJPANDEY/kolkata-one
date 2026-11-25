# KOLKATA ONE — Urban Multimodal Mobility & Navigation Platform

> **Team AKYA | One City. Connected Movement.**  
> A modern, dynamic urban mobility platform built with Kolkata’s distinctive transit fabric — combining **Metro Rail (Green & Blue)**, **Hooghly River Ferries**, **Suburban EMU Rail**, **WBTC & City Buses**, **Yellow Taxis**, **Shared Autorickshaws / Totos**, **Heritage Electric Trams**, and **Pedestrian Corridors**.

---

## 1. What Is Kolkata One?

Kolkata One is not a generic map clone. It is a Kolkata-focused multimodal urban mobility platform that unifies public transit infrastructure, open global geocoding, real street geometry, multi-criteria **Journey Intelligence Scoring (JIS)**, and a live **Floating Navigation HUD** with dynamic distance countdown.

Users are **never locked into a static dropdown of landmarks**. You can search any city, neighbourhood, street, institution, address, or raw `latitude, longitude` coordinates (e.g., *Shyambazar, Kolkata*, *Manicktala*, *Techno India University*, *Victoria Memorial*, *New Town*, or destinations anywhere outside Kolkata).

---

## 2. Project Structure

```text
kolkata-one/
├── backend/
│   ├── main.py                     # FastAPI application, CORS, /api/geocode & /api/journeys/plan
│   ├── requirements.txt            # FastAPI, Uvicorn, Pydantic
│   ├── data/
│   │   ├── locations.py            # 18 verified Kolkata transit hubs + accessibility & feeders
│   │   └── network.py              # Metro, Bus, Rail, Ferry, Tram, Auto & walking links
│   ├── models/
│   │   └── schemas.py              # Pydantic v2 request/response schemas (DynamicPointInput, TransitLeg)
│   ├── services/
│   │   ├── graph_engine.py         # Dijkstra multimodal solver + dynamic hub-snapping + Haversine
│   │   ├── jis_scorer.py           # Outlier-resistant Journey Intelligence Score (JIS) engine
│   │   └── mobility_insights.py    # Corridor demand, modal split & bottleneck analytics
│   └── tests/
│       └── test_api.py             # Unit & integration tests (hubs, Dijkstra, dynamic coords, errors)
├── frontend/
│   ├── index.html
│   ├── package.json                # React 19, Vite 8, Tailwind CSS v4, Leaflet, Recharts, Lucide
│   ├── public/
│   │   └── favicon.svg             # Custom Kolkata One brand mark
│   └── src/
│       ├── App.tsx                 # Main workspace shell & cross-page dynamic PlacePoint routing
│       ├── index.css               # Plus Jakarta Sans typography, theme tokens & Leaflet integration
│       ├── data/
│       │   ├── kolkataHubs.json    # Verified Kolkata transit hubs synced with backend
│       │   └── transitNetwork.json # Client-side multimodal graph data for static deployments
│       ├── services/
│       │   ├── locationService.ts  # Hybrid search: coordinate parser + hubs + OSM Photon/Nominatim + GPS
│       │   ├── routingService.ts   # Backend API + Dijkstra hub-snapping + OSRM street/foot routing
│       │   ├── routeProgress.ts    # Polyline flattening, orthogonal GPS projection & HUD distance math
│       │   ├── transportModes.ts   # Modular 8-mode registry & data reliability labels
│       │   └── api.ts              # Hubs & Mobility Insights API client with graceful fallback
│       ├── components/
│       │   ├── LocationSearchInput.tsx  # Autocomplete, GPS button, map picker toggle, clear & errors
│       │   ├── FloatingNavigationHUD.tsx # Compact live/preview navigation HUD with dynamic distance
│       │   ├── MapComponent.tsx         # Interactive Leaflet map, detailed OSRM polylines & map picking
│       │   ├── JourneyCard.tsx          # Ranked multimodal card with JIS score & Start Navigation
│       │   ├── JourneyDetailsModal.tsx  # Step-by-step itinerary drawer & intermediate stops
│       │   ├── RecommendationBanner.tsx # Explainable AI rationale, trade-offs & sacrifices
│       │   ├── SurroundingStopsCard.tsx # Nearby verified feeder hubs & walking links
│       │   ├── StatusBulletin.tsx       # Corridor operational bulletin
│       │   ├── ModeIcon.tsx             # Unified mode icon component
│       │   ├── Navbar.tsx               # Responsive header & Data Transparency popover
│       │   └── Sidebar.tsx              # Responsive desktop/mobile navigation drawer
│       └── pages/
│           ├── LandingPage.tsx          # Platform overview & multimodal showcase
│           ├── DashboardPage.tsx        # Mobility Hub with quick corridors & open planner launch
│           ├── JourneyPlannerPage.tsx   # Dynamic search, mode filter, JIS preferences, map & HUD
│           ├── ExploreLocationsPage.tsx # Verified hub directory + live OSM place search
│           ├── MyJourneysPage.tsx       # Custom saved commutes using dynamic LocationSearchInput
│           ├── MobilityInsightsPage.tsx # Interactive Recharts corridor demand & bottleneck analytics
│           └── AboutPage.tsx            # System architecture, JIS math & data honesty policy
└── README.md
```

---

## 3. Installation & Development Setup

### Prerequisites
- **Node.js** `18+` (with `npm`)
- **Python** `3.10+` (with `pip`)

### A. Backend Setup (FastAPI)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
- API root / Swagger Docs: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/health`

### B. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- Web app URL: `http://localhost:5173`
- Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000` (configured in `frontend/vite.config.ts`).
- Even if the FastAPI backend is stopped (such as static-only hosting), the frontend automatically runs its client-side Dijkstra hub graph + OpenStreetMap Photon/Nominatim geocoding + OSRM routing without failing.

### C. Build & Static Preview
```bash
cd frontend
npm run lint
npm run build
npm run preview
```
Production static assets are emitted to `frontend/dist/`. Deployment targets (such as Netlify via `netlify.toml`) serve `frontend/dist` with SPA fallback redirects.

---

## 4. API & External Services Configuration

**Zero paid APIs or private API keys are required.** All geocoding and street-routing providers used are open, public OpenStreetMap services:

| Service | Usage | Auth / Key Required |
|---|---|---|
| **FastAPI Local Backend** (`/api/*`) | Verified Kolkata hubs, Dijkstra multimodal planner, JIS scoring, insights | None |
| **Photon by Komoot** (`https://photon.komoot.io/api/`) | Search-as-you-type autocomplete & reverse geocoding (biased to Kolkata) | None |
| **OSM Nominatim** (`https://nominatim.openstreetmap.org/search`) | Fallback address geocoder when Photon returns empty or times out | None |
| **OSRM Public Router** (`https://router.project-osrm.org/route/v1/`) | Real street/foot geometry (`geojson`), turn-by-turn steps, real road distances | None |
| **OpenStreetMap Tiles** (`https://tile.openstreetmap.org`) | Interactive Leaflet base map tiles | None |

---

## 5. How to Use Core Features

### Entering Any Location
In **Plan & Navigate** (or **Explore Locations** / **Saved Routes**):
1. **Type any location**: Enter neighbourhoods, streets, universities, landmarks, or cities anywhere (e.g., `"Shyambazar, Kolkata"`, `"Techno India University"`, `"Victoria Memorial"`, `"New Town"`).
2. **Enter raw coordinates**: Type `"22.5726, 88.3639"` and press `Enter` or select it from suggestions.
3. **Use current GPS location**: Click the crosshair/locate icon (`LocateFixed`) next to the input. If GPS permission is denied, an inline message explains why and you can continue typing manually.
4. **Pick directly on map**: Click the target crosshair button (`Crosshair`) next to Origin or Destination, then tap anywhere on the Leaflet map to pin and reverse-geocode that exact spot.

### Generating Dynamic Routes
1. Select both an **Origin** and **Destination** (click **Swap** anytime to reverse them).
2. Optionally filter **Transport Modes** (`Metro`, `Bus`, `Taxi`, `Auto`, `Tram`, `Rail`, `Ferry`, `Walk`) or pick a **JIS Priority** (`Best Overall`, `Fastest`, `Cheapest`, `Fewest Transfers`, `Least Walking`).
3. Click **FIND ROUTES** to compare ranked multimodal options, inspect step-by-step legs, view nearby feeder stops, and inspect the interactive polyline map.

### Using the Floating Navigation HUD
1. On any route card, in the Top Pick banner, or inside the Itinerary Modal, click **Start Navigation**.
2. A compact **Floating Navigation HUD** anchors cleanly without blocking the map:
   - Displays the **next direction / maneuver**, **destination name**, **remaining distance**, **remaining ETA**, and **route progress bar**.
   - **Preview Mode**: Advances smoothly along the route (with Play/Pause, Replay, and interactive progress scrubber) so you can step through turns and watch the remaining distance count down dynamically.
   - **Live GPS Mode**: Uses `navigator.geolocation.watchPosition` to orthogonally project your live coordinates onto the route polyline and update remaining distance in real time.

---

## 6. Running Tests

### Backend Unit & Integration Tests
```bash
cd backend
python tests/test_api.py
```
Covers hub validation, location search, multi-corridor routing, JIS `Fastest` vs `Cheapest` invariant, Dijkstra cross-network routing, arbitrary dynamic coordinates routing, and invalid identical origin/destination `400` handling.

### Frontend Lint & Build Check
```bash
cd frontend
npm run lint
npm run build
```

---

## 7. Known Limitations & Data Honesty Policy

Kolkata One strictly separates factual data from estimates:
- **Verified**: Kolkata Metro/Suburban/Ferry station coordinates, published metro & ferry tariffs, OpenStreetMap street/footpath geometries via OSRM, and OSM geocoded coordinates.
- **Estimated**: Surface road travel durations (Bus, Yellow Taxi, Shared Auto), congestion delays, and metered taxi / shared auto fares.
- **Simulated / Unavailable Live**: Municipal real-time vehicle GPS feeds (live bus, tram, metro rake locations, or cab surge availability) are **unavailable** and never fabricated; Mobility Insights hourly curves use demonstration demand datasets. Public OSM endpoints (Photon/Nominatim/OSRM) are subject to internet connectivity and fair-use rate limits.

---

## 8. Troubleshooting Common Errors

- **Frontend loads without backend routes / Python not running**: Make sure `uvicorn main:app --host 127.0.0.1 --port 8000` is running for the full FastAPI backend. If running frontend-only, the built-in client Dijkstra + OSRM fallback still computes routes automatically.
- **"Geolocation permission was denied"**: Browser location access was blocked. Either allow location permission in your browser site settings or simply type an address / pick on the map.
- **"No matching places found"**: Check spelling or include the city/state (e.g., `"Shyambazar, Kolkata"`), enter `lat, lng` coordinates directly, or use **Pick on Map**.
- **"No drivable road or Kolkata transit route could be found"**: Selected points may be separated by ocean/unbridged terrain with no valid OSRM driving/walking path, or identical (< 40 m apart).
- **Port 5173 or 8000 already in use**: Stop any existing Vite/Uvicorn processes or run `uvicorn` / `vite` on a free port (updating `vite.config.ts` proxy target if backend port changes).
