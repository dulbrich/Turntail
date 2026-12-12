import { paintHUD } from './hud.js';
import { portrait, goldStar } from './sprites.js';
import { controls } from './input.js';
import { worlds } from './worlds.js';
import { count } from './game.js';

const $ = (id) => document.getElementById(id);
const button = (act, text, kind = '', disabled = false) =>
  '<button type="button" data-act="' +
  act +
  '" class="' +
  kind +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  text +
  '</button>';
const close = '<button class="close" type="button" data-act="resume" aria-label="Close">×</button>';
const header = (small, big) => '<div class="kicker">' + small + '</div><h1 id="heading">' + big + '</h1>';
const nav = (body) => '<nav class="actions">' + body + '</nav>';
const keys = (items) =>
  '<div class="bindings">' +
  items.map(([k, v]) => '<b>' + k + '</b><span>' + v + '</span>').join('') +
  '</div>';
const howXR = keys([
  ['Left stick', 'Move'],
  ['Right stick', 'Turn / height'],
  ['A or trigger', 'Jump'],
  ['X / Y', 'Hint / recenter'],
  ['B', 'Menu'],
]);

export class Interface {
  constructor(game, dispatch) {
    this.game = game;
    this.dispatch = dispatch;
    this.ui = $('hud');
    this.ctx = this.ui.getContext('2d');
    this.dialog = $('menu');
    this.opts = {
      sound: true,
      touch: matchMedia('(pointer: coarse)').matches,
      hot: '',
      down: '',
      message: '',
    };
    this.mode = '';
    this.dirty = true;
    this.buttons = {};
    this.fingers = new Map();
    for (const [id, label] of Object.entries(controls)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', label);
      b.title = label;
      $('controls').append(b);
      this.buttons[id] = b;
      b.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') this.set({ hot: id });
      });
      b.addEventListener('pointerleave', () => this.set({ hot: '' }));
      b.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        this.fingers.set(e.pointerId, id);
        this.set({ down: id });
        dispatch(id);
      });
      const release = (e) => {
        this.fingers.delete(e.pointerId);
        this.set({ down: [...this.fingers.values()].at(-1) || '' });
      };
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
        b.addEventListener(ev, release);
      b.addEventListener('click', (e) => {
        if (!e.detail && !e.pointerType) dispatch(id);
      });
    }
    this.dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      dispatch('resume');
    });
    $('card').addEventListener('click', (e) => {
      const action = e.target.closest('button')?.dataset.act;
      if (action) dispatch(action);
    });
  }
  set(fields) {
    Object.assign(this.opts, fields);
    this.dirty = true;
  }
  get direction() {
    const held = [...this.fingers.values()];
    return Number(held.includes('right')) - Number(held.includes('left'));
  }
  draw() {
    if (!this.dirty) return;
    this.dirty = false;
    const scale = this.pixelRatio;
    this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const bounds = paintHUD(this.ctx, this.w, this.h, this.game, this.opts);
    for (const { id, x, y, width, height } of bounds) {
      const b = this.buttons[id];
      b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + width + 'px;height:' + height + 'px';
    }
    this.buttons.sound.setAttribute('aria-pressed', String(this.opts.sound));
    this.buttons.sound.title = this.opts.sound ? 'Mute sound (M)' : 'Enable sound (M)';
    $('status').textContent =
      this.game.level.name + ', ' + count(this.game.state) + ' stars. ' + this.opts.message;
  }
  resize(w, h) {
    this.pixelRatio = Math.min(2, devicePixelRatio || 1);
    this.w = w;
    this.h = h;
    this.ui.width = w * this.pixelRatio;
    this.ui.height = h * this.pixelRatio;
    this.dirty = true;
    this.draw();
  }
  show(mode, markup) {
    this.mode = mode;
    this.fingers.clear();
    this.set({ hot: '', down: '' });
    $('card').innerHTML = markup;
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.querySelector('.primary:not(:disabled)')?.focus({ preventScroll: true });
  }
  close() {
    this.mode = '';
    this.dialog.close();
    document.activeElement?.blur();
  }
  pause(done) {
    const game = this.game;
    const levels = worlds
      .map(
        (l, i) =>
          '<button data-act="level-' +
          i +
          '" title="' +
          l.name +
          '" aria-label="' +
          l.name +
          '" ' +
          (i === game.index ? 'aria-current="step" ' : '') +
          (i > done ? 'disabled ' : '') +
          (i < done ? 'class="done"' : '') +
          '>' +
          (i + 1) +
          '</button>'
      )
      .join('');
    this.show(
      'pause',
      close +
        header('Paused', game.level.name) +
        '<p>Guide Nori to all three stars, then jump to the shrine. Turn the garden when a gap is too wide. Bells raise sunken stones.</p>' +
        (this.opts.touch
          ? '<p>Hold an arrow to aim. Tap the up arrow to jump. Use the curved arrows to turn.</p>'
          : keys([
              ['← →  /  A D', 'Move and aim'],
              ['Space', 'Jump'],
              ['Q / E', 'Turn'],
              ['H / R', 'Hint / restart'],
            ])) +
        '<div class="kicker" style="margin-top:18px">Choose island</div><div class="islands">' +
        levels +
        '</div>' +
        nav(button('restart', 'Restart') + button('xr', 'VR / AR') + button('resume', 'Resume', 'primary'))
    );
  }
  finish() {
    const last = this.game.index === worlds.length - 1;
    this.show(
      'finish',
      '<div class="portrait">' +
        portrait +
        '</div>' +
        header(
          last ? '18 stars collected' : this.game.level.name,
          last ? 'Home under the stars' : 'Shrine restored!'
        ) +
        '<div class="stars">' +
        goldStar.repeat(3) +
        '</div><p>' +
        (last
          ? 'All six gates shine again. Nori curls up under the blossoms for a well-earned nap.'
          : 'The next gate leads to ' + worlds[this.game.index + 1].name + '.') +
        '</p>' +
        nav(
          button('restart', 'Replay island') +
            button('continue', last ? 'Play again' : 'Next island', 'primary')
        )
    );
  }
  async devices() {
    const panel = (text, vr, ar) =>
      close +
      header('Meta Quest 3', 'Play on a headset') +
      '<p>Turn a floating garden in a twilight sky or bring it into your room with passthrough.</p>' +
      howXR +
      '<p class="support" id="support">' +
      text +
      '</p>' +
      nav(button('vr', 'Enter VR', 'primary', !vr) + button('ar', 'Enter AR', 'primary', !ar)) +
      nav(button('resume', 'Back to game'));
    this.show('xr', panel('Checking headset support…', false, false));
    const supported = async (mode) => {
      try {
        return !!(await navigator.xr?.isSessionSupported(mode));
      } catch {
        return false;
      }
    };
    const [vr, ar] = await Promise.all([supported('immersive-vr'), supported('immersive-ar')]);
    if (this.mode !== 'xr') return;
    let status = 'Look straight ahead when entering. Use Touch controllers.';
    if (!vr && !ar)
      status = isSecureContext
        ? 'Open this game’s HTTPS link in Meta Quest Browser to enter VR or AR.'
        : 'Headset modes need HTTPS. Open the deployed link in Meta Quest Browser.';
    this.show('xr', panel(status, vr, ar));
  }
  error() {
    if ($('support'))
      $('support').textContent =
        'Couldn’t start the headset. Allow immersive access in Quest Browser and try again.';
  }
}
