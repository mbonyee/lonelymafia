import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCategorySelectorButton, buildMenuButtons, buildMenuProductHeader, MENU_DEPLOY_URL, MENU_LINKS, MENU_POWERED_BY, renderCategoryMenu, renderMainMenu } from '../Guru Tech/lib/menuNavigation.js';

test('main menu keeps its category selector and adds one deploy CTA to Guru Host', () => {
  const buttons = buildMenuButtons({ mainMenu: true });
  assert.equal(buttons.length, 2);
  assert.equal(buttons[0].name, 'single_select');

  const deploy = buttons[1];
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

test('main menu image product card opens the configured official website', () => {
  const imageMessage = { jpegThumbnail: Buffer.from('menu-image') };
  const header = buildMenuProductHeader(imageMessage, '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖');

  assert.equal(header.hasMediaAttachment, true);
  assert.equal(header.productMessage.product.productImage, imageMessage);
  assert.equal(header.productMessage.product.title, '𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖');
  assert.equal(header.productMessage.product.description, 'Open the official 𝙇𝙤𝙣𝙚𝙡𝙮𝙢𝙖𝙛𝙞𝙖 website');
  assert.equal(header.productMessage.product.url, 'https://official.gurutechlab.co.ke');
  assert.equal(header.productMessage.product.url, MENU_LINKS.website);
});

test('dashboard omits the category list and keeps the category selector', () => {
  const text = renderMainMenu({ m: { pushName: 'BEN 10' }, prefix: '.' });
  assert.equal(MENU_POWERED_BY, 'Powered by ꧂꧂𝓛𝓸𝓷𝓮𝓵𝔂𝓶𝓪𝓯𝓲𝓪 ꧁');
  assert.match(text, /^┏▣ ◈ \*DASHBOARD\* ◈/);
  assert.match(text, /┃ \*ᴘʀᴇғɪx\* : \[ \. \]/);
  assert.ok(text.includes(MENU_POWERED_BY));
  assert.match(text, /┗▣$/);
  assert.match(text, /\.all menu/);
  assert.doesNotMatch(text, /CATEGORIES|GENERAL|DOWNLOADER|SETTINGS|UTILITY|01 GENERAL|reply 01–15/);

  const selector = JSON.parse(buildCategorySelectorButton().buttonParamsJson);
  const rows = selector.sections[0].rows;
  assert.equal(rows.length, 15);
  assert.equal(rows[0].id, 'lonelymafia:category:general');
});

test('category menu uses the requested box-and-arrow style and retains command help text', () => {
  const text = renderCategoryMenu(
    { label: 'AI', emoji: '🧠' },
    [{ name: 'gpt', description: 'Chat with AI' }],
    '.'
  );

  assert.match(text, /^┏▣ ◈ \*🧠 AI MENU\* ◈/);
  assert.match(text, /│➽ \*\.gpt\*/);
  assert.match(text, /Usage:_ Chat with AI/);
  assert.ok(text.includes(MENU_POWERED_BY));
  assert.match(text, /┗▣$/);
});
