import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getCategoryCommands } from '../Guru Tech/lib/menuNavigation.js';

const settingsDir = new URL('../Guru Tech/plugins/Settings/', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, settingsDir), 'utf8');

test('Settings menu exposes the status-specific names, not the retired primary names', async () => {
  const names = new Set((await getCategoryCommands('settings')).map(({ name }) => name));
  assert.ok(names.has('autoviewstatus'));
  assert.ok(names.has('autoreactstatus'));
  assert.ok(!names.has('autolike'));
  assert.ok(!names.has('autoview'));
  assert.ok(!names.has('autoreact'));
});

test('renamed status commands preserve owner access control and existing persisted settings', () => {
  const autoview = read('autoviewstatus.js');
  const autoreact = read('autoreactstatus.js');
  assert.match(autoview, /ownerMiddleware\(context/);
  assert.match(autoview, /getSettings\(\)/);
  assert.match(autoview, /updateSetting\('autoview', newState\)/);
  assert.match(autoreact, /ownerMiddleware\(context/);
  assert.match(autoreact, /getSettings\(\)/);
  assert.match(autoreact, /updateSetting\('autolike', enabled\)/);
  assert.match(autoreact, /Personal and group statuses/);
  assert.match(autoreact, /Channel posts remain OFF/);
});

test('the status-specific command is canonical and help documents its name', () => {
  const handler = fs.readFileSync(new URL('../Guru Tech/handlers/commandHandler.js', import.meta.url), 'utf8');
  const help = fs.readFileSync(new URL('../Guru Tech/plugins/General/help.js', import.meta.url), 'utf8');
  const settings = fs.readFileSync(new URL('../Guru Tech/plugins/Settings/settings.js', import.meta.url), 'utf8');
  const autoAi = fs.readFileSync(new URL('../Guru Tech/features/autoai.js', import.meta.url), 'utf8');
  const index = fs.readFileSync(new URL('../Guru Tech/index.js', import.meta.url), 'utf8');
  assert.match(handler, /autoviewstatus:\s*\[[^\]]*'autoview'/);
  assert.doesNotMatch(handler, /autoreactstatus:\s*\[/);
  assert.doesNotMatch(handler, /^\s*autolike:\s*\[/m);
  assert.match(help, /autoviewstatus:\s*\{[^\n]*\$\{effectivePrefix\}autoviewstatus/);
  assert.match(help, /autoreactstatus:\s*\{[^\n]*\$\{effectivePrefix\}autoreactstatus/);
  assert.match(settings, /\$\{prefix\}autoviewstatus on\/off/);
  assert.match(settings, /\$\{prefix\}autoreactstatus on\/off/);
  assert.match(autoAi, /autoviewstatus on\/off \| autoreactstatus on\/off/);
  assert.match(index, /if \(isNewsletterJid\(remoteJid\)\) continue;/);
  assert.doesNotMatch(index, /newsletterReactMessage/);
});
