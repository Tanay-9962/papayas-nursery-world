// ~18 stylised people built from capsules and boxes, animated by rigid-part swing (no skeletons).
// Every body part is one InstancedMesh shared by all people, so the whole crowd costs ~14 draw calls.
import * as THREE from 'three';
import { mulberry32, rr, paint, merge } from './util.js';
import { blocked } from './colliders.js';

const SKIN = ['#8d5a3b', '#a4704c', '#7a4a30', '#b07a55', '#94603f'];
const TEAL = '#138A8A', BORDER = '#C0262D', APRON = '#E2562A';

/* ---------------- part geometries (pivot at the joint, hanging down -y where it matters) ---------------- */
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 3, 8);
const G = {
  torso: cap(0.15, 0.26).scale(1, 1, 0.62).translate(0, 0.23, 0),
  head: new THREE.SphereGeometry(0.1, 12, 8).scale(0.92, 1.05, 1).translate(0, 0.1, 0),
  hair: new THREE.SphereGeometry(0.106, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.115, -0.008),
  bun: new THREE.SphereGeometry(0.05, 8, 6).translate(0, 0.1, -0.1),
  leg: cap(0.062, 0.74).translate(0, -0.43, 0),
  arm: cap(0.045, 0.56).translate(0, -0.3, 0),
  skirt: new THREE.CylinderGeometry(0.17, 0.27, 0.92, 12, 1, true).translate(0, -0.46, 0),
  border: new THREE.CylinderGeometry(0.272, 0.276, 0.08, 12, 1, true).translate(0, -0.88, 0),
  pallu: new THREE.BoxGeometry(0.17, 0.62, 0.025).translate(0, -0.25, 0),
  apron: new THREE.BoxGeometry(0.32, 0.62, 0.02).translate(0, -0.25, 0),
  item: null,
};
// carried item: potted palm (bag + fronds), the same mesh is reused for "pot on head" and wheelbarrow load
{
  const bag = paint(new THREE.CylinderGeometry(0.15, 0.13, 0.3, 10).translate(0, 0.15, 0), '#1c1c1c');
  const fr = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.PlaneGeometry(0.08, 0.7).translate(0, 0.35, 0); g.rotateX(-0.5 - (i % 3) * 0.2); g.rotateY(i * 0.7); g.translate(0, 0.28, 0); fr.push(paint(g, '#4f8a36')); }
  G.item = merge([bag, ...fr], false);
}
const parts = ['torso', 'head', 'hair', 'bun', 'legL', 'legR', 'armL', 'armR', 'skirt', 'border', 'pallu', 'apron', 'item'];
const geoOf = (p) => G[p.replace(/[LR]$/, '')];

/* ---------------- people catalogue ---------------- */
// kind: staffW (teal sari), staffM (apron), cust (kurta/jeans), child
// act: walk (path loop), cashier, pay, water, fill, carry (walk with item), push (walk with wheelbarrow), feed, crouch, headload
const P = (o) => o;
export const PEOPLE = [
  P({ id: 'cashier', kind: 'staffM', act: 'cashier', at: [23.6, 30.05], face: 0 }),
  P({ id: 'payer', kind: 'cust', shirt: '#d8c9a6', pants: '#2f3f5a', act: 'pay', at: [23.4, 28.45], face: Math.PI }),
  P({ id: 'waterer', kind: 'staffW', act: 'water', at: [21.3, 19.05], face: 0.3 }),
  P({ id: 'father', kind: 'cust', shirt: '#6b8fb3', pants: '#3a3a3a', act: 'walk', path: 'family', speed: 0.9, offset: 0 }),
  P({ id: 'mother', kind: 'custW', shirt: '#b03a5b', pants: '#e9dfc9', act: 'walk', path: 'family', speed: 0.9, offset: 1.6 }),
  P({ id: 'child', kind: 'child', shirt: '#f2c230', pants: '#2b5a8a', act: 'walk', path: 'family', speed: 0.9, offset: 3.0, point: true }),
  P({ id: 'palm-carrier', kind: 'staffM', act: 'carry', path: 'palmrun', speed: 1.0, offset: 0 }),
  P({ id: 'filler1', kind: 'staffW', act: 'fill', at: [55.2, -27.85], face: 0.1, sat: true }),
  P({ id: 'filler2', kind: 'staffW', act: 'fill', at: [56.6, -27.75], face: -0.3, sat: true, phase: 1.3 }),
  P({ id: 'barrow', kind: 'staffM', act: 'push', path: 'barrow', speed: 1.0, offset: 0 }),
  P({ id: 'feeder', kind: 'staffM', act: 'feed', at: [63.4, 14.05], face: 0 }),
  P({ id: 'respacer', kind: 'staffW', act: 'crouch', at: [9.5, -27.1], face: Math.PI }),
  P({ id: 'headload', kind: 'staffW', act: 'headload', path: 'headload', speed: 0.85, offset: 0 }),
  P({ id: 'deck1', kind: 'cust', shirt: '#2f6f6a', pants: '#3a3a40', act: 'walk', path: 'deck', speed: 0.6, offset: 0 }),
  P({ id: 'deck2', kind: 'custW', shirt: '#e0a33a', pants: '#e8e0d0', act: 'walk', path: 'deck', speed: 0.6, offset: 1.2 }),
  P({ id: 'tunnel', kind: 'custW', shirt: '#9fc3d8', pants: '#6b6b6b', act: 'walk', path: 'tunnel', speed: 0.7, offset: 0 }),
  P({ id: 'pots-browser', kind: 'cust', shirt: '#e9e5da', pants: '#4a5a3a', act: 'walk', path: 'pavilion', speed: 0.55, offset: 0 }),
  P({ id: 'to-scooter', kind: 'staffM', act: 'carry', path: 'scooter', speed: 1.0, offset: 0 }),
  P({ id: 'greeter', kind: 'staffM', act: 'greet', at: [3.4, 31.6], face: Math.PI }),
  P({ id: 'gardener', kind: 'staffM', act: 'idle', at: [-52.25, -9.2], face: Math.PI / 2 }),
  P({ id: 'consultant', kind: 'custW', shirt: '#2f5a8a', pants: '#2a2f3a', act: 'idle', at: [24.4, 31.7], face: Math.PI / 2 }),
];

/** Walking loops: points [x, z, pauseSeconds]. */
export const PATHS = {
  family: [[1.5, 26, 0], [1.5, 13, 3], [1.5, 7.2, 0], [-12, 7.2, 4], [-23.9, 7.2, 0], [-23.9, 1.6, 3], [-0.2, 1.4, 0], [1.5, -4.3, 2], [16.6, -4.3, 4], [16.6, 13, 0], [16.6, 18.75, 3], [3.3, 18.75, 0], [1.5, 24, 2]],
  palmrun: [[-43, 21.5, 2], [-39, 24.5, 0], [-12, 24.8, 0], [0, 25, 0], [11, 25.3, 0], [17.2, 25.3, 3], [11, 25.3, 0], [-12, 24.8, 0], [-39, 24.5, 0]],
  barrow: [[52.5, -24.5, 3], [48, -21.6, 0], [40, -22, 0], [31.3, -21.8, 0], [31.3, -10, 0], [31.3, 0, 3], [31.3, -10, 0], [31.3, -21.8, 0], [40, -22, 0], [48, -21.6, 0]],
  headload: [[50, -25, 2], [46.5, -18, 0], [46.3, -13.2, 0], [46.3, 9.6, 2], [46.3, -13.2, 0], [46.5, -18, 0]],
  deck: [[-52.5, -21, 2], [-52.5, -13, 3], [-52.5, -6, 2], [-55.5, -4.4, 3], [-52.5, -6, 0], [-52.5, -13, 0]],
  tunnel: [[35.5, 17, 1], [35.5, 5, 3], [35.5, -10, 2], [35.5, 5, 0]],
  pavilion: [[31, 27.8, 3], [33, 27.6, 2], [36.5, 27.6, 3], [37.6, 30, 2], [33, 31.2, 3], [30.6, 29.4, 0]],
  scooter: [[16.8, 25.2, 2], [6, 25.5, 0], [1, 30, 0], [1, 36.5, 0], [6.4, 38.9, 3], [1, 36.5, 0], [1, 30, 0], [6, 25.5, 0]],
};

class Path {
  constructor(pts) {
    this.pts = pts; this.seg = []; let total = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.seg.push({ a, b, l, start: total }); total += l; }
    this.len = total;
  }
}

export class Crowd {
  constructor(scene, atmos, quality) {
    this.atmos = atmos;
    const rnd = mulberry32(1818);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, vertexColors: false });
    const itemMat = new THREE.MeshStandardMaterial({ roughness: 0.7, vertexColors: true });
    const n = PEOPLE.length;
    this.meshes = {};
    for (const p of parts) {
      const m = new THREE.InstancedMesh(geoOf(p), p === 'item' ? itemMat : mat, n);
      m.castShadow = true; m.frustumCulled = false; scene.add(m);
      this.meshes[p] = m;
    }
    this.paths = Object.fromEntries(Object.entries(PATHS).map(([k, v]) => [k, new Path(v)]));
    this.people = PEOPLE.map((def, i) => {
      const skin = new THREE.Color(SKIN[(rnd() * SKIN.length) | 0]);
      const hairC = new THREE.Color(rnd() < .85 ? '#16110d' : '#3a2a1e');
      const p = { ...def, i, skin, hairC, scale: def.kind === 'child' ? 0.62 : rr(0.94, 1.05, rnd), t: 0, pos: new THREE.Vector3(), yaw: def.face || 0, dist: (def.offset || 0), wait: 0, phase: def.phase || rnd() * 6, moving: false };
      const women = def.kind === 'staffW' || def.kind === 'custW';
      p.cols = {
        torso: new THREE.Color(def.kind === 'staffW' ? TEAL : def.kind === 'staffM' ? '#f1eee4' : def.shirt),
        legs: new THREE.Color(def.kind === 'staffM' ? '#3b3f46' : def.pants || '#333'),
        arms: women && def.kind === 'staffW' ? skin : (def.kind === 'staffM' ? new THREE.Color('#f1eee4') : new THREE.Color(def.shirt).lerp(skin, 0.15)),
      };
      p.women = women; p.sari = def.kind === 'staffW'; p.apron = def.kind === 'staffM';
      p.hasItem = def.act === 'carry' || def.act === 'headload';
      if (def.path) { p.path = this.paths[def.path]; p.dist = (def.offset || 0); }
      if (def.at) p.pos.set(def.at[0], 0, def.at[1]);
      // colours
      const M = this.meshes, c = p.cols;
      M.torso.setColorAt(i, c.torso); M.head.setColorAt(i, skin); M.hair.setColorAt(i, hairC); M.bun.setColorAt(i, hairC);
      M.legL.setColorAt(i, c.legs); M.legR.setColorAt(i, c.legs);
      M.armL.setColorAt(i, c.arms); M.armR.setColorAt(i, c.arms);
      M.skirt.setColorAt(i, p.sari ? new THREE.Color(TEAL) : (def.kind === 'custW' ? new THREE.Color(def.shirt) : c.torso));
      M.border.setColorAt(i, new THREE.Color(p.sari ? BORDER : def.kind === 'custW' ? '#e8d8b0' : '#000'));
      M.pallu.setColorAt(i, new THREE.Color(p.sari ? BORDER : '#e9dcc0'));
      M.apron.setColorAt(i, new THREE.Color(APRON));
      M.item.setColorAt(i, new THREE.Color('#ffffff'));
      return p;
    });
    for (const m of Object.values(this.meshes)) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    // hose spray for the waterer
    const w = this.people.find(p => p.act === 'water');
    if (w && atmos) { this.spray = atmos.addSpray(140, '#d9f1ff', 0.045); this.spray.speed = 3.2; this.spray.spread = 0.22; this.spray.gravity = 7; this.waterer = w; }
    this._m = new THREE.Matrix4(); this._b = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
    this.update(0.016, 0, new THREE.Vector3(0, 0, 100));
  }

  /** Position along a path loop; returns [x, z, yaw, pauseHere]. */
  sample(path, d) {
    d = ((d % path.len) + path.len) % path.len;
    for (const s of path.seg) if (d <= s.start + s.l) {
      const t = (d - s.start) / s.l;
      return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, Math.atan2(-(s.b[0] - s.a[0]), -(s.b[1] - s.a[1])), s];
    }
    const s = path.seg[0]; return [s.a[0], s.a[1], 0, s];
  }

  update(dt, t, player) {
    for (const p of this.people) {
      let walk = 0;
      if (p.talking) {
        const ty = Math.atan2(-(p.talkTo.x - p.pos.x), -(p.talkTo.z - p.pos.z));
        let dy = ty - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        p.yaw += dy * Math.min(1, dt * 5);
      } else if (p.path) {
        const [x, z, yaw, seg] = this.sample(p.path, p.dist);
        if (p.wait > 0) { p.wait -= dt; }
        else {
          // give way to the player and to each other
          const ahead = this._v.set(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(0.9).add(new THREE.Vector3(x, 0, z));
          let blockedBy = player && Math.hypot(player.x - ahead.x, player.z - ahead.z) < 0.9;
          if (!blockedBy) for (const o of this.people) if (o !== p && o.path && Math.hypot(o.pos.x - ahead.x, o.pos.z - ahead.z) < 0.5 && o.wait <= 0) { blockedBy = o.i < p.i; if (blockedBy) break; }
          if (!blockedBy) {
            const before = p.dist;
            p.dist += p.speed * dt;
            // pause at waypoints that ask for it
            const segEnd = seg.start + seg.l, local = ((before % p.path.len) + p.path.len) % p.path.len;
            if (local < segEnd && local + p.speed * dt >= segEnd) { const nextPause = p.path.pts[(p.path.seg.indexOf(seg) + 1) % p.path.pts.length][2]; if (nextPause) p.wait = nextPause; }
            walk = 1;
          }
        }
        p.pos.set(x, 0, z);
        // turn smoothly
        let dy = yaw - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        p.yaw += dy * Math.min(1, dt * 6);
      } else if (p.face !== undefined) {
        let dy = p.face - p.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        p.yaw += dy * Math.min(1, dt * 3);
      }
      p.walk = THREE.MathUtils.lerp(p.walk || 0, walk, Math.min(1, dt * 6));
      p.phase += dt * (p.act === 'push' ? 6 : 7) * p.walk * (p.speed || 1);
      this.pose(p, t);
    }
    for (const m of Object.values(this.meshes)) m.instanceMatrix.needsUpdate = true;
    // hose spray from the waterer's hand towards the bed
    if (this.spray) {
      const w = this.waterer, f = new THREE.Vector3(-Math.sin(w.yaw), 0, -Math.cos(w.yaw));
      this.spray.origin.set(w.pos.x + f.x * 0.55, 0.95, w.pos.z + f.z * 0.55);
      this.spray.dir.set(f.x * 0.9 + Math.sin(t * 0.7) * 0.25, 0.25, f.z * 0.9 + Math.cos(t * 0.6) * 0.2).normalize();
    }
  }

  /** Build every part's matrix for one person. */
  pose(p, t) {
    const S = p.scale, ph = p.phase, M = this.meshes, i = p.i;
    const base = this._b.compose(this._v.set(p.pos.x, 0, p.pos.z), this._q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw + Math.PI), this._s.set(S, S, S));
    let hipY = 0.9, lean = 0, legSw = Math.sin(ph) * 0.5 * p.walk, armSw = -Math.sin(ph) * 0.38 * p.walk;
    let armLx = armSw, armRx = -armSw, armLz = 0.06, armRz = -0.06, legLx = legSw, legRx = -legSw, headX = 0, bob = Math.abs(Math.cos(ph)) * 0.025 * p.walk;
    let itemAt = null;
    const act = p.talking ? (p.hasItem ? p.act : (p.act === 'fill' ? 'fill' : 'talk')) : p.act;
    switch (act) {
      case 'cashier': armLx = -0.7 + Math.sin(t * 4) * 0.08; armRx = -0.75 + Math.sin(t * 4 + 1) * 0.08; headX = 0.25; break;
      case 'pay': armRx = -1.3 + Math.sin(t * 0.8) * 0.1; headX = 0.15; break;
      case 'water': armRx = -1.25; armLx = -1.05; armLz = 0.25; lean = 0.08; break;
      case 'fill': hipY = 0.42; legLx = legRx = -1.35; lean = 0.42; { const s = Math.sin(t * 2.4 + p.phase); armRx = -0.9 + s * 0.6; armLx = -0.7 - s * 0.3; } headX = 0.35; break;
      case 'feed': armRx = -1.6 + Math.sin(t * 3) * 0.15; headX = -0.1; break;
      case 'crouch': hipY = 0.55; legLx = -1.1; legRx = -0.6; lean = 0.7; armLx = -1.2 + Math.sin(t * 1.3) * 0.3; armRx = -1.3; headX = 0.3; break;
      case 'carry': armRx = -2.9; armRz = -0.25; itemAt = 'shoulder'; break;
      case 'headload': armRx = -2.7; armLx = -2.7; armRz = -0.45; armLz = 0.45; itemAt = 'head'; break;
      case 'push': armLx = armRx = -0.75; lean = 0.2; break;
      case 'greet': armRx = -0.4 + Math.max(0, Math.sin(t * 1.1)) * -1.6; armRz = -0.3; break;
      case 'idle': armLx = -0.15; armRx = -0.1 + Math.sin(t * 0.7) * 0.05; break;
      case 'talk': armRx = -0.55 + Math.sin(t * 3) * 0.25; armLx = -0.2; headX = -0.08; break;
    }
    if (p.point && p.walk < 0.2) { armRx = -1.55; armRz = -0.2; }       // the child points at the flowers when the family stops
    const set = (name, x, y, z, rx = 0, ry = 0, rz = 0, sc = 1) => {
      this._m.compose(this._v.set(x, y, z), this._q.setFromEuler(this._e.set(rx, ry, rz)), this._s.set(sc, sc, sc));
      this._m.premultiply(base);
      M[name].setMatrixAt(i, this._m);
    };
    const hide = (name) => { this._m.makeScale(0, 0, 0); M[name].setMatrixAt(i, this._m); };
    const sh = hipY + bob;
    set('torso', 0, sh, 0, lean);
    const neck = new THREE.Vector3(0, 0.55, 0).applyEuler(new THREE.Euler(lean, 0, 0));
    set('head', neck.x, sh + neck.y, neck.z, headX + lean * 0.5);
    set('hair', neck.x, sh + neck.y, neck.z, headX + lean * 0.5);
    if (p.women) set('bun', neck.x, sh + neck.y, neck.z, headX + lean * 0.5); else hide('bun');
    const shoulder = new THREE.Vector3(0, 0.47, 0).applyEuler(new THREE.Euler(lean, 0, 0));
    set('armL', 0.2, sh + shoulder.y, shoulder.z, armLx + lean, 0, armLz);
    set('armR', -0.2, sh + shoulder.y, shoulder.z, armRx + lean, 0, armRz);
    if (p.sari || p.kind === 'custW') {
      if (p.act === 'fill' || p.act === 'crouch') { set('skirt', 0, sh, 0, -1.0, 0, 0, 0.95); set('border', 0, sh, 0, -1.0, 0, 0, 0.95); }
      else { set('skirt', 0, sh, 0, Math.sin(ph) * 0.04 * p.walk); set('border', 0, sh, 0, Math.sin(ph) * 0.04 * p.walk); }
      set('legL', 0.09, sh, 0, legLx * 0.4); set('legR', -0.09, sh, 0, legRx * 0.4);
    } else {
      hide('skirt'); hide('border');
      set('legL', 0.09, sh, 0, legLx); set('legR', -0.09, sh, 0, legRx);
    }
    if (p.sari) set('pallu', 0.04, sh + 0.52, 0.1, lean + 0.15, 0, 0.55); else if (p.kind === 'custW') set('pallu', 0.12, sh + 0.5, 0.08, lean + 0.1, 0, 0.3); else hide('pallu');
    if (p.apron) set('apron', 0, sh + 0.38, 0.105, lean); else hide('apron');
    if (itemAt === 'shoulder') set('item', -0.2, sh + 0.62, 0, 0.2, 0, -0.15, 0.9);
    else if (itemAt === 'head') set('item', 0, sh + 0.78, 0, 0, 0, 0, 0.7);
    else if (p.act === 'push') set('item', 0, 0.55, 0.9, 0, 0, 0, 0.8);
    else hide('item');
  }
}
