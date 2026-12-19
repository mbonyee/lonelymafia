const DEFAULT_SECONDS = 5;
const MAX_SECONDS = 60;
const ON_VALUES = new Set(['on', 'enable', 'enabled', 'activate', 'true', '1', 'yes', 'start']);
const OFF_VALUES = new Set(['off', 'disable', 'disabled', 'deactivate', 'false', '0', 'no', 'stop']);

export function normalizeAutoRecordTypingSeconds(value, fallback = DEFAULT_SECONDS) {
  const seconds = Number(value);
  if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_SECONDS) return fallback;
  return seconds;
}

function isEnabled(value) {
  if (value === true || value === 1) return true;
  return ON_VALUES.has(String(value ?? '').toLowerCase().trim());
}

export function normalizeAutoRecordTypingUser(jid) {
  const raw = String(jid ?? '').trim().toLowerCase();
  if (!raw) return '';
  const local = raw.split('@')[0].split(':')[0];
  const digits = local.replace(/\D/g, '');
  return digits.length >= 7 ? digits : raw;
}

export function getAutoRecordTypingPreference(settings = {}, senderJid = '') {
  const userKey = normalizeAutoRecordTypingUser(senderJid);
  const users = settings?.autorecordtyping_users;
  const personal = userKey && users && typeof users === 'object' ? users[userKey] : null;
  if (personal && typeof personal === 'object' && Object.hasOwn(personal, 'enabled')) {
    return {
      enabled: isEnabled(personal.enabled),
      seconds: normalizeAutoRecordTypingSeconds(personal.seconds, normalizeAutoRecordTypingSeconds(settings?.autorecordtyping_seconds))
    };
  }
  return {
    enabled: isEnabled(settings?.autorecordtyping),
    seconds: normalizeAutoRecordTypingSeconds(settings?.autorecordtyping_seconds)
  };
}

export function isAutoRecordTypingEnabled(settings = {}, senderJid = '') {
  return getAutoRecordTypingPreference(settings, senderJid).enabled;
}

export function parseAutoRecordTypingCommand(args = [], currentSettings = {}) {
  const values = args.map((value) => String(value).toLowerCase().trim());
  const seconds = normalizeAutoRecordTypingSeconds(currentSettings.autorecordtyping_seconds);
  const enabled = isEnabled(currentSettings.autorecordtyping);
  if (values.length === 0 || values[0] === 'status') return { type: 'status', enabled, seconds };

  const [first, second, ...extra] = values;
  if (ON_VALUES.has(first)) {
    if (extra.length || (second !== undefined && !/^\d+$/.test(second))) return { type: 'invalid' };
    const nextSeconds = second === undefined ? seconds : normalizeAutoRecordTypingSeconds(second, null);
    return nextSeconds === null ? { type: 'invalid' } : { type: 'set', enabled: true, seconds: nextSeconds };
  }
  if (OFF_VALUES.has(first)) {
    if (second !== undefined || extra.length) return { type: 'invalid' };
    return { type: 'set', enabled: false, seconds };
  }
  if (first === 'seconds') {
    if (!/^\d+$/.test(second || '') || extra.length) return { type: 'invalid' };
    const nextSeconds = normalizeAutoRecordTypingSeconds(second, null);
    return nextSeconds === null ? { type: 'invalid' } : { type: 'set', enabled, seconds: nextSeconds };
  }
  if (/^\d+$/.test(first) && second === undefined) {
    const nextSeconds = normalizeAutoRecordTypingSeconds(first, null);
    return nextSeconds === null ? { type: 'invalid' } : { type: 'set', enabled: true, seconds: nextSeconds };
  }
  return { type: 'invalid' };
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function simulateAutoRecordTyping(client, chatJid, settings, waitFn = wait, senderJid = '') {
  const preference = getAutoRecordTypingPreference(settings, senderJid);
  if (!preference.enabled || !chatJid || typeof client?.sendPresenceUpdate !== 'function') return false;

  const totalMilliseconds = preference.seconds * 1000;
  const recordingMilliseconds = Math.ceil(totalMilliseconds / 2);
  const typingMilliseconds = totalMilliseconds - recordingMilliseconds;
  const sendPresence = async (presence) => {
    try { await client.sendPresenceUpdate(presence, chatJid); } catch {}
  };

  await sendPresence('recording');
  await waitFn(recordingMilliseconds);
  await sendPresence('composing');
  await waitFn(typingMilliseconds);
  await sendPresence('paused');
  return true;
}
