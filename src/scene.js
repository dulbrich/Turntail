import * as T from 'three';
import { active, project, target } from './game.js';
import { dispose } from './blocks.js';
import { makeGarden } from './garden.js';
import { mascot, treasure } from './sprites.js';
import { Weather, glowTexture, glow, waterfall, marker, doorway } from './effects.js';

const pitch = 0.315;
const horizontal = new T.Vector3(0, 1, 0);

export class Diorama {
  constructor(game) {
    this.scene = new T.Scene();
    this.board = new T.Group();
    this.root = new T.Group();
    this.scene.add(this.root);
    this.root.add(this.board);
    this.camera = new T.OrthographicCamera(-10, 10, 7, -7, 0.02, 90);
    this.haze = glowTexture();
    this.immersive = false;
    this.setup(game);
  }
  setup(game) {
    dispose(this.board);
    this.level = game.level;
    this.height = game.level.pads.at(-1).y;
    this.centerY = this.height * 0.5 + 0.28;

    this.platforms = this.level.pads.map((p) => {
      const { mesh, lights, decoration } = makeGarden(this.level, p);
      const group = new T.Group();
      group.add(mesh);
      if (decoration) group.add(decoration);
      group.position.set(p.x, p.y, p.z);
      this.board.add(group);
      for (const [x, y, z, s] of lights)
        group.add(glow(this.haze, '#ff8122', x, y, z + 0.175, 1.45 * s, 0.87));
      if (p.decor === 'falls') group.add(waterfall(p));
      if (p.role === 'gate') {
        this.portal = doorway();
        this.pulse = glow(this.haze, '#6affef', 0, 0.9, 0.28, 3.39);
        group.add(this.portal, this.pulse);
      }
      if (p.role === 'star' || p.role === 'bell') {
        const token = new T.Group();
        const item = treasure(p.role);
        const light = glow(this.haze, '#ffc439', 0, 0.31, 0.121, 2.25, 0.71);
        token.add(item, light);
        group.add(token);
        return { p, group, mesh, token, light };
      }
      return { p, group, mesh, decoration };
    });
    this.nori = mascot();
    this.nori.stereo(this.immersive);
    this.indicator = marker();
    this.weather = new Weather(this.level);
    this.board.add(this.nori.node, this.indicator, this.weather.mesh);
    this.shadow = new T.Mesh(
      new T.CircleGeometry(0.51, 13),
      new T.MeshBasicMaterial({ color: 0x231433, transparent: true, opacity: 0.48, depthWrite: false })
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.board.add(this.shadow);
    this.shadow.renderOrder = 1;
    this.resize(this.w || 1440, this.h || 900);
    this.tick(game, 0);
  }
  resize(w, h) {
    this.w = w;
    this.h = h;
    const ratio = w / h;
    const camera = this.camera;
    // Reserve space at the top and bottom for the flat controls.
    const gate = this.level.pads.at(-1);
    const vertical = this.height - 3.4;
    const reserve = Math.max(0, Math.hypot(gate.x, gate.z) - 4) * 0.28;
    const H = Math.max(15.15 + vertical * 1.18 + reserve, 19.08 / ratio, h < 660 ? 17.7 + vertical : 0);
    const W = H * ratio;
    const center = this.centerY + (ratio < 0.88 ? 0.57 : 0) + vertical * 0.26;
    this.restY = center;
    this.topMargin = h < 520 ? 79 : Math.min(37, h * 0.037) + 101;
    camera.left = -W / 2;
    camera.right = W / 2;
    camera.top = H / 2;
    camera.bottom = -H / 2;
    camera.position.set(0, center + 32 * Math.sin(pitch), 32 * Math.cos(pitch));
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
  }
  tick(game, dt, walk = false) {
    const t = game.time,
      m = game.motion;
    const aim = game.aim > 0 && !m && !game.complete;
    const to = aim ? target(game.level, game.state, game.facing) : null;
    this.board.rotation.y = game.yaw;
    if (!this.immersive) {
      // The far end of the roof can rise into the counter on short screens.
      // Only the flat camera follows that silhouette, never the headset.
      const gate = this.level.pads.at(-1),
        a = Math.sin(game.yaw),
        b = Math.cos(game.yaw);
      const roof =
        (gate.y + 3.07) * Math.cos(pitch) +
        Math.sin(pitch) * (gate.x * a - gate.z * b + 2.07 * Math.abs(a) + 0.43 * Math.abs(b));
      const margin = Math.min(0.215, this.topMargin / this.h);
      const center = Math.max(this.restY, (roof - this.camera.top * (1 - 2 * margin)) / Math.cos(pitch));
      this.camera.position.y = center + 32 * Math.sin(pitch);
    }
    const player = game.position;
    const turn = game.state.turn;
    const x = project(player, turn),
      z = project(player, turn + 1);
    for (const { p, mesh, group, light, token, decoration } of this.platforms) {
      if (p.role === 'lift') {
        const lift = game.lift;
        group.position.y = p.y - 1.45 * (1 - lift) * (1 - lift);
        group.scale.setScalar(0.76 + lift * 0.24);
      }
      // Fade large obstructions along the current sight line. In stereo
      // the player also keeps true depth for comfortable binocular viewing.
      const dz = project(p, turn + 1) - z;
      const dy = group.position.y - player.y - dz * Math.tan(pitch);
      const obscured =
        p.id !== game.state.pad &&
        m?.type !== 'turn' &&
        dz > 0.64 &&
        Math.abs(project(p, turn) - x) < p.w * 0.54 + 0.59 &&
        dy > -0.39 &&
        dy < p.base + 1.98;
      const alpha = !active(p, game.state) ? 0.22 : obscured ? 0.19 : 1;
      const mat = mesh.material;
      mat.opacity += Math.min(1, dt ? dt * 13 : 1) * (alpha - mat.opacity);
      if (Math.abs(mat.opacity - alpha) < 0.01) mat.opacity = alpha;
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = !mat.transparent;
      if (decoration) {
        const near = Math.abs(project(p, turn) - x) < 2.3 && dy < 1.35 && dy > -3.4;
        const same = p.id === game.state.pad;
        const frontTree =
          p.decor === 'tree' &&
          same &&
          -Math.sign(p.x) * Math.sin(game.yaw) - 0.46 * Math.cos(game.yaw) > 0.26;
        const cutaway =
          frontTree ||
          (!same && near && dz > 0) ||
          (same && p.role === 'gate' && Math.abs(Math.sin(game.yaw)) > 0.8);
        const a = decoration.material;
        a.transparent = cutaway;
        a.depthWrite = !cutaway;
        a.opacity = cutaway ? 0.16 : 1;
      }
      if (token) {
        token.visible = p.role === 'bell' ? !game.state.bell : !(game.state.stars & (1 << p.id));
        token.position.y = 0.56 + 0.097 * Math.sin(t * 2.19 + p.id * 1.91);
        token.rotation.y = -game.yaw + 0.18 * Math.sin(t * 2.5 + p.id);
        token.rotation.order = 'YXZ';
        token.rotation.x = -(this.immersive ? 0.16 : pitch);
        light.material.opacity = 0.68 + 0.13 * Math.cos(t * 2.8 + p.id);
      }
    }
    this.portal.visible = this.pulse.visible = game.goal;
    this.pulse.material.opacity = 0.83 + 0.16 * Math.sin(t * 4);
    const o = this.nori.node;
    o.position.copy(player);
    if (game.here.role === 'gate' || game.here.role === 'lift' || game.here.role === 'bell')
      o.position.y += 0.115;
    o.rotation.order = 'YXZ';
    o.rotation.y = -game.yaw;
    o.rotation.x = this.immersive ? -0.14 : -0.208;
    this.nori.animate(game, walk);
    this.shadow.position.set(player.x, player.y + 0.034, player.z);
    this.shadow.visible = m?.type !== 'jump';
    this.shadow.scale.set(0.94, 0.56, 1);
    this.indicator.visible = !!to;
    if (to) {
      this.indicator.position.set(
        to.x,
        to.y + (to.role === 'gate' ? 3.29 : 1.63) + 0.09 * Math.sin(t * 5.14),
        to.z
      );
      this.indicator.quaternion.setFromAxisAngle(horizontal, -game.yaw);
    }
    this.weather.update(game, dt, to);
  }
}
