import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canManageAntiDeleteScope,
  clearAntiDeleteMessageCache,
  getAntiDeleteMessageCacheSize,
  getAntiDeleteGlobalMode,
  getAntiDeleteOwnerJid,
  getAntiDeletePrivateRecipients,
  getAntiDeleteRoute,
  isAntiDeleteEnabled,
  parseAntiDeleteCommand,
  rememberAntiDeleteMessage,
  restoreDeletedMessage,
  restoreDeletedMessageToDm,
  takeAntiDeleteMessage
} from '../Guru Tech/lib/antiDelete.js';

const group = '120@g.us';
const sender = '254700000001@s.whatsapp.net';

test('Anti-Delete resolves explicit private/public/off modes and retains legacy defaults', () => {
  assert.equal(getAntiDeleteRoute(group, { antidelete_routes: { [group]: 'private' } }, { antidelete: true }), 'private');
  assert.equal(getAntiDeleteRoute(group, { antidelete_routes: { [group]: 'off' } }, { antidelete: true }), 'off');
  assert.equal(getAntiDeleteRoute(group, {}, { antidelete: true }), 'public');
  assert.equal(getAntiDeleteRoute(group, {}, { antidelete: false }), 'off');
  assert.equal(getAntiDeleteRoute('254700000000@s.whatsapp.net', { antidelete: true }), 'public');
  assert.equal(isAntiDeleteEnabled('status@broadcast', { antidelete: true }), false);
  assert.equal(isAntiDeleteEnabled('news@newsletter', { antidelete: true }), false);
});

test('owner global Anti-Delete mode applies to every supported chat and overrides per-chat routes', () => {
  const privateSettings = { antidelete_global_mode: 'private', antidelete_routes: { [group]: 'public' } };
  assert.equal(getAntiDeleteGlobalMode(privateSettings), 'private');
  assert.equal(getAntiDeleteRoute(group, privateSettings, { antidelete: false }), 'private');
  assert.equal(getAntiDeleteRoute('254700000000@s.whatsapp.net', privateSettings), 'private');
  assert.equal(getAntiDeleteRoute(group, { antidelete_global_mode: 'public', antidelete_routes: { [group]: 'private' } }), 'public');
  assert.equal(getAntiDeleteRoute(group, { antidelete_global_mode: 'off', antidelete_routes: { [group]: 'public' } }), 'off');
  assert.equal(getAntiDeleteOwnerJid(' +254 700 000 123 '), '254700000123@s.whatsapp.net');
  assert.equal(getAntiDeleteOwnerJid('not-a-number'), '');
});

test('private Anti-Delete subscribers enable capture and resolve only private recipient JIDs', () => {
  const settings = { antidelete_private_users: { [group]: [sender, '120@g.us', 'bad'] } };
  assert.deepEqual(getAntiDeletePrivateRecipients(settings, group), [sender]);
  assert.equal(getAntiDeleteRoute(group, settings, { antidelete: true }), 'private');
  assert.equal(isAntiDeleteEnabled(group, settings, { antidelete: false }), true);
});

test('anti-delete cache retrieves a message only for its original chat and consumes it once', () => {
  clearAntiDeleteMessageCache();
  const message = { key: { id: 'message-1', remoteJid: group, fromMe: false }, message: { conversation: 'original message' } };
  assert.equal(rememberAntiDeleteMessage(message, 1000), true);
  assert.equal(getAntiDeleteMessageCacheSize(), 1);
  assert.equal(takeAntiDeleteMessage('254700000000@s.whatsapp.net', 'message-1', 1500), null);
  assert.equal(takeAntiDeleteMessage(group, 'message-1', 1500), message);
  assert.equal(takeAntiDeleteMessage(group, 'message-1', 1500), null);
  assert.equal(getAntiDeleteMessageCacheSize(), 0);
});

test('anti-delete cache accepts incoming and outgoing messages and expires old entries', () => {
  clearAntiDeleteMessageCache();
  const outgoing = { key: { id: 'outgoing', remoteJid: group, fromMe: true }, message: { conversation: 'bot message' } };
  assert.equal(rememberAntiDeleteMessage(outgoing, 1000), true);
  const incoming = { key: { id: 'incoming', remoteJid: group, fromMe: false }, message: { conversation: 'old message' } };
  assert.equal(rememberAntiDeleteMessage(incoming, 1000), true);
  assert.equal(takeAntiDeleteMessage(group, 'incoming', 1000 + 12 * 60 * 60 * 1000 + 1), null);
  assert.equal(getAntiDeleteMessageCacheSize(), 0);
});

test('public recovery forwards deleted text, image, and audio back into the original chat', async () => {
  const cases = [
    { chat: group, message: { conversation: 'text' } },
    { chat: '254700000000@s.whatsapp.net', message: { imageMessage: { caption: 'photo' } } },
    { chat: '254700000000@s.whatsapp.net', message: { audioMessage: { mimetype: 'audio/ogg' } } }
  ];
  for (const { chat, message } of cases) {
    const original = { key: { remoteJid: chat, id: 'deleted-1', participant: sender }, message };
    const sent = [];
    const client = { sendMessage: async (jid, content) => sent.push({ jid, content }) };
    assert.equal(await restoreDeletedMessage(client, chat, original, '', 'Test source chat'), true);
    assert.deepEqual(sent.map((entry) => entry.jid), [chat, chat]);
    assert.match(sent[0].content.text, /ANTIDELETE REPORT/);
    assert.match(sent[0].content.text, /🚨🚨‼️‼️/);
    assert.match(sent[0].content.text, /Sender:\* @254700000001/);
    assert.match(sent[0].content.text, new RegExp(`${chat === group ? 'Group' : 'Chat'}:\\* Test source chat`));
    assert.deepEqual(sent[0].content.mentions, [sender]);
    assert.equal(sent[1].content.forward, original);
  }
});

test('private recovery sends a forwarded copy with source context to the configured owner DM', async () => {
  const original = { key: { remoteJid: group, id: 'deleted-private', participant: sender }, messageTimestamp: 1766315460, message: { imageMessage: { caption: 'private copy' } } };
  const ownerJid = getAntiDeleteOwnerJid('254700000123');
  const sent = [];
  const client = { sendMessage: async (jid, content) => sent.push({ jid, content }) };
  assert.equal(await restoreDeletedMessageToDm(client, ownerJid, group, original, sender, 'Family group', 'Bot owner DM'), true);
  assert.deepEqual(sent.map((entry) => entry.jid), [ownerJid, ownerJid]);
  assert.match(sent[0].content.text, /ANTIDELETE REPORT/);
  assert.match(sent[0].content.text, /🚨🚨‼️‼️/);
  assert.match(sent[0].content.text, /Deleted Message:/);
  assert.match(sent[0].content.text, /private copy/);
  assert.match(sent[0].content.text, /Group:\* Family group/);
  assert.match(sent[0].content.text, /Delivery:\* Bot owner DM/);
  assert.equal(sent[1].content.forward, original);
});

test('anti-delete recovery rejects unsupported destinations and invalid cached messages', async () => {
  const client = { sendMessage: async () => assert.fail('must not send') };
  assert.equal(await restoreDeletedMessage(client, 'news@newsletter', { message: { conversation: 'x' } }), false);
  assert.equal(await restoreDeletedMessage(client, group, null), false);
  assert.equal(await restoreDeletedMessageToDm(client, group, group, { message: { conversation: 'x' } }), false);
});

test('Anti-Delete parser supports private/public modes and the legacy group spelling', () => {
  assert.deepEqual(parseAntiDeleteCommand([]), { type: 'status' });
  assert.deepEqual(parseAntiDeleteCommand(['private']), { type: 'set', scope: 'private', enabled: true });
  assert.deepEqual(parseAntiDeleteCommand(['private', 'on']), { type: 'set', scope: 'private', enabled: true });
  assert.deepEqual(parseAntiDeleteCommand(['public']), { type: 'set', scope: 'public', enabled: true });
  assert.deepEqual(parseAntiDeleteCommand(['public', 'off']), { type: 'set', scope: 'public', enabled: false });
  assert.deepEqual(parseAntiDeleteCommand(['group', 'off']), { type: 'set', scope: 'public', enabled: false });
  assert.deepEqual(parseAntiDeleteCommand(['off']), { type: 'set', scope: 'private', enabled: false });
  assert.deepEqual(parseAntiDeleteCommand(['private', 'on', 'extra']), { type: 'invalid' });
});

test('private Anti-Delete is personal while public delivery remains admin-or-owner controlled', () => {
  assert.equal(canManageAntiDeleteScope('private'), true);
  assert.equal(canManageAntiDeleteScope('public', { isGroup: true, isAdmin: true }), true);
  assert.equal(canManageAntiDeleteScope('public', { isGroup: true, isOwner: true }), true);
  assert.equal(canManageAntiDeleteScope('public', { isGroup: true, isAdmin: false, isOwner: false }), false);
  assert.equal(canManageAntiDeleteScope('public', { isGroup: false, isAdmin: true }), false);
});
