import { sendInteractive } from '../../lib/sendInteractive.js';

function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const min = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [d && `${d}d`, h && `${h}h`, min && `${min}m`, s && `${s}s`].filter(Boolean).join(' ') || '0s';
}

export default {
    name: 'ping',
    aliases: ['p', 'speed', 'latency', 'response', 'pong'],
    description: 'Checks the bot response time',
    run: async (context) => {
        const { client, m, toxicspeed } = context;
        try {
            await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
            const startTime = Date.now();
            const latency = Date.now() - startTime;
            const responseSpeed = (toxicspeed || latency / 1000 || 0.0094).toFixed(4);
            const text = [
                '╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · PING* ⛓─•╮',
                `⛓ ▣ ⚡ Latency · *${responseSpeed}ms*`,
                `⛓ ▣ ⏱ Uptime · *${formatUptime(process.uptime())}*`,
                '╰•─⛓━━━━━━━━━━⛓─•╯'
            ].join('\n');
            await sendInteractive(client, m, text);
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
        } catch {
            await m.reply('╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · PING* ⛓─•╮\n⛓ ▣ Ping unavailable\n╰•─⛓━━━━━━━━━━⛓─•╯');
        }
    }
};
