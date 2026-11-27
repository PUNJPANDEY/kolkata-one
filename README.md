<div align="center">
  <img src="frontend/public/assets/kolkata-one-logo.png" alt="Kolkata One — One City. Connected Movement." width="220" />

  <h1>Kolkata One</h1>
  <p><strong>One City. Connected Movement.</strong><br/>Smart Multimodal Urban Mobility Platform for Kolkata &amp; Howrah by <strong>Team AKYA</strong></p>

  🌐 **Live Website:** https://kolkata-one.netlify.app/ &nbsp;|&nbsp; 📱 **Android APK:** [Download v1.0.0](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.0.0/KolkataOne-v1.0.0.apk)
</div>

---

## Overview

**Kolkata One** is a Kolkata-exclusive multimodal transit intelligence and route-planning platform built for daily commuters across Kolkata and Howrah. It unifies **Kolkata Metro (Blue, Green, Orange, Purple & Yellow Lines)**, **405+ verified city & WBTC bus directions**, **Hooghly River Ferries**, **Suburban EMU Rail**, **Heritage Trams**, **Shared Autos**, **Metered Yellow Taxis**, and **Pedestrian Corridors** with transparent fares and an interactive OpenStreetMap experience.

---

## Visual Showcase

### Cream Mode — Route Planning & Ranked Multimodal Options
![Kolkata One Landing & Route Planner (Cream Mode)](docs/screenshots/01-landing-cream.png)

### Interactive Kolkata Transit Map & Feeder Discovery
![Interactive Leaflet Map & Surrounding Stops](docs/screenshots/02-route-map.png)

### Midnight Mode
![Kolkata One Midnight Mode](docs/screenshots/03-midnight-mode.png)

### Simple Mode (Plain-Language Commute Guide)
![Kolkata One Simple Mode](docs/screenshots/04-simple-mode.png)

### Team AKYA Signature
![Made with love by Team Akya Modal](docs/screenshots/05-team-akya.png)

---

## Key Features

- **Complete Kolkata Metro Network:** Covers **5 operational lines (`57` station entries)** — Blue Line (Dakshineswar ↔ Shahid Khudiram, noting Kavi Subhash Blue platform reconstruction), Green Line (Howrah Maidan ↔ Salt Lake Sector V), Orange Line (Kavi Subhash ↔ Beleghata), Purple Line (Joka ↔ Majerhat), and Yellow Line (Noapara ↔ Jai Hind / Airport), with Esplanade and Noapara interchanges.
- **Verified Bus Route & Stop Database:** `405` validated directed bus routes across `257` unique route numbers and `401` active stops derived from OpenStreetMap Kolkata relations & stops, supporting direct (`0`-transfer) and `1`-transfer bus journeys.
- **Honest Fare Transparency:** Separates **Official** fares (Metro distance slabs `₹5–₹30`, WBTIDC Hooghly Ferry `₹6–₹10`, Eastern Suburban EMU, Heritage Tram) from **Estimated / Calculated** fares (West Bengal 2018 statutory stage carriage & minibus slabs, WBTC AC slabs, shared auto rates, and Metered Yellow Taxi WB Notification 2529-WT `₹30` base + `₹15/km`).
- **Journey Intelligence Score (JIS):** Ranks routes out of `100` across travel time, fare cost, walking distance, and transfers under five preferences (`Best Overall`, `Fastest`, `Cheapest`, `Least Walking`, `Fewest Transfers`).
- **8-Mode Feasibility Check:** Clearly identifies unavailable modes (`Can't go using this route`) instead of forcing inaccurate routes.
- **Cream Mode, Midnight Mode & Simple Mode:** Warm parchment light theme, Midnight dark theme, and an accessible plain-language Simple Mode toggle, alongside an interactive Leaflet map and step-by-step **Floating Navigation HUD**.

---

## Technologies Used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Leaflet (OpenStreetMap tiles)
- **Backend:** Python, FastAPI, Pydantic, Uvicorn
- **Serverless & Hosting:** Netlify, Netlify Functions (`api.mts` bundled with `esbuild`)
- **Android Wrapper:** Capacitor (`com.teamakya.kolkataone`)
- **Transit & Geospatial Data:** OpenStreetMap (Overpass bus routes/stops & Metro coordinates, Photon/Nominatim geocoding), Metro Railway Kolkata official distance-slab tariffs, West Bengal Transport Dept. / WBTC / WBTIDC fare schedules

---

## Android APK Download

An installable Android release APK (`com.teamakya.kolkataone`, Android 7.0+) built from the final Kolkata One web application is available on GitHub Releases:

- **Download APK:** [`KolkataOne-v1.0.0.apk`](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.0.0/KolkataOne-v1.0.0.apk)
- **Release Page:** https://github.com/PUNJPANDEY/kolkata-one/releases/tag/v1.0.0

**How to install on Android:**
1. Download `KolkataOne-v1.0.0.apk` on your Android phone.
2. Tap the APK file and enable **Install unknown apps** for your browser or file manager if prompted.
3. Tap **Install** and launch **Kolkata One**. *(OpenStreetMap tiles and geocoding search require an active internet connection.)*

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

### 3. Tests & Production Build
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
