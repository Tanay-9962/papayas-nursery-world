// Z3 open display bed field and the rear stock beds: thousands of polybags in colour blocks.
// Near beds (< ~28 m) are fully instanced pots + plants; far beds swap to one textured box each.
import * as THREE from 'three';
import { mulberry32, rr, StaticBatch } from './util.js';
import { instanced, polybagGeo, polybagMat, BED_TYPES } from './plants.js';
import { FLORA, floraGeo, leafMat, flowerMat, flowerGeoCached } from './flora.js';
import { addCollider } from './colliders.js';
import { M } from './world.js';
import * as T from './textures.js';

export const beds = [];   // {x0,x1,z0,z1,type,near:[meshes], cx, cz, farIdx}

const ROWS_Z = [[19.5, 23.5], [14, 18], [8, 12], [2.5, 6.5], [-3.5, 0.5], [-9, -5], [-15, -11], [-20, -16.5]];
const COLS_X = [[-37.5, -25], [-23, -12.4], [-10.6, -0.8], [3.8, 15.6], [17.6, 29.5]];
const PLAN = [
  ['marigold', 'shevantiW', 'salvia', 'shevanti', 'hibiscus'],
  ['vinca', 'salvia', 'shevanti', 'bougain', 'shevantiP'],
  ['green', 'shevanti', 'petunia', 'salvia', 'marigold'],
  ['shevantiP', 'hibiscus', 'shevantiW', 'green', 'vinca'],
  ['salvia', 'marigold', 'poinsettia', 'shevantiP', 'shevanti'],
  ['shevanti', 'acalypha', 'vinca', 'marigold', 'green'],
  ['hibiscus', 'shevantiW', 'salvia', 'petunia', 'bougain'],
  ['green', 'young', 'shevanti', 'green', 'salvia'],
];
const REAR = [
  { x0: -37, x1: -24, z0: -26.5, z1: -22.6, type: 'young' }, { x0: -22, x1: -9, z0: -26.5, z1: -22.6, type: 'green' },
  { x0: -7, x1: -0.8, z0: -26.5, z1: -22.6, type: 'young' }, { x0: 3.8, x1: 16, z0: -26.5, z1: -22.6, type: 'young' },
  { x0: 18, x1: 30, z0: -26.5, z1: -22.6, type: 'green' },
  { x0: -37, x1: -24, z0: -33.5, z1: -28.5, type: 'green' }, { x0: -22, x1: -9, z0: -33.5, z1: -28.5, type: 'young' },
  { x0: -7, x1: -0.8, z0: -33.5, z1: -28.5, type: 'green' }, { x0: 3.8, x1: 16, z0: -33.5, z1: -28.5, type: 'young' },
  { x0: 18, x1: 30, z0: -33.5, z1: -28.5, type: 'young' },
];

let _layout;
export function bedLayout() {
  if (_layout) return _layout;
  const list = [];
  const rnd = mulberry32(321);
  ROWS_Z.forEach(([z0, z1], r) => COLS_X.forEach(([x0, x1], c) => {
    const j0 = rr(-0.3, 0.3, rnd), j1 = rr(-0.3, 0.3, rnd);
    list.push({ x0: x0 + (c === 3 ? 0 : j0), x1: x1 + (c === 2 ? 0 : j1), z0, z1, type: PLAN[r][c], row: r, col: c, brickEdge: rnd() < 0.42 });
  }));
  REAR.forEach(b => list.push({ ...b, rear: true, brickEdge: false }));
  return (_layout = list);
}

/** Far-LOD texture: top half = leaves + flower dots seen from above; bottom half = side view (bags + leaves). */
function farTex(type) {
  const spec = BED_TYPES[type];
  const leaf = new THREE.Color(spec.arch[1].leaf || '#4b8a36').convertLinearToSRGB();
  const L = (k) => `rgb(${Math.min(255, leaf.r * 255 * k) | 0},${Math.min(255, leaf.g * 255 * k) | 0},${Math.min(255, leaf.b * 255 * k) | 0})`;
  const W = 512, H = 128, rnd = mulberry32(type.length * 17);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  // top (canvas y 0..64): mounds as blobs on a 40×11 grid
  g.fillStyle = '#3b2a1e'; g.fillRect(0, 0, W, 64);
  for (let i = 0; i < 40; i++) for (let k = 0; k < 11; k++) {
    const x = (i + 0.5) * W / 40, y = (k + 0.5) * 64 / 11;
    g.fillStyle = L(0.7 + rnd() * 0.5); g.beginPath(); g.arc(x + rr(-1, 1, rnd), y, 6.2, 0, 7); g.fill();
    g.fillStyle = L(1.15); g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.6, 0, 7); g.fill();
    if (spec.far.length) for (let d = 0; d < 9; d++) if (rnd() < Math.min(0.95, spec.fd * 1.6)) { g.fillStyle = spec.far[(rnd() * spec.far.length) | 0]; g.beginPath(); g.arc(x + rr(-4, 4, rnd), y + rr(-3, 3, rnd), 1.5 + rnd(), 0, 7); g.fill(); }
  }
  // side (canvas y 64..128): leaves above, black bags with rims below
  g.fillStyle = L(0.6); g.fillRect(0, 64, W, 64);
  for (let i = 0; i < 260; i++) { g.fillStyle = L(0.6 + rnd() * 0.6); g.beginPath(); g.arc(rnd() * W, 64 + rnd() * 34, 3 + rnd() * 4, 0, 7); g.fill(); }
  if (spec.far.length) for (let i = 0; i < 120 * spec.fd; i++) { g.fillStyle = spec.far[(rnd() * spec.far.length) | 0]; g.beginPath(); g.arc(rnd() * W, 64 + rnd() * 26, 2 + rnd() * 1.5, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) {
    const x = i * W / 40;
    g.fillStyle = '#141414'; g.fillRect(x + 1, 98, W / 40 - 2, 30);
    g.fillStyle = '#2c2c2b'; g.fillRect(x + 1, 98, W / 40 - 2, 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function farGeo() {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uv = g.attributes.uv;
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v, u0 = uv.getX(i), v0 = uv.getY(i);
    if (f === 2) uv.setXY(i, u0, 0.5 + v0 * 0.5);           // top
    else if (f === 3) uv.setXY(i, 0.5, 0.75);               // bottom (unseen)
    else uv.setXY(i, f < 2 ? u0 * 0.3 : u0, v0 * 0.5);        // sides; short ends use a slice
  }
  return g;
}

export function buildBeds(scene, quality) {
  const rnd = mulberry32(2024);
  const bagGeo = polybagGeo();
  const bagMat = polybagMat();
  const stakeList = [], tagList = [], flagList = [];
  const edgeBatch = new StaticBatch();
  const density = quality.low ? 0.75 : 1;
  const layout = bedLayout();
  const fg = farGeo();
  const farMeshes = {};
  for (const type of new Set(layout.map(b => b.type))) {
    const n = layout.filter(b => b.type === type).length;
    const m = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ map: farTex(type), roughness: 0.95 }), n);
    m.castShadow = true; m.receiveShadow = true; m.count = 0; m.frustumCulled = false; m.name = 'far-' + type;
    scene.add(m); farMeshes[type] = m;
  }

  const aoTex = (() => {                     // soft contact shadow under each bed
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 32, 4, 64, 32, 64); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 64); return new THREE.CanvasTexture(c);
  })();
  const aoMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1a0e06', alphaMap: aoTex, transparent: true, opacity: 0.38, depthWrite: false }), layout.length);
  aoMesh.renderOrder = 1; scene.add(aoMesh);
  const lm = leafMat(), fm = flowerMat();
  const _c = new THREE.Color();
  layout.forEach((b, bi) => {
    const spec = BED_TYPES[b.type], fl = FLORA[b.type];
    const tall = !!fl.tall;
    const pitch = (tall ? 0.44 : b.rear ? 0.3 : 0.33) / density;
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    aoMesh.setMatrixAt(bi, new THREE.Matrix4().makeScale(w + 1.2, 1, d + 1.2).setPosition((b.x0 + b.x1) / 2, 0.012, (b.z0 + b.z1) / 2));
    const nx = Math.floor(w / pitch), nz = Math.floor(d / pitch);
    const ox = b.x0 + (w - (nx - 1) * pitch) / 2, oz = b.z0 + (d - (nz - 1) * pitch) / 2;
    const bags = [], plants = [], flowers = [];
    const ph = rnd() * 10;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      if (rnd() < 0.03) continue;                                          // gaps where plants were sold
      const x = ox + i * pitch + rr(-0.03, 0.03, rnd), z = oz + k * pitch + rr(-0.03, 0.03, rnd);
      const r = tall ? rr(0.15, 0.19, rnd) : rr(0.13, 0.16, rnd);
      const h = r * rr(1.7, 2.0, rnd);
      const edge = i < 2 || k < 2 || i >= nx - 2 || k >= nz - 2;
      const tilt = rnd() < 0.05 ? rr(-0.22, 0.22, rnd) : rr(-0.04, 0.04, rnd);
      if (edge || rnd() < 0.2) bags.push({ x, z, sx: r, sy: h, sz: r, ry: rnd() * 6, tx: tilt, tz: rr(-.04, .04, rnd) });
      if (rnd() < 0.035) continue;                                         // a few flowerless / empty pots
      const s = rr(0.8, 1.2, rnd);
      const py = h * 0.9;
      // subtle colour drift across the bed + per-plant jitter (never flat)
      const drift = 0.06 * Math.sin(x * 0.45 + ph) + 0.05 * Math.sin(z * 0.9 + ph * 2);
      _c.setHSL(0.27 + drift * 0.15 + rr(-0.015, 0.015, rnd), 0.12, 0.9 + drift + rr(-0.06, 0.05, rnd));
      const ry = rnd() * 6.283;
      plants.push({ x: x + tilt * 0.3, y: py, z, s, sy: s * rr(0.85, 1.2, rnd), ry, tx: rr(-0.08, 0.08, rnd) + tilt * .5, tz: rr(-0.08, 0.08, rnd), color: _c.clone() });
      if (fl.flowers) {
        const [ftype, fsize, fmin, fmax, cols] = fl.flowers;
        const nf = Math.round(rr(fmin, fmax + 0.99, rnd));
        const top = fl.leaves.height * s;
        for (let f = 0; f < nf; f++) {
          let a = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * fl.leaves.spread * s * 0.9;
          let fy = py + top * (ftype === 'spike' ? rr(0.45, 0.8, rnd) : rr(0.75, 1.05, rnd)) + (ftype === 'spike' ? 0 : 0.03);
          if (fl.leaves.form === 'ball') {          // flowers sit on the dome surface
            const dy = 0.3 + 0.7 * rnd(), r2 = Math.sqrt(1 - dy * dy);
            const R = fl.leaves.spread * s * 0.95;
            rad = r2 * R; fy = py + fl.leaves.height * 0.45 * s + dy * R * 0.95;
          }
          const base = new THREE.Color(cols[(rnd() * cols.length) | 0]);
          const hsl = {}; base.getHSL(hsl);
          const col = new THREE.Color().setHSL(hsl.h + rr(-0.012, 0.012, rnd), Math.max(0, hsl.s * rr(0.78, 0.95, rnd)), Math.min(1, hsl.l * rr(0.9, 1.06, rnd)));
          flowers.push({ x: x + Math.cos(a) * rad, y: fy, z: z + Math.sin(a) * rad, s: rr(0.8, 1.2, rnd), ry: rnd() * 6, tx: rr(-0.35, 0.35, rnd), tz: rr(-0.35, 0.35, rnd), color: col });
        }
      }
    }
    // shuffle flowers so that the first half is a random subset (used at mid distance)
    for (let i = flowers.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [flowers[i], flowers[j]] = [flowers[j], flowers[i]]; }
    const bagMesh = instanced(bagGeo, bagMat, bags, { cast: true, hueJitter: -1 });
    const hiMesh = instanced(floraGeo(b.type, true), lm, plants, { cast: !quality.low, hueJitter: 0 });
    const loMesh = instanced(floraGeo(b.type, false), lm, plants, { cast: !quality.low, hueJitter: 0 });
    const flMesh = flowers.length ? instanced(flowerGeoCached(fl.flowers[0], fl.flowers[1]), fm, flowers, { cast: false, hueJitter: 0 }) : null;
    const near = [bagMesh, hiMesh, loMesh]; if (flMesh) near.push(flMesh);
    near.forEach(m => { m.visible = false; m.name = b.type; scene.add(m); });
    if (b.brickEdge) {
      const E = 0.15;
      edgeBatch.box(M.brick, w + 0.3, E, 0.12, (b.x0 + b.x1) / 2, E / 2, b.z0 - 0.15, 0, { uvScale: 0.96 });
      edgeBatch.box(M.brick, w + 0.3, E, 0.12, (b.x0 + b.x1) / 2, E / 2, b.z1 + 0.15, 0, { uvScale: 0.96 });
      edgeBatch.box(M.brick, 0.12, E, d + 0.3, b.x0 - 0.15, E / 2, (b.z0 + b.z1) / 2, 0, { uvScale: 0.96 });
      edgeBatch.box(M.brick, 0.12, E, d + 0.3, b.x1 + 0.15, E / 2, (b.z0 + b.z1) / 2, 0, { uvScale: 0.96 });
    }
    if (!b.rear) {
      const n = 2 + (rnd() * 3 | 0);
      for (let i = 0; i < n; i++) {
        const x = b.x0 + 0.5 + rnd() * (w - 1), z = rnd() < .5 ? b.z0 - 0.05 : b.z1 + 0.05;
        const h = rr(0.85, 1.15, rnd), lean = rr(-0.08, 0.08, rnd);
        stakeList.push({ x, z, sy: h, s: 1, tx: lean, tz: rr(-.06, .06, rnd) });
        tagList.push({ x, y: h * 0.82, z: z + (z < b.z0 ? -0.02 : 0.02), ry: 0, s: 1 });
        flagList.push({ x: x + 0.07, y: h - 0.04, z, ry: rnd() * 0.6, s: 1 });
      }
    }
    const pad = b.brickEdge ? 0.2 : 0.08;
    addCollider(b.x0 - pad, b.x1 + pad, b.z0 - pad, b.z1 + pad, 'bed');
    const far = farMeshes[b.type];
    const farH = tall ? 0.72 : b.type === 'salvia' ? 0.52 : 0.46;
    beds.push({ ...b, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, bagMesh, hiMesh, loMesh, flMesh, flN: flowers.length, far, farH, state: null });
  });
  aoMesh.instanceMatrix.needsUpdate = true;
  edgeBatch.build(scene, 'bed-edges');

  const stakeGeo = new THREE.CylinderGeometry(0.009, 0.012, 1, 4).translate(0, 0.5, 0);
  const tagGeo = new THREE.BoxGeometry(0.11, 0.07, 0.004);
  const flagGeo = new THREE.PlaneGeometry(0.12, 0.07).translate(0.06, 0, 0);
  scene.add(instanced(stakeGeo, M.bamboo, stakeList, { hueJitter: -1 }));
  scene.add(instanced(tagGeo, M.tag, tagList, { hueJitter: -1 }));
  scene.add(instanced(flagGeo, M.flag, flagList, { hueJitter: -1 }));

  const shev = beds.find(b => b.type === 'shevanti' && b.row === 0);
  if (shev) {
    const tex = T.signBoard(['शेवंती · Shevanti'], { w: 768, h: 192, bg: '#f4efe2', fg: '#0B5D1E', border: '#019645', grain: false, font: '700 96px "Noto Sans Devanagari"' });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.225), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    board.position.set(shev.x0 + 0.9, 0.75, shev.z1 + 0.12); board.castShadow = true;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), M.bamboo); post.position.set(shev.x0 + 0.9, 0.35, shev.z1 + 0.1);
    scene.add(board, post);
  }
  updateBedLOD(new THREE.Vector3(0, 1.6, 40), 0, true);
}

const _m = new THREE.Matrix4();
let lodTimer = 0;
export const bedLOD = { hi: 8, near: 24, forceLo: false };
/** Three levels per bed: hi leaves (< 8 m), lo leaves + half the flowers (< 28 m), one textured box beyond. */
export function updateBedLOD(cam, dt, force = false) {
  if (!beds.length) return;
  lodTimer -= dt; if (!force && lodTimer > 0) return; lodTimer = 0.2;
  const overview = cam.y > 20;
  let farChanged = false;
  for (const b of beds) {
    const dx = Math.max(b.x0 - cam.x, 0, cam.x - b.x1), dz = Math.max(b.z0 - cam.z, 0, cam.z - b.z1), d2 = dx * dx + dz * dz;
    const st = overview || d2 > bedLOD.near * bedLOD.near ? 'far' : (!bedLOD.forceLo && d2 < bedLOD.hi * bedLOD.hi ? 'hi' : 'lo');
    if (st === b.state) continue;
    if ((st === 'far') !== (b.state === 'far')) farChanged = true;
    b.state = st;
    b.bagMesh.visible = st !== 'far';
    b.hiMesh.visible = st === 'hi'; b.loMesh.visible = st === 'lo';
    if (b.flMesh) { b.flMesh.visible = st !== 'far'; b.flMesh.count = st === 'hi' ? b.flN : Math.ceil(b.flN * 0.4); }
  }
  if (!farChanged && !force) return;
  const counts = new Map();
  for (const b of beds) {
    if (b.state !== 'far') continue;
    const i = counts.get(b.far) || 0;
    _m.makeScale(b.x1 - b.x0, b.farH, b.z1 - b.z0).setPosition(b.cx, 0, b.cz);
    b.far.setMatrixAt(i, _m); counts.set(b.far, i + 1);
  }
  for (const b of beds) { b.far.count = counts.get(b.far) || 0; b.far.instanceMatrix.needsUpdate = true; }
}
