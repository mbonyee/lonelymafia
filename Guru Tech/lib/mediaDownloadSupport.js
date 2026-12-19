export const MEDIA_DOWNLOAD_PLATFORMS = Object.freeze([
  { id: 'youtube', label: 'YouTube', hosts: ['youtube.com', 'youtu.be'] },
  { id: 'tiktok', label: 'TikTok', hosts: ['tiktok.com'] },
  { id: 'instagram', label: 'Instagram', hosts: ['instagram.com', 'instagr.am'] },
  { id: 'facebook', label: 'Facebook', hosts: ['facebook.com', 'fb.watch'] },
  { id: 'twitter', label: 'X/Twitter', hosts: ['x.com', 'twitter.com', 't.co'] },
  { id: 'pinterest', label: 'Pinterest', hosts: ['pinterest.com', 'pin.it'] },
  { id: 'threads', label: 'Threads', hosts: ['threads.net', 'threads.com'] },
  { id: 'douyin', label: 'Douyin', hosts: ['douyin.com', 'iesdouyin.com'] },
  { id: 'bilibili', label: 'Bilibili', hosts: ['bilibili.com', 'b23.tv'] },
  { id: 'capcut', label: 'CapCut', hosts: ['capcut.com'] },
  { id: 'snackvideo', label: 'SnackVideo', hosts: ['snackvideo.com'] },
  { id: 'spotify', label: 'Spotify', hosts: ['spotify.com'] },
  { id: 'soundcloud', label: 'SoundCloud', hosts: ['soundcloud.com'] },
  { id: 'applemusic', label: 'Apple Music', hosts: ['music.apple.com'] }
]);

export const MEDIA_DOWNLOAD_PLATFORM_LABELS = MEDIA_DOWNLOAD_PLATFORMS
  .map(({ label }) => label)
  .join(', ');

export function classifyMediaUrl(input) {
  let url;
  try {
    url = new URL(String(input || '').trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
  return MEDIA_DOWNLOAD_PLATFORMS.find(({ hosts }) => hosts.some((host) => (
    hostname === host || hostname.endsWith(`.${host}`)
  ))) || null;
}
