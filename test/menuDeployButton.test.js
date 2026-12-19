import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMenuButtons, buildMenuProductHeader, MENU_DEPLOY_URL, MENU_LINKS, renderAllCategorizedMenu, renderCategoryMenu, renderMainMenu } from '../Guru Tech/lib/menuNavigation.js';

test('main menu has clickable GitHub and channel links and keeps its deploy CTA', () => {
  const buttons = buildMenuButtons({ mainMenu: true });
  assert.equal(buttons.length, 3);
  const [github, channel, deploy] = buttons;
  assert.equal(github.name, 'cta_url');
  assert.deepEqual(JSON.parse(github.buttonParamsJson), {
    display_text: 'GitHub',
    url: 'https://github.com/mbonyee/ultra-guru-md',
    merchant_url: 'https://github.com/mbonyee/ultra-guru-md'
  });
  assert.equal(channel.name, 'cta_url');
  assert.deepEqual(JSON.parse(channel.buttonParamsJson), {
    display_text: 'WhatsApp Channel',
    url: 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X',
    merchant_url: 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X'
  });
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
  const header = buildMenuProductHeader(imageMessage, '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰');

  assert.equal(header.hasMediaAttachment, true);
  assert.equal(header.productMessage.product.productImage, imageMessage);
  assert.equal(header.productMessage.product.title, '🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰');
  assert.equal(header.productMessage.product.description, 'Open the official 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰 website');
  assert.equal(header.productMessage.product.url, 'https://official.gurutechlab.co.ke');
  assert.equal(header.productMessage.product.url, MENU_LINKS.website);
  assert.equal(MENU_LINKS.channel, 'https://whatsapp.com/channel/0029VbACU0r3WHTb8fpxil1X');
});

test('main menu header uses the Cypher-style metadata box with no selection prompt', () => {
  const text = renderMainMenu({ m: { pushName: 'BEN 10' }, prefix: '.', mode: 'private', host: 'Heroku' }, new Date('2026-12-19T10:03:00Z'), 42);
  assert.match(text, /^┏▣ ◈ \*🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰\* ◈/);
  assert.match(text, /┃ \*ᴘʀᴇғɪx\* : \[ \. \]/);
  assert.match(text, /┃ \*ʜᴏsᴛ\* : \*Heroku\*/);
  assert.match(text, /┃ \*ᴘʟᴜɢɪɴs\* : \*42\*/);
  assert.match(text, /┃ \*ᴍᴏᴅᴇ\* : \*Private\*/);
  assert.match(text, /┃ \*ᴠᴇʀsɪᴏɴ\* : \*[^*]+\*/);
  assert.match(text, /┏▣ ◈ \*LINKS\* ◈\n┃ \*GitHub\* : https:\/\/github\.com\/mbonyee\/ultra-guru-md\n┃ \*WhatsApp Channel\* : https:\/\/whatsapp\.com\/channel\/0029VbACU0r3WHTb8fpxil1X\n┗▣$/);
  assert.doesNotMatch(text, /DASHBOARD|\.all menu|reply with a number|01 GENERAL|GREETING|ᴅᴀᴛᴇ/i);
});

test('full menu lists plain commands under Cypher-style category headings', () => {
  const text = renderAllCategorizedMenu(
    { m: { pushName: 'BEN 10' }, prefix: '.', mode: 'PUBLIC' },
    [
      { category: { label: 'AI' }, commands: [{ name: 'gpt', description: 'Chat with AI' }, { name: 'gemini' }] },
      { category: { label: 'TOOLS' }, commands: [{ name: 'hash' }] }
    ],
    new Date('2026-12-19T10:03:00Z')
  );
  assert.match(text, /┏▣ ◈ \*AI MENU\* ◈\n│➽ gpt\n│➽ gemini\n┗▣/);
  assert.match(text, /┏▣ ◈ \*TOOLS MENU\* ◈\n│➽ hash\n┗▣/);
  assert.match(text, /Powered by 🅻🅾🅽🅴🅻🆈🅼🅰🅵🅸🅰/);
  assert.doesNotMatch(text, /Chat with AI|\.all menu|reply with a number|\b01\./i);
});

test('category menu uses plain Cypher-style box-and-arrow command rows', () => {
  const text = renderCategoryMenu(
    { label: 'AI', emoji: '🧠' },
    [{ name: 'gpt', description: 'Chat with AI' }],
    '.'
  );

  assert.match(text, /^┏▣ ◈ \*AI MENU\* ◈/);
  assert.match(text, /│➽ gpt/);
  assert.doesNotMatch(text, /Usage|Chat with AI/);
  assert.match(text, /┗▣$/);
});
