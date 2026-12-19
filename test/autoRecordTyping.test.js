import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAutoRecordTypingPreference,
  isAutoRecordTypingEnabled,
  normalizeAutoRecordTypingSeconds,
  normalizeAutoRecordTypingUser,
  parseAutoRecordTypingCommand,
  simulateAutoRecordTyping
} from '../Guru Tech/lib/autoRecordTyping.js';

const sender = '254700000000@s.whatsapp.net';
const senderKey = '254700000000';

test('AutoRecordTyping supports status, on/off, custom seconds, shorthand enable, and reset-friendly user keys', () => {
  const current = { autorecordtyping: false, autorecordtyping_seconds: 5 };
  assert.deepEqual(parseAutoRecordTypingCommand([], current), { type: 'status', enabled: false, seconds: 5 });
  assert.deepEqual(parseAutoRecordTypingCommand(['status'], current), { type: 'status', enabled: false, seconds: 5 });
  assert.deepEqual(parseAutoRecordTypingCommand(['on', '9'], current), { type: 'set', enabled: true, seconds: 9 });
  assert.deepEqual(parseAutoRecordTypingCommand(['off'], { ...current, autorecordtyping_seconds: 9 }), { type: 'set', enabled: false, seconds: 9 });
  assert.deepEqual(parseAutoRecordTypingCommand(['seconds', '12'], current), { type: 'set', enabled: false, seconds: 12 });
  assert.deepEqual(parseAutoRecordTypingCommand(['7'], current), { type: 'set', enabled: true, seconds: 7 });
  assert.equal(normalizeAutoRecordTypingUser(sender), senderKey);
  assert.equal(normalizeAutoRecordTypingUser(''), '');
});

test('AutoRecordTyping rejects durations outside 1–60 seconds and malformed arguments', () => {
  assert.equal(normalizeAutoRecordTypingSeconds('1'), 1);
  assert.equal(normalizeAutoRecordTypingSeconds('60'), 60);
  assert.equal(parseAutoRecordTypingCommand(['on', '0']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['seconds', '61']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['on', '3', 'extra']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['off', '4']).type, 'invalid');
});

test('personal AutoRecordTyping duration overrides only the matching sender and can exceed the default', () => {
  const settings = {
    autorecordtyping: false,
    autorecordtyping_seconds: 5,
    autorecordtyping_users: {
      [senderKey]: { enabled: true, seconds: 30 },
      '254700000001': { enabled: false, seconds: 20 }
    }
  };
  assert.deepEqual(getAutoRecordTypingPreference(settings, sender), { enabled: true, seconds: 30 });
  assert.equal(isAutoRecordTypingEnabled(settings, sender), true);
  assert.deepEqual(getAutoRecordTypingPreference(settings, '254700000001@s.whatsapp.net'), { enabled: false, seconds: 20 });
  assert.deepEqual(getAutoRecordTypingPreference(settings, '254700000002@s.whatsapp.net'), { enabled: false, seconds: 5 });
});

test('AutoRecordTyping retains the legacy global fallback when no personal override exists', () => {
  const settings = { autorecordtyping: true, autorecordtyping_seconds: 8, autorecordtyping_users: {} };
  assert.deepEqual(getAutoRecordTypingPreference(settings, sender), { enabled: true, seconds: 8 });
});

test('AutoRecordTyping sends recording, then composing, then pauses for the sender-specific total duration', async () => {
  const sent = [];
  const waited = [];
  const client = { sendPresenceUpdate: async (presence, jid) => sent.push([presence, jid]) };
  const settings = {
    autorecordtyping: false,
    autorecordtyping_seconds: 5,
    autorecordtyping_users: { [senderKey]: { enabled: true, seconds: 10 } }
  };

  const result = await simulateAutoRecordTyping(client, sender, settings, async (milliseconds) => waited.push(milliseconds), sender);
  assert.equal(result, true);
  assert.deepEqual(sent, [['recording', sender], ['composing', sender], ['paused', sender]]);
  assert.deepEqual(waited, [5000, 5000]);
  assert.equal(waited.reduce((sum, value) => sum + value, 0), 10000);
});

test('a personal OFF override suppresses a global AutoRecordTyping default', async () => {
  let sends = 0;
  const settings = {
    autorecordtyping: true,
    autorecordtyping_seconds: 10,
    autorecordtyping_users: { [senderKey]: { enabled: false, seconds: 20 } }
  };
  const result = await simulateAutoRecordTyping(
    { sendPresenceUpdate: async () => { sends += 1; } }, sender, settings, async () => {}, sender
  );
  assert.equal(result, false);
  assert.equal(sends, 0);
});
