import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { parseStatusDelay } from '../../lib/statusAutomation.js';

const fmt = (text) => `╭─❏ 「 STATUS DELAY 」\n│ ${text}\n╰───────────────\n> `;

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args = [], prefix = '.' } = context;
        const settings = await getSettings();
        const value = String(args[0] || '').trim();
        const usage = `Usage: ${prefix}statusdelay off | 5-15s | 30s | 1m`;
        if (!value || ['status', 'show'].includes(value.toLowerCase())) {
            return sendInteractive(client, m, fmt(`Current forwarding delay: ${parseStatusDelay(settings.statusdelay) || 'off'}\nThis delays status copies; Anti-Delete Status remains immediate.\n${usage}`));
        }
        const delay = parseStatusDelay(value);
        if (!delay) return sendInteractive(client, m, fmt(`Invalid delay. Choose off, 5-15s (random), 30s, or 1m.\n${usage}`));
        await updateSetting('statusdelay', delay);
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, fmt(`Status forwarding delay set to ${delay}. Anti-Delete Status copies are never delayed.`));
    });
};
