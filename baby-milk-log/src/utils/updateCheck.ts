import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';

export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';
export const APP_BUILD: number = Number(import.meta.env.VITE_APP_BUILD) || 1;

export const VERSION_JSON_URL =
  'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/milkbloom-latest/version.json';

export const GITHUB_RELEASE_API_URL =
  'https://api.github.com/repos/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/tags/milkbloom-latest';

export const DIRECT_APK_URL =
  'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/milkbloom-latest/MilkBloom.apk';

export const DIRECT_OTA_ZIP_URL =
  'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/milkbloom-latest/milkbloom-web.zip';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  currentBuild: number;
  latestVersion: string;
  latestBuild: number;
  apkUrl: string;
  zipUrl: string;
}

export interface VersionManifestPayload {
  version?: string;
  build?: number;
  apkUrl?: string;
  zipUrl?: string;
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  name?: string;
  body?: string;
  assets?: GitHubReleaseAsset[];
}

export function parseVersionManifest(
  manifest: VersionManifestPayload,
  currentVersion = APP_VERSION,
  currentBuild = APP_BUILD
): AppUpdateInfo {
  const latestBuild = Number(manifest.build) || 0;
  const latestVersion = manifest.version?.trim() || currentVersion;
  return {
    hasUpdate: latestBuild > currentBuild,
    currentVersion,
    currentBuild,
    latestVersion,
    latestBuild,
    apkUrl: manifest.apkUrl || DIRECT_APK_URL,
    zipUrl: manifest.zipUrl || DIRECT_OTA_ZIP_URL,
  };
}

export function parseReleaseUpdateInfo(
  release: GitHubReleasePayload,
  currentVersion = APP_VERSION,
  currentBuild = APP_BUILD
): AppUpdateInfo {
  const body = release.body ?? '';
  const name = release.name ?? '';

  let latestBuild = 0;
  let latestVersion = currentVersion;

  const jsonMatch = body.match(/\{"version"\s*:\s*"([^"]+)"\s*,\s*"build"\s*:\s*(\d+)[^}]*\}/);
  if (jsonMatch) {
    latestVersion = jsonMatch[1];
    latestBuild = Number(jsonMatch[2]) || 0;
  } else {
    const buildMatch = `${name} ${body}`.match(/build[:\s]+(\d+)/i);
    if (buildMatch) {
      latestBuild = Number(buildMatch[1]) || 0;
    }
    const verMatch = `${name} ${body}`.match(/v(\d+\.\d+\.\d+)/i);
    if (verMatch) {
      latestVersion = verMatch[1];
    }
  }

  const apkAsset = release.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk'));
  const zipAsset = release.assets?.find((a) => a.name?.toLowerCase().endsWith('.zip'));
  const apkUrl = apkAsset?.browser_download_url || DIRECT_APK_URL;
  const zipUrl = zipAsset?.browser_download_url || DIRECT_OTA_ZIP_URL;

  return {
    hasUpdate: latestBuild > currentBuild,
    currentVersion,
    currentBuild,
    latestVersion,
    latestBuild,
    apkUrl,
    zipUrl,
  };
}

export async function notifyOtaAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // Ignore on non-OTA native dev builds
  }
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
  // Prefer direct release asset version.json via CapacitorHttp on native Android (no CORS, no 60/hr API limit)
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await CapacitorHttp.get({
        url: `${VERSION_JSON_URL}?t=${Date.now()}`,
        headers: { Accept: 'application/json' },
      });
      if (res.status >= 200 && res.status < 300 && res.data) {
        const parsed =
          typeof res.data === 'string'
            ? (JSON.parse(res.data) as VersionManifestPayload)
            : (res.data as VersionManifestPayload);
        const info = parseVersionManifest(parsed);
        try {
          const cur = await CapacitorUpdater.current();
          if (cur.bundle?.version && cur.bundle.version === info.latestVersion) {
            return { ...info, hasUpdate: false };
          }
        } catch {
          // Ignore current() read failure
        }
        return info;
      }
    } catch {
      // Fall back to GitHub REST API below
    }
  }

  try {
    const res = await fetch(GITHUB_RELEASE_API_URL, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GitHubReleasePayload;
    return parseReleaseUpdateInfo(data);
  } catch {
    return null;
  }
}

export async function downloadAndQueueOtaUpdate(
  info: AppUpdateInfo
): Promise<{ bundleId: string } | null> {
  if (!Capacitor.isNativePlatform() || !info.hasUpdate || !info.zipUrl) {
    return null;
  }
  try {
    const bundle = await CapacitorUpdater.download({
      url: info.zipUrl,
      version: info.latestVersion,
    });
    await CapacitorUpdater.next({ id: bundle.id });
    return { bundleId: bundle.id };
  } catch {
    return null;
  }
}

export async function applyOtaBundleNow(bundleId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  await CapacitorUpdater.set({ id: bundleId });
}
