import * as T from 'three';
import { Blocks } from './blocks.js';
import { random } from './worlds.js';
import { leafColors } from './garden.js';
import { lerp } from './game.js';

export function glowTexture() {
  const n = 64,
    a = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const t = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32;
    a.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - t) ** 2)], i * 4);
  }
  const tex = new T.DataTexture(a, n, n);
  tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
export function glow(texture, color, x, y, z, size, opacity = 0.8) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: texture,
      transparent: true,
      color,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  );
  o.position.set(x, y, z);
  o.scale.setScalar(size);
  o.renderOrder = 2;
  return o;
}
export function waterfall(p) {
  const r = random(8901),
    n = 13,
    b = new Blocks();
  const h = p.base + 1.3;
  for (let i = 0; i < n; i++) {
    const x = i * 0.062 + 0.071,
      d = p.d / 2 + 0.21 + Math.sin(i * 0.5) * 0.055;
    const paint = ['#58d6ec', '#71eaff', '#88f9ff', '#41a3de', '#37a4d6'][Math.floor(r() * 5)];
    const len = h * (0.78 + r() * 0.24);
    b.box(x, -len / 2 + 0.062, d, 0.064, len, 0.14, paint, 0);
    if (i % 3 === 0) b.box(x, -0.19, d + 0.088, 0.061, 0.48, 0.037, '#e7ffff', 0);
  }
  const mesh = b.mesh({ transparent: true, opacity: 0.94, depthWrite: false });
  const c = mesh.geometry.attributes.color,
    a = mesh.geometry.attributes.position;
  const ramp = new Float32Array(a.count * 4);
  for (let j = 0; j < a.count; j++) {
    const top = a.getY(j) > -0.52;
    ramp.set([c.getX(j), c.getY(j) * (top ? 1 : 0.48), c.getZ(j), top ? 0.98 : 0.01], 4 * j);
  }
  mesh.geometry.setAttribute('color', new T.BufferAttribute(ramp, 4));
  mesh.renderOrder = 1;
  return mesh;
}

export function doorway() {
  const b = new Blocks();
  for (let i = 0; i < 13; i++) {
    const y = 0.147 + i * 0.105;
    const w = i < 9 ? 1.26 : 1.26 - 0.055 * (i - 8) ** 1.75;
    b.box(0, y, -0.035, w, 0.107, 0.081, i === 12 ? '#ccffed' : '#51f2eb', 0);
    for (const s of [-1, 1]) b.box((s * w) / 2, y, 0.026, 0.093, 0.106, 0.095, '#e5fff5', 0);
  }
  const m = b.mesh({ transparent: true, opacity: 0.73, depthWrite: false });
  m.renderOrder = 1;
  return m;
}

export function marker() {
  const b = new Blocks();
  for (let i = -2; i <= 2; i++) {
    b.box(i * 0.086, Math.abs(i) * 0.073, 0, 0.096, 0.148, 0.034, '#30204f', 0);
    b.box(i * 0.086, Math.abs(i) * 0.073 + 0.043, 0.025, 0.086, 0.095, 0.032, '#fff7bb', 0);
  }
  const mesh = b.mesh({ depthTest: false, depthWrite: false, transparent: true });
  mesh.renderOrder = 11;
  return mesh;
}

const box = new T.BoxGeometry(1, 1, 1);
export class Weather {
  constructor(level) {
    this.level = level;
    this.r = random(level.seed * 14);
    this.parts = [];
    const r = this.r;
    const tree = level.pads[0],
      s = Math.sign(tree.x);
    const leaf = leafColors[level.theme];
    for (let i = 0; i < 34; i++)
      this.parts.push({
        type: 'leaf',
        x: tree.x + s * (r() * 3 - 0.54),
        z: tree.z + r() * 2.1 - 0.82,
        y: 1.75 + tree.y + r() * 0.88,
        color: leaf[3 + Math.floor(r() * 4)],
        phase: r(),
        speed: 0.087 + r() * 0.15,
        size: 0.033 + r() * 0.066,
      });
    for (let i = 0; i < 91; i++)
      this.parts.push({
        type: 'firefly',
        x: r() * 17 - 8.5,
        y: r() * 8 - 2,
        z: r() * 8 - 4,
        phase: r() * 26,
        speed: r() * 1.9 + 0.45,
        size: 0.019 + r() * 0.045,
        color: r() > 0.45 ? '#fff3ac' : '#ffcbdc',
      });
    for (const p of level.pads) {
      if (p.decor === 'falls')
        for (let i = 0; i < 73; i++)
          this.parts.push({
            type: 'drop',
            x: p.x + 0.056 + r() * 0.81,
            y: p.y,
            z: p.z + p.d / 2 + 0.314 + r() * 0.084,
            len: p.base + 1.72,
            phase: r(),
            speed: 0.65 + r() * 0.64,
            size: 0.034 + r() * 0.036,
            color: r() > 0.6 ? '#e8ffff' : '#96faff',
          });
      if (p.role === 'star' || p.role === 'gate')
        for (let i = 0; i < 12; i++)
          this.parts.push({
            type: 'glint',
            p,
            phase: r(),
            x: p.x + r() * 1.42 - 0.71,
            y: p.y + 0.28 + r() * 0.85,
            z: p.z + r() * 0.76 - 0.38,
            speed: 0.65 + r() * 0.7,
            color: p.role === 'star' ? '#fff8b2' : '#75ffea',
          });
    }
    this.mesh = new T.InstancedMesh(box.clone(), new T.MeshBasicMaterial(), this.parts.length + 145);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.dummy = new T.Object3D();
    this.tint = new T.Color();
    this.fx = [];
  }
  burst(pos, amount, celebrate = false) {
    const r = this.r;
    for (let j = 0; j < amount; j++) {
      const speed = 1.22 + r() * 2.75,
        a = r() * Math.PI * 2;
      this.fx.push({
        x: pos.x,
        y: pos.y + 0.68,
        z: pos.z,
        vx: Math.cos(a) * speed,
        vz: Math.sin(a) * speed,
        vy: r() * (celebrate ? 8 : 4) + 1,
        size: 0.045 + r() * 0.067,
        t: 0,
        life: celebrate ? 1.65 : 0.81,
        color: (celebrate
          ? ['#ff92bd', '#f7ff83', '#ffb84e', '#85ffe4']
          : ['#fffbd6', '#ffe253', '#ffa623'])[j % (celebrate ? 4 : 3)],
      });
    }
  }
  update(game, dt, destination) {
    const t = game.time,
      obj = this.dummy;
    let i = 0;
    const show = (p, x, y, z, w, h, d, a = 0) => {
      if (i >= this.mesh.instanceMatrix.count || w < 0.003) return;
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.set(a * 0.3, a, a * 0.65);
      obj.updateMatrix();
      this.mesh.setMatrixAt(i, obj.matrix);
      this.mesh.setColorAt(i++, this.tint.set(p.color));
    };
    for (const p of this.parts) {
      const k = (p.phase + t * p.speed) % 1;
      if (p.type === 'leaf') {
        const s = p.size * (1 - k * k);
        show(
          p,
          p.x + k * 1.39 + Math.sin(k * 12) * 0.34,
          p.y - 4.61 * k,
          p.z + 0.32 * Math.cos(k * 11),
          s,
          s * 0.32,
          s * 0.75,
          k * 13
        );
      } else if (p.type === 'firefly') {
        const s = p.size * (0.52 + 0.48 * Math.sin(p.phase + p.speed * t));
        show(
          p,
          p.x + Math.sin(p.phase + t * 0.52) * 0.48,
          p.y + Math.sin(t * 0.49 + p.x) * 0.41,
          p.z,
          s,
          s,
          s
        );
      } else if (p.type === 'glint') {
        if (p.p.role === 'star' ? game.state.stars & (1 << p.p.id) : !game.goal) continue;
        const s = 0.062 * Math.sin(k * Math.PI) ** 4;
        show(p, p.x, p.y + 0.46 * k, p.z, s, s * 1.35, s);
      } else {
        let s = p.size * (1 - k ** 4);
        show(
          p,
          p.x + Math.sin(p.phase * 21) * k * k * 0.39,
          p.y - 0.013 - k * p.len,
          p.z + k * k * 0.37,
          s,
          s * (1.1 + 5 * (1 - k)),
          s
        );
      }
    }
    for (let j = this.fx.length - 1; j >= 0; j--) {
      const p = this.fx[j];
      p.t += dt;
      if (p.t > p.life) {
        this.fx.splice(j, 1);
        continue;
      }
      const s = p.size * (1 - (p.t / p.life) ** 2);
      show(
        p,
        p.x + p.t * p.vx,
        p.y + p.vy * p.t - 5 * p.t * p.t,
        p.z + p.vz * p.t,
        s,
        s * 0.64,
        s,
        p.t * 11
      );
    }
    if (destination) {
      const a = game.position,
        b = destination;
      for (let j = 1; j < 10; j++) {
        const k = j / 10,
          s = 0.064 + 0.025 * Math.sin(j * 1.3 - t * 7);
        show(
          { color: '#fff7bc' },
          lerp(a.x, b.x, k),
          lerp(a.y, b.y, k) + 4 * k * (1 - k) * 1.25 + 0.09,
          lerp(a.z, b.z, k),
          s,
          s,
          s
        );
      }
    }
    this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}
