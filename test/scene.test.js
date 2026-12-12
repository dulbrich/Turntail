import assert from 'node:assert/strict';
import test from 'node:test';
import { Diorama } from '../src/scene.js';
import { Game, YAW } from '../src/game.js';
import { worlds } from '../src/worlds.js';
import { dispose } from '../src/blocks.js';
import { Vector3 } from 'three';

test('all stages build, rotate and keep Nori and the stones in the frame', () => {
  const game = new Game();
  const view = new Diorama(game);
  for (const [i, level] of worlds.entries()) {
    game.load(i);
    view.setup(game);
    assert.equal(view.platforms.length, level.pads.length);
    for (const [w, h] of [
      [1440, 900],
      [1280, 720],
      [844, 390],
      [390, 844],
    ]) {
      view.resize(w, h);
      for (let turn = 0; turn < 4; turn++) {
        game.state.turn = turn;
        game.yaw = YAW(turn);
        view.tick(game, 0.05);
        view.camera.updateMatrixWorld();
        view.scene.updateMatrixWorld();
        for (const { group } of view.platforms) {
          const center = group.getWorldPosition(new Vector3()).project(view.camera);
          assert.ok(Math.abs(center.x) < 0.97 && Math.abs(center.y) < 0.89, level.name + ' framing');
        }
      }
    }
    view.immersive = true;
    view.nori.stereo(true);
    view.tick(game, 0.05);
    assert.ok(view.nori.node.children[0].children.every((m) => m.material.depthTest));
    view.immersive = false;
  }
  dispose(view.board);
  view.haze.dispose();
});
