// Convert a live XRInputSource list into semantic actions. The thumbstick is
// axes 2/3 on xr-standard controllers. Triggers are a second way to jump.
function axis(pad, i) {
  const n = pad.axes?.[i] || 0;
  return Math.abs(n) < 0.24 ? 0 : n;
}
function button(pad, i) {
  return !!pad.buttons?.[i]?.pressed;
}
export function readPads(pads, immersive) {
  const state = { move: 0, height: 0, turn: 0, jump: false, menu: false, hint: false, center: false };
  for (const item of pads) {
    const pad = immersive ? item?.gamepad : item;
    if (!pad) continue;
    if (immersive) {
      const x = axis(pad, pad.axes?.length >= 4 ? 2 : 0);
      if (item.handedness === 'left') {
        state.move = x;
        state.hint = button(pad, 4);
        state.center = button(pad, 5);
      } else {
        state.turn = x;
        state.height = -axis(pad, 3);
        state.jump ||= button(pad, 4);
        state.menu = button(pad, 5);
      }
      state.jump ||= button(pad, 0);
    } else if (pad.mapping === 'standard') {
      state.move = axis(pad, 0) || Number(button(pad, 15)) - Number(button(pad, 14));
      state.turn = axis(pad, 2) || Number(button(pad, 5)) - Number(button(pad, 4));
      state.jump = button(pad, 0);
      state.hint = button(pad, 2);
      state.menu = button(pad, 9) || button(pad, 1);
      break;
    }
  }
  return state;
}

export class EdgeInput {
  constructor() {
    this.clear();
  }
  clear() {
    this.last = {};
    this.stick = false;
  }
  poll(state, act) {
    if (Math.abs(state.turn) < 0.3) this.stick = false;
    if (!this.stick && Math.abs(state.turn) > 0.68) {
      this.stick = true;
      act(state.turn < 0 ? 'turnLeft' : 'turnRight');
    }
    for (const k of ['menu', 'center', 'hint', 'jump']) if (state[k] && !this.last[k]) act(k);
    this.last = state;
  }
}

export const bindings = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyQ: 'turnLeft',
  KeyE: 'turnRight',
  Space: 'jump',
  KeyW: 'jump',
  ArrowUp: 'jump',
  KeyH: 'hint',
  KeyM: 'sound',
  KeyR: 'restart',
  Escape: 'menu',
  KeyP: 'menu',
};
export const controls = {
  left: 'Move left',
  right: 'Move right',
  jump: 'Jump',
  turnLeft: 'Rotate left',
  turnRight: 'Rotate right',
  hint: 'Show a hint',
  xr: 'VR and AR modes',
  pause: 'Pause and choose island',
  sound: 'Toggle sound',
};
