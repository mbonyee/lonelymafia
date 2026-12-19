import { randomInt } from 'node:crypto';
import { sendInteractive } from '../../lib/sendInteractive.js';

const STYLE_WORDS = {
  cool: {
    adjectives: ['bold', 'swift', 'bright', 'brave', 'vivid', 'steady', 'sharp', 'prime'],
    nouns: ['comet', 'falcon', 'ranger', 'summit', 'pioneer', 'orbit', 'voyager', 'harbor']
  },
  cute: {
    adjectives: ['mellow', 'sunny', 'tiny', 'gentle', 'happy', 'cozy', 'bouncy', 'soft'],
    nouns: ['panda', 'kitten', 'pebble', 'pocket', 'bunny', 'button', 'puffin', 'cupcake']
  },
  nature: {
    adjectives: ['mossy', 'golden', 'leafy', 'misty', 'amber', 'silver', 'breezy', 'wild'],
    nouns: ['willow', 'river', 'meadow', 'cedar', 'fern', 'brook', 'maple', 'willow']
  },
  tech: {
    adjectives: ['pixel', 'binary', 'neural', 'digital', 'clever', 'modular', 'cosmic', 'sonic'],
    nouns: ['circuit', 'signal', 'kernel', 'vector', 'syntax', 'beacon', 'module', 'cipher']
  },
  calm: {
    adjectives: ['quiet', 'gentle', 'serene', 'mellow', 'soft', 'still', 'easy', 'peaceful'],
    nouns: ['lighthouse', 'cloud', 'lagoon', 'horizon', 'drift', 'garden', 'breeze', 'moon']
  }
};

const DEFAULT_WORDS = {
  adjectives: ['bright', 'curious', 'gentle', 'steady', 'sunny', 'clever', 'breezy', 'vivid'],
  nouns: ['comet', 'willow', 'panda', 'harbor', 'meadow', 'pocket', 'river', 'beacon']
};

const usage = (prefix) =>
  `Usage: ${prefix}genusername [cool|cute|nature|tech|calm]\nExample: ${prefix}genusername nature`;

function makeSuggestions(words) {
  const candidates = [];
  for (const adjective of words.adjectives) {
    for (const noun of words.nouns) {
      for (let suffix = 10; suffix <= 99; suffix += 1) {
        candidates.push(`${adjective}${noun}${suffix}`);
      }
    }
  }

  const suggestions = [];
  for (let i = 0; i < 5; i += 1) {
    const index = randomInt(candidates.length);
    suggestions.push(candidates[index]);
    candidates.splice(index, 1);
  }
  return suggestions;
}

export default {
  name: 'genusername',
  description: 'Generate five safe username suggestions offline, optionally by style',
  async run(context) {
    const { client, m, text, args, prefix } = context;
    const commandPrefix = typeof prefix === 'string' && prefix ? prefix : '.';
    const rawArgs = Array.isArray(args) && args.length
      ? args
      : typeof args === 'string' && args.trim()
        ? args.trim().split(/\s+/)
        : (text || '').trim().split(/\s+/).filter(Boolean);
    const suppliedArgs = Array.isArray(rawArgs) ? rawArgs : [];

    if (suppliedArgs.length > 1) {
      return sendInteractive(client, m, usage(commandPrefix));
    }

    const style = (suppliedArgs[0] || '').toLowerCase();
    if (style && !Object.hasOwn(STYLE_WORDS, style)) {
      return sendInteractive(client, m, usage(commandPrefix));
    }

    const suggestions = makeSuggestions(style ? STYLE_WORDS[style] : DEFAULT_WORDS);
    const heading = style ? `Username ideas (${style})` : 'Username ideas';
    const message = `${heading}\n${suggestions.map((username, index) => `${index + 1}. ${username}`).join('\n')}\n\nGenerated offline; check availability before use.`;
    return sendInteractive(client, m, message);
  }
};
