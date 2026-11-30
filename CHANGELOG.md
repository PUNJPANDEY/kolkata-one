# Changelog

All notable changes to **Kolkata One** by **Team AKYA** are documented in this file.

## [1.2.0] - 2026-11-30
### Added
- **Authoritative Modular Shared-Auto Routing Package (`backend/services/routing/`)**: Rebuilt shared-auto discovery into dedicated single-responsibility modules (`models.py`, `geo.py`, `normalization.py`, `graph_loader.py`, `stand_discovery.py`, `corridor_matcher.py`, `fare_confidence.py`, `generators.py`, `validator.py`, `dedup_ranker.py`, `engine.py`).
- **Server-Side Netlify Routing Parity (`frontend/netlify/functions/routing/`)**: Moved server-side TypeScript routing out of the browser bundle into Netlify Functions (`sharedAutoEngine.ts` + `multimodalEngine.ts`), keeping production Netlify and Capacitor builds 100% functional with zero paid APIs or assumed external FastAPI hosts.
- **v1.2.0 API Endpoint & Coverage Diagnostics**: Added `POST /api/v1.2/journeys/plan` (preserving `/api/journeys/plan`) with `engine_version`, `dataset_version`, independent `availability_confidence` / `fare_confidence` / `corridor_verification_status`, `warnings`, `is_direct_auto`, and `diagnostics`.
- **Map Independence Isolation**: Added `MapErrorBoundary` around `MapComponent` so routing and journey cards continue working even if MapLibre/WebGL/tiles fail.
- **Regression Tests**: Added `backend/tests/test_routing_v120.py` (14 passing backend tests covering all 8 required fixtures, 950m boundaries, multimodal symmetry, unverified rejection, decoupled confidence, and failure handling) and `frontend/src/__tests__/routingV120.test.ts`.

### Changed
- **Thin Frontend Routing Client**: Replaced the 2,799-line browser routing engine in `frontend/src/services/routingService.ts` with a ~175-line validated API client preserving `26fac4b` Capacitor native API routing.
- **Decoupled UI Badges & Warnings**: Updated `DataConfidenceBadge.tsx`, `JourneyCard.tsx`, `JourneyDetailsModal.tsx`, `fareUtils.ts`, and `JourneyPlannerPage.tsx` to render route availability confidence, fare confidence, warnings, and coverage notices independently.
- **Version Metadata**: Updated application version to `1.2.0` (`versionCode 6` on Android, preserving `applicationId "com.teamakya.kolkataone"` and signing configs; updated PWA Service Worker cache to `kolkata-one-shell-v1.2.0` while preserving `26fac4b` precache entries).

### Fixed
- Fixed `Metro -> Auto` suppression when `Auto -> Metro` candidates were present.
- Fixed single-candidate `Auto + Metro` bottleneck by retaining top distinct interchange hubs.
- Fixed blanket `Auto + Bus` / `Bus + Auto` suppression while blocking redundant `Auto -> same direct bus` transfers (verified on `Narkel Bagan -> Howrah`).
- Fixed unavailable fare scoring neutrality in `backend/services/jis_scorer.py` so valid routes with unknown fares are never suppressed or shown as `₹0`/`Free`.

---

## [1.1.3] - 2026-11-30

### Fixed
- **Shared-Auto UI Visibility & Ranking:** Replaced top-3 hard truncation in `JourneyPlannerPage.tsx` with mode-diverse top-row prioritization and a **Show all transit options** toggle so available Shared Auto routes are never crowded off-screen by redundant bus route variants.
- **Stand Snapping & Backwards/Duplicate Detours:** Aligned shared-auto stand radius to `950m` with anti-backtracking checks, prevented duplicate 1-transfer auto routes when a direct corridor exists, and blocked backwards `Auto + Metro` detours where direct short-walk Metro exists.
- **Multimodal Discovery & Fare Integrity:** Added symmetrical `Bus + Auto` pairing alongside `Auto + Bus`, and fixed unavailable-fare handling in `graph_engine.py`, `jis_scorer.py`, and `routingService.ts` so unknown fares always render as `Fare Unavailable` and never `₹0` / `Free`.

---

## [1.1.2] - 2026-11-29

### Added
- **In-App Update Announcements (Android APK, iPhone PWA & Desktop):**
  - Replaced push-based update announcements with lightweight in-app update notices (`InAppUpdateNoticeModal.tsx`, `updateService.ts`) triggered on app launch and background resume when a newer published stable GitHub Release is detected.
  - Added **Check for Updates** (hands off to the existing manual update check without auto-downloading or auto-installing) and **Maybe Later** (remembers dismissal per version until a newer stable release ships).
  - Enforced draft/prerelease exclusion, `6h` cooldown + in-flight request deduplication, offline/stale-response safety, active turn-by-turn navigation deferral, and network-first `release-manifest.json` caching in `public/sw.js`.

### Removed
- **Push-Only Infrastructure:** Removed FCM/VAPID push-only dependencies (`@capacitor/push-notifications`, `web-push`, `@netlify/blobs`, `@types/web-push`), `pushEngine.ts`, `notificationService.ts`, `/api/push/*` endpoints, `POST_NOTIFICATIONS` manifest permission, `sw.js` push listeners, and push-broadcast workflows.

### Preserved
- **MapLibre Vector Maps & Verified Transit Routing:** Retained the MapLibre GL JS vector map (`OpenFreeMap` + OSM/2D fallback), verified transit datasets, routing safeguards, and manual Android APK / PWA update mechanisms.

---

## [1.1.1] - 2026-11-29

### Changed
- **Transit Route Integrity Audit & Dataset Provenance:**
  - Added full verification metadata (`route_id`, `mode`, `route_name`, `operator`, `origin_stop_id`, `destination_stop_id`, `ordered_stop_ids`, `direction`, `source_name`, `source_url`, `last_verified`, `verification_status`, `service_status`, `confidence`) across `kolkataBuses.json`, `transitNetwork.json`, and `kolkataAutos.json`.
  - Audited all `405` OpenStreetMap bus directions: retained `388` intact routes as `VERIFIED`, collapsed `12` duplicate adjacent same-name stops, and quarantined `17` express relations with `>8 km` missing highway stops as `PARTIALLY_VERIFIED` (excluded from normal routing).
  - Retired inaccurate hard-coded `transitNetwork.json` shortcuts (`bus_s12_express`, `bus_215a_corridor`, `feeder_auto_ultadanga_sector_v`, `feeder_auto_newtown_sector_v`) from the active backbone graph.
  - Replaced `"12 min via Shared Auto"` dashboard promo card with the verified OSM bus corridor (`Bidhannagar Road ↔ College More, Sector V` via Bus `S-30A` / `215A/1`), and updated UI copy in `StatusBulletin`, `AboutPage`, and `JourneyPlannerPage`.

### Fixed
- **Zero Fabricated Bus or Shared-Auto Routes:**
  - Removed synthetic `"Local Bus / Arterial Corridor (Route Number Unverified)"` (`fallback_bus_*`), proximity-guessed `"Shared Auto / E-Rickshaw (Direct Corridor)"` (`direct_auto_*`), and fabricated >1.15 km `"Feeder Auto"` Metro/hub legs from both `backend/services/graph_engine.py` and `frontend/src/services/routingService.ts`.
  - Added `matchVerifiedAutoCorridors` / `match_verified_auto_corridors` stand-to-stand shared-auto matching gated strictly on `verification_status === 'VERIFIED'`, `service_status === 'ACTIVE'`, 400m stand proximity, and stop order.
  - Updated mode feasibility and unavailable UI copy to display explicit honest messages (`"No verified direct bus route found."` and `"Shared-auto service not verified for this journey."`) whenever no verified route exists.

- **Map Engine Upgrade (`Leaflet → MapLibre GL JS` + `OpenFreeMap`):**
  - Replaced raster Leaflet tiles with GPU-accelerated vector rendering via `maplibre-gl`, `MapComponent.tsx`, `mapTileConfig.ts`, and `index.css` styling (`@import "maplibre-gl/dist/maplibre-gl.css"`).
  - Configured zero-API-key **OpenFreeMap** vector styles (`positron` for Heritage Cream mode, `dark` for Midnight Indigo mode) backed by OpenStreetMap + OpenMapTiles data, plus automatic OSM raster fallback inside MapLibre and `Map2DFallback.tsx` if WebGL is unavailable.
  - Preserved all transit hub markers, multi-mode route polylines, transfer nodes, Origin/Destination pins, live GPS tracking, map click-to-pick, fullscreen mode, zoom/fit controls, and added smooth camera rotation & optional `0° / 35°` corridor tilt.
- **OSM Base-Map Label Attribution & Data Freshness Audit (v1.1.1):** Audited commercial POI labels on Leaflet base-map tiles (specifically Kankurgachi `P-41, CIT Road`: upstream OpenStreetMap `node/9566133417` still carries `"Kathleen Cake Shop"` from `2023-09-30` while verified live tenant is **The Belgian Waffle Co.**); confirmed zero stale retail POIs exist in local `kolkataPlaces.json`/`kolkataHubs.json` or Service Worker cache (`sw.js` bypasses cross-origin tiles), and added direct upstream OpenStreetMap [`Fix map`](https://www.openstreetmap.org/fixthemap) links inside `mapTileConfig.ts` and `ReportIssueModal.tsx` without altering transit overlays or map provider.

---

## [1.1.0] - 2026-11-28

### Added
- **User-Customisable Liquid Glass Design System:** Settings controls to enable/disable Liquid Glass, choose presets (**Subtle**, **Balanced**, **Strong**), fine-tune background blur (`0–24px`) and surface opacity (`62–96%`), preview contrast live over the Kolkata heritage backdrop, and reset to defaults cleanly (`ThemeContext`, `SettingsPage`).
- **Automatic Android APK Update System:** In-app GitHub Releases updater (`KolkataOneUpdaterPlugin.java`, `updateService.ts`, `UpdateBannerModal.tsx`) featuring SemVer version comparison, verified package (`com.teamakya.kolkataone`) and signing certificate check, download progress indicator, Android 8+ install-permission guidance, and manual **Check for Updates** trigger in Settings.
- **Progressive Web App (PWA) & Network-First Updates:** Web app manifest (`manifest.webmanifest`), Apple touch icon / maskable icons (`public/assets/pwa/`), iPhone Safari **Add to Home Screen** tip, and a network-first Service Worker (`public/sw.js` + `pwaUpdateService.ts`) that delivers fresh Netlify deployments cleanly to existing Home Screen installations without stale asset caching.
- **Post-Update "What's New" Dialog:** Locally tracked per-version changelog modal (`WhatsNewModal.tsx`, `releaseNotes.ts`) shown after upgrading or accessible from Settings.
- **Direct Shared Auto & Last-Mile Evaluation:** Added short-to-medium point-to-point Shared Auto / E-Rickshaw corridor options alongside bus, metro, tram, ferry, taxi, and walking routes.
- **Recent Journeys & Quick Bookmarks:** Local **Recent Journeys** history alongside **Saved Journeys** and one-tap route bookmarking without requiring any account or sign-in (`savedJourneysService.ts`).
- **Bilingual UI (English / বাংলা):** Language switcher in Settings covering primary navigation, planner controls, labels, feedback, and settings (`i18n.ts`).
- **Community Issue Reporting & Data Confidence Badges:** Account-free local **Report Incorrect Information** dialog with optional GitHub Issue draft link (`ReportIssueModal.tsx`), plus transparent **Verified**, **Estimated**, and **Community Reported** badges (`DataConfidenceBadge.tsx`).
- **Team AKYA GitHub Links:** Added verified GitHub profile links for Team AKYA members inside the **Meet the Team** modal and README.

### Changed
- **Expanded Kolkata Gazetteer & Alias Matching:** Indexed `1,113` local Kolkata/Howrah hubs, OSM bus stops, hospitals, colleges, markets, streets, and crossings in `kolkataPlaces.json` with typo-tolerant alias matching.
- **Journey Companion HUD Enhancements:** Upgraded `FloatingNavigationHUD` with next-stage hints, off-corridor warnings, manual step follow, and GPS accuracy feedback.

### Fixed
- **Liquid Glass & Responsive Overlap Audit (PC, Tablet & Mobile):**
  - Eliminated glass text/card bleed-through on floating overlays (autocomplete dropdowns, Journey Companion HUD, modals, sidebar drawer, notification popover, Leaflet map controls/legends, Recharts tooltips, and update banners) via dedicated high-opacity floating tokens (`--k1-bg-header`, `--k1-bg-overlay`, `--k1-bg-popover`) and `document.body` portals.
  - Resolved transform stacking-context traps caused by page/card/modal entrance animations (`backwards` fill-mode and `overflow-x: clip`) and isolated sticky Leaflet map panes below the navigation header.
  - Added viewport-aware upward flipping and height clamping on `LocationSearchInput` so dropdowns never clip off compact PC/laptop (`1024×640`) or mobile screens, plus capture-phase outside-tap dismissal.
  - Prevented `1024px` desktop header nav pill wrapping, auto-closed the mobile drawer when resizing above `1024px`, added compact `max-h-[90dvh]` modal scrolling, kept price labels single-line inside 4-column desktop cards, and fixed Leaflet `_leaflet_pos` unmount errors on rapid tab switching.
- **Routing & Street Disambiguation:**
  - Fixed parallel-road GPS matching (such as Canal West Road vs. Canal East Road) using street-level reverse geocoding and GPS precision display without silent road snapping.
  - Eliminated impractical transit backtracking detours (such as Canal West Road → Phoolbagan Metro Station routing away via Bidhannagar).

---

## [1.0.0] - 2026-11-27

### Added
- Initial public release of **Kolkata One** (Web + signed Capacitor Android APK `com.teamakya.kolkataone`).
- Multimodal transit planning across Kolkata Metro (Blue, Green, Orange, Purple, Yellow Lines), `405` validated bus route directions, Hooghly ferries, Suburban EMU rail, Heritage Tram, shared autos, metered yellow taxis, and walking.
- Heritage Cream & Midnight Indigo themes, Simple Mode, Journey Intelligence Score (JIS) ranking, and interactive Leaflet map.
