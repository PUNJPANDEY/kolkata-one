<div align="center">
  <img src="frontend/public/assets/kolkata-one-logo.png" alt="Kolkata One — One City. Connected Movement." width="220" />

  <h1>Kolkata One</h1>
  <p><strong>One City. Connected Movement.</strong><br/>Smart Multimodal Urban Mobility Platform for Kolkata &amp; Howrah by <strong>Team AKYA</strong></p>

  🌐 **Live Website:** https://kolkata-one.netlify.app/ &nbsp;|&nbsp; 📱 **Android APK (v1.1.2):** [Download KolkataOne-v1.1.2.apk](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.1.2/KolkataOne-v1.1.2.apk) &nbsp;|&nbsp; 📋 [Changelog](CHANGELOG.md)
</div>

---

## Overview

**Kolkata One** is a Kolkata-exclusive multimodal transit intelligence and route-planning platform built for daily commuters across Kolkata and Howrah. It unifies **Kolkata Metro (Blue, Green, Orange, Purple & Yellow Lines)**, **388 verified city & WBTC bus directions** (`+17` partial express highway corridors quarantined from normal routing), **Hooghly River Ferries**, **Suburban EMU Rail**, **Heritage Trams**, **Verified Stand Shared Autos**, **Metered Yellow Taxis**, and **Pedestrian Corridors** with transparent fares and an interactive OpenStreetMap experience.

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
- **Verified Bus Route & Stop Database:** `388` verified directed bus routes across `401` active stops derived from OpenStreetMap Kolkata relations & stops (`+17` partial express highway corridors quarantined from normal routing), supporting direct (`0`-transfer) and `1`-transfer bus journeys.
- **Honest Fare Transparency:** Separates **Official** fares (Metro distance slabs `₹5–₹30`, WBTIDC Hooghly Ferry `₹6–₹10`, Eastern Suburban EMU, Heritage Tram) from **Estimated / Calculated** fares (West Bengal 2018 statutory stage carriage & minibus slabs, WBTC AC slabs, verified stand auto rates, and Metered Yellow Taxi WB Notification 2529-WT `₹30` base + `₹15/km`).
- **Journey Intelligence Score (JIS):** Ranks routes out of `100` across travel time, fare cost, walking distance, and transfers under five preferences (`Best Overall`, `Fastest`, `Cheapest`, `Least Walking`, `Fewest Transfers`).
- **8-Mode Feasibility Check:** Clearly identifies unavailable modes (`Can't go using this route`, `"No verified direct bus route found."`, `"Shared-auto service not verified for this journey."`) instead of forcing inaccurate routes.
- **User-Customisable Liquid Glass UI:** Built-in Settings controls to toggle Liquid Glass, switch presets (**Subtle**, **Balanced**, **Strong**), tune background blur & transparency with live preview, and render opaque, non-overlapping dropdowns, modals, and HUD overlays across PC, tablet, and mobile.
- **Expanded Kolkata Search & Honest Corridor Routing:** Autocomplete indexing `1,113` local Kolkata & Howrah places/stops/landmarks, street-level GPS precision feedback, and strictly provenance-gated routing without unverified bus/auto guesses or backtracking detours.
- **Cream Mode, Midnight Mode, Simple Mode & English/বাংলা:** Warm parchment light theme, Midnight dark theme, accessible Simple Mode toggle, bilingual **English / বাংলা** UI switcher, Recent Journeys & local route bookmarks, and **Floating Navigation HUD**.
- **Automatic APK & iPhone PWA Updates:** Built-in GitHub Releases APK update checker for Android alongside a PWA manifest, Apple touch icon, and network-first Service Worker (`Add to Home Screen` in iPhone Safari).

---

## What's New in v1.1.2

- **Map Engine Upgrade (`Leaflet → MapLibre GL JS`):** Replaced raster Leaflet tiles with GPU-accelerated MapLibre GL JS + OpenFreeMap vector tiles (with smooth `0° / 35°` tilt, rotation, and automatic OSM/2D fallback) alongside direct upstream OpenStreetMap `Fix map` attribution links.
- **In-App Update Notices (Android APK, iPhone PWA & Desktop):** Checks official published GitHub Releases on launch and resume (filtering out drafts/prereleases), displays a non-intrusive update notice with **Check for Updates** and **Maybe Later** (per-version dismissal), and preserves manual Android APK verification & network-first PWA Service Worker updates (`sw.js`).

## What's New in v1.1.1

- **Route Data Integrity Audit & Repair:** Removed unverified fallback bus routes (`fallback_bus_*`), proximity-guessed direct auto corridors (`direct_auto_*`), and synthetic >1.15 km feeder-auto legs across both backend and frontend routing engines. Added explicit verification provenance (`VERIFIED`, `PARTIALLY_VERIFIED`, `UNVERIFIED`, `INACTIVE`), retired conflated `transitNetwork.json` shortcuts (`bus_s12_express`, `bus_215a_corridor`, unverified feeder autos), quarantined `17` incomplete-stop highway gaps from normal routing, and enforced `"No verified direct bus route found."` / `"Shared-auto service not verified for this journey."` honest unavailable reporting.

## What's New in v1.1.0

See [CHANGELOG.md](CHANGELOG.md) for full details:
- **Liquid Glass Overlap Audit & Repair (PC + Mobile):** Fixed floating dropdowns, Journey Companion HUD, modals, sticky map panes, navbar responsive wrapping, and translucency bleed-through across all Liquid Glass presets and breakpoints.
- **Automatic Android APK Updater:** Checks public GitHub Releases (`v1.1.0`+), verifies `com.teamakya.kolkataone` & signing certificate match, shows download progress, and launches the Android installer.
- **Routing, Gazetteer & GPS Fixes:** Fixed parallel canal-road disambiguation, eliminated Canal West Road → Phoolbagan backtracking detours, and expanded local search coverage (`1,113` places).
- **PWA Updates & Localization:** Added iPhone Safari Home Screen install metadata + network-first Service Worker update banner, **What's New** dialog, local issue reporting, and **English / বাংলা** support.

---

## Technologies Used

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, MapLibre GL JS (OpenFreeMap OpenStreetMap vector tiles + 2D fallback)
- **Backend:** Python, FastAPI, Pydantic, Uvicorn
- **Serverless & Hosting:** Netlify, Netlify Functions (`api.mts` bundled with `esbuild`)
- **Android Wrapper:** Capacitor (`com.teamakya.kolkataone`)
- **Transit & Geospatial Data:** OpenStreetMap (Overpass bus routes/stops & Metro coordinates, Photon/Nominatim geocoding), Metro Railway Kolkata official distance-slab tariffs, West Bengal Transport Dept. / WBTC / WBTIDC fare schedules

---

## Android APK & iPhone Home Screen App (v1.1.2)

An installable Android release APK (`com.teamakya.kolkataone`, Android 7.0+) signed with Team AKYA's release key (supports direct in-place upgrade from v1.0.0, v1.1.0, and v1.1.1) is available on GitHub Releases:

- **Download Latest APK (v1.1.2):** [`KolkataOne-v1.1.2.apk`](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.1.2/KolkataOne-v1.1.2.apk)
- **v1.1.2 Release Notes:** https://github.com/PUNJPANDEY/kolkata-one/releases/tag/v1.1.2
- **Previous Releases:** [`KolkataOne-v1.1.1.apk`](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.1.1/KolkataOne-v1.1.1.apk) | [`KolkataOne-v1.1.0.apk`](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.1.0/KolkataOne-v1.1.0.apk) | [`KolkataOne-v1.0.0.apk`](https://github.com/PUNJPANDEY/kolkata-one/releases/download/v1.0.0/KolkataOne-v1.0.0.apk)

**How to install on Android:**
1. Download `KolkataOne-v1.1.2.apk` on your Android phone (or tap **Check for Updates** inside v1.1.1).
2. Tap the APK file and enable **Install unknown apps** for your browser or file manager if prompted.
3. Tap **Install** and launch **Kolkata One**. *(OpenStreetMap tiles and geocoding search require an active internet connection.)*

**iPhone (Safari PWA — Add to Home Screen):**
1. Open https://kolkata-one.netlify.app/ in **Safari**.
2. Tap the **Share** button and choose **Add to Home Screen**.
3. Kolkata One opens in standalone app mode and automatically pulls updated web assets via its network-first Service Worker.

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

1. **Dristi Singh** — [GitHub](https://github.com/codedbydristi)
2. **Sauradeep Chakraborty** — [GitHub](https://github.com/sauradeepchakraborty06-ux)
3. **Punj Pandey** — [GitHub](https://github.com/PUNJPANDEY)
4. **Agniva Majumder** — [GitHub](https://github.com/agnivamajumder30)
5. **Anisha Chakraborty**

---

## Copyright & Usage Notice

© 2026 Team AKYA. All rights reserved.

Kolkata One is a project developed by Team AKYA.

This repository is publicly available for viewing and educational reference. No license is granted to copy, modify, redistribute, or use this project or its source code in other projects without prior written permission from the copyright holders.

The project name, branding, and associated assets may not be used to imply endorsement or ownership by others.

For permission to use any part of this project, please contact the project contributors.
