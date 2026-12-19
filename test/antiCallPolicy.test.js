import test from 'node:test';
import assert from 'node:assert/strict';
import { legacyAntiCallMode, normalizeCallNumber, parseAntiCallCommand, resolveAntiCallPolicy } from '../Guru Tech/lib/antiCallPolicy.js';

test('anti-call parses validated global and person modes with legacy on/off aliases', () => {
    assert.deepEqual(parseAntiCallCommand([]), { type: 'status' });
    assert.deepEqual(parseAntiCallCommand(['decline']), { type: 'global', mode: 'decline' });
    assert.deepEqual(parseAntiCallCommand(['on']), { type: 'global', mode: 'warn' });
    assert.deepEqual(parseAntiCallCommand(['off']), { type: 'global', mode: 'off' });
    assert.deepEqual(parseAntiCallCommand(['person', '+254 700 111 222', 'block']), { type: 'person', number: '254700111222', mode: 'block' });
    assert.deepEqual(parseAntiCallCommand(['254700111222', 'off']), { type: 'person', number: '254700111222', mode: 'off' });
    assert.equal(parseAntiCallCommand(['person', '123', 'block']).type, 'invalid');
    assert.equal(parseAntiCallCommand(['group', '123@g.us', 'block']).type, 'invalid');
});

test('anti-call resolves person overrides ahead of global mode and respects explicit off', () => {
    const settings = { anticall_mode: 'block', anticall_users: { '254700111222': 'off', '254700333444': 'decline' }, anticall: true };
    assert.equal(resolveAntiCallPolicy(settings, '254700999000@s.whatsapp.net'), 'block');
    assert.equal(resolveAntiCallPolicy(settings, '254700111222@s.whatsapp.net'), 'off');
    assert.equal(resolveAntiCallPolicy(settings, '254700333444:2@s.whatsapp.net'), 'decline');
    assert.equal(resolveAntiCallPolicy({ anticall: true }, '254700999000'), 'warn');
    assert.equal(resolveAntiCallPolicy({}, '254700999000'), 'off');
    assert.equal(normalizeCallNumber('254700111222:5@s.whatsapp.net'), '254700111222');
});

test('legacy on/off anti-call switches map to warn/off policies', () => {
    assert.equal(legacyAntiCallMode(true), 'warn');
    assert.equal(legacyAntiCallMode(false), 'off');
    assert.equal(resolveAntiCallPolicy({ anticall_mode: legacyAntiCallMode(true), anticall: true }), 'warn');
    assert.equal(resolveAntiCallPolicy({ anticall_mode: legacyAntiCallMode(false), anticall: false }), 'off');
});
