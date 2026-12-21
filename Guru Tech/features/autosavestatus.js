import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { OWNER_NUMBER } from '../config/settings.js';
import { getCachedSettings } from '../lib/settingsCache.js';
import { extractStatusPayload, getStatusCaptureLabel, getStatusDedupeKey, isStatusBroadcast } from '../lib/statusCapture.js';
import { getStatusDelayMs, isSettingEnabled, isStatusPersonExcluded } from '../lib/statusAutomation.js';
import { isGroupStatusMessage } from './antigroupstatus.js';

const savedStatuses = new Set();
const savingStatuses = new Set();
const MAX_TRACKED_STATUSES = 500;

function statusAuthor(statusMessage) {
    const key = statusMessage?.key || {};
    const jid = key.participantAlt || key.participant || key.remoteJidAlt || '';
    const number = jid.split('@')[0].split(':')[0];
    return number || statusMessage?.pushName || 'unknown contact';
}

async function downloadMedia(client, statusMessage, media, mediaType) {
    try {
        const stream = await downloadContentFromMessage(media, mediaType);
        const chunks = [];
        for await (const chunk of stream) chunks.push(Buffer.from(chunk));
        const buffer = Buffer.concat(chunks);
        if (buffer.length) return buffer;
    } catch (error) {
        if (typeof client.downloadMediaMessage !== 'function') throw error;
    }
    if (typeof client.downloadMediaMessage === 'function') {
        const buffer = await client.downloadMediaMessage(statusMessage);
        if (buffer?.length) return buffer;
    }
    throw new Error('Could not download status media');
}

function rememberStatus(key) {
    savedStatuses.add(key);
    if (savedStatuses.size > MAX_TRACKED_STATUSES) {
        savedStatuses.delete(savedStatuses.values().next().value);
    }
}

export default async function autoSaveStatus(client, statusMessage) {
    const groupStatus = Boolean(statusMessage?.key?.remoteJid?.endsWith('@g.us') && isGroupStatusMessage(statusMessage?.message));
    if ((!isStatusBroadcast(statusMessage) && !groupStatus) || statusMessage?.key?.fromMe) return false;
    if (!OWNER_NUMBER) return false;

    const settings = await getCachedSettings();
    const captureLabel = getStatusCaptureLabel(settings, { groupStatus });
    if (!captureLabel) return false;

    const authorJid = statusMessage?.key?.participantAlt || statusMessage?.key?.participant || statusMessage?.key?.remoteJidAlt || '';
    const immediateAntiDelete = isSettingEnabled(settings?.antideletestatus)
        || settings?.antidelete_global_mode === 'private';
    if (!immediateAntiDelete && isStatusPersonExcluded(authorJid, settings?.statussaveexcluded)) return false;

    const payload = extractStatusPayload(statusMessage);
    if (!payload) return false;

    const dedupeKey = getStatusDedupeKey(statusMessage);
    if (!dedupeKey || savedStatuses.has(dedupeKey) || savingStatuses.has(dedupeKey)) return false;
    savingStatuses.add(dedupeKey);

    const ownerJid = `${OWNER_NUMBER}@s.whatsapp.net`;
    const author = statusAuthor(statusMessage);
    const heading = `${captureLabel}\nFrom: ${author}`;
    const sourceCaption = payload.caption?.trim() || '';
    const delayMs = immediateAntiDelete ? 0 : getStatusDelayMs(settings?.statusdelay);

    try {
        if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
        if (payload.kind === 'text') {
            await client.sendMessage(ownerJid, { text: `${heading}\n\n${payload.text}` });
        } else {
            const buffer = await downloadMedia(client, statusMessage, payload.media, payload.mediaType);
            const caption = sourceCaption ? `${heading}\n\n${sourceCaption}` : heading;

            if (payload.kind === 'imageMessage') {
                await client.sendMessage(ownerJid, { image: buffer, caption });
            } else if (payload.kind === 'videoMessage' || payload.kind === 'ptvMessage') {
                await client.sendMessage(ownerJid, { video: buffer, caption, mimetype: payload.media.mimetype || 'video/mp4' });
            } else if (payload.kind === 'stickerMessage') {
                await client.sendMessage(ownerJid, { text: heading });
                await client.sendMessage(ownerJid, { sticker: buffer });
            } else if (payload.kind === 'audioMessage' || payload.kind === 'pttMessage') {
                await client.sendMessage(ownerJid, { text: sourceCaption ? `${heading}\n\n${sourceCaption}` : heading });
                await client.sendMessage(ownerJid, {
                    audio: buffer,
                    mimetype: payload.media.mimetype || 'audio/ogg; codecs=opus',
                    ptt: payload.kind === 'pttMessage'
                });
            } else if (payload.kind === 'documentMessage') {
                await client.sendMessage(ownerJid, {
                    document: buffer,
                    mimetype: payload.media.mimetype || 'application/octet-stream',
                    fileName: payload.media.fileName || 'status-file',
                    caption
                });
            } else {
                return false;
            }
        }

        rememberStatus(dedupeKey);
        return true;
    } catch (error) {
        console.warn('[AUTOSAVESTATUS] Could not save status:', error?.message || error);
        return false;
    } finally {
        savingStatuses.delete(dedupeKey);
    }
}
