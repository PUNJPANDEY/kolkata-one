export interface ReleaseNoteEntry {
  version: string;
  releaseDate: string;
  title: string;
  newFeatures: string[];
  improvements: string[];
  bugFixes: string[];
}

export const CURRENT_APP_VERSION = '1.1.2';
export const ACK_VERSION_KEY = 'kolkata_one_last_ack_version_v1';

export const RELEASE_NOTES: Record<string, ReleaseNoteEntry> = {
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
