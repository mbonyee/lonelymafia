import ownerMiddleware from '../../utils/botUtil/Ownermiddleware.js';

const _fmt = (text) => `╭─❏ 「 CHANNEL INFO 」\n│ ${text}\n╰───────────────\n> `;
const _clean = (value, limit = 180) => String(value ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, limit);

function _channelInviteCode(input) {
  try {
    const url = new URL(input);
    if (!['whatsapp.com', 'www.whatsapp.com'].includes(url.hostname.toLowerCase())) return null;
    const match = url.pathname.match(/^\/channel\/([A-Za-z0-9_-]+)/i);
    return match?.[1] || null;
  } catch {
    return null;
  }
}

export default {
  name: 'chinfo',
  aliases: ['channelinfo', 'channelmetadata', 'chmetadata'],
  description: 'Resolve a channel invite and show available channel metadata (owner only).',
  run: async (context) => {
    await ownerMiddleware(context, async () => {
      const { client, m, prefix } = context;
      const body = String(m.body || '').trim();
      const link = body.split(/\s+/).slice(1).find((part) => /whatsapp\.com\/channel\//i.test(part));
      if (!link) {
        return client.sendMessage(m.chat, {
          text: _fmt(`Provide a channel invite link.\n│ Example: ${prefix}chinfo https://whatsapp.com/channel/INVITE_CODE`)
        });
      }

      const code = _channelInviteCode(link);
      if (!code) {
        return client.sendMessage(m.chat, { text: _fmt('That does not look like a valid WhatsApp channel invite link.') });
      }
      if (typeof client.newsletterMetadata !== 'function') {
        return client.sendMessage(m.chat, { text: _fmt('Channel invite lookup is unavailable in this Baileys connection.') });
      }

      await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });
      try {
        const metadata = await client.newsletterMetadata('invite', code, 'GUEST');
        if (!metadata || typeof metadata !== 'object') throw new Error('No channel metadata was returned.');

        const lines = [];
        const jid = metadata.id || metadata.jid;
        if (jid) lines.push(`│ *Channel ID:* ${_clean(jid, 100)}`);
        const name = metadata.name || metadata.subject || metadata.title;
        if (name) lines.push(`│ *Name:* ${_clean(name, 120)}`);
        if (metadata.description) lines.push(`│ *Description:* ${_clean(metadata.description, 240)}`);
        const subscribers = metadata.subscribers ?? metadata.subscriberCount ?? metadata.followers;
        if (subscribers !== undefined && subscribers !== null && subscribers !== '') {
          const count = Number(subscribers);
          lines.push(`│ *Followers:* ${Number.isFinite(count) ? count.toLocaleString() : _clean(subscribers, 40)}`);
        }
        if (metadata.state) lines.push(`│ *State:* ${_clean(metadata.state, 60)}`);
        if (metadata.creation) {
          const created = Number(metadata.creation);
          const date = Number.isFinite(created) ? new Date(created * 1000).toISOString() : _clean(metadata.creation, 60);
          lines.push(`│ *Created:* ${date}`);
        }
        if (!lines.length) lines.push('│ Invite resolved, but this connection returned no displayable metadata fields.');
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
        return client.sendMessage(m.chat, { text: _fmt(lines.join('\n')) });
      } catch (error) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } });
        const reason = _clean(error?.message || error || 'unknown error', 180);
        return client.sendMessage(m.chat, {
          text: _fmt(`Could not resolve that channel invite. Check that the link is valid and still active.\n│ Details: ${reason}`)
        });
      }
    });
  }
};
