import { getSettings, getSudoUsers, getBannedUsers } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { botname } from '../../config/settings.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { resolveAntiCallPolicy } from '../../lib/antiCallPolicy.js';

export default {
  name: 'settings',
  aliases: ['config', 'botsettings', 'mysettings', 'set'],
  description: 'Displays all bot settings with descriptions',
  run: async (context) => {
    await ownerMiddleware(context, async () => {
      const { client, m, prefix } = context;
      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
      const bName = botname || '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰';

      const settings = await getSettings();
      const sudoUsers = await getSudoUsers();
      const bannedUsers = await getBannedUsers();
      let groupCount = 0;
      try { groupCount = Object.keys(await client.groupFetchAllParticipating()).length; } catch (e) {}

      const fmt = (name, desc, status, cmd, example) => {
        return `│ *${name}*\n│   ${desc}\n│   Status: ${status}\n│   Change: ${cmd}\n│   Example: ${example}\n│\n`;
      };

      const message =
        `*${bName} Settings*\n\n` +
        `╭─❏ 「 Bot Info」\n` +
        `│ Bot Name: ${bName}\n` +
        `│ Sudo Users: ${sudoUsers.length}\n` +
        `│ Banned Users: ${bannedUsers.length}\n` +
        `│ Total Groups: ${groupCount}\n` +
        `│\n` +
        `╭─❏ 「 All Settings」\n│\n` +
        fmt(
          'Auto-React Status',
          'Automatically reacts to personal WhatsApp status updates with an emoji; channel posts are excluded.',
          settings.autolike ? '✅ ON' : '❌ OFF',
          `${prefix}autoreactstatus on/off`,
          `${prefix}autoreactstatus on`
        ) +
        fmt(
          'Auto-View Status',
          'Automatically views/opens contacts status stories so they see your view.',
          settings.autoview ? '✅ ON' : '❌ OFF',
          `${prefix}autoviewstatus on/off`,
          `${prefix}autoviewstatus off`
        ) +
        fmt(
          'Auto-Read Messages',
          'Automatically reads incoming messages and shows blue ticks to senders.',
          settings.autoread ? '✅ ON' : '❌ OFF',
          `${prefix}autoread on/off`,
          `${prefix}autoread on`
        ) +
        fmt(
          'Status Reaction Emoji',
          'Sets which emoji is used when auto-liking status updates.',
          settings.autolikeemoji || '❤️',
          `${prefix}reaction <emoji>`,
          `${prefix}reaction 🔥`
        ) +
        fmt(
          'Bot Prefix',
          'The character used before commands to trigger the bot.',
          settings.prefix || '.',
          `${prefix}prefix <symbol>`,
          `${prefix}prefix !`
        ) +
        fmt(
          'Auto-Bio Update',
          'Automatically updates your WhatsApp bio with bot uptime info.',
          settings.autobio ? '✅ ON' : '❌ OFF',
          `${prefix}autobio on/off`,
          `${prefix}autobio on`
        ) +
        fmt(
          'Anti-Call Protection',
          'Caller-specific policy: decline, warn, block, or off.',
          resolveAntiCallPolicy(settings).toUpperCase(),
          `${prefix}anticall <decline|warn|block|off>`,
          `${prefix}anticall status`
        ) +
        fmt(
          'Chatbot Auto-Reply (PM)',
          'Enables AI chatbot that auto-replies to private messages.',
          settings.chatbotpm ? '✅ ON' : '❌ OFF',
          `${prefix}chatbotpm on/off`,
          `${prefix}chatbotpm on`
        ) +
        fmt(
          'Bot Mode',
          'Public = everyone can use. Private = only owner/sudo can use.',
          settings.mode || 'public',
          `${prefix}mode <public/private>`,
          `${prefix}mode private`
        ) +
        fmt(
          'Presence Display',
          'Controls what others see: online, typing, or recording.',
          settings.presence || 'online',
          `${prefix}presence <online/typing/recording>`,
          `${prefix}presence typing`
        ) +
        fmt(
          'AutoRecordTyping',
          'Each user can set a personal recording-then-typing delay for their own messages (1–60 seconds).',
          `${Object.keys(settings.autorecordtyping_users || {}).length} personal setting(s) · global fallback ${settings.autorecordtyping ? 'ON' : 'OFF'}`,
          `${prefix}autorecordtyping on [seconds] | off | seconds <1-60> | reset`,
          `${prefix}autorecordtyping on 15`
        ) +
        fmt(
          'Anti-Delete Recovery',
          'Owner global private mode sends deleted messages from all chats to the configured owner DM; global public mode restores them where deleted. Per-chat routes apply when no owner global mode is active.',
          `Global: ${settings.antidelete_global_mode || 'off'} · ${Object.keys(settings.antidelete_routes || {}).length} per-chat route(s)`,
          `${prefix}antidelete private [on/off] | ${prefix}antidelete public [on/off]`,
          `${prefix}antidelete private`
        ) +
        fmt(
          'Anti-Edit Tracker',
          'Catches edited messages and sends original + edited to your DM.',
          settings.antiedit ? '✅ ON' : '❌ OFF',
          `${prefix}antiedit on/off`,
          `${prefix}antiedit on`
        ) +
        fmt(
          'Sticker Pack Name',
          'Sets the pack name shown on stickers created by the bot.',
          settings.packname || '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
          `${prefix}stickerwm <name>`,
          `${prefix}stickerwm MyPack`
        ) +
        fmt(
          'Start Message',
          'Sends a welcome message when the bot connects successfully.',
          settings.startmessage ? '✅ ON' : '❌ OFF',
          `${prefix}startmessage on/off`,
          `${prefix}startmessage off`
        ) +
        fmt(
          'Multi-Prefix',
          'When ON, bot responds to any prefix symbol (. ! # / $ ? + - * ~) or no prefix at all.',
          settings.multiprefix === true || settings.multiprefix === 'true' ? '✅ ON' : '❌ OFF',
          `${prefix}multiprefix on/off`,
          `${prefix}multiprefix on`
        ) +
        fmt(
          'Auto AI',
          'Automatically replies to DMs and @mentions using an AI model.',
          settings.autoai === true || settings.autoai === 'true' ? '✅ ON' : '❌ OFF',
          `${prefix}autoai on/off`,
          `${prefix}autoai on`
        ) +
        fmt(
          'Anti-View-Once',
          'Saves view-once images/videos to your DM so they never disappear.',
          settings.antiviewonce ? '✅ ON' : '❌ OFF',
          `${prefix}antiviewonce on/off`,
          `${prefix}antiviewonce on`
        ) +
        fmt(
          'Channel Auto-React',
          'Channel post reactions are disabled. Use Auto-React Status for personal WhatsApp status updates only.',
          '❌ OFF (disabled)',
          'Not configurable',
          'Disabled'
        ) +
        fmt(
          'Auto-Save Status',
          'When enabled, forwards incoming statuses to the configured owner DM.',
          settings.autosavestatus === true || settings.autosavestatus === 'true' || settings.autosavestatus === 1 ? '✅ ON' : '❌ OFF',
          `${prefix}autosavestatus on/off`,
          `${prefix}autosavestatus on`
        ) +
        fmt(
          'Anti-Delete Status',
          'Copies incoming statuses to the configured owner DM immediately so they remain available if removed.',
          settings.antideletestatus === true || settings.antideletestatus === 'true' || settings.antideletestatus === 1 ? '✅ ON' : '❌ OFF',
          `${prefix}antideletestatus on/off`,
          `${prefix}antideletestatus on`
        ) +
        fmt(
          'Auto-View Group Status',
          'Automatically marks incoming group status posts as viewed.',
          settings.autoviewgroupstatus ? '✅ ON' : '❌ OFF',
          `${prefix}autoviewgroupstatus on/off`,
          `${prefix}autoviewgroupstatus on`
        ) +
        fmt(
          'Auto-React Group Status',
          'Automatically reacts to incoming group status posts.',
          settings.autoreactgroupstatus ? '✅ ON' : '❌ OFF',
          `${prefix}autoreactgroupstatus on/off`,
          `${prefix}autoreactgroupstatus on`
        ) +
        fmt(
          'Auto-Save Group Status',
          'Copies group status posts to the configured owner DM.',
          settings.autosavegroupstatus ? '✅ ON' : '❌ OFF',
          `${prefix}autosavegroupstatus on/off`,
          `${prefix}autosavegroupstatus on`
        ) +
        fmt(
          'Status Save Timing',
          `Forwarding delay: ${settings.statusdelay || 'off'} · exclusions: ${Array.isArray(settings.statussaveexcluded) ? settings.statussaveexcluded.length : 0}`,
          'Owner-controlled',
          `${prefix}statusdelay <off|5-15s|30s|1m>`,
          `${prefix}statussaveexclude list`
        ) +
        fmt(
          'Warmup Counter',
          'Opt-in per account; reactions, edits, replies, and owner chats are excluded.',
          'Per-user',
          `${prefix}warmup status | on | off | reset`,
          `${prefix}warmup status`
        ) +
        fmt(
          'Stealth Mode',
          'Auto-deletes commands and bot replies 8 seconds after execution.',
          settings.stealth === true || settings.stealth === 'true' ? '✅ ON' : '❌ OFF',
          `${prefix}stealth on/off`,
          `${prefix}stealth on`
        ) +
        fmt(
          'Device Mode',
          'Button display mode: android uses select list buttons, ios uses text-only responses.',
          settings.device || process.env.DEVICE || 'default (android)',
          `${prefix}device android/ios/default`,
          `${prefix}device ios`
        ) +
        `╭─❏ 「 Tips」\n` +
        `│ Only owner/sudo can change settings.\n` +
        `│ Settings save instantly to database.\n` +
        `╰───────────────\n> `;

      await sendInteractive(client, m, message);
    });
  }
};
