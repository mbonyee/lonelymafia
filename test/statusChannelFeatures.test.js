import test from 'node:test';
import assert from 'node:assert/strict';
import { extractStatusPayload, getStatusCaptureLabel, getStatusDedupeKey, isStatusBroadcast } from '../Guru Tech/lib/statusCapture.js';
import { isAutoReactEnabled, isNewsletterJid } from '../Guru Tech/lib/channelAutoReact.js';
import { getStatusDelayMs, isStatusPersonExcluded, parseStatusDelay } from '../Guru Tech/lib/statusAutomation.js';

 test('status capture unwraps a view-once image and preserves its caption', () => {
    const payload = extractStatusPayload({
        message: {
            viewOnceMessageV2: {
                message: { imageMessage: { mimetype: 'image/jpeg', caption: 'A status caption' } }
            }
        }
    });
    assert.equal(payload.kind, 'imageMessage');
    assert.equal(payload.mediaType, 'image');
    assert.equal(payload.caption, 'A status caption');
});

test('status capture unwraps groupStatusMessageV2 media payloads', () => {
    const payload = extractStatusPayload({
        message: {
            groupStatusMessageV2: {
                message: { videoMessage: { mimetype: 'video/mp4', caption: 'Group update' } }
            }
        }
    });
    assert.equal(payload.kind, 'videoMessage');
    assert.equal(payload.mediaType, 'video');
    assert.equal(payload.caption, 'Group update');
});

test('status capture extracts text-only updates and ignores empty or unsupported content', () => {
    assert.deepEqual(extractStatusPayload({ message: { conversation: 'Hello status' } }), {
        kind: 'text', text: 'Hello status'
    });
    assert.equal(extractStatusPayload({ message: { conversation: '' } }), null);
    assert.equal(extractStatusPayload({ message: { reactionMessage: { text: '❤️' } } }), null);
});

test('status capture identifies broadcasts and generates sender-aware deduplication keys', () => {
    const status = { key: { remoteJid: 'status@broadcast', participant: '15551234567@s.whatsapp.net', id: 'STATUS-1' } };
    assert.equal(isStatusBroadcast(status), true);
    assert.equal(getStatusDedupeKey(status), '15551234567@s.whatsapp.net:STATUS-1');
    assert.equal(isStatusBroadcast({ key: { remoteJid: '15551234567@s.whatsapp.net' } }), false);
    assert.equal(getStatusDedupeKey({ key: {} }), null);
});

test('anti-delete status enables immediate capture and labels protected copies', () => {
    assert.equal(getStatusCaptureLabel({}), null);
    assert.equal(getStatusCaptureLabel({ autosavestatus: true }), '📥 WhatsApp status saved');
    assert.equal(getStatusCaptureLabel({ antideletestatus: 'on' }), '🛡️ WhatsApp status copied for Anti-Delete Status protection');
    assert.equal(getStatusCaptureLabel({ autosavestatus: true, antideletestatus: true }), '🛡️ WhatsApp status copied for Anti-Delete Status protection');
    assert.equal(getStatusCaptureLabel({ antidelete_global_mode: 'private' }), '🛡️ WhatsApp status copied for Anti-Delete protection');
    assert.equal(getStatusCaptureLabel({ antidelete_global_mode: 'private' }, { groupStatus: true }), '🛡️ Group status copied to the bot owner DM for Anti-Delete protection');
});

test('group status saving is independent and status delays support requested schedules', () => {
    assert.equal(getStatusCaptureLabel({ autosavestatus: true }, { groupStatus: true }), null);
    assert.equal(getStatusCaptureLabel({ autosavegroupstatus: true }, { groupStatus: true }), '📥 WhatsApp group status saved');
    assert.equal(parseStatusDelay('5-15s'), '5-15s');
    assert.equal(getStatusDelayMs('5-15s', () => 0), 5000);
    assert.equal(getStatusDelayMs('5-15s', () => 0.999999), 15000);
    assert.equal(getStatusDelayMs('30s'), 30000);
    assert.equal(getStatusDelayMs('1m'), 60000);
    assert.equal(getStatusDelayMs('off'), 0);
});

test('status-save exclusions normalize numbers and match PN/LID-style author ids', () => {
    assert.equal(isStatusPersonExcluded('254700111222@s.whatsapp.net', ['+254 700 111 222']), true);
    assert.equal(isStatusPersonExcluded('254700111223:5@lid', ['254700111222']), false);
});

test('newsletter JIDs are recognized but channel auto-reactions are always disabled', () => {
    assert.equal(isNewsletterJid('120363000000000000@newsletter'), true);
    assert.equal(isNewsletterJid('12345@s.whatsapp.net'), false);
    assert.equal(isAutoReactEnabled('channel'), false);
    assert.equal(isAutoReactEnabled(true), false);
    assert.equal(isAutoReactEnabled('off'), false);
    assert.equal(isAutoReactEnabled(false), false);
});
