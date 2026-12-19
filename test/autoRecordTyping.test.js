import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAutoRecordTypingSeconds,
  parseAutoRecordTypingCommand,
  simulateAutoRecordTyping
} from '../Guru Tech/lib/autoRecordTyping.js';

test('AutoRecordTyping supports status, on/off, custom seconds, and shorthand enable', () => {
  const current = { autorecordtyping: false, autorecordtyping_seconds: 5 };
  assert.deepEqual(parseAutoRecordTypingCommand([], current), { type: 'status', enabled: false, seconds: 5 });
  assert.deepEqual(parseAutoRecordTypingCommand(['on', '9'], current), { type: 'set', enabled: true, seconds: 9 });
  assert.deepEqual(parseAutoRecordTypingCommand(['off'], { ...current, autorecordtyping_seconds: 9 }), { type: 'set', enabled: false, seconds: 9 });
  assert.deepEqual(parseAutoRecordTypingCommand(['seconds', '12'], current), { type: 'set', enabled: false, seconds: 12 });
  assert.deepEqual(parseAutoRecordTypingCommand(['7'], current), { type: 'set', enabled: true, seconds: 7 });
});

test('AutoRecordTyping rejects durations outside 1–60 seconds and malformed arguments', () => {
  assert.equal(normalizeAutoRecordTypingSeconds('1'), 1);
  assert.equal(normalizeAutoRecordTypingSeconds('60'), 60);
  assert.equal(parseAutoRecordTypingCommand(['on', '0']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['seconds', '61']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['on', '3', 'extra']).type, 'invalid');
  assert.equal(parseAutoRecordTypingCommand(['off', '4']).type, 'invalid');
});

test('AutoRecordTyping sends recording, then composing, then pauses for the configured total seconds', async () => {
  const sent = [];
  const waited = [];
  const client = { sendPresenceUpdate: async (presence, jid) => sent.push([presence, jid]) };

  const result = await simulateAutoRecordTyping(
    client,
    '254700000000@s.whatsapp.net',
    { autorecordtyping: true, autorecordtyping_seconds: 6 },
    async (milliseconds) => waited.push(milliseconds)
  );

  assert.equal(result, true);
  assert.deepEqual(sent, [
    ['recording', '254700000000@s.whatsapp.net'],
    ['composing', '254700000000@s.whatsapp.net'],
    ['paused', '254700000000@s.whatsapp.net']
  ]);
  assert.deepEqual(waited, [3000, 3000]);
  assert.equal(waited.reduce((sum, value) => sum + value, 0), 6000);
});

test('AutoRecordTyping does nothing when disabled', async () => {
  let sends = 0;
  const result = await simulateAutoRecordTyping(
    { sendPresenceUpdate: async () => { sends += 1; } },
    '254700000000@s.whatsapp.net',
    { autorecordtyping: false, autorecordtyping_seconds: 10 },
    async () => {}
  );
  assert.equal(result, false);
  assert.equal(sends, 0);
});
