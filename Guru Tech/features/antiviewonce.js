import { handleViewOnce } from '@whiskeysockets/baileys';
import { getCachedSettings } from '../lib/settingsCache.js';

const registered = new WeakSet();

function isEnabled(val) {
    if (val === true || val === 1) return true;
    if (typeof val === 'string') { const v = val.toLowerCase(); return v === 'true' || v === '1' || v === 'on'; }
    return false;
}

export default async (client, m) => {
    try {
        if (!client?.ev || registered.has(client)) return;
        registered.add(client);

        client.viewOnceHandler = handleViewOnce(client, {
            onViewOnce: async (result) => {
                try {
                    const chatJid = String(result.chatJid || '');
                    if (chatJid.endsWith('@g.us')) return;

                    const settings = await getCachedSettings();
                    if (!isEnabled(settings?.antiviewonce)) return;

                    const rawBot = client.user?.id || '';
                    const decodedBot = client.decodeJid ? client.decodeJid(rawBot) : rawBot;
                    const botJid = decodedBot.includes(':')
                        ? decodedBot.split(':')[0] + '@s.whatsapp.net'
                        : decodedBot;
                    if (!botJid) return;

                    const caption = '╭─❏ 「 VIEW ONCE SAVED 」\n│ Automatically saved from a private chat.\n╰───────────────\n> ';

                    if (result.type === 'image') {
                        await client.sendMessage(botJid, { image: result.buffer, caption });
                    } else if (result.type === 'video' || result.type === 'ptv') {
                        await client.sendMessage(botJid, { video: result.buffer, caption });
                    } else {
                        const mime = result.mimetype || 'audio/ogg; codecs=opus';
                        await client.sendMessage(botJid, { audio: result.buffer, mimetype: mime, ptt: true });
                        await client.sendMessage(botJid, { text: caption });
                    }
                } catch (e) {
                    console.log('❌ [ANTIVIEWONCE]:', e?.message || e);
                }
            },
            onError: (error) => {
                console.log('⚠️ [ANTIVIEWONCE]', error?.message || error);
            }
        });
    } catch (e) {
        console.log('❌ [ANTIVIEWONCE]:', e?.message || e);
    }
};
