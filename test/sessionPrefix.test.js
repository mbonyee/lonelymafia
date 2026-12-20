import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { decodeSessionPayload } from '../Guru Tech/auth/auth.js';

const encodedSession = (prefix) => {
  const payload = JSON.stringify({ me: { id: '12345@s.whatsapp.net' } });
  return prefix + zlib.gzipSync(Buffer.from(payload)).toString('base64');
};

test('decodes MAFIA-prefixed pairing sessions', () => {
  assert.deepEqual(decodeSessionPayload(encodedSession('MAFIA~')), { me: { id: '12345@s.whatsapp.net' } });
});

test('keeps decoding legacy GURU-prefixed sessions', () => {
  assert.deepEqual(decodeSessionPayload(encodedSession('GURU~')), { me: { id: '12345@s.whatsapp.net' } });
});
