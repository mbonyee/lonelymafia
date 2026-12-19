import fetch from 'node-fetch';
import { sendInteractive } from '../../lib/sendInteractive.js';

async function react(client, m, text) {
    if (!m.reactKey) return;
    await client.sendMessage(m.chat, { react: { text, key: m.reactKey } }).catch(() => {});
}

export default {
    name: 'imagine',
    aliases: ['aiimage', 'dream', 'generate'],
    description: 'Generates AI images from text prompts using Pollinations.ai',
    run: async (context) => {
        const { client, m, prefix } = context;

        const prompt = String(m.body || '').replace(new RegExp(`^${prefix}(imagine|aiimage|dream|generate)\\s*`, 'i'), '').trim();

        if (!prompt) {
            await react(client, m, '❌');
            return client.sendMessage(m.chat, {
                text: `╭─❏ 「 Eʀʀᴏʀ」
│ Forgot the prompt? Typical.\n│ Example: ${prefix}imagine a cat playing football\n╰───────────────\n> `,
                mentions: [m.sender]
            });
        }

        await react(client, m, '⌛');
        try {
            const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=768&model=flux&nologo=true&seed=${Math.floor(Math.random() * 99999)}`;

            const imgRes = await fetch(imageUrl, { timeout: 60000 });
            if (!imgRes.ok) throw new Error(`Image generation failed: ${imgRes.status}`);

            const buffer = Buffer.from(await imgRes.arrayBuffer());

            await client.sendMessage(
                m.chat,
                {
                    image: buffer,
                    caption: `╭─❏ 「 Aɪ Iᴍᴀɢᴇ」
│ Prompt: ${prompt}\n│ \n╰───────────────\n> `
                }
            );
            await react(client, m, '✅');

        } catch (error) {
            console.error('Imagine command error:', error);
            await react(client, m, '❌');
            await sendInteractive(client, m, `╭─❏ 「 Fᴀɪʟᴇᴅ」
│ Image generation failed.\n│ ${error.message}\n╰───────────────\n> `);
        }
    }
};
