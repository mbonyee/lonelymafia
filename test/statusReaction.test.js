import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStatusReactionArgs,
  getStatusReactionEmoji,
  sendStatusReaction
} from '../Guru Tech/lib/statusReaction.js';

function statusKey(overrides = {}) {
  return {
    remoteJid: 'status@broadcast',
    id: 'status-message-1',
    participant: '254700000000@s.whatsapp.net',
    fromMe: false,
    ...overrides
  };
}

test('status reactions preserve the original key and only address the status author', () => {
  const key = statusKey();
  const args = buildStatusReactionArgs(key, '🩶');
  assert.ok(args);
  assert.equal(args[0], key.remoteJid);
  assert.equal(args[1].react.text, '🩶');
  assert.strictEqual(args[1].react.key, key);
  assert.deepEqual(args[2], { statusJidList: [key.participant] });
});

test('status reactions accept the alternate status key and reject invalid or self statuses', () => {
  const key = statusKey({ remoteJid: '254700000000@s.whatsapp.net', remoteJidAlt: 'status@broadcast' });
  const args = buildStatusReactionArgs(key, '🩶');
  assert.equal(args[0], 'status@broadcast');
  assert.strictEqual(args[1].react.key, key);
  assert.equal(buildStatusReactionArgs(statusKey({ participant: '' }), '🩶'), null);
  assert.equal(buildStatusReactionArgs(statusKey({ remoteJid: 'chat@s.whatsapp.net' }), '🩶'), null);
  assert.equal(buildStatusReactionArgs(statusKey({ fromMe: true }), '🩶'), null);
});

test('random status reactions use only 🩶 and 🖤 while a custom emoji is respected', () => {
  assert.equal(getStatusReactionEmoji('random', () => 0), '🩶');
  assert.equal(getStatusReactionEmoji('random', () => 0.99), '🖤');
  assert.equal(getStatusReactionEmoji('🔥', () => 0), '🔥');
});

test('the sender passes the unchanged Guru Mini-compatible arguments to Baileys', async () => {
  const key = statusKey();
  let call;
  const client = { sendMessage: async (...args) => { call = args; } };
  assert.equal(await sendStatusReaction(client, key, '🖤'), true);
  assert.equal(call[0], 'status@broadcast');
  assert.strictEqual(call[1].react.key, key);
  assert.deepEqual(call[2], { statusJidList: [key.participant] });
});

test('the sender can react with a resolved status author identity', async () => {
  const key = statusKey({ participant: '12345@lid' });
  let call;
  const client = { sendMessage: async (...args) => { call = args; } };
  assert.equal(await sendStatusReaction(client, key, '🖤', '254700000000@s.whatsapp.net'), true);
  assert.equal(call[1].react.key.participant, '254700000000@s.whatsapp.net');
  assert.deepEqual(call[2], { statusJidList: ['254700000000@s.whatsapp.net'] });
});

test('a failed status send returns false for diagnostics/retry handling', async () => {
  const originalWarn = console.warn;
  console.warn = () => {};
  try {
    const client = { sendMessage: async () => { throw new Error('network unavailable'); } };
    assert.equal(await sendStatusReaction(client, statusKey(), '🩶'), false);
  } finally {
    console.warn = originalWarn;
  }
});
