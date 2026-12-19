import { sendInteractive } from '../../lib/sendInteractive.js';

const NUMBER_PATTERN = /^(?:\d+(?:\.\d*)?|\.\d+)$/u;
const WEIGHT_UNITS = new Set(['kg', 'lb']);
const HEIGHT_UNITS = new Set(['cm', 'm']);

function parseQuantity(token) {
  const match = /^((?:\d+(?:\.\d*)?|\.\d+))([a-z]*)$/iu.exec(token);
  if (!match) return null;
  return { value: Number(match[1]), unit: match[2].toLowerCase() };
}

function bmiBand(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Healthy weight';
  if (bmi < 30) return 'Overweight';
  if (bmi < 35) return 'Obesity class I';
  if (bmi < 40) return 'Obesity class II';
  return 'Obesity class III';
}

/** Calculate BMI from a weight and height, with optional units. */
export function calculateBmi(weight, height, weightUnit = 'kg', heightUnit) {
  const mass = Number(weight);
  const stature = Number(height);
  const normalizedWeightUnit = String(weightUnit || 'kg').toLowerCase();
  const normalizedHeightUnit = heightUnit == null || heightUnit === ''
    ? (stature > 3 ? 'cm' : 'm')
    : String(heightUnit).toLowerCase();

  if (!Number.isFinite(mass) || mass <= 0) throw new RangeError('Weight must be a positive number.');
  if (!Number.isFinite(stature) || stature <= 0) throw new RangeError('Height must be a positive number.');
  if (!WEIGHT_UNITS.has(normalizedWeightUnit)) throw new RangeError('Weight unit must be kg or lb.');
  if (!HEIGHT_UNITS.has(normalizedHeightUnit)) throw new RangeError('Height unit must be cm or m.');

  const weightKg = normalizedWeightUnit === 'lb' ? mass * 0.45359237 : mass;
  const heightM = normalizedHeightUnit === 'cm' ? stature / 100 : stature;
  if (weightKg < 1 || weightKg > 500) throw new RangeError('Weight is outside the plausible range (1–500 kg).');
  if (heightM < 0.5 || heightM > 2.8) throw new RangeError('Height is outside the plausible range (0.5–2.8 m).');

  const bmi = weightKg / (heightM * heightM);
  return { bmi, category: bmiBand(bmi), weightKg, heightM };
}

/** Parse two measurements such as "70kg 1.75m" or "154 lb 175 cm". */
export function parseBmiInput(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new TypeError('Enter a weight and height.');
  }

  const tokens = input.trim().split(/\s+/u);
  const quantities = [];
  for (let index = 0; index < tokens.length;) {
    const quantity = parseQuantity(tokens[index]);
    if (!quantity) throw new TypeError('Use a number followed optionally by its unit.');
    index += 1;

    if (!quantity.unit && index < tokens.length && /^[a-z]+$/iu.test(tokens[index])) {
      quantity.unit = tokens[index].toLowerCase();
      index += 1;
    }
    quantities.push(quantity);
  }

  if (quantities.length !== 2) throw new TypeError('Enter exactly a weight and a height.');
  const [weight, height] = quantities;
  if (weight.unit && !WEIGHT_UNITS.has(weight.unit)) throw new TypeError('Weight unit must be kg or lb.');
  if (height.unit && !HEIGHT_UNITS.has(height.unit)) throw new TypeError('Height unit must be cm or m.');

  return calculateBmi(weight.value, height.value, weight.unit || 'kg', height.unit || undefined);
}

const usage = (prefix) => `Usage: ${prefix}bmi <weight> <height>\nExamples: ${prefix}bmi 70 1.75 · ${prefix}bmi 154 lb 175 cm · ${prefix}bmi 70kg 1.75m`;

export default {
  name: 'bmi',
  description: 'Calculate BMI from weight and height',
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

    let result;
    try {
      result = parseBmiInput(input);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Invalid weight or height.';
      return sendInteractive(client, m, `${detail}\n${usage(commandPrefix)}`);
    }

    return sendInteractive(
      client,
      m,
      `BMI: ${result.bmi.toFixed(1)} — ${result.category}\nWeight: ${result.weightKg.toFixed(1)} kg · Height: ${result.heightM.toFixed(2)} m\nGeneral adult screening only; this is not a diagnosis.`
    );
  }
};
