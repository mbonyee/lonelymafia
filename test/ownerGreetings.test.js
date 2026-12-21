import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getOwnerGreetingForTime,
  ownerGreetingJid,
  startOwnerGreetingScheduler,
  stopOwnerGreetingScheduler
} from '../Guru Tech/lib/ownerGreetings.js';

const nairobiMorning = new Date('2026-12-21T05:00:00.000Z');
const nairobiMidnight = new Date('2026-12-21T21:00:00.000Z');

test('owner greetings trigger at 08:00 and 00:00 Nairobi time only', () => {
  assert.match(getOwnerGreetingForTime(nairobiMorning, undefined, 'Skiller').text, /Good morning, Skiller/);
  assert.match(getOwnerGreetingForTime(nairobiMidnight, undefined, 'Skiller').text, /Good night, Skiller.*Sleep well/);
  assert.equal(getOwnerGreetingForTime(new Date('2026-12-21T06:00:00.000Z')), null);
  assert.equal(getOwnerGreetingForTime(new Date('2026-12-21T05:06:00.000Z')), null);
});

test('owner greeting JIDs normalize valid owner numbers and reject invalid values', () => {
  assert.equal(ownerGreetingJid('+254 700 000 123'), '254700000123@s.whatsapp.net');
  assert.equal(ownerGreetingJid('not-a-number'), '');
});

test('owner greeting scheduler sends once per Nairobi day and stops cleanly', async () => {
  const sent = [];
  const timers = [];
  const client = {
    getName: async () => 'Skiller',
    sendMessage: async (...args) => sent.push(args)
  };
  const stop = startOwnerGreetingScheduler(client, '+254700000123', {
    now: () => nairobiMorning,
    setIntervalFn: (fn) => { timers.push(fn); return timers.length; },
    clearIntervalFn: () => {}
  });
  await new Promise((resolve) => setImmediate(resolve));
  await timers[0]();
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], '254700000123@s.whatsapp.net');
  assert.match(sent[0][1].text, /Good morning, Skiller/);
  stop();
  stopOwnerGreetingScheduler();
});
