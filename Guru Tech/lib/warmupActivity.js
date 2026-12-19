import { getSettings, updateSetting } from '../database/config.js';
import { isEligibleWarmupMessage, normalizeWarmupUser } from './warmupState.js';

const liveCounts = new Map();
const dirtyCounts = new Map();
let flushTimer = null;
const MAX_TRACKED_USERS = 2000;

function scheduleFlush() {
    if (flushTimer) return;
    flushTimer = setTimeout(async () => {
        flushTimer = null;
        if (!dirtyCounts.size) return;
        const changes = new Map(dirtyCounts);
        dirtyCounts.clear();
        try {
            const settings = await getSettings();
            const records = settings.warmup_users && typeof settings.warmup_users === 'object' ? { ...settings.warmup_users } : {};
            for (const [user, count] of changes) {
                if (records[user]?.enabled) records[user] = { ...records[user], count: Math.max(Number(records[user].count) || 0, count) };
            }
            await updateSetting('warmup_users', records);
        } catch (error) {
            for (const [user, count] of changes) dirtyCounts.set(user, Math.max(dirtyCounts.get(user) || 0, count));
            console.warn('[WARMUP] Could not persist activity counts:', error?.message || error);
        }
        if (dirtyCounts.size) scheduleFlush();
    }, 5000);
    flushTimer.unref?.();
}

export function recordWarmupActivity(message, settings, ownerNumber = '') {
    if (!isEligibleWarmupMessage(message, ownerNumber)) return false;
    const key = message?.key || {};
    const jid = key.participantAlt || key.participant || key.remoteJidAlt || key.remoteJid;
    const user = normalizeWarmupUser(jid);
    const record = settings?.warmup_users?.[user];
    if (!user || !record?.enabled) return false;

    const previous = liveCounts.has(user) ? liveCounts.get(user) : Math.max(0, Number(record.count) || 0);
    const next = previous + 1;
    liveCounts.set(user, next);
    dirtyCounts.set(user, next);
    while (liveCounts.size > MAX_TRACKED_USERS) liveCounts.delete(liveCounts.keys().next().value);
    scheduleFlush();
    return true;
}

export function getWarmupLiveCount(userId, storedCount = 0) {
    const user = normalizeWarmupUser(userId);
    return liveCounts.has(user) ? liveCounts.get(user) : Math.max(0, Number(storedCount) || 0);
}

export function resetWarmupLiveCount(userId) {
    const user = normalizeWarmupUser(userId);
    if (!user) return;
    liveCounts.set(user, 0);
    dirtyCounts.set(user, 0);
}
