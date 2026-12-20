import test from 'node:test';
import assert from 'node:assert/strict';
import delCommand from '../Guru Tech/plugins/General/del.js';

const group = '120@g.us';
const sender = '254700000001@s.whatsapp.net';

function createContext({ quoted = null, failTargetDelete = false } = {}) {
  const sent = [];
  const client = {
    sendMessage: async (jid, content) => {
      sent.push({ jid, content });
      if (failTargetDelete && content.delete?.id === 'target-message') throw new Error('not authorized');
      return {};
    }
  };
  const m = {
    chat: group,
    sender,
    participant: sender,
    key: { remoteJid: group, id: 'delete-command', fromMe: false },
    reactKey: { remoteJid: group, id: 'delete-command', fromMe: false },
    quoted
  };
  return { context: { client, m }, sent };
}

test('.delete revokes the replied-to message for everyone, then best-effort removes the command', async () => {
  const quoted = { id: 'target-message', chat: group, fromMe: false, sender };
  const { context, sent } = createContext({ quoted });

  assert.equal(await delCommand.run(context), true);
  const deleteRequests = sent.filter((entry) => entry.content.delete);
  assert.equal(deleteRequests.length, 2);
  assert.deepEqual(deleteRequests[0].content.delete, {
    remoteJid: group,
    id: 'target-message',
    fromMe: false,
    participant: sender
  });
  assert.equal(deleteRequests[1].content.delete.id, 'delete-command');
  assert.ok(sent.some((entry) => entry.content.react?.text === '✅'));
});

test('.delete explains when no message was quoted', async () => {
  const { context, sent } = createContext();

  assert.equal(await delCommand.run(context), false);
  assert.ok(!sent.some((entry) => entry.content.delete));
  assert.match(sent.find((entry) => entry.content.text)?.content.text || '', /Reply to the message/i);
});

test('.delete reports WhatsApp permission failures and does not claim success', async () => {
  const quoted = { id: 'target-message', chat: group, fromMe: false, sender };
  const { context, sent } = createContext({ quoted, failTargetDelete: true });

  assert.equal(await delCommand.run(context), false);
  assert.equal(sent.filter((entry) => entry.content.delete).length, 1);
  assert.ok(sent.some((entry) => entry.content.react?.text === '❌'));
  assert.ok(!sent.some((entry) => entry.content.react?.text === '✅'));
  assert.match(sent.find((entry) => entry.content.text)?.content.text || '', /WhatsApp may deny/i);
});
