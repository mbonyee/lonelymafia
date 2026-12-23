import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { decodeSessionPayload } from '../Guru Tech/auth/auth.js';

const creds = { me: { id: '254700000000:1@s.whatsapp.net' } };

function signedPayload(expiresAt, secret = 'test-secret', issuedAt = Date.now()) {
    return {
        issuedAt,
        expiresAt,
        signature: crypto.createHmac('sha256', secret).update(`${issuedAt}.${expiresAt}`).digest('hex'),
        files: { 'creds.json': Buffer.from(JSON.stringify(creds)).toString('base64') }
    };
}

test('accepts a valid signed session envelope', () => {
    const previous = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = 'test-secret';
    try {
        const payload = decodeSessionPayload(JSON.stringify(signedPayload(Date.now() + 60_000)));
        assert.equal(payload.files['creds.json'], Buffer.from(JSON.stringify(creds)).toString('base64'));
    } finally {
        if (previous === undefined) delete process.env.SESSION_SECRET;
        else process.env.SESSION_SECRET = previous;
    }
});

test('rejects a session at or after its expiry time', () => {
    assert.throws(() => decodeSessionPayload(JSON.stringify({ issuedAt: 1, expiresAt: Date.now(), files: {} })), /expired/);
});

test('rejects a tampered signature', () => {
    const previous = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = 'test-secret';
    try {
        const payload = signedPayload(Date.now() + 60_000);
        payload.expiresAt += 1;
        assert.throws(() => decodeSessionPayload(JSON.stringify(payload)), /signature is invalid/);
    } finally {
        if (previous === undefined) delete process.env.SESSION_SECRET;
        else process.env.SESSION_SECRET = previous;
    }
});

test('rejects malformed expiry metadata', () => {
    assert.throws(() => decodeSessionPayload(JSON.stringify({ expiresAt: 'later', files: {} })), /malformed/);
});

test('continues accepting legacy credential payloads without expiry metadata', () => {
    assert.deepEqual(decodeSessionPayload(JSON.stringify(creds)), creds);
});
