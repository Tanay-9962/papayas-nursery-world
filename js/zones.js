// Z4 shade-net interiors + aquarium, Z6 trees/palms/fruit plants, Z7 potting yard dressing.
import * as THREE from 'three';
import * as T from './textures.js';
import { StaticBatch, paint, merge, mulberry32, rr } from './util.js';
import { addCollider, addBoxCollider } from './colliders.js';
import { M, buildPalms } from './world.js';
import { B } from './buildings.js';
import { instanced, polybagGeo, polybagMat, rainTreeGeo, treeMats, archetype } from './plants.js';
import { LODPlants, heroBushGeo, leafMat, floraGeo } from './flora.js';
import { registerLamp, bulbMat } from './lamps.js';
import { crateGeo, crateMat, propMat, propMetal, sackGeo, wheelbarrowGeo } from './props.js';
import { focusTargets } from './interiors.js';

const vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
const box = (w, h, d, x, y, z, c) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
let _bag; const bagGeo = () => _bag || (_bag = polybagGeo());
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* ============================== Z4 shade-net interiors ============================== */
export function buildShadeInterior(scene, atmos) {
  const rnd = mulberry32(404);
  const sb = new StaticBatch();
  const bags = [], areca = [], fern = [], pothos = [], agla = [], syng = [];
  // tunnel 1 (x 35.5): palm-lined aisle (photo 10)
  for (let z = -11.4; z < 17.6; z += 0.55) for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const x = 35.5 + side * (1.0 + row * 0.6) + rr(-0.06, 0.06, rnd);
    bags.push({ x, z: z + rr(-0.05, 0.05, rnd), sx: 0.17, sy: 0.32, sz: 0.17, ry: rnd() * 6 });
    areca.push({ x, y: 0.3, z, s: rr(0.75, 1.15, rnd), ry: rnd() * 6 });
  }
  addCollider(33, 34.65, -12, 18, 'palms'); addCollider(36.35, 38, -12, 18, 'palms');
  // tunnel 2 (x 42.5): ferns and syngonium on the ground, hanging money-plant pots overhead
  for (let z = -11.4; z < 17.6; z += 0.45) for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const x = 42.5 + side * (1.0 + row * 0.55) + rr(-0.05, 0.05, rnd);
    bags.push({ x, z, sx: 0.14, sy: 0.24, sz: 0.14, ry: rnd() * 6 });
    (row === 0 ? syng : fern).push({ x, y: 0.22, z, s: rr(0.8, 1.2, rnd), ry: rnd() * 6 });
  }
  addCollider(40, 41.65, -12, 18, 'ferns'); addCollider(43.35, 45, -12, 18, 'ferns');
  // flat house: mesh benches of red/pink aglaonema and money plant (photo 11)
  const meshTex = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#c9c4b8'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 4; x < w; x += 8) g.fillRect(x + 1, y + 1, 5, 5); });
  const benchMat = new THREE.MeshStandardMaterial({ map: meshTex, alphaMap: meshTex, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const x = 49 + i * 3.4, z0 = -10.5, z1 = 6.5;
    const g = new THREE.PlaneGeometry(1.5, z1 - z0).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 15, uv.getY(k) * (z1 - z0) / 0.1);
    sb.add(g, benchMat, new THREE.Matrix4().makeTranslation(x, 0.8, (z0 + z1) / 2));
    for (let z = z0; z <= z1 + .01; z += 2) for (const sx of [-1, 1]) sb.box(M.pipe, 0.04, 0.8, 0.04, x + sx * 0.68, 0.4, z);
    addCollider(x - 0.75, x + 0.75, z0, z1, 'bench');
    for (let z = z0 + 0.15; z < z1; z += 0.27) for (const dx of [-0.5, -0.17, 0.17, 0.5]) {
      bags.push({ x: x + dx, y: 0.8, z, sx: 0.12, sy: 0.18, sz: 0.12, ry: rnd() * 6 });
      (i % 3 === 1 ? pothos : agla).push({ x: x + dx, y: 0.96, z, s: rr(0.9, 1.3, rnd), ry: rnd() * 6 });
    }
  }
  focusTargets.shade = { center: new THREE.Vector3(35.5, 1.5, 3), size: 6 };
  scene.add(instanced(bagGeo(), polybagMat(), bags, { cast: true, hueJitter: -1 }));
  const lm = leafMat();
  new LODPlants(scene, heroBushGeo('raphis', true, 2), heroBushGeo('raphis', false, 2), lm, areca, { near: 9 });
  new LODPlants(scene, heroBushGeo('fern', true, 2), heroBushGeo('fern', false, 2), lm, fern, { near: 8 });
  new LODPlants(scene, heroBushGeo('syngonium', true, 2), heroBushGeo('syngonium', false, 2), lm, syng, { near: 8 });
  new LODPlants(scene, heroBushGeo('agla', true, 2), heroBushGeo('agla', false, 2), lm, agla, { near: 8 });
  new LODPlants(scene, heroBushGeo('pothos', true, 2), heroBushGeo('pothos', false, 2), lm, pothos, { near: 8 });
  // rows of hanging money-plant pots with trailing vines (tunnel 2 and along the flat house pipes)
  const hang = [], vines = [];
  for (let z = -11; z < 18; z += 1.2) for (const dx of [-0.9, 0.9]) { hang.push({ x: 42.5 + dx, y: 2.45, z, s: 1 }); vines.push({ x: 42.5 + dx, y: 2.45, z, s: rr(0.9, 1.3, rnd), ry: z * 3 }); }
  for (let x = 48; x < 69; x += 1.4) for (const z of [-12 + 4, 8 - 0.2]) { hang.push({ x, y: 3.2, z, s: 1 }); vines.push({ x, y: 3.2, z, s: rr(0.9, 1.4, rnd), ry: x * 2 }); }
  const pot = new THREE.CylinderGeometry(0.13, 0.1, 0.16, 10).translate(0, -0.08, 0);
  scene.add(instanced(pot, new THREE.MeshStandardMaterial({ color: '#f1efe8', roughness: 0.4 }), hang, { cast: false, hueJitter: -1 }));
  const vineG = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2; const g = new THREE.PlaneGeometry(0.1, 0.9, 1, 3).translate(0, -0.45, 0); g.rotateY(a); g.translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12); vineG.push(g); }
  const vineGeo = merge(vineG); paint(vineGeo, '#ffffff');
  const vineTex = canvasTex(64, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let y = 0; y < h; y += 15) { const x = w / 2 + Math.sin(y * 0.05) * 8; g.fillStyle = `hsl(${78 + Math.random() * 20},55%,${42 + Math.random() * 14}%)`; g.save(); g.translate(x, y); g.rotate((y % 30 ? 1 : -1) * 0.6); g.beginPath(); g.moveTo(0, -11); g.bezierCurveTo(-12, -14, -14, 4, 0, 11); g.bezierCurveTo(14, 4, 12, -14, 0, -11); g.fill(); g.restore(); } g.strokeStyle = '#5a7a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 0); for (let y = 0; y < h; y += 8) g.lineTo(w / 2 + Math.sin(y * 0.05) * 8, y); g.stroke(); });
  const vineMat = new THREE.MeshStandardMaterial({ map: vineTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, vertexColors: true });
  scene.add(instanced(vineGeo, vineMat, vines, { cast: false, hueJitter: 0.05 }));
  // misting nozzles: bursts every ~30 s
  const misters = [];
  for (const [x, z] of [[35.5, -6], [35.5, 6], [42.5, 0], [42.5, 12], [55, -4], [63, 2]]) {
    sb.box(M.pipe, 0.03, 0.2, 0.03, x, 3.2, z);
    const s = atmos.addSpray(90, '#eef7ff', 0.07); s.origin.set(x, 3.1, z); s.dir.set(0, -0.3, 0); s.speed = 1.4; s.spread = 1.6; s.gravity = 0.6; s.active = false;
    misters.push(s);
  }
  sb.build(scene, 'shade-interior');
  let t = 0;
  return { update(dt) { t += dt; const on = (t % 30) < 5; for (const m of misters) m.active = on; }, misters };
}

/* ============================== aquarium corner (x 58…68, z 12…21) ============================== */
export function buildAquarium(scene, env) {
  const rnd = mulberry32(51);
  const sb = new StaticBatch();
  const glass = new THREE.MeshStandardMaterial({ color: '#bfe6e8', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const water = new THREE.MeshStandardMaterial({ color: '#1f5a4c', transparent: true, opacity: 0.72, roughness: 0.1, emissive: new THREE.Color('#2a8fb0'), emissiveIntensity: 0.06, depthWrite: false });
  env.glow(water, 0.06, 1.1);
  const tanks = [];
  // two long metal racks of glass tanks, two tiers (photo 13)
  for (const [rx, rz, ry] of [[63, 20.2, 0], [63, 13.2, 0]]) {
    for (let i = 0; i < 6; i++) for (let tier = 0; tier < 2; tier++) {
      const x = 58.9 + i * 1.62, y = 0.55 + tier * 0.85, z = rz;
      tanks.push({ x, y, z, w: 1.4, h: 0.6, d: 0.55 });
    }
    // rack frame (angle iron)
    for (let i = 0; i <= 6; i++) sb.box(M.iron, 0.05, 1.9, 0.05, 58.1 + i * 1.62, 0.95, rz - 0.3), sb.box(M.iron, 0.05, 1.9, 0.05, 58.1 + i * 1.62, 0.95, rz + 0.3);
    for (const y of [0.52, 1.37, 1.9]) sb.box(B.pine, 9.8, 0.04, 0.65, 63, y, rz);
    addCollider(58, 68, rz - 0.35, rz + 0.35, 'tanks');
  }
  const gtank = new THREE.BoxGeometry(1, 1, 1);
  const tg = [], wg = [];
  for (const tk of tanks) {
    tg.push(gtank.clone().scale(tk.w, tk.h, tk.d).translate(tk.x, tk.y + tk.h / 2, tk.z));
    wg.push(gtank.clone().scale(tk.w - 0.04, tk.h - 0.1, tk.d - 0.04).translate(tk.x, tk.y + (tk.h - 0.1) / 2 + 0.02, tk.z));
  }
  const glassMesh = new THREE.Mesh(merge(tg), glass); glassMesh.renderOrder = 3;
  const waterMesh = new THREE.Mesh(merge(wg), water); waterMesh.renderOrder = 2;
  scene.add(waterMesh, glassMesh);
  focusTargets.tank = { center: new THREE.Vector3(63, 1.1, 13.2), size: 3 };
  // aquatic plants + gravel inside the tanks
  const plantsG = [], aq = [];
  for (const tk of tanks) {
    plantsG.push(box(tk.w - 0.06, 0.04, tk.d - 0.06, tk.x, tk.y + 0.04, tk.z, '#b9a67e'));
    for (let k = 0; k < 5; k++) aq.push({ x: tk.x + rr(-tk.w / 2 + 0.12, tk.w / 2 - 0.12, rnd), y: tk.y + 0.05, z: tk.z + rr(-0.15, 0.15, rnd), s: rr(0.3, 0.55, rnd), ry: rnd() * 6 });
  }
  sb.add(merge(plantsG, false), vc, null, { cast: false });
  new LODPlants(scene, heroBushGeo('spider', true, 11), heroBushGeo('spider', false, 11), leafMat(), aq, { near: 6, cast: false });
  // black outdoor trays with floating plants (photo 13, left)
  for (let i = 0; i < 4; i++) {
    sb.add(box(1.5, 0.5, 1.0, 59.2 + i * 2.2, 0.25, 16.8, '#1b1b1b'), vc, null);
    sb.add(box(1.4, 0.02, 0.9, 59.2 + i * 2.2, 0.49, 16.8, '#5e9a2e'), vc, null, { cast: false });
    addBoxCollider(59.2 + i * 2.2, 16.8, 1.5, 1.0);
  }
  // cool blue tank glow at night
  for (const [x, z] of [[60.5, 20.2], [65.5, 20.2], [60.5, 13.2], [65.5, 13.2]]) registerLamp(new THREE.Vector3(x, 1.2, z + (z > 16 ? -0.8 : 0.8)), '#5fb7ff', 4, 6);
  sb.build(scene, 'aquarium');

  // fish: guppy orange, neon blue, angelfish silver — instanced, swimming loops inside their tank
  const fishGeo = (() => {
    const body = new THREE.SphereGeometry(1, 8, 5); body.scale(1, 0.55, 0.28);
    const tail = new THREE.BufferGeometry(); tail.setAttribute('position', new THREE.Float32BufferAttribute([-0.9, 0, 0, -1.7, 0.6, 0, -1.7, -0.6, 0, -0.9, 0, 0, -1.7, -0.6, 0, -1.7, 0.6, 0], 3)); tail.computeVertexNormals();
    return merge([body, tail], false);
  })();
  const fishMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.2, emissive: '#111', side: THREE.DoubleSide });
  const cols = ['#ff7a1a', '#ff9a2a', '#2fa8ff', '#3fd0ff', '#d8dde2', '#f2f2f2', '#ffcf3a', '#e84a3a'];
  const fish = [];
  tanks.forEach((tk, ti) => { const n = 5 + (rnd() * 5 | 0); const sp = ti % 3; for (let i = 0; i < n; i++) fish.push({ tk, ph: rnd() * 10, sp: rr(0.4, 0.9, rnd), r: rr(0.2, 0.55, rnd), yy: rr(0.15, 0.45, rnd), s: rr(0.022, 0.04, rnd) * (sp === 2 ? 1.5 : 1), col: new THREE.Color(cols[(sp * 3 + (rnd() * 3 | 0)) % cols.length]) }); });
  const fm = new THREE.InstancedMesh(fishGeo, fishMat, fish.length);
  fish.forEach((f, i) => fm.setColorAt(i, f.col));
  fm.frustumCulled = false; scene.add(fm);
  // bubbles
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 5, 4), new THREE.MeshStandardMaterial({ color: '#e8fbff', transparent: true, opacity: 0.6 }), tanks.length * 6);
  bubbles.frustumCulled = false; scene.add(bubbles);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  return {
    update(t, cam) {
      if (Math.hypot(cam.x - 63, cam.z - 16.5) > 35) return;
      fish.forEach((f, i) => {
        const tk = f.tk, a = t * f.sp + f.ph;
        const x = tk.x + Math.sin(a) * (tk.w / 2 - 0.12) * f.r * 1.6, z = tk.z + Math.cos(a * 1.3) * (tk.d / 2 - 0.08) * 0.8, y = tk.y + f.yy + Math.sin(a * 2.1) * 0.04;
        const dx = Math.cos(a) * f.sp, dz = -Math.sin(a * 1.3) * 1.3 * 0.2;
        p.set(x, y, z); q.setFromEuler(e.set(0, Math.atan2(-dz, dx), Math.sin(t * 9 + f.ph) * 0.15)); s.setScalar(f.s);
        m.compose(p, q, s); fm.setMatrixAt(i, m);
      });
      fm.instanceMatrix.needsUpdate = true;
      tanks.forEach((tk, ti) => { for (let k = 0; k < 6; k++) { const ph = (t * 0.6 + k / 6 + ti * 0.37) % 1; p.set(tk.x + tk.w / 2 - 0.12 + Math.sin(k + t * 3) * 0.01, tk.y + 0.06 + ph * (tk.h - 0.16), tk.z - 0.1 + k * 0.03); q.identity(); s.setScalar(0.6 + ph); m.compose(p, q, s); bubbles.setMatrixAt(ti * 6 + k, m); } });
      bubbles.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ============================== Z6 trees, palms & fruit plants ============================== */
export function buildZ6(scene) {
  const rnd = mulberry32(606);
  const sb = new StaticBatch();
  // rows of tall bag-grown palms (areca clumps, fan, date)
  const palms = [];
  for (let x = -67; x <= -44; x += 3.2) for (const z of [29, 24.5]) palms.push([x + rr(-.3, .3, rnd), z + rr(-.3, .3, rnd), rnd() < .5 ? 'date' : 'coconut', rr(3.2, 4.6, rnd)]);
  buildPalms(scene, palms);
  const bigBags = palms.map(([x, z]) => ({ x, z, sx: 0.4, sy: 0.55, sz: 0.4, ry: rnd() * 6 }));
  // areca clumps in grow bags
  const areca = [];
  for (let x = -67; x <= -44; x += 1.6) for (const z of [20, 18.6]) { const zz = z + rr(-.2, .2, rnd); bigBags.push({ x, z: zz, sx: 0.28, sy: 0.42, sz: 0.28, ry: rnd() * 6 }); areca.push({ x, y: 0.4, z: zz, s: rr(1.2, 1.7, rnd), ry: rnd() * 6 }); }
  addCollider(-68, -43, 17.8, 20.8, 'areca'); addCollider(-68, -43, 23.8, 29.8, 'palms');
  new LODPlants(scene, heroBushGeo('areca', true, 9), heroBushGeo('areca', false, 9), leafMat(), areca, { near: 9 });
  // fruit saplings: lemon, mango, jackfruit (leafy heads on a stem, a few fruits)
  const fruit = [], stems = [], fruits = [];
  for (let x = -67; x <= -44; x += 1.9) for (const z of [13, 11]) {
    const zz = z + rr(-.2, .2, rnd), h = rr(1.1, 1.7, rnd);
    bigBags.push({ x, z: zz, sx: 0.26, sy: 0.4, sz: 0.26, ry: rnd() * 6 });
    stems.push(paint(new THREE.CylinderGeometry(0.018, 0.028, h, 5).translate(x, 0.4 + h / 2, zz), '#6b5a44'));
    fruit.push({ x, y: 0.4 + h * 0.75, z: zz, s: rr(1.6, 2.2, rnd), ry: rnd() * 6 });
    if (rnd() < 0.6) for (let k = 0; k < 4; k++) fruits.push(paint(new THREE.SphereGeometry(0.035, 6, 4).translate(x + rr(-.2, .2, rnd), 0.4 + h * rr(0.7, 0.95, rnd), zz + rr(-.2, .2, rnd)), rnd() < .5 ? '#d6c43a' : '#8fae3a'));
  }
  addCollider(-68, -43, 10.4, 13.6, 'saplings');
  sb.add(merge([...stems, ...fruits], false), vc, null);
  new LODPlants(scene, floraGeo('green', true), floraGeo('green', false), leafMat(), fruit, { near: 8 });
  // bonsai on a low brick plinth (gnarled trunk, cloud pads: a miniature of the rain tree)
  sb.box(M.brick, 8, 0.5, 1.2, -56, 0.25, 7.2, 0, { uvScale: 0.96 });
  addCollider(-60, -52, 6.6, 7.8, 'plinth');
  const bon = rainTreeGeo(1777, 9, 11), tm = treeMats();
  const bonsai = [];
  for (let i = 0; i < 6; i++) { const x = -59.2 + i * 1.3; bonsai.push({ x, y: 0.62, z: 7.2, s: rr(0.07, 0.1, rnd), ry: rnd() * 6 }); sb.add(paint(new THREE.CylinderGeometry(0.28, 0.22, 0.12, 12).translate(x, 0.56, 7.2), i % 2 ? '#2a4a7a' : '#8a5a3a'), vc, null); }
  scene.add(instanced(bon.trunk, tm.trunk, bonsai, { cast: true, hueJitter: -1 }), instanced(bon.mass, tm.mass, bonsai, { cast: true, hueJitter: 0.05 }), instanced(bon.spray, tm.spray, bonsai, { cast: false, hueJitter: 0.05 }));
  // topiary balls
  const topi = archetype('topiary', { leaf: '#4f8a36', r: 0.38 });
  const tl = []; for (let x = -66; x < -44; x += 2.4) { tl.push({ x, y: 0.45, z: 15.6, s: rr(0.85, 1.15, rnd), ry: rnd() * 6 }); bigBags.push({ x, z: 15.6, sx: 0.3, sy: 0.45, sz: 0.3 }); }
  scene.add(instanced(topi.geo, topi.mat, tl, { cast: true }));
  addCollider(-67, -43, 15.1, 16.1, 'topiary');
  scene.add(instanced(bagGeo(), polybagMat(), bigBags, { cast: true, hueJitter: -1 }));
  sb.build(scene, 'z6');
}

/* ============================== Z7 potting yard dressing ============================== */
export function buildPottingDressing(scene) {
  const rnd = mulberry32(707);
  const sb = new StaticBatch();
  // pyramids of filled polybags
  const stack = [];
  for (const [cx, cz] of [[62.5, -31.5], [63.5, -28.5], [48, -24]]) {
    for (let layer = 0; layer < 4; layer++) for (let i = 0; i < 6 - layer; i++) for (let k = 0; k < 4 - Math.min(layer, 3); k++)
      stack.push({ x: cx + (i - (5 - layer) / 2) * 0.27, y: layer * 0.22, z: cz + (k - (3 - Math.min(layer, 3)) / 2) * 0.27, sx: 0.13, sy: 0.22, sz: 0.13, ry: rnd() * 6 });
    addBoxCollider(cx, cz, 1.8, 1.2);
  }
  // rows of freshly filled bags on the ground (where the women work)
  for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) stack.push({ x: 52.4 + i * 0.27, z: -26.0 + k * 0.27, sx: 0.12, sy: 0.2, sz: 0.12, ry: rnd() * 6 });
  scene.add(instanced(bagGeo(), polybagMat(), stack, { cast: true, hueJitter: -1 }));
  // white coco-peat / compost sacks
  const sacks = [];
  for (let i = 0; i < 10; i++) sacks.push(sackGeo(rnd() < .8 ? '#efece2' : '#d8cfae').rotateY(rnd() * 3).translate(64.8 + (i % 3) * 0.55, Math.floor(i / 3) * 0.32, -33.6 + (i % 2) * 0.3));
  sb.add(merge(sacks, false), propMat, null);
  addCollider(64.3, 66.2, -34.3, -32.7, 'sacks');
  // wheelbarrows
  sb.add(wheelbarrowGeo(), propMat, new THREE.Matrix4().makeRotationY(0.4).setPosition(51.2, 0, -25.4));
  // water tank on a steel stand
  for (const [ox, oz] of [[-.7, -.7], [.7, -.7], [.7, .7], [-.7, .7]]) sb.box(B.steel, 0.08, 2.4, 0.08, 68 + ox, 1.2, -18 + oz);
  sb.box(B.steel, 1.6, 0.08, 1.6, 68, 2.4, -18);
  sb.add(new THREE.CylinderGeometry(0.8, 0.85, 1.5, 14).translate(68, 3.2, -18), M.tankBlack, null);
  addBoxCollider(68, -18, 1.6, 1.6);
  // vermicompost troughs under hessian
  const hessian = new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a8895a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,50,20,.5)'; for (let i = 0; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }), roughness: 1 });
  for (let i = 0; i < 3; i++) {
    const x = 40 + i * 3.4;
    sb.box(M.brick, 2.8, 0.5, 1.1, x, 0.25, -31.5, 0, { uvScale: 0.96 });
    const cover = new THREE.PlaneGeometry(2.9, 1.2, 6, 3); const p = cover.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(k * 1.7) * 0.03); cover.rotateX(-Math.PI / 2);
    sb.add(cover, hessian, new THREE.Matrix4().makeTranslation(x, 0.53, -31.5));
    addBoxCollider(x, -31.5, 2.8, 1.1);
  }
  // low stools for the bag-fillers
  for (const [x, z] of [[55.2, -27.6], [56.6, -27.5]]) sb.add(paint(new THREE.CylinderGeometry(0.16, 0.18, 0.2, 8).translate(x, 0.1, z), '#2f6fb0'), vc, null);
  // delivery tempo parked in the yard (by the service lane)
  sb.build(scene, 'potting-dressing');
}
