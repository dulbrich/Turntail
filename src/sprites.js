import * as T from 'three';
import { Blocks } from './blocks.js';

export const fur = {
  k: '#281635',
  m: '#5a2439',
  a: '#933337',
  r: '#d54227',
  o: '#fa672b',
  g: '#ff9b41',
  w: '#fff4ce',
  c: '#ffc17a',
  i: '#16132c',
  p: '#ff8170',
  t: '#1cd4ba',
  l: '#89ffdf',
  d: '#18748d',
  b: '#38304a',
  h: '#ffffff',
};
export const face = [
  '..kkk...........kkk..',
  '.kccck.........kccck.',
  '.kwrrck..kkk..kcrrwk.',
  '.kwpmrkgggggggkrmpwk.',
  '.kwmmoooooogoooommwk.',
  '.kcoogoowooowoogoock.',
  '.krogowwrooarwwogork.',
  'kroogrrrrooorrrrgoork',
  'kccgrriiroooriirrgcck',
  'kwwcrahirwwwriharcwwk',
  'kwwcraiiwwwwwiiarcwwk',
  'kwcprraawiiiwaarrpcwk',
  '.kwwwcwwwwmwwwwcwwwk.',
  '..kcwwwcwwwwwwwcwck..',
  '...kkccwwwwwwwcckk...',
  '.....kkkccccckkk.....',
];
const body = [
  '...kkkkkkkkk...',
  '..klllltttttk..',
  '.ktttttttttdk..',
  '..kdddddddkkk..',
  '..kagromcorkk..',
  '.kmkrrwwwrmkkk.',
  '.kbkkacccrakbk.',
  '..kkmaaaaamkk..',
  '...kbbkkkbbk...',
  '...kkk...kkk...',
];
const tail = [
  '..kkk..........',
  '.kwwwk.........',
  'kcwwwck........',
  'kwcccgk........',
  'kgggoogk.......',
  'kroooork.......',
  'krammrrk.......',
  '.kmmmarok......',
  '.kmaaroogkkk...',
  '..kaooogggmrkk.',
  '...kooogammmrok',
  '....kkrammmrrok',
  '......kkarrakk.',
  '........kkkk...',
];
export const starRamp = {
  k: '#b9521f',
  r: '#fc831d',
  o: '#ffb615',
  y: '#ffdc32',
  w: '#fff38a',
  h: '#fffede',
};
export const star = [
  '.......kkk.......',
  '......kwhwk......',
  '......khhwk......',
  '.....kwhywwk.....',
  '....kkhyywwkk....',
  '.kkkwhhyyywwwkkk.',
  'kwhhhhyyyyyywwwok',
  'kwhyyyyyyyyyywook',
  '.koyyyyyyyyyyook.',
  '..koyyyyyyyyook..',
  '...koyyyyyyyok...',
  '...koyyyoyyyok...',
  '...kyyyoroyyok...',
  '..koyyorkroyyok..',
  '..kworrk.krryok..',
  '..krrkk...kkrrk..',
  '...kk.......kk...',
];
const bell = [
  '.....kkk.....',
  '....kwyok....',
  '....kkokk....',
  '...kwwyyok...',
  '..kwhwyyook..',
  '..khwyyyork..',
  '..kwyyyyork..',
  '..kyyyyyork..',
  '.koyyyyyorok.',
  'kwwwwwwwwyyyk',
  'koooooooorrrk',
  '.kkkkyookkkk.',
  '.....kkk.....',
];

// Extruded pixels with a single front surface per run. The edge remains
// visible when leaning around a character in mixed reality.
function mini(rows, colors, size, depth) {
  const b = new Blocks();
  rows.forEach((line, j) => {
    for (let i = 0; i < line.length;) {
      const tile = line[i],
        start = i;
      while (i < line.length && line[i] === tile) i++;
      if (!colors[tile]) continue;
      const x = ((start + i) * 0.5 - rows[0].length * 0.5) * size;
      const y = (rows.length - j - 0.5) * size;
      b.box(x, y, 0, (i - start) * size, size, depth, colors[tile], 0);
    }
  });
  return b.mesh();
}

export function mascot() {
  const node = new T.Group(),
    bodyRoot = new T.Group();
  node.add(bodyRoot);
  const size = 0.0525;
  const faceMesh = mini(face, fur, size, 0.32);
  const eyesShut = mini(
    face.map((s, j) => {
      return j >= 8 && j <= 10 ? s.replace(/[ih]/g, j === 10 ? 'i' : 'a') : s;
    }),
    fur,
    size,
    0.32
  );
  const paws = mini(body, fur, size, 0.255);
  const curl = mini(tail, fur, size, 0.205);
  const scarf = mini(['....kkk', '..kkllt', 'kkltttd', 'ktddddd', 'kkk....'], fur, size, 0.092);
  bodyRoot.add(paws, curl, scarf, faceMesh, eyesShut);
  // In the flat orthographic view Nori is always legible through scenery.
  // In XR the sculpture keeps its own true depth.
  const layers = [curl, scarf, paws, faceMesh, eyesShut];
  function stereo(enabled) {
    layers.forEach((mesh, i) => {
      mesh.material.depthTest = mesh.material.depthWrite = enabled;
      mesh.material.transparent = !enabled;
      mesh.renderOrder = enabled ? 0 : 20 + i;
    });
  }
  stereo(false);
  // Eye highlights, ear tips and tail are keyed off one deterministic clock.
  function animate(game, walking) {
    const t = game.time,
      m = game.motion;
    const air = m?.type === 'jump' ? Math.sin(m.t * Math.PI) : 0;
    const bounce = m?.type === 'bounce' ? Math.sin(m.t * Math.PI) : 0;
    const stride = walking ? Math.abs(Math.sin(t * 14)) : 0;
    const land = Math.sin((Math.PI * game.bump) / 0.24);
    const facing = game.facing;
    bodyRoot.scale.set(
      facing * (1 + 0.09 * land - 0.055 * air),
      1 + 0.012 * Math.sin(4 * t) + 0.08 * air - 0.12 * land,
      1
    );
    bodyRoot.rotation.z = facing * (0.03 * Math.sin(t * 3) - 0.11 * air + stride * 0.065);
    bodyRoot.position.y =
      0.032 + stride * 0.068 + bounce * 0.36 + (game.complete ? 0.13 * Math.abs(Math.sin(t * 6)) : 0);
    const blink = t % 3.65 > 3.46;
    eyesShut.visible = blink;
    faceMesh.visible = !blink;
    for (const head of [faceMesh, eyesShut]) {
      head.position.set(0.04, 0.445 + 0.018 * Math.cos(4 * t) - 0.075 * land, 0.04);
      head.rotation.z = 0.029 * Math.sin(t * 2.43) + 0.06 * air;
    }
    curl.position.set(-0.516, 0.066 + 0.066 * Math.sin(4 * t), -0.112);
    curl.rotation.z = 0.17 * Math.cos(4 * t) + 0.38 * air;
    scarf.position.set(-0.393, 0.252 + 0.051 * Math.cos(t * 7), -0.074);
    scarf.rotation.z = -0.14 - 0.19 * Math.sin(t * 7) - 0.4 * air;
  }
  return { node, animate, stereo };
}
export function treasure(type) {
  return type === 'star' ? mini(star, starRamp, 0.043, 0.115) : mini(bell, starRamp, 0.055, 0.13);
}

// Reuse the exact collectible and portrait for the heads-up display.
export function pixelSVG(lines, palette) {
  const width = lines[0].length,
    height = lines.length;
  const paths = {};
  lines.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (color) paths[color] = (paths[color] || '') + 'M' + x + ' ' + y + 'h1v1h-1z';
    }
  });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 ' +
    width +
    ' ' +
    height +
    '" shape-rendering="crispEdges">' +
    Object.entries(paths)
      .map(([fill, d]) => '<path fill="' + fill + '" d="' + d + '"/>')
      .join('') +
    '</svg>'
  );
}
export const portrait = pixelSVG(face, fur);
export const goldStar = pixelSVG(star, starRamp);
export const greyRamp = {
  k: '#b59be3',
  r: '#2b204a',
  o: '#332352',
  y: '#443166',
  w: '#513d7e',
  h: '#6f539e',
};
