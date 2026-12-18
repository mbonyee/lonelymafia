import { getCachedSettings } from '../lib/settingsCache.js';
import { CHANNEL_JID } from '../config/settings.js';

const EMOJIS = ['❤️', '🔥', '😂', '😮', '😢', '🙏', '👍', '🎉', '😍', '🤔', '😎', '💯', '✨', '🌟', '👏', '🥰', '😅', '😭', '🤩', '🫡', '😁', '🥳', '😱', '🤗', '👀', '💪', '🙌', '😴', '🤣', '😘', '😉', '🥺', '😆', '🤝', '👌', '🫶', '😌', '🤯', '🥲', '😜'];

let _lastEmoji = '';

function normalizeMode(val) {
    if (val === true || val === 1) return 'channel';
    if (typeof val === 'string') {
        const v = val.toLowerCase().trim();
        if (v === 'channel' || v === 'true' || v === '1' || v === 'on' || v === 'all' || v === 'everywhere' || v === 'dm' || v === 'dms' || v === 'private' || v === 'pm' || v === 'gc' || v === 'group' || v === 'groups') return 'channel';
    }
    return 'off';
}

export default async (client, m) => {
    try {
        if (!m?.key?.id || m.key?.fromMe) return;
        const remoteJid = m.key?.remoteJid || m.chat || '';
        if (remoteJid !== CHANNEL_JID) return;
        const settings = await getCachedSettings();
        const mode = normalizeMode(settings?.autoreact);
        if (mode === 'off') return;
        let emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
        if (emoji === _lastEmoji) emoji = EMOJIS[(EMOJIS.indexOf(emoji) + 1) % EMOJIS.length];
        _lastEmoji = emoji;
        await client.sendMessage(CHANNEL_JID, { react: { text: emoji, key: m.key } });
    } catch (e) {
        console.log('❌ [AUTOREACT]:', e?.message || e);
    }
};
