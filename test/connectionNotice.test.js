import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildConnectionNotice,
  CONNECTION_CHANNEL_URL,
  CONNECTION_GITHUB_URL,
  CONNECTION_LINK_BUTTONS
} from '../Guru Tech/lib/connectionNotice.js';

test('connection notice uses the requested brand and omits stale Ultra Guru and website text', () => {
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
  assert.doesNotMatch(text, /ULTRA GURU|Website|https?:\/\//i);
});

test('connection notice link buttons are exactly the provided GitHub and WhatsApp channel URLs', () => {
  assert.equal(CONNECTION_GITHUB_URL, 'https://github.com/mbonyee/ultra-guru-md');
  assert.equal(CONNECTION_CHANNEL_URL, 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X');
  assert.equal(CONNECTION_LINK_BUTTONS.length, 2);
  assert.deepEqual(CONNECTION_LINK_BUTTONS.map((button) => JSON.parse(button.buttonParamsJson)), [
    {
      display_text: 'GitHub',
      url: CONNECTION_GITHUB_URL,
      merchant_url: CONNECTION_GITHUB_URL
    },
    {
      display_text: 'WhatsApp Channel',
      url: CONNECTION_CHANNEL_URL,
      merchant_url: CONNECTION_CHANNEL_URL
    }
  ]);
});
