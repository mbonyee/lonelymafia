import { sendInteractive } from '../../lib/sendInteractive.js';

const ROMAN_VALUES = Object.freeze({
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000
});

const ROMAN_PATTERN = /^(M{0,3})(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;
const ROMAN_PARTS = Object.freeze([
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
  [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
  [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
]);

/** Convert an integer from 1 through 3999 to its canonical Roman numeral. */
export function toRoman(value) {
  if (!Number.isInteger(value) || value < 1 || value > 3999) {
    throw new RangeError('Value must be an integer from 1 through 3999.');
  }

  let remainder = value;
  let numeral = '';
  for (const [amount, symbol] of ROMAN_PARTS) {
    while (remainder >= amount) {
      numeral += symbol;
      remainder -= amount;
    }
  }
  return numeral;
}

/** Parse a canonical Roman numeral representing an integer from 1 through 3999. */
export function fromRoman(value) {
  if (typeof value !== 'string' || value.length === 0 || !ROMAN_PATTERN.test(value)) {
    throw new SyntaxError('Input must be a canonical Roman numeral.');
  }

  let total = 0;
  for (let index = 0; index < value.length; index += 1) {
    const current = ROMAN_VALUES[value[index]];
    const next = ROMAN_VALUES[value[index + 1]] || 0;
    total += current < next ? -current : current;
  }

  if (total < 1 || total > 3999 || toRoman(total) !== value) {
    throw new SyntaxError('Input must be a canonical Roman numeral.');
  }
  return total;
}

export default {
  name: 'roman',
  description: 'Convert integers and canonical Roman numerals.',
  async run(context) {
    const { client, m, text, args, prefix } = context;
    const raw = typeof text === 'string' && text.trim().length > 0
      ? text.trim()
      : Array.isArray(args) ? args.map(String).join(' ').trim() : '';
    const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
    const usage = `Usage: ${commandPrefix}roman <integer-or-Roman> (1–3999)`;

    if (!raw || /\s/.test(raw)) {
      return sendInteractive(client, m, `${usage}\nProvide exactly one integer or Roman numeral.`);
    }

    try {
      if (/^-?\d+$/.test(raw)) {
        const integer = Number(raw);
        return sendInteractive(client, m, `${integer} = ${toRoman(integer)}`);
      }
      const integer = fromRoman(raw);
      return sendInteractive(client, m, `${raw} = ${integer}`);
    } catch {
      return sendInteractive(client, m, `Invalid input. Use an integer from 1 through 3999 or a canonical Roman numeral (I–MMMCMXCIX).\n${usage}`);
    }
  }
};
