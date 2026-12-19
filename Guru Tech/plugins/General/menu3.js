import { sendAllCategorizedMenu } from '../../lib/menuNavigation.js';

export default {
  name: 'menu3',
  description: 'Displays all commands in the direct Cypher X-style category layout.',
  run: async (context) => {
    const { client, m } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } }).catch(() => {});
    await sendAllCategorizedMenu(context);
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  }
};
