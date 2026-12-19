const ENABLED_VALUES = new Set(['true', '1', 'on', 'yes']);

export function isSettingEnabled(value) {
    return value === true || value === 1 || (typeof value === 'string' && ENABLED_VALUES.has(value.toLowerCase().trim()));
}

export function parseStatusDelay(value) {
    const normalized = String(value ?? '').toLowerCase().replace(/\s+/g, '').replace('–', '-');
    if (['off', 'none', '0', '0s', 'disabled'].includes(normalized)) return 'off';
    if (['5-15s', '5-15', 'random', 'random5-15s'].includes(normalized)) return '5-15s';
    if (['30s', '30', '30sec', '30seconds'].includes(normalized)) return '30s';
    if (['1m', '60s', '60', '1min', '1minute'].includes(normalized)) return '1m';
    return null;
}

export function getStatusDelayMs(value, random = Math.random) {
    const delay = parseStatusDelay(value);
    if (delay === '5-15s') {
        const sample = Math.max(0, Math.min(0.999999, Number(random()) || 0));
        return (5 + Math.floor(sample * 11)) * 1000;
    }
    if (delay === '30s') return 30_000;
    if (delay === '1m') return 60_000;
    return 0;
}

export function normalizeStatusExcludedPeople(value) {
    let items = value;
    if (typeof items === 'string') {
        try { items = JSON.parse(items); } catch { items = items.split(/[\s,]+/); }
    }
    if (!Array.isArray(items)) return [];
    return [...new Set(items.map((item) => String(item ?? '').replace(/\D/g, '')).filter((digits) => digits.length >= 7 && digits.length <= 15))].slice(0, 500);
}

export function isStatusPersonExcluded(person, excludedPeople) {
    const digits = String(person ?? '').split('@')[0].split(':')[0].replace(/\D/g, '');
    if (!digits) return false;
    return normalizeStatusExcludedPeople(excludedPeople).includes(digits);
}
