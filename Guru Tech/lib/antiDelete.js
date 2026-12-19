const MESSAGE_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_CACHED_MESSAGES = 2500;
const cachedMessages = new Map();
const ON_VALUES = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF_VALUES = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);

function cacheKey(chatJid, messageId) {
  return JSON.stringify([chatJid, messageId]);
}

function isSupportedChat(chatJid) {
  return typeof chatJid === 'string' &&
    !chatJid.startsWith('status@') &&
    !chatJid.endsWith('@newsletter') &&
    (chatJid.endsWith('@g.us') || chatJid.endsWith('@s.whatsapp.net') || chatJid.endsWith('@lid') || chatJid.endsWith('@c.us'));
}

export function isAntiDeleteEnabled(chatJid, settings = {}, groupSettings = {}) {
  if (!isSupportedChat(chatJid)) return false;
  if (chatJid.endsWith('@g.us')) return groupSettings.antidelete === true || groupSettings.antidelete === 1 || groupSettings.antidelete === 'true';
  return settings.antidelete === true || settings.antidelete === 1 || settings.antidelete === 'true';
}

export function parseAntiDeleteCommand(args = []) {
  const values = args.map((value) => String(value).toLowerCase().trim());
  if (values.length === 0) return { type: 'status' };

  const explicitScope = values[0] === 'private' || values[0] === 'group';
  const scope = explicitScope ? values[0] : 'private';
  const action = explicitScope ? values[1] : values[0];
  const extraArgs = explicitScope ? values.slice(2) : values.slice(1);
  if (extraArgs.length || (!ON_VALUES.has(action) && !OFF_VALUES.has(action))) return { type: 'invalid' };
  return { type: 'set', scope, enabled: ON_VALUES.has(action) };
}

export function canManageAntiDeleteScope(scope, { isGroup = false, isAdmin = false, isOwner = false } = {}) {
  if (scope === 'private') return isOwner === true;
  if (scope === 'group') return isGroup === true && (isAdmin === true || isOwner === true);
  return false;
}

export async function restoreDeletedMessage(client, chatJid, original, senderJid = '') {
  if (!isSupportedChat(chatJid) || !original?.message || typeof client?.sendMessage !== 'function') return false;
  const senderNumber = String(senderJid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
  const senderLabel = senderNumber ? `@${senderNumber}` : 'unknown sender';
  const mentions = senderNumber && String(senderJid).includes('@') ? [senderJid] : [];
  await client.sendMessage(chatJid, {
    text: `🛡️ Deleted message recovered in this chat (forwarded copy).\nSender: ${senderLabel}`,
    ...(mentions.length ? { mentions } : {})
  });
  await client.sendMessage(chatJid, { forward: original });
  return true;
}

function pruneExpired(now) {
  for (const [key, entry] of cachedMessages) {
    if (now - entry.cachedAt > MESSAGE_TTL_MS) cachedMessages.delete(key);
  }
}

export function rememberAntiDeleteMessage(message, now = Date.now()) {
  const key = message?.key;
  const chatJid = key?.remoteJid;
  const messageId = key?.id;
  if (!message?.message || !messageId || !isSupportedChat(chatJid) || key.fromMe) return false;

  pruneExpired(now);
  const id = cacheKey(chatJid, messageId);
  cachedMessages.delete(id);
  cachedMessages.set(id, { message, cachedAt: now });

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
  cachedMessages.delete(id);
  return entry.message;
}

export function clearAntiDeleteMessageCache() {
  cachedMessages.clear();
}

export function getAntiDeleteMessageCacheSize() {
  return cachedMessages.size;
}
