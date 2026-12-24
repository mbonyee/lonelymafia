import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAntiDeleteMessageCache,
  getAntiDeleteSourceChat,
  getAntiDeleteRoute,
  rememberAntiDeleteMessage,
  takeAntiDeleteMessage
} from '../Guru Tech/lib/antiDelete.js';

test('anti-delete recovers messages when deletion uses the alternate chat JID', () => {
  clearAntiDeleteMessageCache();
  const message = {
    key: {
      remoteJid: '120363000000000000@g.us',
      remoteJidAlt: '1234567890@s.whatsapp.net',
      id: 'ALT-JID-1'
    },
    message: { conversation: 'message to recover' }
  };

  assert.equal(rememberAntiDeleteMessage(message), true);
  assert.deepEqual(takeAntiDeleteMessage('1234567890@s.whatsapp.net', 'ALT-JID-1'), message);
  assert.equal(takeAntiDeleteMessage('120363000000000000@g.us', 'ALT-JID-1'), null);
});

test('anti-delete routes private and public delivery until explicitly changed', () => {
  const group = '120363000000000000@g.us';
  const privateSettings = {
    antidelete_global_mode: 'private',
    antidelete_private_users: {},
    antidelete_routes: {}
  };
  assert.equal(getAntiDeleteRoute(group, privateSettings, { antidelete: false }), 'private');

  const publicSettings = {
    antidelete_global_mode: 'public',
    antidelete_private_users: {},
    antidelete_routes: {}
  };
  assert.equal(getAntiDeleteRoute(group, publicSettings, { antidelete: false }), 'public');
});

test('anti-delete prefers the group source when WhatsApp supplies an alternate JID', () => {
  const group = '120363000000000000@g.us';
  const participant = '254700000001@s.whatsapp.net';
  const original = { key: { remoteJid: group, remoteJidAlt: participant } };

  assert.equal(getAntiDeleteSourceChat([participant, group], original), group);
  assert.equal(getAntiDeleteSourceChat([participant], original), group);
});
