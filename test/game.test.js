import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, count, finished, initial, solve, step, target } from '../src/game.js';
import { worlds } from '../src/worlds.js';

function tick(g, n = 1) {
  for (let i = 0; i < n; i++) g.update(1 / 72);
}
for (const [idx, level] of worlds.entries()) {
  test(level.name + ' can be completed by playing the suggested route', () => {
    const events = [];
    const game = new Game(idx, (evt) => events.push(evt));
    const path = solve(level, game.state);
    assert.ok(path?.some((key) => key.startsWith('turn')));
    for (const key of path) {
      assert.equal(game.hint(), key);
      const dir = key.endsWith('+') ? 1 : -1;
      const expected = step(level, game.state, key);
      if (key.startsWith('jump')) game.update(0.035, dir);
      game.request(key.slice(0, -1), dir);
      tick(game, 12);
      assert.ok(game.motion);
      const { x, y, z } = game.position;
      assert.ok([x, y, z].every(Number.isFinite));
      tick(game, 36);
      assert.equal(game.motion, null);
      assert.deepEqual(game.state, expected);
    }
    assert.equal(count(game.state), 3);
    assert.ok(game.complete);
    assert.equal(events.filter((e) => e === 'star').length, 3);
    assert.equal(events.at(-1), 'complete');
    if (idx >= 2) assert.ok(events.includes('bell'));
    game.load(idx);
    assert.deepEqual(game.state, initial());
    assert.equal(game.complete, false);
  });
  test(level.name + ' has a route home from every reachable position', () => {
    const seen = new Map(),
      pending = [initial()];
    while (pending.length) {
      const s = pending.pop(),
        key = JSON.stringify(s);
      if (seen.has(key)) continue;
      seen.set(key, s);
      const path = solve(level, s);
      assert.ok(path, level.name + ' cannot finish from ' + key);
      assert.ok(
        finished(
          level,
          path.reduce((pos, a) => step(level, pos, a), s)
        )
      );
      if (!finished(level, s)) {
        for (const action of ['jump+', 'jump-', 'turn+', 'turn-']) {
          const next = step(level, s, action);
          if (next) pending.push(next);
        }
      }
    }
    assert.ok(seen.size > level.pads.length * 4);
  });
}

test('a miss keeps the current island and a queued turn executes once', () => {
  const g = new Game();
  assert.equal(target(g.level, g.state, -1), null);
  g.request('jump', -1);
  tick(g, 30);
  assert.deepEqual(g.state, initial());
  g.request('jump', 1);
  tick(g, 28);
  g.request('turn', 1);
  tick(g, 85);
  assert.equal(g.state.turn, 1);
  assert.equal(g.state.pad, 1);
  assert.equal(count(g.state), 1);
});

test('four quarter-turns restore the original view and jump direction', () => {
  const g = new Game();
  const start = g.yaw;
  for (let j = 0; j < 4; j++) {
    g.request('turn', -1);
    tick(g, 43);
  }
  assert.equal(g.yaw, start);
  assert.equal(target(g.level, g.state, 1).role, 'star');
});
