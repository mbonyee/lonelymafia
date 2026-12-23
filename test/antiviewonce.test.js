import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldSaveViewOnce, formatViewOnceCaption } from '../Guru Tech/features/antiviewonce.js';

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

test('view-once owner-DM caption includes retrieval time and group name', () => {
    const caption = formatViewOnceCaption({
        sourceType: 'Group', sourceName: 'Family Group', retrievedAt: '23 Dec 2026, 08:55:00'
    });
    assert.match(caption, /Retrieved: 23 Dec 2026, 08:55:00/);
    assert.match(caption, /From: Group/);
    assert.match(caption, /Source: Family Group/);
});

test('view-once owner-DM caption supports the private sender name', () => {
    const caption = formatViewOnceCaption({
        sourceType: 'Private chat', sourceName: 'Jane Doe', retrievedAt: '23 Dec 2026, 08:55:00'
    });
    assert.match(caption, /From: Private chat/);
    assert.match(caption, /Source: Jane Doe/);
});
