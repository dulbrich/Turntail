import { Blocks } from './blocks.js';
import { random } from './worlds.js';

// The same silhouettes read across seasons, with different ramps for the
// shaded canopy, grass, trailing plants and blossoms.
const themes = {
  sakura: ['#9cdc52', '#f4f77c', '#52ba54', '#299568', '#125763', '#ff95bc', '#fff4da'],
  tide: ['#66e084', '#defb78', '#36bf7f', '#1c9881', '#166579', '#ffe58d', '#ffffff'],
  maple: ['#f2ae46', '#ffe377', '#c45c3c', '#a14548', '#5b3257', '#ffcd3c', '#ffffbb'],
  frost: ['#d4f5ff', '#ffffff', '#85c3f0', '#5486c3', '#393e78', '#8dfbf2', '#ffc1d5'],
  lilac: ['#7bd1b9', '#caffd5', '#54b7b0', '#417e9d', '#303778', '#ffaeef', '#fff397'],
  dusk: ['#67cdaf', '#bcffc4', '#3aa3ae', '#346d94', '#203c68', '#ffa692', '#fff187'],
};
export const leafColors = {
  sakura: ['#9d3668', '#cd4779', '#ec5a86', '#ff779b', '#ff9baa', '#ffc2c8', '#ffe0ce'],
  tide: ['#11606c', '#18927a', '#22b493', '#49d89b', '#7ce690', '#c0f185', '#fff696'],
  maple: ['#8e2949', '#c5343f', '#df4631', '#ff7231', '#ffa338', '#ffcb55', '#fff291'],
  frost: ['#4666ad', '#538aca', '#6db5dd', '#8cd0fc', '#b6e6ff', '#dcf8ff', '#ffffff'],
  lilac: ['#552f82', '#763fa7', '#9255d8', '#ac76f5', '#cc86fb', '#efadff', '#ffe3ff'],
  dusk: ['#473e9f', '#5656c6', '#8477ee', '#a492fa', '#bdc5ff', '#adefff', '#fff9fb'],
};
const bricks = ['#444172', '#544678', '#644e7e', '#886087', '#694f80', '#504676'];
const deep = ['#211f4b', '#2e2957', '#302e5a', '#392f5b', '#352b57', '#453560'];
const choice = (a, r) => a[Math.floor(r() * a.length)];
function stone(b, p, r, g) {
  const { w, d, base: h } = p;
  // Broken basalt courses below the garden. Each course is slightly inset.
  let y = -0.24,
    row = 0;
  while (y > -h + 0.05) {
    const height = Math.min(h + y, 0.29 + r() * 0.28);
    const fraction = -y / h;
    const shrink = Math.max(0, (fraction - 0.38) * 0.58);
    const a = w * (0.95 - shrink),
      c = d * (0.95 - shrink);
    const mid = y - height / 2;
    b.box(0, mid, 0, a - 0.13, height + 0.03, c - 0.13, '#241d46');
    for (let side = 0; side < 4; side++) {
      const front = !(side % 2),
        length = front ? a : c,
        depth = front ? c : a;
      const s = side < 2 ? 1 : -1;
      for (let l = -length / 2; l < length / 2 - 0.03;) {
        const bw = Math.min(length / 2 - l, 0.31 + r() * 0.66);
        const out = depth * 0.5 - 0.084 + r() * 0.085;
        const v = l + bw * 0.5;
        const shade = 1.05 - fraction * 0.36 + ((l + length * 0.5) / length - 0.5) * 0.29;
        let col = choice(fraction < 0.44 ? bricks : deep, r);
        if (row === 0) col = choice(['#574069', '#915685', '#a6617c', '#624165'], r);
        b.box(
          front ? v : out * s,
          mid,
          front ? out * s : v,
          front ? bw - 0.015 : 0.21,
          height - 0.017,
          front ? 0.21 : bw - 0.015,
          col,
          shade
        );
        if (r() > 0.31) {
          const x = v + (r() - 0.55) * bw * 0.6,
            dist = s * (out + 0.109);
          b.box(
            front ? x : dist,
            mid + height * 0.24,
            front ? dist : x,
            front ? bw * 0.23 : 0.02,
            0.073,
            front ? 0.02 : bw * 0.23,
            col,
            shade * 1.43
          );
        }
        l += bw;
      }
    }
    y -= height;
    row++;
  }
  for (let i = 0; i < w * d * 1.15; i++) {
    const x = (r() - 0.5) * w * 0.69,
      z = (r() - 0.5) * d * 0.68;
    const len = r() * 0.79 + 0.23;
    b.box(x, -h - len * 0.5 + 0.17, z, 0.23 + r() * 0.34, len, 0.28 + r() * 0.24, choice(deep, r), 0.86);
    if (r() > 0.62) b.box(x, -h - len * 0.5 - 0.36 - r() * 0.28, z, 0.14, 0.21, 0.16, choice(bricks, r));
  }
  b.box(0, -0.172, 0, w + 0.04, 0.195, d + 0.04, g[3]);
  b.box(0, -0.068, 0, w + 0.094, 0.14, d + 0.094, g[0]);
  const pitch = 0.142;
  for (let side = 0; side < 4; side++) {
    const front = !(side % 2),
      len = front ? w : d,
      depth = front ? d : w,
      s = side < 2 ? 1 : -1;
    const edge = (x, y, dist, width, height, thick, col, shine = 1) => {
      const out = s * (depth / 2 + dist);
      b.box(
        front ? x : out,
        y,
        front ? out : x,
        front ? width : thick,
        height,
        front ? thick : width,
        col,
        shine
      );
    };
    const n = Math.ceil(len / pitch),
      grid = len / n;
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * grid - len / 2;
      let height = 0.14 + Math.floor(r() * 3) * 0.095;
      if (r() < 0.12) height += 0.14;
      edge(x, -height / 2 - 0.05, 0.048, grid + 0.002, height, 0.081, r() < 0.5 ? g[2] : g[3]);
      edge(x, -0.058, 0.09, grid, 0.105 + Math.floor(r() * 2) * 0.065, 0.04, r() < 0.3 ? g[1] : g[0]);
      if (r() < 0.17) {
        const length = 4 + Math.floor(r() * 10);
        for (let v = 0; v < length; v++) {
          const xx = x + Math.sin(v * 0.43) * 0.074;
          edge(xx, -0.26 - v * 0.102, 0.124, 0.058, 0.12, 0.04, g[4]);
          if (r() > 0.32)
            edge(
              xx + ((v % 2) - 0.5) * 0.12,
              -0.3 - v * 0.102,
              0.136,
              0.112,
              0.105,
              0.065,
              choice([g[2], g[3], g[4]], r)
            );
        }
      }
    }
  }
}

function garden(b, p, r, g) {
  const w = p.w,
    d = p.d;
  for (let i = 0; i < w * d * 12; i++) {
    const x = (r() - 0.5) * (w - 0.26),
      z = (r() - 0.5) * (d - 0.12);
    const shadow = (p.decor === 'tree' && x * p.x > 0) || (p.role === 'gate' && z < 0);
    b.top(
      x,
      0.005 + r() * 0.006,
      z,
      0.075 * (1 + Math.floor(3 * r())),
      0.085,
      shadow ? g[2] : choice([g[1], g[0], g[2], g[0]], r)
    );
  }
  for (let j = 0; j < w * d * 6; j++) {
    const x = (r() - 0.5) * (w - 0.1),
      z = (r() - 0.5) * (d - 0.1);
    if (Math.abs(x) < 0.78 && Math.abs(z) < 0.74) continue;
    const h = 0.08 + r() * 0.15;
    b.box(x, h * 0.5, z, 0.06, h, 0.06, g[3]);
    b.box(x + 0.064, h * 0.29, z, 0.065, h * 0.6, 0.06, g[2]);
    if (r() > 0.6) {
      const col = choice([g[5], g[6], '#ffbd32', '#ffa9bf'], r);
      b.box(x, h + 0.03, z, 0.132, 0.085, 0.077, col, 0);
      b.box(x, h + 0.036, z, 0.068, 0.125, 0.126, col, 0);
      b.box(x, h + 0.05, z + 0.04, 0.065, 0.068, 0.066, '#ffe15c', 0);
    }
  }
  if (p.decor !== 'tree' && p.decor !== 'shrine') {
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.17;
      b.box(
        x,
        0.07,
        -d * 0.5 + 0.14 + r() * 0.2,
        0.15 + r() * 0.16,
        0.12 + r() * 0.16,
        0.19,
        choice(bricks, r),
        1.6
      );
    }
  }
}

function blossomTree(b, p, r, colors, lights) {
  const sign = Math.sign(p.x),
    x0 = sign * 0.98,
    z0 = -0.46;
  function branch(a, c, size) {
    const steps = Math.ceil(Math.hypot(...a.map((v, i) => c[i] - v)) / 0.105);
    for (let i = 0; i <= steps; i++) {
      const [x, y, z] = a.map((v, k) => Math.round((v + ((c[k] - v) * i) / steps) * 10) * 0.1);
      const w = size * (1 - (0.26 * i) / steps);
      b.box(x0 + sign * x, y, z0 + z, w, w + 0.046, w, '#532c4e');
      if (r() < 0.71)
        b.box(
          x0 + sign * (x - w * 0.32),
          y,
          z0 + z + w * 0.48,
          w * 0.37,
          w + 0.03,
          0.052,
          choice(['#b9655b', '#834157', '#6c3452'], r)
        );
    }
  }
  branch([0, 0.22, 0], [0.3, 0.84, 0], 0.47);
  branch([0.3, 0.84, 0], [0.19, 1.47, 0], 0.36);
  branch([0.19, 1.4, 0], [0.61, 2.28, 0], 0.29);
  branch([0.25, 0.84, 0], [0.94, 1.28, 0.1], 0.27);
  branch([0.94, 1.28, 0.1], [1.35, 2, 0.23], 0.2);
  branch([0.19, 1.38, 0], [-0.59, 1.72, -0.21], 0.27);
  branch([-0.59, 1.72, -0.21], [-1.04, 2.32, -0.37], 0.16);
  branch([0.27, 1.61, -0.03], [0.01, 2.3, 0.69], 0.22);
  branch([0.1, 0.23, 0], [-0.52, 0.035, 0.2], 0.21);
  branch([0.16, 0.25, 0], [0.58, 0.071, 0.48], 0.23);
  // Rasterize a group of irregular ellipsoids. Skip every interior voxel face.
  const canopy = [
    [0.36, 2.68, 0.1, 1.21, 0.86, 0.88],
    [1.16, 2.32, 0.06, 0.94, 0.59, 0.83],
    [1.64, 1.99, 0.34, 0.65, 0.48, 0.55],
    [0.33, 2.36, 0.68, 0.86, 0.54, 0.56],
    [-0.68, 2.39, -0.21, 0.89, 0.68, 0.76],
    [-1.17, 2.13, -0.12, 0.66, 0.39, 0.61],
    [1.22, 2.8, -0.39, 0.66, 0.47, 0.58],
    [-0.35, 2.3, -0.72, 0.88, 0.64, 0.76],
  ];
  const voxels = new Map(),
    s = 0.147;
  for (let i = -14; i < 17; i++)
    for (let j = 9; j < 26; j++)
      for (let k = -12; k < 11; k++) {
        const x = i * s,
          y = j * s,
          z = k * s;
        let shade = -1;
        for (const [cx, cy, cz, w, h, d] of canopy) {
          const a = (x - cx) / w,
            t = (y - cy) / h,
            u = (z - cz) / d;
          if (a * a + t * t + u * u < 0.98 + 0.28 * (r() - 0.5))
            shade = Math.max(shade, 2.42 + t * 2.56 + u * 0.35 - a * 0.45);
        }
        if (shade < 0) continue;
        const tint = colors[Math.min(6, Math.max(0, Math.floor(shade + r() * 1.82 - 0.35)))];
        voxels.set(i * 10000 + j * 100 + k, [x, y, z, tint]);
      }
  for (const [id, [x, y, z, tint]] of voxels) {
    let mask = 0;
    [-10000 * sign, 10000 * sign, 100, -100, 1, -1].forEach((off, k) => {
      if (!voxels.has(id + off)) mask |= 1 << k;
    });
    if (mask) b.box(x0 + sign * x, y, z0 + z, s, s, s, tint, 1.08, mask);
  }
  for (let i = 0; i < 95; i++) {
    const x = (r() - 0.43) * 3.7;
    const y = 1.85 + r() * 1.16 + 0.38 * Math.cos(x * 2);
    b.box(x0 + sign * x, y, z0 + 0.09 + r() * 0.88, 0.104, 0.09, 0.117, colors[2 + Math.floor(5 * r())]);
  }
  for (let i = 0; i < 27; i++) {
    b.top((r() - 0.5) * p.w, 0.02, (r() - 0.5) * p.d, 0.07, 0.08, choice(colors.slice(3), r));
  }
  lantern(b, x0 + sign * 1.34, 1.24, 0.08, lights, 0.8);
  lantern(b, x0 - sign * 0.68, 1.42, -0.54, lights, 0.77);
}

function lantern(b, x, y, z, lights, s = 1) {
  const part = (dy, w, h, color, sh = 1) => b.box(x, y + dy * s, z, w * s, h * s, w * s, color, sh);
  part(0.4, 0.033, 0.53, '#502446');
  part(0.213, 0.26, 0.06, '#44203f');
  part(0, 0.29, 0.38, '#ff7330', 0);
  part(0, 0.32, 0.26, '#ffb632', 0);
  part(0, 0.328, 0.147, '#ffef89', 0);
  part(-0.224, 0.238, 0.064, '#42203e');
  part(-0.34, 0.045, 0.17, '#f3393e');
  lights.push([x, y, z, s]);
}

function shrine(b, p, lights) {
  const dark = '#312045',
    red = '#cb3246',
    bright = '#ff6334',
    gold = '#ffd050';
  for (let i = 0; i < 3; i++) {
    b.box(0, 0.036 * i + 0.026, 0.25 - i * 0.31, 1.75 - i * 0.12, 0.075, 1.56 - i * 0.15, '#967890');
    b.box(0, 0.036 * i + 0.062, 1.028 - i * 0.385, 1.73 - i * 0.12, 0.024, 0.055, '#f1bc98');
  }
  for (const x of [-0.865, 0.865]) {
    b.box(x, 0.104, 0, 0.49, 0.2, 0.53, '#483456');
    b.box(x, 0.219, 0, 0.41, 0.08, 0.44, '#cb8b80');
    b.box(x, 0.44, 0, 0.345, 0.47, 0.38, dark);
    b.box(x, 1.45, 0, 0.28, 1.72, 0.3, red);
    b.box(x - 0.056, 1.46, 0.151, 0.075, 1.73, 0.038, bright);
    b.box(x, 0.685, 0, 0.35, 0.092, 0.37, gold);
    b.box(x, 2.11, 0, 0.4, 0.19, 0.415, dark);
    b.box(x, 2.23, 0, 0.49, 0.09, 0.46, bright);
    const side = Math.sign(x);
    lantern(b, side * 1.31, 1.47, 0.045, lights, 0.94);
    b.box(side * 1.36, 0.14, -0.64, 0.28, 0.265, 0.41, '#685477');
    b.box(side * 1.25, 0.25, -0.72, 0.29, 0.39, 0.25, '#896387');
  }
  b.box(0, 1.983, 0, 2.95, 0.184, 0.23, red);
  b.box(0, 2.064, 0, 3.1, 0.067, 0.275, bright);
  b.box(0, 2.391, 0, 3.27, 0.215, 0.51, red);
  b.box(0, 2.494, 0, 3.53, 0.098, 0.62, gold);
  b.box(0, 2.64, 0, 3.74, 0.219, 0.77, dark);
  b.box(0, 2.766, 0, 3.36, 0.08, 0.66, '#67507a');
  b.box(0, 2.83, 0, 2.92, 0.078, 0.51, '#9774a1');
  for (const side of [-1, 1]) {
    b.box(side * 1.77, 2.748, 0, 0.48, 0.19, 0.82, dark);
    b.box(side * 1.96, 2.87, 0, 0.208, 0.24, 0.85, dark);
    b.box(side * 1.99, 3.02, 0, 0.18, 0.075, 0.87, '#f99a48');
  }
  b.box(0, 2.217, 0.235, 0.493, 0.61, 0.105, gold);
  b.box(0, 2.215, 0.306, 0.394, 0.522, 0.078, dark);
  b.box(0, 2.21, 0.354, 0.095, 0.277, 0.03, gold, 0);
  b.box(0, 2.21, 0.354, 0.22, 0.106, 0.04, gold, 0);
  for (let i = -6; i <= 6; i++) {
    const y = 1.735 + 0.146 * (i / 6) ** 2;
    b.box(i * 0.116, y, 0.102, 0.126, 0.051, 0.061, '#ffc479');
    if (Math.abs(i) % 2 === 0) b.box(i * 0.116, y - 0.09, 0.102, 0.074, 0.15, 0.045, '#ffefd2');
  }
}

function signpost(b, p) {
  const s = -Math.sign(p.x),
    x = s * 1.11;
  b.box(x, 0.356, -0.39, 0.135, 0.728, 0.15, '#673952');
  b.box(x, 0.645, -0.4, 0.71, 0.36, 0.14, '#753c47');
  b.box(x, 0.666, -0.314, 0.64, 0.279, 0.042, '#d77e46');
  b.box(x, 0.67, -0.285, 0.38, 0.066, 0.03, '#fff1b2');
  for (let i = -2; i <= 2; i++)
    b.box(x + s * (0.19 - Math.abs(i) * 0.056), 0.67 + i * 0.051, -0.28, 0.071, 0.053, 0.035, '#fff1b2');
}

export function makeGarden(level, p) {
  const r = random(level.seed * 603 + p.id * 171);
  const b = new Blocks(),
    g = themes[level.theme],
    lights = [];
  stone(b, p, r, g);
  garden(b, p, r, g);
  const decor = new Blocks();
  if (p.decor === 'tree') {
    blossomTree(decor, p, r, leafColors[level.theme], lights);
    signpost(decor, p);
  }
  if (p.role === 'gate') shrine(decor, p, lights);
  if (p.decor === 'lamp') {
    b.box(-0.66, 0.65, -0.47, 0.107, 1.35, 0.107, '#642f4f');
    b.box(-0.48, 1.28, -0.47, 0.57, 0.135, 0.15, '#9f5c4f');
    lantern(b, -0.3, 0.84, -0.47, lights, 0.67);
  }
  if (p.role === 'bell' || p.role === 'lift') {
    const gold = p.role === 'bell' ? '#ffbd34' : '#70e6eb';
    b.box(0, 0.038, 0, 1.14, 0.083, 1.14, '#372e60');
    b.box(0, 0.089, 0, 0.97, 0.036, 0.97, gold);
    b.box(0, 0.111, 0, 0.8, 0.027, 0.8, '#693b77');
    for (let i = -1; i <= 1; i++) {
      b.box(i * 0.22, -0.655, p.d / 2 + 0.153, 0.152, 0.32, 0.091, gold, 0);
      b.box(i * 0.22, -0.655, -p.d / 2 - 0.153, 0.152, 0.32, 0.091, gold, 0);
    }
  }
  if (p.decor === 'falls') {
    b.box(0.41, 0.021, 0.42, 0.72, 0.03, p.d - 0.64, '#249ccc');
    b.box(0.44, 0.044, 0.63, 0.33, 0.02, p.d - 1.01, '#7fe6ec');
    for (let i = 0; i < 12; i++)
      b.box(
        0.077 + i * 0.064,
        0.03 + r() * 0.036,
        p.d / 2 + 0.09,
        0.074,
        0.087,
        0.23,
        r() > 0.32 ? '#baf9ff' : '#ffffff',
        0
      );
  }
  return { mesh: b.mesh(), decoration: decor.points.length ? decor.mesh() : null, lights };
}
