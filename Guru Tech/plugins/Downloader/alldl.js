import { sendInteractive } from '../../lib/sendInteractive.js';
import {
  classifyMediaUrl,
  MEDIA_DOWNLOAD_PLATFORM_LABELS
} from '../../lib/mediaDownloadSupport.js';
import {
  resolveYoutubeVideo,
  resolveTiktok,
  resolveInstagram,
  resolveTwitter,
  resolveFacebook,
  resolvePinterestPin,
  resolveSpotify,
  resolveNexrayDownload,
  nexrayGet,
  tryChain,
  dlFetchJson,
  pickDownload,
  verifyLink,
  dlDownload,
  mediaBuffer,
  extractYtId
} from '../../lib/downloaderChain.js';

const formatCaption = (platform, title) => (
  `╭─❏ 「 ${platform.toUpperCase()} 」\n│ ${String(title || `${platform} media`).slice(0, 100)}\n╰───────────────\n> `
);

async function resolveCapCut(url) {
  return tryChain('CapCut', [
    () => resolveNexrayDownload('/downloader/v1/capcut', url),
    async () => {
      const data = await dlFetchJson(`https://api.siputzx.my.id/api/d/capcut?url=${encodeURIComponent(url)}`, { timeout: 60000 });
      const raw = data.data || data.result || {};
      const link = pickDownload(raw, 'video');
      if (!link) throw new Error('CapCut: no download link');
      await verifyLink(link);
      return { link, raw, title: raw.title || 'CapCut Video' };
    }
  ]);
}

export default async (context) => {
  const { client, m, text } = context;
  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

  if (!text?.trim()) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m,
      `╭─❏ 「 ALLDL 」\n│ Paste a public media link.\n│ Supported: ${MEDIA_DOWNLOAD_PLATFORM_LABELS}\n╰───────────────\n> `);
  }

  const url = text.trim();
  const platform = classifyMediaUrl(url);
  if (!platform) {
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m,
      `╭─❏ 「 ALLDL 」\n│ Unsupported link. Supported: ${MEDIA_DOWNLOAD_PLATFORM_LABELS}\n│ Try .aio for other links supported by its provider.\n╰───────────────\n> `);
  }

  try {
    let buffer;
    let mediaType = 'video';
    let title = `${platform.label} media`;

    switch (platform.id) {
      case 'youtube': {
        const id = extractYtId(url);
        if (!id) throw new Error('Invalid YouTube URL');
        const media = await resolveYoutubeVideo(`https://youtube.com/watch?v=${id}`, '720');
        buffer = await mediaBuffer(media);
        title = media.title || 'YouTube Video';
        break;
      }
      case 'tiktok': {
        const media = await resolveTiktok(url);
        buffer = await dlDownload(media.link, { headers: media.referer ? { Referer: media.referer } : {} });
        title = media.title || 'TikTok Video';
        break;
      }
      case 'instagram': {
        const result = await resolveInstagram(url);
        const first = result.media[0];
        if (!first) throw new Error('Instagram post did not contain media');
        buffer = await dlDownload(first.url, { headers: { Referer: 'https://www.instagram.com/' }, minBytes: 1000 });
        mediaType = first.type === 'mp4' ? 'video' : 'image';
        title = result.title || 'Instagram Post';
        break;
      }
      case 'twitter': {
        const media = await resolveTwitter(url);
        buffer = await dlDownload(media.link);
        title = media.title || 'X/Twitter Video';
        break;
      }
      case 'facebook': {
        const media = await resolveFacebook(url);
        buffer = await dlDownload(media.link);
        title = media.title || 'Facebook Video';
        break;
      }
      case 'pinterest': {
        const media = await resolvePinterestPin(url);
        const link = media.video || media.image;
        if (!link) throw new Error('Pinterest pin did not contain media');
        buffer = await dlDownload(link, { headers: { Referer: 'https://www.pinterest.com/' }, minBytes: 1000 });
        mediaType = media.video ? 'video' : 'image';
        title = media.title || 'Pinterest Pin';
        break;
      }
      case 'threads': {
        const media = await nexrayGet('/downloader/threads', { url }, 60000);
        const video = media?.video || media?.video_url;
        const images = media?.image
          ? (Array.isArray(media.image) ? media.image : [media.image])
          : (Array.isArray(media?.images) ? media.images : []);
        const firstImage = images[0];
        const image = typeof firstImage === 'string'
          ? firstImage
          : firstImage?.url || firstImage?.image || firstImage?.download_url;
        if (video) {
          buffer = await mediaBuffer({ link: video });
          title = media.author || 'Threads Video';
        } else if (image) {
          buffer = await mediaBuffer({ link: image });
          mediaType = 'image';
          title = media.author || 'Threads Image';
        } else {
          throw new Error('No media found in this Threads post');
        }
        break;
      }
      case 'douyin':
        {
          const media = await resolveNexrayDownload('/downloader/douyin', url);
          buffer = await mediaBuffer(media);
          title = media.title || 'Douyin Video';
        }
        break;
      case 'bilibili':
        {
          const media = await resolveNexrayDownload('/downloader/bilibili', url);
          buffer = await mediaBuffer(media);
          title = media.title || 'Bilibili Video';
        }
        break;
      case 'capcut':
        {
          const media = await resolveCapCut(url);
          buffer = await mediaBuffer(media);
          title = media.title || 'CapCut Video';
        }
        break;
      case 'snackvideo':
        {
          const media = await resolveNexrayDownload('/downloader/snackvideo', url);
          buffer = await mediaBuffer(media);
          title = media.title || 'SnackVideo';
        }
        break;
      case 'spotify':
        {
          const media = await resolveSpotify(url);
          buffer = await mediaBuffer(media);
          mediaType = 'audio';
          title = media.title || 'Spotify Track';
        }
        break;
      case 'soundcloud':
        {
          const media = await resolveNexrayDownload('/downloader/soundcloud', url, { prefer: 'audio' });
          buffer = await mediaBuffer(media);
          mediaType = 'audio';
          title = media.title || 'SoundCloud Track';
        }
        break;
      case 'applemusic':
        {
          const media = await resolveNexrayDownload('/downloader/applemusic', url, { prefer: 'audio', timeout: 90000 });
          buffer = await mediaBuffer(media);
          mediaType = 'audio';
          title = media.title || 'Apple Music Track';
        }
        break;
      default:
        throw new Error('This provider is not available in the universal downloader');
    }

    if (!buffer?.length) throw new Error('The provider returned an empty media file');
    const caption = formatCaption(platform.label, title);
    const message = mediaType === 'audio'
      ? { audio: buffer, mimetype: 'audio/mpeg', fileName: 'download.mp3', caption }
      : mediaType === 'image'
        ? { image: buffer, caption }
        : { video: buffer, caption, mimetype: 'video/mp4', gifPlayback: false };

    await client.sendMessage(m.chat, message);
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  } catch (error) {
    console.error('alldl error:', error);
    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
    return sendInteractive(client, m,
      `╭─❏ 「 ERROR 」\n│ ${String(error?.message || error).slice(0, 220)}\n╰───────────────\n> `);
  }
};
