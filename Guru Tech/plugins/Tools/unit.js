import { sendInteractive } from '../../lib/sendInteractive.js';

const UNIT_DEFINITIONS = Object.freeze({
  mm: Object.freeze({ dimension: 'length', factor: 0.001, aliases: ['mm', 'millimeter', 'millimeters', 'millimetre', 'millimetres'] }),
  cm: Object.freeze({ dimension: 'length', factor: 0.01, aliases: ['cm', 'centimeter', 'centimeters', 'centimetre', 'centimetres'] }),
  m: Object.freeze({ dimension: 'length', factor: 1, aliases: ['m', 'meter', 'meters', 'metre', 'metres'] }),
  km: Object.freeze({ dimension: 'length', factor: 1000, aliases: ['km', 'kilometer', 'kilometers', 'kilometre', 'kilometres'] }),
  in: Object.freeze({ dimension: 'length', factor: 0.0254, aliases: ['in', 'inch', 'inches'] }),
  ft: Object.freeze({ dimension: 'length', factor: 0.3048, aliases: ['ft', 'foot', 'feet'] }),
  mi: Object.freeze({ dimension: 'length', factor: 1609.344, aliases: ['mi', 'mile', 'miles'] }),
  g: Object.freeze({ dimension: 'mass', factor: 0.001, aliases: ['g', 'gram', 'grams'] }),
  kg: Object.freeze({ dimension: 'mass', factor: 1, aliases: ['kg', 'kilogram', 'kilograms'] }),
  oz: Object.freeze({ dimension: 'mass', factor: 0.028349523125, aliases: ['oz', 'ounce', 'ounces'] }),
  lb: Object.freeze({ dimension: 'mass', factor: 0.45359237, aliases: ['lb', 'lbs', 'pound', 'pounds'] }),
  C: Object.freeze({ dimension: 'temperature', aliases: ['c', '°c', 'celsius', 'degree c', 'degrees c', 'degree celsius', 'degrees celsius'] }),
  F: Object.freeze({ dimension: 'temperature', aliases: ['f', '°f', 'fahrenheit', 'degree f', 'degrees f', 'degree fahrenheit', 'degrees fahrenheit'] }),
  K: Object.freeze({ dimension: 'temperature', aliases: ['k', '°k', 'kelvin', 'kelvins', 'degree k', 'degrees k', 'degree kelvin', 'degrees kelvin'] })
});

const UNIT_BY_ALIAS = new Map();
for (const [symbol, definition] of Object.entries(UNIT_DEFINITIONS)) {
  for (const alias of definition.aliases) UNIT_BY_ALIAS.set(alias, { symbol, ...definition });
}

function normalizeUnit(unit) {
  if (typeof unit !== 'string') throw new TypeError('Unit names must be text.');
  const normalized = unit.trim().toLowerCase().replace(/\s+/gu, ' ');
  const found = UNIT_BY_ALIAS.get(normalized);
  if (!found) throw new RangeError(`Unknown unit: ${unit.trim() || '(empty)'}.`);
  return found;
}

function toBase(value, unit) {
  if (unit.dimension !== 'temperature') return value * unit.factor;
  if (unit.symbol === 'C') return value + 273.15;
  if (unit.symbol === 'F') return (value - 32) * (5 / 9) + 273.15;
  return value;
}

function fromBase(value, unit) {
  if (unit.dimension !== 'temperature') return value / unit.factor;
  if (unit.symbol === 'C') return value - 273.15;
  if (unit.symbol === 'F') return (value - 273.15) * (9 / 5) + 32;
  return value;
}

/** Convert a finite numeric value between supported units; returns an unrounded number. */
export function convertUnit(value, fromUnit, toUnit) {
  const numericValue = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numericValue)) throw new RangeError('Value must be a finite number.');

  const source = normalizeUnit(fromUnit);
  const target = normalizeUnit(toUnit);
  if (source.dimension !== target.dimension) {
    throw new RangeError(`Cannot convert ${source.dimension} to ${target.dimension}.`);
  }

  const converted = fromBase(toBase(numericValue, source), target);
  if (!Number.isFinite(converted)) throw new RangeError('The converted value is outside the supported numeric range.');
  return converted;
}

function formatNumber(value) {
  const rounded = value.toPrecision(8);
  const exponentMatch = /^(.+?)e([+-]?\d+)$/iu.exec(rounded);
  if (exponentMatch) {
    const exponent = Number(exponentMatch[2]);
    if (exponent < -4 || exponent >= 12) {
      const mantissa = exponentMatch[1].replace(/(?:\.0+|(?<=\.[0-9]*?)0+)$/u, '').replace(/\.$/u, '');
      return `${mantissa}e${exponent >= 0 ? '+' : ''}${exponent}`;
    }
  }

  const roundedValue = Number(rounded);
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 10, useGrouping: true }).format(roundedValue);
}

function parseInput(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new TypeError('Enter a value and two units.');
  }

  const match = /^([^\s]+)\s+(.+?)\s+to\s+(.+)$/iu.exec(input.trim());
  if (!match) throw new TypeError('Use the format: <value> <from> to <to>.');

  const [ , rawValue, fromUnit, toUnit ] = match;
  const validNumber = /^[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|infinity|nan)$/iu;
  if (!validNumber.test(rawValue)) throw new TypeError('Value must be a finite number.');
  const value = Number(rawValue);
  if (!Number.isFinite(value)) throw new RangeError('Value must be a finite number.');
  return { value, fromUnit: fromUnit.trim(), toUnit: toUnit.trim() };
}

function displayUnit(unit) {
  return normalizeUnit(unit).symbol;
}

export default {
  name: 'unit',
  description: 'Convert length, mass, and temperature units.',
  async run(context) {
    const { client, m, text, args, prefix } = context ?? {};
    const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
    const input = typeof text === 'string' && text.trim()
      ? text.trim()
      : Array.isArray(args)
        ? args.map(String).join(' ').trim()
        : typeof args === 'string'
          ? args.trim()
          : '';
    const usage = `Usage: ${commandPrefix}unit <value> <from> to <to>\nExamples: ${commandPrefix}unit 12 km to mi · ${commandPrefix}unit 32 fahrenheit to celsius`;

    try {
      const { value, fromUnit, toUnit } = parseInput(input);
      const converted = convertUnit(value, fromUnit, toUnit);
      return sendInteractive(client, m, `${formatNumber(value)} ${displayUnit(fromUnit)} = ${formatNumber(converted)} ${displayUnit(toUnit)}`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Invalid conversion.';
      return sendInteractive(client, m, `${detail}\n${usage}`);
    }
  }
};
