export default {
  name: 'del',
  aliases: ['delete', 'd'],
  description: 'Delete a replied-to message for everyone when WhatsApp permits it.',
  run: async (context) => {
    const { client, m } = context;
    const react = async (text) => {
      if (m?.reactKey) await client.sendMessage(m.chat, { react: { text, key: m.reactKey } }).catch(() => {});
    };
    const reply = (text) => client.sendMessage(m.chat, { text });

    await react('⌛');
    if (!m?.key || !m?.chat || !m.quoted) {
      await react('❌');
      if (m?.chat) await reply('Reply to the message you want to delete for everyone.');
      return false;
    }

    const quoted = m.quoted;
    const targetId = quoted.key?.id || quoted.id;
    const targetChat = quoted.key?.remoteJid || quoted.chat || m.chat;
    if (!targetId || !targetChat) {
      await react('❌');
      await reply('I could not identify the replied-to message. Try replying to it again.');
      return false;
    }

    const fromMe = quoted.key?.fromMe ?? quoted.fromMe ?? false;
    const participant = quoted.key?.participant || quoted.participant || quoted.sender;
    const deleteKey = {
      ...(quoted.key || {}),
      remoteJid: targetChat,
      id: targetId,
      fromMe: Boolean(fromMe),
      ...(targetChat.endsWith('@g.us') && !fromMe && participant ? { participant } : {})
    };

    try {
      await client.sendMessage(targetChat, { delete: deleteKey });
    } catch (error) {
      await react('❌');
      await reply(`Could not delete that message for everyone. WhatsApp may deny the request because of sender permissions, group-admin status, or its deletion time limit. ${String(error?.message || '').slice(0, 100)}`.trim());
      return false;
    }

    await react('✅');
    if (m.key.id) {
      const selfDeleteKey = {
        remoteJid: m.chat,
        fromMe: Boolean(m.key.fromMe),
        id: m.key.id,
        ...(m.chat.endsWith('@g.us') && (m.participant || m.sender) ? { participant: m.participant || m.sender } : {})
      };
      await client.sendMessage(m.chat, { delete: selfDeleteKey }).catch(() => {});
    }
    return true;
  }
};
