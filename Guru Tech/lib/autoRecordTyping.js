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
  return value === true || value === 1 || value === 'true';
}

export function parseAutoRecordTypingCommand(args = [], currentSettings = {}) {
  const values = args.map((value) => String(value).toLowerCase().trim());
  const seconds = normalizeAutoRecordTypingSeconds(currentSettings.autorecordtyping_seconds);
  const enabled = isEnabled(currentSettings.autorecordtyping);
  if (values.length === 0) return { type: 'status', enabled, seconds };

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

export async function simulateAutoRecordTyping(client, chatJid, settings, waitFn = wait) {
  if (!isEnabled(settings?.autorecordtyping) || !chatJid || typeof client?.sendPresenceUpdate !== 'function') return false;

  const seconds = normalizeAutoRecordTypingSeconds(settings.autorecordtyping_seconds);
  const totalMilliseconds = seconds * 1000;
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
