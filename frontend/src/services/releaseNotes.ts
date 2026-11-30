export interface ReleaseNoteEntry {
  version: string;
  releaseDate: string;
  title: string;
  newFeatures: string[];
  improvements: string[];
  bugFixes: string[];
}

export const CURRENT_APP_VERSION = '1.2.0';
export const ACK_VERSION_KEY = 'kolkata_one_last_ack_version_v1';

export const RELEASE_NOTES: Record<string, ReleaseNoteEntry> = {
  '1.2.0': {
    version: '1.2.0',
    releaseDate: '2026-11-30',
    title: 'Modular Shared-Auto Routing Engine Rebuild',
    newFeatures: [
      'Rebuilt the shared-auto routing engine into a modular authoritative directed-graph subsystem (backend/services/routing/ and server-side Netlify Functions routing module).',
      'Added independent Route Availability Confidence and Fare Confidence badges plus structured Shared-Auto Coverage Notices when an origin or destination lies outside the 950m audited stand radius.',
      'Added /api/v1.2/journeys/plan returning structured diagnostics alongside options[] without breaking /api/journeys/plan compatibility.',
    ],
    improvements: [
      'Retired the duplicated 2,800-line browser-side routing solver in frontend/src/services/routingService.ts in favor of a thin, schema-validated API client preserving Capacitor native API routing.',
      'Isolated MapComponent inside MapErrorBoundary so route discovery and journey details work independently of MapLibre, WebGL, or map tile failures.',
      'Guaranteed direct shared-auto preservation in the primary route grid without top-3 truncation.',
    ],
    bugFixes: [
      'Fixed Metro -> Auto suppression when Auto -> Metro candidates existed and removed the single-candidate Auto + Metro bottleneck.',
      'Fixed Auto -> Bus and Bus -> Auto suppression while adding an anti-redundant-transfer guard so commuters are never told to take an auto to board the exact same direct bus already serving their origin.',
      'Ensured unknown shared-auto fares never render as ₹0 or Free and never suppress valid routes in JIS ranking.',
    ],
  },
  '1.1.3': {
    version: '1.1.3',
    releaseDate: '2026-11-30',
    title: 'Shared-Auto Routing Reliability & UI Discovery',
    newFeatures: [
      'Added mode-diverse option selection in the main results grid plus a Show all transit options toggle so Shared Auto routes are never pushed out by multiple bus numbers.',
      'Added symmetrical Bus + Shared Auto multimodal pairing alongside Shared Auto + Bus for off-corridor trips.',
    ],
    improvements: [
      'Unified shared-auto stand snapping radius to 950m with anti-backtracking and monotonic forward-progress checks across non-hub Kolkata locations.',
      'Re-audited all 12 shared-auto corridors across Kolkata & Salt Lake with transparent VERIFIED vs PARTIALLY_VERIFIED labels and non-official fare estimation methods.',
    ],
    bugFixes: [
      'Stopped duplicate overlapping 1-transfer auto routes when a direct shared-auto corridor already serves the journey.',
      'Blocked backwards Auto + Metro detours where a direct short-walk Metro line already connects both stops.',
      'Fixed unavailable fares so missing union fares render as Fare Unavailable and never display as ₹0 or Free.',
    ],
  },
  '1.1.2': {
    version: '1.1.2',
    releaseDate: '2026-11-29',
    title: 'In-App Updates & Platform Reliability',
    newFeatures: [
      'Replaced push-based update announcements with automatic in-app update notices on launch and resume when a newer published stable release is detected.',
      'Added Check for Updates (invoking the manual update workflow without auto-downloading) and Maybe Later (persisting dismissal per version until a newer stable version ships).',
    ],
    improvements: [
      'Removed FCM/VAPID push-only code, dependencies, serverless endpoints, and workflows while keeping unrelated functionality and network-first PWA updates.',
      'Added network-first release-manifest caching in the Service Worker so PWA installations discover new releases reliably.',
      'Preserved MapLibre GL JS vector maps, 2D fallback, verified transit datasets, and active turn-by-turn navigation without update modal interruptions.',
    ],
    bugFixes: [
      'Excluded draft and prerelease GitHub Releases, deduplicated repeated checks with a 6-hour cooldown, and handled offline/stale responses without false update prompts.',
    ],
  },
  '1.1.1': {
    version: '1.1.1',
    releaseDate: '2026-11-29',
    title: 'Transit Route Accuracy & Reliability Update',
    newFeatures: [
      'Added explicit verification provenance and service status metadata (VERIFIED, PARTIALLY_VERIFIED, UNVERIFIED, INACTIVE) across all transit datasets.',
      'Added dedicated stand-to-stand shared-auto registry (kolkataAutos.json) requiring verified coordinates and stop ordering.',
    ],
    improvements: [
      'Removed unverified fallback bus corridors, proximity-based direct auto guesses, and fabricated feeder-auto station legs.',
      'Re-audited 405 OSM bus directions: kept 388 intact routes verified, cleaned duplicate same-name stops, and excluded 17 incomplete-stop express highway gaps.',
      'Cleared inaccurate summary bus/auto entries (such as conflated S-12/AC-12 and incorrect 215A stop lists) from the backbone graph.',
    ],
    bugFixes: [
      'Fixed unavailable bus and shared-auto queries to display honest messages ("No verified direct bus route found." / "Shared-auto service not verified for this journey.") instead of synthetic routes.',
    ],
  },
  '1.1.0': {
    version: '1.1.0',
    releaseDate: '2026-11-28',
    title: 'Liquid Glass, Practical Auto & Metro Routing, & Automatic Updates',
    newFeatures: [
      'User-customisable Liquid Glass design system with Settings controls for Enable/Disable, Intensity (Subtle, Balanced, Strong), Background Blur, Transparency, Live Preview, and Reset to Default.',
      'In-app Android APK update checker (via public GitHub Releases) with SemVer version comparison, verified package/signature check, streaming download progress, and safe Android installer handoff.',
      "What's New post-update release notes dialog stored locally per acknowledged version.",
      'Recent Journeys history alongside saved routes and one-tap route bookmarking without needing an account.',
      'Report Incorrect Information modal with Verified, Estimated, and Community Reported data-confidence labels.',
      'Bengali (বাংলা) language support across navigation, route planner, fares, and Settings alongside English.',
      'Automatic network-first website update service worker for iPhone Home Screen PWA installations.',
    ],
    improvements: [
      'Expanded Kolkata location autocomplete to index 400+ verified bus stops, localities, hospitals, colleges, markets, and major crossings with alternate spelling matching.',
      'Added direct Shared Auto / E-Rickshaw evaluation and last-mile stand guidance for short-to-medium point-to-point trips.',
      'Enhanced Journey Companion HUD with next-stage highlights, off-corridor warnings, and manual GPS accuracy visibility.',
    ],
    bugFixes: [
      'Fixed GPS road matching between nearby parallel canal roads (such as Canal West Road vs Canal East Road) using street-level reverse geocoding and GPS accuracy radius checks without silent road snapping.',
      'Fixed impractical transit backtracking detours (such as routing away toward Bidhannagar when travelling from Canal West Road to Phoolbagan Metro Station).',
    ],
  },
};

export function getReleaseNoteForVersion(version: string): ReleaseNoteEntry {
  const clean = version.replace(/^v/i, '').trim();
  return (
    RELEASE_NOTES[clean] || {
      version: clean,
      releaseDate: 'Latest Release',
      title: `Kolkata One v${clean}`,
      newFeatures: ['Updated Kolkata One build installed cleanly.'],
      improvements: ['Includes latest transit datasets and reliability fixes.'],
      bugFixes: [],
    }
  );
}
