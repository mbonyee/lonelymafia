const MODES = new Set(['decline', 'warn', 'block', 'off']);
const ON_VALUES = new Set(['on', 'enable', 'enabled', 'true', '1', 'yes']);
const OFF_VALUES = new Set(['disable', 'disabled', 'false', '0', 'no']);

export const legacyAntiCallMode = (enabled) => enabled ? 'warn' : 'off';

export function normalizeCallPolicy(value) {
    const mode = String(value ?? '').toLowerCase().trim();
    if (MODES.has(mode)) return mode;
    if (ON_VALUES.has(mode)) return 'warn';
    if (OFF_VALUES.has(mode)) return 'off';
    return null;
}

export function normalizeCallNumber(value) {
    const number = String(value ?? '').split('@')[0].split(':')[0].replace(/\D/g, '');
    return number.length >= 7 && number.length <= 15 ? number : '';
}

export function parseAntiCallCommand(args = []) {
    const values = args.map((value) => String(value ?? '').trim());
    if (values.length === 0 || (values.length === 1 && values[0].toLowerCase() === 'status')) return { type: 'status' };
    if (values.length === 1 && values[0].toLowerCase() === 'list') return { type: 'list' };

    const [first, second, third] = values;
    if (first?.toLowerCase() === 'person') {
        const number = normalizeCallNumber(second);
        const mode = normalizeCallPolicy(third);
        return number && mode && values.length === 3 ? { type: 'person', number, mode } : { type: 'invalid' };
    }
    const directNumber = normalizeCallNumber(first);
    if (directNumber) {
        const mode = normalizeCallPolicy(second);
        return mode && values.length === 2 ? { type: 'person', number: directNumber, mode } : { type: 'invalid' };
    }
    if (values.length === 1) {
        const mode = normalizeCallPolicy(first);
        return mode ? { type: 'global', mode } : { type: 'invalid' };
    }
    return { type: 'invalid' };
}

export function resolveAntiCallPolicy(settings = {}, caller = '') {
    const number = normalizeCallNumber(caller);
    const overrides = settings.anticall_users && typeof settings.anticall_users === 'object' ? settings.anticall_users : {};
    if (number && Object.prototype.hasOwnProperty.call(overrides, number)) return normalizeCallPolicy(overrides[number]) || 'off';
    const configured = normalizeCallPolicy(settings.anticall_mode);
    if (configured) return configured;
    return settings.anticall === true || settings.anticall === 1 || settings.anticall === 'true' ? 'warn' : 'off';
}
