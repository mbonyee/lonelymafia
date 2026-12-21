import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';

const ON_VALUES = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF_VALUES = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);
const box = (message) => `╭─❏ 「 AUTOREACT STATUS 」\n│ ${message}\n╰───────────────\n> `;

const isOn = (value) => value === true || value === 1 || value === 'true';

export default async (context) => {
  await ownerMiddleware(context, async () => {
    const { client, m, args = [], prefix = '.' } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const settings = await getSettings();
      const values = args.map((value) => String(value).toLowerCase().trim());
      const current = isOn(settings.autolike);
      const usage = `Usage: ${prefix}autoreactstatus on | ${prefix}autoreactstatus off`;

      if (values.length === 0 || values[0] === 'status') {
        await sendInteractive(client, m, box(`Personal and group statuses: ${current ? 'ON ✅' : 'OFF ❌'}\n│ Channel posts: OFF\n│ ${usage}`));
        return;
      }
      if (values.length !== 1 || (!ON_VALUES.has(values[0]) && !OFF_VALUES.has(values[0]))) {
        await sendInteractive(client, m, box(usage));
        return;
      }

      const enabled = ON_VALUES.has(values[0]);
      if (current === enabled) {
        await sendInteractive(client, m, box(`Status auto-reaction is already ${enabled ? 'ON' : 'OFF'}.\n│ ${usage}`));
        return;
      }

      await updateSetting('autolike', enabled);
      // Clear the old newsletter mode so legacy configuration cannot imply channel reactions.
      await updateSetting('autoreact', false);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`Personal and group status reactions are now ${enabled ? 'ON ✅' : 'OFF ❌'}.\n│ Channel posts remain OFF.`));
    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`Could not update the setting: ${error.message || 'try again later'}.`));
    }
  });
};
