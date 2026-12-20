import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { formatOutgoingText } from './outgoingStyle.js';
import { OFFICIAL_WEBSITE } from '../config/settings.js';
import { getBotThumbnail, getUserOrBotThumbnail } from './avatarThumbnail.js';

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url));
const BOT_ROOT = path.resolve(LIB_DIR, '..');
const PLUGINS_DIR = path.join(BOT_ROOT, 'plugins');
const DEFAULT_OWNER_NAME = '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖';
const MENU_TIME_ZONE = 'Africa/Nairobi';
const MENU_TIME_ZONE_LABEL = 'Africa/Nairobi (EAT, UTC+3)';
const MAIN_MENU_IMAGE = (() => {
  try { return fs.readFileSync(path.join(BOT_ROOT, 'lonelymafia.jpg')); } catch { return null; }
})();
const MENU_PROMPTS = new Map();
const ACTIVE_MENU_BY_CHAT = new Map();
const MENU_PROMPT_TTL_MS = 30 * 60 * 1000;
const MAX_MENU_PROMPTS = 300;
const MENU_PROMPT_MARKER = /CATEGORIES[\s\S]{0,90}reply\s*0?1\s*[–-]\s*15/i;
export const MENU_CATEGORY_BUTTON_ID = 'lonelymafia:categories';
const MENU_CATEGORY_ROW_PREFIX = 'lonelymafia:category:';

export function isMenuNavigationReply(value) {
  const reply = String(value ?? '').trim();
  return /^\d{1,2}$/.test(reply)
    || reply === MENU_CATEGORY_BUTTON_ID
    || /^lonelymafia:category:[a-z0-9-]+$/i.test(reply);
}

export const MENU_LINKS = Object.freeze({
  website: OFFICIAL_WEBSITE
});
export const MENU_DEPLOY_URL = 'https://cheap.bothosting.gurutech.top';
export const MENU_POWERED_BY = 'Powered by 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰';
export function buildMenuProductHeader(imageMessage, title = '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰') {
  if (!imageMessage) return { hasMediaAttachment: false };
  return {
    title,
    subtitle: '',
    hasMediaAttachment: true,
    productMessage: {
      product: {
        productImage: imageMessage,
        title,
        description: 'Open the official 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 website',
        currencyCode: '',
        retailerId: '',
        url: MENU_LINKS.website,
        productImageCount: 1
      },
      businessOwnerJid: '0@s.whatsapp.net'
    }
  };
}
export const MENU_LINK_BUTTONS = Object.freeze([
  ['Official Website', MENU_LINKS.website]
].map(([label, url]) => Object.freeze({
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({ display_text: label, url, merchant_url: url })
})));
function formatRepositoryDate(value) {
  const date = new Date(value || '');
  if (!Number.isFinite(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric'
  }).format(date);
}

export function buildRepositoryInfoText(repoInfo = {}) {
  const stars = Number.isFinite(Number(repoInfo.stars)) ? Number(repoInfo.stars) : 0;
  const forks = Number.isFinite(Number(repoInfo.forks)) ? Number(repoInfo.forks) : 0;
  const owner = String(repoInfo.owner || DEFAULT_OWNER_NAME).replace(/[\r\n]/g, ' ').trim() || DEFAULT_OWNER_NAME;
  return [
    '╭─⛓ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · 𝗿𝗲𝗽𝗼* ⛓─╮',
    '⛓ ▣ ✨ *Repository*',
    `⛓ ▣ ⭐ Stars · *${stars}*`,
    `⛓ ▣ 🍴 Forks · *${forks}*`,
    `⛓ ▣ 📅 Created · *${formatRepositoryDate(repoInfo.createdAt)}*`,
    `⛓ ▣ 🔄 Updated · *${formatRepositoryDate(repoInfo.lastUpdate)}*`,
    `⛓ ▣ 👤 Owner · *${owner}*`,
    '╰─⛓──────────────⛓─╯'
  ].join('\n');
}

function stripRawUrlLines(value) {
  return String(value || '').split(/\r?\n/)
    .filter((line) => !/(?:https?:\/\/|www\.)/i.test(line))
    .join('\n').trim();
}

const MENU_PLUGIN_NAMES = [
  'menu', 'fullmenu', 'generalmenu', 'settingsmenu', 'ownermenu', 'herokumenu',
  'privacymenu', 'groupmenu', 'aimenu', 'downloadmenu', 'editingmenu',
  'effectsmenu', 'utilsmenu', 'animemenu', 'nsfwmenu', 'reactionsmenu', 'logomenu', 'sportsmenu'
];

const GENERAL_FUN = ['advice', 'bf', 'catfact', 'dare', 'dice', 'fact', 'games', 'gaycheck', 'gf', 'hack', 'joke', 'quote', 'roast', 'smile', 'tictactoe', 'truth'];
const GENERAL_USER = ['profile', 'profilegc'];
const GENERAL_UTILITY = ['tempmail', 'tempinbox'];

export const MENU_CATEGORIES = [
  { id: 'general', label: 'GENERAL', emoji: '📋', sources: [{ folder: 'General', exclude: [...MENU_PLUGIN_NAMES, ...GENERAL_FUN, ...GENERAL_USER, ...GENERAL_UTILITY] }] },
  { id: 'ai', label: 'AI', emoji: '🧠', sources: [{ folder: 'AI' }] },
  { id: 'downloader', label: 'DOWNLOADER', emoji: '⬇️', sources: [{ folder: 'Downloader' }] },
  { id: 'search', label: 'SEARCH', emoji: '🔎', sources: [{ folder: 'Search' }] },
  { id: 'group', label: 'GROUP', emoji: '👥', sources: [{ folder: 'Group' }] },
  { id: 'owner', label: 'OWNER', emoji: '👑', sources: [{ folder: 'Owner' }, { folder: 'Heroku' }] },
  { id: 'settings', label: 'SETTINGS', emoji: '⚙️', sources: [{ folder: 'Settings' }] },
  { id: 'fun', label: 'FUN', emoji: '🎭', sources: [{ folder: 'Games' }, { folder: 'Reactions' }, { folder: 'NSFW' }, { folder: 'General', include: GENERAL_FUN }] },
  { id: 'sports', label: 'SPORTS', emoji: '⚽', sources: [{ folder: 'Sports' }, { folder: 'General', include: ['sportsmenu'] }] },
  { id: 'converter', label: 'CONVERTER', emoji: '🔄', sources: [{ folder: 'Editing' }] },
  { id: 'economy', label: 'ECONOMY', emoji: '🪙', sources: [{ folder: 'Games', include: ['coinflip'] }] },
  { id: 'logo', label: 'LOGO', emoji: '🎨', sources: [{ folder: 'Logos' }] },
  { id: 'ultra-pics', label: 'ULTRA PICS', emoji: '🖼️', sources: [{ folder: 'Anime' }] },
  { id: 'uploader', label: 'UPLOADER', emoji: '📤', sources: [{ folder: 'Tools', include: ['catbox', 'cdnwa', 'upload'] }] },
  { id: 'utility', label: 'UTILITY', emoji: '🧰', sources: [{ folder: 'Tools' }, { folder: 'Coding' }, { folder: 'Dev' }] },
  { id: 'user', label: 'USER', emoji: '👤', sources: [{ folder: 'Privacy' }] }
];

const normalizeCommandName = (value) => String(value || '').trim().toLowerCase();

function getTimeParts(date) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: MENU_TIME_ZONE, hour: '2-digit', hourCycle: 'h23'
  }).format(date));
  const greeting = hour >= 5 && hour < 12 ? 'Good Morning'
    : hour >= 12 && hour < 18 ? 'Good Afternoon'
      : hour >= 18 && hour < 22 ? 'Good Evening' : 'Good Night';
  const dateText = new Intl.DateTimeFormat('en-GB', {
    timeZone: MENU_TIME_ZONE, day: '2-digit', month: 'short', year: 'numeric'
  }).format(date);
  const timeText = new Intl.DateTimeFormat('en-US', {
    timeZone: MENU_TIME_ZONE, hour: 'numeric', minute: '2-digit'
  }).format(date);
  return { greeting, dateText, timeText };
}

function formatUptime(seconds) {
  const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  return `${days}d ${hours}h ${minutes}m`;
}

function getMemoryLimitBytes() {
  const hostTotal = os.totalmem();
  try {
    const constrained = Number(process.constrainedMemory?.());
    if (Number.isFinite(constrained) && constrained > 0) return Math.min(constrained, hostTotal);
  } catch {}

  for (const file of ['/sys/fs/cgroup/memory.max', '/sys/fs/cgroup/memory/memory.limit_in_bytes']) {
    try {
      const raw = fs.readFileSync(file, 'utf8').trim();
      const limit = Number(raw);
      if (raw && raw !== 'max' && Number.isFinite(limit) && limit > 0) return Math.min(limit, hostTotal);
    } catch {}
  }
  return hostTotal;
}

function formatRamUsage() {
  const used = process.memoryUsage().rss;
  const total = getMemoryLimitBytes();
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) {
    return { usedMb: 'Unknown', totalMb: 'Unknown', percent: 0, bar: '░'.repeat(14) };
  }
  const usedMb = (used / (1024 * 1024)).toFixed(1);
  const totalMb = (total / (1024 * 1024)).toFixed(1);
  const percent = Math.min(100, Math.max(0, (used / total) * 100));
  const filled = Math.round((percent / 100) * 14);
  const bar = `${'█'.repeat(filled)}${'░'.repeat(14 - filled)}`;
  return { usedMb, totalMb, percent: percent.toFixed(1), bar };
}

async function getMenuThumbnails(client, m = {}) {
  const bot = await getBotThumbnail(client);
  return { bot, preferred: bot };
}

function menuPreviewContext(thumbnail) {
  const image = Buffer.isBuffer(thumbnail) ? thumbnail : thumbnail?.buffer;
  if (!image?.length) return {};
  return {
    contextInfo: {
      externalAdReply: {
        showAdAttribution: false,
        title: '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
        body: 'Open the official 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 website',
        sourceUrl: MENU_LINKS.website,
        thumbnail: image,
        mediaType: 1,
        renderLargerThumbnail: false
      }
    }
  };
}

export function buildCategorySelectorButton() {
  return {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: '📋 Menu',
      sections: [{
        title: 'ALL MENU CATEGORIES',
        rows: MENU_CATEGORIES.map((category, index) => ({
          title: `${String(index + 1).padStart(2, '0')} ${category.label}`,
          description: `Open ${category.label.toLowerCase()} commands`,
          id: `${MENU_CATEGORY_ROW_PREFIX}${category.id}`
        }))
      }]
    })
  };
}

export function buildMenuButtons({ mainMenu = false, prefix = '.' } = {}) {
  if (!mainMenu) return [{
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text: '🏠 Main menu',
      id: `${prefix || '.'}menu`
    })
  }];

  return [{
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
      display_text: 'Tap here to deploy',
      url: MENU_DEPLOY_URL,
      merchant_url: MENU_DEPLOY_URL
    })
  }];
}

async function sendMenuTable(context, text, { mainMenu = false } = {}) {
  const { client, m = {}, prefix = '.' } = context;
  const { bot, preferred } = await getMenuThumbnails(client, m);

  if (text.length <= 1024) {
    try {
      const { generateWAMessageFromContent, prepareWAMessageMedia, proto } = await import('@whiskeysockets/baileys');
      const menuButtons = buildMenuButtons({ mainMenu, prefix });
      const sendCard = async (thumbnail) => {
        const image = Buffer.isBuffer(thumbnail) ? thumbnail : thumbnail?.buffer;
        const media = image?.length
          ? await prepareWAMessageMedia({ image }, { upload: client.waUploadToServer })
          : {};
        const header = mainMenu && media.imageMessage
          ? buildMenuProductHeader(media.imageMessage, context.botname || '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰')
          : { hasMediaAttachment: Boolean(media.imageMessage), ...media };
        const message = generateWAMessageFromContent(m.chat, proto.Message.fromObject({
          interactiveMessage: {
            body: { text },
            header,
            ...(!mainMenu ? menuPreviewContext(thumbnail) : {}),
            nativeFlowMessage: { buttons: menuButtons }
          }
        }), { userJid: client.user?.id || '' });
        await client.relayMessage(m.chat, message.message, { messageId: message.key.id });
        return message;
      };
      try {
        return await sendCard(preferred);
      } catch {
        if (bot && bot !== preferred) {
          try {
            return await sendCard(bot);
          } catch {
            // Continue to the text preview with the selected image bytes.
          }
        }
      }
    } catch {
      // Fall back to the standard text message if interactive cards are unavailable.
    }
  }

  return client.sendMessage(m.chat, {
    text,
    ...menuPreviewContext(bot || preferred),
    ...(m.sender ? { mentions: [m.sender] } : {})
  }, m.key && !mainMenu ? { quoted: m } : {});
}

async function sendLinkButtonCard(client, chatId, body, buttons, { previewBody, sourceUrl, fallbackText }) {
  const title = String(body || '');
  let thumbnail;
  try {
    thumbnail = (await getUserOrBotThumbnail(client, client.user?.id)).bot?.buffer;
  } catch {}
  const preview = {
    showAdAttribution: false,
    title: '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
    body: previewBody,
    sourceUrl,
    ...(thumbnail ? { thumbnail } : {}),
    mediaType: 1,
    renderLargerThumbnail: false
  };

  try {
    const { generateWAMessageFromContent, prepareWAMessageMedia, proto } = await import('@whiskeysockets/baileys');
    const media = thumbnail?.length
      ? await prepareWAMessageMedia({ image: thumbnail }, { upload: client.waUploadToServer })
      : {};
    const message = generateWAMessageFromContent(chatId, proto.Message.fromObject({
      interactiveMessage: {
        body: { text: title },
        header: { hasMediaAttachment: Boolean(media.imageMessage), ...media },
        contextInfo: { externalAdReply: preview },
        nativeFlowMessage: { buttons }
      }
    }), { userJid: client.user?.id || '' });
    await client.relayMessage(chatId, message.message, { messageId: message.key.id });
    return message;
  } catch {
    return client.sendMessage(chatId, {
      text: fallbackText,
      contextInfo: { externalAdReply: preview }
    });
  }
}

export async function sendOfficialLinkButtons(client, chatId, body = '🌐 *OFFICIAL LINKS*') {
  const title = stripRawUrlLines(body || '🌐 *OFFICIAL LINKS*');
  return sendLinkButtonCard(client, chatId, title, MENU_LINK_BUTTONS, {
    previewBody: 'Official links',
    sourceUrl: MENU_LINKS.website,
    fallbackText: title
  });
}

export async function sendRepositoryLinkButton(client, chatId, body) {
  const title = stripRawUrlLines(body || '⚡ *PING*');
  return client.sendMessage(chatId, { text: title });
}

export async function sendRepositoryInfoCard(client, chatId, body) {
  const title = stripRawUrlLines(body);
  return client.sendMessage(chatId, { text: title });
}

export function renderMainMenu(context = {}, now = new Date(), totalCommands = 0) {
  const { m = {}, prefix = '.', mode = 'PUBLIC' } = context;
  const displayName = String(m.pushName || 'there').replace(/[\r\n]/g, ' ').trim() || 'there';
  const cleanPrefix = String(prefix || 'None').replace(/[\r\n]/g, ' ').trim() || 'None';
  const botName = String(context.botname || '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰').replace(/[\r\n]/g, ' ').trim();
  const ownerName = String(context.owner || process.env.OWNER_NAME || DEFAULT_OWNER_NAME).replace(/[\r\n]/g, ' ').trim() || DEFAULT_OWNER_NAME;
  const commandCount = Number.isFinite(Number(totalCommands)) ? Math.max(0, Number(totalCommands)) : 0;
  const { timeText } = getTimeParts(now);
  let ramUsage = { usedMb: 'Unknown', totalMb: 'Unknown', percent: 0, bar: '░'.repeat(14) };
  try { ramUsage = formatRamUsage(); } catch {}
  let uptimeText = 'Unknown';
  try { uptimeText = formatUptime(process.uptime()); } catch {}
  const modeValue = String(mode || 'PUBLIC').replace(/[\r\n]/g, ' ').trim().toLowerCase() || 'public';
  const modeLabel = modeValue[0].toUpperCase() + modeValue.slice(1);
  const host = String(context.host || (process.env.DYNO || process.env.HEROKU_APP_NAME ? 'Heroku' : 'Node.js'))
    .replace(/[\r\n]/g, ' ').trim() || 'Node.js';
  let version = 'Unknown';
  try {
    const packageJson = JSON.parse(fs.readFileSync(path.resolve(BOT_ROOT, '..', 'package.json'), 'utf8'));
    version = String(packageJson.version || version).replace(/[\r\n]/g, ' ').trim() || version;
  } catch {}
  return [
    '╭────────────────────',
    `│ *[ ${botName} ]*`,
    `│ *User:* *${displayName}*`,
    `│ *Owner:* *${ownerName}*`,
    `│ *Mode:* *${modeLabel}*`,
    `│ *Prefix:* *[ ${cleanPrefix} ]*`,
    `│ *Version:* *${version}*`,
    `│ *Platform:* *${host}*`,
    `│ *Timezone:* *${MENU_TIME_ZONE_LABEL}*`,
    `│ *Time:* *${timeText}*`,
    `│ *Uptime:* *${uptimeText}*`,
    `│ *RAM:* *${ramUsage.bar} ${ramUsage.percent}%*`,
    `│ *Memory:* *${ramUsage.usedMb} MB / ${ramUsage.totalMb} MB*`,
    `│ *Commands:* *${commandCount}*`,
    '╰────────────────────',
    '',
    '> *ᴘᴏᴡᴇʀᴇᴅ ʙʏ* 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰'
  ].join('\n');
}

export function renderAllCategorizedMenu(context = {}, categoryEntries = [], now = new Date()) {
  const entries = Array.isArray(categoryEntries) ? categoryEntries : [];
  const totalCommands = entries.reduce((total, entry) => total + (Array.isArray(entry?.commands) ? entry.commands.length : 0), 0);
  const sections = entries.flatMap((entry) => {
    const label = String(entry?.category?.label || entry?.category?.name || 'COMMANDS').replace(/[\r\n]/g, ' ').trim().toUpperCase();
    const commands = (Array.isArray(entry?.commands) ? entry.commands : [])
      .map((command) => String(command?.name || '').trim())
      .filter(Boolean);
    if (!commands.length) return [];
    return [
      '',
      '╭────────────────────',
      `│ *[ ${label} ]*`,
      ...commands.map((command) => `│ *${command}*`),
      '╰────────────────────'
    ];
  });

  return [
    renderMainMenu(context, now, totalCommands),
    ...sections,
    '',
    `┏▣ ◈ *${MENU_POWERED_BY}* ◈`,
    '┗▣'
  ].join('\n');
}

export function renderCategoryMenu(category, commands = [], prefix = '.') {
  const label = category?.label || 'COMMANDS';
  const rows = commands
    .map((command) => String(command?.name || '').trim())
    .filter(Boolean)
    .map((command) => `│➽ *${command}*`);
  if (rows.length === 0) rows.push('│➽ No commands are registered here yet.');

  return [
    `┏▣ ◈ *${label} MENU* ◈`,
    ...rows,
    `┗▣`
  ].join('\n');
}

async function readFolderCommands(folder) {
  const folderPath = path.join(PLUGINS_DIR, folder);
  if (!fs.existsSync(folderPath)) return [];
  const files = fs.readdirSync(folderPath).filter((file) => file.endsWith('.js')).sort((a, b) => a.localeCompare(b));
  const commands = [];

  for (const file of files) {
    const fallbackName = path.basename(file, '.js');
    if (file.toLowerCase().includes('menu') && fallbackName.toLowerCase() !== 'sportsmenu') continue;
    const filePath = path.join(folderPath, file);
    try {
      const imported = await import(pathToFileURL(filePath).href);
      const exported = imported.default;
      const entries = Array.isArray(exported) ? exported : [exported];
      let found = false;
      for (const entry of entries) {
        if (entry && typeof entry === 'object' && typeof entry.run === 'function' && entry.name) {
          commands.push({ name: String(entry.name), description: String(entry.description || '').replace(/\s+/g, ' ').trim() });
          found = true;
        }
      }
      if (!found && (typeof exported === 'function' || (exported && typeof exported === 'object' && typeof exported.run === 'function'))) {
        commands.push({ name: fallbackName, description: String(exported.description || '').replace(/\s+/g, ' ').trim() });
      }
    } catch {
      commands.push({ name: fallbackName, description: '' });
    }
  }
  return commands;
}

export async function getCategoryCommands(categoryOrId) {
  const category = typeof categoryOrId === 'string'
    ? MENU_CATEGORIES.find((item) => item.id === normalizeCommandName(categoryOrId))
    : categoryOrId;
  if (!category) return [];

  const found = [];
  for (const source of category.sources || []) {
    const commands = await readFolderCommands(source.folder);
    const include = source.include ? new Set(source.include.map(normalizeCommandName)) : null;
    const exclude = new Set((source.exclude || []).map(normalizeCommandName));
    for (const command of commands) {
      const name = normalizeCommandName(command.name);
      if (include && !include.has(name)) continue;
      if (exclude.has(name)) continue;
      found.push(command);
    }
  }

  const seen = new Set();
  return found.filter((command) => {
    const key = normalizeCommandName(command.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));
}

function rememberMenuPrompt(chatId, messageId) {
  if (!chatId) return;
  const now = Date.now();
  for (const [key, value] of MENU_PROMPTS) {
    if (now - value.createdAt > MENU_PROMPT_TTL_MS) MENU_PROMPTS.delete(key);
  }
  for (const [key, value] of ACTIVE_MENU_BY_CHAT) {
    if (now - value.createdAt > MENU_PROMPT_TTL_MS) ACTIVE_MENU_BY_CHAT.delete(key);
  }
  if (messageId) MENU_PROMPTS.set(`${chatId}:${messageId}`, { createdAt: now });
  ACTIVE_MENU_BY_CHAT.set(chatId, { messageId: messageId || '', createdAt: now });
  while (MENU_PROMPTS.size > MAX_MENU_PROMPTS) MENU_PROMPTS.delete(MENU_PROMPTS.keys().next().value);
  while (ACTIVE_MENU_BY_CHAT.size > MAX_MENU_PROMPTS) ACTIVE_MENU_BY_CHAT.delete(ACTIVE_MENU_BY_CHAT.keys().next().value);
}

function isKnownCategoryMenuReply(m) {
  const messageId = m?.quoted?.id;
  const quotedChatId = m?.quoted?.chat || m?.chat;
  const quotedText = String(m?.quoted?.text || m?.quoted?.caption || m?.quoted?.contentText || m?.quoted?.body?.text || '');
  if (messageId) {
    return MENU_PROMPTS.has(`${quotedChatId}:${messageId}`) || MENU_PROMPT_MARKER.test(quotedText);
  }
  if (m?.quoted) return MENU_PROMPT_MARKER.test(quotedText);

  const activeMenu = ACTIVE_MENU_BY_CHAT.get(m?.chat);
  if (!activeMenu) return false;
  if (Date.now() - activeMenu.createdAt > MENU_PROMPT_TTL_MS) {
    ACTIVE_MENU_BY_CHAT.delete(m.chat);
    return false;
  }
  return true;
}

export function resolveCategorySelection(value) {
  const normalized = String(value ?? '').trim();
  if (!/^\d{1,2}$/.test(normalized)) return null;
  const index = Number(normalized) - 1;
  return MENU_CATEGORIES[index] || null;
}

export async function sendMainMenu(context = {}) {
  const { client, m = {} } = context;
  if (!client || !m.chat) return null;
  return sendAllCategorizedMenu(context);
}

export async function sendCategoryMenu(context = {}, categoryOrId) {
  const { client, m = {}, prefix = '.' } = context;
  if (!client || !m.chat) return null;
  const category = typeof categoryOrId === 'string'
    ? MENU_CATEGORIES.find((item) => item.id === normalizeCommandName(categoryOrId))
    : categoryOrId;
  if (!category) return null;
  const commands = await getCategoryCommands(category);
  const text = formatOutgoingText(renderCategoryMenu(category, commands, prefix));
  return sendMenuTable(context, text);
}

function renderCategorySelector(prefix = '.') {
  const categories = MENU_CATEGORIES.map((category, index) =>
    `│➽ ${String(index + 1).padStart(2, '0')}  ${category.emoji} *${category.label}*`
  ).join('\n');
  return [
    '┏▣ ◈ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · CATEGORIES* ◈',
    '┃ Choose a category from the list below.',
    `┃ If the list does not open, reply *01–${MENU_CATEGORIES.length}* or type *${prefix || '.'}all menu*.`,
    categories,
    `┃ ${MENU_POWERED_BY}`,
    '┗▣'
  ].join('\n');
}

export async function sendCategorySelector(context = {}) {
  const { client, m = {}, prefix = '.' } = context;
  if (!client || !m.chat) return null;

  const sections = [{
    title: 'ALL MENU CATEGORIES',
    rows: MENU_CATEGORIES.map((category, index) => ({
      title: `${String(index + 1).padStart(2, '0')} ${category.label}`,
      rowId: `${MENU_CATEGORY_ROW_PREFIX}${category.id}`,
      description: `Open ${category.label.toLowerCase()} commands`
    }))
  }];
  const options = m.key ? { quoted: m } : {};
  let message;
  try {
    message = await client.sendMessage(m.chat, {
      text: renderCategorySelector(prefix),
      title: '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
      footer: 'Tap a category to view its commands',
      buttonText: 'Choose Category',
      sections,
      headerType: 1
    }, options);
  } catch {
    message = await client.sendMessage(m.chat, {
      text: renderCategorySelector(prefix),
      ...menuPreviewContext((await getMenuThumbnails(client, m)).preferred),
      ...(m.sender ? { mentions: [m.sender] } : {})
    }, options);
  }
  rememberMenuPrompt(m.chat, message?.key?.id);
  return message;
}

export async function sendAllCategorizedMenu(context = {}) {
  const { client, m = {}, prefix = '.' } = context;
  if (!client || !m.chat) return null;

  const categoryEntries = [];
  for (const category of MENU_CATEGORIES) {
    const commands = await getCategoryCommands(category);
    if (commands.length) categoryEntries.push({ category, commands });
  }
  const text = renderAllCategorizedMenu({ ...context, prefix }, categoryEntries);
  const sendOptions = m.key ? { quoted: m } : {};
  if (MAIN_MENU_IMAGE?.length) {
    try {
      await client.sendMessage(m.chat, {
        image: MAIN_MENU_IMAGE,
        caption: `${context.botname || '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰'} · MAIN MENU`
      }, sendOptions);
    } catch {
      // Keep the text menu available if the image cannot be uploaded.
    }
  }
  return client.sendMessage(m.chat, {
    text,
    ...(m.sender ? { mentions: [m.sender] } : {})
  }, sendOptions);
}

export async function sendFolderMenu(context = {}, folder, label = folder) {
  const folderCategory = { label: String(label || folder).toUpperCase(), emoji: '📋', sources: [{ folder }] };
  const { client, m = {}, prefix = '.' } = context;
  if (!client || !m.chat) return null;
  const commands = await getCategoryCommands(folderCategory);
  const text = formatOutgoingText(renderCategoryMenu(folderCategory, commands, prefix));
  return sendMenuTable(context, text);
}

export async function handleCategoryMenuReply({ client, m, body, prefix = '.' } = {}) {
  const selectionText = String(body ?? '').trim();

  if (selectionText === MENU_CATEGORY_BUTTON_ID) {
    await sendCategorySelector({ client, m, prefix });
    return true;
  }

  if (selectionText.startsWith(MENU_CATEGORY_ROW_PREFIX)) {
    const categoryId = selectionText.slice(MENU_CATEGORY_ROW_PREFIX.length);
    const category = MENU_CATEGORIES.find((item) => item.id === categoryId);
    if (!category) return false;
    ACTIVE_MENU_BY_CHAT.delete(m?.chat);
    await sendCategoryMenu({ client, m, prefix }, category);
    return true;
  }

  const commandText = prefix && selectionText.startsWith(prefix)
    ? selectionText.slice(prefix.length).trim()
    : '';
  if (/^all\s+menu$/i.test(commandText)) {
    ACTIVE_MENU_BY_CHAT.delete(m?.chat);
    await sendAllCategorizedMenu({ client, m, prefix });
    return true;
  }

  if (!/^\d{1,2}$/.test(selectionText) || !isKnownCategoryMenuReply(m)) return false;

  const category = resolveCategorySelection(selectionText);
  if (!category) {
    const text = `┏▣ ◈ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · MENU* ◈
┃ Reply with a number from *01–${MENU_CATEGORIES.length}*.
┗▣`;
    await client.sendMessage(m.chat, { text: formatOutgoingText(text) }, m.key ? { quoted: m } : {});
    return true;
  }

  ACTIVE_MENU_BY_CHAT.delete(m?.chat);
  await sendCategoryMenu({ client, m, prefix }, category);
  return true;
}
