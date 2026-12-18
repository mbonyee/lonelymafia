import test from 'node:test';
import assert from 'node:assert/strict';
import { botname } from '../Guru Tech/config/settings.js';

test('configured bot name is the exact requested brand', () => {
  assert.equal(botname, '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖');
});
