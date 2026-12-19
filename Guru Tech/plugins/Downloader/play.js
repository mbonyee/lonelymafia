import { resolveYoutubeAudio, mediaBuffer } from '../../lib/downloaderChain.js';

function progressText(stage) {
  return `╭•─⛓ *🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 · PLAY* ⛓─•╮\n⛓ ▣ ⏳ *${stage}*\n╰•─⛓━━━━━━━━━━⛓─•╯`;
}

async function react(client, m, text) {
  if (!m.reactKey) return;
  await client.sendMessage(m.chat, { react: { text, key: m.reactKey } }).catch(() => {});
}

async function startProgress(client, m) {
  const state = { key: null, stage: 'Searching' };
  try {
    if (typeof client.sendPresenceUpdate === 'function') {
      await client.sendPresenceUpdate('composing', m.chat).catch(() => {});
    }
    const message = await client.sendMessage(m.chat, { text: progressText(state.stage) });
    state.key = message?.key || null;
  } catch {}
  return state;
}

async function setProgressStage(client, m, state, stage) {
  state.stage = stage;
  if (!state.key) return;
  await client.sendMessage(m.chat, {
    text: progressText(stage),
    edit: state.key
  }).catch(() => {});
}

async function stopProgress(client, m, state, remove = true) {
  if (!state) return;
  if (typeof client.sendPresenceUpdate === 'function') {
    await client.sendPresenceUpdate('paused', m.chat).catch(() => {});
  }
  if (remove && state.key) {
    await client.sendMessage(m.chat, { delete: state.key }).catch(() => {});
  }
}

export default {
  name: 'play',
  aliases: ['ply', 'playy', 'pl'],
  description: 'Downloads songs from YouTube and sends audio',
  run: async (context) => {
    const { client, m, text } = context;
    let progress = null;
    const query = (text || '').trim();

    if (!query) {
      await react(client, m, '❌');
      await client.sendMessage(m.chat, { text: 'Send a song name or YouTube link.' });
      return;
    }

    await react(client, m, '⌛');
    try {
      progress = await startProgress(client, m);
      const media = await resolveYoutubeAudio(query);
      await setProgressStage(client, m, progress, 'Downloading');
      const buf = await mediaBuffer(media);
      await client.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false });
      await stopProgress(client, m, progress);
      progress = null;
      await react(client, m, '✅');
    } catch (error) {
      console.error('play error:', error);
      await react(client, m, '❌');
      await stopProgress(client, m, progress);
      await client.sendMessage(m.chat, { text: 'Unable to fetch that audio.' }).catch(() => {});
    }
  }
};
