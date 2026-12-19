import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canManageAntiDeleteScope,
  clearAntiDeleteMessageCache,
  getAntiDeleteMessageCacheSize,
  isAntiDeleteEnabled,
  parseAntiDeleteCommand,
  rememberAntiDeleteMessage,
  takeAntiDeleteMessage
} from '../Guru Tech/lib/antiDelete.js';

test('anti-delete uses the group setting for groups and the global setting for private chats', () => {
  assert.equal(isAntiDeleteEnabled('120@g.us', { antidelete: false }, { antidelete: true }), true);
  assert.equal(isAntiDeleteEnabled('120@g.us', { antidelete: true }, { antidelete: false }), false);
  assert.equal(isAntiDeleteEnabled('254700000000@s.whatsapp.net', { antidelete: true }, { antidelete: false }), true);
  assert.equal(isAntiDeleteEnabled('254700000000@s.whatsapp.net', { antidelete: false }, { antidelete: true }), false);
  assert.equal(isAntiDeleteEnabled('status@broadcast', { antidelete: true }, { antidelete: true }), false);
  assert.equal(isAntiDeleteEnabled('news@newsletter', { antidelete: true }, { antidelete: true }), false);
});

test('anti-delete cache retrieves a message only for its original chat and consumes it once', () => {
  clearAntiDeleteMessageCache();
  const message = {
    key: { id: 'message-1', remoteJid: '120@g.us', fromMe: false },
    message: { conversation: 'original message' }
  };

  assert.equal(rememberAntiDeleteMessage(message, 1000), true);
  assert.equal(getAntiDeleteMessageCacheSize(), 1);
  assert.equal(takeAntiDeleteMessage('254700000000@s.whatsapp.net', 'message-1', 1500), null);
  assert.equal(takeAntiDeleteMessage('120@g.us', 'message-1', 1500), message);
  assert.equal(takeAntiDeleteMessage('120@g.us', 'message-1', 1500), null);
  assert.equal(getAntiDeleteMessageCacheSize(), 0);
});

test('anti-delete cache ignores outgoing and expired messages', () => {
  clearAntiDeleteMessageCache();
  const outgoing = {
    key: { id: 'outgoing', remoteJid: '120@g.us', fromMe: true },
    message: { conversation: 'bot message' }
  };
  assert.equal(rememberAntiDeleteMessage(outgoing, 1000), false);

  const incoming = {
    key: { id: 'incoming', remoteJid: '120@g.us', fromMe: false },
    message: { conversation: 'old message' }
  };
  assert.equal(rememberAntiDeleteMessage(incoming, 1000), true);
  assert.equal(takeAntiDeleteMessage('120@g.us', 'incoming', 1000 + 12 * 60 * 60 * 1000 + 1), null);
  assert.equal(getAntiDeleteMessageCacheSize(), 0);
});

test('anti-delete command parses explicit scopes and retains the private shorthand', () => {
  assert.deepEqual(parseAntiDeleteCommand([]), { type: 'status' });
  assert.deepEqual(parseAntiDeleteCommand(['private', 'on']), { type: 'set', scope: 'private', enabled: true });
  assert.deepEqual(parseAntiDeleteCommand(['group', 'off']), { type: 'set', scope: 'group', enabled: false });
  assert.deepEqual(parseAntiDeleteCommand(['off']), { type: 'set', scope: 'private', enabled: false });
  assert.deepEqual(parseAntiDeleteCommand(['group']), { type: 'invalid' });
  assert.deepEqual(parseAntiDeleteCommand(['private', 'on', 'extra']), { type: 'invalid' });
});

test('anti-delete scope authorization is owner-only for private chats and admin-or-owner for groups', () => {
  assert.equal(canManageAntiDeleteScope('private', { isOwner: true }), true);
  assert.equal(canManageAntiDeleteScope('private', { isAdmin: true }), false);
  assert.equal(canManageAntiDeleteScope('group', { isGroup: true, isAdmin: true }), true);
  assert.equal(canManageAntiDeleteScope('group', { isGroup: true, isOwner: true }), true);
  assert.equal(canManageAntiDeleteScope('group', { isGroup: true, isAdmin: false, isOwner: false }), false);
  assert.equal(canManageAntiDeleteScope('group', { isGroup: false, isAdmin: true }), false);
});
