const DEFAULT_STATUS_EMOJIS = ['🩶', '🖤'];

function getStatusReactionEmoji(configuredEmoji, random = Math.random) {
  if (typeof configuredEmoji === 'string' && configuredEmoji.trim() && configuredEmoji !== 'random') {
    return configuredEmoji;
  }
  return DEFAULT_STATUS_EMOJIS[Math.floor(random() * DEFAULT_STATUS_EMOJIS.length)];
}

function buildStatusReactionArgs(key, emoji, participantOverride = '') {
  const reactionKey = participantOverride ? { ...key, participant: participantOverride } : key;
  if (!reactionKey || (reactionKey.remoteJid !== 'status@broadcast' && reactionKey.remoteJidAlt !== 'status@broadcast') || !reactionKey.id || !reactionKey.participant || reactionKey.fromMe) {
    return null;
  }
  const statusJid = reactionKey.remoteJid === 'status@broadcast' ? reactionKey.remoteJid : reactionKey.remoteJidAlt;
  return [
    statusJid,
    { react: { text: emoji, key: reactionKey } },
    { statusJidList: [reactionKey.participant] }
  ];
}

async function sendStatusReaction(client, key, emoji, participantOverride = '') {
  const args = buildStatusReactionArgs(key, emoji, participantOverride);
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
