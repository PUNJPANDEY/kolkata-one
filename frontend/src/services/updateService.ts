import { Capacitor, registerPlugin } from '@capacitor/core';
import { isNewerVersion, parseSemver } from './semver';
import { CURRENT_APP_VERSION } from './releaseNotes';

export const GITHUB_RELEASES_API =
  'https://api.github.com/repos/PUNJPANDEY/kolkata-one/releases';
export const GITHUB_RELEASES_PAGE =
  'https://github.com/PUNJPANDEY/kolkata-one/releases';
export const ALLOWED_APK_URL_PREFIX =
  'https://github.com/PUNJPANDEY/kolkata-one/releases/download/';

const UPDATE_CACHE_KEY = 'kolkata_one_update_check_v1';
const DISMISSED_UPDATE_VERSION_KEY = 'kolkata_one_dismissed_update_version_v1';
const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000;
let inFlightCheck: Promise<{ update: AvailableUpdateInfo | null; error?: string; fromCache?: boolean }> | null = null;

export interface AuthoritativeReleaseInfo {
  versionName: string;
  versionCode: number;
  tagName: string;
  releaseTitle: string;
  releaseDescription: string;
  releaseNotes: string[];
  releaseDate: string;
  apkDownloadUrl: string;
  webUpdateUrl: string;
  releaseUrl: string;
  releaseStatus: string;
}

export function isUpdateDismissedForVersion(latestVersion: string): boolean {
  if (typeof localStorage === 'undefined' || !latestVersion) return false;
  try {
    const dismissed = localStorage.getItem(DISMISSED_UPDATE_VERSION_KEY);
    if (!dismissed) return false;
    // Dismissed only if the dismissed version is equal to or newer than latestVersion
    return !isNewerVersion(latestVersion, dismissed);
  } catch {
    return false;
  }
}

export function dismissUpdateForVersion(latestVersion: string): void {
  if (typeof localStorage === 'undefined' || !latestVersion) return;
  try {
    localStorage.setItem(DISMISSED_UPDATE_VERSION_KEY, latestVersion.replace(/^v/i, '').trim());
  } catch {
    // Ignore storage quota errors
  }
}

export interface InstalledAppInfo {
  packageName: string;
  versionName: string;
  versionCode: number;
  isNativeAndroid: boolean;
}

export interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

export interface GitHubReleaseRecord {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

export interface AvailableUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  releaseTitle: string;
  releaseNotes: string;
  releaseUrl: string;
  apkDownloadUrl: string | null;
  apkSizeBytes: number;
  publishedAt?: string;
  hasUpdate: boolean;
}

export interface UpdaterProgressEvent {
  receivedBytes: number;
  totalBytes: number;
  percent: number;
}

interface KolkataOneUpdaterNative {
  getAppVersion(): Promise<{
    packageName: string;
    versionName: string;
    versionCode: number;
    certSha256: string;
  }>;
  canRequestPackageInstalls(): Promise<{ canInstall: boolean }>;
  openUnknownSourcesSettings(): Promise<void>;
  downloadAndVerifyApk(options: {
    url: string;
    expectedVersion?: string;
  }): Promise<{
    filePath: string;
    packageName: string;
    versionName: string;
    sizeBytes: number;
    verified: boolean;
  }>;
  installDownloadedApk(options: {
    filePath: string;
  }): Promise<{ needsPermission?: boolean; started?: boolean }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: UpdaterProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const NativeUpdater = registerPlugin<KolkataOneUpdaterNative>('KolkataOneUpdater');

export function isAllowedApkAssetUrl(url: string): boolean {
  return (
    typeof url === 'string' &&
    url.startsWith(ALLOWED_APK_URL_PREFIX) &&
    url.toLowerCase().endsWith('.apk')
  );
}

export async function getInstalledAppInfo(): Promise<InstalledAppInfo> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
    try {
      const nativeInfo = await NativeUpdater.getAppVersion();
      return {
        packageName: nativeInfo.packageName || 'com.teamakya.kolkataone',
        versionName: nativeInfo.versionName || CURRENT_APP_VERSION,
        versionCode: Number(nativeInfo.versionCode) || 2,
        isNativeAndroid: true,
      };
    } catch {
      return {
        packageName: 'com.teamakya.kolkataone',
        versionName: CURRENT_APP_VERSION,
        versionCode: 2,
        isNativeAndroid: true,
      };
    }
  }
  return {
    packageName: 'com.teamakya.kolkataone',
    versionName: CURRENT_APP_VERSION,
    versionCode: 2,
    isNativeAndroid: false,
  };
}

export function pickReleaseUpdateInfo(
  releases: GitHubReleaseRecord[],
  currentVersion: string,
  includePrereleases = false
): AvailableUpdateInfo | null {
  if (!Array.isArray(releases) || releases.length === 0) return null;

  const valid = releases.filter((r) => {
    if (!r || r.draft) return false;
    if (!includePrereleases && r.prerelease) return false;
    return parseSemver(r.tag_name || '') !== null;
  });

  if (valid.length === 0) return null;

  valid.sort((a, b) => {
    const va = parseSemver(a.tag_name || '')!;
    const vb = parseSemver(b.tag_name || '')!;
    if (va.major !== vb.major) return vb.major - va.major;
    if (va.minor !== vb.minor) return vb.minor - va.minor;
    return vb.patch - va.patch;
  });

  const latest = valid[0];
  const latestSemver = parseSemver(latest.tag_name || '')!;
  const latestVersion = `${latestSemver.major}.${latestSemver.minor}.${latestSemver.patch}`;
  const assets = Array.isArray(latest.assets) ? latest.assets : [];
  const apkAsset = assets.find(
    (a) => typeof a?.browser_download_url === 'string' && isAllowedApkAssetUrl(a.browser_download_url)
  );

  const hasUpdate = isNewerVersion(latestVersion, currentVersion);

  return {
    currentVersion,
    latestVersion,
    releaseTitle: latest.name || `Kolkata One v${latestVersion}`,
    releaseNotes: (latest.body || '').trim() || 'Stability improvements, routing upgrades & UI refinements.',
    releaseUrl: latest.html_url || GITHUB_RELEASES_PAGE,
    apkDownloadUrl: apkAsset?.browser_download_url || null,
    apkSizeBytes: Number(apkAsset?.size) || 0,
    publishedAt: latest.published_at,
    hasUpdate,
  };
}

export async function checkForAppUpdate(options?: {
  force?: boolean;
  fetchFn?: typeof fetch;
}): Promise<{ update: AvailableUpdateInfo | null; error?: string; fromCache?: boolean }> {
  const force = options?.force ?? false;
  const fetchFn = options?.fetchFn ?? (typeof fetch !== 'undefined' ? fetch : undefined);

  if (!force && !options?.fetchFn && inFlightCheck) {
    return inFlightCheck;
  }

  const runCheck = async (): Promise<{ update: AvailableUpdateInfo | null; error?: string; fromCache?: boolean }> => {
    const installed = await getInstalledAppInfo();

    if (!force && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(UPDATE_CACHE_KEY);
        if (raw) {
          const cached = JSON.parse(raw) as { checkedAt: number; releases: GitHubReleaseRecord[] };
          if (Date.now() - cached.checkedAt < CHECK_COOLDOWN_MS && Array.isArray(cached.releases)) {
            return {
              update: pickReleaseUpdateInfo(cached.releases, installed.versionName),
              fromCache: true,
            };
          }
        }
      } catch {
        // Ignore corrupt cache
      }
    }

    if (!fetchFn) {
      return { update: null, error: 'Network fetch unavailable.' };
    }

    const withTimeout = (): AbortSignal | undefined =>
      typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(5000) : undefined;

    try {
      const res = await fetchFn(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: withTimeout(),
      });
      if (res.ok) {
        const releases = (await res.json()) as GitHubReleaseRecord[];
        if (typeof localStorage !== 'undefined' && Array.isArray(releases)) {
          localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify({ checkedAt: Date.now(), releases }));
        }
        return { update: pickReleaseUpdateInfo(releases, installed.versionName) };
      }
      // If GitHub API returns 403/5xx, fall back strictly to published official manifest/endpoint
      const fallback = await fetchPublishedManifestUpdate(fetchFn, installed.versionName, withTimeout());
      if (fallback) return { update: fallback };
      return {
        update: null,
        error: res.status === 403 ? 'GitHub API rate limit reached; try again later.' : `Update check HTTP ${res.status}`,
      };
    } catch (err) {
      const fallback = await fetchPublishedManifestUpdate(fetchFn, installed.versionName, withTimeout());
      if (fallback) return { update: fallback };
      return {
        update: null,
        error: err instanceof Error ? err.message : 'Unable to reach GitHub Releases while offline.',
      };
    }
  };

  if (!force && !options?.fetchFn) {
    inFlightCheck = runCheck().finally(() => {
      inFlightCheck = null;
    });
    return inFlightCheck;
  }
  return runCheck();
}

async function fetchPublishedManifestUpdate(
  fetchFn: typeof fetch,
  currentVersion: string,
  signal?: AbortSignal
): Promise<AvailableUpdateInfo | null> {
  const urls = Capacitor.isNativePlatform()
    ? ['https://kolkata-one.netlify.app/api/releases/latest', 'https://kolkata-one.netlify.app/release-manifest.json']
    : ['/api/releases/latest', '/release-manifest.json'];

  for (const url of urls) {
    try {
      const res = await fetchFn(url, { cache: 'no-store', signal });
      if (!res.ok) continue;
      const m = (await res.json()) as Partial<AuthoritativeReleaseInfo>;
      if (!m || m.releaseStatus !== 'published' || !m.versionName) continue;
      const parsed = parseSemver(m.versionName);
      if (!parsed) continue;
      const latestVersion = `${parsed.major}.${parsed.minor}.${parsed.patch}`;
      const hasUpdate = isNewerVersion(latestVersion, currentVersion);
      return {
        currentVersion,
        latestVersion,
        releaseTitle: m.releaseTitle || `Kolkata One v${latestVersion}`,
        releaseNotes:
          (Array.isArray(m.releaseNotes) && m.releaseNotes.length > 0
            ? m.releaseNotes.join(' • ')
            : m.releaseDescription) || 'Stability improvements, routing upgrades & UI refinements.',
        releaseUrl: m.releaseUrl || GITHUB_RELEASES_PAGE,
        apkDownloadUrl: m.apkDownloadUrl && isAllowedApkAssetUrl(m.apkDownloadUrl) ? m.apkDownloadUrl : null,
        apkSizeBytes: 0,
        publishedAt: m.releaseDate,
        hasUpdate,
      };
    } catch {
      // Try next source
    }
  }
  return null;
}

export async function fetchAuthoritativeReleaseInfo(): Promise<AuthoritativeReleaseInfo> {
  const baseUrl = Capacitor.isNativePlatform() ? 'https://kolkata-one.netlify.app' : '';
  for (const url of [`${baseUrl}/api/releases/latest`, `${baseUrl}/release-manifest.json`]) {
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(3500) : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as AuthoritativeReleaseInfo;
        if (data?.versionName) return data;
      }
    } catch {
      // try next
    }
  }
  return {
    versionName: CURRENT_APP_VERSION,
    versionCode: 3,
    tagName: `v${CURRENT_APP_VERSION}`,
    releaseTitle: `Kolkata One v${CURRENT_APP_VERSION}`,
    releaseDescription: 'Smart urban mobility updates for Kolkata & Howrah.',
    releaseNotes: ['Includes verified transit datasets, MapLibre vector maps, and reliability enhancements.'],
    releaseDate: '2026-11-29',
    apkDownloadUrl: `https://github.com/PUNJPANDEY/kolkata-one/releases/download/v${CURRENT_APP_VERSION}/KolkataOne-v${CURRENT_APP_VERSION}.apk`,
    webUpdateUrl: 'https://kolkata-one.netlify.app/?update=1',
    releaseUrl: `https://github.com/PUNJPANDEY/kolkata-one/releases/tag/v${CURRENT_APP_VERSION}`,
    releaseStatus: 'candidate',
  };
}

export async function downloadAndPrepareNativeApk(
  apkUrl: string,
  expectedVersion: string,
  onProgress?: (pct: number) => void
): Promise<{ filePath: string; needsPermission: boolean }> {
  if (!isAllowedApkAssetUrl(apkUrl)) {
    throw new Error('Rejected untrusted APK download URL.');
  }
  const listener = await NativeUpdater.addListener('downloadProgress', (ev) => {
    onProgress?.(ev.percent);
  });
  try {
    const dl = await NativeUpdater.downloadAndVerifyApk({
      url: apkUrl,
      expectedVersion,
    });
    const perm = await NativeUpdater.canRequestPackageInstalls();
    return { filePath: dl.filePath, needsPermission: !perm.canInstall };
  } finally {
    await listener.remove();
  }
}

export async function triggerNativeApkInstall(filePath: string): Promise<'started' | 'needs_permission'> {
  const res = await NativeUpdater.installDownloadedApk({ filePath });
  return res.needsPermission ? 'needs_permission' : 'started';
}

export async function openAndroidInstallPermissionSettings(): Promise<void> {
  await NativeUpdater.openUnknownSourcesSettings();
}
