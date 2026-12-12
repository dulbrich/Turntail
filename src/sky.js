// Paint in low resolution so the clouds, cliff edges and moon share a pixel grid.
import { random } from './worlds.js';

const palettes = {
  sakura: ['#211947', '#443182', '#8956c0', '#ef87aa', '#ffc998', '#c288ae', '#494187', '#221c51'],
  tide: ['#113269', '#1e68a2', '#4baec4', '#7adccf', '#ffedba', '#6bb2c2', '#365b9b', '#182850'],
  maple: ['#331941', '#843669', '#d55b69', '#ffa365', '#ffe19b', '#c77077', '#683661', '#341d46'],
  frost: ['#141e4b', '#2c518f', '#5982c8', '#abccfa', '#fff2ee', '#9daced', '#44528b', '#1c2250'],
  lilac: ['#23123e', '#4f2779', '#985ace', '#dc91ef', '#ffd4df', '#9e6aba', '#56377b', '#20143b'],
  dusk: ['#0c0f31', '#17285b', '#234d87', '#5e61af', '#ffaaa5', '#655397', '#343273', '#131337'],
};
const hex = (v) => parseInt(v.slice(1), 16);
function mix(a, b, t) {
  let s = '#';
  for (const k of [16, 8, 0])
    s += Math.round(((hex(a) >> k) & 255) * (1 - t) + ((hex(b) >> k) & 255) * t)
      .toString(16)
      .padStart(2, '0');
  return s;
}

export function sky(level, aspect, canvas = document.createElement('canvas')) {
  const W = (canvas.width = Math.round(336 * aspect)),
    H = (canvas.height = 336);
  const c = canvas.getContext('2d'),
    r = random(872 + level.seed),
    p = palettes[level.theme];
  const fill = (x, y, w, h, color) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
  const dot = (x, y, color) => fill(x, y, 1, 1, color);
  const disc = (x, y, n, color) => {
    for (let j = -n; j <= n; j++) {
      const w = Math.round(Math.sqrt(n * n - j * j));
      fill(x - w, y + j, 2 * w + 1, 1, color);
    }
  };
  const glow = (x, y, n, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, n);
    g.addColorStop(0, color + '88');
    g.addColorStop(0.45, color + '32');
    g.addColorStop(1, color + '00');
    fill(x - n, y - n, 2 * n, 2 * n, g);
  };
  const stops = [0, 0.19, 0.35, 0.48, 0.58, 0.68, 0.85, 1];
  for (let i = 1; i < stops.length; i++) {
    const a = Math.round(H * stops[i - 1]),
      b = Math.round(H * stops[i]);
    for (let y = a; y < b; y++) fill(0, y, W, 1, mix(p[i - 1], p[i], (y - a) / (b - a)));
  }
  for (let i = 0; i < W * 0.95; i++) {
    const x = r() * W,
      y = H * r() ** 1.3 * 0.55;
    const col = r() < 0.4 ? '#fffac9' : '#f5e6ff';
    c.globalAlpha = (0.25 + 0.7 * r()) * (1 - y / (H * 0.66));
    dot(x, y, col);
    if (r() < 0.075) {
      c.globalAlpha = 0.75;
      fill(x - 1, y, 3, 1, col);
      fill(x, y - 2, 1, 5, col);
      glow(x, y, 5, col);
    }
  }
  c.globalAlpha = 1;
  const moonX = Math.round(W * (aspect < 1 ? 0.15 : 0.262)),
    moonY = Math.round(H * (aspect < 1 ? 0.245 : 0.208));
  glow(moonX, moonY, 52, '#ffbaac');
  glow(moonX, moonY, 24, '#ffcaad');
  const radius = aspect < 1 ? 10 : 14;
  for (let y = -radius; y <= radius; y++)
    for (let x = -radius; x <= radius; x++) {
      const d = Math.hypot(x, y);
      if (d > radius) continue;
      const full = level.theme === 'maple' || level.theme === 'tide';
      if (full || Math.hypot(x - radius * 0.44, y + radius * 0.39) > radius * 0.88)
        dot(moonX + x, moonY + y, d < radius - 1 ? '#fff4c4' : '#ffd79f');
    }
  glow(W * 0.58, H * 0.57, H * 0.29, p[4]);

  // Each bank is a row of overlapping puffs. Quantize to two-pixel steps
  // at the edges, then paint an illuminated edge with smaller wisps.
  function cloud(x, y, w, h, base, shade, edge, thick = false) {
    const bubbles = [];
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      bubbles.push([
        x + (u - 0.5) * w,
        h * (0.35 + 0.66 * r()) * Math.sin(Math.PI * u),
        w * (0.06 + 0.16 * r()),
      ]);
    }
    for (let i = -w * 0.52; i <= w * 0.52; i += 2) {
      let up = 0;
      for (const [cx, height, s] of bubbles) {
        const q = (i + x - cx) / s;
        if (Math.abs(q) < 1) up = Math.max(up, height * Math.sqrt(1 - q * q));
      }
      if (up < 0.55) continue;
      const top = Math.round(y - up),
        b = Math.round(y) + (thick ? Math.round(up * 0.42) : 0);
      fill(x + i, top, 2, b - top + 1, base);
      const low = Math.floor(up * (0.32 + 0.04 * r() + 0.12 * Math.cos(i * 0.22)));
      if (low > 0) fill(x + i, b - low, 2, low + 1, shade);
      fill(x + i, top, 2, Math.max(1, Math.round(up * 0.14)), edge);
    }
    for (let j = 0; j < 7; j++)
      fill(x + (r() - 0.55) * w, y + (r() - 0.5) * 6, r() * w * 0.18 + 1, 1, r() > 0.7 ? edge : base);
  }

  for (let i = 0; i < 26; i++) {
    const x = r() * W,
      y = H * (0.27 + 0.32 * r());
    const u = (y / H - 0.27) / 0.32;
    c.globalAlpha = 0.22 + 0.38 * u;
    const color = mix(p[3], p[4], u);
    cloud(x, y, 32 + 65 * r(), 1 + 6 * r(), color, color, color);
  }
  for (const [x, y, w, h] of [
    [-0.01, 0.409, 160, 29],
    [0.145, 0.45, 122, 20],
    [0.35, 0.51, 134, 12],
    [0.69, 0.438, 122, 16],
    [0.96, 0.346, 144, 28],
    [0.905, 0.489, 155, 38],
    [0.56, 0.55, 155, 15],
    [0.04, 0.55, 166, 30],
  ]) {
    c.globalAlpha = 0.68;
    cloud(x * W, y * H, w, h, mix(p[3], p[4], 0.3), mix(p[2], p[3], 0.66), mix(p[4], '#fff5df', 0.28));
  }
  c.globalAlpha = 1;

  function pine(x, y, h, col) {
    fill(x, y - h, 1, h, col);
    for (let j = 2; j < h; j += 2) {
      const w = Math.floor((0.13 + r() * 0.2) * j);
      fill(x - w, y - h + j, 2 * w + 1, 2, col);
    }
  }
  function pagoda(x, y, size, col, glints) {
    for (let k = 0; k < size; k++) {
      const w = 7 - k,
        base = y - k * 6;
      fill(x - 3, base - 5, 7, 6, col);
      fill(x - w, base - 5, w * 2 + 1, 2, col);
      fill(x - w, base - 6, 1, 1, col);
      fill(x + w, base - 6, 1, 1, col);
      fill(x - w + 3, base - 6, w * 2 - 5, 2, col);
      if (glints && r() < 0.82) fill(x - 1, base - 3, 1, 2, p[4]);
    }
    fill(x - 2, y - size * 6 - 2, 5, 3, col);
    fill(x, y - size * 6 - 7, 1, 8, col);
  }
  function ridge(t, tall, col, trees) {
    for (let x = 0; x < W; x += 2) {
      const u = x / W,
        a = Math.cos(u * 6.28) * 0.36 + 0.62;
      const h =
        (Math.sin(x * 0.057 + 6 * t) * 0.35 +
          0.67 +
          Math.cos(x * 0.12 + 0.69) * 0.125 +
          Math.cos(x * 0.19 + t) * 0.08) *
        a *
        tall;
      const y = Math.floor(t * H - h - 2 * r());
      fill(x, y, 2, H - y, col);
      if (trees && r() > 0.46) pine(x, y + 1, Math.round(3 + r() * 8), col);
    }
  }
  ridge(0.69, 51, mix(p[5], p[4], 0.38), false);
  ridge(0.77, 68, mix(p[5], p[6], 0.19), true);
  // Off in the haze, tiny silhouettes echo the playable diorama.
  function island(x, y, w, col, shrine) {
    const d = w * 0.78;
    for (let j = -w; j <= w; j += 2) {
      const len = 1 + (0.7 + 0.6 * r()) * d * (1 - Math.abs(j / w));
      fill(x + j, y, 2, len, col);
      if (r() > 0.65) pine(x + j, y, Math.round(3 + 8 * r()), col);
      if (r() > 0.92) fill(x + j, y + len + 4, 2, 2, col);
    }
    if (shrine) pagoda(x + 1, y, 3, col, true);
    for (let j = 0; j < 2; j++) {
      const l = 14 + Math.round(r() * 22);
      for (let i = 0; i < l; i++) {
        c.globalAlpha = 0.64 * (1 - i / l);
        fill(x - w * 0.5 + j * 3, y + i, 2, 1, '#ffe4fa');
      }
      c.globalAlpha = 1;
    }
  }
  if (aspect > 1) {
    island(W * 0.088, H * 0.434, 20, mix(p[2], p[3], 0.26), true);
    island(W * 0.918, H * 0.512, 15, mix(p[2], p[3], 0.23), false);
    island(W * 0.696, H * 0.497, 10, mix(p[2], p[3], 0.46), false);
  }
  for (let j = 0; j < 3; j++) {
    const l = mix(p[6], p[7], j * 0.39);
    for (let x = -30; x < W + 50; x += 55 + Math.floor(42 * r())) {
      const y = H * (0.738 + j * 0.075) + 19 * r();
      cloud(
        x,
        y,
        100 + r() * 110,
        18 + 21 * r(),
        mix(p[5], l, 0.44 + j * 0.24),
        l,
        mix(p[5], p[4], 0.18 - j * 0.087),
        true
      );
    }
    ridge(0.85 + j * 0.084, 38 + j * 21, l, j > 0);
  }
  // Deep foreground on the sides leaves a quiet band behind the controls.
  for (let i = 0; i < 2; i++) {
    for (let t = 0; t < 0.22 * W; t += 2) {
      const x = i ? W - 1 - t : t;
      const y = H * 0.8 + 1.27 * t + Math.sin(x * 0.07) * 8 + 5 * r();
      if (y > H + 35) break;
      fill(x, y, 2, H - y + 1, p[7]);
      if (r() < 0.44) pine(x, y + 3, Math.round(11 + 32 * r()), p[7]);
    }
  }
  return canvas;
}
