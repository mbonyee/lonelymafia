const MESSAGE_WRAPPERS = [
    'groupStatusMessageV2',
    'groupStatusMessage',
    'ephemeralMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'documentWithCaptionMessage'
];

const MEDIA_TYPES = {
    imageMessage: 'image',
    videoMessage: 'video',
    ptvMessage: 'video',
    stickerMessage: 'sticker',
    audioMessage: 'audio',
    pttMessage: 'audio',
    documentMessage: 'document'
};

export function unwrapStatusMessage(message) {
    let current = message;
    for (let depth = 0; depth < 6 && current && typeof current === 'object'; depth++) {
        let wrapped;
        for (const wrapper of MESSAGE_WRAPPERS) {
            if (current[wrapper]?.message) {
                wrapped = current[wrapper].message;
                break;
            }
        }
        if (!wrapped) break;
        current = wrapped;
    }
    return current && typeof current === 'object' ? current : null;
}

export function extractStatusPayload(statusMessage) {
    const content = unwrapStatusMessage(statusMessage?.message);
    if (!content) return null;

    for (const [kind, mediaType] of Object.entries(MEDIA_TYPES)) {
        const media = content[kind];
        if (media && typeof media === 'object') {
            return {
                kind,
                mediaType,
                media,
                caption: typeof media.caption === 'string' ? media.caption : ''
            };
        }
    }

    const text = typeof content.conversation === 'string'
        ? content.conversation
        : typeof content.extendedTextMessage?.text === 'string'
            ? content.extendedTextMessage.text
            : '';
    return text ? { kind: 'text', text } : null;
}

export function isStatusBroadcast(statusMessage) {
    return statusMessage?.key?.remoteJid === 'status@broadcast'
        || statusMessage?.key?.remoteJidAlt === 'status@broadcast';
}

export function getStatusDedupeKey(statusMessage) {
    const key = statusMessage?.key || {};
    const id = key.id || key.server_id || statusMessage?.newsletterServerId;
    if (!id) return null;
    const sender = key.participantAlt || key.participant || key.remoteJidAlt || '';
    return `${sender || 'status'}:${id}`;
}

export function getStatusCaptureLabel(settings = {}, { groupStatus = false } = {}) {
    const enabled = (value) => value === true || value === 1 || (typeof value === 'string' && ['true', '1', 'on', 'yes'].includes(value.toLowerCase().trim()));
    const explicitStatusProtection = enabled(settings.antideletestatus);
    const antiDeleteOwnerMode = explicitStatusProtection || settings.antidelete_global_mode === 'private';
    if (explicitStatusProtection && !groupStatus) return '🛡️ WhatsApp status copied for Anti-Delete Status protection';
    if (antiDeleteOwnerMode) return groupStatus
        ? '🛡️ Group status copied to the bot owner DM for Anti-Delete protection'
        : '🛡️ WhatsApp status copied for Anti-Delete protection';
    if (groupStatus) return enabled(settings.autosavegroupstatus) ? '📥 WhatsApp group status saved' : null;
    if (enabled(settings.autosavestatus)) return '📥 WhatsApp status saved';
    return null;
}
