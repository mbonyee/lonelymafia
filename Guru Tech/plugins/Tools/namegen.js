import { randomInt } from 'node:crypto';
import { sendInteractive } from '../../lib/sendInteractive.js';

const STYLE_NAMES = Object.freeze({
  fantasy: Object.freeze({
    given: Object.freeze(['Aelric', 'Briony', 'Caelan', 'Elarin', 'Isolde', 'Liora', 'Merrick', 'Nerys', 'Orin', 'Rowena', 'Soren', 'Tamsin']),
    family: Object.freeze(['Ashford', 'Brightmere', 'Dawnwhisper', 'Emberfall', 'Fairwind', 'Glenhaven', 'Moonbrook', 'Silverleaf', 'Starling', 'Willowmere', 'Wintervale', 'Wrenwood'])
  }),
  modern: Object.freeze({
    given: Object.freeze(['Avery', 'Casey', 'Ellis', 'Jordan', 'Kai', 'Morgan', 'Quinn', 'Riley', 'Rowan', 'Sasha', 'Taylor', 'Zuri']),
    family: Object.freeze(['Arden', 'Bennett', 'Carter', 'Hayes', 'Lane', 'Marlow', 'Parker', 'Reed', 'Sullivan', 'Turner', 'Vale', 'Wells'])
  }),
  nature: Object.freeze({
    given: Object.freeze(['Aspen', 'Cedar', 'Dahlia', 'Fern', 'Juniper', 'Laurel', 'Maple', 'River', 'Sage', 'Skye', 'Wren', 'Zinnia']),
    family: Object.freeze(['Brook', 'Cloud', 'Cove', 'Dale', 'Fielding', 'Forest', 'Meadow', 'Rivers', 'Stone', 'Vale', 'Wildwood', 'Wilder'])
  })
});

const usage = (prefix) => `Usage: ${prefix}namegen [fantasy|modern|nature]\nExample: ${prefix}namegen nature`;

function getInput(text, args) {
  if (typeof text === 'string' && text.trim()) return text.trim();
  if (Array.isArray(args)) return args.map((value) => String(value)).join(' ').trim();
  if (typeof args === 'string') return args.trim();
  return '';
}

function generateNames(style) {
  const { given, family } = STYLE_NAMES[style];
  const combinations = given.flatMap((first) => family.map((last) => `${first} ${last}`));
  const names = [];

  while (names.length < 5) {
    const index = randomInt(combinations.length);
    names.push(combinations.splice(index, 1)[0]);
  }
  return names;
}

export default {
  name: 'namegen',
  description: 'Generate five fictional names in an optional style.',
  async run(context) {
    const { client, m, text, args, prefix } = context;
    const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
    const input = getInput(text, args);

    if (input.length > 32 || input.split(/\s+/u).filter(Boolean).length > 1) {
      return sendInteractive(client, m, usage(commandPrefix));
    }

    const style = input ? input.toLowerCase() : 'modern';
    if (!Object.hasOwn(STYLE_NAMES, style)) {
      return sendInteractive(client, m, usage(commandPrefix));
    }

    const names = generateNames(style);
    const output = [`Fictional names (${style}):`, ...names.map((name, index) => `${index + 1}. ${name}`)].join('\n');
    return sendInteractive(client, m, output);
  }
};
