import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { getSettings } from '../../database/config.js';
import { LEAGUES } from '../../lib/sportsApi.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SPORTS_PLUGIN_DIR = path.join(__dirname, '..', 'Sports');
const SPORTS_ALIASES = {
  fixtures: ['fixture', 'upcoming', 'nextmatches'],
  livescore: ['scores', 'score', 'live'],
  results: ['result', 'lastresults'],
  table: ['standings', 'leaguetable']
};
const SPORTS_USAGE = {
  fixtures: '<league>',
  livescore: '<league>',
  results: '<league>',
  table: '<soccer league>'
};

export default {
  name: 'sportsmenu',
  aliases: [],
  description: 'Displays every available sports command and supported league',
  run: async (context) => {
    const { client, m } = context;
    await client.sendMessage(m.chat, { react: { text: '⌛', key: m.reactKey } });

    const settings = await getSettings();
    const effectivePrefix = settings.prefix || '.';
    const commandFiles = fs.readdirSync(SPORTS_PLUGIN_DIR)
      .filter((file) => file.endsWith('.js'))
      .sort((a, b) => a.localeCompare(b));

    let menuText = `╭─❏ 「 SPORTS MENU」\n│ Prefix: ${effectivePrefix}\n│ Commands (${commandFiles.length}):\n`;
    for (const file of commandFiles) {
      const commandName = path.basename(file, '.js');
      const usage = SPORTS_USAGE[commandName] || '';
      const aliases = SPORTS_ALIASES[commandName] || [];
      menuText += `│ *${effectivePrefix}${commandName}${usage ? ` ${usage}` : ''}*\n`;
      if (aliases.length) menuText += `│   Aliases: ${aliases.join(', ')}\n`;
    }

    const leagues = Object.keys(LEAGUES).join(', ');
    menuText += `│\n│ Leagues: ${leagues}\n│ Example: ${effectivePrefix}livescore kpl\n╰───────────────\n> `;

    await client.sendMessage(m.chat, { text: menuText });
    await client.sendMessage(m.chat, { react: { text: '✅', key: m.reactKey } }).catch(() => {});
  }
};
