export const CONNECTION_GITHUB_URL = 'https://github.com/mbonyee/ultra-guru-md';
export const CONNECTION_CHANNEL_URL = 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X';

export const CONNECTION_LINK_BUTTONS = Object.freeze([
  ['GitHub', CONNECTION_GITHUB_URL],
  ['WhatsApp Channel', CONNECTION_CHANNEL_URL]
].map(([displayText, url]) => Object.freeze({
  name: 'cta_url',
  buttonParamsJson: JSON.stringify({
    display_text: displayText,
    url,
    merchant_url: url
  })
})));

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
    '╰•─⛓━━━━━━━━━━⛓─•╯'
  ].join('\n');
}
