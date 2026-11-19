# KOLKATA ONE • Urban Mobility Intelligence Platform
### TEAM AKYA | ONE CITY. CONNECTED MOVEMENT.

> **Ideathon MVP Demonstration Corridor:** Howrah Railway Station ↔ Sector V, Salt Lake  
> **Expandable Coverage:** Howrah, Riverfront Hooghly Ghats, Central Kolkata, Salt Lake IT Corridors, North & South gateways.

---

## 1. Project Overview

**KOLKATA ONE** is an AI-powered multimodal urban transit intelligence platform designed specifically for Kolkata's complex transportation fabric. Rather than operating as a simple point-to-point mileage calculator, KOLKATA ONE connects:

- **Subterranean Rapid Rail:** Green Line East-West Metro (featuring India's first underwater river tunnel traversing the Hooghly in 45 seconds) & Blue Line North-South Metro.
- **Hooghly River Passenger Waterways:** Ferries between Howrah Ghat, Fairlie Place Ghat, and Babu Ghat.
- **Suburban Railway Network:** Eastern Railway EMU local trains connecting Sealdah, Bidhannagar Road, and Dum Dum.
- **Surface Public Bus Corridors:** CSTC & WBTC non-AC budget routes and premium air-conditioned Volvo fleets (V-1, S-12, 215A).
- **Heritage Zero-Emission Electric Trams:** Route 24/25 traversing historic College Street Boi Para.
- **Last-Mile Feeder Networks:** 4-seater shared autos from Bidhannagar/Ultadanga and electric e-rickshaws (totos) across Sector V.
- **Pedestrian Walking Corridors:** Covered riverfront walks and subway concourse links.

---

## 2. Team AKYA & Development Ownership

Developed collaboratively using **Google Antigravity**:

1. **Person 1 (Frontend & UI/UX Design):**
   - React + Vite + TypeScript + Tailwind CSS.
   - Interactive Leaflet spatial mapping with multimodal polyline color-coding.
   - Responsive sidebar, navigation system, and modal itinerary breakdown.
2. **Person 2 (FastAPI Backend & Transit Data Integration):**
   - FastAPI REST API with Pydantic schemas.
   - Multimodal graph search engine and surrounding feeder discovery.
   - Comprehensive location dataset covering verified Kolkata coordinates.
3. **Person 3 (Journey Intelligence Scoring & Mobility Analytics):**
   - Multi-criteria Journey Intelligence Score (JIS) engine.
   - Explainable AI recommendation narratives (advantages, trade-offs, sacrifices).
   - City-level Mobility Gap Intelligence dashboard with Recharts.

---

## 3. Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, Lucide React icons, Recharts, Leaflet.
- **Backend:** Python 3.13, FastAPI, Pydantic v2, Uvicorn, Starlette CORS.
- **Algorithms:** Multimodal graph pathfinding, normalized multi-criteria Journey Intelligence Scoring (JIS).

---

## 4. Journey Intelligence Score (JIS) Formula & Weights

The JIS algorithm computes a normalized score out of 100 based on the commuter's selected preference:

$$\text{JIS} = 35.0 + 63.0 \times \sum (w_i \cdot \text{NormalizedMetric}_i)$$

| User Preference | Travel Time ($w_{\text{time}}$) | Fare ($w_{\text{cost}}$) | Walking Distance ($w_{\text{walk}}$) | Vehicle Transfers ($w_{\text{trans}}$) |
|---|---|---|---|---|
| **Fastest** | **50%** | 15% | 15% | 20% |
| **Cheapest** | 15% | **50%** | 15% | 20% |
| **Least Walking** | 15% | 15% | **50%** | 20% |
| **Fewest Transfers** | 20% | 15% | 15% | **50%** |
| **Best Overall** | **30%** | **25%** | **20%** | **25%** |

### Dynamic Explainability:
When a user chooses **Fastest**, the system selects the **Direct Green Line Metro (28 min, ₹20, JIS 95.2)** and explains the speed advantage.  
When switching to **Cheapest**, the system selects the **Direct WBTC City Bus (₹15, 62 min, JIS 91.7)** and explains the ₹5 saving at the cost of 35 additional minutes in traffic.

---

## 5. Quick Start Instructions

### A. Run Backend (FastAPI):
```bash
cd backend
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation (Swagger UI): `http://127.0.0.1:8000/docs`

### B. Run Frontend (React + Vite):
```bash
cd frontend
npm install
npm run dev
```
Web Application: `http://localhost:5173`

### C. Run Backend Automated Test Suite:
```bash
cd backend
python tests/test_api.py
python test_corridors.py
```

---

## 6. Supported API Endpoints

- `GET /api/health` — Platform health check and active nodes count.
- `GET /api/locations` — Full list of supported Kolkata transit hubs.
- `GET /api/locations/search?q={query}` — Search locations by name, landmark or mode.
- `POST /api/journeys/plan` — Plan multimodal journey with JIS scoring.
- `GET /api/mobility-insights` — Citywide mobility diagnostics and bottleneck data.
- `GET /api/network-graph` — Network nodes and edges for spatial visualization.

---

## 7. Data Integrity Policy

- **VERIFIED:** Real Kolkata station coordinates, Green & Blue Line metro routes, ferry piers, and official fares.
- **ESTIMATED:** Road traffic delays and shared auto queuing times.
- **SIMULATED:** Aggregated 24-hour passenger demand curves for ideathon presentation.
