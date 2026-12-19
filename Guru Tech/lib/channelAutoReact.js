export function isNewsletterJid(jid) {
  return typeof jid === 'string' && jid.toLowerCase().endsWith('@newsletter');
}

// Channel reactions were retired; .autoreactstatus now applies only to personal WhatsApp statuses.
export function isAutoReactEnabled() {
  return false;
}
