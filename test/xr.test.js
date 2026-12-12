import test from 'node:test';
import assert from 'node:assert/strict';
import { EdgeInput, readPads } from '../src/input.js';
import { tabletop } from '../src/xr.js';

function hand(handedness, x, y, down = []) {
  return {
    handedness,
    gamepad: {
      axes: [0, 0, x, y],
      buttons: Array.from({ length: 6 }, (_, i) => ({ pressed: down.includes(i) })),
    },
  };
}
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6);
test('the board starts below eye level and centered in front of a seated viewer', () => {
  const facing = tabletop({
    transform: { position: { x: 2, y: 1.15, z: 1 }, orientation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  close(facing.x, 2);
  close(facing.y, 0.75);
  close(facing.z, -0.43);
  close(facing.yaw, 0);
  const left = tabletop({
    transform: {
      position: { x: 0, y: 0, z: 0 },
      orientation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
  });
  close(left.x, -1.43);
  close(left.z, 0);
  close(left.yaw, Math.PI / 2);
});
test('Touch controllers use separate sticks and debounce held jumps and turns', () => {
  const e = new EdgeInput(),
    events = [];
  const s = readPads([hand('left', -0.8, 0), hand('right', 0.88, -0.57, [4])], true);
  close(s.move, -0.8);
  close(s.height, 0.57);
  for (let i = 0; i < 90; i++) e.poll(s, (key) => events.push(key));
  assert.deepEqual(events, ['turnRight', 'jump']);
  e.poll(readPads([], true), () => {});
  e.poll(readPads([hand('left', 0, 0, [0, 4, 5]), hand('right', -1, 0, [5])], true), (key) =>
    events.push(key)
  );
  assert.deepEqual(events.slice(2), ['turnLeft', 'menu', 'center', 'hint', 'jump']);
});
test('a centered or absent gamepad generates no actions', () => {
  const e = new EdgeInput();
  for (const list of [[], [hand('left', 0.1, 0.1), hand('right', -0.16, 0.04)]]) {
    const s = readPads(list, true);
    assert.equal(s.move, 0);
    e.poll(s, () => assert.fail('unexpected input'));
  }
});

test('the desktop gamepad also supports jump, turn and hints', () => {
  const gp = hand('right', 0.84, 0, [0, 2, 4]).gamepad;
  gp.mapping = 'standard';
  const s = readPads([null, gp], false);
  assert.ok(s.jump && s.hint);
  assert.equal(s.turn, 0.84);
});

test('a reset between XR sessions drops a latched turn', () => {
  const e = new EdgeInput(),
    events = [];
  const left = readPads([hand('right', -1, 0)], true);
  e.poll(left, (k) => events.push(k));
  e.clear();
  e.poll(left, (k) => events.push(k));
  assert.deepEqual(events, ['turnLeft', 'turnLeft']);
});
