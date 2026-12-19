import { getSettings, getGroupSettings, getGroupSettingsFresh, updateSetting, updateGroupSetting } from '../../database/config.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { canManageAntiDeleteScope, parseAntiDeleteCommand } from '../../lib/antiDelete.js';

function formatReply(message) {
  return `╭─❏ 「 ANTIDELETE 」\n│ ${message}\n╰───────────────\n> `;
}

export default async (context) => {
  const { client, m, args = [], prefix = '.', Owner } = context;
  const isGroup = m.chat?.endsWith('@g.us') === true;
  const command = parseAntiDeleteCommand(args);

  await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

  try {
    const settings = await getSettings();
    const groupSettings = isGroup ? await getGroupSettings(m.chat) : null;

    if (command.type === 'status') {
      const statusLines = [
        `│ Private chats: ${settings.antidelete ? 'ON ✅' : 'OFF ❌'} (owner only)`
      ];
      if (isGroup) statusLines.push(`│ This group: ${groupSettings.antidelete ? 'ON ✅' : 'OFF ❌'} (group admins)`);
      return sendInteractive(client, m, formatReply(
        `Recovered messages and media are forwarded back into their original private chat or group.\n${statusLines.join('\n')}\n│\n│ Usage:\n│ ${prefix}antidelete private on|off\n│ ${prefix}antidelete group on|off (in a group)`
      ));
    }

    if (command.type === 'invalid') {
      return sendInteractive(client, m, formatReply(
        `Usage: ${prefix}antidelete private on|off\n│ ${prefix}antidelete group on|off (in a group)`
      ));
    }

    const { scope, enabled } = command;
    if (scope === 'private') {
      if (!canManageAntiDeleteScope(scope, { isOwner: Boolean(Owner) })) return sendInteractive(client, m, formatReply('Only the bot owner can change private-chat Anti-Delete.'));
      const current = settings.antidelete === true;
      if (current === enabled) return sendInteractive(client, m, formatReply(`Private-chat Anti-Delete is already ${enabled ? 'ON' : 'OFF'}.`));
      await updateSetting('antidelete', enabled);
      return sendInteractive(client, m, formatReply(`Private-chat Anti-Delete is now ${enabled ? 'ON ✅' : 'OFF ❌'}.`));
    }

    if (!isGroup) return sendInteractive(client, m, formatReply('Use the group option inside the group you want to configure.'));
    if (!canManageAntiDeleteScope(scope, { isGroup, isAdmin: m.isAdmin === true, isOwner: Boolean(Owner) })) {
      return sendInteractive(client, m, formatReply('Only a group admin or the bot owner can change this group setting.'));
    }

    const current = groupSettings.antidelete === true;
    if (current === enabled) return sendInteractive(client, m, formatReply(`Anti-Delete for this group is already ${enabled ? 'ON' : 'OFF'}.`));
    await updateGroupSetting(m.chat, 'antidelete', enabled);
    await getGroupSettingsFresh(m.chat);
    return sendInteractive(client, m, formatReply(`Anti-Delete for this group is now ${enabled ? 'ON ✅' : 'OFF ❌'}.`));
  } catch (error) {
    console.error('[ANTIDELETE COMMAND]:', error?.message || error);
    return sendInteractive(client, m, formatReply('Could not update or read the Anti-Delete setting. Please try again later.'));
  }
};
