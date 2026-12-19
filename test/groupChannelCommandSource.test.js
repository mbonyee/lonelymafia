import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const readPlugin = (file) => fs.readFileSync(new URL(`../Guru Tech/plugins/Group/${file}`, import.meta.url), 'utf8');

const gstatus = readPlugin('gstatus.js');
const chstatus = readPlugin('chstatus.js');
const chinfo = readPlugin('chinfo.js');

test('gstatus lists a bounded page of participating groups and validates numbered selection', () => {
  assert.match(gstatus, /GROUPS_PER_PAGE = 20/);
  assert.match(gstatus, /groupFetchAllParticipating/);
  assert.match(gstatus, /\['list', 'pick', 'groups'\]/);
  assert.match(gstatus, /selectedGroupIndex < 1 \|\| selectedGroupIndex > groups\.length/);
  assert.match(gstatus, /firstArg === 'all'/);
  assert.match(gstatus, /results\.failed\.slice\(0, 10\)/);
});

test('chstatus unwraps wrapped view-once media and gives bounded permission/download errors', () => {
  assert.match(chstatus, /viewOnceMessageV2\?\.message/);
  assert.match(chstatus, /viewOnceMessage\?\.message/);
  assert.match(chstatus, /const rootMsg = _unwrap\(m\.message/);
  assert.match(chstatus, /Could not download the replied media/);
  assert.match(chstatus, /Channel authorization failed/);
});

test('chinfo is owner-gated and resolves invite metadata gracefully through newsletterMetadata', () => {
  assert.match(chinfo, /ownerMiddleware\(context/);
  assert.match(chinfo, /newsletterMetadata\('invite', code, 'GUEST'\)/);
  assert.match(chinfo, /Channel invite lookup is unavailable/);
  assert.match(chinfo, /no displayable metadata fields/);
  assert.match(chinfo, /\['whatsapp\.com', 'www\.whatsapp\.com'\]/);
});
