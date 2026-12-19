import { sendInteractive } from '../../lib/sendInteractive.js';

const FLIP_MAP = Object.freeze({
    a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ',
    i: 'ı', j: 'ɾ', k: 'ʞ', l: 'ן', m: 'ɯ', n: 'u', o: 'o', p: 'd',
    q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x',
    y: 'ʎ', z: 'z',
    A: '∀', B: '𐐒', C: 'Ɔ', D: '◖', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H',
    I: 'I', J: 'ſ', K: '⋊', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ',
    Q: 'Ό', R: 'ᴚ', S: 'S', T: '┴', U: 'Ո', V: 'Λ', W: 'M', X: 'X',
    Y: '⅄', Z: 'Z',
    '0': '0', '1': 'Ɩ', '2': 'Ƨ', '3': 'Ɛ', '4': 'ㄣ', '5': '૬',
    '6': '9', '7': 'ㄥ', '8': '8', '9': '6',
    '.': '˙', ',': 'ʻ', '?': '¿', '!': '¡', ';': '؛', ':': ':',
    '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{',
    '<': '>', '>': '<', '/': '\\', '\\': '/', '_': '‾',
    '"': '„', '“': '”', '”': '“', "'": ',', '`': ',',
    '&': '⅋', '~': '∼'
});

/** Flip supported characters and reverse the string by Unicode code point. */
export function flipText(input) {
    if (typeof input !== 'string') {
        throw new TypeError('Input must be a string.');
    }
    const characters = Array.from(input);
    if (characters.length === 0 || characters.length > 1000) {
        throw new RangeError('Input must contain between 1 and 1000 characters.');
    }
    return characters.reverse().map((character) => FLIP_MAP[character] ?? character).join('');
}

export default {
    name: 'fliptext',
    description: 'Flip text upside down using Unicode characters.',
    async run(context) {
        const { client, m, text, args, prefix } = context;
        const supplied = typeof text === 'string' && text.length > 0
            ? text
            : Array.isArray(args) ? args.join(' ') : '';
        const input = supplied.trim();
        const commandPrefix = typeof prefix === 'string' ? prefix : '.';

        if (!input) {
            return sendInteractive(client, m, `Usage: ${commandPrefix}fliptext <text>\nPlease provide text to flip.`);
        }
        if (Array.from(input).length > 1000) {
            return sendInteractive(client, m, 'Input is too long. Please provide no more than 1000 characters.');
        }

        return sendInteractive(client, m, flipText(input));
    }
};
