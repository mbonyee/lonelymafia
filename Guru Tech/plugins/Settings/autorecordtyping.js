import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { parseAutoRecordTypingCommand } from '../../lib/autoRecordTyping.js';

const fmt = (message) => `╭─❏ 「 AUTORECORDTYPING 」\n│ ${message}\n╰───────────────\n> `;
const usage = (prefix) => `Usage:\n${prefix}autorecordtyping on [seconds]\n${prefix}autorecordtyping off\n${prefix}autorecordtyping seconds <1-60>\n${prefix}autorecordtyping <seconds> (enables it)`;

export default {
  name: 'autorecordtyping',
  description: 'Simulate recording then typing before processing incoming messages; duration is configurable in seconds.',
  run: async (context) => {
    await ownerMiddleware(context, async () => {
      const { client, m, args = [], prefix = '.' } = context;
      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

      try {
        const settings = await getSettings();
        const command = parseAutoRecordTypingCommand(args, settings);
        if (command.type === 'invalid') {
          return sendInteractive(client, m, fmt(`${usage(prefix).replaceAll('\n', '\n│ ')}\n│ Duration must be from 1 to 60 seconds.`));
        }

        if (command.type === 'status') {
          return sendInteractive(client, m, fmt(
            `Status: ${command.enabled ? 'ON ✅' : 'OFF ❌'}\n│ Duration: ${command.seconds} second(s) total (recording, then typing)\n│ ${usage(prefix).replaceAll('\n', '\n│ ')}`
          ));
        }

        if (settings.autorecordtyping !== command.enabled) {
          await updateSetting('autorecordtyping', command.enabled);
        }
        if (settings.autorecordtyping_seconds !== command.seconds) {
          await updateSetting('autorecordtyping_seconds', command.seconds);
        }

        return sendInteractive(client, m, fmt(
          `AutoRecordTyping is ${command.enabled ? 'ON ✅' : 'OFF ❌'}.\n│ Duration: ${command.seconds} second(s) total, split between recording and typing.`
        ));
      } catch (error) {
        console.error('[AUTORECORDTYPING COMMAND]:', error?.message || error);
        return sendInteractive(client, m, fmt('Could not update this setting. Please try again later.'));
      }
    });
  }
};
