// Stones are [x, height, z, width, depth, role, decoration, base depth].
// The two horizontal coordinates trade places every quarter turn.
function world(name, theme, description, seed, rows) {
  const pads = rows.map(([x, y, z, w, d, role, decor = '', base = 1.65], id) => ({
    x,
    y,
    z,
    w,
    d,
    role,
    decor,
    base,
    id,
  }));
  return { name, theme, description, seed, pads };
}

export const worlds = [
  world('Blossom Rise', 'sakura', 'Catch three stars to wake the shrine.', 52, [
    [-5.68, 0, 1.05, 3.65, 2.65, 'home', 'tree', 2.45],
    [-2.55, 0.88, 1.68, 1.88, 1.8, 'star', '', 1.42],
    [0.28, 1.83, -1.48, 2.58, 2.32, 'star', 'falls', 3.55],
    [3.26, 2.58, 1.38, 1.88, 1.85, 'star', '', 1.62],
    [6.42, 3.39, -1.14, 3.36, 2.7, 'gate', 'shrine', 2.65],
  ]),
  world('Tideglass Bay', 'tide', 'Look across the water. Even the distant isles can line up.', 13, [
    [5.39, 0, 1.43, 3.4, 2.7, 'home', 'tree', 2.7],
    [1.84, 0.96, 2.53, 2, 2, 'star', '', 1.48],
    [-2.76, 1.8, 2.23, 2.6, 2.4, 'plain', 'falls', 2.55],
    [-5.38, 1.04, -0.28, 2.05, 1.85, 'star', '', 1.54],
    [0.21, 2.79, -2.55, 2.4, 2.14, 'star', 'lamp', 2.82],
    [-4.89, 3.76, -3.66, 3.15, 2.65, 'gate', 'shrine', 2.5],
  ]),
  world('Maple Crossing', 'maple', 'Land on the bell to raise the sunken stone.', 933, [
    [-5.14, 0, -0.24, 3.5, 2.6, 'home', 'tree', 2.65],
    [-2.14, 0.84, 1.31, 1.94, 1.82, 'star', '', 1.5],
    [1.48, 1.77, 2.63, 2.25, 2.35, 'bell', '', 2.1],
    [4.79, 0.93, 1.29, 2.54, 2.1, 'star', 'falls', 2.1],
    [2.47, 2.72, -2.32, 2.31, 2.1, 'lift', '', 2.6],
    [-1.69, 3.63, -2.98, 2, 2, 'star', '', 1.9],
    [1.21, 4.48, -4.95, 3.1, 2.7, 'gate', 'shrine', 1.8],
  ]),
  world('Snowdrift Pass', 'frost', 'Some stars are downhill. Take the long way back.', 824, [
    [5.33, 0.6, -0.83, 3.5, 2.65, 'home', 'tree', 2.6],
    [2.66, 1.54, 2.28, 2, 1.8, 'plain', 'lamp', 1.7],
    [-0.25, 2.48, -0.36, 2.5, 2.45, 'star', 'falls', 3.3],
    [-3.05, 1.6, 3.32, 1.95, 1.85, 'star', '', 1.65],
    [-5.68, 0.69, -0.33, 2.42, 2.1, 'bell', '', 2.2],
    [-4.16, 3.45, -3.11, 2.22, 1.96, 'lift', '', 2],
    [-1.1, 4.32, -4.56, 1.88, 1.8, 'star', '', 2.3],
    [3.19, 4.93, -3.93, 3.25, 2.7, 'gate', 'shrine', 2.2],
  ]),
  world('Wisteria Vale', 'lilac', 'The bell is tucked under the upper trail.', 73, [
    [-4.99, 0.06, 1.18, 3.48, 2.55, 'home', 'tree', 2.1],
    [-1.37, 0.93, 1.35, 2, 2, 'plain', 'lamp', 1.8],
    [2.55, 0.13, 3.1, 2.58, 2.3, 'star', 'falls', 2.35],
    [5.68, 1.18, 0.24, 2.35, 2.12, 'bell', '', 2.2],
    [1.68, 1.94, -1.59, 2.1, 2.13, 'star', '', 1.75],
    [-2.38, 2.93, -2.28, 2.2, 2.15, 'lift', '', 2.75],
    [-5.04, 3.86, -3.81, 2, 1.85, 'star', '', 2.2],
    [1.21, 3.94, -4.62, 1.9, 1.86, 'plain', '', 1.6],
    [5.06, 4.97, -3.99, 3.24, 2.65, 'gate', 'shrine', 2.55],
  ]),
  world('Starlight Summit', 'dusk', 'Bring the last three stars home.', 402, [
    [-5.24, 0, 0.35, 3.57, 2.72, 'home', 'tree', 2.1],
    [-1.91, 0.94, 3.84, 2, 1.83, 'plain', '', 1.55],
    [1.94, 1.7, 4.22, 2.26, 2.24, 'star', '', 2.4],
    [5.29, 0.87, 1.31, 2.5, 2.25, 'bell', '', 2.35],
    [0.85, 2.68, -1.76, 2.45, 2.1, 'lift', '', 2.65],
    [-2.16, 1.77, -2.53, 2.22, 2.16, 'star', 'falls', 2.3],
    [-5.92, 2.7, -3.88, 2, 2, 'plain', 'lamp', 1.85],
    [-1.16, 3.67, -5.01, 1.9, 1.93, 'plain', '', 1.86],
    [3.39, 4.66, -4.55, 1.94, 1.85, 'star', '', 2.25],
    [5.43, 5.49, -1.42, 3.24, 2.7, 'gate', 'shrine', 2.31],
  ]),
];

export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
