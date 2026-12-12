import * as T from 'three';

// A batch stores only position and baked color. A complete island (including
// its ground cover, cliffs and architecture) costs a single opaque draw.
const rgb = new Map();
function color(hex) {
  if (!rgb.has(hex)) rgb.set(hex, new T.Color(hex));
  return rgb.get(hex);
}
const faces = [
  [1, 5, 7, 3, 0.72],
  [4, 0, 2, 6, 0.88],
  [2, 3, 7, 6, 1],
  [4, 5, 1, 0, 0.45],
  [5, 4, 6, 7, 0.81],
  [0, 1, 3, 2, 0.56],
];
export class Blocks {
  constructor() {
    this.points = [];
    this.colors = [];
    this.indices = [];
  }
  // Box coordinates are measured at the center, including on the Y axis.
  box(x, y, z, w, h, d, paint, shade = 1, mask = 63) {
    for (let f = 0; f < 6; f++) {
      if (!(mask & (1 << f))) continue;
      const spec = faces[f],
        n = this.points.length / 3;
      const value = Array.isArray(paint) ? paint[f] : paint;
      const col = color(value);
      const light = shade === 0 ? 1 : spec[4] * shade;
      for (let i = 0; i < 4; i++) {
        const v = spec[i];
        this.points.push(
          x + ((v & 1 ? -1 : 1) * w) / 2,
          y + ((v & 2 ? 1 : -1) * h) / 2,
          z + ((v & 4 ? 1 : -1) * d) / 2
        );
        this.colors.push(col.r * light, col.g * light, col.b * light);
      }
      this.indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  top(x, y, z, w, d, c) {
    this.box(x, y, z, w, 0, d, c, 1, 4);
  }
  mesh(options = {}) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.indices);
    return new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, ...options }));
  }
}

export function dispose(group) {
  const materials = new Set(),
    geometries = new Set();
  group.traverse((child) => {
    if (child.geometry && !child.isSprite) geometries.add(child.geometry);
    if (child.isInstancedMesh) child.dispose();
    if (child.material) materials.add(child.material);
  });
  for (const g of geometries) g.dispose();
  // The glow texture and sprite quad are shared by all six scenes.
  for (const m of materials) m.dispose();
  group.clear();
}

// Low-resolution art is always sampled without interpolation on screen.
export function pixelTexture(canvas) {
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.minFilter = t.magFilter = T.NearestFilter;
  t.generateMipmaps = false;
  return t;
}
