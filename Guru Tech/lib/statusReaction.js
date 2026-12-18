const DEFAULT_STATUS_EMOJIS = ['🩶', '🖤'];

function getStatusReactionEmoji(configuredEmoji, random = Math.random) {
  if (typeof configuredEmoji === 'string' && configuredEmoji.trim() && configuredEmoji !== 'random') {
    return configuredEmoji;
  }
  return DEFAULT_STATUS_EMOJIS[Math.floor(random() * DEFAULT_STATUS_EMOJIS.length)];
}

function buildStatusReactionArgs(key, emoji) {
  if (!key || (key.remoteJid !== 'status@broadcast' && key.remoteJidAlt !== 'status@broadcast') || !key.id || !key.participant || key.fromMe) {
    return null;
  }
  const statusJid = key.remoteJid === 'status@broadcast' ? key.remoteJid : key.remoteJidAlt;
  return [
    statusJid,
    { react: { text: emoji, key } },
    { statusJidList: [key.participant] }
  ];
}

async function sendStatusReaction(client, key, emoji) {
  const args = buildStatusReactionArgs(key, emoji);
  if (!args || typeof client?.sendMessage !== 'function') return false;
  try {
    await client.sendMessage(...args);
    return true;
  } catch (error) {
    console.warn('Status reaction failed:', error?.message || error);
    return false;
  }
}

export { buildStatusReactionArgs, getStatusReactionEmoji, sendStatusReaction };
