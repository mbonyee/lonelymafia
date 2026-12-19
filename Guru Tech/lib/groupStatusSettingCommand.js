import { getSettings, updateSetting } from '../database/config.js';
import ownerMiddleware from '../utils/botUtil/Ownermiddleware.js';
import { sendInteractive } from './sendInteractive.js';
import { OWNER_NUMBER } from '../config/settings.js';
import { isSettingEnabled } from './statusAutomation.js';

export function createGroupStatusSettingCommand(setting, title, onDescription, { requiresOwnerNumber = false } = {}) {
    return async (context) => {
        await ownerMiddleware(context, async () => {
            const { client, m, args = [], prefix = '.' } = context;
            const value = String(args[0] || '').toLowerCase().trim();
            const settings = await getSettings();
            const current = isSettingEnabled(settings?.[setting]);
            const usage = `${prefix}${setting} on | ${prefix}${setting} off`;
            const fmt = (message) => `╭─❏ 「 ${title.toUpperCase()} 」\n│ ${message}\n╰───────────────\n> `;

            if (!['on', 'off'].includes(value)) {
                return sendInteractive(client, m, fmt(`Status: ${current ? 'ON ✅' : 'OFF ❌'}\n${onDescription}\n\nUsage: ${usage}`));
            }
            const enable = value === 'on';
            if (enable && requiresOwnerNumber && !OWNER_NUMBER) {
                return sendInteractive(client, m, fmt('Cannot enable: OWNER_NUMBER must be configured in the hosting environment. No owner number is stored in this repository.'));
            }
            if (enable === current) {
                return sendInteractive(client, m, fmt(`${title} is already ${enable ? 'ON ✅' : 'OFF ❌'}.`));
            }
            await updateSetting(setting, enable);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
            return sendInteractive(client, m, fmt(`${title} is ${enable ? 'ON ✅' : 'OFF ❌'}. ${enable ? onDescription : 'It is disabled.'}`));
        });
    };
}
