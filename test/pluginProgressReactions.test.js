import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { promisify } from 'node:util';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pluginPaths = {
  play: 'Guru Tech/plugins/Downloader/play.js',
  movie: 'Guru Tech/plugins/Search/movie.js',
  lyrics: 'Guru Tech/plugins/Search/lyrics.js',
  imagine: 'Guru Tech/plugins/AI/imagine.js',
  sora: 'Guru Tech/plugins/AI/sora.js',
  aio: 'Guru Tech/plugins/Downloader/aio.js',
  tomp3: 'Guru Tech/plugins/Tools/tomp3.js',
  tomp4: 'Guru Tech/plugins/Editing/tomp4.js'
};

function loadPlugin(name, overrides = {}) {
  const source = fs.readFileSync(path.join(root, pluginPaths[name]), 'utf8')
    .replace(/^import .*;\s*$/gm, '')
    .replace('export default', 'module.exports =')
    .replace('createRequire(import.meta.url)', "createRequire('file:///mock/plugin.js')");
  const dependencies = {
    sendInteractive: async (client, m, text) => client.sendMessage(m.chat, { text }),
    resolveYoutubeAudio: async () => ({ link: 'https://media.example.test/audio' }),
    mediaBuffer: async () => Buffer.from('mock-media'),
    axios: { get: async () => ({ data: { Title: 'Mock Movie', Poster: 'https://image.example.test/poster.jpg' } }) },
    fetch: async () => ({
      ok: true,
      status: 200,
      json: async () => ({ status: true, result: { title: 'Mock Song', lyrics: { plain_lyrics: 'mock lyrics' } } }),
      arrayBuffer: async () => Buffer.from('mock-image')
    }),
    generateWAMessageFromContent: () => ({ key: { id: 'outgoing-id' }, message: { interactiveMessage: {} } }),
    pickDownload: () => 'https://media.example.test/video.mp4',
    verifyLink: async () => true,
    fs: Object.assign(Object.create(fs), { existsSync: () => true }),
    path,
    os: { tmpdir: () => os.tmpdir() },
    exec: () => {},
    execSync: () => '/mock/ffmpeg',
    execFile: (_bin, args, _options, callback) => {
      try { fs.writeFileSync(args.at(-1), Buffer.from('mock-mp4')); callback(null, '', ''); }
      catch (error) { callback(error); }
    },
    promisify,
    createRequire: () => () => ({ path: '/mock/ffmpeg' }),
    sharp: async () => ({ metadata: async () => ({ pages: 1, width: 64, height: 64 }) }),
    downloadContentFromMessage: async function* () { yield Buffer.from('mock-media'); },
    findSoundStickerAudio: () => null,
    console: { error() {}, log() {}, warn() {} },
    Buffer,
    AbortSignal,
    setTimeout,
    clearTimeout,
    Math,
    encodeURIComponent,
    module: { exports: {} }
  };
  Object.assign(dependencies, overrides);
  vm.runInNewContext(source, dependencies, { filename: pluginPaths[name] });
  return dependencies.module.exports;
}

function makeClient({ failMedia = false, failRelay = false, failOutput = false } = {}) {
  const events = [];
  const client = {
    events,
    async sendMessage(chat, content) {
      if (content?.react) events.push(`react:${content.react.text}`);
      else if (content?.audio || content?.video || content?.image) {
        events.push('media');
        if (failMedia) throw new Error('mock media send failed');
      } else {
        events.push('message');
        if (failOutput) throw new Error('mock fallback send failed');
      }
      return { key: { id: `sent-${events.length}`, remoteJid: chat } };
    },
    async sendPresenceUpdate() {},
    async relayMessage() {
      events.push('relay');
      if (failRelay) throw new Error('mock relay failed');
    }
  };
  return client;
}

function context(client, name, { valid = false } = {}) {
  const m = {
    chat: 'test@s.whatsapp.net',
    sender: 'user@s.whatsapp.net',
    body: valid ? `.${name} mock prompt` : `.${name}`,
    reactKey: { id: 'incoming-id', remoteJid: 'test@s.whatsapp.net' }
  };
  if (valid && name === 'tomp3') m.quoted = {
    mtype: 'audioMessage', mimetype: 'audio/mpeg', msg: { url: 'mock-audio' },
    download: async () => Buffer.from('mock-audio')
  };
  if (valid && name === 'tomp4') m.quoted = {
    mtype: 'stickerMessage', mimetype: 'image/webp', msg: { stickerMessage: {} },
    download: async () => Buffer.from('mock-webp')
  };
  return {
    client,
    m,
    text: valid ? (name === 'aio' ? 'https://source.example.test/watch/1' : 'mock query') : '',
    prefix: '.'
  };
}

const names = Object.keys(pluginPaths);

test('validation failures react ❌ without starting ⌛ work', async (t) => {
  for (const name of names) {
    await t.test(name, async () => {
      const plugin = loadPlugin(name);
      const handler = typeof plugin === 'function' ? plugin : plugin.run;
      const client = makeClient();
      await handler(context(client, name));
      const expected = ['tomp3', 'tomp4'].includes(name) ? ['react:⌛', 'react:❌'] : ['react:❌'];
      assert.deepEqual(client.events.filter((event) => event.startsWith('react:')), expected);
    });
  }
});

test('each handler reacts ✅ only after successful result delivery', async (t) => {
  for (const name of names) {
    await t.test(name, async () => {
      const plugin = loadPlugin(name);
      const handler = typeof plugin === 'function' ? plugin : plugin.run;
      const client = makeClient();
      await handler(context(client, name, { valid: true }));
      const reactions = client.events.filter((event) => event.startsWith('react:'));
      const mediaIndex = client.events.indexOf('media');
      const successIndex = client.events.indexOf('react:✅');
      assert.deepEqual(reactions, ['react:⌛', 'react:✅'], client.events.join(', '));
      if (mediaIndex >= 0) assert.ok(mediaIndex < successIndex, client.events.join(', '));
      else assert.ok(client.events.indexOf('relay') < successIndex, client.events.join(', '));
    });
  }
});

test('API failures transition from ⌛ to ❌ without a success reaction', async (t) => {
  const failures = {
    play: { resolveYoutubeAudio: async () => { throw new Error('mock search failure'); } },
    movie: { axios: { get: async () => { throw new Error('mock API failure'); } } },
    lyrics: { fetch: async () => { throw new Error('mock lyrics API failure'); } },
    imagine: { fetch: async () => ({ ok: false, status: 503 }) },
    sora: { fetch: async () => ({ ok: false, status: 503 }) },
    aio: { fetch: async () => ({ status: 503, json: async () => ({ status: false, error: 'mock downloader API failure' }) }) }
  };
  for (const name of Object.keys(failures)) {
    await t.test(name, async () => {
      const plugin = loadPlugin(name, failures[name]);
      const handler = typeof plugin === 'function' ? plugin : plugin.run;
      const client = makeClient();
      await handler(context(client, name, { valid: true })).catch(() => {});
      assert.deepEqual(client.events.filter((event) => event.startsWith('react:')), ['react:⌛', 'react:❌']);
    });
  }
});

test('output send failures end with ❌ and never a premature ✅', async (t) => {
  for (const name of names) {
    await t.test(name, async () => {
      const plugin = loadPlugin(name);
      const handler = typeof plugin === 'function' ? plugin : plugin.run;
      const client = makeClient({ failMedia: true, failRelay: true, failOutput: !['tomp3', 'tomp4'].includes(name) });
      await handler(context(client, name, { valid: true })).catch(() => {});
      const reactions = client.events.filter((event) => event.startsWith('react:'));
      assert.equal(reactions[0], 'react:⌛');
      assert.equal(reactions.at(-1), 'react:❌');
      assert.equal(reactions.includes('react:✅'), false);
    });
  }
});
