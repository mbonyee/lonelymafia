const parseTime = value => {
    if (!/^\d+(?::\d{1,2}){0,2}(?:\.\d+)?$/.test(String(value || ''))) return null;
    const parts = String(value).split(':').map(Number);
    if (parts.slice(1).some(part => part >= 60)) return null;
    return parts.reduce((seconds, part) => seconds * 60 + part, 0);
};

export const parseStickerAudioOptions = text => {
    const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
    const options = { startSeconds: 0, durationSeconds: 25, noVideo: false, error: null };
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i].toLowerCase();
        if (token === 'no-video' || token === 'novideo') {
            options.noVideo = true;
        } else if (token === 'trim') {
            const duration = parseTime(tokens[++i]);
            if (duration === null || duration <= 0) options.error = 'Use trim followed by a duration, such as trim 0:05.';
            else options.durationSeconds = Math.min(duration, 25);
        } else if (token === 'cut') {
            const start = parseTime(tokens[++i]);
            const end = parseTime(tokens[++i]);
            if (start === null || end === null || start < 0 || end <= start) {
                options.error = 'Use cut followed by a start and end time, such as cut 0:03 0:08.';
            } else {
                options.startSeconds = start;
                options.durationSeconds = Math.min(end - start, 25);
            }
        }
    }
    return options;
};

const unwrapMessage = raw => {
    let current = raw?.message || raw?.fakeObj?.message || raw;
    while (current && typeof current === 'object') {
        const nested = current.deviceSentMessage?.message || current.ephemeralMessage?.message ||
            current.viewOnceMessage?.message || current.viewOnceMessageV2?.message ||
            current.viewOnceMessageV2Extension?.message || current.editedMessage?.message ||
            current.documentWithCaptionMessage?.message;
        if (!nested) break;
        current = nested;
    }
    return current;
};

// Resolve media on either a normal message or a quoted-message wrapper. Audio
// stickers carry their sound as a nested AudioMessage inside StickerMessage.
export const findStickerAudioMedia = (raw, fallback = null) => {
    const root = unwrapMessage(raw);
    const media = { audio: null, video: null, image: null, audioType: 'audio', videoType: 'video', imageType: 'image', audioFallback: null, videoFallback: null, imageFallback: null };
    const downloadFallback = fallback || (typeof raw?.download === 'function' ? () => raw.download() : null);
    const assign = (kind, value, type = kind, mediaFallback = downloadFallback) => {
        if (!value || media[kind]) return;
        media[kind] = value;
        media[`${kind}Type`] = type;
        media[`${kind}Fallback`] = mediaFallback;
    };
    if (!root || typeof root !== 'object') return media;
    const audioSticker = root.stickerMessage || raw?.msg?.stickerMessage || raw?.stickerMessage ||
        (raw?.mtype === 'audioStickerMessage' ? raw.msg || raw.message?.stickerMessage : null);
    const nestedAudio = audioSticker?.audioMessage || audioSticker?.audio ||
        root.audioMessage || raw?.msg?.audioMessage || null;
    if (nestedAudio) assign('audio', nestedAudio, 'audio', audioSticker?.audioMessage || audioSticker?.audio ? null : downloadFallback);
    if (root.audioMessage) assign('audio', root.audioMessage, 'audio');
    if (root.videoMessage) assign('video', root.videoMessage, 'video');
    if (root.imageMessage) assign('image', root.imageMessage, 'image');
    if (root.stickerMessage || audioSticker) assign('image', root.stickerMessage || audioSticker, 'sticker');
    if (root.documentMessage) {
        const type = root.documentMessage.mimetype || '';
        if (type.startsWith('audio/')) assign('audio', root.documentMessage, 'document');
        else if (type.startsWith('video/')) assign('video', root.documentMessage, 'document');
        else if (type.startsWith('image/')) assign('image', root.documentMessage, 'document');
    }
    if (raw?.msg && typeof raw.msg === 'object') {
        const type = raw.mtype || '';
        if (type === 'audioMessage') assign('audio', raw.msg, 'audio');
        else if (type === 'videoMessage') assign('video', raw.msg, 'video');
        else if (type === 'imageMessage') assign('image', raw.msg, 'image');
        else if (type === 'stickerMessage' || type === 'audioStickerMessage') assign('image', raw.msg.stickerMessage || raw.msg, 'sticker');
    }
    if (raw?.mtype === 'documentMessage' && raw.mimetype) {
        if (raw.mimetype.startsWith('audio/')) assign('audio', raw, 'document');
        else if (raw.mimetype.startsWith('video/')) assign('video', raw, 'document');
        else if (raw.mimetype.startsWith('image/')) assign('image', raw, 'document');
    }
    return media;
};

export const combineStickerAudioMedia = (ownMedia = {}, quotedMedia = {}) => {
    const selected = {};
    for (const kind of ['audio', 'video', 'image']) {
        const source = ownMedia[kind] ? ownMedia : quotedMedia;
        selected[kind] = source[kind] || null;
        selected[`${kind}Type`] = source[kind] ? source[`${kind}Type`] : kind;
        selected[`${kind}Fallback`] = source[kind] ? source[`${kind}Fallback`] || null : null;
    }
    return selected;
};

export const waveformFromPcm = (pcm, bars = 64) => {
    const samples = Math.floor((pcm?.length || 0) / 2);
    const count = Math.max(1, Math.floor(Number(bars) || 64));
    const waveform = Buffer.alloc(count);
    if (!samples) return waveform;

    for (let bar = 0; bar < count; bar++) {
        const start = Math.floor(bar * samples / count);
        const end = Math.max(start + 1, Math.floor((bar + 1) * samples / count));
        let peak = 0;
        for (let sample = start; sample < Math.min(end, samples); sample++) {
            peak = Math.max(peak, Math.abs(pcm.readInt16LE(sample * 2)));
        }
        waveform[bar] = Math.min(100, Math.round(peak / 32767 * 100));
    }
    return waveform;
};

export const findSoundStickerAudio = quoted => {
    const roots = [unwrapMessage(quoted), unwrapMessage(quoted?.msg), unwrapMessage(quoted?.fakeObj), quoted?.message, quoted?.msg, quoted?.fakeObj?.message, quoted];
    for (const root of roots) {
        const sticker = root?.stickerMessage || root?.message?.stickerMessage || root?.audioStickerMessage?.stickerMessage ||
            (quoted?.mtype === 'audioStickerMessage' ? root : null);
        if (sticker?.audioMessage) return sticker.audioMessage;
        if (sticker?.audio?.url || sticker?.audio?.directPath) return sticker.audio;
    }
    return null;
};
