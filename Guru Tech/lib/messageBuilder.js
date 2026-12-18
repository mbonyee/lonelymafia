export function buildMsg(title, lines = []) {
    const body = lines.map((line) => `│ ${line}`).join('\n');
    return `╭─❏ 「 ${title}」\n${body}\n╰───────────────`;
}

export function buildLine(msg) {
    return `│ ${msg}\n╰───────────────`;
}

export function buildError(title, err) {
    const msg = err instanceof Error ? err.message : String(err);
    return `╭─❏ 「 ${title} ERROR」\n│ ${msg}\n╰───────────────`;
}

export function buildList(title, items = []) {
    const body = items.map((item, index) => `│ ${index + 1}. ${item}`).join('\n');
    return `╭─❏ 「 ${title}」\n${body}\n╰───────────────`;
}

export function buildField(title, fields = {}) {
    const body = Object.entries(fields).map(([key, value]) => `│ ${key}: ${value}`).join('\n');
    return `╭─❏ 「 ${title}」\n${body}\n╰───────────────`;
}

export function buildUsage(cmd, usage, example) {
    return `╭─❏ 「 ${cmd.toUpperCase()}」\n│ Usage: ${usage}\n│ Example: ${example}\n╰───────────────`;
}
