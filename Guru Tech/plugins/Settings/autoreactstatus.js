import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';

const MODES = {
  channel: ['on', 'all', 'everywhere', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start', 'channel', 'dm', 'dms', 'private', 'pm', 'direct', 'gc', 'group', 'groups', 'groupchat'],
  off: ['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']
};
const LABEL = { channel: 'CHANNEL ONLY', off: 'OFF' };
const DESC = { channel: 'Channel posts only will receive automatic reactions.', off: 'Automatic channel reactions are disabled.' };
const box = (message) => `╭─❏ 「 AUTOREACT STATUS 」\n│ ${message}\n╰───────────────\n> `;

function modeOf(value) {
  const normalized = String(value || '').toLowerCase().trim();
  for (const [mode, values] of Object.entries(MODES)) {
    if (values.includes(normalized)) return mode;
  }
  return null;
}

function currentMode(settings) {
  const value = settings?.autoreact;
  if (value === true || value === 1) return 'channel';
  if (typeof value === 'string') {
    const normalized = value.toLowerCase().trim();
    if (normalized !== 'false' && normalized !== '0' && normalized !== 'off') return 'channel';
  }
  return 'off';
}

const statusLine = (mode) => mode === 'off' ? 'OFF ❌' : `ON (${LABEL[mode]}) ✅`;

export default async (context) => {
  await ownerMiddleware(context, async () => {
    const { client, m, args, prefix } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const settings = await getSettings();
      const mode = modeOf(args.join(' '));
      const usage = `Usage: ${prefix}autoreactstatus on | ${prefix}autoreactstatus off`;

      if (!mode) {
        await sendInteractive(client, m, box(`Channel posts: ${statusLine(currentMode(settings))}\n│ DMs and groups: OFF\n│ ${usage}`));
        return;
      }

      if (currentMode(settings) === mode) {
        await sendInteractive(client, m, box(`Channel auto-react is already ${LABEL[mode]}.\n│ ${usage}`));
        return;
      }

      await updateSetting('autoreact', mode === 'off' ? false : mode);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`${LABEL[mode]}: ${DESC[mode]}\n│ ${usage}`));
    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`Could not update the setting: ${error.message || 'try again later'}.`));
    }
  });
};
