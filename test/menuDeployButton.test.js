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

test('main menu header uses the Cypher-style metadata box with no selection prompt', () => {
  const text = renderMainMenu({ m: { pushName: 'BEN 10' }, prefix: '.', mode: 'private', host: 'Heroku' }, new Date('2026-12-19T10:03:00Z'), 42);
  assert.match(text, /^┏▣ ◈ \*🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰\* ◈/);
  assert.match(text, /┃ \*ᴘʀᴇғɪx\* : \[ \. \]/);
  assert.match(text, /┃ \*ʜᴏsᴛ\* : \*Heroku\*/);
  assert.match(text, /┃ \*ᴛɪᴍᴇ\* : \*1:03 PM\*/);
  assert.match(text, /┃ \*ᴛɪᴍᴇᴢᴏɴᴇ\* : \*Africa\/Nairobi \(EAT, UTC\+3\)\*/);
  assert.match(text, /┃ \*ʀᴀᴍ\* : \*[█░]+ [\d.]+%\*/);
  assert.match(text, /┃ \*ᴍᴇᴍᴏʀʏ\* : \*[\d.]+ MB \/ [\d.]+ MB\*/);
  assert.match(text, /┃ \*ᴜᴘᴛɪᴍᴇ\* : \*\d+d \d+h \d+m\*/);
  assert.match(text, /┃ \*ᴘʟᴜɢɪɴs\* : \*42\*/);
  assert.match(text, /┃ \*ᴍᴏᴅᴇ\* : \*Private\*/);
  assert.match(text, /┃ \*ᴠᴇʀsɪᴏɴ\* : \*[^*]+\*/);
  assert.match(text, /┗▣$/);
  assert.doesNotMatch(text, /LINKS|GitHub|WhatsApp Channel|github\.com|whatsapp\.com/i);
  assert.doesNotMatch(text, /DASHBOARD|\.all menu|reply with a number|01 GENERAL|GREETING|ᴅᴀᴛᴇ/i);
});

test('full menu bolds commands under Cypher-style category headings', () => {
  const text = renderAllCategorizedMenu(
    { m: { pushName: 'BEN 10' }, prefix: '.', mode: 'PUBLIC' },
    [
      { category: { label: 'AI' }, commands: [{ name: 'gpt', description: 'Chat with AI' }, { name: 'gemini' }] },
      { category: { label: 'TOOLS' }, commands: [{ name: 'hash' }] }
    ],
    new Date('2026-12-19T10:03:00Z')
  );
  assert.match(text, /┏▣ ◈ \*AI MENU\* ◈\n│➽ \*gpt\*\n│➽ \*gemini\*\n┗▣/);
  assert.match(text, /┏▣ ◈ \*TOOLS MENU\* ◈\n│➽ \*hash\*\n┗▣/);
  assert.match(text, /Powered by 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰/);
  assert.doesNotMatch(text, /Chat with AI|\.all menu|reply with a number|\b01\./i);
  assert.doesNotMatch(text, /WhatsApp Channel|whatsapp\.com/i);
});

test('category menu bolds Cypher-style box-and-arrow command rows', () => {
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
