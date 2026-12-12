// A tiny original music box. All notes are synthesized locally after a gesture.
const song = [
  [0, 7, 12, 16, 19, 14, 12, 7],
  [-3, 4, 9, 12, 16, 12, 9, 4],
  [-5, 2, 7, 11, 14, 9, 7, 2],
  [-7, 0, 5, 9, 12, 9, 7, 5],
  [0, 7, 12, 16, 19, 23, 21, 19],
  [-3, 4, 9, 12, 16, 19, 16, 12],
  [-5, 2, 7, 11, 16, 14, 11, 7],
  [-7, 0, 7, 12, 14, 12, 7, 0],
];
export class MusicBox {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.tick = 0;
    this.index = 0;
  }
  wake() {
    if (!this.enabled || !window.AudioContext) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.volume = this.ctx.createGain();
      this.volume.connect(this.ctx.destination);
      this.volume.gain.value = 0.38;
      this.next = this.ctx.currentTime + 0.09;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.wake();
    if (this.ctx) this.volume.gain.setTargetAtTime(this.enabled ? 0.38 : 0, this.ctx.currentTime, 0.024);
  }
  note(pitch, delay, length, volume, type = 'sine', slide = 0) {
    const c = this.ctx;
    if (!c || !this.enabled) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator(),
      g = c.createGain();
    const freq = 261.6256 * 2 ** (pitch / 12);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(freq * 2 ** (slide / 12), start + length * 0.72);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(volume, start + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(g);
    g.connect(this.volume);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }
  score() {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.next < now) this.next = now + 0.03;
    if (this.next > now + 0.21) return;
    const i = this.tick++,
      bar = Math.floor(i / 8) % 8,
      beat = i % 8;
    const delay = this.next - now,
      k = [2, 7, 0, 5, 3, 9][this.index],
      p = song[bar][beat] + k;
    if (beat === 0) this.note(p - 12, delay, 2.84, 0.23, 'sine');
    if (!beat || beat % 2 === 0 || i % 5 !== 0) {
      this.note(p, delay, 1.6, beat === 0 ? 0.109 : 0.081, 'sine');
      this.note(p + 12, delay, 0.52, 0.013, 'triangle');
    }
    if (beat === 3 || beat === 6) this.note(p + 12, delay + 0.132, 0.84, 0.047);
    this.next += 0.31 + (beat % 2 ? -0.026 : 0.026);
  }
  play(kind, n) {
    if (kind === 'jump') this.note(4, 0, 0.24, 0.18, 'triangle', 13);
    if (kind === 'land') this.note(-3, 0, 0.148, 0.17, 'sine', -6);
    if (kind === 'miss') this.note(0, 0, 0.23, 0.15, 'triangle', -6);
    if (kind === 'rotate') [-5, 2, 7, 12].forEach((p, i) => this.note(p, i * 0.056, 0.53, 0.09));
    if (kind === 'star')
      [7, 12, 16].forEach((p, i) => this.note(p + n * 2, i * 0.062, 0.84, 0.2, 'triangle'));
    if (kind === 'bell') [0, 7, 12, 19].forEach((p, i) => this.note(p, i * 0.09, 1.4, 0.22));
    if (kind === 'complete')
      [0, 4, 7, 12, 16, 19, 24].forEach((p, i) => this.note(p, i * 0.093, 1.63, 0.22, 'triangle'));
    if (kind === 'hint') this.note(14, 0, 0.35, 0.14);
  }
}
