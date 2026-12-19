import { sendInteractive } from '../../lib/sendInteractive.js';

const normalizeLettersAndNumbers = (value) => Array.from(
  String(value)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
).filter((character) => /[\p{L}\p{N}]/u.test(character));

export const areAnagrams = (first, second) => {
  const left = normalizeLettersAndNumbers(first);
  const right = normalizeLettersAndNumbers(second);
  if (left.length !== right.length) return false;

  const byCodePoint = (a, b) => a.codePointAt(0) - b.codePointAt(0);
  left.sort(byCodePoint);
  right.sort(byCodePoint);
  return left.every((character, index) => character === right[index]);
};

const usage = (prefix) => `Usage: ${prefix}anagram <phrase1> | <phrase2>\nExample: ${prefix}anagram café | face\nTwo-word form: ${prefix}anagram listen silent`;

export default {
  name: 'anagram',
  description: 'Check whether two phrases are anagrams',
  async run(context) {
    const { client, m, text, args, prefix } = context;
    const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
    const input = typeof text === 'string' && text.trim()
      ? text.trim()
      : Array.isArray(args)
        ? args.join(' ').trim()
        : typeof args === 'string'
          ? args.trim()
          : '';

    let first;
    let second;
    if (input.includes('|')) {
      const sides = input.split('|');
      if (sides.length !== 2 || !sides[0].trim() || !sides[1].trim()) {
        return sendInteractive(client, m, usage(commandPrefix));
      }
      [first, second] = sides.map((side) => side.trim());
    } else {
      const words = input.split(/\s+/u).filter(Boolean);
      if (words.length !== 2) return sendInteractive(client, m, usage(commandPrefix));
      [first, second] = words;
    }

    const result = areAnagrams(first, second);
    return sendInteractive(client, m, result
      ? `Yes, “${first}” and “${second}” are anagrams.`
      : `No, “${first}” and “${second}” are not anagrams.`);
  }
};
