import * as T from 'three';
import { pixelTexture } from './blocks.js';
import { sky } from './sky.js';
import { count } from './game.js';
import { worlds } from './worlds.js';

export const SCALE = 0.082;
export function tabletop(pose) {
  const q = pose.transform.orientation,
    p = pose.transform.position;
  const f = new T.Vector3(0, 0, -1).applyQuaternion(new T.Quaternion(q.x, q.y, q.z, q.w));
  f.y = 0;
  if (f.lengthSq() < 0.0001) f.set(0, 0, -1);
  f.normalize();
  return { x: p.x + f.x * 1.43, y: p.y - 0.4, z: p.z + f.z * 1.43, yaw: Math.atan2(-f.x, -f.z) };
}

function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 238;
  const texture = pixelTexture(canvas);
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  return texture;
}
function paintSign(texture, title, body, legend) {
  const c = texture.image.getContext('2d');
  c.clearRect(0, 0, 1280, 238);
  c.fillStyle = '#201534';
  c.fillRect(0, 10, 1280, 218);
  c.fillRect(10, 0, 1260, 238);
  c.fillStyle = '#9171ba';
  c.fillRect(9, 9, 1262, 220);
  c.fillStyle = '#35204e';
  c.fillRect(14, 14, 1252, 210);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const [str, y, size, ink] of [
    [title, 58, 65, '#ffde85'],
    [body, 127, 52, '#fff9ff'],
    [legend, 186, 43, '#dbcaff'],
  ]) {
    c.font = size + 'px "Jersey 10", sans-serif';
    c.fillStyle = ink;
    c.fillText(str, 640, y, 1220);
  }
  texture.needsUpdate = true;
}

export class Headset {
  constructor(renderer, world, onExit) {
    this.renderer = renderer;
    this.world = world;
    this.onExit = onExit;
    this.eye = new T.PerspectiveCamera(70, 1, 0.025, 90);
    this.session = null;
    this.placing = false;
    this.sign = new T.Mesh(
      new T.PlaneGeometry(12.95, 2.41),
      new T.MeshBasicMaterial({ map: signTexture(), transparent: true, side: T.DoubleSide })
    );
    this.sign.visible = false;
    world.root.add(this.sign);
    const dome = new T.SphereGeometry(36, 64, 36);
    dome.scale(-1, 1, 1);
    this.skybox = new T.Mesh(dome, new T.MeshBasicMaterial({ depthWrite: false }));
    this.skybox.visible = false;
    this.skybox.renderOrder = -10;
    world.scene.add(this.skybox);
    renderer.xr.enabled = true;
    // 'local' keeps the initial placement relative to eye level seated or standing.
    renderer.xr.setReferenceSpaceType('local');
    renderer.xr.addEventListener('sessionend', () => this.restore());
  }
  get active() {
    return !!this.session;
  }
  refresh() {
    if (!this.active) return;
    this.world.nori.stereo(true);
    this.world.board.position.y = -this.world.centerY;
    this.sign.position.set(0, 7.97, 0);
    if (this.mode === 'immersive-vr') {
      const existing = this.skybox.material.map;
      const panorama = sky(this.world.level, 2.35, existing?.image);
      // Map the painted horizon into a 77-degree vertical band, with
      // solid end rows to avoid stretching stars or trees at the poles.
      const c = panorama.getContext('2d');
      for (const start of [0, panorama.height - 1]) {
        const end = start + (start ? -26 : 26);
        const ramp = c.createLinearGradient(0, start, 0, end);
        ramp.addColorStop(0, start ? '#20193c' : '#211744');
        ramp.addColorStop(1, '#21174400');
        c.fillStyle = ramp;
        c.fillRect(0, start, panorama.width, end - start);
        c.fillStyle = start ? '#20193c' : '#211744';
        c.fillRect(0, start, panorama.width, 1);
      }
      const t = existing || pixelTexture(panorama);
      t.wrapS = T.MirroredRepeatWrapping;
      t.repeat.set(2, 2.35);
      t.offset.set(0.04, -0.655);
      t.needsUpdate = true;
      this.skybox.material.map = t;
      this.skybox.material.needsUpdate = true;
    }
    this.signKey = '';
  }
  async begin(mode) {
    if (this.active) return;
    const session = await navigator.xr.requestSession(mode, { requiredFeatures: ['local'] });
    this.session = session;
    this.mode = mode;
    this.placing = true;
    this.world.immersive = true;
    this.world.root.visible = false;
    this.sign.visible = true;
    this.skybox.visible = mode === 'immersive-vr';
    this.refresh();
    try {
      this.renderer.setClearColor(0, 0);
      await this.renderer.xr.setSession(session);
      this.renderer.xr.getReferenceSpace()?.addEventListener('reset', () => (this.placing = true));
    } catch (error) {
      await session.end().catch(() => {});
      this.restore();
      throw error;
    }
  }
  restore() {
    if (!this.session) return;
    this.session = null;
    this.world.immersive = false;
    this.world.nori.stereo(false);
    this.skybox.visible = false;
    this.sign.visible = false;
    this.world.root.position.set(0, 0, 0);
    this.world.root.rotation.set(0, 0, 0);
    this.world.root.scale.setScalar(1);
    this.world.root.visible = true;
    this.world.board.position.y = 0;
    this.onExit();
  }
  step(frame, dt, height) {
    const space = this.renderer.xr.getReferenceSpace();
    if (!frame || !space) return;
    const pose = frame.getViewerPose(space);
    if (!pose) return;
    const root = this.world.root;
    if (this.placing) {
      const a = tabletop(pose);
      this.originY = a.y;
      root.scale.setScalar(SCALE);
      root.position.set(a.x, a.y, a.z);
      root.rotation.y = a.yaw;
      root.visible = true;
      this.placing = false;
    }
    root.position.y = T.MathUtils.clamp(
      root.position.y + dt * height * 0.33,
      this.originY - 0.52,
      this.originY + 0.63
    );
    this.skybox.position.copy(pose.transform.position);
  }
  status(game, message, paused) {
    const num = game.index + 1,
      last = worlds.length === num;
    let title =
      num + ' / ' + worlds.length + '    ' + game.level.name + '       ' + count(game.state) + ' / 3 stars';
    let body = message || (game.goal ? 'Jump to the glowing gate.' : game.level.description);
    let keys = 'L  Move      R  Turn / Height      A  Jump      X  Hint      Y  Recenter      B  Menu';
    if (game.complete) {
      title = last ? 'All six shrines are shining!' : 'Shrine restored!';
      body = last ? 'Nori brought all 18 stars home.' : 'Next up    ' + worlds[num].name;
      keys = last ? 'A  Play again         B  Exit headset' : 'A  Next island         B  Exit headset';
    } else if (paused) {
      title = 'Paused';
      body = 'Turn the islands until a jump lines up. Collect three stars and reach the gate.';
      keys = 'A  Resume     X  Restart     Y  Recenter     B  Exit headset';
    }
    const key = title + body + keys;
    if (this.signKey !== key) {
      this.signKey = key;
      paintSign(this.sign.material.map, title, body, keys);
    }
  }
}
