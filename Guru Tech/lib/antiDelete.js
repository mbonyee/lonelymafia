const MESSAGE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHED_MESSAGES = 2500;
const cachedMessages = new Map();
const ON_VALUES = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF_VALUES = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);
const ROUTES = new Set(['private', 'public', 'off']);

function cacheKey(chatJid, messageId) {
  return JSON.stringify([chatJid, messageId]);
}

function isSupportedChat(chatJid) {
  return typeof chatJid === 'string' &&
    !chatJid.startsWith('status@') &&
    !chatJid.endsWith('@newsletter') &&
    (chatJid.endsWith('@g.us') || chatJid.endsWith('@s.whatsapp.net') || chatJid.endsWith('@lid') || chatJid.endsWith('@c.us'));
}

function isSupportedPrivateJid(jid) {
  return typeof jid === 'string' && !jid.endsWith('@g.us') && isSupportedChat(jid);
}

function isEnabled(value) {
  return value === true || value === 1 || value === 'true';
}

export function getAntiDeletePrivateRecipients(settings = {}, chatJid = '') {
  if (!chatJid) return [];
  const routes = settings?.antidelete_private_users;
  const recipients = routes && typeof routes === 'object' ? routes[chatJid] : null;
  if (!Array.isArray(recipients)) return [];
  return [...new Set(recipients.filter(isSupportedPrivateJid))];
}

export function getAntiDeleteGlobalMode(settings = {}) {
  const mode = settings?.antidelete_global_mode;
  return ROUTES.has(mode) ? mode : '';
}

export function getAntiDeleteOwnerJid(ownerNumber = '') {
  const digits = String(ownerNumber || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? `${digits}@s.whatsapp.net` : '';
}

export function getAntiDeleteSourceChat(candidates = [], original = null) {
  const values = [...new Set([
    ...(Array.isArray(candidates) ? candidates : [candidates]),
    original?.key?.remoteJid,
    original?.key?.remoteJidAlt
  ].filter((jid) => typeof jid === 'string' && jid))];
  return values.find((jid) => jid.endsWith('@g.us')) || values[0] || '';
}

export function getAntiDeleteRoute(chatJid, settings = {}, groupSettings = {}) {
  if (!isSupportedChat(chatJid)) return 'off';
  const globalMode = getAntiDeleteGlobalMode(settings);
  if (globalMode) return globalMode;
  const configured = settings?.antidelete_routes?.[chatJid];
  if (ROUTES.has(configured)) return configured;

  const privateRecipients = getAntiDeletePrivateRecipients(settings, chatJid);
  if (chatJid.endsWith('@g.us')) {
    if (privateRecipients.length) return 'private';
    return isEnabled(groupSettings?.antidelete) ? 'public' : 'off';
  }
  if (privateRecipients.length || isEnabled(settings?.antidelete)) return 'public';
  return 'off';
}

export function isAntiDeleteEnabled(chatJid, settings = {}, groupSettings = {}) {
  return getAntiDeleteRoute(chatJid, settings, groupSettings) !== 'off';
}

export function parseAntiDeleteCommand(args = []) {
  const values = args.map((value) => String(value).toLowerCase().trim());
  if (values.length === 0 || values[0] === 'status') return { type: 'status' };

  const explicitScope = ['private', 'public', 'group'].includes(values[0]);
  const requestedScope = explicitScope ? values[0] : 'private';
  const scope = requestedScope === 'group' ? 'public' : requestedScope;
  const action = explicitScope ? values[1] : values[0];
  const extraArgs = explicitScope ? values.slice(2) : values.slice(1);

  if (explicitScope && action === undefined) return { type: 'set', scope, enabled: true };
  if (extraArgs.length || (!ON_VALUES.has(action) && !OFF_VALUES.has(action))) return { type: 'invalid' };
  return { type: 'set', scope, enabled: ON_VALUES.has(action) };
}

export function canManageAntiDeleteScope(scope, { isGroup = false, isAdmin = false, isOwner = false } = {}) {
  if (scope === 'private') return true;
  if (scope === 'public' || scope === 'group') return isGroup === true && (isAdmin === true || isOwner === true);
  return false;
}

function recoverySender(original, fallback) {
  return original?.key?.participantAlt || original?.key?.participant || fallback || '';
}

function senderDetails(senderJid) {
  const jid = String(senderJid || '');
  const senderNumber = jid.split('@')[0].split(':')[0].replace(/\D/g, '');
  return {
    senderNumber,
    senderLabel: senderNumber ? `@${senderNumber}` : 'unknown sender',
    mentions: senderNumber && jid.includes('@') ? [jid] : []
  };
}

function messageType(original) {
  let content = original?.message || {};
  for (let depth = 0; depth < 4; depth++) {
    const wrapper = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage']
      .find((key) => content?.[key]?.message);
    if (!wrapper) break;
    content = content[wrapper].message;
  }
  const type = Object.keys(content || {}).find((key) => key !== 'messageContextInfo') || '';
  const labels = {
    conversation: 'Text', extendedTextMessage: 'Text', imageMessage: 'Image', videoMessage: 'Video',
    audioMessage: 'Audio', documentMessage: 'Document', stickerMessage: 'Sticker',
    contactMessage: 'Contact', locationMessage: 'Location'
  };
  return labels[type] || 'Message';
}

function safeLabel(value, fallback) {
  return String(value || fallback || 'Unknown chat').replace(/[\r\n]+/g, ' ').slice(0, 80);
}

function messagePreview(original) {
  let content = original?.message || {};
  for (let depth = 0; depth < 4; depth++) {
    const wrapper = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage']
      .find((key) => content?.[key]?.message);
    if (!wrapper) break;
    content = content[wrapper].message;
  }
  const media = Object.entries(content || {}).find(([key]) => key.endsWith('Message'));
  const text = content?.conversation
    || content?.extendedTextMessage?.text
    || media?.[1]?.caption
    || '';
  return String(text || (media ? `[${messageType(original)}]` : '[Message]'))
    .replace(/[\r\n]+/g, ' ')
    .slice(0, 500);
}

function messageTime(original) {
  const raw = original?.messageTimestamp || original?.key?.messageTimestamp;
  const value = typeof raw === 'object' ? Number(raw?.low ?? raw?.value) : Number(raw);
  if (!Number.isFinite(value) || value <= 0) return 'Unknown time';
  const millis = value < 1e12 ? value * 1000 : value;
  return new Date(millis).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' });
}

function recoveryNotice(delivery, sourceLabel, original, senderJid, privateDeliveryLabel = 'Private DM') {
  const sender = senderDetails(recoverySender(original, senderJid));
  const deletedBy = senderDetails(senderJid || recoverySender(original, senderJid));
  const chatLabel = safeLabel(sourceLabel, original?.key?.remoteJid || 'Unknown chat');
  const deliveryLabel = delivery === 'private' ? privateDeliveryLabel : 'Original chat';
  const chatTitle = String(sourceLabel || '').toLowerCase().startsWith('group') || original?.key?.remoteJid?.endsWith('@g.us')
    ? 'Group'
    : 'Chat';
  const mentions = [...new Set([...deletedBy.mentions, ...sender.mentions])];
  return {
    text: `╭━━━〔 🚨🚨‼️‼️ *ANTIDELETE REPORT* ‼️‼️🚨🚨 〕━━━╮\n┃\n┃ 🚨 *Deleted By:* ${deletedBy.senderLabel}\n┃ 👤 *Sender:* ${sender.senderLabel}\n┃ 🕒 *Time:* ${messageTime(original)}\n┃ 👥 *${chatTitle}:* ${chatLabel}\n┃\n┃ 🚨 *Deleted Message:*\n┃ ${messagePreview(original)}\n┃\n┃ 📬 *Delivery:* ${deliveryLabel}\n╰━━━━━━━━━━━━━━━━━━━━╯`,
    ...(mentions.length ? { mentions } : {})
  };
}

export async function restoreDeletedMessage(client, chatJid, original, senderJid = '', sourceLabel = '') {
  if (!isSupportedChat(chatJid) || !original?.message || typeof client?.sendMessage !== 'function') return false;
  await client.sendMessage(chatJid, recoveryNotice('public', sourceLabel || chatJid, original, senderJid));
  await client.sendMessage(chatJid, { forward: original });
  return true;
}

export async function restoreDeletedMessageToDm(client, recipientJid, sourceChatJid, original, senderJid = '', sourceLabel = '', privateDeliveryLabel = 'Private DM') {
  if (!isSupportedPrivateJid(recipientJid) || !original?.message || typeof client?.sendMessage !== 'function') return false;
  await client.sendMessage(recipientJid, recoveryNotice('private', sourceLabel || sourceChatJid, original, senderJid, privateDeliveryLabel));
  await client.sendMessage(recipientJid, { forward: original });
  return true;
}

function pruneExpired(now) {
  for (const [key, entry] of cachedMessages) {
    if (now - entry.cachedAt > MESSAGE_TTL_MS) cachedMessages.delete(key);
  }
}

export function rememberAntiDeleteMessage(message, now = Date.now()) {
  const key = message?.key;
  const messageId = key?.id;
  const chatJids = [...new Set([key?.remoteJid, key?.remoteJidAlt].filter(isSupportedChat))];
  if (!message?.message || !messageId || !chatJids.length) return false;

  pruneExpired(now);
  const entry = { message, cachedAt: now, aliases: chatJids.map((chatJid) => cacheKey(chatJid, messageId)) };
  for (const id of entry.aliases) {
    cachedMessages.delete(id);
    cachedMessages.set(id, entry);
  }

  while (cachedMessages.size > MAX_CACHED_MESSAGES) {
    cachedMessages.delete(cachedMessages.keys().next().value);
  }
  return true;
}

export function takeAntiDeleteMessage(chatJid, messageId, now = Date.now()) {
  pruneExpired(now);
  const id = cacheKey(chatJid, messageId);
  const entry = cachedMessages.get(id);
  if (!entry) return null;
  for (const alias of entry.aliases || [id]) cachedMessages.delete(alias);
  return entry.message;
}

export function clearAntiDeleteMessageCache() {
  cachedMessages.clear();
}

export function getAntiDeleteMessageCacheSize() {
  return cachedMessages.size;
}
