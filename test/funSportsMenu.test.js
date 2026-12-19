import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCategoryCommands, MENU_CATEGORIES } from '../Guru Tech/lib/menuNavigation.js';
import funCommands from '../Guru Tech/plugins/General/funextras.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requiredSportsCommands = ['fixtures', 'livescore', 'results', 'table'];

 test('fun category includes the new entertainment commands and the existing fact command', () => {
    const fun = MENU_CATEGORIES.find((category) => category.id === 'fun');
    const included = new Set(fun.sources.find((source) => source.folder === 'General')?.include || []);
    const added = funCommands.map((command) => command.name);
    for (const name of [...added, 'fact', 'catfact', 'joke', 'quote', 'roast']) {
        assert.ok(included.has(name), `missing ${name} in FUN menu`);
    }
    assert.ok(added.includes('hack'));
});

test('sports category contains every Sports plugin plus the dedicated sports menu command', () => {
    const sports = MENU_CATEGORIES.find((category) => category.id === 'sports');
    assert.ok(sports, 'main menu has a SPORTS category');
    assert.ok(sports.sources.some((source) => source.folder === 'Sports'));
    const sportsMenuSource = sports.sources.find((source) => source.folder === 'General');
    assert.ok(sportsMenuSource?.include?.includes('sportsmenu'));

    const sportsDir = path.join(root, 'Guru Tech', 'plugins', 'Sports');
    const files = fs.readdirSync(sportsDir).filter((file) => file.endsWith('.js')).map((file) => path.basename(file, '.js'));
    for (const command of requiredSportsCommands) assert.ok(files.includes(command), `missing sports plugin ${command}`);
});

test('menu discovery resolves the added fun commands and every sports plugin', async () => {
    const [fun, sports] = await Promise.all([
        getCategoryCommands('fun'),
        getCategoryCommands('sports')
    ]);
    const funNames = new Set(fun.map((command) => command.name));
    const sportsNames = new Set(sports.map((command) => command.name));
    for (const command of funCommands) assert.ok(funNames.has(command.name), `FUN menu did not discover ${command.name}`);
    for (const command of [...requiredSportsCommands, 'sportsmenu']) assert.ok(sportsNames.has(command), `SPORTS menu did not discover ${command}`);
});

test('fake hack command clearly states that it accesses no account or device', async () => {
    const hack = funCommands.find((command) => command.name === 'hack');
    const sent = [];
    await hack.run({
        client: { sendMessage: async (_chat, message) => sent.push(message) },
        m: { chat: 'test-chat' }
    });
    assert.match(sent[0].text, /Prank only: no account, phone, or device was accessed/);
});
