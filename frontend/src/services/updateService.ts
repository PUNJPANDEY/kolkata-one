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
const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000;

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

  try {
    const res = await fetchFn(GITHUB_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) {
      return {
        update: null,
        error: res.status === 403 ? 'GitHub API rate limit reached; try again later.' : `Update check HTTP ${res.status}`,
      };
    }
    const releases = (await res.json()) as GitHubReleaseRecord[];
    if (typeof localStorage !== 'undefined' && Array.isArray(releases)) {
      localStorage.setItem(UPDATE_CACHE_KEY, JSON.stringify({ checkedAt: Date.now(), releases }));
    }
    return { update: pickReleaseUpdateInfo(releases, installed.versionName) };
  } catch (err) {
    return {
      update: null,
      error: err instanceof Error ? err.message : 'Unable to reach GitHub Releases while offline.',
    };
  }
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
