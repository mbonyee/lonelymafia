export function isNewsletterJid(jid) {
    return typeof jid === 'string' && jid.toLowerCase().endsWith('@newsletter');
}

export function isAutoReactEnabled(value) {
    if (value === true || value === 1) return true;
    if (typeof value !== 'string') return false;
    return !['', 'off', 'false', '0', 'disabled', 'no'].includes(value.toLowerCase().trim());
}
