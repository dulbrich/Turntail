import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MusicBox, prepareLoop } from '../src/audio.js';

function syntheticBuffer(rate = 1000) {
  const channels = [1, -1].map((sign) =>
    Float32Array.from({ length: 90 * rate }, (_, i) => sign * Math.sin(i * 0.003))
  );
  return {
    numberOfChannels: 2,
    length: channels[0].length,
    sampleRate: rate,
    getChannelData: (i) => channels[i],
  };
}
test('the crossfade ends on the sample immediately before the opening pickup resumes', () => {
  const buffer = syntheticBuffer(44100);
  const { loopStart, loopEnd } = prepareLoop(buffer);
  const last = Math.round(loopEnd * buffer.sampleRate) - 1;
  const first = Math.round(loopStart * buffer.sampleRate);
  for (let i = 0; i < 2; i++) {
    const track = buffer.getChannelData(i);
    assert.equal(track[last], track[first - 1]);
    assert.ok(Math.abs(track[first] - track[last]) < 0.004);
  }
  assert.ok(Math.abs(loopEnd - loopStart - 89.16171) < 1 / buffer.sampleRate);
  assert.throws(() => prepareLoop({ ...buffer, length: 12 }), /Incomplete/);
});

function stubContext() {
  let starts = 0;
  const events = [];
  const gain = () => ({
    connect() {},
    gain: {
      cancelScheduledValues() {},
      setTargetAtTime(...args) {
        events.push(args);
      },
    },
  });
  return {
    events,
    get starts() {
      return starts;
    },
    currentTime: 1,
    state: 'running',
    createGain: gain,
    createBufferSource: () => ({
      connect() {},
      start() {
        starts++;
      },
    }),
    decodeAudioData: async () => syntheticBuffer(),
  };
}
test('one playback source spans level changes and attenuates on cues, menu and mute', async (t) => {
  const ctx = stubContext();
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1])));
  const box = new MusicBox(true, 'theme.mp3');
  box.ctx = ctx;
  box.volume = ctx.createGain();
  box.note = () => {};
  await box.loadTheme();
  assert.equal(box.themeState, 'playing');
  assert.equal(box.theme.loop, true);
  assert.equal(ctx.starts, 1);
  const events = ctx.events;
  const initial = events.at(-1)[0];
  box.index = 5;
  box.score(false);
  box.play('bell', 0);
  assert.ok(events.at(-2)[0] < initial);
  assert.equal(events.at(-1)[0], initial);
  box.score(true);
  assert.ok(events.at(-1)[0] < initial);
  box.score(false);
  assert.equal(events.at(-1)[0], initial);
  box.toggle();
  assert.equal(events.at(-1)[0], 0);
  assert.equal(ctx.starts, 1);
  assert.equal(box.tick, 0);
});
test('a failed music request keeps the music box and effects available', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
  const box = new MusicBox(true, 'missing.mp3');
  box.ctx = stubContext();
  box.next = 1;
  const notes = [];
  box.note = (...args) => notes.push(args);
  await box.loadTheme();
  assert.equal(box.themeState, 'fallback');
  box.score();
  assert.ok(notes.length > 0);
  const before = notes.length;
  box.play('jump', 0);
  assert.equal(notes.length, before + 1);
  assert.equal(box.ctx.starts, 0);
});
