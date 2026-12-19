const TRUTHS = [
    'What is one small thing you have never told your closest friend?',
    'What is the funniest thing you believed as a child?',
    'What is one song you secretly love?',
    'What is the most awkward message you have sent to the wrong person?',
    'Which harmless habit do you wish you could stop?',
    'What is one goal you are nervous but excited to try?',
    'What is the silliest reason you have ever laughed?',
    'If you could instantly learn one skill, what would it be?'
];

const DARES = [
    'Send the group your best happy-face emoji.',
    'Give someone in the chat a genuine compliment.',
    'Type your next message using only three words.',
    'Share a song that always improves your mood.',
    'Use a silly nickname for yourself for the next five minutes.',
    'Send a photo of the nearest object that is your favorite color.',
    'Write a tiny thank-you message to someone who helped you recently.',
    'Describe your day using three emojis.'
];

const SMILES = [
    'Keep smiling—your good energy is contagious. 😊',
    'A little smile can make a big difference. You’ve got this! 😄',
    'Sending you a pocket-sized reason to smile today. 🌞',
    'You made it through every tough day so far. Keep going! 🙂',
    'Smile check: take a breath, relax your shoulders, and enjoy this moment. 😌'
];

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const bareJid = (jid) => String(jid || '').replace(/:\d+(?=@)/, '').toLowerCase();
const mentionText = (jid) => `@${String(jid || '').split('@')[0].split(':')[0]}`;

async function sendText(client, m, text, mentions = []) {
    return client.sendMessage(m.chat, { text, mentions });
}

async function pickMatch(client, m) {
    const explicit = m.mentionedJid?.[0] || m.quoted?.sender;
    const senderKey = bareJid(m.sender);
    if (explicit && bareJid(explicit) !== senderKey) return explicit;

    const isGroup = Boolean(m.isGroup || String(m.chat || '').endsWith('@g.us'));
    if (!isGroup) return null;

    let participants = m.metadata?.participants || m.groupMetadata?.participants;
    if (!Array.isArray(participants) && typeof client.groupMetadata === 'function') {
        try {
            participants = (await client.groupMetadata(m.chat))?.participants;
        } catch {
            participants = [];
        }
    }

    const botKey = bareJid(client.user?.id);
    const candidates = (Array.isArray(participants) ? participants : [])
        .map((participant) => participant?.id || participant?.jid || participant?.lid)
        .filter((jid) => jid && bareJid(jid) !== senderKey && bareJid(jid) !== botKey);
    return candidates.length ? pick(candidates) : null;
}

const commands = [
    {
        name: 'truth',
        aliases: ['truthquestion'],
        description: 'Get a light truth question for a group game.',
        run: async ({ client, m }) => sendText(client, m, `╭─❏ 「 TRUTH 」\n│ ${pick(TRUTHS)}\n╰───────────────\n> `)
    },
    {
        name: 'dare',
        aliases: ['safedare'],
        description: 'Get a safe, friendly dare for a group game.',
        run: async ({ client, m }) => sendText(client, m, `╭─❏ 「 DARE 」\n│ ${pick(DARES)}\n╰───────────────\n> `)
    },
    {
        name: 'smile',
        aliases: ['smiles', 'smileplease'],
        description: 'Get a cheerful smile message.',
        run: async ({ client, m }) => sendText(client, m, `╭─❏ 「 SMILE 」\n│ ${pick(SMILES)}\n╰───────────────\n> `)
    },
    {
        name: 'bf',
        aliases: ['boyfriend'],
        description: 'Randomly match a group member as a playful boyfriend pick.',
        run: async ({ client, m }) => {
            const target = await pickMatch(client, m);
            if (!target) return sendText(client, m, '╭─❏ 「 BF MATCH 」\n│ Use this in a group, or tag/reply to a friend.\n│ It is only a playful random match.\n╰───────────────\n> ');
            return sendText(client, m, `╭─❏ 「 BF MATCH 」\n│ Just for fun: your random boyfriend pick is ${mentionText(target)} 💙\n│ This is only a game—no real relationship claim.\n╰───────────────\n> `, [target]);
        }
    },
    {
        name: 'gf',
        aliases: ['girlfriend'],
        description: 'Randomly match a group member as a playful girlfriend pick.',
        run: async ({ client, m }) => {
            const target = await pickMatch(client, m);
            if (!target) return sendText(client, m, '╭─❏ 「 GF MATCH 」\n│ Use this in a group, or tag/reply to a friend.\n│ It is only a playful random match.\n╰───────────────\n> ');
            return sendText(client, m, `╭─❏ 「 GF MATCH 」\n│ Just for fun: your random girlfriend pick is ${mentionText(target)} 💜\n│ This is only a game—no real relationship claim.\n╰───────────────\n> `, [target]);
        }
    },
    {
        name: 'hack',
        aliases: ['fakehack', 'prankhack'],
        description: 'A fictional hacker-style prank simulation; it does not access accounts or devices.',
        run: async ({ client, m }) => {
            const target = m.mentionedJid?.[0] || m.quoted?.sender;
            const label = target ? mentionText(target) : 'this chat';
            const mentions = target ? [target] : [];
            return sendText(client, m, `╭─❏ 「 HACK SIMULATION 」\n│ 🖥️ Running a pretend movie-style scan on ${label}...\n│ ▰▰▰▰▰▰▰▰▰▰ 100%\n│ 😂 Prank only: no account, phone, or device was accessed.\n╰───────────────\n> `, mentions);
        }
    }
];

export default commands;
