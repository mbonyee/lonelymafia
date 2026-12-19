import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { normalizeCallNumber, parseAntiCallCommand, resolveAntiCallPolicy } from '../../lib/antiCallPolicy.js';

const fmt = (message) => `╭─❏ 「 ANTICALL 」\n│ ${message}\n╰───────────────\n> `;
const USAGE = (prefix) => `Usage:\n${prefix}anticall <decline|warn|block|off>\n${prefix}anticall person <number> <decline|warn|block|off>\n${prefix}anticall list`;

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args = [], prefix = '.' } = context;
        try {
            const settings = await getSettings();
            const command = parseAntiCallCommand(args);
            const modeLabel = (mode) => ({ decline: 'DECLINE', warn: 'WARN', block: 'BLOCK', off: 'OFF' })[mode] || 'OFF';
            if (command.type === 'invalid') return sendInteractive(client, m, fmt(`Invalid anti-call option.\n${USAGE(prefix)}\n\nCall policies are currently caller-specific; the available call event does not expose a reliable chat/group scope.`));

            if (command.type === 'status') {
                const mode = resolveAntiCallPolicy(settings);
                const overrides = settings.anticall_users && typeof settings.anticall_users === 'object' ? settings.anticall_users : {};
                return sendInteractive(client, m, fmt(`Default policy: ${modeLabel(mode)}\nCaller overrides: ${Object.keys(overrides).length}\nDECLINE rejects the call; WARN rejects and sends a warning; BLOCK rejects and blocks the WhatsApp caller when supported; OFF ignores calls.\n${USAGE(prefix)}`));
            }
            if (command.type === 'list') {
                const overrides = settings.anticall_users && typeof settings.anticall_users === 'object' ? settings.anticall_users : {};
                const entries = Object.entries(overrides).slice(0, 40).map(([number, mode]) => `+${number}: ${modeLabel(mode)}`);
                return sendInteractive(client, m, fmt(`Per-caller policies:\n${entries.length ? entries.join('\n') : 'none'}\n${Object.keys(overrides).length > 40 ? `Showing 40 of ${Object.keys(overrides).length}.` : ''}\n${USAGE(prefix)}`));
            }

            if (command.type === 'global') {
                await updateSetting('anticall_mode', command.mode);
                await updateSetting('anticall', command.mode !== 'off');
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, fmt(`Default anti-call policy set to ${modeLabel(command.mode)}.\n${command.mode === 'block' ? 'This may block the caller in WhatsApp, not just in the bot.' : ''}`));
            }

            const overrides = settings.anticall_users && typeof settings.anticall_users === 'object' ? { ...settings.anticall_users } : {};
            overrides[command.number] = command.mode;
            await updateSetting('anticall_users', overrides);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt(`Policy for +${command.number} set to ${modeLabel(command.mode)}.`));
        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt(`Could not update anti-call settings: ${error?.message || 'try again later'}.`));
        }
    });
};
