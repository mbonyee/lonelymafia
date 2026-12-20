import { getSettings, getGroupSettings, getGroupSettingsFresh, updateSetting, updateGroupSetting } from '../../database/config.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import {
  canManageAntiDeleteScope,
  getAntiDeleteGlobalMode,
  getAntiDeletePrivateRecipients,
  getAntiDeleteRoute,
  parseAntiDeleteCommand
} from '../../lib/antiDelete.js';

function formatReply(message) {
  return `╭─❏ 「 ANTIDELETE 」\n│ ${message}\n╰───────────────\n> `;
}

function settingMap(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? { ...value } : {};
}

export default async (context) => {
  const { client, m, args = [], prefix = '.' } = context;
  const chatJid = m.chat || '';
  const isGroup = chatJid.endsWith('@g.us');
  const senderJid = m.sender || m.key?.participant || chatJid;
  const command = parseAntiDeleteCommand(args);

  await client.sendMessage(chatJid, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});

  try {
    const settings = await getSettings();
    const groupSettings = isGroup ? await getGroupSettings(chatJid) : null;
    const recipients = getAntiDeletePrivateRecipients(settings, chatJid);
    const globalMode = getAntiDeleteGlobalMode(settings);
    const route = getAntiDeleteRoute(chatJid, settings, groupSettings);

    if (command.type === 'status') {
      const lines = [
        `│ Delivery mode: ${route === 'private' ? 'PRIVATE DM copies' : route === 'public' ? 'PUBLIC in original chat' : 'OFF'}`
      ];
      if (globalMode) {
        lines.push(`│ Scope: ALL CHATS (owner global mode: ${globalMode.toUpperCase()})`);
        if (globalMode === 'private') lines.push('│ Recovery copies go to the configured bot owner DM.');
      } else if (isGroup) {
        const privateCopyEnabled = route === 'private' && recipients.includes(senderJid);
        lines.push(`│ Your private DM copy: ${privateCopyEnabled ? 'ON ✅' : 'OFF ❌'}`);
        lines.push('│ Public delivery can be changed by this group’s admins.');
      } else {
        lines.push(`│ This private chat: ${route === 'off' ? 'OFF ❌' : 'ON ✅'}`);
      }
      return sendInteractive(client, m, formatReply(
        `Deleted messages and media are forwarded as copies.\n${lines.join('\n')}\n│\n│ Usage:\n│ ${prefix}antidelete private [on|off]\n│ ${prefix}antidelete public [on|off] (in a group)`
      ));
    }

    if (command.type === 'invalid') {
      return sendInteractive(client, m, formatReply(
        `Usage: ${prefix}antidelete private [on|off]\n│ ${prefix}antidelete public [on|off] (in a group)`
      ));
    }

    const { scope, enabled } = command;
    const isOwner = Boolean(context.Owner);

    if (isOwner && enabled) {
      await updateSetting('antidelete_global_mode', scope);
      return sendInteractive(client, m, formatReply(
        scope === 'private'
          ? 'Global PRIVATE mode is ON for all supported chats. Deleted messages and media will be forwarded to the configured bot owner DM.'
          : 'Global PUBLIC mode is ON for all supported chats. Deleted messages and media will be forwarded back to the chat where they were deleted.'
      ));
    }

    if (isOwner && !enabled && globalMode === scope) {
      await updateSetting('antidelete_global_mode', null);
      return sendInteractive(client, m, formatReply(`Global ${scope.toUpperCase()} mode is OFF. Existing per-chat Anti-Delete settings now apply.`));
    }

    if (isOwner && !enabled && globalMode && globalMode !== scope) {
      return sendInteractive(client, m, formatReply(`Global ${globalMode.toUpperCase()} mode is still active. Use ${prefix}antidelete ${globalMode} off to clear it.`));
    }

    if (!isOwner && globalMode) {
      return sendInteractive(client, m, formatReply(`The bot owner’s global ${globalMode.toUpperCase()} mode applies to all chats and overrides per-chat settings.`));
    }

    if (scope === 'private') {
      if (!senderJid || senderJid.endsWith('@g.us')) {
        return sendInteractive(client, m, formatReply('Could not identify your personal WhatsApp account.'));
      }
      const privateUsers = settingMap(settings.antidelete_private_users);
      const currentRecipients = getAntiDeletePrivateRecipients(settings, chatJid);
      const nextRecipients = enabled
        ? [...new Set([...currentRecipients, senderJid])]
        : currentRecipients.filter((jid) => jid !== senderJid);
      if (nextRecipients.length) privateUsers[chatJid] = nextRecipients;
      else delete privateUsers[chatJid];

      const routes = settingMap(settings.antidelete_routes);
      routes[chatJid] = enabled ? 'private' : (route === 'public' ? 'public' : (nextRecipients.length ? 'private' : 'off'));
      await updateSetting('antidelete_private_users', privateUsers);
      await updateSetting('antidelete_routes', routes);
      return sendInteractive(client, m, formatReply(
        enabled
          ? `Private Anti-Delete is ON for you. Deleted messages in this chat will be sent to your DM; they will not be posted in the group while this private mode is active.`
          : `Your private Anti-Delete copy is OFF.${nextRecipients.length ? ' Other subscribed members remain enabled.' : ''}`
      ));
    }

    if (!isGroup) {
      return sendInteractive(client, m, formatReply('Public delivery is for groups. In a private chat, the original chat is already your DM.'));
    }
    if (!canManageAntiDeleteScope('public', { isGroup, isAdmin: m.isAdmin === true, isOwner: Boolean(context.Owner) })) {
      return sendInteractive(client, m, formatReply('Only a group admin or the bot owner can set public delivery for this group.'));
    }

    const routes = settingMap(settings.antidelete_routes);
    const currentRecipients = getAntiDeletePrivateRecipients(settings, chatJid);
    routes[chatJid] = enabled ? 'public' : (currentRecipients.length ? 'private' : 'off');
    await updateSetting('antidelete_routes', routes);
    await updateGroupSetting(chatJid, 'antidelete', enabled);
    await getGroupSettingsFresh(chatJid);
    return sendInteractive(client, m, formatReply(
      enabled
        ? 'Public Anti-Delete is ON. Deleted messages and media will be forwarded back into this group.'
        : `Public Anti-Delete is OFF.${currentRecipients.length ? ' Private DM subscribers remain enabled.' : ''}`
    ));
  } catch (error) {
    console.error('[ANTIDELETE COMMAND]:', error?.message || error);
    return sendInteractive(client, m, formatReply('Could not update or read the Anti-Delete setting. Please try again later.'));
  }
};
