import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMediaUrl, MEDIA_DOWNLOAD_PLATFORMS, MEDIA_DOWNLOAD_PLATFORM_LABELS } from '../Guru Tech/lib/mediaDownloadSupport.js';
import { getCategoryCommands } from '../Guru Tech/lib/menuNavigation.js';

const examples = [
  ['https://youtu.be/dQw4w9WgXcQ', 'youtube'],
  ['https://vt.tiktok.com/abc123/', 'tiktok'],
  ['https://www.instagram.com/reel/example/', 'instagram'],
  ['https://fb.watch/example/', 'facebook'],
  ['https://x.com/user/status/123', 'twitter'],
  ['https://pin.it/example', 'pinterest'],
  ['https://www.threads.net/@user/post/example', 'threads'],
  ['https://v.douyin.com/example/', 'douyin'],
  ['https://b23.tv/example', 'bilibili'],
  ['https://www.capcut.com/template/example', 'capcut'],
  ['https://www.snackvideo.com/@user/video/example', 'snackvideo'],
  ['https://open.spotify.com/track/example', 'spotify'],
  ['https://soundcloud.com/artist/track', 'soundcloud'],
  ['https://music.apple.com/us/album/example', 'applemusic']
];

test('universal downloader recognizes every documented social, video, and music domain', () => {
  for (const [url, expected] of examples) {
    assert.equal(classifyMediaUrl(url)?.id, expected, `failed to classify ${url}`);
  }
  assert.equal(MEDIA_DOWNLOAD_PLATFORMS.length, examples.length);
  for (const [, id] of examples) {
    assert.ok(MEDIA_DOWNLOAD_PLATFORM_LABELS.includes(
      MEDIA_DOWNLOAD_PLATFORMS.find((platform) => platform.id === id).label
    ));
  }
});

test('URL classification rejects lookalike hosts, malformed strings, and non-web protocols', () => {
  assert.equal(classifyMediaUrl('https://notinstagram.com/reel/1'), null);
  assert.equal(classifyMediaUrl('https://instagram.com.evil.example/reel/1'), null);
  assert.equal(classifyMediaUrl('javascript://youtube.com/watch?v=123'), null);
  assert.equal(classifyMediaUrl('just a song title'), null);
});

test('main downloader menu exposes the universal command and provider-specific social commands', async () => {
  const commands = new Set((await getCategoryCommands('downloader')).map(({ name }) => name));
  for (const command of [
    'alldl', 'aio', 'tikdl', 'igdl', 'fbdl', 'twtdl', 'pinterest', 'threads',
    'douyin', 'bilibili', 'capcut', 'snackvideo', 'spotify', 'soundcloud', 'applemusic'
  ]) {
    assert.ok(commands.has(command), `DOWNLOADER menu is missing ${command}`);
  }
});
