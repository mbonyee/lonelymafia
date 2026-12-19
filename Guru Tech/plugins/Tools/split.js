import { sendInteractive } from '../../lib/sendInteractive.js';

const USAGE = 'Usage: .split <text> [| chunkSize]\nExample: .split Your long text here | 400\nChunk size: 200–1200 characters (default 500). Input limit: 3000 characters.';

function splitAtBoundaries(text, size) {
    const chunks = [];
    let remaining = text;

    while (remaining.length > size) {
        // Prefer ending just after the last whitespace within the chunk limit.
        let boundary = -1;
        for (let i = 0; i < size; i += 1) {
            if (/\s/.test(remaining[i])) boundary = i + 1;
        }

        // Keep progress for long unbroken strings that have no whitespace.
        if (boundary <= 0) boundary = size;
        chunks.push(remaining.slice(0, boundary));
        remaining = remaining.slice(boundary);
    }

    if (remaining.length > 0) chunks.push(remaining);
    return chunks;
}

export default {
    name: 'split',
    description: 'Splits text into numbered chunks by whitespace, with an optional chunk size.',
    async run(context) {
        const { client, m, text } = context;
        let input = typeof text === 'string' ? text : '';
        let chunkSize = 500;

        // A trailing pipe introduces the optional chunk size.
        const pipeIndex = input.lastIndexOf('|');
        if (pipeIndex !== -1) {
            const option = input.slice(pipeIndex + 1).trim();
            if (option.length > 0) {
                if (!/^\d+$/.test(option)) {
                    return sendInteractive(client, m, `Invalid chunk size.\n${USAGE}`);
                }
                chunkSize = Number(option);
                input = input.slice(0, pipeIndex);
            }
        }

        if (input.length > 3000) {
            return sendInteractive(client, m, `Input is too long (${input.length} characters; maximum 3000).\n${USAGE}`);
        }

        input = input.trim();
        if (!input) {
            return sendInteractive(client, m, `Please provide text to split.\n${USAGE}`);
        }

        if (!Number.isInteger(chunkSize) || chunkSize < 200 || chunkSize > 1200) {
            return sendInteractive(client, m, `Chunk size must be an integer from 200 to 1200.\n${USAGE}`);
        }

        const chunks = splitAtBoundaries(input, chunkSize);
        const response = chunks
            .map((chunk, index) => `Part ${index + 1}/${chunks.length}\n${chunk}`)
            .join('\n\n');

        return sendInteractive(client, m, response);
    }
};
