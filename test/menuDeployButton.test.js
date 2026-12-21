import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMenuButtons, buildMenuProductHeader, MENU_DEPLOY_URL, MENU_LINKS, MENU_LINK_BUTTONS, renderAllCategorizedMenu, renderCategoryMenu, renderMainMenu } from '../Guru Tech/lib/menuNavigation.js';

test('main menu removes GitHub and channel links but keeps its deploy CTA', () => {
  const buttons = buildMenuButtons({ mainMenu: true });
  assert.equal(buttons.length, 1);
  const [deploy] = buttons;
  assert.equal(deploy.name, 'cta_url');
  assert.deepEqual(JSON.parse(deploy.buttonParamsJson), {
    display_text: 'Tap here to deploy',
    url: 'https://cheap.bothosting.gurutech.top',
    merchant_url: 'https://cheap.bothosting.gurutech.top'
  });
  assert.equal(MENU_DEPLOY_URL, 'https://cheap.bothosting.gurutech.top');
});

test('category menu keeps only its existing Main menu control', () => {
  const buttons = buildMenuButtons({ prefix: '*' });
  assert.equal(buttons.length, 1);
  assert.equal(buttons[0].name, 'quick_reply');
  assert.deepEqual(JSON.parse(buttons[0].buttonParamsJson), {
    display_text: '🏠 Main menu',
    id: '*menu'
  });
});

test('general link buttons omit GitHub and WhatsApp Channel outside Connected messages', () => {
  assert.equal(MENU_LINK_BUTTONS.length, 1);
  assert.deepEqual(MENU_LINK_BUTTONS.map((button) => JSON.parse(button.buttonParamsJson).display_text), [
    'Official Website'
  ]);
  assert.ok(MENU_LINK_BUTTONS.every((button) => !/github\.com|whatsapp\.com\/channel/i.test(button.buttonParamsJson)));
  assert.equal(Object.hasOwn(MENU_LINKS, 'channel'), false);
  assert.equal(Object.hasOwn(MENU_LINKS, 'repository'), false);
});

test('main menu image product card opens the configured official website', () => {
  const imageMessage = { jpegThumbnail: Buffer.from('menu-image') };
  const header = buildMenuProductHeader(imageMessage, '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰');

  assert.equal(header.hasMediaAttachment, true);
  assert.equal(header.productMessage.product.productImage, imageMessage);
  assert.equal(header.productMessage.product.title, '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰');
  assert.equal(header.productMessage.product.description, 'Open the official 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 website');
  assert.equal(header.productMessage.product.url, 'https://official.gurutechlab.co.ke');
  assert.equal(header.productMessage.product.url, MENU_LINKS.website);
});

test('main menu header uses the screenshot-style metadata box with embedded RAM details', () => {
  const text = renderMainMenu({ m: { pushName: 'BEN 10' }, prefix: '.', mode: 'private', host: 'Heroku' }, new Date('2026-12-19T10:03:00Z'), 42);
  assert.match(text, /^╭────────────────────\n│ \*\[ 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 \]\*/);
  assert.match(text, /│ \*User:\* \*BEN 10\*/);
  assert.match(text, /│ \*Owner:\* \*𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖\*/);
  assert.match(text, /│ \*Prefix:\* \*\[ \. \]\*/);
  assert.match(text, /│ \*Platform:\* \*Heroku\*/);
  assert.match(text, /│ \*Time:\* \*1:03 PM\*/);
  assert.match(text, /│ \*Timezone:\* \*Africa\/Nairobi \(EAT, UTC\+3\)\*/);
  assert.match(text, /│ \*RAM:\* \*[█░]+ [\d.]+%\*/);
  assert.match(text, /│ \*Memory:\* \*[\d.]+ MB \/ [\d.]+ MB\*/);
  assert.match(text, /│ \*Season:\* \*🎄 Merry Christmas\*/);
  assert.match(text, /│ \*Uptime:\* \*\d+d \d+h \d+m\*/);
  assert.match(text, /│ \*Commands:\* \*42\*/);
  assert.match(text, /│ \*Mode:\* \*Private\*/);
  assert.match(text, /│ \*Version:\* \*[^\n]+\*/);
  assert.match(text, /╰────────────────────$/);
  assert.doesNotMatch(text, /LINKS|GitHub|WhatsApp Channel|github\.com|whatsapp\.com/i);
  assert.doesNotMatch(text, /DASHBOARD|\.all menu|reply with a number|01 GENERAL|GREETING|ᴅᴀᴛᴇ/i);
});

test('full menu puts commands inside screenshot-style category boxes', () => {
  const text = renderAllCategorizedMenu(
    { m: { pushName: 'BEN 10' }, prefix: '.', mode: 'PUBLIC' },
    [
      { category: { label: 'AI' }, commands: [{ name: 'gpt', description: 'Chat with AI' }, { name: 'gemini' }] },
      { category: { label: 'TOOLS' }, commands: [{ name: 'hash' }] }
    ],
    new Date('2026-12-19T10:03:00Z')
  );
  assert.match(text, /╭────────────────────\n│ \*\[ AI \]\*\n│ \*gpt\*\n│ \*gemini\*\n╰────────────────────/);
  assert.match(text, /╭────────────────────\n│ \*\[ TOOLS \]\*\n│ \*hash\*\n╰────────────────────/);
  assert.match(text, /> \*ᴘᴏᴡᴇʀᴇᴅ ʙʏ\* 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰$/);
  assert.doesNotMatch(text, /Chat with AI|\.all menu|reply with a number|\b01\./i);
  assert.doesNotMatch(text, /WhatsApp Channel|whatsapp\.com/i);
});

test('category menu uses screenshot-style box-and-command rows', () => {
  const text = renderCategoryMenu(
    { label: 'AI', emoji: '🧠' },
    [{ name: 'gpt', description: 'Chat with AI' }],
    '.'
  );

  assert.match(text, /^┏▣ ◈ \*AI MENU\* ◈/);
  assert.match(text, /│➽ \*gpt\*/);
  assert.doesNotMatch(text, /Usage|Chat with AI/);
  assert.match(text, /┗▣$/);
});
