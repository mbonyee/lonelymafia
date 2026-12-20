import { sendInteractive } from '../../lib/sendInteractive.js';
import { groqChat } from '../../lib/groqChat.js';
import { getConversationHistory, addConversationMessage, clearConversationHistory } from '../../database/config.js';

  export default async (context) => {
      const { client, m, text, prefix } = context;
        client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
      const num = m.sender;

      if (!text) {
          await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
          return sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Give me something to work with.\n│ Chats are stored for context.\n│ To clear history: ${prefix}chat --reset\n╰───────────────\n> `);
      }

      if (text.toLowerCase().includes('--reset')) {
          await clearConversationHistory(num);
          await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
          return sendInteractive(client, m, `╭─❏ 「 Cʜᴀᴛ Rᴇsᴇᴛ」
│ Conversation history cleared.\n╰───────────────\n> `);
      }

      try {
          const history = await getConversationHistory(num);
          const messages = [
              { role: 'system', content: 'You are a helpful, accurate, conversational AI assistant. Keep replies concise unless detail is requested.' },
              ...history.slice(-8).map(h => ({ role: h.role, content: h.content })),
              { role: 'user', content: text }
          ];

          const { reply } = await groqChat({ messages, temperature: 0.7, max_tokens: 640 });

          void addConversationMessage(num, 'user', text)
              .then(() => addConversationMessage(num, 'assistant', reply))
              .catch(() => {});

          await sendInteractive(client, m, `╭─❏ 「 Cʜᴀᴛ」
│ ${reply}\n╰───────────────\n> `);
          client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
      } catch (error) {
          console.error('chat error:', error);
          await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
          sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ ${error.message}\n╰───────────────\n> `);
      }
  };
