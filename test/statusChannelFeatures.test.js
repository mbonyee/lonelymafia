import test from 'node:test';
import assert from 'node:assert/strict';
import { extractStatusPayload, getStatusCaptureLabel, getStatusDedupeKey, isStatusBroadcast } from '../Guru Tech/lib/statusCapture.js';
import { isAutoReactEnabled, isNewsletterJid } from '../Guru Tech/lib/channelAutoReact.js';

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
});

test('channel auto-reaction recognizes any newsletter JID and respects off settings', () => {
    assert.equal(isNewsletterJid('120363000000000000@newsletter'), true);
    assert.equal(isNewsletterJid('12345@s.whatsapp.net'), false);
    assert.equal(isAutoReactEnabled('channel'), true);
    assert.equal(isAutoReactEnabled(true), true);
    assert.equal(isAutoReactEnabled('off'), false);
    assert.equal(isAutoReactEnabled(false), false);
});
