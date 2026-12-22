/* global document */
// Points the download buttons at the newest release that has the file. A new
// release is published before its APK is built, and the files were renamed, so
// a fixed releases/latest/download/<name> link would break. Until this runs,
// or if GitHub does not answer, the buttons open the releases page.
const RELEASES =
  'https://api.github.com/repos/hassan-kamel/soft-heart/releases?per_page=10';

export function pickAsset(releases, extension) {
  for (const release of releases) {
    if (release.draft || release.prerelease) continue;
    const asset = release.assets.find(
      (a) => a.state === 'uploaded' && a.name.endsWith(extension),
    );
    if (asset)
      return {
        url: asset.browser_download_url,
        version: release.tag_name,
        megabytes: Math.round(asset.size / 1e6),
      };
  }
  return null;
}

async function linkDownloads() {
  const response = await fetch(RELEASES);
  if (!response.ok) return;
  const releases = await response.json();
  for (const link of document.querySelectorAll('[data-asset]')) {
    const found = pickAsset(releases, link.dataset.asset);
    if (!found) continue;
    link.href = found.url;
    link
      .querySelector('[data-file]')
      .append(` · ${found.version} · ${found.megabytes} MB`);
  }
}

if (typeof document !== 'undefined') linkDownloads().catch(() => {});
