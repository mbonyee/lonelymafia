import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConnectionNotice } from '../Guru Tech/lib/connectionNotice.js';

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
  assert.match(text, /\*Powered by ⫸⫸█║꧂꧂𝓛𝓸𝓷𝓮𝓵𝔂𝓶𝓪𝓯𝓲𝓪 ꧁⫷⫷█║\*/);
  assert.doesNotMatch(text, /ULTRA GURU|GitHub|WhatsApp Channel|Website|https?:\/\//i);
});
