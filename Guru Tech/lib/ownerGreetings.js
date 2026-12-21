const TIME_ZONE = 'Africa/Nairobi';
const CHECK_INTERVAL_MS = 30 * 1000;
const MORNING_WINDOW_MINUTES = 5;

function getLocalParts(date, timeZone = TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  const values = Object.fromEntries(parts.filter(({ type }) => type !== 'literal').map(({ type, value }) => [type, value]));
  return {
    dateKey: `${values.year}-${values.month}-${values.day}`,
    hour: Number(values.hour),
    minute: Number(values.minute)
  };
}

export function getOwnerGreetingForTime(date = new Date(), timeZone = TIME_ZONE, displayName = 'there') {
  const { dateKey, hour, minute } = getLocalParts(date, timeZone);
  const name = String(displayName || 'there').replace(/[\r\n]+/g, ' ').trim().slice(0, 80) || 'there';
  if (minute < 0 || minute >= MORNING_WINDOW_MINUTES) return null;
  if (hour === 8) return { key: `morning:${dateKey}`, text: `☀️ Good morning, ${name}. Have a productive and wonderful day!` };
  if (hour === 0) return { key: `night:${dateKey}`, text: `🌙 Good night, ${name}. Sleep well and have peaceful dreams.` };
  return null;
}

export function ownerGreetingJid(ownerNumber = '') {
  const digits = String(ownerNumber || '').replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15 ? `${digits}@s.whatsapp.net` : '';
}

export function startOwnerGreetingScheduler(client, ownerNumber, options = {}) {
  const ownerJid = ownerGreetingJid(ownerNumber);
  if (!ownerJid || typeof client?.sendMessage !== 'function') return () => {};
  if (globalThis.__lonelyMafiaOwnerGreetingScheduler?.stop) {
    globalThis.__lonelyMafiaOwnerGreetingScheduler.stop();
  }

  const now = options.now || (() => new Date());
  const intervalMs = Number(options.intervalMs) > 0 ? Number(options.intervalMs) : CHECK_INTERVAL_MS;
  const setIntervalFn = options.setIntervalFn || setInterval;
  const clearIntervalFn = options.clearIntervalFn || clearInterval;
  const sentKeys = new Set();
  let stopped = false;

  const check = async () => {
    if (stopped) return false;
    let displayName = options.displayName || '';
    if (!displayName && typeof client.getName === 'function') {
      try { displayName = await client.getName(ownerJid, false); } catch {}
    }
    const greeting = getOwnerGreetingForTime(now(), options.timeZone || TIME_ZONE, displayName);
    if (!greeting || sentKeys.has(greeting.key)) return false;
    sentKeys.add(greeting.key);
    try {
      await client.sendMessage(ownerJid, { text: greeting.text });
      console.log(`[OwnerGreeting] Sent ${greeting.key} greeting to ${ownerJid}.`);
      return true;
    } catch (error) {
      sentKeys.delete(greeting.key);
      console.warn('[OwnerGreeting] Could not send greeting:', error?.message || error);
      return false;
    }
  };

  const timer = setIntervalFn(() => { void check(); }, intervalMs);
  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearIntervalFn(timer);
    if (globalThis.__lonelyMafiaOwnerGreetingScheduler?.stop === stop) {
      delete globalThis.__lonelyMafiaOwnerGreetingScheduler;
    }
  };
  globalThis.__lonelyMafiaOwnerGreetingScheduler = { stop, check };
  void check();
  return stop;
}

export function stopOwnerGreetingScheduler() {
  globalThis.__lonelyMafiaOwnerGreetingScheduler?.stop?.();
}

export { TIME_ZONE };
