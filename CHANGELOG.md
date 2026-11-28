# Changelog

All notable changes to **Kolkata One** by **Team AKYA** are documented in this file.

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
