import { getSettings, updateSetting } from '../../database/config.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import {
  getAutoRecordTypingPreference,
  normalizeAutoRecordTypingUser,
  parseAutoRecordTypingCommand
} from '../../lib/autoRecordTyping.js';

const fmt = (message) => `╭─❏ 「 AUTORECORDTYPING 」\n│ ${message}\n╰───────────────\n> `;
const usage = (prefix) => `Usage:\n${prefix}autorecordtyping on [seconds]\n${prefix}autorecordtyping off\n${prefix}autorecordtyping seconds <1-60>\n${prefix}autorecordtyping <seconds> (enables it)\n${prefix}autorecordtyping reset`;

export default {
  name: 'autorecordtyping',
  description: 'Set a personal recording-then-typing delay for your own messages (1–60 seconds).',
  run: async (context) => {
    const { client, m, args = [], prefix = '.' } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

    try {
      const settings = await getSettings();
      const senderJid = m.sender || m.key?.participant || m.key?.remoteJid || m.chat;
      const userKey = normalizeAutoRecordTypingUser(senderJid);
      if (!userKey) return sendInteractive(client, m, fmt('Could not identify your account. Please try again from your own WhatsApp account.'));

      const users = settings.autorecordtyping_users && typeof settings.autorecordtyping_users === 'object'
        ? { ...settings.autorecordtyping_users }
        : {};
      const current = getAutoRecordTypingPreference(settings, senderJid);
      const userSettings = { autorecordtyping: current.enabled, autorecordtyping_seconds: current.seconds };
      const commandArgs = args.map((value) => String(value).toLowerCase().trim());

      if (commandArgs.length === 1 && commandArgs[0] === 'reset') {
        delete users[userKey];
        await updateSetting('autorecordtyping_users', users);
        const fallback = getAutoRecordTypingPreference({ ...settings, autorecordtyping_users: users }, senderJid);
        return sendInteractive(client, m, fmt(
          `Your personal override was cleared. The global fallback is ${fallback.enabled ? 'ON' : 'OFF'} at ${fallback.seconds} second(s).\n│ Only your messages use your personal duration.`
        ));
      }

      const command = parseAutoRecordTypingCommand(commandArgs, userSettings);
      if (command.type === 'invalid') {
        return sendInteractive(client, m, fmt(`${usage(prefix).replaceAll('\n', '\n│ ')}\n│ Duration must be from 1 to 60 seconds.`));
      }

      if (command.type === 'status') {
        return sendInteractive(client, m, fmt(
          `Your setting: ${current.enabled ? 'ON ✅' : 'OFF ❌'}\n│ Duration: ${current.seconds} second(s) total (recording, then typing)\n│ This affects only messages sent by you.\n│ ${usage(prefix).replaceAll('\n', '\n│ ')}`
        ));
      }

      users[userKey] = { enabled: command.enabled, seconds: command.seconds };
      await updateSetting('autorecordtyping_users', users);
      return sendInteractive(client, m, fmt(
        `Your AutoRecordTyping is ${command.enabled ? 'ON ✅' : 'OFF ❌'}.\n│ Your duration: ${command.seconds} second(s) total, split between recording and typing.\n│ Other users’ settings are unchanged.`
      ));
    } catch (error) {
      console.error('[AUTORECORDTYPING COMMAND]:', error?.message || error);
      return sendInteractive(client, m, fmt('Could not update your preference. Please try again later.'));
    }
  }
};
