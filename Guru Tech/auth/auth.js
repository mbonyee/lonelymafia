import { fileURLToPath } from 'url';
import { dirname } from 'path';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';

function isSafeAuthFileName(name) {
    return typeof name === 'string' && name.length > 0 && name.length <= 128 && !name.includes('/') && !name.includes('\\') && !name.includes('..');
}

function looksLikeCreds(obj) {
    return obj && typeof obj === 'object' && (obj.me || obj.signedIdentityKey || obj.noiseKey || obj.signedPreKey);
}

const SESSION_ENV_KEYS = [
    'SESSION_ID',
    'SESSION',
    'SESSION_URL',
    'SESSION_DATA',
    'SESSION_BUNDLE',
    'WHATSAPP_SESSION'
];

let sessionLoadedForProcess = false;

function getSessionFromEnv(env = process.env) {
    for (const key of SESSION_ENV_KEYS) {
        const value = String(env?.[key] ?? '').trim();
        if (!value || value.toLowerCase() === 'zokk' || value === 'PASTE_YOUR_SESSION_ID_HERE') continue;
        return { key, value };
    }
    return { key: null, value: '' };
}

function decodeBase64(value) {
    let encoded = String(value).trim();
    const dataUrl = encoded.match(/^data:[^,]+,(.+)$/is);
    if (dataUrl) encoded = dataUrl[1];
    encoded = encoded.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!encoded || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new Error('invalid base64');
    encoded += '='.repeat((4 - (encoded.length % 4)) % 4);
    return Buffer.from(encoded, 'base64');
}

function validateSessionExpiry(payload) {
    if (!Object.prototype.hasOwnProperty.call(payload, 'expiresAt')) return;
    const issuedAt = Number(payload.issuedAt);
    const expiresAt = Number(payload.expiresAt);
    if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt) || expiresAt <= issuedAt) {
        throw new Error('session expiry metadata is malformed');
    }
    if (payload.signature) {
        const secret = process.env.SESSION_SECRET || '';
        if (!secret) throw new Error('signed session requires SESSION_SECRET');
        const expected = crypto.createHmac('sha256', secret).update(`${issuedAt}.${expiresAt}`).digest('hex');
        const actual = String(payload.signature);
        if (actual.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(actual), Buffer.from(expected))) {
            throw new Error('session expiry signature is invalid');
        }
    }
    if (Date.now() >= expiresAt) throw new Error('session ID expired; generate a fresh session');
}

function decodeSessionPayload(value, depth = 0) {
    if (depth > 4) throw new Error('session wrapper nesting is too deep');
    const wrapped = String(value ?? '').trim();
    if (!wrapped) throw new Error('empty session');

    // Pairing-site session IDs use MAFIA~ + base64(gzip(payload)). Keep GURU~ for older sessions.
    const sessionPrefix = ['MAFIA~', 'GURU~'].find((prefix) => wrapped.startsWith(prefix));
    const input = sessionPrefix ? wrapped.slice(sessionPrefix.length).trim() : wrapped;
    if (!input) throw new Error('empty session payload');

    let decodedText = input;
    if (!input.startsWith('{')) {
        const raw = decodeBase64(input);
        try {
            decodedText = zlib.gunzipSync(raw).toString('utf8');
        } catch {
            decodedText = raw.toString('utf8');
        }
    }

    const parsed = JSON.parse(decodedText);
    if (typeof parsed === 'string') return decodeSessionPayload(parsed, depth + 1);
    if (!parsed || typeof parsed !== 'object') throw new Error('session payload is not an object');
    validateSessionExpiry(parsed);

    if (parsed.files || looksLikeCreds(parsed)) return parsed;

    for (const key of ['SESSION_ID', 'session_id', 'session', 'SESSION', 'data', 'payload', 'sessionData']) {
        const nested = parsed[key];
        if (typeof nested === 'string' && nested.trim()) return decodeSessionPayload(nested, depth + 1);
        if (nested && typeof nested === 'object') {
            try { return decodeSessionPayload(JSON.stringify(nested), depth + 1); } catch {}
        }
    }

    return parsed;
}

async function fetchSessionBundle(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(url, {
            signal: controller.signal,
            headers: { 'Cache-Control': 'no-store', Accept: 'application/json,text/plain,*/*' }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return (await response.text()).trim();
    } finally {
        clearTimeout(timer);
    }
}

async function authenticationn() {
    try {
        const sessionDir = path.join(__dirname, '..', 'Session');
        const credsPath = path.join(sessionDir, 'creds.json');
        const sessionFilePath = path.join(__dirname, '..', 'session.json');

        if (!fs.existsSync(sessionDir)) {
            fs.mkdirSync(sessionDir, { recursive: true });
        }

        if (sessionLoadedForProcess && fs.existsSync(credsPath)) {
            console.log('✅ Session already loaded; reusing the existing session');
            return;
        }

        const sessionEnv = getSessionFromEnv();
        let sessionData = sessionEnv.value;

        if (sessionData) {
            console.log(`🔐 Session detected from ${sessionEnv.key}`);
        }

        if (!sessionData) {
            if (fs.existsSync(sessionFilePath)) {
                const fileContent = fs.readFileSync(sessionFilePath, 'utf8').trim();
                if (fileContent && fileContent !== 'zokk') {
                    try {
                        const parsed = JSON.parse(fileContent);
                        const sid = parsed.SESSION_ID || parsed.session_id || parsed.session || parsed.SESSION || '';
                        if (sid && sid !== 'PASTE_YOUR_SESSION_ID_HERE') {
                            sessionData = sid;
                        } else if (looksLikeCreds(parsed) || (parsed && (parsed.files || parsed.data || parsed.payload))) {
                            sessionData = fileContent;
                        }
                    } catch {
                        sessionData = fileContent;
                    }
                }
            }
        }

        if (!sessionData || sessionData === 'zokk') {
            console.log('⚠️ No session detected! — set SESSION_ID, SESSION, SESSION_URL, SESSION_DATA, SESSION_BUNDLE, or WHATSAPP_SESSION, or paste a session bundle in session.json (this message only shows up in the server/host logs, not in WhatsApp — check your hosting dashboard console, not your chats)');
            return;
        }

        const trimmedSession = String(sessionData).trim();
        if (/^https?:\/\//i.test(trimmedSession)) {
            try {
                sessionData = await fetchSessionBundle(trimmedSession);
            } catch {
                console.log('❌ Wrong session! — could not fetch session bundle from the SESSION URL');
                return;
            }
        }

        let parsed;
        try {
            parsed = decodeSessionPayload(sessionData);
        } catch {
            console.log('❌ Wrong session! — session data is corrupted or not valid JSON, base64, or gzip-base64');
            return;
        }

        if (parsed && parsed.files && typeof parsed.files === 'object') {
            let credsText = null;
            if (typeof parsed.files['creds.json'] === 'string') {
                try { credsText = decodeBase64(parsed.files['creds.json']).toString('utf8'); } catch {}
            } else if (parsed.creds) {
                try { credsText = JSON.stringify(parsed.creds); } catch {}
            }
            let credsObj = null;
            try { credsObj = credsText ? JSON.parse(credsText) : null; } catch {}
            if (!looksLikeCreds(credsObj)) {
                console.log('❌ Wrong session! — session bundle is missing valid credentials, existing session was not overwritten');
                return;
            }
            let written = 0;
            for (const [name, encoded] of Object.entries(parsed.files)) {
                if (!isSafeAuthFileName(name) || typeof encoded !== 'string') continue;
                try {
                    fs.writeFileSync(path.join(sessionDir, name), decodeBase64(encoded));
                    written++;
                } catch {}
            }
            if (written === 0 || !fs.existsSync(credsPath)) {
                fs.writeFileSync(credsPath, credsText, 'utf8');
            }
            console.log('✅ Session Successfully loaded');
            sessionLoadedForProcess = true;
            return;
        }

        if (!looksLikeCreds(parsed)) {
            console.log('❌ Wrong session! — session data is missing valid credentials, existing session was not overwritten');
            return;
        }

        fs.writeFileSync(credsPath, JSON.stringify(parsed), 'utf8');
        console.log('✅ Session Successfully loaded');
        sessionLoadedForProcess = true;
    } catch (e) {
        console.log('❌ Wrong session — ' + e.message);
        return;
    }
}

export { decodeSessionPayload, getSessionFromEnv };
export default authenticationn;
