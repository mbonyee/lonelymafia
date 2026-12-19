import { randomInt } from 'node:crypto';
import { sendInteractive } from '../../lib/sendInteractive.js';

const usage = (command) =>
    `╭─❏ 「 DICE ROLLER」\n│ Usage: ${command} [count]d[sides]\n│ Examples: ${command} · ${command} 2d20 · ${command} 3 8\n│ Count: 1–20 · Sides: 2–1000\n╰───────────────\n> `;

export default {
    name: 'dice2',
    description: 'Roll dice offline: .dice2 [count]d[sides] (default 1d6; maximum 20 dice and 1000 sides).',
    run: async (context) => {
        const { client, m, text, args, prefix } = context;
        const command = `${prefix || '.'}dice2`;
        const rawInput = Array.isArray(args) && args.length ? args.join(' ') : text ?? '';
        const input = String(rawInput).trim();

        let count = 1;
        let sides = 6;

        if (input) {
            const diceMatch = input.match(/^(\d+)\s*d\s*(\d+)$/i);
            const pairMatch = input.match(/^(\d+)\s+(\d+)$/);
            const match = diceMatch || pairMatch;

            if (!match) {
                return sendInteractive(client, m, `Invalid dice input.\n${usage(command)}`);
            }

            count = Number(match[1]);
            sides = Number(match[2]);

            if (!Number.isSafeInteger(count) || count < 1 || count > 20) {
                return sendInteractive(client, m, `Count must be between 1 and 20.\n${usage(command)}`);
            }
            if (!Number.isSafeInteger(sides) || sides < 2 || sides > 1000) {
                return sendInteractive(client, m, `Sides must be between 2 and 1000.\n${usage(command)}`);
            }
        }

        const rolls = Array.from({ length: count }, () => randomInt(1, sides + 1));
        const total = rolls.reduce((sum, roll) => sum + roll, 0);
        const result = `╭─❏ 「 DICE ROLLER」\n│ 🎲 ${count}d${sides}\n│ Rolls: ${rolls.join(', ')}\n│ Total: ${total}\n╰───────────────\n> `;

        return sendInteractive(client, m, result);
    }
};
