import { getCachedSettings } from '../lib/settingsCache.js';
import { isAutoReactEnabled, isNewsletterJid } from '../lib/channelAutoReact.js';

const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '🙏', '👍', '🎉', '😍', '🤔', '😎', '💯', '✨', '🌟', '👏', '🥰', '😅', '😭', '🤩', '🫡', '😁', '🥳', '😱', '🤗', '👀', '💪', '🙌', '😴', '🤣', '😘', '😉', '🥺', '😆', '🤝', '👌', '🫶', '😌', '🤯', '🥲', '😜'];

let _lastEmoji = '';

export default async (client, m) => {
    try {
        if (!m?.key?.id || m.key?.fromMe) return;
        const remoteJid = [m.key?.remoteJidAlt, m.key?.remoteJid, m.chat].find(isNewsletterJid);
        if (!remoteJid) return;
        const settings = await getCachedSettings();
        if (!isAutoReactEnabled(settings?.autoreact)) return;
        const messageId = m.key?.server_id || m.newsletterServerId || m.key.id;
        if (!messageId || typeof client.newsletterReactMessage !== 'function') return;
        let emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
        if (emoji === _lastEmoji) emoji = EMOJIS[(EMOJIS.indexOf(emoji) + 1) % EMOJIS.length];
        _lastEmoji = emoji;
        await client.newsletterReactMessage(remoteJid, String(messageId), emoji);
    } catch (e) {
        console.log('❌ [AUTOREACT]:', e?.message || e);
    }
};
