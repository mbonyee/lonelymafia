import fs from 'fs';
import { exec } from 'child_process';
import path from 'path';
import { tmpdir } from 'os';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { sendInteractive } from '../../lib/sendInteractive.js';
import { findSoundStickerAudio } from '../Group/stickeraudioHelpers.js';

const downloadMedia = async (media, type, fallback = null) => {
    try {
        const stream = await downloadContentFromMessage(media, type);
        const chunks = [];
        for await (const chunk of stream) chunks.push(chunk);
        const buffer = Buffer.concat(chunks);
        if (buffer.length) return buffer;
    } catch {}
    if (fallback) {
        const buffer = await fallback();
        if (buffer?.length) return buffer;
    }
    return null;
};

export default {
    name: 'tomp3',
    aliases: ['toaudio', 'mp3', 'extractaudio', 'vid2mp3', 'videotomp3'],
    description: 'Extracts audio from a video, audio message, or sound sticker',
    run: async (context) => {
        const { client, m } = context;
        let tempInput = null;
        let tempOutput = null;

        try {
            await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

            if (!m.quoted) {
                await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, `╭─❏ 「 TO MP3」\n│ Reply to a video, audio message,\n│ or sound sticker with .tomp3.\n╰───────────────\n> `);
            }

            const embeddedAudio = findSoundStickerAudio(m.quoted);
            const isAudio = m.quoted.mtype === 'audioMessage' || /audio\//i.test(m.quoted.mimetype || '');
            const quotedMime = m.quoted.mimetype || '';
            const isVideo = /video/i.test(quotedMime) || m.quoted.mtype === 'videoMessage';

            if (!embeddedAudio && !isAudio && !isVideo) {
                await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, `╭─❏ 「 TO MP3」\n│ Quote a video, audio, or sound sticker.\n╰───────────────\n> `);
            }

            if (embeddedAudio || isAudio) {
                const audioMedia = embeddedAudio || m.quoted.msg || m.quoted.message?.audioMessage || m.quoted;
                const audioBuffer = await downloadMedia(audioMedia, 'audio', !embeddedAudio && typeof m.quoted.download === 'function' ? () => m.quoted.download() : null);
                if (!audioBuffer?.length) throw new Error('download failed');
                await client.sendMessage(m.chat, {
                    audio: audioBuffer,
                    mimetype: /OggS/.test(audioBuffer.subarray(0, 4).toString('ascii')) ? 'audio/ogg; codecs=opus' : (m.quoted.mimetype || 'audio/mpeg'),
                    ptt: true
                });
                await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });
                return;
            }

            const videoMedia = m.quoted.msg || m.quoted.message?.videoMessage || m.quoted;
            const videoBuffer = await downloadMedia(videoMedia, 'video', typeof m.quoted.download === 'function' ? () => m.quoted.download() : null);
            if (!videoBuffer || !videoBuffer.length) {
                await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});
                return sendInteractive(client, m, `╭─❏ 「 FAILED」\n│ Could not download the video.\n│ Try again or resend the video.\n╰───────────────\n> `);
            }

            const ts = Date.now();
            tempInput = path.join(tmpdir(), `tomp3_in_${ts}.mp4`);
            tempOutput = path.join(tmpdir(), `tomp3_out_${ts}.ogg`);
            fs.writeFileSync(tempInput, videoBuffer);

            const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';
            await new Promise((resolve, reject) => {
                exec(
                    `"${ffmpegPath}" -y -i "${tempInput}" -vn -c:a libopus -b:a 128k -ar 48000 -ac 1 "${tempOutput}"`,
                    { timeout: 120000 },
                    (err) => {
                        if (err) return reject(new Error(err.message));
                        resolve();
                    }
                );
            });

            const oggBuffer = fs.readFileSync(tempOutput);
            if (!oggBuffer || oggBuffer.length === 0) {
                throw new Error('empty file');
            }

            await client.sendMessage(m.chat, {
                audio: oggBuffer,
                mimetype: 'audio/ogg; codecs=opus',
                ptt: true
            });
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } });

        } catch (err) {
            console.error('tomp3 error:', err);
            await client.sendMessage(m.chat, { react: { text: '❌', key: m.reactKey } }).catch(() => {});

            let userMessage = 'Conversion failed. Please try again.';
            if (err.message.includes('empty file')) {
                userMessage = 'That video has no audio track. Nothing to extract.';
            } else if (err.message.includes('timeout')) {
                userMessage = 'Conversion timed out. The video is too long or too large.';
            } else if (err.message.includes('download') || err.message.includes('Download')) {
                userMessage = 'Failed to download the video. Try sending it again.';
            }

            await sendInteractive(client, m, `╭─❏ 「 FAILED」\n│ ${userMessage}\n╰───────────────\n> `);

        } finally {
            try { if (tempInput) fs.unlinkSync(tempInput); } catch (_) {}
            try { if (tempOutput) fs.unlinkSync(tempOutput); } catch (_) {}
        }
    }
};
