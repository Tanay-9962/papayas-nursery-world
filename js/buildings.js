// Huts, pavilion, greenhouse, shade-net houses and the potting shed.
import * as THREE from 'three';
import * as T from './textures.js';
import { StaticBatch, mulberry32, rr, paint, merge } from './util.js';
import { addCollider, addBoxCollider, addSurface } from './colliders.js';
import { M } from './world.js';

export const B = {};   // building materials, created on first use
function mats() {
  if (B.tile) return B;
  const r = T.roofTile(0.35, 'roofA');
  B.tile = new THREE.MeshStandardMaterial({ map: r.map, bumpMap: r.bump, bumpScale: 2, roughness: 0.85 });
  const rd = T.roofTile(0.6, 'roofDark');
  B.tileDark = new THREE.MeshStandardMaterial({ map: rd.map, bumpMap: rd.bump, bumpScale: 2, roughness: 0.85, color: '#7a6560' });
  B.timber = new THREE.MeshStandardMaterial({ map: T.timber('#6C5A42'), roughness: 0.8 });
  B.pine = new THREE.MeshStandardMaterial({ map: T.timber('#C9A46A', 'pine'), roughness: 0.75 });
  B.underside = new THREE.MeshStandardMaterial({ map: T.timber('#4e3f2e', 'under'), roughness: 0.9, side: THREE.DoubleSide });
  B.fascia = new THREE.MeshStandardMaterial({ color: '#22262a', roughness: 0.6 });
  B.steel = new THREE.MeshStandardMaterial({ color: '#202224', roughness: 0.5, metalness: 0.6 });
  B.white = new THREE.MeshStandardMaterial({ color: '#f1f0ea', roughness: 0.45, metalness: 0.4 });
  B.film = new THREE.MeshStandardMaterial({ map: T.polyFilm(), color: '#F1EBDA', transparent: true, opacity: 0.74, roughness: 0.4, side: THREE.DoubleSide, depthWrite: false, emissive: new THREE.Color('#ffd9a0'), emissiveIntensity: 0 });
  const net = T.shadeNet(); net.repeat.set(1, 1);
  B.net = new THREE.MeshStandardMaterial({ map: net, transparent: true, opacity: 0.9, alphaTest: 0.05, roughness: 0.95, side: THREE.DoubleSide, depthWrite: false });
  B.netDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: dapple(), alphaTest: 0.5 });
  B.sheet = new THREE.MeshStandardMaterial({ map: T.sheetRoof(), roughness: 0.5, metalness: 0.5, side: THREE.DoubleSide });
  B.concrete = new THREE.MeshStandardMaterial({ color: '#8a8073', roughness: 0.95 });
  return B;
}
/** Coarse holes for the shade-net's shadow so light reaches the floor as dapples. */
function dapple() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  const rnd = mulberry32(9); g.fillStyle = '#000';
  for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) { g.beginPath(); g.arc(x + 8 + (rnd() - .5) * 6, y + 8 + (rnd() - .5) * 6, 2.5 + rnd() * 2.5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ---------------- hipped roof ---------------- */
/** Hipped roof over a w (x) × d (z) rectangle centred at origin. Returns top + underside geometry. */
export function hippedRoof(w, d, eave, ridge, overhang = 0.7) {
  const swap = d > w; if (swap) [w, d] = [d, w];
  const W = w / 2 + overhang, D = d / 2 + overhang;
  const slope = (ridge - eave) / (d / 2);
  const e = eave - slope * overhang;              // eave line lowered by the overhang
  const rx = Math.max(0, (w - d) / 2);
  const faces = [
    [[-W, e, D], [W, e, D], [rx, ridge, 0], [-rx, ridge, 0]],          // south
    [[W, e, -D], [-W, e, -D], [-rx, ridge, 0], [rx, ridge, 0]],        // north
    [[W, e, D], [W, e, -D], [rx, ridge, 0]],                            // east
    [[-W, e, -D], [-W, e, D], [-rx, ridge, 0]],                         // west
  ];
  const build = (flip, dy) => {
    const pos = [], uv = [];
    for (const f of faces) {
      const a = new THREE.Vector3(...f[0]), b = new THREE.Vector3(...f[1]);
      const along = b.clone().sub(a).normalize();
      const n = new THREE.Vector3().crossVectors(along, new THREE.Vector3(...f[2]).sub(a)).normalize();
      const upSlope = new THREE.Vector3().crossVectors(n, along).normalize();
      const tris = f.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];
      for (const t of tris) {
        const idx = flip ? [t[0], t[2], t[1]] : t;
        for (const i of idx) {
          const p = new THREE.Vector3(...f[i]);
          pos.push(p.x, p.y + dy, p.z);
          const rel = p.clone().sub(a);
          uv.push(rel.dot(along) / 2, rel.dot(upSlope) / 2);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    if (swap) g.rotateY(Math.PI / 2);
    return g;
  };
  return { top: build(false, 0), under: build(true, -0.06), eaveY: e, W: swap ? D : W, D: swap ? W : D, ridgeLen: rx * 2, swap };
}

/** Black fascia band with dentil trim around a roof's eave (as on the pots pavilion). */
function fascia(sb, cx, cz, W, D, y, depth = 0.32) {
  const t = 0.05;
  sb.box(B.fascia, W * 2 + t, depth, t, cx, y - depth / 2 + 0.05, cz + D);
  sb.box(B.fascia, W * 2 + t, depth, t, cx, y - depth / 2 + 0.05, cz - D);
  sb.box(B.fascia, t, depth, D * 2 + t, cx + W, y - depth / 2 + 0.05, cz);
  sb.box(B.fascia, t, depth, D * 2 + t, cx - W, y - depth / 2 + 0.05, cz);
  // dentils
  const dy = y - depth + 0.02;
  for (let x = -W + 0.15; x < W; x += 0.3) { sb.box(B.fascia, 0.14, 0.12, 0.08, cx + x, dy, cz + D + 0.02, 0, { cast: false }); sb.box(B.fascia, 0.14, 0.12, 0.08, cx + x, dy, cz - D - 0.02, 0, { cast: false }); }
  for (let z = -D + 0.15; z < D; z += 0.3) { sb.box(B.fascia, 0.08, 0.12, 0.14, cx + W + 0.02, dy, cz + z, 0, { cast: false }); sb.box(B.fascia, 0.08, 0.12, 0.14, cx - W - 0.02, dy, cz + z, 0, { cast: false }); }
}
function addRoof(sb, cx, cz, w, d, eave, ridge, mat, overhang = 0.7, rafters = true) {
  const r = hippedRoof(w, d, eave, ridge, overhang);
  const m = new THREE.Matrix4().makeTranslation(cx, 0, cz);
  sb.add(r.top, mat, m);
  sb.add(r.under, B.underside, m, { cast: false });
  fascia(sb, cx, cz, r.W, r.D, r.eaveY + 0.02);
  // ridge cap
  const rl = r.ridgeLen;
  if (rl > 0) sb.box(B.fascia, r.swap ? 0.18 : rl + 0.1, 0.12, r.swap ? rl + 0.1 : 0.18, cx, ridge + 0.04, cz);
  // exposed rafters following the roof slope (only along the ridge run, so none poke through the hips)
  if (rafters) {
    const half = r.swap ? d / 2 : d / 2, rl = r.ridgeLen / 2;
    const n = Math.max(2, Math.floor((rl * 2) / 0.6));
    for (let i = 0; i <= n; i++) {
      const x = cx - rl + i * (rl * 2 / n);
      for (const sgn of [-1, 1]) {
        const a = new THREE.Vector3(x, eave - 0.02, cz + sgn * half), bb = new THREE.Vector3(x, ridge - 0.2, cz);
        const dir = bb.clone().sub(a), L = dir.length();
        const g = new THREE.BoxGeometry(0.07, 0.1, L);
        g.lookAt(dir); g.translate((a.x + bb.x) / 2, (a.y + bb.y) / 2 - 0.08, (a.z + bb.z) / 2);
        sb.add(g, B.timber, null, { cast: false });
      }
    }
    sb.box(B.timber, w, 0.16, 0.14, cx, eave - 0.05, cz + d / 2, 0, { cast: false });
    sb.box(B.timber, w, 0.16, 0.14, cx, eave - 0.05, cz - d / 2, 0, { cast: false });
    if (rl > 0) sb.box(B.timber, rl * 2, 0.16, 0.12, cx, ridge - 0.3, cz, 0, { cast: false });
  }
  return r;
}

/* ============================== Z2 shop hut (billing & gift gallery) ============================== */
export function buildShopHut(scene) {
  mats();
  const sb = new StaticBatch();
  const x0 = 14, x1 = 26, z0 = 26, z1 = 34, cx = 20, cz = 30;
  // plinth
  sb.box(B.concrete, 12.4, 0.18, 8.4, cx, 0.09, cz, 0, { cast: false });
  // brick back wall (south, towards the road) with a doorway, and a brick east wall
  sb.box(M.brick, 5.2, 2.4, 0.25, x0 + 2.6, 1.2 + 0.18, z1 - 0.125, 0, { uvScale: 0.96 });
  sb.box(M.brick, 5.8, 2.4, 0.25, x1 - 2.9, 1.2 + 0.18, z1 - 0.125, 0, { uvScale: 0.96 });
  sb.box(M.brick, 1.0, 0.4, 0.25, x0 + 5.7, 2.38, z1 - 0.125, 0, { uvScale: 0.96 });   // lintel over the door
  sb.box(M.brick, 0.25, 2.4, 8, x1 - 0.125, 1.38, cz, 0, { uvScale: 0.96 });
  addCollider(x0, x0 + 5.2, z1 - 0.25, z1); addCollider(x0 + 6.2, x1, z1 - 0.25, z1); addCollider(x1 - 0.25, x1, z0, z1);
  // timber posts on the open front (north) and west side
  for (const x of [x0 + 0.15, x0 + 4, x0 + 8, x1 - 0.15]) { sb.box(B.timber, 0.2, 2.4, 0.2, x, 1.38, z0 + 0.15); addBoxCollider(x, z0 + 0.15, 0.2, 0.2); }
  sb.box(B.timber, 0.2, 2.4, 0.2, x0 + 0.15, 1.38, cz + 1); addBoxCollider(x0 + 0.15, cz + 1, 0.2, 0.2);
  addRoof(sb, cx, cz, 12, 8, 2.58, 4.5, B.tile);
  // L-shaped billing counter (east end, facing the open front)
  sb.box(B.timber, 3.4, 1.0, 0.7, x1 - 2.4, 0.68, z0 + 3.3); sb.box(B.timber, 0.7, 1.0, 2.2, x1 - 4.1, 0.68, z0 + 4.1);
  sb.box(B.pine, 3.6, 0.05, 0.8, x1 - 2.4, 1.2, z0 + 3.3); sb.box(B.pine, 0.8, 0.05, 2.3, x1 - 4.1, 1.2, z0 + 4.1);
  addCollider(x1 - 4.45, x1 - 0.7, z0 + 2.95, z0 + 3.65); addCollider(x1 - 4.45, x1 - 3.75, z0 + 3, z0 + 5.2);
  // pine shelves along the back wall
  for (let i = 0; i < 3; i++) {
    const sx = x0 + 1.2 + i * 1.9;
    sb.box(B.pine, 0.05, 2.0, 0.45, sx - 0.8, 1.18, z1 - 0.55); sb.box(B.pine, 0.05, 2.0, 0.45, sx + 0.8, 1.18, z1 - 0.55);
    for (let s = 0; s < 5; s++) sb.box(B.pine, 1.65, 0.03, 0.45, sx, 0.35 + s * 0.45, z1 - 0.55, 0, { cast: false });
  }
  addCollider(x0 + 0.3, x0 + 6.4, z1 - 0.8, z1 - 0.25);
  sb.build(scene, 'shophut');
  addSurface(x0, x1, z0, z1, 'pavers', 4);
}

/* ============================== Z2b pots pavilion ============================== */
export function buildPotsPavilion(scene) {
  mats();
  const sb = new StaticBatch();
  const cx = 34, cz = 29;
  sb.box(B.concrete, 12.2, 0.15, 10.2, cx, 0.075, cz, 0, { cast: false });
  for (const [x, z] of [[-5.8, -4.8], [0, -4.8], [5.8, -4.8], [-5.8, 4.8], [0, 4.8], [5.8, 4.8], [-5.8, 0], [5.8, 0]]) {
    sb.box(B.steel, 0.22, 2.5, 0.22, cx + x, 1.25, cz + z); addBoxCollider(cx + x, cz + z, 0.22, 0.22);
  }
  addRoof(sb, cx, cz, 12, 10, 2.6, 4.6, B.tileDark, 0.8);
  sb.build(scene, 'pavilion');
  addSurface(28, 40, 24, 34, 'pavers', 4);
}

/* ============================== café hut ============================== */
export function buildCafe(scene) {
  mats();
  const sb = new StaticBatch();
  const cx = -15, cz = 31;
  sb.box(B.concrete, 6.2, 0.15, 6.2, cx, 0.075, cz, 0, { cast: false });
  sb.box(M.brick, 6, 1.0, 0.22, cx, 0.65, cz + 2.9, 0, { uvScale: 0.96 });   // low back wall
  sb.box(M.brick, 0.22, 1.0, 6, cx - 2.9, 0.65, cz, 0, { uvScale: 0.96 });
  addCollider(cx - 3, cx + 3, cz + 2.8, cz + 3); addCollider(cx - 3, cx - 2.8, cz - 3, cz + 3);
  for (const [x, z] of [[-2.85, -2.85], [2.85, -2.85], [2.85, 2.85], [-2.85, 2.85]]) { sb.box(B.timber, 0.18, 2.4, 0.18, cx + x, 1.35, cz + z); addBoxCollider(cx + x, cz + z, 0.2, 0.2); }
  addRoof(sb, cx, cz, 6, 6, 2.55, 4.0, B.tile, 0.6);
  sb.build(scene, 'cafe');
}

/* ============================== Z5 polytech greenhouse ============================== */
export function buildGreenhouse(scene, env) {
  mats();
  const x0 = -70 + 0.4, x1 = -40, z0 = -35 + 0.4, z1 = 1.5;
  const bays = 3, bw = (x1 - x0) / bays, gutter = 4.5, ridge = 6.5;
  const sb = new StaticBatch();
  const filmParts = [];
  const archPts = (bx0, bx1, n = 14) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * (1 - t); pts.push([(bx0 + bx1) / 2 + Math.cos(a) * (bx1 - bx0) / 2, gutter + Math.sin(a) * (ridge - gutter)]); }
    return pts;
  };
  const sweep = (pts, za, zb) => {
    const pos = [], uv = [];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const l = Math.hypot(bx - ax, by - ay);
      const quad = [[ax, ay, za, acc], [bx, by, za, acc + l], [bx, by, zb, acc + l], [ax, ay, zb, acc]];
      for (const k of [0, 1, 2, 0, 2, 3]) { const q = quad[k]; pos.push(q[0], q[1], q[2]); uv.push(q[3] / 4, (q[2] - za) / 4); }
      acc += l;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals(); return g;
  };
  for (let b = 0; b < bays; b++) {
    const bx0 = x0 + b * bw, bx1 = bx0 + bw;
    filmParts.push(sweep(archPts(bx0, bx1), z0, z1));
    // gable ends: arch + rectangle, with a door on the south end of the middle and east bays
    for (const zEnd of [z0, z1]) {
      const sh = new THREE.Shape();
      sh.moveTo(bx0, 0); sh.lineTo(bx1, 0); for (const [x, y] of archPts(bx0, bx1).reverse()) sh.lineTo(x, y); sh.lineTo(bx0, 0);
      if (zEnd === z1 && b > 0) { const h = new THREE.Path(); const dc = (bx0 + bx1) / 2; h.moveTo(dc - 1.6, 0.01); h.lineTo(dc + 1.6, 0.01); h.lineTo(dc + 1.6, 3); h.lineTo(dc - 1.6, 3); h.lineTo(dc - 1.6, 0.01); sh.holes.push(h); }
      const g = new THREE.ShapeGeometry(sh);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
      g.translate(0, 0, zEnd); filmParts.push(g);
    }
    // white steel arches every 4 m + gutter
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 9) {
      const pts = archPts(bx0, bx1, 10).map(([x, y]) => new THREE.Vector3(x, y, z));
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.05, 5, false);
      sb.add(tube, B.white, null, { cast: true });
    }
    sb.box(B.white, 0.25, 0.18, z1 - z0, bx0, gutter, (z0 + z1) / 2);
    // purlins along the ridge
    for (const t of [0.3, 0.5, 0.7]) { const p = archPts(bx0, bx1)[Math.round(t * 14)]; sb.box(B.white, 0.05, 0.05, z1 - z0, p[0], p[1] - 0.04, (z0 + z1) / 2, 0, { cast: false }); }
  }
  sb.box(B.white, 0.25, 0.18, z1 - z0, x1, gutter, (z0 + z1) / 2);
  // side walls to gutter height (east wall has a wide open door facing the beds)
  const side = (x, withDoor) => {
    const sh = new THREE.Shape(); sh.moveTo(z0, 0); sh.lineTo(z1, 0); sh.lineTo(z1, gutter); sh.lineTo(z0, gutter); sh.lineTo(z0, 0);
    if (withDoor) { const h = new THREE.Path(); h.moveTo(-14, 0.01); h.lineTo(-10, 0.01); h.lineTo(-10, 3.2); h.lineTo(-14, 3.2); h.lineTo(-14, .01); sh.holes.push(h); }
    const g = new THREE.ShapeGeometry(sh);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
    g.rotateY(-Math.PI / 2); g.translate(x, 0, 0);   // shape x → world z
    return g;
  };
  filmParts.push(side(x0, false), side(x1, true));
  // posts along the sides
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 9) for (let b = 0; b <= bays; b++) sb.box(B.white, 0.12, gutter, 0.12, x0 + b * bw, gutter / 2, z, 0);
  // fix the side-shape orientation (shape x is z; after rotateY(-90) shape x maps to +z)
  const film = new THREE.Mesh(merge(filmParts), B.film);
  film.renderOrder = 2; film.name = 'greenhouse-film';
  scene.add(film);
  sb.build(scene, 'greenhouse');
  env.glow(B.film, 0.12, 1.25);
  // colliders: walls with door gaps
  addCollider(x0 - 0.1, x0 + 0.1, z0, z1);
  addCollider(x1 - 0.1, x1 + 0.1, z0, -14); addCollider(x1 - 0.1, x1 + 0.1, -10, z1);
  addCollider(x0, x1, z0 - 0.1, z0 + 0.1);
  // south end: doors in bays 2 and 3
  const dc = (b) => x0 + b * bw + bw / 2;
  addCollider(x0, dc(1) - 1.6, z1 - 0.1, z1 + 0.1); addCollider(dc(1) + 1.6, dc(2) - 1.6, z1 - 0.1, z1 + 0.1); addCollider(dc(2) + 1.6, x1, z1 - 0.1, z1 + 0.1);
  for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 9) for (let b = 1; b < bays; b++) addBoxCollider(x0 + b * bw, z, 0.15, 0.15);
  return { film };
}

/* ============================== Z4 shade-net houses ============================== */
function netMesh(geo) {
  const m = new THREE.Mesh(geo, B.net);
  m.castShadow = true; m.receiveShadow = false; m.customDepthMaterial = B.netDepth; m.renderOrder = 1;
  return m;
}
export function buildShadeHouses(scene) {
  mats();
  const sb = new StaticBatch();
  const netParts = [];
  // flat-roof shade house: x 46.5..70, z −12..8, 4.2 m
  const fx0 = 46.5, fx1 = 69.8, fz0 = -12, fz1 = 8, H = 4.2;
  for (let x = fx0; x <= fx1 + 0.01; x += (fx1 - fx0) / 6) for (let z = fz0; z <= fz1 + 0.01; z += 4) {
    sb.add(new THREE.CylinderGeometry(0.04, 0.04, H, 6), M.pipe, new THREE.Matrix4().makeTranslation(x, H / 2, z));
    addBoxCollider(x, z, 0.12, 0.12);
  }
  for (let z = fz0; z <= fz1 + 0.01; z += 4) sb.add(new THREE.CylinderGeometry(0.03, 0.03, fx1 - fx0, 5).rotateZ(Math.PI / 2), M.pipe, new THREE.Matrix4().makeTranslation((fx0 + fx1) / 2, H, z), { cast: false });
  for (let x = fx0; x <= fx1 + 0.01; x += (fx1 - fx0) / 6) sb.add(new THREE.CylinderGeometry(0.03, 0.03, fz1 - fz0, 5).rotateX(Math.PI / 2), M.pipe, new THREE.Matrix4().makeTranslation(x, H, (fz0 + fz1) / 2), { cast: false });
  const roof = new THREE.PlaneGeometry(fx1 - fx0, fz1 - fz0); roof.rotateX(-Math.PI / 2);
  const ruv = roof.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * (fx1 - fx0) / 0.6, ruv.getY(i) * (fz1 - fz0) / 0.6);
  roof.translate((fx0 + fx1) / 2, H, (fz0 + fz1) / 2); netParts.push(roof);
  // side nets down to 1.6 m on the west and north faces (with a doorway on the west)
  const curtain = (x0, z0, x1, z1, y0 = 1.6) => {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const g = new THREE.PlaneGeometry(L, H - y0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / 0.6, uv.getY(i) * (H - y0) / 0.6);
    g.rotateY(-Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, (H + y0) / 2, (z0 + z1) / 2); netParts.push(g);
  };
  curtain(fx0, fz0, fx0, fz1, 2.2); curtain(fx0, fz0, fx1, fz0);

  // two arched tunnels (6 m × 30 m × 3.5 m), ribs every 2 m, running north–south
  for (const tx of [35.5, 42.5]) {
    const z0 = -12, z1 = 18, w = 6, h = 3.5;
    const prof = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; prof.push([tx + Math.cos(a) * w / 2, Math.sin(a) * h]); }
    for (let z = z0; z <= z1 + .01; z += 2) {
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof.map(([x, y]) => new THREE.Vector3(x, y, z))), 14, 0.03, 4, false);
      sb.add(tube, M.pipe, null, { cast: false });
    }
    sb.add(new THREE.CylinderGeometry(0.03, 0.03, z1 - z0, 5).rotateX(Math.PI / 2), M.pipe, new THREE.Matrix4().makeTranslation(tx, h, (z0 + z1) / 2), { cast: false });
    // net skin (leaves the bottom 0.4 m open at the sides like the real tunnels)
    const pos = [], uv = [];
    let acc = 0;
    const p2 = prof.filter(([, y]) => y > 0.35);
    for (let i = 0; i < p2.length - 1; i++) {
      const [ax, ay] = p2[i], [bx, by] = p2[i + 1], l = Math.hypot(bx - ax, by - ay);
      const q = [[ax, ay, z0, acc], [bx, by, z0, acc + l], [bx, by, z1, acc + l], [ax, ay, z1, acc]];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(q[k][0], q[k][1], q[k][2]); uv.push(q[k][3] / 0.6, (q[k][2] - z0) / 0.6); }
      acc += l;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    netParts.push(g);
    addCollider(tx - w / 2 - 0.05, tx - w / 2 + 0.25, z0, z1); addCollider(tx + w / 2 - 0.25, tx + w / 2 + 0.05, z0, z1);
    // woven ground cover inside
    const gc = new THREE.PlaneGeometry(w - 0.4, z1 - z0); gc.rotateX(-Math.PI / 2);
    const gu = gc.attributes.uv; for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) * (w - .4) / 2, gu.getY(i) * (z1 - z0) / 2);
    sb.add(gc, groundCoverMat(), new THREE.Matrix4().makeTranslation(tx, 0.015, (z0 + z1) / 2), { cast: false });
    addSurface(tx - w / 2, tx + w / 2, z0, z1, 'cover', 3);
  }
  // aquarium shed roof (net) x 58..68, z 12..21
  const aq = new THREE.PlaneGeometry(10.6, 9.6); aq.rotateX(-Math.PI / 2);
  const auv = aq.attributes.uv; for (let i = 0; i < auv.count; i++) auv.setXY(i, auv.getX(i) * 7, auv.getY(i) * 6.4);
  aq.translate(63, 3.6, 16.5); netParts.push(aq);
  for (const [x, z] of [[57.8, 11.8], [68.2, 11.8], [57.8, 21.2], [68.2, 21.2], [63, 11.8], [63, 21.2]]) { sb.add(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 6), M.pipe, new THREE.Matrix4().makeTranslation(x, 1.8, z)); addBoxCollider(x, z, 0.12, 0.12); }
  sb.build(scene, 'shadehouses');
  const net = netMesh(merge(netParts)); net.name = 'shade-net';
  scene.add(net);
  addSurface(fx0, fx1, fz0, fz1, 'cover', 3);
}
let _gcm;
function groundCoverMat() { return _gcm || (_gcm = new THREE.MeshStandardMaterial({ map: T.groundCover('#24342a'), roughness: 1 })); }

/* ============================== Z7 potting shed ============================== */
export function buildPottingYard(scene) {
  mats();
  const sb = new StaticBatch();
  const x0 = 52, x1 = 66, z0 = -34.5, z1 = -26.5, h = 3.6;
  for (let x = x0; x <= x1 + .01; x += 3.5) for (const z of [z0, z1]) { sb.box(B.steel, 0.1, h + (z === z0 ? 0.5 : 0), 0.1, x, (h + (z === z0 ? 0.5 : 0)) / 2, z); addBoxCollider(x, z, 0.12, 0.12); }
  // mono-pitch sheet roof
  const roof = new THREE.PlaneGeometry(x1 - x0 + 1, z1 - z0 + 1.2); roof.rotateX(-Math.PI / 2 + Math.atan2(0.5, 8));
  const ruv = roof.attributes.uv; for (let i = 0; i < ruv.count; i++) ruv.setXY(i, ruv.getX(i) * (x1 - x0 + 1) / 2, ruv.getY(i) * (z1 - z0) / 2);
  sb.add(roof, B.sheet, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, h + 0.27, (z0 + z1) / 2));
  sb.build(scene, 'potting');
  // the red-soil heap (3 m)
  const heap = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = heap.attributes.position, rnd = mulberry32(14);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + 0.07 * Math.sin(x * 9 + z * 5) + 0.05 * Math.sin(z * 13 - x * 4) + (y > 0.05 ? (rnd() - .5) * .05 : 0); p.setXYZ(i, x * k, y * k, z * k); }
  heap.scale(4.2, 3.0, 2.8); heap.computeVertexNormals();
  const heapMat = new THREE.MeshStandardMaterial({ map: T.earth(), color: '#a86a52', roughness: 1 });
  heapMat.map = T.earth().clone(); heapMat.map.repeat.set(3, 2); heapMat.map.needsUpdate = true;
  const hm = new THREE.Mesh(heap, heapMat); hm.position.set(57, 0, -31); hm.castShadow = hm.receiveShadow = true; hm.name = 'soil-heap';
  scene.add(hm);
  addCollider(53.2, 60.8, -33.4, -28.6, 'heap');
  return { heap: hm };
}

/* ============================== timber lattice screens (photo 08) ============================== */
export function buildLattices(scene) {
  mats();
  const tex = T.lattice(); tex.repeat.set(1, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const sb = new StaticBatch();
  const run = (x0, z0, x1, z1, h = 2.6) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
    const n = Math.round(L / 1.5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      const g = new THREE.PlaneGeometry(L / n - 0.08, h - 0.15);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (L / n) / 0.6, uv.getY(k) * h / 0.6);
      sb.add(g, mat, new THREE.Matrix4().makeRotationY(-ang).setPosition(x, h / 2 + 0.05, z));
    }
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
      sb.box(B.timber, 0.1, h + 0.1, 0.1, x, (h + 0.1) / 2, z);
    }
    sb.box(B.timber, Math.abs(Math.cos(ang)) * L + 0.1, 0.08, Math.abs(Math.sin(ang)) * L + 0.1, (x0 + x1) / 2, h + 0.1, (z0 + z1) / 2);
    addCollider(Math.min(x0, x1) - 0.08, Math.max(x0, x1) + 0.08, Math.min(z0, z1) - 0.08, Math.max(z0, z1) + 0.08, 'lattice');
  };
  run(6, -21.3, 18, -21.3);          // behind the north beds (right of the hero-08 view)
  run(-24, -21.3, -14, -21.3);
  run(-39.2, 4.5, -39.2, -6);        // in front of the greenhouse
  run(31.2, 21.5, 31.2, 13.5, 2.4);  // screening the shade tunnels from the beds
  sb.build(scene, 'lattice');
}
