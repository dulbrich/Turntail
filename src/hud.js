import { face, fur, star, starRamp, greyRamp } from './sprites.js';
import { count } from './game.js';

const ink = '#211533',
  cream = '#fff2cd',
  light = '#fbf7ff';
const glyphs = {
  T: ['1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100', '0011100'],
  U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
  R: ['1111110', '1111111', '1100011', '1100011', '1111110', '1111100', '1101110', '1100111'],
  N: ['1100011', '1110011', '1111011', '1111111', '1101111', '1100111', '1100011', '1100011'],
  A: ['0011100', '0111110', '1110111', '1100011', '1111111', '1111111', '1100011', '1100011'],
  I: ['1111', '1111', '0110', '0110', '0110', '0110', '1111', '1111'],
  L: ['110000', '110000', '110000', '110000', '110000', '110000', '111111', '111111'],
};
const icons = {
  vr: [
    '..xxxxxxxxx..',
    '.xxxxxxxxxxx.',
    'xx.........xx',
    'xx..x...x..xx',
    'xx.........xx',
    'xx...xxx...xx',
    'xxxxx...xxxxx',
    '.xxx.....xxx.',
  ],
  sound: [
    '.....x.......',
    '....xx...x...',
    '...xxx....x..',
    'xxxxxx..x..x.',
    'xxxxxx...x.x.',
    'xxxxxx...x.x.',
    'xxxxxx...x.x.',
    'xxxxxx..x..x.',
    '...xxx....x..',
    '....xx...x...',
    '.....x.......',
  ],
  mute: [
    '.....x.......',
    '....xx.......',
    '...xxx.......',
    'xxxxxx.x...x.',
    'xxxxxx..x.x..',
    'xxxxxx...x...',
    'xxxxxx..x.x..',
    'xxxxxx.x...x.',
    '...xxx.......',
    '....xx.......',
    '.....x.......',
  ],
  pause: [
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
    'xxx..xxx',
  ],
  turn: [
    '.....xx.............',
    '....xxx.............',
    '...xxxx.............',
    '..xxxxxxxxxxxxx.....',
    '.xxxxxxxxxxxxxxxx...',
    'xxxxxxxxxxxxxxxxxx..',
    '.xxxxxxxxxxxxxxxxxx.',
    '..xxxxx........xxxx.',
    '...xxxx.........xxxx',
    '....xxx.........xxxx',
    '.....xx.........xxxx',
    '...............xxxx.',
    '.............xxxxx..',
    '.........xxxxxxxx...',
    '.........xxxxxx.....',
  ],
  arrow: [
    '....xx....',
    '...xxx....',
    '..xxx.....',
    '.xxxxxxxxx',
    'xxxxxxxxxx',
    '.xxxxxxxxx',
    '..xxx.....',
    '...xxx....',
    '....xx....',
  ],
  jump: [
    '....xx....',
    '...xxxx...',
    '..xxxxxx..',
    '.xxxxxxxx.',
    'xxx.xx.xxx',
    'xx..xx..xx',
    '....xx....',
    '....xx....',
    '....xx....',
  ],
  hint: [
    '...xxx...',
    '.xxxxxxx.',
    '.xx..xxx.',
    'xx..xxxxx',
    'xx.xxxxxx',
    'xxxxxxxxx',
    '.xxxxxxx.',
    '..xxxxx..',
    '..xxxxx..',
    '.........',
    '..xxxxx..',
    '...xxx...',
  ],
  gem: ['..x..', '.xxx.', 'xxxxx', '.xxx.', '..x..'],
  check: ['.......xx', '......xx.', '.....xx..', 'xx..xx...', '.xxxx....', '..xx.....'],
};

export function paintHUD(c, w, h, game, options) {
  const { sound = true, touch = false, hot = '', down = '', message = '', hint = false } = options;
  const small = w < 690,
    low = h < 530;
  const boxes = [];
  c.clearRect(0, 0, w, h);
  const reg = (id, x, y, width, height) =>
    boxes.push({ id, x: Math.round(x), y: Math.round(y), width, height });
  function rect(x, y, width, height, paint) {
    c.fillStyle = paint;
    c.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }
  function art(rows, colors, x, y, size, flip = false) {
    const cw = rows[0].length;
    rows.forEach((line, j) => {
      for (let i = 0; i < line.length; i++) {
        const fill = colors[line[i]];
        if (!fill) continue;
        const start = x + (flip ? cw - 1 - i : i) * size,
          top = y + j * size;
        rect(
          start,
          top,
          Math.round(start + size) - Math.round(start),
          Math.round(top + size) - Math.round(top),
          fill
        );
      }
    });
  }
  function icon(key, x, y, s, color, flip = false) {
    const rows = icons[key];
    art(rows, { x: color }, x - (rows[0].length * s) / 2, y - (rows.length * s) / 2, s, flip);
  }
  function label(str, x, y, size, color = light, style = 'Jersey 10', offset = 2) {
    c.font = size + 'px "' + style + '",monospace';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const yy = Math.round(y + size * 0.035);
    if (offset) {
      c.fillStyle = ink;
      c.fillText(str, Math.round(x), yy + offset);
    }
    c.fillStyle = color;
    c.fillText(str, Math.round(x), yy);
  }
  function cut(x, y, width, height, r, color) {
    rect(x + r, y, width - 2 * r, height, color);
    rect(x, y + r, width, height - 2 * r, color);
    rect(x + r / 2, y + r / 2, width - r, height - r, color);
  }
  function panel(x, y, width, height, active = false, pressed = false) {
    const n = pressed ? 2 : 0;
    cut(x, y + 3, width, height, 8, '#180f2e');
    cut(x, y + n, width, height, 8, ink);
    cut(x + 2, y + 2 + n, width - 4, height - 4, 6, active ? '#ffdda0' : '#9581c6');
    cut(x + 4, y + 4 + n, width - 8, height - 8, 4, active ? '#634788' : '#39295e');
    rect(x + 7, y + 4 + n, width - 14, 3, active ? '#9571b0' : '#55447f');
    rect(x + 7, y + height - 7 + n, width - 14, 3, '#2c1e4e');
  }
  function keycap(id, x, y, width, height) {
    reg(id, x - 4, y - 4, width + 8, height + 8);
    const press = down === id,
      over = hot === id || press;
    const top = y + (press ? 3 : 0);
    cut(x, y + 4, width, height, 5, ink);
    cut(x, top, width, height, 5, ink);
    cut(x + 2, top + 2, width - 4, height - 3, 3, over ? '#e4984c' : '#9990c9');
    cut(x + 2, top + 2, width - 4, height - 7, 3, over ? '#ffe393' : '#f8f1ff');
    return top + height * 0.5 - 1;
  }
  // Hand-lettered, two-tone title.
  const margin = small ? 14 : low ? 15 : Math.min(38, Math.round(w * 0.024));
  const top = small || low ? 16 : Math.min(37, Math.round(h * 0.037));
  const logoScale = small
    ? Math.min(2, Math.floor((w - 264) / 6) / 10)
    : w >= 1560
      ? 3.6
      : w >= 1100
        ? 3
        : w >= 780
          ? 2.5
          : 2;
  const portraitSize = small ? 1.85 : low ? 2 : 3;
  const portraitY = top + (low || small ? 15 : 23) - portraitSize * 8;
  art(face, fur, margin, portraitY, portraitSize);
  const logoX = margin + portraitSize * 21 + 9;
  const logoY = top + (low || small ? 15 : 23) - 4.5 * logoScale;
  if (logoScale >= 1.18) {
    for (let layer = 0; layer < 3; layer++) {
      let pos = logoX;
      [...'TURNTAIL'].forEach((l, idx) => {
        const gl = glyphs[l],
          s = logoScale;
        gl.forEach((line, j) => {
          [...line].forEach((bit, i) => {
            if (bit !== '1') return;
            const x = pos + i * s,
              y = logoY + j * s;
            const shade = idx < 4 ? '#9374ac' : '#a84439',
              paint = idx < 4 ? cream : '#ffa54c';
            if (!layer) rect(x - s * 0.69, y - s * 0.63, 2.52 * s, 3.4 * s, ink);
            if (layer === 1) rect(x, y + s, Math.ceil(s + 0.1), s + 1, shade);
            if (layer === 2)
              rect(
                x,
                y,
                Math.ceil(s + 0.1),
                Math.ceil(s),
                j === 0 ? (idx < 4 ? '#fffdf4' : '#ffda77') : paint
              );
          });
        });
        pos += s * (gl[0].length + 1);
      });
    }
  }
  const mid = Math.round(w * 0.5);
  const y0 = small ? top + 50 : low ? top : top + 4;
  const island = 'ISLAND ' + String(game.index + 1).padStart(2, '0');
  if (!low || !small) {
    label(island, mid, y0 + 4, small || low ? 12 : 15, '#ffd790', 'Silkscreen');
    for (const s of [-1, 1]) {
      const x = mid + s * (small || low ? 59 : 74);
      icon('gem', x, y0 + 4, 1.6, '#ffcd82');
      rect(x + (s < 0 ? -29 : 9), y0 + 3, 20, 2, '#ce96af');
      rect(x + (s < 0 ? -35 : 32), y0 + 3, 3, 2, '#ce96af');
    }
    label(
      game.level.name,
      mid,
      y0 + (low ? 24 : small ? 29 : 36),
      low ? 28 : small ? 33 : 41,
      cream,
      'Jersey 10',
      3
    );
  }
  const starY = y0 + (low ? (small ? 12 : 46) : small ? 58 : 74);
  for (let i = 0; i < 3; i++) {
    const size = small || low ? 1.24 : 1.63;
    const x = mid + (i - 1) * size * 23 - size * 8.5;
    art(star, i < count(game.state) ? starRamp : greyRamp, x, starY - size * 8.5, size);
  }
  const btn = w < 780 || low ? 39 : 50,
    gap = small ? 6 : 10;
  let right = w - margin;
  for (const id of ['pause', 'sound', 'xr']) {
    const width = id === 'xr' ? (w < 780 || low ? 97 : 128) : btn;
    right -= width;
    reg(id, right, top - 2, width, btn + 6);
    panel(right, top, width, btn, hot === id, down === id);
    const y = top + btn / 2 + (down === id ? 2 : 0);
    const ico = id === 'sound' ? (sound ? 'sound' : 'mute') : id === 'xr' ? 'vr' : id;
    icon(ico, right + (id === 'xr' ? width * 0.235 : width * 0.5), y, w < 780 || low ? 1.7 : 2.08, cream);
    if (id === 'xr') label('VR / AR', right + width * 0.664, y, w < 780 || low ? 19 : 25, cream);
    right -= gap;
  }

  const compact = touch || small;
  for (const dir of [-1, 1]) {
    const flip = dir > 0,
      id = flip ? 'turnRight' : 'turnLeft';
    const x = flip ? w - margin - (small ? 20 : 36) : margin + (small ? 20 : 36);
    const y = Math.round(h * (low ? 0.55 : small ? 0.757 : 0.54));
    const s = small || low ? 1.83 : 2.72;
    reg(id, x - 36, y - 31, 72, compact ? 65 : 105);
    const yy = y + (down === id ? 3 : 0);
    for (const dx of [-2, 0, 2]) for (const dy of [-2, 2, 4]) icon('turn', x + dx, yy + dy, s, ink, flip);
    icon('turn', x, yy, s, hot === id ? '#ffd475' : cream, flip);
    if (!compact) {
      const sy = keycap(id, x - 14, y + 33, 28, 27);
      label(flip ? 'E' : 'Q', x, sy, 21, '#382457', 'Jersey 10', 0);
      boxes.pop();
    }
  }

  const by = h - (low ? 38 : compact ? 66 : 54);
  if (compact) {
    const bsize = low ? 44 : Math.min(67, Math.floor(w * 0.153));
    const left = margin + bsize * 0.5;
    for (const [id, x, shape] of [
      ['left', left, 'arrow'],
      ['right', left + bsize + 7, 'arrow'],
      ['jump', w - left, 'jump'],
    ]) {
      reg(id, x - bsize / 2, by - bsize / 2, bsize, bsize);
      panel(x - bsize / 2, by - bsize / 2, bsize, bsize, hot === id, down === id);
      icon(shape, x, by, bsize * 0.052, cream, id === 'right');
    }
    const x = w - left - bsize - 7;
    reg('hint', x - bsize / 2, by - bsize / 2, bsize, bsize);
    icon('hint', x, by + 4, 2.7, ink);
    icon('hint', x, by, 2.7, '#ffde78');
  } else {
    const y = by - 2;
    panel(mid - 226, y - 30, 452, 61);
    const a = keycap('left', mid - 205, y - 15, 32, 31);
    const b = keycap('right', mid - 165, y - 15, 32, 31);
    icon('arrow', mid - 189, a, 1.8, '#39295a');
    icon('arrow', mid - 149, b, 1.8, '#39295a', true);
    label('Move', mid - 95, y, 26);
    for (const dx of [-54, 110]) rect(mid + dx, y - 13, 2, 26, '#665185');
    const sy = keycap('jump', mid - 34, y - 15, 74, 31);
    label('SPACE', mid + 3, sy, 19, '#342454', 'Jersey 10', 0);
    label('Jump', mid + 73, y, 26);
    reg('hint', mid + 120, y - 25, 95, 50);
    icon('hint', mid + 146, y, 2, hot === 'hint' ? '#fff9c4' : '#ffdc6d');
    label('Hint', mid + 186, y, 26, hot === 'hint' ? '#ffdc6d' : light);
  }
  if (message) {
    const size = small ? 20 : low ? 19 : 25;
    c.font = size + 'px "Jersey 10", monospace';
    const width = Math.min(w - 18, Math.ceil(c.measureText(message).width + 42));
    const y = by - (compact ? 68 : low ? 53 : 65);
    cut(mid - width / 2, y - 20, width, 40, 8, '#24193df5');
    label(message, mid, y, size, hint ? '#ffdf81' : cream);
  }
  return boxes;
}
