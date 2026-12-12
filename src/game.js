import { worlds } from './worlds.js';

export const SLANT = 0.39;
export const YAW = (n) => SLANT + (n * Math.PI) / 2;
const wrap = (n) => ((n % 4) + 4) % 4;
export const lerp = (a, b, s) => a + (b - a) * s;
const smooth = (t) => t * t * (3 - 2 * t);
const sign = Math.sign;
export const project = (p, turn) => p.x * Math.cos(YAW(turn)) + p.z * Math.sin(YAW(turn));
export const active = (pad, s) => pad.role !== 'lift' || s.bell;
export function count(state) {
  let n = 0;
  for (let bits = state.stars; bits; bits &= bits - 1) n++;
  return n;
}
export const finished = (level, s) => level.pads[s.pad].role === 'gate' && count(s) === 3;
export const initial = () => ({ pad: 0, turn: 0, stars: 0, bell: false });

// The jump is resolved in screen space. Stereo depth is preserved on the
// curved flight path between the two actual positions in the model.
export function target(level, s, dir) {
  const src = level.pads[s.pad];
  let best = null,
    score = Infinity;
  for (const p of level.pads) {
    if (!active(p, s) || p === src) continue;
    const dx = (project(p, s.turn) - project(src, s.turn)) * dir;
    const dy = p.y - src.y;
    if (dx < 0.82 || dx > 3.6 || Math.abs(dy) > 1.17) continue;
    const cost = dx + Math.abs(dy) * 0.1;
    if (cost < score) {
      best = p;
      score = cost;
    }
  }
  return best;
}

export function step(level, s, key) {
  const dir = key.endsWith('+') ? 1 : -1;
  if (key.startsWith('turn')) return { ...s, turn: wrap(s.turn + dir) };
  const p = target(level, s, dir);
  if (!p) return null;
  return {
    ...s,
    pad: p.id,
    stars: s.stars | (p.role === 'star' ? 1 << p.id : 0),
    bell: s.bell || p.role === 'bell',
  };
}

// Search the current puzzle, including detours, switch states and turn count.
export function solve(level, state) {
  const q = [[state, []]],
    seen = new Set();
  for (let i = 0; i < q.length; i++) {
    const [s, path] = q[i];
    const k = [s.pad, s.turn, s.stars, +s.bell].join('/');
    if (seen.has(k)) continue;
    seen.add(k);
    if (finished(level, s)) return path;
    for (const a of ['jump+', 'jump-', 'turn+', 'turn-']) {
      const next = step(level, s, a);
      if (next) q.push([next, [...path, a]]);
    }
  }
  return null;
}

export class Game {
  constructor(index = 0, emit = () => {}) {
    this.emit = emit;
    this.load(index);
  }
  load(index) {
    this.index = index;
    this.level = worlds[index];
    this.state = initial();
    this.yaw = YAW(0);
    this.facing = this.level.pads[0].x > 0 ? -1 : 1;
    this.time = 0;
    this.walk = 0;
    this.motion = null;
    this.queued = null;
    this.complete = false;
    this.lift = 0;
    this.bump = 0;
    this.hintTime = 0;
    this.aim = 0;
    this.emit('load');
  }
  get here() {
    return this.level.pads[this.state.pad];
  }
  get goal() {
    return count(this.state) === 3;
  }
  get position() {
    const m = this.motion,
      p = this.here;
    const x = p.x + this.walk * Math.cos(this.yaw);
    const z = p.z + this.walk * Math.sin(this.yaw);
    if (m?.type !== 'jump') return { x, y: p.y, z };
    const t = m.t,
      to = m.to,
      k = smooth(t);
    return { x: lerp(x, to.x, k), y: lerp(p.y, to.y, t) + 4 * t * (1 - t) * 1.28, z: lerp(z, to.z, k) };
  }
  request(kind, dir = 0) {
    if (this.complete) return;
    if (this.motion) {
      if (this.motion.t > 0.55) this.queued = { kind, dir };
      return;
    }
    this.hintTime = 0;
    if (kind === 'turn') {
      this.motion = { type: 'turn', dir, from: this.yaw, walk: this.walk, t: 0, duration: 0.53 };
      this.emit('rotate');
      return;
    }
    const d = dir || this.facing;
    const to = target(this.level, this.state, d);
    if (dir) this.facing = dir;
    this.aim = 1.6;
    if (!to) {
      this.motion = { type: 'bounce', t: 0, duration: 0.34 };
      this.emit('miss');
      return;
    }
    this.motion = { type: 'jump', dir: d, to, t: 0, duration: 0.57 };
    this.emit('jump');
  }
  hint() {
    const solution = solve(this.level, this.state);
    this.hintTime = 5;
    this.advice = solution?.[0] ?? 'reset';
    if (this.advice.startsWith('jump')) {
      this.facing = this.advice.endsWith('+') ? 1 : -1;
      this.aim = 5;
    }
    return this.advice;
  }
  update(dt, input = 0) {
    this.time += dt;
    this.hintTime = Math.max(0, this.hintTime - dt);
    this.aim = Math.max(0, this.aim - dt);
    this.bump = Math.max(0, this.bump - dt);
    if (this.state.bell) this.lift = Math.min(1, this.lift + dt * 1.8);
    if (this.complete) return;
    const m = this.motion;
    if (!m) {
      if (input) {
        this.facing = sign(input);
        this.aim = 2;
        const limit = Math.min(this.here.w, this.here.d) * 0.32;
        this.walk = Math.max(-limit, Math.min(limit, this.walk + dt * input * 2.5));
      }
      return;
    }
    m.t = Math.min(1, m.t + dt / m.duration);
    if (m.type === 'turn') {
      const s = smooth(m.t);
      this.yaw = m.from + (m.dir * s * Math.PI) / 2;
      this.walk = m.walk * (1 - s);
    }
    if (m.t < 1) return;
    this.motion = null;
    if (m.type !== 'bounce') {
      const key = m.type + (m.dir > 0 ? '+' : '-');
      const prev = this.state;
      this.state = step(this.level, prev, key);
      this.walk = 0;
      this.yaw = YAW(this.state.turn);
      this.aim = 1.25;
      if (m.type === 'jump') {
        this.bump = 0.24;
        if (prev.stars !== this.state.stars) this.emit('star');
        else if (!prev.bell && this.state.bell) this.emit('bell');
        else this.emit('land');
        if (finished(this.level, this.state)) {
          this.complete = true;
          this.emit('complete');
        } else if (this.here.role === 'gate') this.emit('locked');
      }
    }
    const cmd = this.queued;
    this.queued = null;
    if (cmd) this.request(cmd.kind, cmd.dir);
  }
}
