import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getBotThumbnail } from '../Guru Tech/lib/avatarThumbnail.js';

test('menu thumbnails use the configured bot logo without requesting user photos', async () => {
  const testDir = path.dirname(fileURLToPath(import.meta.url));
  const expectedImages = [
    path.resolve(testDir, '../Guru Tech/lonelymafia.jpg')
  ];
  const requestedJids = [];
  const client = {
    user: { id: 'bot@s.whatsapp.net' },
    profilePictureUrl: async (jid) => {
      requestedJids.push(jid);
      return null;
    }
  };

  const first = await getBotThumbnail(client);
  const second = await getBotThumbnail(client);

  assert.ok(expectedImages.includes(first.path));
  assert.ok(expectedImages.includes(second.path));
  assert.equal(first.path, second.path);
  assert.deepEqual(requestedJids, []);
  assert.deepEqual(first.buffer, fs.readFileSync(first.path));
  assert.deepEqual(second.buffer, fs.readFileSync(second.path));
});
