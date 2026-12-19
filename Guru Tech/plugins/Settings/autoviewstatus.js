import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';

const ON_VALUES = new Set(['on', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start']);
const OFF_VALUES = new Set(['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']);
const box = (message) => `╭─❏ 「 AUTOVIEW STATUS 」\n│ ${message}\n╰───────────────\n> `;

export default async (context) => {
  await ownerMiddleware(context, async () => {
    const { client, m, args, prefix } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const settings = await getSettings();
      const value = String(args[0] || '').toLowerCase();
      const newState = ON_VALUES.has(value) ? true : OFF_VALUES.has(value) ? false : null;

      if (newState === null) {
        await sendInteractive(client, m, `${box(`Status: ${settings.autoview ? 'ON ✅' : 'OFF ❌'}\n│ Usage: ${prefix}autoviewstatus on | ${prefix}autoviewstatus off`)}`);
        return;
      }

      if (settings.autoview === newState) {
        await sendInteractive(client, m, box(`Autoview status is already ${newState ? 'ON' : 'OFF'}.\n│ Usage: ${prefix}autoviewstatus on | ${prefix}autoviewstatus off`));
        return;
      }

      await updateSetting('autoview', newState);
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`Automatic status viewing ${newState ? 'enabled' : 'disabled'}.\n│ Usage: ${prefix}autoviewstatus on | ${prefix}autoviewstatus off`));
    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, box(`Could not update the setting: ${error.message || 'try again later'}.`));
    }
  });
};
