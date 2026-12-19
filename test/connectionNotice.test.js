import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConnectionNotice,
  CONNECTION_CHANNEL_BUTTON,
  CONNECTION_CHANNEL_URL,
  CONNECTION_GITHUB_BUTTON,
  CONNECTION_GITHUB_URL
} from '../Guru Tech/lib/connectionNotice.js';

test('connection notice uses the requested brand and omits GitHub and Website links', () => {
  const text = buildConnectionNotice({
    botName: '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
    isNewUser: true,
    mode: 'public',
    prefix: '.',
    commandCount: 443,
    time: '10:33 AM'
  });

  assert.match(text, /🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · CONNECTED/);
  assert.match(text, /Welcome to \*🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰\*/);
  assert.match(text, /Commands · \*443\*/);
  assert.match(text, /\*Powered by ⫸⫸█║꧂꧂𝓛𝓸𝓷𝓮𝓵𝔂𝓶𝓪𝓯𝓲𝓪 ꧁⫷⫷█║\*/);
  assert.doesNotMatch(text, /ULTRA GURU|GitHub|WhatsApp Channel|Website|https?:\/\//i);
});

test('Connected message has GitHub and WhatsApp Channel CTAs and no Website CTA', () => {
  assert.equal(CONNECTION_GITHUB_URL, 'https://github.com/GuruhTech/ULTRA-GURU');
  assert.equal(CONNECTION_GITHUB_BUTTON.name, 'cta_url');
  assert.deepEqual(JSON.parse(CONNECTION_GITHUB_BUTTON.buttonParamsJson), {
    display_text: 'GitHub Repository',
    url: CONNECTION_GITHUB_URL,
    merchant_url: CONNECTION_GITHUB_URL
  });
  assert.equal(CONNECTION_CHANNEL_URL, 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X');
  assert.equal(CONNECTION_CHANNEL_BUTTON.name, 'cta_url');
  assert.deepEqual(JSON.parse(CONNECTION_CHANNEL_BUTTON.buttonParamsJson), {
    display_text: '📡 WhatsApp Channel',
    url: CONNECTION_CHANNEL_URL,
    merchant_url: CONNECTION_CHANNEL_URL
  });
  assert.deepEqual(
    [CONNECTION_GITHUB_BUTTON, CONNECTION_CHANNEL_BUTTON].map((button) => JSON.parse(button.buttonParamsJson).display_text),
    ['GitHub Repository', '📡 WhatsApp Channel']
  );
});
