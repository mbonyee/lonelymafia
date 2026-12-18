import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const BOT_IMAGE_PATHS = [
  path.resolve(LIB_DIR, '..', 'lonelymafia.jpg'),
  path.resolve(LIB_DIR, '..', 'menu-images', 'gurutechlab.png')
];
let cachedBotImages;
let botImagesLoaded = false;
let lastBotImageIndex = -1;

function getBundledBotImages() {
  if (!botImagesLoaded) {
    botImagesLoaded = true;
    cachedBotImages = BOT_IMAGE_PATHS.flatMap((imagePath) => {
      try {
        return [{ path: imagePath, buffer: fs.readFileSync(imagePath) }];
      } catch {
        return [];
      }
    });
  }
  return cachedBotImages || [];
}

async function downloadImage(url) {
  if (typeof url !== 'string' || !url) return null;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const contentType = response.headers?.get?.('content-type') || '';
    if (contentType && !contentType.toLowerCase().startsWith('image/')) return null;
    const image = Buffer.from(await response.arrayBuffer());
    return image.length ? image : null;
  } catch {
    return null;
  }
}

async function getProfileImage(client, jid) {
  if (!jid || typeof client?.profilePictureUrl !== 'function') return null;
  try {
    const url = await client.profilePictureUrl(jid, 'image');
    const buffer = await downloadImage(url);
    return buffer ? { url, buffer } : null;
  } catch {
    return null;
  }
}

export async function getBotThumbnail(client) {
  const images = getBundledBotImages();
  if (images.length) {
    const available = images.length > 1
      ? images.map((_, index) => index).filter((index) => index !== lastBotImageIndex)
      : [0];
    const index = available[Math.floor(Math.random() * available.length)];
    lastBotImageIndex = index;
    return { url: '', ...images[index], bundled: true };
  }

  const botJid = client?.user?.id
    ? (client?.decodeJid?.(client.user.id) || client.user.id)
    : '';
  return getProfileImage(client, botJid);
}

export async function getUserOrBotThumbnail(client, senderJid) {
  const normalizeJid = (jid) => jid ? (client?.decodeJid?.(jid) || jid) : '';
  const botJid = normalizeJid(client?.user?.id);
  const userJid = normalizeJid(senderJid);
  const [bot, senderPicture] = await Promise.all([
    getBotThumbnail(client),
    userJid && userJid !== botJid ? getProfileImage(client, userJid) : Promise.resolve(null)
  ]);
  return {
    sender: senderPicture,
    bot,
    preferred: senderPicture || bot
  };
}
