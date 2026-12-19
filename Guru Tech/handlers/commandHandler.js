import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const EXTRA_ALIASES = {
  fbdl:       ['fb', 'facebook', 'fbvideo', 'fbdownload', 'facedown'],
  igdl:       ['ig', 'instagram', 'insta', 'igvideo', 'igdownload'],
  tomp3:       ['vid2audio', 'audio', 'videotoaudio', '2audio', 'toaudio'],
  tikdl:      ['tiktok', 'tik', 'tt', 'ttdl', 'tiktokvid'],
  tikaudio:   ['tikmp3', 'tiktokmp3', 'tikmusic'],
  twtdl:      ['twitter', 'tw', 'xdl', 'xvideo', 'tweet', 'twdl', 'x'],
  ytmp3:      ['ytaudio', 'ytmusic', 'youtubemp3', 'ytm3', 'yta'],
  ytmp4:      ['ytvideo', 'youtubevideo', 'ytv', 'ytmp4dl'],
  yt:         ['youtube', 'ytdl', 'ytdown'],
  yts:        ['ytsearch', 'ytsrch', 'yttitle', 'search', 'youtubesearch'],
  play:       ['ply', 'playy', 'pl', 'music'],
  video:      ['vid', 'videodl'],
  alldl:      ['anylink', 'universaldl'],
  igstory:    ['instastory'],
  spotify:    ['spotifydl', 'spoti', 'spt', 'spotifysong'],
  soundcloud: ['scdl', 'sc', 'soundclouddl'],
  pinterest:  ['pinterestimg', 'pindl', 'pint'],
  mediafire:  ['mf', 'mfiredl', 'medfire'],
  gitclone:   ['gclone', 'gitdown', 'clonegit'],
  capcut:     ['cap', 'capcutdl'],
  threads:    ['threadsdl', 'tdl'],
  bilibili:   ['bili', 'bilibilitv', 'bvideo', 'bvdl'],
  snackvideo: ['snack', 'snackvid', 'sck'],
  apk:        ['apkdown', 'apkdl', 'app'],
  shazam:     ['identify', 'songid', 'detectsong', 'whatmusic', 'findmusic', 'fmusic', 'getmusic', 'gmusic'],
  blocklist:  ['listblock', 'lb', 'blockedlist', 'myblocked'],
  sticker:    ['s', 'stk', 'stkr', 'make', 'stik', 'stikpack'],
  toimg:      ['toimage', 'stickertoimg', 'stkimg'],
  antistatusmention: ['antimention'],
  attp:       ['textsticker'],
  promote:    ['makeadmin', 'addadmin', 'promoteuser'],
  demote:     ['unadmin', 'removeadmin', 'deadmin', 'demoteuser'],
  remove:     ['kick', 'removemember', 'removefrom', 'yeet', 'boot', 'k'],
  add:        ['addmember', 'adduser'],
  link:       ['invitelink', 'grouplink', 'gclink', 'invite', 'linkgc', 'linkgroup'],
  revoke:     ['resetlink', 'revokelink', 'newlink', 'reset'],
  tagall:     ['all', 'everyone', 'mention', 'mentionall'],
  tagadmins:  ['admins', 'calladmins', 'mentionadmins', 'tagadminto'],
  warn:       ['warns', 'warnlist'],
  close:      ['mute', 'mutegroup'],
  open:       ['unmute', 'unmutegroup', 'opengroup'],
  fetch:      ['get', 'web', 'curl', 'url', 'http', 'https'],
  ping:       ['p', 'speed', 'latency', 'response', 'pong', 'px'],
  menu:       ['commands', 'list', 'cmds', 'm'],
  start:      ['toxic'],
  help:       ['h', 'info', 'usage'],
  eval:       ['ev', 'evl'],
  shell:      ['sh', 'bash', 'terminal', 'exec'],
  restart:    ['reboot', 'rs', 'redeploy'],
  resetwarn:    ['dwarn', 'dewarn', 'warnreset', 'removewarn', 'rw', 'clearwarn'],
  stickerwm:  ['wm', 'watermark', 'stickermark', 'stickerpack', 'stickername', 'packname'],
  tr:         ['translate', 'tl', 'trans', 'trt'],
  togif:      ['giftomp4'],
  gpt:        ['chatgpt', 'openai', 'ai'],
  gemini:     ['google-ai'],
  groq:       ['groqai'],
  image:      ['img', 'pic', 'searchimage', 'imgsearch'],
  google:     ['gsearch', 'googlesearch'],
  wiki:       ['wikipedia', 'wikisearch', 'wp'],
  lyrics:     ['lyric', 'songlyrics', 'lrc'],
  movie:      ['film', 'imdb', 'movieinfo'],
  github:     ['gh', 'git', 'gitinfo'],
  npm:        ['nodepackage'],
  wallpaper:  ['wallpaperimg', 'bgimage'],
  uptime:     ['up', 'ut', 'servertime', 'runtime', 'botuptime', 'howlong'],
  profile:    ['me', 'myprofile', 'getpp', 'whois'],
  settings:   ['config', 'botconfig', 'botsettings', 'mysettings', 'setting', 'setup', 'bset'],
  ban:        ['blacklist', 'banuser'],
  unban:      ['whitelist', 'unbanuser'],
  broadcast:  ['bc', 'announce'],
  block:      ['blockuser', 'blk', 'die'],
  unblock:    ['unblockuser', 'ublk'],
  joingc:     ['join', 'joingroup'],
  leavegc:    ['leave', 'leavegroup', 'left'],
  del:        ['delete', 'd'],
  screenshot: ['ss', 'ssweb'],
  retrieve:   ['vv', 'xd', 'rvo'],
  checkid:    ['id', 'cekid', 'idch'],
  fullpp:     ['pp', 'setpp', 'setprofile', 'fpp'],
  kill:       ['kickall'],
  botgc:      ['groups', 'listgroup', 'listgroups', 'totalgroup', 'tg', 'lg'],
  darkgpt:    ['wormgpt', 'worm'],
  toghibli:   ['ghibli'],
  clear:      ['wipe'],
  pin:        ['pinmsg', 'unpin'],
  oadmin:     ['admin'],
  prefix:     ['setprefix'],
  getcmd:     ['cmd'],
  telesticker:['ts'],
  autoviewstatus: ['autoview', 'view', 'autostatus', 'statusview'],
  anticall:   ['callpriv', 'nocall', 'callblock'],
  antidelete: ['antidel', 'nodel', 'savedel', 'recoverdelete'],
  antiedit:   ['antied', 'noedit', 'trackedit', 'edittrack'],
  antiviewonce: ['viewonce', 'vo', 'antionce', 'avoice', 'viewonceprotect'],
  autoreactstatus: ['autoreact', 'ar'],
  autolike:   ['autolik', 'statuslike', 'likeall'],
  autoread:   ['autotick', 'automark', 'autoblue', 'readall'],
  autobio:    ['bio', 'setbio', 'updatebio'],
  stealth:    ['ghost', 'invisible', 'stealthmode', 'hideme'],
  multiprefix: ['multipfx', 'multipref', 'allprefix', 'anyprefix'],
  antitag:    ['notag', 'tagprot', 'tagprotect', 'blocktag'],
  antiforeign: ['foreign', 'antifor', 'foreignblock', 'kickforeign'],
  gcpresence: ['gcpres', 'groupstatus', 'grouppresence', 'gcp'],
  chatbotpm:  ['chatbot', 'aipm', 'pmbot', 'dmai'],
  autoai:     ['aireply', 'smartai', 'aimode', 'airespond'],
  presence:   ['setpres', 'onlinestatus', 'setstatus', 'setonline'],
  reaction:   ['setemoji', 'likeemoji', 'statusemoji', 'reactemoji'],
  stats:      ['stat', 'botstats', 'botstat', 'statistics', 'botinfo'],
  messageprivacy: ['msgprivacy'],
  addsudo:    ['addowner'],
  delsudo:    ['delowner'],
  promoteall: ['pall'],
  demoteall:  ['dall'],
  xreact:     ['rch'],
  listonline: ['whoonline', 'onlinemembers', 'activemembers'],
  listactive: ['activelist', 'aet', 'activeusers', 'topactive', 'active'],
  liststicker: ['sl', 'totalsticker', 'stickert', 'stickerlist', 'stickercount'],
  antilinkgc: ['antlinkgc', 'nolinkgc', 'blocklinkgc', 'antigclink'],
  approve: ['approveall'],
  warncount:  ['wc'],
  setwarncount: ['swc', 'setwarn', 'warnlimit'],
  mode:       ['botmode', 'setmode'],
  device:     ['setdevice', 'devicemode', 'platform', 'deviceset', 'setplatform'],
  upx:        ['ghupload', 'uploadmedia'],
  upload:     ['tourl', 'mediaurl', 'geturl', 'fileurl'],
  remini:        ['hd', 'tohd', 'aienhance', 'hdimage', 'enhance', 'upscale'],
  base64:     ['tobase64', 'b64', 'encode64', 'unbase64', 'debase64', 'frombase64', 'decode64', 'b64decode'],
  ngc:          ['newgc', 'groupcreate', 'creategc', 'newgroup', 'creategroup'],
  ginfo:        ['groupinfo', 'gcinfo', 'groupmeta', 'gmetadata', 'gcmeta'],
  wabot:        ['addaibot', 'addwabot', 'gcaibot', 'addwhatsappbot'],
  disappearing: ['disappear', 'disap', 'dsp', 'gvanish', 'timer', 'ephemeral', 'vanish', 'gcvanish'],
  setwelcome:   ['welcomemsg', 'customwelcome', 'setwelcomemsg'],
  setgoodbye:   ['goodbyemsg', 'customgoodbye', 'setgoodbyemsg'],
  blockgc:      ['bangc', 'silencegc', 'mutegc'],
  unblockgc:    ['ungc', 'unbangc', 'unsilencegc'],
  blockedgcs:   ['listblockedgc', 'bannedgcs', 'blockedgroups'],
  trustlink:    ['addtrustedlink', 'allowlink', 'whitelistlink'],
  untrustlink:  ['removetrustedlink', 'disallowlink', 'unwhitelistlink'],
  trustlist:    ['listtrusted', 'trustedlinks', 'allowedlinks'],
  crm:          ['compile', 'tojs', 'getjson'],
  run:          ['resend', 'rerun', 'insp', 'inspect'],
  vupdate:      ['vup', 'selfupdate', 'gitupdate'],
  cloneweb:     ['clone', 'webclone', 'getsource'],
  'crm-snip':   ['crmsnip', 'snip', 'csnip'],
  'crm-cmd':    ['crmcmd', 'tocmd', 'ccmd'],
  addcmd:       ['newcmd', 'savecmd', 'createcmd'],
  delcmd:       ['delcommand', 'rmcmd', 'removecmd'],
  setmention:   ['sm', 'setm'],
  gpp:          ['setgpp','setgrouppp','setgcprofile','gcprofile','changegpp','grouppp','gcpp','groupphoto','setgroupphoto','gcpic','setgcpic','grouppic','setgrouppic'],
  xreport:      ['xrp', 'reportspam', 'interopspam'],
  updatebails:  ['ub', 'updatebaileys', 'reinstall', 'npmi'],
  gcname:       ['changename','changegcname','groupname','editgcname','renamegc','setgcname','gcnm','renamegroup','gname'] };

export const commands = {};
export const aliases = {};
// Commands in these plugin areas can change bot-wide settings, owner access,
// deployment state, or execute privileged operations. Keep them linker-only.
export const linkerOnlyCommands = new Set();

function registerLinkerOnly(commandName, filePath) {
  const category = path.relative(path.join(__dirname, '..', 'plugins'), filePath).split(path.sep)[0]?.toLowerCase();
  if (['owner', 'dev', 'heroku', 'settings'].includes(category)) {
    linkerOnlyCommands.add(commandName);
  }
}

export let totalCommands = 0;

export const commandsReady = (async () => {
  const pluginsPath = path.join(__dirname, '..', 'plugins');

  if (!fs.existsSync(pluginsPath)) {
    console.log('Plugins folder not found');
    return;
  }

  function collectPluginFiles(dir) {
    const files = [];
    for (const file of fs.readdirSync(dir).sort((a, b) => a.localeCompare(b))) {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) files.push(...collectPluginFiles(filePath));
      else if (file.endsWith('.js')) files.push(filePath);
    }
    return files;
  }

  const pluginFiles = collectPluginFiles(pluginsPath);
  const importedPlugins = await Promise.all(pluginFiles.map(async (filePath) => {
    try {
      return { filePath, plugin: await import(pathToFileURL(filePath).href) };
    } catch (error) {
      console.log(`Failed to load plugin ${path.basename(filePath)}:`, error.message);
      return null;
    }
  }));

  for (const entry of importedPlugins) {
    if (!entry) continue;
    const { filePath, plugin } = entry;
    const cmd = plugin.default;

    if (Array.isArray(cmd)) {
      for (const singleCmd of cmd) {
        if (!singleCmd || !singleCmd.name || typeof singleCmd.run !== 'function') continue;
        commands[singleCmd.name] = singleCmd.run;
        registerLinkerOnly(singleCmd.name, filePath);
        totalCommands++;
        const allAliases = [...(singleCmd.aliases || []), ...(singleCmd.alias || []), ...(EXTRA_ALIASES[singleCmd.name] || [])];
        for (const alias of allAliases) if (!aliases[alias]) aliases[alias] = singleCmd.name;
      }
    } else if (typeof cmd === 'function') {
      const commandName = path.basename(filePath, '.js');
      commands[commandName] = cmd;
      registerLinkerOnly(commandName, filePath);
      totalCommands++;
      for (const alias of EXTRA_ALIASES[commandName] || []) if (!aliases[alias]) aliases[alias] = commandName;
    } else if (cmd && cmd.name && typeof cmd.run === 'function') {
      commands[cmd.name] = cmd.run;
      registerLinkerOnly(cmd.name, filePath);
      totalCommands++;
      const allAliases = [...(cmd.aliases || []), ...(cmd.alias || []), ...(EXTRA_ALIASES[cmd.name] || [])];
      for (const alias of allAliases) if (!aliases[alias]) aliases[alias] = cmd.name;
    }
  }
})();
