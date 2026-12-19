import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachChannelButtonToRelayPayload,
  formatOutgoingContent,
  formatOutgoingText
} from '../Guru Tech/lib/outgoingStyle.js';

test('ordinary text responses do not receive a WhatsApp Channel button', () => {
  const result = formatOutgoingContent({ text: 'Ready' });
  assert.match(result.text, /🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · RESPONSE/u);
  assert.equal(result.interactiveButtons, undefined);
});

test('Connected raw-link fallback preserves its URL and removes the internal formatting marker', () => {
  const text = 'Connected notice\nWhatsApp Channel: https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X';
  const result = formatOutgoingContent({ text, skipOutgoingFormatting: true });
  assert.equal(result.text, text);
  assert.equal(result.skipOutgoingFormatting, undefined);
});

test('formatted response tables use the requested brand', () => {
  const result = formatOutgoingText('Ready');
  assert.match(result, /🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · RESPONSE/u);
});

test('media responses preserve media and do not receive a Channel button', () => {
  const image = Buffer.from('image');
  const result = formatOutgoingContent({ image, caption: 'Preview' });
  assert.equal(result.image, image);
  assert.equal(result.caption.includes('@newsletter'), false);
  assert.equal(result.interactiveButtons, undefined);
});

test('existing buttons are preserved without adding a WhatsApp Channel button', () => {
  const existing = { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Website', url: 'https://example.com' }) };
  const result = formatOutgoingContent({ text: 'Links', interactiveButtons: [existing] });
  assert.deepEqual(result.interactiveButtons, [existing]);
});

test('reactions, deletes, and raw audio remain untouched', () => {
  const react = { react: { text: '👍' } };
  const del = { delete: { id: 'message-id' } };
  const audio = { audio: Buffer.from('audio'), mimetype: 'audio/mpeg', ptt: false };
  assert.equal(formatOutgoingContent(react), react);
  assert.equal(formatOutgoingContent(del), del);
  const result = formatOutgoingContent(audio);
  assert.equal(result.audio, audio.audio);
  assert.equal(result.interactiveButtons, undefined);
});

test('native-flow relay payloads do not gain an automatic Channel button', () => {
  const existing = { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' }) };
  const payload = { interactiveMessage: { nativeFlowMessage: { buttons: [existing] } } };
  assert.deepEqual(attachChannelButtonToRelayPayload(payload), payload);
});

test('an explicit Connected-message Channel button is preserved by the relay wrapper', () => {
  const button = {
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
      display_text: '📡 WhatsApp Channel',
      url: 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X',
      merchant_url: 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X'
    })
  };
  const payload = {
    interactiveMessage: {
      body: { text: '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · CONNECTED' },
      nativeFlowMessage: { buttons: [button] }
    }
  };
  assert.deepEqual(attachChannelButtonToRelayPayload(payload), payload);
});

test('plain relay text is not converted into a button message', () => {
  const payload = { conversation: 'A short response' };
  assert.deepEqual(attachChannelButtonToRelayPayload(payload), payload);
});

test('raw URLs and JIDs are removed from visible response tables', () => {
  const result = formatOutgoingContent({ text: 'Repo https://example.com/project\nChannel 120363408668355773@newsletter' });
  assert.doesNotMatch(result.text, /https?:\/\//i);
  assert.doesNotMatch(result.text, /@newsletter/);
});

test('insulting response wording is neutralized', () => {
  const result = formatOutgoingContent({ text: 'You idiot, provide the missing value, genius.' });
  assert.doesNotMatch(result.text, /idiot|genius/i);
});

test('brand-only lines do not duplicate the response heading', () => {
  const result = formatOutgoingText('🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰\nReady');
  assert.equal((result.match(/🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · RESPONSE/gu) || []).length, 1);
});

test('text replies and captions use the Cypher-style box-and-arrow frame', () => {
  const text = formatOutgoingContent({ text: 'First line\nSecond line' }).text;
  assert.match(text, /^┏▣ ◈ \*🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · RESPONSE\* ◈/u);
  assert.match(text, /│➽ First line\n│➽ Second line/u);
  assert.ok(text.endsWith('┗▣'));
  assert.ok(!text.split('\n').some((line) => line.startsWith('>')));
  const caption = formatOutgoingContent({ image: Buffer.from('image'), caption: 'Caption' }).caption;
  assert.match(caption, /│➽ Caption/u);
  assert.ok(caption.endsWith('┗▣'));
});

test('legacy chain responses convert to one Cypher-style frame', () => {
  const table = '> ╭•─⛓ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · DASHBOARD* ⛓─•╮\n> ⛓ ▣ Status · *Ready*\n> ╰•─⛓━━━━━━━━━━⛓─•╯';
  const result = formatOutgoingText(table);
  assert.match(result, /^┏▣ ◈ \*🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · DASHBOARD\* ◈/u);
  assert.equal((result.match(/🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · DASHBOARD/gu) || []).length, 1);
  assert.match(result, /│➽ Status · \*Ready\*/u);
  assert.ok(result.endsWith('┗▣'));
  assert.doesNotMatch(result, /╭•─⛓|╰•─⛓/u);
});

test('legacy chain separators disappear while their reply content remains', () => {
  const result = formatOutgoingText('> ╭•─⛓ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · STATUS* ⛓─•╮\n> ⛓ _⛓_\n> ⛓ ▣ Status · *Ready*\n> ╰•─⛓━━━━━━━━━━⛓─•╯');
  assert.doesNotMatch(result, /_⛓_/u);
  assert.ok(result.endsWith('┗▣'));
  assert.doesNotMatch(result, /╰•─⛓/u);
  assert.match(result, /Status/u);
});

test('already formatted Cypher-style menus preserve command names and the powered-by footer', () => {
  const menu = '┏▣ ◈ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰* ◈\n┏▣ ◈ *TOOLS MENU* ◈\n│➽ ping\n│➽ ass\n│➽ fuck\n│➽ shit\n┗▣\n┏▣ ◈ *Powered by 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰* ◈\n┗▣';
  assert.equal(formatOutgoingText(menu), menu);
});
