import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldSaveViewOnce } from '../Guru Tech/features/antiviewonce.js';

const group = '120363000000000000@g.us';
const privateChat = '254700000123@s.whatsapp.net';

 test('enabled anti-view-once saves media from ordinary groups', () => {
    assert.equal(shouldSaveViewOnce(group, { antiviewonce: true }, { antilink: 'off' }), true);
});

test('enabled anti-view-once saves media from admin-only groups', () => {
    assert.equal(shouldSaveViewOnce(group, { antiviewonce: 'on' }, { adminsOnly: true }), true);
});

test('private Anti-Delete remains a fallback for group view-once media', () => {
    assert.equal(shouldSaveViewOnce(group, { antiviewonce: false, antidelete_global_mode: 'private' }), true);
});

test('disabled features do not copy ordinary view-once media', () => {
    assert.equal(shouldSaveViewOnce(group, { antiviewonce: false, antidelete_global_mode: 'public' }), false);
    assert.equal(shouldSaveViewOnce(privateChat, { antiviewonce: false, antidelete_global_mode: 'public' }), false);
});
