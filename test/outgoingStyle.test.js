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

test('formatted response tables use the requested brand', () => {
  const result = formatOutgoingText('Ready');
  assert.match(result, /𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · RESPONSE/u);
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

test('legacy connected native-flow table keeps its existing buttons', () => {
  const existing = { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' }) };
  const payload = {
    interactiveMessage: {
      body: { text: '╭•─⛓ *ULTRA GURU · CONNECTED* ⛓─•╮' },
      nativeFlowMessage: { buttons: [existing] }
    }
  };
  const result = attachChannelButtonToRelayPayload(payload);
  assert.deepEqual(result, payload);
});

test('new branded connected native-flow table keeps its existing buttons', () => {
  const existing = { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Menu', id: '.menu' }) };
  const payload = {
    interactiveMessage: {
      body: { text: '╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · CONNECTED* ⛓─•╮' },
      nativeFlowMessage: { buttons: [existing] }
    }
  };
  assert.deepEqual(attachChannelButtonToRelayPayload(payload), payload);
});

test('plain relay text receives the native-flow channel button style', () => {
  const result = attachChannelButtonToRelayPayload({ conversation: 'A short response' });
  assert.equal(result.interactiveMessage.body.text, 'A short response');
  assert.equal(channelButtons({ interactiveButtons: result.interactiveMessage.nativeFlowMessage.buttons }).length, 1);
});

test('raw URLs and JIDs are removed from visible response tables', () => {
  const result = formatOutgoingContent({ text: 'Repo https://github.com/GuruhTech/ULTRA-GURU\nChannel 120363408668355773@newsletter' });
  assert.doesNotMatch(result.text, /https?:\/\//i);
  assert.doesNotMatch(result.text, /@newsletter/);
});

test('insulting response wording is neutralized', () => {
  const result = formatOutgoingContent({ text: 'You idiot, provide the missing value, genius.' });
  assert.doesNotMatch(result.text, /idiot|genius/i);
});

test('legacy and current brand-only lines do not duplicate the response heading', () => {
  for (const footer of ['ULTRA GURU', '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝']) {
    const result = formatOutgoingText(`${footer}\nReady`);
    assert.equal((result.match(/𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · RESPONSE/gu) || []).length, 1);
    assert.doesNotMatch(result, /ULTRA GURU/u);
  }
});

test('all visible response lines use WhatsApp quote styling', () => {
  const text = formatOutgoingContent({ text: 'First line\nSecond line' }).text;
  assert.ok(text.split('\n').every((line) => line.startsWith('>')));
  const caption = formatOutgoingContent({ image: Buffer.from('image'), caption: 'Caption' }).caption;
  assert.ok(caption.split('\n').every((line) => line.startsWith('>')));
});

test('quoted ZIP chain tables are not wrapped in a second response table', () => {
  const table = '> ╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · DASHBOARD* ⛓─•╮\n> ⛓ ▣ Status · *Ready*\n> ╰•─⛓━━━━━━━━━━⛓─•╯';
  const result = formatOutgoingText(table);
  assert.equal((result.match(/𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · RESPONSE/gu) || []).length, 0);
  assert.equal((result.match(/𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · DASHBOARD/gu) || []).length, 1);
});

test('standalone chain separator is removed while the lower footer remains', () => {
  const result = formatOutgoingText('> ╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · STATUS* ⛓─•╮\n> ⛓ _⛓_\n> ⛓ ▣ Status · *Ready*\n> ╰•─⛓━━━━━━━━━━⛓─•╯');
  assert.doesNotMatch(result, /_⛓_/u);
  assert.match(result, /━━━━━━━━━━⛓─•╯/u);
  assert.match(result, /Status/u);
});
