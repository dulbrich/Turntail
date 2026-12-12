import './style.css';
import * as T from 'three';
import { Game, count, target } from './game.js';
import { worlds } from './worlds.js';
import { Diorama } from './scene.js';
import { sky } from './sky.js';
import { Headset } from './xr.js';
import { MusicBox } from './audio.js';
import themeUrl from './music/noris-sky-garden.mp3?url';
import { Interface } from './interface.js';
import { bindings, readPads, EdgeInput } from './input.js';

const $ = (id) => document.getElementById(id);
const SAVE = 'turntail-1';
function loadSave() {
  let s = {};
  try {
    s = JSON.parse(localStorage.getItem(SAVE)) || {};
  } catch {
    /* Private browsing. */
  }
  const done = Number.isInteger(s.done) ? Math.min(worlds.length, Math.max(0, s.done)) : 0;
  return {
    done,
    sound: s.sound !== false,
    index: Number.isInteger(s.index) ? Math.max(0, Math.min(worlds.length - 1, done, s.index)) : 0,
  };
}
function save(s) {
  try {
    localStorage.setItem(SAVE, JSON.stringify(s));
  } catch {
    /* Progress still lives in memory. */
  }
}
function fail(message) {
  $('reason').textContent = message;
  $('stage').hidden = true;
  $('error').hidden = false;
}

function start() {
  const renderer = new T.WebGLRenderer({
    canvas: $('play'),
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0, 0);
  const progress = loadSave();
  const music = new MusicBox(progress.sound, themeUrl);
  const game = new Game(progress.index);
  const view = new Diorama(game);
  const ui = new Interface(game, action);
  const held = new Set(),
    edges = new EdgeInput();
  let analog = 0,
    frozen = false,
    finishAt = 0,
    toastEnd = 0,
    starting = false;
  const headset = new Headset(renderer, view, () => {
    frozen = false;
    starting = false;
    edges.clear();
    resetKeys();
    resize();
    if (game.complete) ui.finish();
  });
  ui.set({ sound: progress.sound });
  function resize() {
    if (headset.active) return;
    const w = $('stage').clientWidth || innerWidth,
      h = $('stage').clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75, 2240 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    view.resize(w, h);
    sky(game.level, w / h, $('backdrop'));
    ui.resize(w, h);
  }
  function say(message, duration = 2.4, hint = false) {
    ui.set({ message, hint });
    toastEnd = game.time + duration;
  }
  function resetKeys() {
    held.clear();
    ui.fingers.clear();
    ui.set({ down: '', hot: '' });
    analog = 0;
  }
  function load(index) {
    resetKeys();
    frozen = false;
    finishAt = 0;
    ui.close();
    game.load(index);
    music.index = index;
    view.setup(game);
    if (headset.active) headset.refresh();
    else resize();
    progress.index = index;
    save(progress);
    say(game.level.description, 3.2);
  }
  music.index = game.index;
  function resume() {
    ui.close();
    frozen = false;
    if (game.complete && !headset.active) ui.finish();
  }
  function heading() {
    const keys = Number(held.has('right')) - Number(held.has('left'));
    return keys || ui.direction || analog;
  }
  function hint() {
    if (game.motion) return;
    const k = game.hint();
    const advice = {
      'jump+': 'Face right and jump to the marker.',
      'jump-': 'Face left and jump to the marker.',
      'turn+': 'Turn right to line up the next jump.',
      'turn-': 'Turn left to line up the next jump.',
      reset: 'Restart this island from the menu.',
    };
    say(advice[k], 5, true);
    music.play('hint');
  }
  async function launch(mode) {
    if (starting || headset.active) return;
    starting = true;
    resetKeys();
    edges.clear();
    try {
      await headset.begin(mode);
      ui.close();
      frozen = false;
      say(game.level.description, 3.4);
    } catch {
      if (ui.mode !== 'xr') await ui.devices();
      ui.error();
    } finally {
      starting = false;
    }
  }
  function action(id) {
    if (starting) return;
    if (id === 'pause') id = 'menu';
    if (id === 'center') {
      headset.placing = true;
      return;
    }
    if (id === 'sound') {
      music.toggle();
      ui.set({ sound: music.enabled });
      progress.sound = music.enabled;
      save(progress);
      return;
    }
    music.wake();
    if (id === 'ar' || id === 'vr') {
      launch('immersive-' + id);
      return;
    }
    if (id === 'xr') {
      resetKeys();
      ui.devices();
      return;
    }
    if (id === 'restart') {
      load(game.index);
      return;
    }
    if (id.startsWith('level-')) {
      const index = Number(id.slice(6));
      if (index <= progress.done && worlds[index]) load(index);
      return;
    }
    if (game.complete) {
      if (id === 'menu' && headset.active) {
        headset.session.end();
        return;
      }
      if (id === 'continue' || (id === 'jump' && game.time >= finishAt)) {
        load((game.index + 1) % worlds.length);
      }
      return;
    }
    if (id === 'resume' || (ui.mode === 'pause' && id === 'jump')) {
      resume();
      return;
    }
    if (frozen && headset.active) {
      if (id === 'menu') headset.session.end();
      else if (id === 'hint') load(game.index);
      else if (id === 'jump') resume();
      return;
    }
    if (id === 'menu') {
      resetKeys();
      if (headset.active) frozen = true;
      else if (ui.mode) resume();
      else ui.pause(progress.done);
      return;
    }
    if (ui.mode || frozen) return;
    if (id === 'hint') {
      hint();
      return;
    }
    if (id === 'left' || id === 'right') {
      if (!game.motion) {
        game.facing = id === 'left' ? -1 : 1;
        game.aim = 2.25;
        if (!target(game.level, game.state, game.facing))
          say('No landing here. Try turning the garden.', 1.6);
        else say('', 0);
      }
      return;
    }
    if (id === 'turnLeft' || id === 'turnRight') {
      say('', 0);
      game.request('turn', id === 'turnLeft' ? -1 : 1);
    }
    if (id === 'jump') {
      say('', 0);
      game.request('jump', Math.sign(heading()));
    }
  }

  game.emit = (evt) => {
    ui.dirty = true;
    music.play(evt, count(game.state));
    if (evt === 'miss') {
      const back = target(game.level, game.state, -game.facing);
      say(back ? 'Try the other direction or turn the garden.' : 'Turn the garden to line up a jump.');
    }
    if (evt === 'star') {
      view.weather.burst(game.here, 23);
      if (game.goal) say('Gate open! Jump to the shrine.');
    }
    if (evt === 'bell') {
      view.weather.burst(game.here, 30);
      say('The bell raised a stepping stone!');
    }
    if (evt === 'locked') say('Collect all three stars to open the gate.');
    if (evt === 'complete') {
      view.weather.burst(game.here, 105, true);
      finishAt = game.time + 1.07;
      progress.done = Math.max(progress.done, game.index + 1);
      progress.index = Math.min(worlds.length - 1, game.index + 1);
      save(progress);
      say('', 0);
    }
  };

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const act = bindings[e.code];
    if (ui.mode) {
      if (e.code === 'KeyP' && ui.mode === 'pause') resume();
      if (e.code === 'KeyR' && ui.mode === 'pause') action('restart');
      return;
    }
    if (!act) return;
    if (e.code === 'Space' && document.activeElement?.matches('button:focus-visible')) return;
    e.preventDefault();
    if (e.repeat) return;
    held.add(act);
    ui.set({ down: act });
    action(act);
  });
  window.addEventListener('keyup', (e) => {
    const act = bindings[e.code];
    if (act) {
      held.delete(act);
      ui.set({ down: [...held].at(-1) || '' });
    }
  });
  window.addEventListener('blur', resetKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      resetKeys();
      if (!headset.active) music.ctx?.suspend().catch(() => {});
    } else if (music.enabled && music.ctx) music.wake();
  });

  // A swipe rotates. A tap on a reachable stone makes a directed jump.
  let drag = null;
  $('stage').addEventListener('pointerdown', (e) => {
    if (ui.mode || headset.active || e.target.closest('button') || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    music.wake();
  });
  $('stage').addEventListener('pointerup', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) {
      action(dx < 0 ? 'turnLeft' : 'turnRight');
      return;
    }
    if (game.motion || game.complete || ui.mode || Math.abs(dy) > 35) return;
    const bounds = $('stage').getBoundingClientRect();
    const point = new T.Vector2(
      ((e.clientX - bounds.x) / bounds.width) * 2 - 1,
      1 - ((e.clientY - bounds.y) / bounds.height) * 2
    );
    const ray = new T.Raycaster();
    ray.setFromCamera(point, view.camera);
    const hits = ray.intersectObjects(
      view.platforms.map((p) => p.group),
      true
    );
    for (const { object } of hits) {
      const hit = view.platforms.find(
        (p) => object === p.mesh || object === p.decoration || object === p.token?.children[0]
      );
      if (!hit) continue;
      if (hit.p === game.here) {
        action('jump');
        return;
      }
      for (const dir of [-1, 1])
        if (target(game.level, game.state, dir) === hit.p) {
          say('', 0);
          game.request('jump', dir);
          return;
        }
      say('Turn or find a closer stepping stone.');
      return;
    }
  });

  window.addEventListener('resize', resize);
  $('play').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fail('The 3D display was interrupted. Reload to return to your island.');
  });
  resize();
  Promise.all([document.fonts.load('30px "Jersey 10"'), document.fonts.load('15px "Silkscreen"')])
    .then(() => {
      ui.dirty = true;
      headset.signKey = '';
    })
    .catch(() => {});
  let last = 0;
  renderer.setAnimationLoop((now, frame) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    if (starting && !frame) return;
    const pads = readPads(
      headset.active ? headset.session.inputSources : navigator.getGamepads?.() || [],
      headset.active
    );
    analog = pads.move;
    edges.poll(pads, action);
    if (headset.active) headset.step(frame, dt, pads.height);
    if (
      !frozen &&
      !ui.mode &&
      (headset.active ? headset.session.visibilityState !== 'hidden' : !document.hidden)
    ) {
      const move = heading();
      game.update(dt, move);
      view.tick(game, dt, !!move && !game.motion);
      if (game.time >= toastEnd && ui.opts.message) say('', 0);
      if (game.complete && game.time >= finishAt && !headset.active) ui.finish();
    }
    music.score(
      frozen ||
        !!ui.mode ||
        game.complete ||
        (headset.active && headset.session.visibilityState !== 'visible')
    );
    if (headset.active) headset.status(game, ui.opts.message, frozen);
    else ui.draw();
    renderer.render(view.scene, headset.active ? headset.eye : view.camera);
  });
}

try {
  start();
} catch (e) {
  console.error(e);
  fail('Turntail needs WebGL 2. Try a browser with hardware acceleration enabled.');
}
