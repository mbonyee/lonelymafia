import { Boom } from '@hapi/boom';
import { DateTime } from 'luxon';
import { DisconnectReason, generateWAMessageFromContent, prepareWAMessageMedia, proto } from '@whiskeysockets/baileys';
import { addSudoUser, getSudoUsers } from '../database/config.js';
import { getCachedSettings } from '../lib/settingsCache.js';
import { commands, totalCommands } from '../handlers/commandHandler.js';
import { getDeviceMode } from '../lib/deviceMode.js';
import { isToxicHosting } from '../lib/hostPlatform.js';
import { getBotThumbnail } from '../lib/avatarThumbnail.js';
import { buildMenuProductHeader } from '../lib/menuNavigation.js';
import { CHANNEL_JID, OFFICIAL_WEBSITE, REPOSITORY_URL } from '../config/settings.js';

const botName = process.env.BOTNAME || "𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝";
let hasSentStartMessage = false;

const RECHECK_INTERVAL_MS = 20 * 60 * 1000;
let trialCheckInterval = null;
let trialConfirmedPaid = false;

function getGreeting() {
  const hour = DateTime.now().setZone("Africa/Nairobi").hour;
  if (hour >= 5 && hour < 12) return "Hey there! Ready to kick off the day?";
  if (hour >= 12 && hour < 18) return "What's up? Time to make things happen!";
  if (hour >= 18 && hour < 22) return "Evening vibes! Let's get to it!";
  return "Late night? Let's see what's cooking!";
}

function getCurrentTime() {
  return DateTime.now().setZone("Africa/Nairobi").toLocaleString(DateTime.TIME_SIMPLE);
}

async function fetchTrialStatus(userId) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let res;
    try {
      const _appName = process.env.HEROKU_APP_NAME ? `?app=${encodeURIComponent(process.env.HEROKU_APP_NAME)}` : '';
      const url = `https://hosting.nyxtech.web.id/api/bots/trial-check/${userId}${_appName}`;
      res = await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      return 'unknown';
    }
    const data = await res.json();
    return data.status || 'unknown';
  } catch (e) {
    return 'unknown';
  }
}

async function runTrialCheck(socket, userId, botJid) {
  const status = await fetchTrialStatus(userId);

  if (status === 'trial_ended') {
    try {
      await socket.sendMessage(botJid, {
          text: [
            '⚠️ *Free Trial Ended*',
            '',
            'Your free trial has expired, or this WhatsApp number was already used for a free trial on another account.',
            '',
            'This bot is being removed from our servers.',
            '',
            '💳 Renew at *hosting.nyxtech.web.id* to keep using the bot.',
            '',
            '_𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 Hosting_'
          ].join('\n')
        });
    } catch {}
    if (trialCheckInterval) {
      clearInterval(trialCheckInterval);
      trialCheckInterval = null;
    }
    await new Promise(r => setTimeout(r, 3000));
    process.exit(0);
    return false;
  }

  if (status === 'paid') {
    trialConfirmedPaid = true;
    if (trialCheckInterval) {
      clearInterval(trialCheckInterval);
      trialCheckInterval = null;
    }
  }

  return true;
}

async function connectionHandler(socket, connectionUpdate, reconnect) {
  const { connection, lastDisconnect } = connectionUpdate;

  if (connection === "connecting") return;

  if (connection === "close") {
    const statusCode = new Boom(lastDisconnect?.error)?.output.statusCode;
    if (statusCode === DisconnectReason.loggedOut) {
      hasSentStartMessage = false;
    }
    return;
  }

  if (connection === "open") {
      globalThis.conn = socket;
      globalThis.sock = socket;
      globalThis.tox = socket;
      globalThis.toxic = socket;
      globalThis.clint = socket;
      globalThis.bot = socket;
      globalThis.wx = socket;
      globalThis.client = socket;
    const userId = socket.user.id.split(":")[0].split("@")[0];
    const settings = await getCachedSettings();
    const sudoUsers = await getSudoUsers();

    let botJid = socket.user?.id || (userId + '@s.whatsapp.net');
    if (botJid.includes(':')) {
      botJid = botJid.split(':')[0] + '@s.whatsapp.net';
    }

    const hostedOnToxicHosting = await isToxicHosting();

    if (hostedOnToxicHosting) {
      const canProceed = await runTrialCheck(socket, userId, botJid);
      if (!canProceed) return;

      if (!trialConfirmedPaid && !trialCheckInterval) {
        trialCheckInterval = setInterval(() => {
          runTrialCheck(socket, userId, botJid).catch(() => {});
        }, RECHECK_INTERVAL_MS);
      }

      if (process.env.EXPIRY_NOTICE === '1') {
        try {
          await socket.sendMessage(botJid, {
            text: [
              '*Bot Subscription Expired*',
              '',
              'Your 𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 bot subscription has expired!',
              '',
              'This bot will be permanently deleted in 24 hours unless you renew.',
              '',
              'Renew now at: hosting.nyxtech.web.id',
              '',
              '- 𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 Hosting'
            ].join('\n')
          });
        } catch {}
      }
    }

    if (!hasSentStartMessage) {
      const isNewUser = !sudoUsers.includes(userId);
      if (isNewUser) {
        await addSudoUser(userId);
        const defaultSudo = String(process.env.OWNER_NUMBER || '').replace(/\D/g, '');
        if (!sudoUsers.includes(defaultSudo)) {
          await addSudoUser(defaultSudo);
        }
      }

      const firstMessage = [
        `╭•─⛓ *𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖𝙩𝙚𝙘𝙝 · CONNECTED* ⛓─•╮`,
        `⛓ ▣ 👋 ${isNewUser ? `Welcome to *${botName}*!` : `Welcome back to *${botName}*!`}`,
        `⛓ ▣ ✨ Status · *Connected*`,
        `⛓ ▣ 🔧 Mode · *${settings.mode || 'public'}*`,
        `⛓ ▣ 🔑 Prefix · *${settings.prefix || '.'}*`,
        `⛓ ▣ 📦 Commands · *${totalCommands}*`,
        `⛓ ▣ 🕒 Time · *${getCurrentTime()}*`,
        `⛓ ▣ 📡 Channel · *${CHANNEL_JID}*`,
        `╰•─⛓━━━━━━━━━━⛓─•╯`
      ].join("\n");

      try {
        const device = await getDeviceMode();

        if (device === 'ios') {
          const artwork = await getBotThumbnail(socket).catch(() => null);
          if (artwork?.buffer?.length) {
            await socket.sendMessage(botJid, { image: artwork.buffer, caption: firstMessage });
          } else {
            await socket.sendMessage(botJid, { text: firstMessage });
          }
        } else {
            try {
            const buttons = [
              { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🌐 Website', url: OFFICIAL_WEBSITE, merchant_url: OFFICIAL_WEBSITE }) },
              { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '⚡ GitHub', url: REPOSITORY_URL, merchant_url: REPOSITORY_URL }) }
            ];
            let artworkBuffer;
            let header;
            try {
              const artwork = await getBotThumbnail(socket);
              if (artwork?.buffer?.length) {
                artworkBuffer = artwork.buffer;
                const media = await prepareWAMessageMedia(
                  { image: artworkBuffer },
                  { upload: socket.waUploadToServer }
                );
                if (media.imageMessage) header = buildMenuProductHeader(media.imageMessage, botName);
              }
            } catch {}
            const message = generateWAMessageFromContent(botJid, proto.Message.fromObject({
              interactiveMessage: {
                ...(header ? { header } : {}),
                body: { text: firstMessage },
                nativeFlowMessage: { buttons }
              }
            }), { userJid: socket.user?.id || '' });
            await socket.relayMessage(botJid, message.message, { messageId: message.key.id });
          } catch {
            await socket.sendMessage(botJid, artworkBuffer?.length
              ? { image: artworkBuffer, caption: firstMessage }
              : { text: firstMessage });
          }
        }
      } catch (error) {}

      hasSentStartMessage = true;
    }
  }
}

export default connectionHandler;
