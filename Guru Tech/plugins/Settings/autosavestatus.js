import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { OWNER_NUMBER } from '../../config/settings.js';

const isEnabled = (value) => value === true || value === 1 || (typeof value === 'string' && ['true', '1', 'on', 'yes'].includes(value.toLowerCase().trim()));
const fmt = (text) => `╭─❏ 「 AUTO-SAVE STATUS 」\n│ ${text}\n╰───────────────\n> `;

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args, prefix } = context;
        const settings = await getSettings();
        const value = String(args?.[0] || '').toLowerCase().trim();
        const current = isEnabled(settings?.autosavestatus);

        if (!['on', 'off'].includes(value)) {
            const state = current ? 'ON ✅' : 'OFF ❌';
            return sendInteractive(client, m, fmt(`Status auto-save: ${state}\nDestination: the configured owner’s private WhatsApp chat.\n\nEnable: ${prefix}autosavestatus on\nDisable: ${prefix}autosavestatus off`));
        }

        const enable = value === 'on';
        if (enable && !OWNER_NUMBER) {
            return sendInteractive(client, m, fmt(`Cannot enable: OWNER_NUMBER is not configured in the hosting environment. No owner number is stored in this repository.`));
        }
        if (enable === current) {
            return sendInteractive(client, m, fmt(`Status auto-save is already ${enable ? 'ON' : 'OFF'}.`));
        }

        await updateSetting('autosavestatus', enable);
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, fmt(enable
            ? `Status auto-save is ON. New incoming text, images, videos, audio, stickers, and documents will be forwarded to the configured owner DM.`
            : `Status auto-save is OFF. Incoming statuses will no longer be forwarded.`));
    });
};
