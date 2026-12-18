import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { getDeviceMode } from '../../lib/deviceMode.js';
import { sendInteractive } from '../../lib/sendInteractive.js';

const MODES = {
    channel: ['on', 'all', 'everywhere', 'enable', 'enabled', 'activate', 'activated', 'true', '1', 'yes', 'start', 'channel', 'dm', 'dms', 'private', 'pm', 'direct', 'gc', 'group', 'groups', 'groupchat'],
    off: ['off', 'disable', 'disabled', 'deactivate', 'deactivated', 'false', '0', 'no', 'stop']
};

const LABEL = { channel: 'CHANNEL ONLY', off: 'OFF' };
const DESC = {
    channel: 'I will react to channel posts only.',
    off: 'No more auto reactions.'
};

const modeOf = (value) => {
    const v = String(value || '').toLowerCase().trim();
    for (const [mode, words] of Object.entries(MODES)) {
        if (words.includes(v)) return mode;
    }
    return null;
};

const currentMode = (settings) => {
    const v = settings?.autoreact;
    if (v === true || v === 1) return 'channel';
    if (typeof v === 'string') {
        const s = v.toLowerCase().trim();
        if (s !== 'false' && s !== '0' && s !== 'off') return 'channel';
    }
    return 'off';
};

const statusLine = (mode) => mode === 'off' ? 'OFF ❌' : `ON (${LABEL[mode]}) ✅`;

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        const fmt = (title, msg) =>
            `╭─❏ 「 ${title}」\n│ ${msg}\n╰───────────────\n> `;

        try {
            const settings = await getSettings();
            const value = args.join(' ').toLowerCase();
            const mode = modeOf(value);

            if (mode) {
                if (currentMode(settings) === mode) {
                    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                    return await sendInteractive(client, m, fmt('AUTOREACT', `Channel auto-react is already ${LABEL[mode]}.\n│ 📌 Usage: ${prefix}autoreact on | ${prefix}autoreact off`));
                }
                await updateSetting('autoreact', mode === 'off' ? false : mode);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return await sendInteractive(client, m, fmt('AUTOREACT', `Channel auto-react ${LABEL[mode]}. ${DESC[mode]}\n│ 📌 Usage: ${prefix}autoreact on | ${prefix}autoreact off`));
            }

            await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
            await sendInteractive(client, m, `╭─❏ 「 AUTOREACT 」\n│ Channel posts: ${statusLine(currentMode(settings))}\n│ DMs and groups: OFF\n│ \n│ ON:  ${prefix}autoreact on\n│ OFF: ${prefix}autoreact off\n╰───────────────\n> `);

        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, fmt('AUTOREACT', `Something broke: ${error.message || 'Try again later.'}`));
        }
    });
};
