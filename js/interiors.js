// Interiors and dressing: shop hut (billing & gift gallery), pots pavilion, café hut.
import * as THREE from 'three';
import * as T from './textures.js';
import { StaticBatch, paint, merge, mulberry32, rr, jitterColor } from './util.js';
import { addCollider, addBoxCollider } from './colliders.js';
import { M } from './world.js';
import { B } from './buildings.js';
import { instanced, archetype } from './plants.js';
import { LODPlants, heroBushGeo, leafMat, floraGeo, flowerMat, flowerGeoCached } from './flora.js';
import { registerLamp, bulbMat } from './lamps.js';
import { crateGeo, crateMat, propMat, propMetal, sackGeo } from './props.js';

export const focusTargets = {};   // named objects for hotspot highlight

const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ---------------- ceramic pots (lathe) ---------------- */
function lathe(profile, seg = 14) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
export const POT_SHAPES = {
  planter: lathe([[0, 0], [0.32, 0], [0.36, 0.05], [0.42, 0.7], [0.46, 0.74], [0.46, 0.8], [0.4, 0.8], [0.38, 0.72], [0, 0.72]]),
  bowl: lathe([[0, 0], [0.25, 0], [0.42, 0.25], [0.5, 0.5], [0.52, 0.55], [0.46, 0.55], [0, 0.5]]),
  cylinder: lathe([[0, 0], [0.4, 0], [0.42, 0.02], [0.42, 0.9], [0.38, 0.9], [0, 0.85]], 12),
  urn: lathe([[0, 0], [0.22, 0], [0.26, 0.05], [0.42, 0.35], [0.46, 0.6], [0.36, 0.85], [0.26, 0.95], [0.3, 1.0], [0.28, 1.04], [0, 1.0]], 16),
  terracotta: lathe([[0, 0], [0.3, 0], [0.42, 0.7], [0.48, 0.72], [0.48, 0.82], [0.44, 0.82], [0, 0.75]], 12),
};
const potMats = {};
function potMat(kind) {
  return potMats[kind] || (potMats[kind] = kind === 'glaze'
    ? new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05, color: '#ffffff' })
    : kind === 'terracotta' ? new THREE.MeshStandardMaterial({ roughness: 0.9, color: '#ffffff' })
      : new THREE.MeshStandardMaterial({ roughness: 0.32, color: '#ffffff' }));
}

/* ============================== Z2 shop hut interior ============================== */
export function buildShopInterior(scene) {
  const sb = new StaticBatch();
  const x0 = 14, x1 = 26, z0 = 26, z1 = 34;
  // red oxide floor inside
  const floor = new THREE.MeshStandardMaterial({ color: '#7b4a3a', roughness: 0.6 });
  sb.box(floor, 11.6, 0.02, 7.6, 20, 0.19, 30, 0, { cast: false });

  // billing counter top items: POS, receipt printer, UPI standee, carry bags
  const cx = x1 - 2.4, cz = z0 + 3.3, top = 1.225;
  const parts = [
    box(0.22, 0.05, 0.3, cx - 0.6, top + 0.025, cz, '#222'), box(0.2, 0.16, 0.02, cx - 0.6, top + 0.12, cz + 0.12, '#1a1a1a'),
    box(0.16, 0.13, 0.2, cx - 0.2, top + 0.065, cz, '#f0f0ec'), box(0.1, 0.002, 0.08, cx - 0.2, top + 0.131, cz - 0.04, '#fafafa'),
    box(0.34, 0.3, 0.12, cx + 0.95, top + 0.15, cz, '#c79a63'), box(0.34, 0.3, 0.12, cx + 0.95, top + 0.15, cz + 0.13, '#b88a55'),
    box(0.4, 0.42, 0.02, cx + 1.25, 0.21 + 0.21, cz - 0.38, '#2b2b2b'),                                      // dustbin-ish
  ];
  sb.add(merge(parts, false), vc, null);
  // POS screen + UPI standee as textured planes
  const qr = canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0B5D1E'; g.fillRect(0, 0, w, 60);
    g.fillStyle = '#fff'; g.font = '700 30px "Source Sans 3"'; g.textAlign = 'center'; g.fillText('Scan & Pay · UPI', w / 2, 40);
    const rnd = mulberry32(5); g.fillStyle = '#111';
    for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) if (rnd() < .5) g.fillRect(28 + x * 8, 80 + y * 8, 8, 8);
    for (const [qx, qy] of [[28, 80], [172, 80], [28, 224]]) { g.fillStyle = '#111'; g.fillRect(qx, qy, 56, 56); g.fillStyle = '#fff'; g.fillRect(qx + 8, qy + 8, 40, 40); g.fillStyle = '#111'; g.fillRect(qx + 16, qy + 16, 24, 24); }
    g.fillStyle = '#019645'; g.font = '700 26px "Roboto Slab"'; g.fillText("PAPAYA'S NURSERY", w / 2, 330);
    g.fillStyle = '#666'; g.font = '20px "Source Sans 3"'; g.fillText('Cash · UPI', w / 2, 362);
  });
  const standee = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshStandardMaterial({ map: qr, roughness: 0.6 }));
  standee.position.set(cx + 0.3, top + 0.12, cz + 0.32); standee.rotation.set(-0.2, 0, 0); standee.castShadow = true;
  scene.add(standee);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.13), new THREE.MeshStandardMaterial({ color: '#0d2a1a', emissive: '#2fbf6a', emissiveIntensity: 0.4 }));
  scr.position.set(cx - 0.6, top + 0.12, cz + 0.13); scene.add(scr);

  // stocked pine shelves on the back wall: fertiliser & compost bags, seed packets, small tools
  const rnd = mulberry32(48);
  const bagCols = ['#2f7d3a', '#d8c27a', '#7a4a2a', '#e9e4d6', '#c43b2f', '#3b6fb0', '#e1a23a'];
  const items = [];
  for (let i = 0; i < 3; i++) {
    const sx = x0 + 1.2 + i * 1.9;
    for (let s = 0; s < 5; s++) {
      const y = 0.35 + s * 0.45 + 0.02;
      if (s < 2) {               // bags on the lower shelves
        for (let k = 0; k < 4; k++) items.push(box(0.36, 0.34, 0.3, sx - 0.6 + k * 0.4, y + 0.17, z1 - 0.58, bagCols[(rnd() * bagCols.length) | 0]));
      } else if (s < 4) {        // seed packets and small boxes
        for (let k = 0; k < 9; k++) items.push(box(0.1, 0.16, 0.03, sx - 0.72 + k * 0.18, y + 0.08, z1 - 0.45, bagCols[(rnd() * bagCols.length) | 0]));
      } else {                   // small pots, trowels
        for (let k = 0; k < 5; k++) items.push(box(0.12, 0.12, 0.12, sx - 0.6 + k * 0.3, y + 0.06, z1 - 0.55, k % 2 ? '#f1efe8' : '#b8653f'));
      }
    }
  }
  // a wooden board on the east brick wall: services (from a real sign)
  sb.add(merge(items, false), vc, null);
  const board = T.signBoard(['Outdoor Plants · Greenwall', 'Pots on Rent · Gift Gallery'], { w: 1024, h: 300, bg: '#6C5A42', fg: '#F6EEDB', font: '700 68px "Roboto Slab"' });
  const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.76), new THREE.MeshStandardMaterial({ map: board, roughness: 0.8 }));
  bm.position.set(x1 - 0.27, 1.9, z0 + 5.6); bm.rotation.y = -Math.PI / 2; bm.castShadow = true; scene.add(bm);
  // the same board facing the beds, under the front eave
  const bm2 = bm.clone(); bm2.position.set(17.5, 2.15, z0 - 0.02); bm2.rotation.y = Math.PI; bm2.scale.setScalar(0.85); scene.add(bm2);
  focusTargets.billing = { center: new THREE.Vector3(cx, 1.1, cz), size: 3.5 };

  // cane baskets hanging from the rafters (with ropes)
  const basket = lathe([[0, 0], [0.12, 0.01], [0.2, 0.08], [0.24, 0.2], [0.25, 0.22], [0, 0.22]], 12);
  const caneTex = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#c49a5c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8e6a36'; g.lineWidth = 2; for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, h); g.stroke(); } for (let y = 0; y < h; y += 5) { g.strokeStyle = 'rgba(80,50,20,.35)'; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
  caneTex.wrapS = caneTex.wrapT = THREE.RepeatWrapping;
  const caneMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.9, side: THREE.DoubleSide });
  const bl = [];
  for (let i = 0; i < 7; i++) { const x = x0 + 1 + i * 1.3, z = z0 + 1.2 + (i % 2) * 1.2, y = 2.0 + (i % 3) * 0.12; bl.push({ x, y, z, s: 0.9 + (i % 3) * 0.25, ry: i }); }
  scene.add(instanced(basket, caneMat, bl, { cast: true, hueJitter: 0.05 }));
  const ropes = []; for (const b of bl) ropes.push(box(0.01, 0.6, 0.01, b.x, b.y + 0.5, b.z, '#3a2e22'));
  sb.add(merge(ropes, false), vc, null, { cast: false });

  // three warm pendant lamps
  const shadeG = lathe([[0, 0.18], [0.05, 0.18], [0.2, 0.0], [0.21, 0.0]], 16);
  for (const [px, pz] of [[16.5, 29.2], [20, 29.2], [23.5, 29.2]]) {
    const sh = new THREE.Mesh(shadeG, new THREE.MeshStandardMaterial({ color: '#1f3b2a', roughness: 0.5, side: THREE.DoubleSide }));
    sh.position.set(px, 2.25, pz); scene.add(sh);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bulbMat('#FFC27A', 0.3, 3.2)); bulb.position.set(px, 2.25, pz); scene.add(bulb);
    sb.add(box(0.01, 0.5, 0.01, px, 2.68, pz, '#111'), vc, null, { cast: false });
    registerLamp(new THREE.Vector3(px, 2.1, pz), '#FFB46B', 7, 8);
  }

  // outside: stacked blue crates for customers, white pots, a water dispenser on a stool
  const cg = crateGeo(), cm = crateMat();
  const crates = new StaticBatch();
  for (let i = 0; i < 5; i++) crates.add(cg, cm, new THREE.Matrix4().makeRotationY(0.05 * i).setPosition(13.3, 0.3 * i, 24.6), { cast: true });
  for (let i = 0; i < 3; i++) crates.add(cg, cm, new THREE.Matrix4().makeRotationY(-0.1 * i).setPosition(14.1, 0.3 * i, 24.4), { cast: true });
  crates.add(cg, cm, new THREE.Matrix4().makeRotationY(0.8).setPosition(15.2, 0, 24.2));
  crates.build(scene, 'crates-hut');
  addBoxCollider(13.7, 24.5, 1.6, 0.6);
  sb.add(merge([box(0.4, 0.45, 0.4, x1 - 0.6, 0.41, z0 + 0.9, '#d9d2c3'), paint(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 12).translate(x1 - 0.6, 0.86, z0 + 0.9), '#bcd3e3')], false), vc, null);
  sb.build(scene, 'shop-interior');
}

/* ============================== Z2b pots pavilion dressing ============================== */
export function buildPavilionInterior(scene) {
  const cx = 34, cz = 29;
  const rnd = mulberry32(88);
  const sb = new StaticBatch();
  const shelves = [];
  // ladder shelves (pine) along the back, black steel racks on the sides
  const unit = (x, z, ry, w, steel) => {
    const mat = steel ? B.steel : B.pine;
    const dx = Math.cos(ry), dz = -Math.sin(ry);
    for (const s of [-1, 1]) sb.box(mat, 0.05, 2.3, 0.45, x + dx * s * w / 2, 1.15 + 0.15, z + dz * s * w / 2, ry);
    for (let t = 0; t < 5; t++) { sb.box(mat, w, 0.035, 0.45, x, 0.3 + t * 0.46, z, ry, { cast: t === 4 }); shelves.push({ x, z, ry, w, y: 0.32 + t * 0.46, tier: t }); }
    addBoxCollider(x, z, w, 0.5, ry);
  };
  for (let i = 0; i < 4; i++) unit(cx - 4.4 + i * 2.95, cz + 4.1, 0, 2.6, i === 1);
  unit(cx - 5.5, cz + 0.6, Math.PI / 2, 2.4, true);
  unit(cx + 5.5, cz + 0.6, Math.PI / 2, 2.4, true);
  unit(cx + 5.5, cz - 2.4, Math.PI / 2, 2.2, false);
  // pots on the shelves: graded sizes, bigger at the bottom
  const lists = { planter: [], bowl: [], cylinder: [], terracotta: [] };
  const cols = ['#F3F1EA', '#F3F1EA', '#efe8d8', '#F3F1EA', '#e8e3d6', '#9fc8c0', '#c9d8cf', '#d8d4cc', '#7fb3b0'];
  for (const sh of shelves) {
    const size = 0.34 - sh.tier * 0.05;
    const n = Math.floor(sh.w / (size * 0.95));
    for (let k = 0; k < n; k++) {
      const off = -sh.w / 2 + (k + 0.5) * (sh.w / n);
      const kind = sh.tier === 0 ? (rnd() < .5 ? 'planter' : 'cylinder') : sh.tier === 4 ? 'bowl' : ['planter', 'cylinder', 'bowl', 'terracotta'][(rnd() * 4) | 0];
      const s = size * rr(0.8, 1.05, rnd);
      const col = kind === 'terracotta' ? jitterColor('#c06b45', 0.02, 0.05, 0.05, rnd) : jitterColor(cols[(rnd() * cols.length) | 0], 0.01, 0.03, 0.03, rnd);
      lists[kind].push({ x: sh.x + Math.cos(sh.ry) * off, y: sh.y, z: sh.z - Math.sin(sh.ry) * off, s, sy: s * (kind === 'bowl' ? 0.8 : 1), ry: rnd() * 6, color: col });
    }
  }
  // floor rows of big white planters and cobalt glazed urns in front
  const urns = [];
  for (let i = 0; i < 7; i++) urns.push({ x: cx - 4 + i * 1.05, y: 0.15, z: cz - 3.9 + (i % 2) * 0.3, s: rr(0.7, 1.05, rnd), ry: rnd() * 6, color: new THREE.Color(i % 3 === 2 ? '#2a4f8a' : '#1F3B73') });
  for (let i = 0; i < 6; i++) lists.planter.push({ x: cx - 3.6 + i * 1.3, y: 0.15, z: cz - 2.4, s: rr(0.55, 0.8, rnd), ry: rnd() * 6, color: jitterColor('#F3F1EA', 0.01, 0.02, 0.03, rnd) });
  for (const k in lists) scene.add(instanced(POT_SHAPES[k], potMat(k === 'terracotta' ? 'terracotta' : 'ceramic'), lists[k], { cast: true, hueJitter: 0 }));
  scene.add(instanced(POT_SHAPES.urn, potMat('glaze'), urns, { cast: true, hueJitter: 0 }));
  for (const u of urns) addBoxCollider(u.x, u.z, 0.8 * u.s, 0.8 * u.s);
  focusTargets.urn = { center: new THREE.Vector3(urns[3].x, 0.6, urns[3].z), size: 1.6 };

  // white wrought-iron plant stands (photo 05)
  const stand = [];
  for (let i = 0; i < 3; i++) {
    const sx = cx - 6.8 + i * 0.7, sz = cz - 3.2 - i * 0.2, h = 1.6 + i * 0.25;
    for (const [ox, oz] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) stand.push(new THREE.CylinderGeometry(0.012, 0.012, h, 4).translate(sx + ox, h / 2, sz + oz));
    for (let t = 0.4; t < h; t += 0.45) stand.push(new THREE.BoxGeometry(0.44, 0.02, 0.44).translate(sx, t, sz));
    stand.push(new THREE.TorusGeometry(0.16, 0.012, 4, 12).rotateY(Math.PI / 2).translate(sx, h + 0.1, sz));
  }
  sb.add(merge(stand, false), M.whitePaint, null);
  // WELCOME board on a little easel
  const wt = T.signBoard(['WELCOME'], { w: 512, h: 128, bg: '#c9a46a', fg: '#3b2a1a', font: '800 76px "Roboto Slab"', border: '#7a5a36' });
  const wb = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.22), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }));
  wb.position.set(cx - 1.2, 1.05, cz - 4.6); wb.rotation.y = 0.1; wb.castShadow = true; scene.add(wb);
  sb.box(B.pine, 0.04, 1.0, 0.04, cx - 1.6, 0.5, cz - 4.58, 0.1); sb.box(B.pine, 0.04, 1.0, 0.04, cx - 0.8, 0.5, cz - 4.66, 0.1);
  // path lined with magenta chrysanthemums (in pots) leading in from the beds
  const bags = [], pl = [], fls = [];
  for (let i = 0; i < 16; i++) for (const sdx of [-1, 1]) {
    const x = cx + sdx * 0.95 + rr(-0.05, 0.05, rnd), z = cz - 5.6 - i * 0.36;
    bags.push({ x, z, sx: 0.15, sy: 0.27, sz: 0.15, ry: rnd() * 6 });
    const s = rr(1.0, 1.25, rnd);
    pl.push({ x, y: 0.25, z, s, ry: rnd() * 6 });
    for (let f = 0; f < 7; f++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * 0.13 * s; fls.push({ x: x + Math.cos(a) * r, y: 0.25 + 0.2 * s * rr(0.8, 1.05, rnd) + 0.03, z: z + Math.sin(a) * r, s: rr(0.9, 1.2, rnd), ry: rnd() * 6, tx: rr(-.3, .3, rnd), tz: rr(-.3, .3, rnd), color: new THREE.Color().setHSL(0.9 + rr(-0.02, 0.02, rnd), rr(0.55, 0.7, rnd), rr(0.42, 0.55, rnd)) }); }
  }
  scene.add(instanced(polyGeoRef(), polyMatRef(), bags, { cast: true, hueJitter: -1 }));
  new LODPlants(scene, floraGeo('shevanti', true), floraGeo('shevanti', false), leafMat(), pl, { near: 8 });
  scene.add(instanced(flowerGeoCached('pompom', 0.034), flowerMat(), fls, { cast: false, hueJitter: 0 }));
  addCollider(cx - 1.15, cx - 0.75, cz - 11.5, cz - 5.3); addCollider(cx + 0.75, cx + 1.15, cz - 11.5, cz - 5.3);
  // tube lights under the roof (glow at night; white pots light up)
  for (const [lx, lz] of [[cx - 3, cz + 2.2], [cx + 3, cz + 2.2], [cx, cz - 1.5]]) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8).rotateZ(Math.PI / 2), bulbMat('#f4f8ff', 0.2, 3.0));
    tube.position.set(lx, 2.45, lz); scene.add(tube);
    registerLamp(new THREE.Vector3(lx, 2.3, lz), '#eef3ff', 9, 10);
  }
  sb.build(scene, 'pavilion-interior');
}
import { polybagGeo, polybagMat } from './plants.js';
let _pg; function polyGeoRef() { return _pg || (_pg = polybagGeo()); }
function polyMatRef() { return polybagMat(); }

/* ============================== café hut furniture ============================== */
export function buildCafeFurniture(scene) {
  const sb = new StaticBatch();
  const cx = -15, cz = 31;
  const iron = [];
  const table = (x, z) => {
    iron.push(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 16).translate(x, 0.74, z));
    iron.push(new THREE.CylinderGeometry(0.025, 0.04, 0.72, 6).translate(x, 0.37, z));
    for (let a = 0; a < 3; a++) iron.push(new THREE.BoxGeometry(0.5, 0.02, 0.03).rotateY(a * 2.09).translate(x, 0.03, z));
    for (const a of [0, Math.PI]) {             // two chairs per table
      const chx = x + Math.cos(a) * 0.65, chz = z + Math.sin(a) * 0.65;
      iron.push(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 12).translate(chx, 0.45, chz));
      for (const [ox, oz] of [[-.15, -.15], [.15, -.15], [.15, .15], [-.15, .15]]) iron.push(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 4).translate(chx + ox, 0.225, chz + oz));
      const back = new THREE.TorusGeometry(0.2, 0.014, 4, 12, Math.PI); back.rotateY(a + Math.PI / 2); back.translate(chx + Math.cos(a) * 0.17, 0.62, chz + Math.sin(a) * 0.17); iron.push(back);
    }
    addBoxCollider(x, z, 1.8, 0.8);
  };
  table(cx - 0.8, cz - 1.2); table(cx + 1.0, cz + 0.8);
  sb.add(merge(iron, false), M.whitePaint, null);
  // one red parasol in front of the hut
  const px = cx + 4.2, pz = cz - 3.8;
  const can = new THREE.ConeGeometry(1.4, 0.45, 8, 1, true); can.translate(px, 2.35, pz);
  sb.add(can, new THREE.MeshStandardMaterial({ color: '#c4302a', roughness: 0.8, side: THREE.DoubleSide }), null);
  sb.add(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6).translate(px, 1.25, pz), M.iron, null);
  sb.add(new THREE.CylinderGeometry(0.3, 0.35, 0.12, 10).translate(px, 0.06, pz), M.iron, null);
  addBoxCollider(px, pz, 0.5, 0.5);
  // small menu board + counter inside
  sb.box(B.timber, 2.4, 1.0, 0.6, cx, 0.58, cz + 2.3);
  addBoxCollider(cx, cz + 2.3, 2.4, 0.6);
  const mt = T.signBoard(['❦'], { w: 512, h: 256, bg: '#1f2a22', fg: '#5fae5a', font: '700 120px "Roboto Slab"', border: '#6C5A42' });
  const mb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.9 }));
  mb.position.set(cx - 2.3, 1.6, cz + 2.75); scene.add(mb);
  registerLamp(new THREE.Vector3(cx, 2.2, cz), '#FFB46B', 6, 8);
  sb.build(scene, 'cafe-furniture');
}

/* ============================== Z5 greenhouse interior: pool, deck, alocasia, benches ============================== */
function alocasiaLeafTex() {
  return canvasTex(256, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    // heart / arrow shaped elephant-ear leaf, tip at the bottom
    g.beginPath();
    g.moveTo(w / 2, h * 0.16);
    g.bezierCurveTo(w * 0.15, -h * 0.02, -w * 0.06, h * 0.34, w * 0.1, h * 0.58);
    g.bezierCurveTo(w * 0.22, h * 0.78, w * 0.4, h * 0.9, w / 2, h * 0.99);
    g.bezierCurveTo(w * 0.6, h * 0.9, w * 0.78, h * 0.78, w * 0.9, h * 0.58);
    g.bezierCurveTo(w * 1.06, h * 0.34, w * 0.85, -h * 0.02, w / 2, h * 0.16);
    g.closePath();
    const grd = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.5, w * 0.7);
    grd.addColorStop(0, '#6f9a3e'); grd.addColorStop(0.6, '#4f7f31'); grd.addColorStop(1, '#3c6a28');
    g.fillStyle = grd; g.fill();
    g.save(); g.clip();
    g.strokeStyle = 'rgba(225,235,170,.8)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, h * 0.18); g.lineTo(w / 2, h * 0.97); g.stroke();
    g.lineWidth = 2.5;
    for (let i = 0; i < 7; i++) {
      const y = h * (0.24 + i * 0.1);
      for (const sgn of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + sgn * w * 0.22, y + h * 0.02, w / 2 + sgn * w * 0.44, y + h * 0.1 + i * 3); g.stroke(); }
    }
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, w / 2, h);
    g.restore();
  });
}
/** Giant alocasia clump: arching petioles carrying 1–1.5 m leaves. */
function alocasiaGeo(seed) {
  const rnd = mulberry32(seed), stems = [], leaves = [];
  const n = 6 + (rnd() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.5, len = 1.0 + rnd() * 0.7;
    const tip = new THREE.Vector3(Math.cos(a) * len * 0.55, 0.6 + len * 0.75, Math.sin(a) * len * 0.55);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(tip.x * 0.2, tip.y * 0.9, tip.z * 0.2), tip);
    stems.push(paint(new THREE.TubeGeometry(curve, 6, 0.025, 5, false), '#7d9a4a'));
    const L = 1.0 + rnd() * 0.5;
    const leaf = new THREE.PlaneGeometry(L * 0.8, L, 2, 4);
    const p = leaf.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k); p.setZ(k, -Math.abs(x) * 0.25 + (y / L) * (y / L) * 0.25); }
    leaf.translate(0, -L * 0.42, 0);           // attach near the top of the leaf (peltate)
    leaf.rotateX(-0.9 - rnd() * 0.4);
    leaf.rotateY(-a + Math.PI / 2);
    leaf.translate(tip.x, tip.y, tip.z);
    paint(leaf, '#ffffff');
    leaves.push(leaf);
  }
  return { stems: merge(stems, false), leaves: merge(leaves) };
}
function rosetteGeo() {
  const parts = [];
  for (let ring = 0; ring < 3; ring++) {
    const n = 5 - ring;
    for (let i = 0; i < n; i++) {
      const c = new THREE.ConeGeometry(0.02 - ring * 0.004, 0.07 - ring * 0.012, 3);
      c.rotateZ(Math.PI / 2 - 0.5 - ring * 0.35); c.translate(0.03 - ring * 0.008, 0.02 + ring * 0.012, 0); c.rotateY((i / n) * Math.PI * 2 + ring * 0.4);
      parts.push(paint(c, ring === 2 ? '#a9c99a' : '#7fa87a'));
    }
  }
  return merge(parts, false);
}
function cactusGeo() {
  const b = new THREE.CylinderGeometry(0.03, 0.035, 0.16, 8, 2); b.translate(0, 0.08, 0);
  const arm = new THREE.CylinderGeometry(0.018, 0.02, 0.07, 6); arm.translate(0.04, 0.1, 0);
  return paint(merge([b, arm], false), '#4f7d3a');
}
export function buildGreenhouseInterior(scene, env) {
  const sb = new StaticBatch();
  const rnd = mulberry32(512);
  // woven ground cover over the greenhouse floor
  const gc = new THREE.PlaneGeometry(29.4, 36).rotateX(-Math.PI / 2);
  const gu = gc.attributes.uv; for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) * 14.7, gu.getY(i) * 18);
  sb.add(gc, new THREE.MeshStandardMaterial({ map: T.groundCover('#3d4038', 'ghcov'), roughness: 1 }), new THREE.Matrix4().makeTranslation(-54.9, 0.012, -16.6), { cast: false });
  // ---- pool (16 × 5) with tiled walls, caustic floor and rippling water ----
  const px0 = -58.5, px1 = -53.5, pz0 = -22, pz1 = -6, pcx = (px0 + px1) / 2, pcz = (pz0 + pz1) / 2;
  const tile = new THREE.MeshStandardMaterial({ color: '#4fc1bc', roughness: 0.3 });
  sb.box(tile, 5.3, 0.25, 0.15, pcx, 0.12, pz0 - 0.075); sb.box(tile, 5.3, 0.25, 0.15, pcx, 0.12, pz1 + 0.075);
  sb.box(tile, 0.15, 0.25, 16, px0 - 0.075, 0.12, pcz);
  const caus = T.caustics(); caus.wrapS = caus.wrapT = THREE.RepeatWrapping; caus.repeat.set(3, 9);
  const floorMat = new THREE.MeshStandardMaterial({ color: '#3fb0ab', roughness: 0.6, emissive: '#ffffff', emissiveMap: caus, emissiveIntensity: 0.22 });
  const pf = new THREE.Mesh(new THREE.PlaneGeometry(5, 16).rotateX(-Math.PI / 2), floorMat); pf.position.set(pcx, -0.25, pcz); scene.add(pf);
  for (const [w, d, x, z] of [[5, 0.02, pcx, pz0], [5, 0.02, pcx, pz1], [0.02, 16, px0, pcz], [0.02, 16, px1, pcz]]) sb.box(tile, w, 0.5, d, x, -0.02, z, 0, { cast: false });
  const wn = T.waterNormal(); wn.repeat.set(2, 6);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(5, 16).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#3FB6B2', roughness: 0.08, metalness: 0.1, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35), transparent: true, opacity: 0.78 }));
  water.position.set(pcx, 0.05, pcz); water.receiveShadow = true; scene.add(water);
  addCollider(px0 - 0.15, px1, pz0 - 0.15, pz1 + 0.15, 'pool');
  // ---- orange timber deck (2 m) with black railing on the pool side, and a landing at the south end ----
  const dm = new THREE.MeshStandardMaterial({ map: T.deck(), roughness: 0.7 });
  const deck = (x0, x1, z0, z1) => {
    const g = new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (z1 - z0) / 1.2, uv.getY(i) * (x1 - x0) / 1.2);
    g.rotateY(0); sb.add(g, dm, new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0.06, (z0 + z1) / 2), { cast: false });
  };
  deck(px1, px1 + 2, pz0 - 1, pz1 + 1); deck(px0 - 0.2, px1 + 2, pz1 + 1, pz1 + 3);
  const rail = [];
  for (let z = pz0; z <= pz1 + 0.01; z += 1.6) rail.push(new THREE.BoxGeometry(0.04, 1.0, 0.04).translate(px1 + 0.05, 0.62, z));
  rail.push(new THREE.BoxGeometry(0.05, 0.05, pz1 - pz0).translate(px1 + 0.05, 1.12, pcz), new THREE.BoxGeometry(0.03, 0.03, pz1 - pz0).translate(px1 + 0.05, 0.62, pcz));
  sb.add(merge(rail, false), M.iron, null);
  addCollider(px1, px1 + 0.12, pz0, pz1, 'rail');
  focusTargets.alocasia = { center: new THREE.Vector3(px1 - 0.6, 1.4, -12), size: 3 };
  // ---- giant alocasia arching over the water (both banks) ----
  const al = alocasiaGeo(77);
  const aloLeafMat = new THREE.MeshStandardMaterial({ map: alocasiaLeafTex(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, vertexColors: true });
  const stemMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  const alist = [];
  for (let z = pz0 + 0.8; z < pz1; z += 2.1) alist.push({ x: px1 - 0.4, y: 0.05, z: z + rr(-.3, .3, rnd), s: rr(0.9, 1.25, rnd), ry: rr(2.4, 3.8, rnd) });
  for (let z = pz0 + 1.6; z < pz1; z += 2.6) alist.push({ x: px0 - 0.9, y: 0, z, s: rr(1.0, 1.35, rnd), ry: rr(-0.6, 0.6, rnd) });
  scene.add(instanced(al.stems, stemMat, alist, { cast: true, hueJitter: 0.03 }));
  scene.add(instanced(al.leaves, addWindLite(aloLeafMat), alist, { cast: true, hueJitter: 0.05 }));
  // planters for the bank-side alocasia
  for (const a of alist) if (a.x > pcx) sb.add(POT_SHAPES.cylinder, potMat('ceramic'), new THREE.Matrix4().makeScale(0.45, 0.4, 0.45).setPosition(a.x, 0, a.z));
  // ---- mesh benches of succulents, cacti and jade in small white pots (west bay) ----
  const meshTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#d9d5cc'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 4; x < w; x += 8) g.fillRect(x + 1, y + 1, 5, 5); });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
  const benchMat = new THREE.MeshStandardMaterial({ map: meshTex, alphaMap: meshTex, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide });
  const pots = [], succ = [], cact = [];
  const bench = (x, z0, z1, w = 1.4) => {
    const g = new THREE.PlaneGeometry(w, z1 - z0).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.1, uv.getY(i) * (z1 - z0) / 0.1);
    sb.add(g, benchMat, new THREE.Matrix4().makeTranslation(x, 0.8, (z0 + z1) / 2));
    for (let z = z0; z <= z1 + 0.01; z += 2) for (const sx of [-1, 1]) sb.box(M.pipe, 0.04, 0.8, 0.04, x + sx * w * 0.45, 0.4, z);
    sb.box(M.pipe, 0.04, 0.04, z1 - z0, x - w / 2, 0.8, (z0 + z1) / 2); sb.box(M.pipe, 0.04, 0.04, z1 - z0, x + w / 2, 0.8, (z0 + z1) / 2);
    addCollider(x - w / 2, x + w / 2, z0, z1, 'bench');
    for (let zz = z0 + 0.1; zz < z1 - 0.05; zz += 0.2) for (let xx = x - w / 2 + 0.1; xx < x + w / 2 - 0.05; xx += 0.2) {
      if (rnd() < 0.06) continue;
      pots.push({ x: xx, y: 0.8, z: zz, s: rr(0.13, 0.16, rnd), sy: 0.14, ry: rnd() * 6, color: new THREE.Color('#F3F1EA') });
      (rnd() < 0.25 ? cact : succ).push({ x: xx, y: 0.92, z: zz, s: rr(0.8, 1.3, rnd), ry: rnd() * 6 });
    }
  };
  bench(-67, -32, -6); bench(-63.5, -32, -6); bench(-67, -3, 0); 
  scene.add(instanced(new THREE.CylinderGeometry(0.42, 0.36, 0.9, 8).translate(0, 0.45, 0), potMat('ceramic'), pots, { cast: false, hueJitter: 0 }));
  scene.add(instanced(rosetteGeo(), stemMat, succ, { cast: false, hueJitter: 0.08 }));
  scene.add(instanced(cactusGeo(), stemMat, cact, { cast: false, hueJitter: 0.06 }));
  // ---- seedling trays on coco-peat beds with drip lines (east bay) ----
  const trayTex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#5a3d2a'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { g.fillStyle = '#2a1d14'; g.fillRect(x - 3, y - 3, 7, 7); g.fillStyle = `hsl(${95 + Math.random() * 20},55%,${35 + Math.random() * 18}%)`; g.beginPath(); g.arc(x + .5, y + .5, 2.6, 0, 7); g.fill(); }
  });
  trayTex.wrapS = trayTex.wrapT = THREE.RepeatWrapping;
  const trayMat = new THREE.MeshStandardMaterial({ map: trayTex, roughness: 0.9 });
  for (const x of [-47.5, -44.5, -41.8]) {
    const z0 = -33, z1 = -16;
    const g = new THREE.BoxGeometry(1.6, 0.3, z1 - z0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1, uv.getY(i) * (z1 - z0) / 2);
    sb.add(g, trayMat, new THREE.Matrix4().makeTranslation(x, 0.15, (z0 + z1) / 2), { cast: false });
    for (const dx of [-0.4, 0, 0.4]) sb.add(paint(new THREE.CylinderGeometry(0.008, 0.008, z1 - z0, 4).rotateX(Math.PI / 2), '#111'), vc, new THREE.Matrix4().makeTranslation(x + dx, 0.32, (z0 + z1) / 2), { cast: false });
    addCollider(x - 0.8, x + 0.8, z0, z1, 'seedbed');
  }
  // ---- foliage benches near the door (aglaonema, money plant), like photo 11 ----

  const ag = [], po = [], ap = [];
  const fbench = (x, z0, z1) => {
    const g = new THREE.PlaneGeometry(1.4, z1 - z0).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * (z1 - z0) / 0.1);
    sb.add(g, benchMat, new THREE.Matrix4().makeTranslation(x, 0.8, (z0 + z1) / 2));
    for (let z = z0; z <= z1 + 0.01; z += 2) for (const sx of [-1, 1]) sb.box(M.pipe, 0.04, 0.8, 0.04, x + sx * 0.63, 0.4, z);
    addCollider(x - 0.7, x + 0.7, z0, z1, 'bench');
    for (let zz = z0 + 0.15; zz < z1; zz += 0.26) for (const xx of [x - 0.45, x - 0.15, x + 0.15, x + 0.45]) {
      ap.push({ x: xx, y: 0.8, z: zz, sx: 0.12, sy: 0.18, sz: 0.12, ry: rnd() * 6 });
      (x < -45 ? ag : po).push({ x: xx, y: 0.96, z: zz, s: rr(0.9, 1.3, rnd), ry: rnd() * 6 });
    }
  };
  fbench(-47.5, -8, 0); fbench(-43, -6, 0);
  scene.add(instanced(polyGeoRef(), polyMatRef(), ap, { cast: false, hueJitter: -1 }));
  new LODPlants(scene, heroBushGeo('agla', true, 5), heroBushGeo('agla', false, 5), leafMat(), ag, { near: 8 });
  new LODPlants(scene, heroBushGeo('pothos', true, 5), heroBushGeo('pothos', false, 5), leafMat(), po, { near: 8 });
  // ---- hanging baskets with trailing vines along the trusses ----
  const hb = [], vines = [];
  const vineG = [];
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const g = new THREE.PlaneGeometry(0.06, 0.7).translate(0, -0.35, 0); g.rotateY(a); g.translate(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14); vineG.push(paint(g, '#5f9a35')); }
  const vineGeo = merge(vineG, false);
  const vineMat = new THREE.MeshStandardMaterial({ map: canvasTex(32, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 9) { g.fillStyle = `hsl(${80 + Math.random() * 25},55%,${38 + Math.random() * 15}%)`; g.beginPath(); g.ellipse(w / 2 + Math.sin(y * .2) * 6, y, 7, 5, 0.5, 0, 7); g.fill(); } }), alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true, roughness: 0.7 });
  for (let z = -32; z < 0; z += 3) for (const x of [-64.8, -55, -45.2]) { if (x === -55 && z > -24 && z < -4) continue; hb.push({ x, y: 3.0, z, s: 1.1, ry: z }); vines.push({ x, y: 3.0, z, s: rr(0.8, 1.2, rnd), ry: z }); }
  const basket = lathe([[0, 0], [0.12, 0.01], [0.18, 0.08], [0.2, 0.18], [0, 0.18]], 10);
  scene.add(instanced(basket, new THREE.MeshStandardMaterial({ color: '#2a2a2a', roughness: 0.6 }), hb, { cast: false, hueJitter: -1 }));
  scene.add(instanced(vineGeo, addWindLite(vineMat), vines, { cast: false, hueJitter: 0.05 }));
  // ---- interior lights (dome glows like a lantern at night) ----
  for (const [lx, lz] of [[-55, -28], [-55, -14], [-55, -2], [-65, -18], [-45, -24], [-45, -6]]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), bulbMat('#FFD9A0', 0.1, 3.0)); b.position.set(lx, 4.3, lz); scene.add(b);
    registerLamp(new THREE.Vector3(lx, 4.0, lz), '#FFD49A', 14, 14);
  }
  sb.build(scene, 'greenhouse-interior');
  // animated water
  return {
    update(t) { wn.offset.set(t * 0.02, t * 0.035); caus.offset.set(Math.sin(t * 0.3) * 0.05 + t * 0.01, t * 0.02); floorMat.emissiveIntensity = 0.18 + 0.06 * Math.sin(t * 1.3); },
  };
}
import { addWind } from './plants.js';
function addWindLite(m) { return addWind(m, 0.03, 2); }
