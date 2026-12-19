import { sendInteractive } from '../../lib/sendInteractive.js';

/**
 * Parse a CSS-style hexadecimal or integer RGB color.
 * Returns { hex, rgb: { r, g, b } } for valid input, otherwise null.
 */
export function parseColor(input) {
    if (typeof input !== 'string') return null;

    const value = input.trim();
    const hexMatch = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(value);

    if (hexMatch) {
        const digits = hexMatch[1].length === 3
            ? [...hexMatch[1]].map((digit) => digit + digit).join('')
            : hexMatch[1];
        const hex = `#${digits.toUpperCase()}`;
        const rgb = {
            r: Number.parseInt(digits.slice(0, 2), 16),
            g: Number.parseInt(digits.slice(2, 4), 16),
            b: Number.parseInt(digits.slice(4, 6), 16),
        };
        return { hex, rgb };
    }

    const rgbMatch = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(value);
    if (!rgbMatch) return null;

    const [r, g, b] = rgbMatch.slice(1).map(Number);
    if ([r, g, b].some((channel) => !Number.isInteger(channel) || channel < 0 || channel > 255)) {
        return null;
    }

    const hex = `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    return { hex, rgb: { r, g, b } };
}

function getInput(context) {
    if (Array.isArray(context.args) && context.args.length > 0) {
        return context.args.join(' ').trim();
    }
    if (typeof context.args === 'string' && context.args.trim()) return context.args.trim();
    if (typeof context.text !== 'string') return '';

    let text = context.text.trim();
    const prefix = typeof context.prefix === 'string' ? context.prefix : '';
    const command = `${prefix}color`;
    if (text.toLowerCase().startsWith(command.toLowerCase())) {
        text = text.slice(command.length).trim();
    }
    return text;
}

const plugin = {
    name: 'color',
    description: 'Convert hex and RGB color values.',
    async run(context) {
        const parsed = parseColor(getInput(context));
        const text = parsed
            ? `Hex: ${parsed.hex}\nRGB: ${parsed.rgb.r}, ${parsed.rgb.g}, ${parsed.rgb.b}`
            : 'Invalid color. Use #RGB, #RRGGBB, or rgb(r,g,b) with channels from 0 to 255.';

        return sendInteractive(context.client, context.m, text);
    },
};

export default plugin;
