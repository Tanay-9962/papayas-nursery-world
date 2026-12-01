// Low-poly Nashik traffic: scooters, hatchbacks, a yellow-and-black auto-rickshaw, a white tempo van,
// a red MSRTC bus. Parked on the lay-by, and looping along Trambakeshwar Road (driving on the left).
import * as THREE from 'three';
import { merge, paint, mulberry32, rr, StaticBatch } from './util.js';
import { addBoxCollider } from './colliders.js';

const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const wheel = (r, w, x, y, z) => paint(new THREE.CylinderGeometry(r, r, w, 10).rotateX(Math.PI / 2).translate(x, y, z), '#141414');
const GLASS = '#26323a';

/** Each builder returns { body, lights } geometries facing +x, ground at y=0. */
function hatchback(paintC) {
  const b = [
    box(3.8, 0.75, 1.62, 0, 0.62, 0, paintC),
    box(2.1, 0.62, 1.5, -0.25, 1.3, 0, paintC),
    box(2.06, 0.5, 1.52, -0.25, 1.3, 0, GLASS),               // window band
    box(0.05, 0.42, 1.36, 0.82, 1.28, 0, GLASS),               // windscreen
    box(3.86, 0.18, 1.66, 0, 0.3, 0, '#2a2a2a'),               // bumpers / sills
  ];
  for (const x of [-1.2, 1.25]) for (const z of [-0.75, 0.75]) b.push(wheel(0.31, 0.2, x, 0.31, z));
  const l = [box(0.04, 0.12, 0.28, 1.91, 0.75, -0.55, '#fffbe8'), box(0.04, 0.12, 0.28, 1.91, 0.75, 0.55, '#fffbe8'),
    box(0.04, 0.12, 0.22, -1.91, 0.8, -0.6, '#ff2a1a'), box(0.04, 0.12, 0.22, -1.91, 0.8, 0.6, '#ff2a1a')];
  return { body: merge(b, false), lights: merge(l, false) };
}
function auto() {
  const b = [
    box(1.9, 0.55, 1.28, -0.2, 0.55, 0, '#1b1b1b'),             // black body
    box(0.7, 0.9, 1.0, 0.85, 0.75, 0, '#1b1b1b'),               // nose
    box(2.3, 0.08, 1.36, -0.15, 1.78, 0, '#f2c516'),            // yellow canopy
    box(1.6, 0.85, 1.3, -0.45, 1.33, 0, '#f2c516'),
    box(1.0, 0.6, 1.32, -0.45, 1.33, 0, '#2b2b2b'),             // open sides
    box(0.05, 0.6, 1.0, 0.72, 1.35, 0, GLASS),
    box(0.9, 0.3, 1.2, -0.7, 0.95, 0, '#7a1f1f'),               // seat
    wheel(0.22, 0.14, 1.05, 0.22, 0), wheel(0.22, 0.14, -0.85, 0.22, -0.55), wheel(0.22, 0.14, -0.85, 0.22, 0.55),
  ];
  const l = [box(0.04, 0.14, 0.14, 1.21, 0.95, 0, '#fffbe8'), box(0.04, 0.1, 0.12, -1.16, 0.7, -0.5, '#ff2a1a'), box(0.04, 0.1, 0.12, -1.16, 0.7, 0.5, '#ff2a1a')];
  return { body: merge(b, false), lights: merge(l, false) };
}
function tempo() {
  const b = [
    box(5.4, 1.9, 1.95, -0.1, 1.45, 0, '#f2f2ee'),
    box(0.9, 1.1, 1.92, 2.95, 1.0, 0, '#f2f2ee'),               // bonnet
    box(0.05, 0.75, 1.7, 2.62, 1.95, 0, GLASS),
    box(4.4, 0.55, 1.97, -0.5, 1.9, 0, GLASS),                  // side windows
    box(5.0, 0.12, 1.98, -0.2, 0.62, 0, '#3a7ab8'),             // blue stripe
    box(5.6, 0.25, 2.0, 0, 0.42, 0, '#2a2a2a'),
  ];
  for (const x of [-1.8, 2.3]) for (const z of [-0.85, 0.85]) b.push(wheel(0.38, 0.24, x, 0.38, z));
  const l = [box(0.04, 0.16, 0.3, 3.41, 1.1, -0.65, '#fffbe8'), box(0.04, 0.16, 0.3, 3.41, 1.1, 0.65, '#fffbe8'),
    box(0.04, 0.2, 0.18, -2.86, 0.9, -0.8, '#ff2a1a'), box(0.04, 0.2, 0.18, -2.86, 0.9, 0.8, '#ff2a1a')];
  return { body: merge(b, false), lights: merge(l, false) };
}
function bus() {
  const b = [
    box(10.5, 2.4, 2.5, 0, 1.75, 0, '#c4372c'),
    box(10.4, 0.7, 2.52, 0, 2.3, 0, GLASS),
    box(10.55, 0.25, 2.55, 0, 3.0, 0, '#e8e2d0'),
    box(10.6, 0.35, 2.55, 0, 0.72, 0, '#2a2a2a'),
    box(0.05, 1.0, 2.2, 5.26, 2.2, 0, GLASS),
  ];
  for (const x of [-3.4, 3.6]) for (const z of [-1.05, 1.05]) b.push(wheel(0.5, 0.3, x, 0.5, z));
  const l = [box(0.04, 0.2, 0.3, 5.28, 1.0, -0.9, '#fffbe8'), box(0.04, 0.2, 0.3, 5.28, 1.0, 0.9, '#fffbe8'),
    box(0.04, 0.25, 0.2, -5.28, 1.1, -1.0, '#ff2a1a'), box(0.04, 0.25, 0.2, -5.28, 1.1, 1.0, '#ff2a1a')];
  return { body: merge(b, false), lights: merge(l, false) };
}
function scooter(paintC) {
  const b = [
    box(1.3, 0.35, 0.36, 0, 0.45, 0, paintC),                   // floorboard / body
    box(0.5, 0.35, 0.34, -0.45, 0.72, 0, paintC),               // rear cowl
    box(0.6, 0.12, 0.3, -0.35, 0.95, 0, '#1d1d1d'),             // seat
    box(0.12, 0.75, 0.36, 0.6, 0.85, 0, paintC),                // front apron
    box(0.05, 0.05, 0.62, 0.62, 1.22, 0, '#333'),               // handlebar
    wheel(0.22, 0.1, 0.62, 0.22, 0), wheel(0.22, 0.1, -0.55, 0.22, 0),
  ];
  const l = [box(0.04, 0.1, 0.12, 0.68, 1.1, 0, '#fffbe8'), box(0.04, 0.06, 0.1, -0.72, 0.8, 0, '#ff2a1a')];
  return { body: merge(b, false), lights: merge(l, false) };
}

const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.25 });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

export class Traffic {
  constructor(scene, env) {
    this.scene = scene;
    const rnd = mulberry32(31);
    const carCols = ['#f1f1ef', '#b9bcbf', '#c8312c', '#2d5b8f', '#f1f1ef', '#6f7377', '#f1f1ef'];
    // ---------- parked on the lay-by (z 35.5 … 41.5) ----------
    const sb = new StaticBatch(), sl = new StaticBatch();
    const park = (g, x, z, ry, collide = true, w = 2, d = 1) => {
      const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
      sb.add(g.body, bodyMat, m); sl.add(g.lights, lightMat, m, { cast: false, receive: false });
      if (collide) addBoxCollider(x, z, w, d, ry);
    };
    const scootCols = ['#c9302c', '#1f2a44', '#e6e6e2', '#2f6f8f', '#8a8f93', '#111'];
    let xs = 6.5;
    for (let i = 0; i < 7; i++) { park(scooter(scootCols[i % 6]), xs, 40.1 + rr(-0.2, 0.2, rnd), Math.PI / 2 + rr(-0.25, 0.25, rnd), true, 1.6, 0.5); xs += 0.85 + rnd() * 0.3; }
    park(hatchback('#f1f1ef'), -14, 39.6, Math.PI + 0.04, true, 3.9, 1.7);
    park(hatchback('#c8312c'), 20.5, 39.7, 0.02, true, 3.9, 1.7);
    park(auto(), -7.4, 39.9, Math.PI - 0.15, true, 2.4, 1.4);
    park(tempo(), 30, 39.4, 0.01, true, 5.8, 2.1);
    for (let i = 0; i < 4; i++) park(scooter(scootCols[(i + 2) % 6]), -27 + i * 0.9, 40.2, Math.PI / 2 + rr(-0.2, 0.2, rnd), true, 1.6, 0.5);
    park(hatchback('#b9bcbf'), 44, 39.6, Math.PI, true, 3.9, 1.7);
    // parked along the far kerb
    for (let i = 0; i < 7; i++) park(i % 3 ? hatchback(carCols[(rnd() * carCols.length) | 0]) : scooter(scootCols[i % 6]), -60 + i * 17 + rr(-3, 3, rnd), 55.1, Math.PI, false);
    sb.build(scene, 'parked'); sl.build(scene, 'parked-lights');

    // ---------- moving traffic ----------
    const kinds = [
      { g: hatchback('#f1f1ef'), n: 6, v: [10, 14] }, { g: hatchback('#b9bcbf'), n: 4, v: [10, 14] }, { g: hatchback('#2d5b8f'), n: 3, v: [10, 14] },
      { g: scooter('#c9302c'), n: 6, v: [8, 11] }, { g: scooter('#1f2a44'), n: 5, v: [8, 11] }, { g: auto(), n: 4, v: [7, 9] },
      { g: tempo(), n: 2, v: [9, 11] }, { g: bus(), n: 2, v: [8, 10] },
    ];
    // driving on the left: eastbound (+x) in the northern lanes, westbound in the southern lanes
    const lanes = [{ z: 43.9, dir: 1 }, { z: 47.3, dir: 1 }, { z: 50.7, dir: -1 }, { z: 54.1, dir: -1 }];
    this.groups = [];
    for (const k of kinds) {
      const body = new THREE.InstancedMesh(k.g.body, bodyMat, k.n), lights = new THREE.InstancedMesh(k.g.lights, lightMat, k.n);
      body.castShadow = true; body.frustumCulled = false; lights.frustumCulled = false;
      const items = [];
      for (let i = 0; i < k.n; i++) {
        const lane = lanes[(rnd() * 4) | 0];
        const small = k.g === kinds[3]?.g || k.g === kinds[4]?.g;
        items.push({ x: rr(-220, 220, rnd), z: lane.z + (small ? rr(-1, 1, rnd) : 0), dir: lane.dir, v: rr(k.v[0], k.v[1], rnd), bob: rnd() * 6 });
      }
      scene.add(body, lights);
      this.groups.push({ body, lights, items });
    }
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.up = new THREE.Vector3(0, 1, 0); this.p = new THREE.Vector3(); this.one = new THREE.Vector3(1, 1, 1);
    this.update(0);
  }
  update(dt) {
    for (const g of this.groups) {
      g.items.forEach((it, i) => {
        it.x += it.v * it.dir * dt;
        if (it.x > 230) it.x = -230; if (it.x < -230) it.x = 230;
        this.p.set(it.x, 0, it.z);
        this.q.setFromAxisAngle(this.up, it.dir > 0 ? 0 : Math.PI);
        this.m.compose(this.p, this.q, this.one);
        g.body.setMatrixAt(i, this.m); g.lights.setMatrixAt(i, this.m);
      });
      g.body.instanceMatrix.needsUpdate = true; g.lights.instanceMatrix.needsUpdate = true;
    }
  }
  /** For the guided tour / audio: nearest vehicle distance to a point. */
  nearest(x, z) {
    let best = 1e9;
    for (const g of this.groups) for (const it of g.items) best = Math.min(best, Math.hypot(it.x - x, it.z - z));
    return best;
  }
}
