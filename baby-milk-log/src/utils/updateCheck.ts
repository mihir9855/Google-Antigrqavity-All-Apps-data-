export const APP_VERSION: string = import.meta.env.VITE_APP_VERSION || '1.0.0';
export const APP_BUILD: number = Number(import.meta.env.VITE_APP_BUILD) || 1;

export const GITHUB_RELEASE_API_URL =
  'https://api.github.com/repos/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/tags/milkbloom-latest';

export const DIRECT_APK_URL =
  'https://github.com/mihir9855/Google-Antigrqavity-All-Apps-data-/releases/download/milkbloom-latest/MilkBloom.apk';

export interface AppUpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  currentBuild: number;
  latestVersion: string;
  latestBuild: number;
  apkUrl: string;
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

export function parseReleaseUpdateInfo(
  release: GitHubReleasePayload,
  currentVersion = APP_VERSION,
  currentBuild = APP_BUILD
): AppUpdateInfo {
  const body = release.body ?? '';
  const name = release.name ?? '';

  let latestBuild = 0;
  let latestVersion = currentVersion;

  const jsonMatch = body.match(/\{"version"\s*:\s*"([^"]+)"\s*,\s*"build"\s*:\s*(\d+)\}/);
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
  const apkUrl = apkAsset?.browser_download_url || DIRECT_APK_URL;

  return {
    hasUpdate: latestBuild > currentBuild,
    currentVersion,
    currentBuild,
    latestVersion,
    latestBuild,
    apkUrl,
  };
}

export async function checkForAppUpdate(): Promise<AppUpdateInfo | null> {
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
