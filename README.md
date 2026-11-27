# Kolkata One

> **Team AKYA | One City. Connected Movement.**  
> Smart Urban Mobility Platform for Kolkata & Howrah — unifying **Kolkata Metro (Blue, Green, Orange, Purple & Yellow Lines)**, **Hooghly River Ferries**, **Suburban EMU Rail**, **405+ Verified City & WBTC Bus Directions**, **Heritage Trams**, **Shared Autos**, **Metered Yellow Taxis**, and **Pedestrian Corridors**.

---

## Overview

**Kolkata One** is an urban mobility and multimodal route-planning platform engineered specifically for the Kolkata & Howrah metropolitan region. It combines a **FastAPI** backend, **Netlify Serverless Functions** (`/api/*`), and a **React + TypeScript + Vite** frontend with interactive **Leaflet / OpenStreetMap** mapping.

---

## Key Features

- **Complete Kolkata Metro Network:** Covers **5 operational lines (`57` station entries)** — Blue Line (Dakshineswar ↔ Shahid Khudiram, noting Kavi Subhash Blue platform reconstruction), Green Line (Howrah Maidan ↔ Salt Lake Sector V), Orange Line (Kavi Subhash ↔ Beleghata), Purple Line (Joka ↔ Majerhat), and Yellow Line (Noapara ↔ Jai Hind / Airport), with Esplanade and Noapara interchanges.
- **Verified Bus Route & Stop Database:** `405` validated directed bus routes across `257` unique route numbers and `401` active stops derived from OpenStreetMap Kolkata relations & stops, supporting both direct (`0`-transfer) and `1`-transfer bus journeys.
- **Honest Fare Transparency:** Distinguishes **Official** fares (Metro distance slabs `₹5–₹30`, WBTIDC Hooghly Ferry `₹6–₹10`, Eastern Suburban EMU, Heritage Tram) from **Estimated / Calculated** fares (West Bengal 2018 statutory stage carriage & minibus slabs, WBTC AC slabs, shared auto rates, and Metered Yellow Taxi WB Notification 2529-WT `₹30` base + `₹15/km`).
- **Journey Intelligence Score (JIS):** Ranks routes out of `100` across travel time, fare cost, walking distance, and transfers under five user preferences (`Best Overall`, `Fastest`, `Cheapest`, `Least Walking`, `Fewest Transfers`).
- **8-Mode Feasibility Check:** Explicitly separates usable routes from unavailable modes (`Can't go using this route`) with clear explanations.
- **Cream Mode, Midnight Mode & Simple Mode:** Warm parchment light theme, Midnight dark theme, and an accessible plain-language Simple Mode toggle, plus an interactive Leaflet map and step-by-step **Floating Navigation HUD**.

---

## Technologies Used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Leaflet (OpenStreetMap tiles)
- **Backend:** Python, FastAPI, Pydantic, Uvicorn
- **Serverless & Hosting:** Netlify, Netlify Functions (`api.mts` bundled with `esbuild`)
- **Transit & Geospatial Data:** OpenStreetMap (Overpass bus routes/stops & Metro coordinates, Photon/Nominatim geocoding), Metro Railway Kolkata official distance-slab tariffs, West Bengal Transport Dept. / WBTC / WBTIDC fare schedules

---

## Installation & Running Locally

### Prerequisites
- **Node.js** `18+` (with `npm`)
- **Python** `3.10+` (with `pip`)

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
- Health check: `http://127.0.0.1:8000/api/health`
- API docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173`

### 3. Backend Tests & Frontend Build
```bash
cd backend && python -m unittest discover -s tests -v
cd frontend && npm run build
```

---

## Team AKYA

Made with love by **Team Akya**:

1. **Dristi Singh**
2. **Sauradeep Chakraborty**
3. **Punj Pandey**
4. **Agniva Majumder**
5. **Anisha Chakraborty**

---

## Copyright & Usage Notice

© 2026 Team AKYA. All rights reserved.

Kolkata One is a project developed by Team AKYA.

This repository is publicly available for viewing and educational reference. No license is granted to copy, modify, redistribute, or use this project or its source code in other projects without prior written permission from the copyright holders.

The project name, branding, and associated assets may not be used to imply endorsement or ownership by others.

For permission to use any part of this project, please contact the project contributors.
