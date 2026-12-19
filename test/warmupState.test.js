import test from 'node:test';
import assert from 'node:assert/strict';
import { isEligibleWarmupMessage, normalizeWarmupUser, updateWarmupRecord } from '../Guru Tech/lib/warmupState.js';

test('warmup is opt-in per normalized user and supports status, off, and reset state transitions', () => {
    const first = updateWarmupRecord({}, '254700111222@s.whatsapp.net', 'on');
    assert.equal(first.record.enabled, true);
    assert.equal(first.record.count, 0);
    const stopped = updateWarmupRecord({ ...first.records, '254700111222': { enabled: true, count: 6 } }, '254700111222', 'off');
    assert.deepEqual(stopped.record, { enabled: false, count: 6 });
    const reset = updateWarmupRecord(stopped.records, '254700111222', 'reset');
    assert.deepEqual(reset.record, { enabled: false, count: 0 });
    assert.equal(normalizeWarmupUser('254700111222:4@s.whatsapp.net'), '254700111222');
});

test('warmup counts only ordinary incoming messages and excludes reactions, edits, replies, and owner chats', () => {
    const base = { key: { remoteJid: '254700111222@s.whatsapp.net', participant: '254700111222@s.whatsapp.net' }, message: { conversation: 'hello' } };
    assert.equal(isEligibleWarmupMessage(base, '254700999000'), true);
    assert.equal(isEligibleWarmupMessage({ ...base, key: { ...base.key, fromMe: true } }, '254700999000'), false);
    assert.equal(isEligibleWarmupMessage({ ...base, message: { reactionMessage: { text: '👍' } } }, '254700999000'), false);
    assert.equal(isEligibleWarmupMessage({ ...base, message: { protocolMessage: { type: 14 } } }, '254700999000'), false);
    assert.equal(isEligibleWarmupMessage({ ...base, message: { extendedTextMessage: { text: 'reply', contextInfo: { stanzaId: 'quoted-id', quotedMessage: { conversation: 'original' } } } } }, '254700999000'), false);
    assert.equal(isEligibleWarmupMessage({ ...base, key: { ...base.key, remoteJid: '254700999000@s.whatsapp.net' } }, '254700999000'), false);
    assert.equal(isEligibleWarmupMessage({ ...base, key: { ...base.key, participant: '254700999000@s.whatsapp.net' } }, '254700999000'), false);
});
