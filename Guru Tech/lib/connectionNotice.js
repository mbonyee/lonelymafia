import { CHANNEL_URL, REPOSITORY_URL } from '../config/settings.js';

const POWERED_BY = '⫸⫸█║꧂꧂𝓛𝓸𝓷𝓮𝓵𝔂𝓶𝓪𝓯𝓲𝓪 ꧁⫷⫷█║';
export const CONNECTION_CHANNEL_URL = CHANNEL_URL;
export const CONNECTION_CHANNEL_BUTTON = Object.freeze({
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({
    display_text: '📡 WhatsApp Channel',
    url: CONNECTION_CHANNEL_URL,
    merchant_url: CONNECTION_CHANNEL_URL
  })
});
export const CONNECTION_GITHUB_URL = REPOSITORY_URL;
export const CONNECTION_GITHUB_BUTTON = Object.freeze({
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({
    display_text: 'GitHub Repository',
    url: CONNECTION_GITHUB_URL,
    merchant_url: CONNECTION_GITHUB_URL
  })
});

export function buildConnectionNotice({
  botName = '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
  isNewUser = false,
  mode = 'public',
  prefix = '.',
  commandCount = 0,
  time = ''
} = {}) {
  const clean = (value, fallback) => String(value || fallback).replace(/[\r\n]/g, ' ').trim();
  const safeBotName = clean(botName, '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰');
  const safeMode = clean(mode, 'public');
  const safePrefix = clean(prefix, '.');
  const safeTime = clean(time, '');
  const safeCommandCount = Number.isFinite(Number(commandCount)) ? Math.max(0, Number(commandCount)) : 0;

  return [
    `╭•─⛓ *${safeBotName} · CONNECTED* ⛓─•╮`,
    `⛓ ▣ 👋 ${isNewUser ? `Welcome to *${safeBotName}*!` : `Welcome back to *${safeBotName}*!`}`,
    '⛓ ▣ ✨ Status · *Connected*',
    `⛓ ▣ 🔧 Mode · *${safeMode}*`,
    `⛓ ▣ 🔑 Prefix · *${safePrefix}*`,
    `⛓ ▣ 📦 Commands · *${safeCommandCount}*`,
    `⛓ ▣ 🕒 Time · *${safeTime}*`,
    '',
    `*Powered by ${POWERED_BY}*`,
    '╰•─⛓━━━━━━━━━━⛓─•╯'
  ].join('\n');
}
