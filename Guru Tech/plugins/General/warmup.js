import { getSettings, updateSetting } from '../../database/config.js';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { normalizeWarmupUser, updateWarmupRecord } from '../../lib/warmupState.js';
import { getWarmupLiveCount, resetWarmupLiveCount } from '../../lib/warmupActivity.js';

const fmt = (text) => `╭─❏ 「 WARMUP 」\n│ ${text}\n╰───────────────\n> `;

export default async (context) => {
    const { client, m, args = [], prefix = '.' } = context;
    const userId = normalizeWarmupUser(m?.sender || m?.key?.participantAlt || m?.key?.participant);
    if (!userId) return sendInteractive(client, m, fmt('Could not identify your account to manage warmup.'));

    const action = String(args[0] || 'status').toLowerCase().trim();
    if (!['status', 'on', 'off', 'reset'].includes(action)) {
        return sendInteractive(client, m, fmt(`Usage: ${prefix}warmup status | on | off | reset`));
    }

    try {
        const settings = await getSettings();
        const users = settings.warmup_users && typeof settings.warmup_users === 'object' ? settings.warmup_users : {};
        const current = users[userId] || { enabled: false, count: 0 };
        if (action === 'status') {
            return sendInteractive(client, m, fmt(`Opt-in: ${current.enabled ? 'ON ✅' : 'OFF ❌'}\nEligible messages counted: ${getWarmupLiveCount(userId, current.count)}\nWarmup is opt-in. Reactions, edits, replies, and owner chats are not counted.\n\n${prefix}warmup on | off | reset`));
        }

        const result = updateWarmupRecord(users, userId, action);
        if (action === 'reset') resetWarmupLiveCount(userId);
        await updateSetting('warmup_users', result.records);
        await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
        const description = action === 'on'
            ? 'Warmup is ON for your account. Eligible incoming messages will be counted.'
            : action === 'off'
                ? 'Warmup is OFF for your account. Your existing count is preserved.'
                : `Your count was reset to zero. Warmup remains ${result.record.enabled ? 'ON' : 'OFF'}.`;
        return sendInteractive(client, m, fmt(description));
    } catch (error) {
        await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
        return sendInteractive(client, m, fmt(`Could not update warmup: ${error?.message || 'try again later'}.`));
    }
};
