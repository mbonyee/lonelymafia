import { handleViewOnce } from '@whiskeysockets/baileys';
import { OWNER_NUMBER } from '../config/settings.js';
import { getGroupSettings } from '../database/config.js';
import { getCachedSettings } from '../lib/settingsCache.js';
import { getAntiDeleteOwnerJid, getAntiDeleteRoute } from '../lib/antiDelete.js';

const registered = new WeakSet();

function isEnabled(val) {
    if (val === true || val === 1) return true;
    if (typeof val === 'string') { const v = val.toLowerCase(); return v === 'true' || v === '1' || v === 'on'; }
    return false;
}

export function shouldSaveViewOnce(chatJid, settings, groupSettings = null) {
    const privateAntiDelete = getAntiDeleteRoute(chatJid, settings, groupSettings) === 'private';
    return isEnabled(settings?.antiviewonce) || privateAntiDelete;
}

export default async (client, m) => {
    try {
        if (!client?.ev || registered.has(client)) return;
        registered.add(client);

        client.viewOnceHandler = handleViewOnce(client, {
            onViewOnce: async (result) => {
                try {
                    const chatJid = String(result.chatJid || '');
                    const settings = await getCachedSettings();
                    const groupSettings = chatJid.endsWith('@g.us') ? await getGroupSettings(chatJid) : null;
                    // Do not filter group messages based on group posting permissions.
                    // WhatsApp still delivers view-once media from admin-only groups;
                    // when this feature is enabled, copy it to the owner's DM.
                    if (!shouldSaveViewOnce(chatJid, settings, groupSettings)) return;

                    const rawBot = client.user?.id || '';
                    const decodedBot = client.decodeJid ? client.decodeJid(rawBot) : rawBot;
                    const botJid = getAntiDeleteOwnerJid(OWNER_NUMBER) || (decodedBot.includes(':')
                        ? decodedBot.split(':')[0] + '@s.whatsapp.net'
                        : decodedBot);
                    if (!botJid) return;

                    const caption = `╭─❏ 「 VIEW ONCE SAVED 」\n│ Automatically copied to the bot owner DM.\n│ Source: ${chatJid.endsWith('@g.us') ? 'Group' : 'Private chat'}\n╰───────────────\n> `;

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
