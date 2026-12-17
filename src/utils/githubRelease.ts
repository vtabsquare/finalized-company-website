export interface GitHubTag {
  name: string;
  zipball_url?: string;
  tarball_url?: string;
  commit?: { sha: string; url: string };
  node_id?: string;
}

export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
  content_type?: string;
  size?: number;
}

export interface GitHubRelease {
  id?: number;
  tag_name: string;
  name?: string;
  created_at: string;
  published_at?: string;
  draft?: boolean;
  prerelease?: boolean;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

const STORAGE_PREFIX = 'vtab_desktop_release_';
const CACHE_TTL_MS = 60 * 1000; // 60s cache TTL matching GitHub API max-age

function getTimestamp(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const time = new Date(dateStr).getTime();
  return isNaN(time) ? 0 : time;
}

/**
 * Given releases and tags, pick the latest release strictly based on TIME
 * (publication / creation date), NOT based on version number.
 */
export function pickLatestByTime(
  releases: GitHubRelease[] = [],
  tags: GitHubTag[] = [],
  tagCommitTimes: Record<string, number> = {}
): { version: string | null; release: GitHubRelease | null } {
  // Filter non-draft releases and sort strictly by publication/creation timestamp descending
  const validReleases = (Array.isArray(releases) ? releases : []).filter((r) => !r.draft);
  validReleases.sort((a, b) => {
    const timeA = Math.max(getTimestamp(a.published_at), getTimestamp(a.created_at));
    const timeB = Math.max(getTimestamp(b.published_at), getTimestamp(b.created_at));
    return timeB - timeA;
  });

  const newestRelease = validReleases[0] || null;
  const newestReleaseTime = newestRelease
    ? Math.max(getTimestamp(newestRelease.published_at), getTimestamp(newestRelease.created_at))
    : 0;

  // The first tag returned by GitHub /tags is the most recently created tag in the repository
  const newestTag = Array.isArray(tags) && tags.length > 0 ? tags[0] : null;
  const newestTagTime = newestTag ? (tagCommitTimes[newestTag.name] || 0) : 0;

  // If the newest git tag was created more recently than the newest release, use that tag
  if (newestTag && newestTagTime > newestReleaseTime) {
    const matching = validReleases.find((r) => r.tag_name === newestTag.name) || null;
    return {
      version: newestTag.name,
      release: matching || newestRelease,
    };
  }

  if (newestRelease) {
    return {
      version: newestRelease.tag_name,
      release: newestRelease,
    };
  }

  if (newestTag) {
    return {
      version: newestTag.name,
      release: null,
    };
  }

  return { version: null, release: null };
}

export function getCachedRelease(): { version: string | null; downloadUrl: string | null } {
  try {
    if (typeof window === 'undefined') return { version: null, downloadUrl: null };
    const savedTime = parseInt(sessionStorage.getItem(`${STORAGE_PREFIX}time`) || localStorage.getItem(`${STORAGE_PREFIX}time`) || '0', 10);
    if (!savedTime || Date.now() - savedTime > CACHE_TTL_MS) {
      return { version: null, downloadUrl: null };
    }
    const version = sessionStorage.getItem(`${STORAGE_PREFIX}version`) || localStorage.getItem(`${STORAGE_PREFIX}version`);
    const downloadUrl = sessionStorage.getItem(`${STORAGE_PREFIX}url`) || localStorage.getItem(`${STORAGE_PREFIX}url`);
    if (!downloadUrl || !downloadUrl.toLowerCase().endsWith('.exe')) {
      return { version: null, downloadUrl: null };
    }
    return { version, downloadUrl };
  } catch {
    return { version: null, downloadUrl: null };
  }
}

export function setCachedRelease(version: string, downloadUrl?: string): void {
  try {
    if (typeof window === 'undefined') return;
    const now = Date.now().toString();
    sessionStorage.setItem(`${STORAGE_PREFIX}time`, now);
    localStorage.setItem(`${STORAGE_PREFIX}time`, now);
    if (version) {
      sessionStorage.setItem(`${STORAGE_PREFIX}version`, version);
      localStorage.setItem(`${STORAGE_PREFIX}version`, version);
    }
    if (downloadUrl) {
      sessionStorage.setItem(`${STORAGE_PREFIX}url`, downloadUrl);
      localStorage.setItem(`${STORAGE_PREFIX}url`, downloadUrl);
    }
  } catch {
    // Ignore storage exceptions
  }
}

function normalizeVersion(tag: string): string {
  const trimmed = tag.trim();
  return trimmed.startsWith('v') ? trimmed : `v${trimmed}`;
}

function findExeAsset(release?: GitHubRelease | null): GitHubReleaseAsset | null {
  if (!release || !Array.isArray(release.assets)) return null;
  return (
    release.assets.find(
      (a) => typeof a.name === 'string' && a.name.toLowerCase().endsWith('.exe') && Boolean(a.browser_download_url)
    ) || null
  );
}

/**
 * Pick the newest published (non-draft, non-prerelease) GitHub Release that includes a .exe asset.
 */
export function pickLatestReleaseWithExe(releases: GitHubRelease[] = []): {
  version: string | null;
  downloadUrl: string | null;
} {
  const candidates = (Array.isArray(releases) ? releases : [])
    .filter((r) => !r.draft && !r.prerelease && Boolean(findExeAsset(r)))
    .sort((a, b) => {
      const timeA = Math.max(getTimestamp(a.published_at), getTimestamp(a.created_at));
      const timeB = Math.max(getTimestamp(b.published_at), getTimestamp(b.created_at));
      return timeB - timeA;
    });

  const best = candidates[0] || null;
  const exe = findExeAsset(best);
  if (!best || !exe?.browser_download_url) {
    return { version: null, downloadUrl: null };
  }

  return {
    version: normalizeVersion(best.tag_name),
    downloadUrl: exe.browser_download_url,
  };
}

/**
 * Fetches the latest desktop release (.exe installer and version) strictly from GitHub Releases
 * (ignoring raw tags, drafts, prereleases, and releases without an .exe installer).
 */
export async function fetchLatestDesktopRelease(
  repo: string = 'vtabsquare/Reporting-tool-desktop-releases',
  fallbackVersion: string = 'v6.0.0',
  fallbackUrl: string = 'https://github.com/vtabsquare/Reporting-tool-desktop-releases/releases/latest'
): Promise<{ version: string; downloadUrl: string }> {
  const headers = { Accept: 'application/vnd.github.v3+json' };

  try {
    const [latestRes, releasesRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers }).catch(() => null),
      fetch(`https://api.github.com/repos/${repo}/releases?per_page=15`, { headers }).catch(() => null),
    ]);

    if (latestRes && latestRes.ok) {
      const latestRelease: GitHubRelease = await latestRes.json();
      const latestExe = findExeAsset(latestRelease);
      if (!latestRelease.draft && !latestRelease.prerelease && latestExe?.browser_download_url) {
        const version = normalizeVersion(latestRelease.tag_name);
        const downloadUrl = latestExe.browser_download_url;
        setCachedRelease(version, downloadUrl);
        return { version, downloadUrl };
      }
    }

    if (releasesRes && releasesRes.ok) {
      const releases: GitHubRelease[] = await releasesRes.json();
      const picked = pickLatestReleaseWithExe(releases);
      if (picked.version && picked.downloadUrl) {
        setCachedRelease(picked.version, picked.downloadUrl);
        return { version: picked.version, downloadUrl: picked.downloadUrl };
      }
    }

    // Fallback for local dev when GitHub REST API hits unauthenticated IP rate limits
    if (typeof window !== 'undefined') {
      const localRes = await fetch(`/__api/desktop-release?repo=${encodeURIComponent(repo)}`).catch(() => null);
      if (localRes && localRes.ok) {
        const data = await localRes.json();
        if (data?.version && data?.downloadUrl && String(data.downloadUrl).toLowerCase().endsWith('.exe')) {
          const version = normalizeVersion(String(data.version));
          const downloadUrl = String(data.downloadUrl);
          setCachedRelease(version, downloadUrl);
          return { version, downloadUrl };
        }
      }
    }
  } catch (error) {
    console.warn('[githubRelease] Failed to fetch latest release from GitHub:', error);
  }

  return { version: fallbackVersion, downloadUrl: fallbackUrl };
}
