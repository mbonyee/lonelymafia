import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import { getSettings, updateSetting } from '../../database/config.js';
import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';
import { getDeviceMode } from '../../lib/deviceMode.js';
import { sendInteractive } from '../../lib/sendInteractive.js';

export default async (context) => {
    await ownerMiddleware(context, async () => {
        const { client, m, args, prefix } = context;
        await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

        const fmt = (title, msg) =>
            `╭─❏ 「 ${title}」\n│ ${msg}\n╰───────────────\n> `;

        try {
            const settings = await getSettings();

            const value = args.join(' ').toLowerCase();

            const _ON  = new Set(['on','enable','enabled','activate','activated','true','1','yes','start']);
          const _OFF = new Set(['off','disable','disabled','deactivate','deactivated','false','0','no','stop']);
        if (_ON.has(value) || _OFF.has(value)) {
                const action = _ON.has(value);
                if (settings.antiviewonce === action) {
                    await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                    return await sendInteractive(client, m, fmt('ANTIVIEWONCE', `Private-chat auto-save is already ${value.toUpperCase()}.\n│ Group view-once media is always retrieved with ${prefix}vv.\n│ \n│ 📌 Usage: ${prefix}antiviewonce on | ${prefix}antiviewonce off`));
                }

                await updateSetting('antiviewonce', action);
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return await sendInteractive(client, m, fmt('ANTIVIEWONCE', `Private-chat auto-save ${value.toUpperCase()}. ${action ? 'Group view-once media still requires .vv.' : 'Private view-once media will not be copied.'}\n│ \n│ 📌 Usage: ${prefix}antiviewonce on | ${prefix}antiviewonce off`));
            }

            await client.sendMessage(m.chat, { react: { text: '📋', key: m.reactKey } });
            await sendInteractive(client, m, `╭─❏ 「 ANTIVIEWONCE 」\n│ Private chats: ${settings.antiviewonce ? 'AUTO-SAVE ✅' : 'OFF ❌'}\n│ Groups: use ${prefix}vv manually\n│ \n│ To turn ON:  ${prefix}antiviewonce on\n│ To turn OFF: ${prefix}antiviewonce off\n╰───────────────\n> `);

        } catch (error) {
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
            await sendInteractive(client, m, fmt('ANTIVIEWONCE', `Something broke: ${error.message || 'Try again later.'}`));
        }
    });
};
