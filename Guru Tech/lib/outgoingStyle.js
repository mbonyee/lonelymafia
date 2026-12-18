import { CHANNEL_URL } from '../config/settings.js';

const BOX_TOP = /^╭─❏\s*「/u;
const BOX_BOTTOM = /^(?:╰|╯)[─━═]+/u;
const CHAIN_TOP = /^(?:>\s*)?╭(?:•─⛓|─⛓)/u;
const CHAIN_BOTTOM = /^(?:>\s*)?╰(?:•─⛓|─⛓)/u;
const OLD_FOOTER = /(?:powered\s+by|©)/iu;
const RAW_URL = /https?:\/\/[^\s<>()]+/giu;
const RAW_JID = /\b\d{5,}@[a-z0-9.-]+\b/iu;
const CHAIN_SEPARATOR = /^(?:>\s*)?⛓(?:\s+[_*]⛓[_*])?\s*$/u;
const FAILURE_WORDS = /\b(?:fail(?:ed|ure)?|error|could not|cannot|can't|unable|not found|denied|invalid|try again|unchanged|something broke)\b/iu;

const MODE_WORD_REPLACEMENTS = [
    [/\bbrainless creature\b/giu, 'please provide the requested input'],
    [/\btone-deaf cretin\b/giu, 'please provide a song title'],
    [/\blazy bum\b/giu, 'please provide'],
    [/\b(?:genius|cretin|moron|idiot|dumbass|clown|walnut|donkey|fool|troglodyte|worm|coward|poser|fraud|mess)\b/giu, 'there'],
    [/\b(?:bruh|wtf|damn|hell|bullshit|crap|fvcking|fucking|fuck|shit|ass|bastard|prick|slut|dick|piss)\b/giu, ''],
    [/\b(?:stupid|stupidity|dumb|pathetic|forgetful|blind|cringe|savage|roast|sarcastic(?:ally)?|grumpy|smug|incompetent|dense|illiterate|twit|weakling|shocker|badass|disaster|menace|foolish|ridiculous)\b/giu, ''],
    [/\byou broke it\b/giu, 'the operation failed'],
    [/\b(?:what am i, a mind reader|typical)\b/giu, 'Please provide the requested details'],
    [/\bTOXIC(?:-AI|AGENT)\b/giu, '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 AI'],
    [/Manyoya wewe[^\n]*/giu, ''],
    [/usikue nyan'ganya mkuu[^\n]*/giu, '']
];

function stripPoweredBy(text) {
    return String(text ?? '')
        .split(/\r?\n/u)
        .filter((line) => !OLD_FOOTER.test(line.trim()))
        .join('\n')
        .replace(/>\s*(?:powered\s+by|©).*?(?:ultra\s+guru|ultra guru|𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝)/giu, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function neutralize(text) {
    const withoutRawJidLines = String(stripPoweredBy(text))
        .split(/\r?\n/u)
        .filter((line) => !RAW_JID.test(line) && !CHAIN_SEPARATOR.test(line.trim()))
        .join('\n');
    return MODE_WORD_REPLACEMENTS.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), withoutRawJidLines)
        .replace(RAW_URL, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n[ \t]+\n/g, '\n\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function isUltraGuruFooter(line) {
    const normalized = String(line || '').replace(/^⛓(?:\s*▣)?\s*/u, '').replace(/^>\s*/u, '').replace(/[*_~`©]/gu, '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/gu, ' ').trim().toLowerCase();
    return /^(?:(?:powered\s+by)\s+)?(?:ultra\s+guru|lonelymafiatech)(?:\s+(?:bot|auto\s+report|poll\s+vote))?$/u.test(normalized);
}

function getResponseLines(text) {
    const output = [];
    for (const line of String(text).split(/\r?\n/u)) {
        const trimmed = line.trim();
        if (!trimmed) { output.push(''); continue; }
        if (/^(?:>\s*)?(?:╭─|┌─|╔═|┏━)/u.test(trimmed)) {
            const title = trimmed.match(/[「『]([^」』]+)[」』]/u)?.[1]?.trim();
            if (title) output.push(`*${title}*`);
            continue;
        }
        if (/^(?:>\s*)?(?:╰|╯)[─━═]+/u.test(trimmed) || /^◈[━─]+$/u.test(trimmed) || isUltraGuruFooter(trimmed)) continue;
        const content = trimmed.replace(/^>\s*/u, '').replace(/^\*?│(?:❒|✾(?:├|└|│))[^*]*\*?\s*/u, '').replace(/^│\s*/u, '').trim();
        if (content) output.push(content);
    }
    return output;
}

function fadeLine(value) {
    const line = String(value).trim();
    return /[*_~`]/u.test(line) ? line : `_${line}_`;
}

function responseLabel(commandName = '') {
    const command = String(commandName || '').trim().replace(/^[/!.#]+/u, '').replace(/[-_]/g, ' ');
    return command ? command.toUpperCase() : 'RESPONSE';
}

function inferResponseLabel(text) {
    const title = String(text || '').match(/^\s*╭─❏\s*「\s*([^」]+?)\s*」/mu)?.[1]?.trim();
    return title || '';
}

export function formatResponseTable(value, commandName = '') {
    const raw = neutralize(value);
    if (!raw) return raw;
    if (CHAIN_TOP.test(raw) && raw.includes('⛓')) return raw;
    const inferredLabel = inferResponseLabel(raw);
    const label = responseLabel(commandName || inferredLabel);
    const titleRow = inferredLabel ? `*${inferredLabel}*`.toLowerCase() : '';
    const lines = getResponseLines(raw).filter((line) => line.trim() && line.trim().toLowerCase() !== titleRow);
    const compact = raw.length <= 900 && lines.length <= 8;
    const rows = lines.map((line) => {
        const usage = /^\s*(?:📌\s*)?usage\s*:/iu.test(line);
        const content = compact ? (usage ? fadeLine(line) : line.trim()) : fadeLine(line);
        return `⛓${compact ? ' ▣' : ''} ${content}`;
    });
    return [
        compact ? `╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · ${label}* ⛓─•╮` : `╭─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · ${label}* ⛓─╮`,
        compact ? `⛓ ▣ *✨ ${label}*` : `⛓ *✨ ${label}*`,
        ...rows,
        compact ? '╰•─⛓━━━━━━━━━━⛓─•╯' : '╰─⛓──────────────⛓─╯'
    ].join('\n');
}

function addChannelToBox(text) {
    return neutralize(text);
}

function addWhatsAppQuote(text) {
    return String(text ?? '').split('\n').map((line) => {
        if (!line.trim()) return '>';
        return /^>\s?/u.test(line) ? line : `> ${line}`;
    }).join('\n');
}

export function formatOutgoingText(value, commandName = '') {
    const cleaned = neutralize(value);
    if (!cleaned) return cleaned;
    if (CHAIN_TOP.test(cleaned)) return addWhatsAppQuote(addChannelToBox(cleaned));
    if (BOX_TOP.test(cleaned)) return addWhatsAppQuote(formatResponseTable(cleaned, commandName));
    return addWhatsAppQuote(formatResponseTable(cleaned, commandName));
}

export function createChannelButton() {
    return {
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
            display_text: '📡 WhatsApp Channel',
            url: CHANNEL_URL,
            merchant_url: CHANNEL_URL
        })
    };
}

function buttonUrl(button) {
    if (!button || typeof button !== 'object') return '';
    if (button.url) return String(button.url);
    try {
        const params = typeof button.buttonParamsJson === 'string'
            ? JSON.parse(button.buttonParamsJson)
            : (button.buttonParamsJson || {});
        return String(params.url || params.landing_page_url || '');
    } catch {
        return '';
    }
}

export function attachChannelButton(content) {
    if (!content || typeof content !== 'object' || content.delete || content.react) return content;
    if (content.audio || content.ptt) return content;
    if (content.buttons || content.sections) return content;

    const hasDisplayableBody = typeof content.text === 'string'
        || typeof content.caption === 'string'
        || typeof content.title === 'string'
        || content.image
        || content.video
        || content.document;
    if (!hasDisplayableBody && !Array.isArray(content.interactiveButtons)) return content;

    const buttons = Array.isArray(content.interactiveButtons) ? [...content.interactiveButtons] : [];
    if (!buttons.some((button) => buttonUrl(button) === CHANNEL_URL)) buttons.push(createChannelButton());
    return { ...content, interactiveButtons: buttons };
}

export function formatOutgoingContent(content, commandName = '') {
    if (!content || typeof content !== 'object' || content.delete || content.react) return content;
    const styled = { ...content };
    if (typeof styled.text === 'string') styled.text = formatOutgoingText(styled.text, commandName);
    if (typeof styled.caption === 'string') styled.caption = formatOutgoingText(styled.caption, commandName);
    return attachChannelButton(styled);
}

export function formatOutgoingPayloadDeep(value, commandName = '') {
    if (typeof value === 'string') return value;
    if (!value || typeof value !== 'object' || Buffer.isBuffer(value)) return value;
    if (Array.isArray(value)) return value.map((child) => formatOutgoingPayloadDeep(child, commandName));
    return Object.fromEntries(Object.entries(value).map(([key, child]) => {
        if ((key === 'text' || key === 'caption') && typeof child === 'string') {
            return [key, formatOutgoingText(child, commandName)];
        }
        return [key, formatOutgoingPayloadDeep(child, commandName)];
    }));
}

export function stripPoweredByDeep(value) {
    if (typeof value === 'string') return stripPoweredBy(value);
    if (!value || typeof value !== 'object' || Buffer.isBuffer(value)) return value;
    if (Array.isArray(value)) return value.map(stripPoweredByDeep);
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, stripPoweredByDeep(child)]));
}

export function attachChannelButtonToRelayPayload(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || Buffer.isBuffer(value)) return value;
    if (value.interactiveMessage?.nativeFlowMessage?.buttons) {
        const bodyText = value.interactiveMessage?.body?.text || '';
        if (bodyText.includes('𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · CONNECTED') || /ULTRA\s+GURU\s*[·•]\s*CONNECTED/iu.test(bodyText)) return value;
        const buttons = [...value.interactiveMessage.nativeFlowMessage.buttons];
        if (!buttons.some((button) => buttonUrl(button) === CHANNEL_URL)) {
            buttons.push(createChannelButton());
        }
        return {
            ...value,
            interactiveMessage: {
                ...value.interactiveMessage,
                nativeFlowMessage: {
                    ...value.interactiveMessage.nativeFlowMessage,
                    buttons
                }
            }
        };
    }
    if (typeof value.conversation === 'string') {
        return {
            interactiveMessage: {
                body: { text: value.conversation },
                nativeFlowMessage: { buttons: [createChannelButton()] }
            }
        };
    }
    if (typeof value.extendedTextMessage?.text === 'string') {
        return {
            interactiveMessage: {
                body: { text: value.extendedTextMessage.text },
                contextInfo: value.extendedTextMessage.contextInfo,
                nativeFlowMessage: { buttons: [createChannelButton()] }
            }
        };
    }
    return value;
}
