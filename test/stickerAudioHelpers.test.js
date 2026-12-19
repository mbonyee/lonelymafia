import test from 'node:test';
import assert from 'node:assert/strict';
import {
  combineStickerAudioMedia,
  findStickerAudioMedia,
  findSoundStickerAudio,
  parseStickerAudioOptions,
  waveformFromPcm
} from '../Guru Tech/plugins/Group/stickeraudioHelpers.js';

test('audio sticker command parses trim, cut, and no-video options', () => {
  assert.deepEqual(parseStickerAudioOptions('trim 0:05'), {
    startSeconds: 0, durationSeconds: 5, noVideo: false, error: null
  });
  assert.deepEqual(parseStickerAudioOptions('.tas cut 0:03 0:08 no-video'), {
    startSeconds: 3, durationSeconds: 5, noVideo: true, error: null
  });
  assert.deepEqual(parseStickerAudioOptions('trim 00:00:12 no-video'), {
    startSeconds: 0, durationSeconds: 12, noVideo: true, error: null
  });
});

test('audio sticker command reports malformed or reversed time ranges', () => {
  assert.match(parseStickerAudioOptions('trim nope').error, /trim/i);
  assert.match(parseStickerAudioOptions('cut 0:08 0:03').error, /cut/i);
  assert.match(parseStickerAudioOptions('cut 0:60 1:00').error, /cut/i);
});

test('media discovery finds audio embedded in a received sound sticker', () => {
  const audio = { url: 'https://media.example/audio', mediaKey: Buffer.alloc(32) };
  const sticker = { url: 'https://media.example/sticker', mimetype: 'image/webp', audioMessage: audio };
  const found = findStickerAudioMedia({
    mtype: 'audioStickerMessage',
    message: { ephemeralMessage: { message: { stickerMessage: sticker } } }
  });
  assert.equal(found.audio, audio);
  assert.equal(found.image, sticker);
  assert.equal(found.imageType, 'sticker');
  assert.equal(findSoundStickerAudio({ mtype: 'audioStickerMessage', message: { stickerMessage: sticker } }), audio);
  assert.equal(findSoundStickerAudio({ message: { ephemeralMessage: { message: { stickerMessage: sticker } } } }), audio);
});

test('waveform is derived from PCM signal amplitude', () => {
  const pcm = Buffer.alloc(8);
  [0, 8192, 16384, -32768].forEach((sample, index) => pcm.writeInt16LE(sample, index * 2));
  assert.deepEqual([...waveformFromPcm(pcm, 4)], [0, 25, 50, 100]);
  assert.equal(waveformFromPcm(Buffer.alloc(0)).length, 64);
});

test('own audio and quoted image, and own image and quoted audio, are paired independently', () => {
  const ownAudio = { audio: { id: 'own-audio' }, audioType: 'audio' };
  const quotedImage = { image: { id: 'quoted-image' }, imageType: 'image' };
  const pairOne = combineStickerAudioMedia(ownAudio, quotedImage);
  assert.equal(pairOne.audio.id, 'own-audio');
  assert.equal(pairOne.image.id, 'quoted-image');

  const ownImage = { image: { id: 'own-image' }, imageType: 'image' };
  const quotedAudio = { audio: { id: 'quoted-audio' }, audioType: 'audio' };
  const pairTwo = combineStickerAudioMedia(ownImage, quotedAudio);
  assert.equal(pairTwo.audio.id, 'quoted-audio');
  assert.equal(pairTwo.image.id, 'own-image');
});
