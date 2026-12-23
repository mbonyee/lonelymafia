function phoneNumberFromJid(jid) {
    const raw = String(jid || '').split('@')[0].split(':')[0];
    const digits = raw.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15 ? digits : '';
}

export default {
    name: 'getnumber',
    aliases: ['getnum', 'number'],
    description: 'Gets the phone number of the person whose message you replied to',
    run: async ({ m }) => {
        const quoted = m.quoted;
        if (!quoted) {
            return m.reply('Reply to someone’s message with .getnumber to see their WhatsApp number.');
        }

        const number = phoneNumberFromJid(quoted.sender || quoted.participant);
        if (!number) {
            return m.reply('I could not resolve a phone number for that message. Ask the person to send a new message and try again.');
        }

        return m.reply(`📱 WhatsApp number: +${number}`);
    }
};
