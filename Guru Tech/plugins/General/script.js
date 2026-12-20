import { generateWAMessageFromContent, proto } from '@whiskeysockets/baileys';
import { sendInteractive } from '../../lib/sendInteractive.js';

export default {
  name: 'script',
  aliases: ['repo', 'source', 'git', 'gh', 'src', 'code', 'sourcecode'],
  description: 'Show GitHub repository info for 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰',
  run: async (context) => {
    const { client, m, botname, prefix = '' } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

    try {
      const githubRepo = 'https://github.com/mbonyee/lonelymafia';
      let repoInfo = null;
      try {
        const response = await fetch(`${githubRepo.replace('github.com', 'api.github.com/repos')}`, {
          headers: { accept: 'application/vnd.github+json', 'user-agent': 'lonelymafia-bot' },
          signal: AbortSignal.timeout(8000)
        });
        if (response.ok) {
          const repoData = await response.json();
          repoInfo = {
            stars: repoData.stargazers_count,
            forks: repoData.forks_count,
            lastUpdate: repoData.updated_at,
            owner: repoData.owner?.login || 'mbonyee',
            createdAt: repoData.created_at
          };
        }
      } catch {
        // The repository link remains useful when GitHub stats are unavailable.
      }

      const replyText = `╭─❏ 「 Repository」
│ 🔗 GitHub Repository:
│ ${githubRepo}
│
${repoInfo ? `│ ⭐ Stars : ${repoInfo.stars}
│ 🍴 Forks : ${repoInfo.forks}
│ 📅 Created : ${new Date(repoInfo.createdAt).toLocaleDateString('en-GB')}
│ 🔄 Last Update : ${new Date(repoInfo.lastUpdate).toLocaleDateString('en-GB')}
│ 👤 Owner : ${repoInfo.owner}
` : '│ ℹ️ Live repository stats are temporarily unavailable.\n'}│
╰───────────────
> xD`;

      await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

      try {
        const msg = generateWAMessageFromContent(m.chat, proto.Message.fromObject({
          interactiveMessage: {
            body: { text: replyText },
            footer: { text: '' },
            header: { hasMediaAttachment: false },
            contextInfo: {
              externalAdReply: {
                showAdAttribution: false,
                title: `${botname}`,
                body: `🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 Hosting🟩`,
                sourceUrl: githubRepo,
                mediaType: 1,
                renderLargerThumbnail: true
              }
            },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'cta_url',
                  buttonParamsJson: JSON.stringify({
                    display_text: 'Open-🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 Hosting',
                    url: githubRepo,
                    merchant_url: githubRepo
                  })
                }
              ]
            }
          }
        }), { userJid: client.user.id });
        await client.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
      } catch {
        await client.sendMessage(m.chat, {
          text: replyText,
          viewOnce: true,
          contextInfo: {
            externalAdReply: {
              showAdAttribution: false,
              title: `${botname}`,
              body: `🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 Hosting`,
              sourceUrl: githubRepo,
              mediaType: 1,
              renderLargerThumbnail: true
            }
          }
        });
      }

    } catch (error) {
      await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
      await sendInteractive(client, m, `╭─❏ 「 Eʀʀᴏʀ」
│ Couldn't fetch repo data\n│ ${error.message}\n╰───────────────\n> `);
    }
  }
};
