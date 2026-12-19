function digits(value) {
    return String(value ?? '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

export function normalizeWarmupUser(value) {
    const number = digits(value);
    return number.length >= 5 ? number : '';
}

function findForbiddenContent(value, depth = 0) {
    if (!value || typeof value !== 'object' || depth > 8) return false;
    for (const [key, child] of Object.entries(value)) {
        if (['reactionMessage', 'protocolMessage', 'editedMessage', 'editMessage', 'groupStatusMessage', 'groupStatusMessageV2'].includes(key)) return true;
        if (key === 'contextInfo' && child && typeof child === 'object') {
            if (child.quotedMessage || child.stanzaId || child.quotedMessageId) return true;
        }
        if (findForbiddenContent(child, depth + 1)) return true;
    }
    return false;
}

export function isEligibleWarmupMessage(message, ownerNumber = '') {
    const key = message?.key || {};
    const remoteJid = key.remoteJidAlt || key.remoteJid || '';
    const participant = key.participantAlt || key.participant || remoteJid;
    if (key.fromMe || !message?.message || !remoteJid || remoteJid === 'status@broadcast' || remoteJid.endsWith('@newsletter')) return false;
    const ownerDigits = digits(ownerNumber);
    if (ownerDigits && (digits(remoteJid) === ownerDigits || digits(participant) === ownerDigits)) return false;
    return !findForbiddenContent(message.message);
}

export function updateWarmupRecord(records, userId, action) {
    const user = normalizeWarmupUser(userId);
    if (!user) return { records: { ...(records || {}) }, record: null };
    const next = { ...(records && typeof records === 'object' ? records : {}) };
    const current = next[user] && typeof next[user] === 'object' ? next[user] : { enabled: false, count: 0 };
    const count = Math.max(0, Number(current.count) || 0);
    let record;
    if (action === 'on') record = { enabled: true, count };
    else if (action === 'off') record = { enabled: false, count };
    else if (action === 'reset') record = { enabled: Boolean(current.enabled), count: 0 };
    else record = { enabled: Boolean(current.enabled), count };
    next[user] = record;
    return { records: next, record };
}
