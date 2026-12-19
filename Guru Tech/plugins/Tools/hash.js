import { createHash } from 'node:crypto';
import { sendInteractive } from '../../lib/sendInteractive.js';

const SUPPORTED_ALGORITHMS = new Set(['sha256', 'sha512', 'sha3-256']);
const HASH_ALGORITHM_PATTERN = /^(?:sha\d+(?:-\d+)?|md\d+)$/iu;
const MAX_TEXT_CHARACTERS = 4000;

export default {
    name: 'hash',
    description: 'Generate a SHA-256, SHA-512, or SHA3-256 hash of text offline.',
    async run(context) {
        const { client, m, text, args, prefix } = context;
        const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
        const usage = `Usage: ${commandPrefix}hash [sha256|sha512|sha3-256] <text>`;
        const input = typeof text === 'string'
            ? text
            : Array.isArray(args)
                ? args.map(String).join(' ')
                : typeof args === 'string'
                    ? args
                    : '';

        const normalizedInput = input.trimStart();
        const firstSpace = normalizedInput.search(/\s/u);
        const firstToken = firstSpace === -1 ? normalizedInput : normalizedInput.slice(0, firstSpace);
        let algorithm = 'sha256';
        let hashText = normalizedInput;

        if (SUPPORTED_ALGORITHMS.has(firstToken.toLowerCase())) {
            algorithm = firstToken.toLowerCase();
            hashText = firstSpace === -1 ? '' : normalizedInput.slice(firstSpace).trimStart();
        } else if (HASH_ALGORITHM_PATTERN.test(firstToken)) {
            return sendInteractive(client, m, `Unsupported algorithm. Choose sha256, sha512, or sha3-256.\n${usage}`);
        }

        if (!hashText.trim()) {
            return sendInteractive(client, m, `Please provide text to hash.\n${usage}`);
        }

        if (Array.from(hashText).length > MAX_TEXT_CHARACTERS) {
            return sendInteractive(client, m, `Text must be no more than ${MAX_TEXT_CHARACTERS} characters.\n${usage}`);
        }

        const digest = createHash(algorithm).update(hashText, 'utf8').digest('hex');
        return sendInteractive(client, m, `${algorithm}:\n${digest}`);
    }
};
