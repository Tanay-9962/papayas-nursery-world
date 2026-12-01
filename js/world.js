// Ground, road, boundary, neighbours and the brick entrance.
import * as THREE from 'three';
import * as T from './textures.js';
import { StaticBatch, scaleBoxUV, mulberry32, rr, paint, merge } from './util.js';
import { addCollider, addBoxCollider, addSurface } from './colliders.js';
import { bedLayout } from './beds.js';
import { LODPlants, heroBushGeo, leafMat } from './flora.js';
import { archetype, instanced, rainTreeGeo, treeMats, treeBillboard, palmGeo, palmMats, polybagGeo, polybagMat } from './plants.js';

export const M = {};   // shared materials
export function materials() {
  if (M.brick) return M;
  const b = T.brick();
  M.brick = new THREE.MeshStandardMaterial({ map: b.map, bumpMap: b.bump, bumpScale: 1.2, roughness: 0.92, color: '#ffffff' });
  M.brickCap = new THREE.MeshStandardMaterial({ map: b.map, bumpMap: b.bump, bumpScale: 1.2, roughness: 0.92, color: '#a88b80' });
  M.charcoal = new THREE.MeshStandardMaterial({ map: T.charcoal(), roughness: 0.95 });
  M.earth = new THREE.MeshStandardMaterial({ map: T.earth(), roughness: 1, vertexColors: true });
  M.dust = new THREE.MeshStandardMaterial({ map: T.dust(), roughness: 1, vertexColors: true });
  M.pavers = new THREE.MeshStandardMaterial({ map: T.pavers(), roughness: 0.85, color: '#ffffff' });
  M.asphalt = new THREE.MeshStandardMaterial({ map: T.asphalt(), roughness: 0.92 });
  M.kerb = new THREE.MeshStandardMaterial({ color: '#b9b2a4', roughness: 0.9 });
  M.kerbStripe = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.9 });
  M.iron = new THREE.MeshStandardMaterial({ color: '#1d1d1d', roughness: 0.55, metalness: 0.5 });
  M.pipe = new THREE.MeshStandardMaterial({ color: '#A7ADB0', roughness: 0.4, metalness: 0.6 });
  M.whitePaint = new THREE.MeshStandardMaterial({ color: '#efeee8', roughness: 0.6, metalness: 0.2 });
  M.facadeCream = new THREE.MeshStandardMaterial({ map: T.facade('#E8E1D3'), roughness: 0.95 });
  M.facadeBlue = new THREE.MeshStandardMaterial({ map: T.facade('#C9D6DE'), roughness: 0.95 });
  M.facadeOld = new THREE.MeshStandardMaterial({ map: T.facade('#D9CDB4'), roughness: 0.95 });
  M.roofSlab = new THREE.MeshStandardMaterial({ color: '#b8b1a3', roughness: 1 });
  M.tankBlack = new THREE.MeshStandardMaterial({ color: '#202020', roughness: 0.6 });
  M.tankBlue = new THREE.MeshStandardMaterial({ color: '#2f5f9e', roughness: 0.6 });
  M.soil = new THREE.MeshStandardMaterial({ color: '#4A3626', roughness: 1 });
  M.bamboo = new THREE.MeshStandardMaterial({ color: '#c9b47e', roughness: 0.8 });
  M.tag = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 0.7 });
  M.flag = new THREE.MeshStandardMaterial({ color: '#019645', roughness: 0.7, side: THREE.DoubleSide });
  return M;
}

/* ============================== ground & road ============================== */
export function buildGround(scene) {
  materials();
  // --- compound earth, vertex-tinted: wet hose patches, paler dry crust, darker under beds
  const W = 140, D = 70;
  const g = new THREE.PlaneGeometry(W, D, 140, 70);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, uv = g.attributes.uv;
  const col = new Float32Array(p.count * 3);
  const wet = [[21, 18.8, 2.2], [26, 18.6, 1.4], [-6, 10, 4], [2, -4, 3.5], [-22, 14, 3], [12, 3, 3], [-30, -8, 4], [20, -14, 3], [5, 19, 2.5], [-14, -15, 3]];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    uv.setXY(i, (x + 70) / 4, (z + 35) / 4);
    let k = 1 + 0.06 * Math.sin(x * 0.13 + z * 0.07) + 0.05 * Math.sin(x * 0.41 - z * 0.33) + 0.04 * Math.sin(z * 0.6 + x * 0.05);
    for (const [wx, wz, wr] of wet) { const d = Math.hypot(x - wx, z - wz); if (d < wr) k -= 0.28 * (1 - d / wr) ** 1.5; }
    // watered earth: darker, redder around and under every bed
    for (const b of bedLayout()) {
      const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1), d = Math.hypot(dx, dz);
      if (d < 1.1) { k -= 0.2 * (1 - d / 1.1); break; }
    }
    // main spine: trodden, slightly paler and smoother
    if (x > -0.2 && x < 3.2 && z > -35 && z < 27) k += 0.05;
    col[i * 3] = k; col[i * 3 + 1] = k * 0.98; col[i * 3 + 2] = k * 0.96;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ground = new THREE.Mesh(g, M.earth);
  ground.receiveShadow = true; ground.name = 'ground';
  scene.add(ground);

  // --- outer land (dusty, fades into haze)
  const og = new THREE.PlaneGeometry(900, 900, 1, 1); og.rotateX(-Math.PI / 2);
  const ouv = og.attributes.uv; for (let i = 0; i < ouv.count; i++) ouv.setXY(i, ouv.getX(i) * 900 / 6, ouv.getY(i) * 900 / 6);
  paint(og, '#ffffff');
  const outer = new THREE.Mesh(og, new THREE.MeshStandardMaterial({ map: T.dust(), color: '#8d9a7e', roughness: 1, vertexColors: true })); outer.position.y = -0.03; outer.receiveShadow = true;
  scene.add(outer);

  // --- lay-by (dusty compacted earth under trees), z 35..42
  const lg = new THREE.PlaneGeometry(150, 7, 75, 4); lg.rotateX(-Math.PI / 2);
  const lp = lg.attributes.position, luv = lg.attributes.uv, lc = new Float32Array(lp.count * 3);
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i);
    luv.setXY(i, x / 5, z / 5);
    const k = 1 + 0.07 * Math.sin(x * 0.21) + 0.05 * Math.sin(x * 0.7 + z) - (Math.abs(z) < 1.2 ? 0.05 : 0);
    lc[i * 3] = k; lc[i * 3 + 1] = k; lc[i * 3 + 2] = k;
  }
  lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const layby = new THREE.Mesh(lg, M.dust); layby.position.set(5, 0.005, 38.5); layby.receiveShadow = true;
  scene.add(layby);

  // --- Trambakeshwar Road, 4 lanes, z 42..56
  const rg = new THREE.PlaneGeometry(900, 14); rg.rotateX(-Math.PI / 2);
  const ruv = rg.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * 900 / 28, ruv.getY(i));
  const road = new THREE.Mesh(rg, M.asphalt); road.position.set(0, 0.02, 49); road.receiveShadow = true;
  scene.add(road);
  const sb = new StaticBatch();
  // kerbs with black-and-white paint (classic Indian road kerb)
  for (let x = -300; x < 300; x += 1) {
    const mat = (Math.floor(x) % 2 === 0) ? M.kerb : M.kerbStripe;
    sb.box(mat, 1, 0.18, 0.25, x + 0.5, 0.09, 41.9, 0, { cast: false });
    sb.box(mat, 1, 0.18, 0.25, x + 0.5, 0.09, 56.1, 0, { cast: false });
  }
  // footpath on the far side
  sb.box(M.kerb, 600, 0.12, 3, 0, 0.06, 57.7, 0, { cast: false });
  sb.build(scene, 'road');

  addSurface(-10, 12, 27, 37.2, 'pavers', 3);
  addSurface(-300, 300, 41.8, 60, 'road', 2);
  // stop the player wandering into traffic or out into the city
  addCollider(-80, 80, 41.6, 42.2, 'kerb');
  addCollider(-80, -45.2, 35.2, 41.6, 'laybyW');
  addCollider(70.3, 80, 35.2, 41.6, 'laybyE');
}

/* ============================== boundary walls ============================== */
export function buildBoundary(scene) {
  const sb = new StaticBatch();
  const H = 2.2, T2 = 0.25;
  const wall = (mat, x0, x1, z0, z1) => {
    const w = Math.max(Math.abs(x1 - x0), T2), d = Math.max(Math.abs(z1 - z0), T2);
    sb.box(mat, w, H, d, (x0 + x1) / 2, H / 2, (z0 + z1) / 2, 0, { uvScale: mat === M.brick ? 0.96 : 3 });
    addCollider(Math.min(x0, x1) - T2 / 2, Math.max(x0, x1) + T2 / 2, Math.min(z0, z1) - T2 / 2, Math.max(z0, z1) + T2 / 2, 'wall');
  };
  // front (brick): leave gaps for the entrance (x −9.1 … 11.1 handled by sign walls) and the service gate (62…67)
  wall(M.brick, -70, -9.1, 35, 35);
  wall(M.brick, 11.1, 62, 35, 35);
  wall(M.brick, 67, 70, 35, 35);
  // brick coping on the front wall
  for (const [a, b] of [[-70, -9.1], [11.1, 62], [67, 70]]) sb.box(M.brickCap, b - a, 0.09, 0.34, (a + b) / 2, H + 0.045, 35, 0, { uvScale: 0.96 });
  // charcoal walls elsewhere
  wall(M.charcoal, -70, 70, -35, -35);
  wall(M.charcoal, -70, -70, -35, 35);
  wall(M.charcoal, 70, 70, -35, 35);
  // service gate: grey sheet-metal sliding gate, shut
  for (let i = 0; i < 2; i++) sb.box(M.iron, 2.5, 2.0, 0.08, 63.25 + i * 2.5, 1.05, 35.05, 0);
  for (const x of [62, 67]) sb.box(M.brick, 0.5, 2.6, 0.5, x, 1.3, 35, 0, { uvScale: 0.96 });
  addCollider(62, 67, 34.9, 35.2, 'svcgate');
  sb.build(scene, 'boundary');
}

/* ============================== neighbours: G+2 … G+4 apartments, varied colours ============================== */
const FACADE_COLS = ['#E8E1D3', '#EFE3B8', '#D6D6D2', '#E9C9AE', '#C9D6DE', '#E6D9BE', '#F0DCC0', '#DADFD8'];
export function buildNeighbours(scene, env) {
  const rnd = mulberry32(404);
  const sb = new StaticBatch();
  const mats = FACADE_COLS.map(c => { const t = T.facade(c); const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, emissive: '#ffffff', emissiveMap: t.userData.lit, emissiveIntensity: 0 }); env && env.glow(m, 0, 0.55); return m; });
  const rail = new THREE.MeshStandardMaterial({ color: '#4a4f52', roughness: 0.6, metalness: 0.4 });
  const blocks = [];
  // [x, z, w, d, floors, faceDir] faceDir = direction the main facade faces (towards the nursery)
  for (let x = -100; x < 100;) { const w = rr(11, 20, rnd); blocks.push([x + w / 2, -48 - rr(0, 10, rnd), w, rr(10, 14, rnd), 3 + (rnd() * 3 | 0), 1]); x += w + rr(3, 8, rnd); }
  for (let z = -45; z < 32;) { const d = rr(11, 18, rnd); blocks.push([-86 - rr(0, 10, rnd), z + d / 2, rr(11, 16, rnd), d, 3 + (rnd() * 3 | 0), 2]); z += d + rr(3, 7, rnd); }
  for (let z = -45; z < 32;) { const d = rr(11, 18, rnd); blocks.push([86 + rr(0, 10, rnd), z + d / 2, rr(11, 16, rnd), d, 3 + (rnd() * 3 | 0), 3]); z += d + rr(3, 7, rnd); }
  for (let x = -120; x < 120;) { const w = rr(10, 17, rnd); blocks.push([x + w / 2, 70 + rr(0, 8, rnd), w, rr(10, 13, rnd), 2 + (rnd() * 3 | 0), 0]); x += w + rr(4, 10, rnd); }
  for (const [x, z, w, d, floors, face] of blocks) {
    const h = floors * 3 + 0.6;
    const mi = (rnd() * mats.length) | 0, mat = mats[mi];
    const g = new THREE.BoxGeometry(w, h, d);
    scaleBoxUV(g, w, h, d, 1);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 12);
    sb.add(g, mat, new THREE.Matrix4().makeTranslation(x, h / 2, z));
    sb.box(mat, w + 0.3, 0.9, d + 0.3, x, h + 0.45, z, 0, { uvScale: 4 });           // parapet
    // balconies on the facade facing the nursery
    const nx = face === 0 ? 0 : face === 1 ? 0 : face === 2 ? 1 : -1, nz = face === 0 ? -1 : face === 1 ? 1 : 0;
    const along = nz !== 0 ? w : d;
    for (let f = 1; f < floors; f++) {
      for (let b = -along / 2 + 2.5; b < along / 2 - 2; b += 4.2) {
        if (rnd() < 0.45) continue;
        const bx = x + (nz !== 0 ? b : nx * (w / 2 + 0.6)), bz = z + (nz !== 0 ? nz * (d / 2 + 0.6) : b);
        const bw = nz !== 0 ? 2.6 : 1.2, bd = nz !== 0 ? 1.2 : 2.6;
        sb.box(mat, bw, 0.15, bd, bx, f * 3, bz, 0, { uvScale: 4, cast: false });
        sb.box(rail, nz !== 0 ? bw : 0.05, 0.9, nz !== 0 ? 0.05 : bd, bx + nx * 0.58, f * 3 + 0.5, bz + nz * 0.58, 0, { cast: false });
      }
    }
    // rooftop water tanks (black Sintex, a few blue/white), stair cabin
    const nt = 1 + (rnd() * 3 | 0);
    for (let i = 0; i < nt; i++) {
      const tg = new THREE.CylinderGeometry(0.75, 0.8, 1.6, 10);
      const tm = rnd() < .6 ? M.tankBlack : rnd() < .5 ? M.tankBlue : M.whitePaint;
      sb.add(tg, tm, new THREE.Matrix4().makeTranslation(x + rr(-w / 3, w / 3, rnd), h + 1.7, z + rr(-d / 3, d / 3, rnd)));
    }
    if (rnd() < .6) sb.box(mat, 3, 2.6, 3, x + rr(-w / 4, w / 4, rnd), h + 1.3, z + rr(-d / 4, d / 4, rnd), 0, { uvScale: 4 });
  }
  sb.build(scene, 'neighbours');
  buildOuterCity(scene, env);
}

/** Low-poly blocks and tree clumps out to the fog, so the overview never shows a void. */
function buildOuterCity(scene, env) {
  const rnd = mulberry32(707);
  const boxes = [], clumps = [];
  for (let i = 0; i < 520; i++) {
    const a = rnd() * Math.PI * 2, r = 115 + Math.pow(rnd(), 0.8) * 300;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
    if (z > 41 && z < 58) continue;                  // keep the road clear
    if (rnd() < 0.55) { clumps.push({ x, z, s: rr(4, 10, rnd), sy: rr(3, 7, rnd) }); continue; }
    const w = rr(8, 20, rnd), d = rr(8, 16, rnd), h = (2 + (rnd() * 4 | 0)) * 3;
    boxes.push({ x, z, w, d, h, ry: (rnd() < .5 ? 0 : 0.6) + (rnd() - .5) * 0.2, c: FACADE_COLS[(rnd() * FACADE_COLS.length) | 0] });
  }
  const tex = T.facade('#ffffff');
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, color: '#c9c6bd', emissive: '#ffffff', emissiveMap: tex.userData.lit, emissiveIntensity: 0 });
  env && env.glow(mat, 0, 0.4);
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1);
  const im = new THREE.InstancedMesh(geo, mat, boxes.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  boxes.forEach((b, i) => { m.compose(new THREE.Vector3(b.x, 0, b.z), q.setFromEuler(e.set(0, b.ry, 0)), new THREE.Vector3(b.w, b.h, b.d)); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(b.c)); });
  im.receiveShadow = false; scene.add(im);
  const cg = new THREE.IcosahedronGeometry(1, 1).translate(0, 0.8, 0);
  const cm = new THREE.MeshStandardMaterial({ color: '#56743d', roughness: 1, flatShading: true });
  const ci = new THREE.InstancedMesh(cg, cm, clumps.length);
  clumps.forEach((c, i) => { m.compose(new THREE.Vector3(c.x, 0, c.z), q.identity(), new THREE.Vector3(c.s, c.sy, c.s)); ci.setMatrixAt(i, m); ci.setColorAt(i, new THREE.Color().setHSL(0.26 + (rnd() - .5) * .05, 0.35, 0.3 + rnd() * 0.15)); });
  scene.add(ci);
}

/* ============================== trees (with billboard LOD beyond 60 m) ============================== */
const TREE_V = [[901, 12, 14], [918, 11, 12.5], [935, 13, 15]];   // seed, height, spread
export const treeLOD = { groups: [], bb: null, items: [], timer: 0 };
/** Place rain trees/gulmohar from a list [x,z,variant,scale,rot]. */
export function buildTrees(scene, list) {
  const mats = treeMats();
  const all = [];
  for (let v = 0; v < TREE_V.length; v++) {
    const items = list.filter(t => t[2] === v).map(([x, z, , s = 1, r = 0]) => ({ x, z, s, ry: r, v }));
    if (!items.length) continue;
    const geo = rainTreeGeo(...TREE_V[v]);
    const g = { items, meshes: [] };
    for (const [part, mat, opts] of [['trunk', mats.trunk, { cast: true, hueJitter: -1 }], ['mass', mats.mass, { cast: true, receive: false, hueJitter: 0.05 }], ['spray', mats.spray, { cast: true, receive: false, hueJitter: 0.05 }]]) {
      const m = instanced(geo[part], mat, items, opts);
      m.frustumCulled = false;                   // instances move between near/far sets
      scene.add(m); g.meshes.push(m);
    }
    treeLOD.groups.push(g); all.push(...items);
  }
  const bb = treeBillboard();
  treeLOD.bb = new THREE.InstancedMesh(bb.geo, bb.mat, all.length);
  treeLOD.bb.castShadow = true; treeLOD.bb.frustumCulled = false; treeLOD.bb.count = 0;
  scene.add(treeLOD.bb);
  treeLOD.items = all;
  for (const [x, z, , s = 1] of list) if (Math.abs(x) < 70 && Math.abs(z) < 42) addBoxCollider(x, z, 0.9 * s, 0.9 * s, 0, 'tree');
}
const _tm = new THREE.Matrix4(), _tq = new THREE.Quaternion(), _ts = new THREE.Vector3(), _tp = new THREE.Vector3(), _ty = new THREE.Vector3(0, 1, 0);
export function updateTreeLOD(cam, dt, far = 60) {
  if (!treeLOD.bb) return;
  if (cam.y > 20) far = 1e4;            // overview: full trees everywhere
  treeLOD.timer -= dt; if (treeLOD.timer > 0) return; treeLOD.timer = 0.25;
  // skip the rewrite unless the camera moved a few metres or crossed between eye level and overview
  const ov = cam.y > 20, lc = treeLOD.lastCam;
  if (lc && lc.ov === ov && (lc.x - cam.x) ** 2 + (lc.z - cam.z) ** 2 < 9) return;
  treeLOD.lastCam = { x: cam.x, z: cam.z, ov };
  const f2 = far * far; let nb = 0;
  for (const g of treeLOD.groups) {
    let n = 0;
    for (const it of g.items) {
      const dx = it.x - cam.x, dz = it.z - cam.z;
      _tp.set(it.x, 0, it.z);
      if (dx * dx + dz * dz < f2) {
        _tq.setFromAxisAngle(_ty, it.ry); _ts.setScalar(it.s); _tm.compose(_tp, _tq, _ts);
        for (const m of g.meshes) m.setMatrixAt(n, _tm);
        n++;
      } else {
        const [, h, sp] = TREE_V[it.v];
        _tq.setFromAxisAngle(_ty, Math.atan2(dx, dz)); _ts.set(sp * it.s * 1.05, h * it.s, sp * it.s * 1.05); _tm.compose(_tp, _tq, _ts);
        treeLOD.bb.setMatrixAt(nb++, _tm);
      }
    }
    for (const m of g.meshes) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
  treeLOD.bb.count = nb; treeLOD.bb.instanceMatrix.needsUpdate = true;
}
const palmVariants = {};
export function buildPalms(scene, list) {
  // list: [x,z,kind,height]
  const mats = palmMats();
  const groups = {};
  for (const [x, z, kind, h = 8] of list) {
    const key = kind + Math.round(h);
    (groups[key] = groups[key] || { kind, h, items: [] }).items.push({ x, z, ry: (x * 13 + z * 7) % 6.28 });
  }
  for (const key in groups) {
    const { kind, h, items } = groups[key];
    const geo = palmVariants[key] || (palmVariants[key] = palmGeo(key.length * 31 + h, kind, h));
    scene.add(instanced(geo.trunk, mats.trunk, items, { cast: true, hueJitter: -1 }));
    scene.add(instanced(geo.fronds, mats.fronds, items, { cast: true, hueJitter: 0.05 }));
  }
  for (const [x, z, kind] of list) if (kind !== 'areca') addBoxCollider(x, z, 0.7, 0.7, 0, 'palm');
}

/* ============================== entrance ============================== */
export async function buildEntrance(scene, env) {
  const sb = new StaticBatch();
  const signH = 2.8, signT = 0.35, zc = 35;
  // sign walls: west (Marathi) and east (English)
  const W1 = [-9.1, -3.3], W2 = [4.1, 11.1];
  for (const [a, b] of [W1, W2]) {
    sb.box(M.brick, b - a, signH, signT, (a + b) / 2, signH / 2, zc, 0, { uvScale: 0.96 });
    sb.box(M.brickCap, b - a + 0.06, 0.12, signT + 0.06, (a + b) / 2, signH + 0.06, zc, 0, { uvScale: 0.96 });
    addCollider(a, b, zc - signT / 2, zc + signT / 2, 'signwall');
  }
  // square brick pillars (0.6 m) with darker cap course
  for (const x of [-1.8, 3.8]) {
    sb.box(M.brick, 0.6, 3.0, 0.6, x, 1.5, zc, 0, { uvScale: 0.96 });
    sb.box(M.brickCap, 0.72, 0.16, 0.72, x, 3.08, zc, 0, { uvScale: 0.96 });
    addBoxCollider(x, zc, 0.6, 0.6, 0, 'pillar');
  }
  // iron gate: two leaves swung fully open inwards (vertical bars)
  const leaf = [];
  const LW = 2.45, LH = 1.95;
  leaf.push(new THREE.BoxGeometry(LW, 0.06, 0.05).translate(LW / 2, 0.12, 0));
  leaf.push(new THREE.BoxGeometry(LW, 0.06, 0.05).translate(LW / 2, LH, 0));
  leaf.push(new THREE.BoxGeometry(LW, 0.05, 0.04).translate(LW / 2, 1.0, 0));
  leaf.push(new THREE.BoxGeometry(0.07, LH, 0.07).translate(0.035, LH / 2, 0));
  leaf.push(new THREE.BoxGeometry(0.07, LH, 0.07).translate(LW - 0.035, LH / 2, 0));
  for (let x = 0.14; x < LW - 0.05; x += 0.13) leaf.push(new THREE.BoxGeometry(0.022, LH - 0.1, 0.022).translate(x, LH / 2 + 0.04, 0));
  const leafGeo = merge(leaf, true);
  // west leaf hinged at x −1.5, opened to point north (−z); east leaf hinged at 3.5
  sb.add(leafGeo, M.iron, new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(-1.45, 0, zc - 0.05)));
  sb.add(leafGeo, M.iron, new THREE.Matrix4().makeRotationY(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(3.45, 0, zc - 0.05)));
  addCollider(-1.5, -1.38, zc - 2.5, zc - 0.1, 'gateleaf');
  addCollider(3.38, 3.5, zc - 2.5, zc - 0.1, 'gateleaf');

  // pavers: entrance court (inside) and an apron out to the lay-by
  const pav = (x0, x1, z0, z1) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 0.92, uv.getY(i) * (z1 - z0) / 0.92);
    sb.add(g, M.pavers, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0.025, (z0 + z1) / 2), { cast: false });
  };
  pav(-10, 12, 27.6, 34.85);
  pav(-3.3, 3.5, 34.85, 37.4);
  // slim black steel pedestrian gate beside the Marathi wall (photo 01), standing ajar inwards
  sb.box(M.iron, 0.09, 2.25, 0.09, -3.24, 1.125, zc, 0);
  const ped = [];
  ped.push(new THREE.BoxGeometry(0.05, 2.0, 0.05).translate(0.025, 1.05, 0), new THREE.BoxGeometry(0.05, 2.0, 0.05).translate(1.0, 1.05, 0));
  ped.push(new THREE.BoxGeometry(1.0, 0.05, 0.05).translate(0.51, 0.08, 0), new THREE.BoxGeometry(1.0, 0.05, 0.05).translate(0.51, 2.03, 0), new THREE.BoxGeometry(1.0, 0.04, 0.03).translate(0.51, 1.05, 0));
  for (let x = 0.16; x < 0.95; x += 0.14) ped.push(new THREE.BoxGeometry(0.03, 1.9, 0.012).translate(x, 1.05, 0));
  sb.add(merge(ped, true), M.iron, new THREE.Matrix4().makeRotationY(1.25).premultiply(new THREE.Matrix4().makeTranslation(-3.17, 0, zc - 0.08)));
  addCollider(-3.2, -2.82, zc - 1.05, zc - 0.1, 'pedgate');
  // paver-to-earth transition: a ragged row of loose pavers
  const rnd = mulberry32(77);
  for (let x = -9.5; x < 11.5; x += 0.24) if (rnd() < .55) sb.box(M.pavers, 0.23, 0.04, 0.115, x, 0.02, 27.4 - rnd() * 0.5, rnd() * 0.3, { cast: false });
  // low brick kerb edging the court
  sb.box(M.brick, 22, 0.12, 0.12, 1, 0.06, 27.55, 0, { uvScale: 0.96, cast: false });
  sb.build(scene, 'entrance');

  await document.fonts.ready;
  buildLetters(scene);
  buildEntrancePlanting(scene);
}

/** White 3-D raised letters: a stack of alpha-tested layers (front white, sides grey) with real shadows. */
function buildLetters(scene) {
  const leafPath = (g, x, y, s, rot, color) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
    g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-52, 22, -40, -30, 0, -50); g.bezierCurveTo(40, -30, 52, 22, 0, 50); g.closePath();
    const grd = g.createLinearGradient(-40, 0, 40, 0); grd.addColorStop(0, '#1f7d2c'); grd.addColorStop(0.55, color); grd.addColorStop(1, '#4fb24a');
    g.fillStyle = grd; g.fill();
    g.strokeStyle = 'rgba(220,255,210,.45)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 46); g.quadraticCurveTo(4, 0, 0, -42); g.stroke();
    g.restore();
  };
  // Marathi: पापया [leaf] ज् / नर्सरी  — as on the real wall (photo 01)
  const marathi = (g, w, h, colorText, withLeaf) => {
    g.fillStyle = colorText; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = '700 300px "Noto Sans Devanagari"';
    const a = 'पापया', b = 'ज्';
    const wa = g.measureText(a).width, wb = g.measureText(b).width, gap = 175;
    const x0 = (w - (wa + gap + wb)) / 2;
    g.fillText(a, x0, 430); g.fillText(b, x0 + wa + gap, 430);
    g.textAlign = 'center'; g.fillText('नर्सरी', w / 2 - 120, 880);
    if (withLeaf) leafPath(g, x0 + wa + gap * 0.5, 118, 2.4, 0.5, '#2f9a3a');
  };
  const english = (g, w, h, colorText, withLeaf) => {
    g.fillStyle = colorText; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = '800 300px "Roboto Slab"';
    const a = 'PAPAYA', s = 'S';
    const wa = g.measureText(a).width, ws = g.measureText(s).width, gap = 100;
    const x0 = (w - (wa + gap + ws)) / 2;
    g.fillText(a, x0, 380); g.fillText(s, x0 + wa + gap, 380);
    g.textAlign = 'center'; g.fillText('NURSERY', w / 2, 760);
    if (withLeaf) {
      leafPath(g, x0 + wa + gap * 0.5, 128, 2.1, 0.45, '#2f9a3a');
      g.fillStyle = '#1f9a45'; g.fillRect(w / 2 - 700, 830, 1400, 46);       // green rule under NURSERY
    }
  };
  const makeSign = (draw, x, y, z, w, h) => {
    const layers = 7, depth = 0.035;
    const front = T.letterSign((g, cw, ch) => draw(g, cw, ch, '#ffffff', true));
    const mFront = new THREE.MeshStandardMaterial({ map: front, alphaTest: 0.5, roughness: 0.55, color: '#ffffff' });
    const mSide = new THREE.MeshStandardMaterial({ map: front, alphaTest: 0.5, roughness: 0.7, color: '#a9a59b' });
    const geo = new THREE.PlaneGeometry(w, h);
    for (let i = 0; i < layers; i++) {
      const m = new THREE.Mesh(geo, i === layers - 1 ? mFront : mSide);
      m.position.set(x, y, z + 0.006 + (i / (layers - 1)) * depth);
      m.castShadow = i === layers - 1 || i === 0; m.receiveShadow = i === layers - 1;
      scene.add(m);
    }
  };
  // west wall face (road side) z = 35.175
  makeSign(marathi, -5.75, 1.88, 35.176, 3.9, 1.95);
  makeSign(english, 7.6, 1.55, 35.176, 4.0, 2.0);
}

function buildEntrancePlanting(scene) {
  const rnd = mulberry32(55);
  // soil strips outside the sign walls
  const sb = new StaticBatch();
  sb.box(M.soil, 5.8, 0.06, 1.1, -6.2, 0.03, 35.75, 0, { cast: false });
  sb.box(M.soil, 7, 0.06, 1.1, 7.6, 0.03, 35.75, 0, { cast: false });
  sb.box(M.brick, 5.8, 0.16, 0.1, -6.2, 0.08, 36.3, 0, { uvScale: 0.96 });
  sb.box(M.brick, 7, 0.16, 0.1, 7.6, 0.08, 36.3, 0, { uvScale: 0.96 });
  // inside: planting beds along the court edges
  sb.box(M.soil, 6, 0.06, 1.2, -6, 0.03, 33.9, 0, { cast: false });
  sb.box(M.soil, 6, 0.06, 1.2, 8, 0.03, 33.9, 0, { cast: false });
  sb.build(scene, 'planting-soil');
  addCollider(-9.1, -3.3, 35.2, 36.35, 'bed');
  addCollider(4.1, 11.1, 35.2, 36.35, 'bed');

  // hero plants by the path: high-detail leaf cards within 8 m of the camera, lighter beyond
  const L = { spider: [], dracaena: [], croton: [], acalypha: [] };
  for (let x = -8.9; x < -3.5; x += 0.3) {
    L.spider.push({ x: x + rr(-.1, .1, rnd), z: 35.95 + rr(0, .3, rnd), s: rr(0.9, 1.25, rnd), ry: rnd() * 6 });
    L.dracaena.push({ x: x + rr(-.1, .1, rnd), z: 35.5 + rr(-.1, .15, rnd), y: 0.05, s: rr(0.75, 1.05, rnd), ry: rnd() * 6 });
  }
  // English wall: knee-high acalypha / croton bushes, mixed green and copper-pink (photo 02)
  for (let x = 4.4; x < 11; x += 0.5) for (let r = 0; r < 2; r++) {
    L[rnd() < .5 ? 'croton' : 'acalypha'].push({ x: x + rr(-.15, .15, rnd) + r * 0.25, z: 35.55 + r * 0.42, y: 0.02, s: rr(0.8, 1.25, rnd), sy: rr(0.8, 1.4, rnd), ry: rnd() * 6 });
  }
  for (let x = -8.8; x < -3.2; x += 0.5) L.spider.push({ x, z: 33.6 + rr(0, .6, rnd), s: rr(0.9, 1.2, rnd), ry: rnd() * 6 });
  for (let x = 5.2; x < 10.8; x += 0.5) L.dracaena.push({ x, z: 33.6 + rr(0, .6, rnd), s: rr(0.9, 1.2, rnd), ry: rnd() * 6 });
  const lm = leafMat();
  for (const k of Object.keys(L)) new LODPlants(scene, heroBushGeo(k, true, 3), heroBushGeo(k, false, 3), lm, L[k], { near: 8 });
}
