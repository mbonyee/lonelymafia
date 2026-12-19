import { sendInteractive } from '../../lib/sendInteractive.js';

const MODES = new Set(['encode', 'decode']);
const FORMATS = new Set(['base64', 'url', 'rot13']);
const MAX_CHARS = 3000;

const rot13 = (value) => value.replace(/[a-zA-Z]/g, (letter) => {
    const base = letter <= 'Z' ? 65 : 97;
    return String.fromCharCode(((letter.charCodeAt(0) - base + 13) % 26) + base);
});

const usage = (prefix) => [
    'Usage:',
    `${prefix}obfuscate [encode|decode] [base64|url|rot13] <text>`,
    'Defaults: encode base64',
    `Maximum input: ${MAX_CHARS} characters`,
].join('\n');

export default {
    name: 'obfuscate',
    description: 'Encode or decode text using Base64, URL encoding, or ROT13 (offline).',
    run: async (context) => {
        const { client, m, text, args, prefix } = context;
        const commandPrefix = typeof prefix === 'string' ? prefix : '.';
        let remaining = Array.isArray(args) && args.length
            ? args.join(' ').trim()
            : String(text || '').trim();
        let mode = 'encode';
        let format = 'base64';

        const takeToken = () => {
            const match = remaining.match(/^(\S+)(?:\s+([\s\S]*))?$/);
            if (!match) return null;
            remaining = (match[2] || '').trim();
            return match[1].toLowerCase();
        };

        const first = takeToken();
        if (first && MODES.has(first)) {
            mode = first;
            const next = remaining.match(/^(\S+)(?:\s+([\s\S]*))?$/);
            if (next && FORMATS.has(next[1].toLowerCase())) {
                format = next[1].toLowerCase();
                remaining = (next[2] || '').trim();
            }
        } else if (first && FORMATS.has(first)) {
            format = first;
        } else if (first) {
            // An unknown first selector followed by a recognized format is an invalid mode.
            const next = remaining.match(/^(\S+)(?:\s+([\s\S]*))?$/);
            if (next && FORMATS.has(next[1].toLowerCase())) {
                return sendInteractive(client, m, `Invalid mode: ${first}.\n${usage(commandPrefix)}`);
            }
            remaining = `${first}${remaining ? ` ${remaining}` : ''}`;
        }

        if (!remaining) {
            return sendInteractive(client, m, usage(commandPrefix));
        }

        const length = Array.from(remaining).length;
        if (length > MAX_CHARS) {
            return sendInteractive(client, m, `Text is too long (${length} characters). Maximum is ${MAX_CHARS}.\n${usage(commandPrefix)}`);
        }

        let result;
        try {
            if (format === 'base64') {
                if (mode === 'encode') {
                    result = Buffer.from(remaining, 'utf8').toString('base64');
                } else {
                    const compact = remaining.replace(/\s+/g, '');
                    const validBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(compact);
                    if (!validBase64 || Buffer.from(compact, 'base64').toString('base64') !== compact) {
                        throw new Error('Invalid Base64 input.');
                    }
                    result = Buffer.from(compact, 'base64').toString('utf8');
                }
            } else if (format === 'url') {
                result = mode === 'encode' ? encodeURIComponent(remaining) : decodeURIComponent(remaining);
            } else if (format === 'rot13') {
                result = rot13(remaining);
            } else {
                return sendInteractive(client, m, `Invalid format: ${format}. Choose base64, url, or rot13.\n${usage(commandPrefix)}`);
            }
        } catch (error) {
            return sendInteractive(client, m, `${error?.message || 'Unable to process the text.'}\n${usage(commandPrefix)}`);
        }

        return sendInteractive(client, m, `${mode === 'encode' ? 'Encoded' : 'Decoded'} (${format}):\n${result}`);
    },
};
