import { sendInteractive } from '../../lib/sendInteractive.js';

const MAX_INPUT_LENGTH = 10_000;
const MAX_OUTPUT_LENGTH = 3_500;

export function formatJson(input) {
    if (typeof input !== 'string' || input.trim().length === 0) {
        throw new TypeError('Input must be non-empty JSON text.');
    }
    if (input.length > MAX_INPUT_LENGTH) {
        throw new RangeError(`Input exceeds the ${MAX_INPUT_LENGTH}-character limit.`);
    }

    let value;
    try {
        value = JSON.parse(input);
    } catch {
        throw new SyntaxError('Input is not valid JSON.');
    }

    const formatted = JSON.stringify(value, null, 2);
    if (formatted.length > MAX_OUTPUT_LENGTH) {
        throw new RangeError(`Formatted JSON exceeds the ${MAX_OUTPUT_LENGTH}-character output limit.`);
    }
    return formatted;
}

export default {
    name: 'jsonformat',
    description: 'Safely pretty-prints JSON with two-space indentation.',
    async run(context) {
        const { client, m, text, args, prefix } = context;
        const suppliedText = typeof text === 'string' && text.trim()
            ? text
            : Array.isArray(args)
                ? args.join(' ')
                : typeof args === 'string'
                    ? args
                    : '';

        try {
            const formatted = formatJson(suppliedText);
            await sendInteractive(client, m, formatted);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not format JSON.';
            const usage = `Usage: ${prefix || '.'}jsonformat <JSON>`;
            await sendInteractive(client, m, `${message}\n${usage}`);
        }
    }
};
