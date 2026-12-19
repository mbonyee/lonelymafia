import { sendInteractive } from '../../lib/sendInteractive.js';

const timers = new Map();

/** Return an integer duration in seconds, or null when invalid/out of bounds. */
export function parseDuration(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d+)(s|m|h)$/i);
  if (!match) return null;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (!Number.isSafeInteger(amount) || amount <= 0) return null;

  const seconds = amount * (unit === 's' ? 1 : unit === 'm' ? 60 : 3600);
  return Number.isSafeInteger(seconds) && seconds >= 5 && seconds <= 3600
    ? seconds
    : null;
}

function timerKey(m) {
  const chat = m?.chat || m?.key?.remoteJid;
  const sender = m?.sender || m?.key?.participant || m?.participant || chat;
  return chat && sender ? `${chat}:${sender}` : null;
}

function formatDuration(seconds) {
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
}

export default {
  name: 'countdown',
  description: 'Start or cancel a one-shot countdown timer.',
  async run(context) {
    const { client, m, text, args, prefix } = context;
    const key = timerKey(m);
    const supplied = Array.isArray(args)
      ? args.map(String)
      : String(text || '').trim().split(/\s+/).filter(Boolean);
    const usage = `Usage: ${prefix || '.'}countdown <5s–1h> (e.g. 30s, 5m, 1h) or ${prefix || '.'}countdown cancel.`;

    if (!key) {
      return sendInteractive(client, m, 'Unable to identify this chat and sender, so no timer was started.');
    }

    if (supplied.length === 1 && supplied[0].toLowerCase() === 'cancel') {
      const previous = timers.get(key);
      if (!previous) {
        return sendInteractive(client, m, 'You have no active countdown to cancel.');
      }
      clearTimeout(previous);
      timers.delete(key);
      return sendInteractive(client, m, 'Your countdown was canceled.');
    }

    if (supplied.length !== 1) {
      return sendInteractive(client, m, usage);
    }

    const seconds = parseDuration(supplied[0]);
    if (seconds === null) {
      return sendInteractive(client, m, `Invalid duration. Use an integer number of seconds, minutes, or hours from 5s through 1h.\n${usage}`);
    }

    const replaced = timers.get(key);
    if (replaced) clearTimeout(replaced);

    const duration = formatDuration(seconds);
    const timer = setTimeout(async () => {
      if (timers.get(key) !== timer) return;
      timers.delete(key);
      try {
        await sendInteractive(client, m, `⏰ Your ${duration} countdown is complete.`);
      } catch {
        // A delivery failure must not create another completion attempt.
      }
    }, seconds * 1000);
    timers.set(key, timer);

    const replacementNote = replaced ? ' Your previous countdown was replaced.' : '';
    return sendInteractive(client, m, `Countdown set for ${duration}.${replacementNote} This is a one-shot in-memory timer; timers are lost if the bot restarts.`);
  }
};
