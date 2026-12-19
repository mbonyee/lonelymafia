import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attachChannelButton,
  attachChannelButtonToRelayPayload,
  formatOutgoingContent,
  formatOutgoingText
} from '../Guru Tech/lib/outgoingStyle.js';
import { CHANNEL_URL } from '../Guru Tech/config/settings.js';

function urlOf(button) {
  const params = JSON.parse(button.buttonParamsJson);
  return params.url;
}

function channelButtons(content) {
  return (content.interactiveButtons || []).filter((button) => urlOf(button) === CHANNEL_URL);
}

test('text responses receive the configured channel button without raw attribution', () => {
  const result = formatOutgoingContent({ text: 'Ready' });
  assert.doesNotMatch(result.text, /@newsletter/);
  assert.equal(channelButtons(result).length, 1);
});

test('menu sends can skip the automatic channel button without leaking the internal marker', () => {
  const result = formatOutgoingContent({ text: 'Main menu', skipChannelButton: true });
  assert.equal(result.interactiveButtons, undefined);
  assert.equal(result.skipChannelButton, undefined);
  assert.match(result.text, /Main menu/);
});

test('menu relay payloads can skip the automatic channel button without leaking the internal marker', () => {
  const payload = { skipChannelButton: true, extendedTextMessage: { text: 'Full menu' } };
  assert.deepEqual(attachChannelButtonToRelayPayload(payload), {
    extendedTextMessage: { text: 'Full menu' }
  });
});

test('formatted response tables use the requested brand', () => {
  const result = formatOutgoingText('Ready');
  assert.match(result, /🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · RESPONSE/u);
});

test('media responses preserve media and receive one channel button', () => {
  const image = Buffer.from('image');
  const result = formatOutgoingContent({ image, caption: 'Preview' });
  assert.equal(result.image, image);
  assert.equal(result.caption.includes('@newsletter'), false);
  assert.equal(channelButtons(result).length, 1);
});

test('existing buttons are preserved without duplicating the channel button', () => {
  const existing = { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Website', url: 'https://example.com' }) };
  const result = attachChannelButton({ text: 'Links', interactiveButtons: [existing] });
  assert.equal(result.interactiveButtons.length, 2);
  assert.equal(result.interactiveButtons[0], existing);
  assert.equal(channelButtons(result).length, 1);
  assert.equal(attachChannelButton(result).interactiveButtons.length, 2);
});

test('reactions, deletes, and raw audio remain untouched', () => {
  const react = { react: { text: '👍' } };
  const del = { delete: { id: 'message-id' } };
  const audio = { audio: Buffer.from('audio'), mimetype: 'audio/mpeg', ptt: false };
  assert.equal(attachChannelButton(react), react);
  assert.equal(attachChannelButton(del), del);
  assert.equal(attachChannelButton(audio), audio);
  assert.equal(audio.interactiveButtons, undefined);
});

test('native-flow relay payloads preserve existing buttons and gain one channel button', () => {
  const existing = { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' }) };
  const payload = { interactiveMessage: { nativeFlowMessage: { buttons: [existing] } } };
  const result = attachChannelButtonToRelayPayload(payload);
  assert.equal(result.interactiveMessage.nativeFlowMessage.buttons.length, 2);
  assert.equal(result.interactiveMessage.nativeFlowMessage.buttons[0], existing);
  assert.equal(channelButtons({ interactiveButtons: result.interactiveMessage.nativeFlowMessage.buttons }).length, 1);
});

test('branded connected native-flow table keeps its existing buttons', () => {
  const existing = { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' }) };
  const payload = {
    interactiveMessage: {
      body: { text: '╭•─⛓ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · CONNECTED* ⛓─•╮' },
      nativeFlowMessage: { buttons: [existing] }
    }
  };
  const result = attachChannelButtonToRelayPayload(payload);
  assert.deepEqual(result, payload);
});

test('plain relay text receives the native-flow channel button style', () => {
  const result = attachChannelButtonToRelayPayload({ conversation: 'A short response' });
  assert.equal(result.interactiveMessage.body.text, 'A short response');
  assert.equal(channelButtons({ interactiveButtons: result.interactiveMessage.nativeFlowMessage.buttons }).length, 1);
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
