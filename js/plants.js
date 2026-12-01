// Procedural plant archetypes, instanced. Every instance gets scale, rotation, tilt and hue jitter.
import * as THREE from 'three';
import { mulberry32, rr, merge, paint, jitterColor } from './util.js';

/* ---------------- wind (vertex shader, phase-offset by world position) ---------------- */
export const windUniforms = { uTime: { value: 0 }, uWind: { value: 1 } };
/** Patch a material so vertices sway with height (local y × strength). */
export function addWind(mat, strength = 0.06, heightRef = 0.6) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windUniforms.uTime; sh.uniforms.uWind = windUniforms.uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      {
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        float h = clamp(position.y / ${heightRef.toFixed(3)}, 0.0, 1.5);
        float ph = wp.x * 0.37 + wp.z * 0.23;
        float s = sin(uTime * 1.7 + ph) * 0.6 + sin(uTime * 3.1 + ph * 1.7) * 0.25;
        transformed.x += s * ${strength.toFixed(4)} * h * h * uWind;
        transformed.z += cos(uTime * 1.3 + ph) * ${(strength * .6).toFixed(4)} * h * h * uWind;
      }`);
  };
  mat.customProgramCacheKey = () => 'wind' + strength + '-' + heightRef;
  return mat;
}

/* ---------------- textures for foliage domes ---------------- */
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function ctex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const tcache = {};
/**
 * Foliage texture: v 0..0.08 = solid flower colour strip (for blossom geometry),
 * v 0.1..1 = leaf mass with painted flower dots (tileable in u).
 */
function foliageTex(key, leaf, flowers, dots = 300, leafStyle = 'small', palette = null) {
  if (tcache[key]) return tcache[key];
  const W = 256, H = 256, rnd = mulberry32(key.length * 131 + dots);
  const [c, g] = canvas(W, H);
  const L = new THREE.Color(leaf).convertLinearToSRGB();
  const sh = (k) => `rgb(${Math.min(255, L.r * 255 * k) | 0},${Math.min(255, L.g * 255 * k) | 0},${Math.min(255, L.b * 255 * k) | 0})`;
  g.fillStyle = sh(.6); g.fillRect(0, 0, W, H);
  const n = leafStyle === 'big' ? 120 : leafStyle === 'mid' ? 420 : 520;
  for (let i = 0; i < n; i++) {
    const x = rnd() * W, y = H * 0.1 + rnd() * H * 0.9, a = rnd() * Math.PI;
    const s = leafStyle === 'big' ? 10 + rnd() * 14 : leafStyle === 'mid' ? 5 + rnd() * 6 : 3 + rnd() * 5;
    g.fillStyle = palette && rnd() < 0.6 ? palette[(rnd() * palette.length) | 0] : sh(0.62 + rnd() * 0.6);
    for (const dx of [-W, 0, W]) { g.save(); g.translate(x + dx, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, 7); g.fill(); g.restore(); }
    if (leafStyle === 'big' && rnd() < .7) { g.strokeStyle = sh(1.4); g.lineWidth = 1; g.beginPath(); g.moveTo(x - Math.cos(a) * s, y - Math.sin(a) * s); g.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); g.stroke(); }
  }
  if (flowers.length) {
    for (let i = 0; i < dots; i++) {
      const x = rnd() * W, y = Math.pow(rnd(), 1.5) * H * 0.88;   // canvas top = dome crown: most flowers there
      const col = flowers[(rnd() * flowers.length) | 0];
      const r = 2.6 + rnd() * 3.6;
      for (const dx of [-W, 0, W]) {
        g.fillStyle = col; g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(x + dx - r * .3, y - r * .3, r * .4, 0, 7); g.fill();
      }
    }
  }
  // solid flower strip at the bottom of the texture (v ≈ 0)
  g.fillStyle = flowers[0] || sh(1.1); g.fillRect(0, H - H * 0.08, W, H * 0.08);
  const t = ctex(c); t.flipY = true;
  tcache[key] = t; return t;
}

/* ---------------- geometry pieces ---------------- */
function lumpyDome(r, flat, seed, segW = 8, segH = 3) {
  const g = new THREE.SphereGeometry(r, segW, segH, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const p = g.attributes.position, rnd = mulberry32(seed);
  const bumps = Array.from({ length: 5 }, () => [rnd() * Math.PI * 2, rnd() * 0.12]);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    let k = 1; for (const [ba, bs] of bumps) k += Math.cos(a * 3 + ba) * bs * 0.5;
    k += (rnd() - .5) * 0.08;
    p.setXYZ(i, x * k, y * flat * k, z * k);
  }
  // UVs: keep sphere u; remap v into 0.1..1 (leaf region)
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.1 + uv.getY(i) * 0.9 * 0.999);
  g.computeVertexNormals();
  // soften normals upwards so mounds look puffy rather than faceted
  const nrm = g.attributes.normal;
  for (let i = 0; i < nrm.count; i++) { const v = new THREE.Vector3(nrm.getX(i), nrm.getY(i) + 0.6, nrm.getZ(i)).normalize(); nrm.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
function setUV(g, u, v) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return g; }
function blossom(r, x, y, z, rnd) {
  const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, 0.45, 1);
  g.rotateY(rnd() * 3); g.translate(x, y, z); return setUV(g, 0.5, 0.03);
}

/* ---------------- polybag + soil ---------------- */
export function polybagGeo() {
  const seg = 11;
  const bag = new THREE.CylinderGeometry(1, 0.9, 1, seg, 1, true);
  const p = bag.attributes.position;
  for (let i = 0; i < p.count; i++) {           // creased plastic: alternate radius per segment
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + Math.sin(a * 4) * 0.05 + (p.getY(i) > 0 ? 0.03 : -0.02);
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  bag.translate(0, 0.5, 0); paint(bag, '#1C1C1C');
  // darken the bag bottom a little (dust / shadow) via vertex colour
  const col = bag.attributes.color;
  for (let i = 0; i < col.count; i++) { const y = bag.attributes.position.getY(i); if (y < 0.5) col.setXYZ(i, 0.05, 0.045, 0.04); else col.setXYZ(i, 0.075, 0.075, 0.072); }
  const soil = new THREE.CircleGeometry(0.97, seg); soil.rotateX(-Math.PI / 2); soil.translate(0, 0.9, 0); paint(soil, '#2e2016');
  return merge([bag, soil], false);
}
let _polyMat;
export function polybagMat() {
  return _polyMat || (_polyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.0 }));
}

/* ---------------- archetypes ---------------- */
/** Each returns { geo, mat, height } where geo is unit-ish (metres) sitting at y=0 (pot rim). */
const archCache = {};
export function archetype(type, opts = {}) {
  const key = type + JSON.stringify(opts);
  if (archCache[key]) return archCache[key];
  const rnd = mulberry32(key.length * 7 + 3);
  let geo, mat, tex, height = 0.4;
  switch (type) {
    case 'mound': { // shevanti / marigold / vinca / petunia: puffy dome studded with heads
      const { leaf = '#3f7a2e', flowers = ['#F4C430'], dots = 360, heads = 6, r = 0.2, flat = 0.8, headR = 0.035 } = opts;
      tex = foliageTex(key, leaf, flowers, dots);
      const parts = [lumpyDome(r, flat, 11)];
      for (let i = 0; i < heads; i++) {
        const a = rnd() * Math.PI * 2, rad = rnd() * r * 0.75;
        const y = Math.sqrt(Math.max(0, r * r - rad * rad)) * flat * 0.98;
        parts.push(blossom(headR * (0.8 + rnd() * 0.5), Math.cos(a) * rad, y, Math.sin(a) * rad, rnd));
      }
      geo = merge(parts); height = r * flat;
      break;
    }
    case 'salvia': { // red spikes over a low leafy dome
      const { leaf = '#2f6a2a', flower = '#D7263D', spikes = 6 } = opts;
      tex = foliageTex(key, leaf, [flower], 40);
      const parts = [lumpyDome(0.16, 0.7, 13)];
      for (let i = 0; i < spikes; i++) {
        const a = rnd() * Math.PI * 2, rad = rnd() * 0.09, h = 0.16 + rnd() * 0.1;
        const c = new THREE.ConeGeometry(0.03, h, 4, 1); c.translate(Math.cos(a) * rad, 0.09 + h / 2, Math.sin(a) * rad);
        parts.push(setUV(c, 0.5, 0.03));
      }
      geo = merge(parts); height = 0.32;
      break;
    }
    case 'shrub': { // hibiscus / ixora / green shrubs: taller, irregular, glossy leaves + a few big blooms
      const { leaf = '#2e6b2b', flowers = [], blooms = 0, r = 0.26, h = 0.55, palette = null, lobes = 3 } = opts;
      tex = foliageTex(key, leaf, flowers, 0, palette ? 'mid' : 'big', palette);
      const parts = [];
      for (let i = 0; i < lobes; i++) {
        const d = lumpyDome(r * (0.7 + rnd() * 0.3), 1.3, 17 + i, palette ? 10 : 7, palette ? 5 : 4);
        d.translate((rnd() - .5) * r * (lobes > 3 ? 1.4 : .6), h * (0.15 + (i % 3) * 0.22), (rnd() - .5) * r * (lobes > 3 ? 1.4 : .6));
        parts.push(d);
      }
      const stem = new THREE.CylinderGeometry(0.012, 0.016, h * 0.4, 4); stem.translate(0, h * 0.2, 0); parts.push(setUV(stem, 0.5, 0.5));
      for (let i = 0; i < blooms; i++) {
        const a = rnd() * Math.PI * 2;
        parts.push(blossom(0.03, Math.cos(a) * r * 0.85, h * (0.45 + rnd() * 0.45), Math.sin(a) * r * 0.85, rnd));
      }
      geo = merge(parts); height = h;
      break;
    }
    case 'topiary': {
      const { leaf = '#3c7a2a', r = 0.32 } = opts;
      tex = foliageTex(key, leaf, [], 0);
      const ball = new THREE.IcosahedronGeometry(r, 2);
      const uv = ball.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 0.1 + uv.getY(i) * 0.89);
      ball.translate(0, r + 0.25, 0);
      const stem = new THREE.CylinderGeometry(0.02, 0.025, 0.3, 5); stem.translate(0, 0.15, 0); setUV(stem, 0.5, 0.5);
      geo = merge([ball, stem]); height = r * 2 + .25;
      break;
    }
    case 'foliage': { // aglaonema / dracaena / burgundy acalypha: fan of broad leaves (cards)
      const { leaf = '#2f6b33', vein = '#c23a52', n = 9, len = 0.28, wid = 0.1, upright = 0.9 } = opts;
      tex = leafCardTex(key, leaf, vein);
      const parts = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd() * .5;
        const tilt = (1 - upright) * 1.2 + rnd() * 0.35 + 0.15;
        parts.push(leafCard(len * (0.75 + rnd() * .4), wid, a, tilt, 0.02));
      }
      geo = merge(parts); height = len;
      mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6, vertexColors: true });
      break;
    }
    case 'strap': { // spider lily / dracaena fountain: long thin arching straps
      const { leaf = '#3f8a2c', n = 14, len = 0.7, wid = 0.045, arch = 0.8 } = opts;
      tex = leafCardTex(key, leaf, null, true);
      const parts = [];
      for (let i = 0; i < n; i++) parts.push(strapLeaf(len * (0.6 + rnd() * 0.5), wid, rnd() * Math.PI * 2, 0.2 + rnd() * arch, rnd));
      geo = merge(parts); height = len * 0.8;
      mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.55, vertexColors: true });
      break;
    }
    default: throw new Error('unknown archetype ' + type);
  }
  if (!mat) mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, vertexColors: true });
  addWind(mat, type === 'strap' ? 0.05 : 0.025, height);
  if (!geo.attributes.color) paint(geo, 0xffffff);
  geo.computeBoundingSphere();
  return (archCache[key] = { geo, mat, height });
}

/* ---------------- leaf cards ---------------- */
function leafCardTex(key, leaf, vein, strap = false) {
  const k = 'card' + key; if (tcache[k]) return tcache[k];
  const W = 128, H = 256;
  const [c, g] = canvas(W, H);
  g.clearRect(0, 0, W, H);
  const L = new THREE.Color(leaf).convertLinearToSRGB();
  const col = (k) => `rgb(${Math.min(255, L.r * 255 * k) | 0},${Math.min(255, L.g * 255 * k) | 0},${Math.min(255, L.b * 255 * k) | 0})`;
  g.beginPath();
  if (strap) { g.moveTo(W * .2, H); g.quadraticCurveTo(W * .1, H * .4, W * .5, 0); g.quadraticCurveTo(W * .9, H * .4, W * .8, H); }
  else { g.moveTo(W / 2, H); g.bezierCurveTo(-W * .1, H * .7, W * .1, H * .15, W / 2, 0); g.bezierCurveTo(W * .9, H * .15, W * 1.1, H * .7, W / 2, H); }
  g.closePath();
  const grd = g.createLinearGradient(0, 0, W, 0);
  grd.addColorStop(0, col(.75)); grd.addColorStop(.5, col(1.15)); grd.addColorStop(1, col(.8));
  g.fillStyle = grd; g.fill();
  if (vein) {
    g.save(); g.clip();
    g.fillStyle = vein; g.globalAlpha = .85;
    g.beginPath(); g.ellipse(W / 2, H * .55, W * .16, H * .42, 0, 0, 7); g.fill();
    g.globalAlpha = .5; g.beginPath(); g.ellipse(W * .3, H * .5, W * .06, H * .25, .3, 0, 7); g.fill(); g.beginPath(); g.ellipse(W * .7, H * .5, W * .06, H * .25, -.3, 0, 7); g.fill();
    g.restore();
  }
  g.strokeStyle = vein ? 'rgba(255,220,220,.6)' : col(1.4); g.lineWidth = 2;
  g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, H * .05); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  tcache[k] = t; return t;
}
function leafCard(len, wid, ang, tilt, y0) {
  const g = new THREE.PlaneGeometry(wid * 2, len, 1, 2);
  // gentle fold & curve
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const yy = p.getY(i) / len + .5; p.setZ(i, -yy * yy * len * 0.25); }
  g.translate(0, len / 2, 0);
  g.rotateX(-tilt); g.rotateY(ang); g.translate(0, y0, 0);
  return g;
}
function strapLeaf(len, wid, ang, arch, rnd) {
  const seg = 4;
  const g = new THREE.PlaneGeometry(wid, len, 1, seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / len + .5;
    p.setY(i, Math.sin(t * Math.PI * 0.5) * len * (1 - arch * 0.35));
    p.setZ(i, t * t * len * arch * 0.7);
  }
  g.rotateY(ang);
  return g;
}

/* ---------------- instancing helper ---------------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
/**
 * Build an InstancedMesh from a list of placements {x,y,z,s,ry,tx,tz,color}.
 */
export function instanced(geo, mat, list, { cast = false, receive = true, hueJitter = 0.06, baseColor = '#ffffff' } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, list.length);
  const rnd = mulberry32(list.length + 17);
  list.forEach((it, i) => {
    _e.set(it.tx || 0, it.ry || 0, it.tz || 0); _q.setFromEuler(_e);
    const s = it.s || 1; _s.set(it.sx || s, it.sy || s, it.sz || s);
    _p.set(it.x, it.y || 0, it.z);
    _m.compose(_p, _q, _s); mesh.setMatrixAt(i, _m);
    if (hueJitter >= 0) mesh.setColorAt(i, it.color || jitterColor(baseColor, hueJitter * 0.5, 0.04, 0.06, rnd));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = cast; mesh.receiveShadow = receive;
  mesh.computeBoundingSphere();
  return mesh;
}

/* ---------------- trees ---------------- */
function leafMassTex(key, base) {
  if (tcache[key]) return tcache[key];
  const W = 256, rnd = mulberry32(key.length * 31);
  const [c, g] = canvas(W, W);
  const L = new THREE.Color(base).convertLinearToSRGB();
  const col = (k) => `rgb(${Math.min(255, L.r * 255 * k) | 0},${Math.min(255, L.g * 255 * k) | 0},${Math.min(255, L.b * 255 * k) | 0})`;
  g.fillStyle = col(.55); g.fillRect(0, 0, W, W);
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * W, y = rnd() * W, s = 2 + rnd() * 4;
    g.fillStyle = col(.5 + rnd() * .9);
    for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { g.beginPath(); g.ellipse(x + dx, y + dy, s, s * .55, rnd() * 3, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (tcache[key] = t);
}
function leafSprayTex(key, base) {
  if (tcache[key]) return tcache[key];
  const W = 256, rnd = mulberry32(key.length * 37);
  const [c, g] = canvas(W, W);
  g.clearRect(0, 0, W, W);
  const L = new THREE.Color(base).convertLinearToSRGB();
  const col = (k) => `rgb(${Math.min(255, L.r * 255 * k) | 0},${Math.min(255, L.g * 255 * k) | 0},${Math.min(255, L.b * 255 * k) | 0})`;
  for (let i = 0; i < 700; i++) {
    const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.6) * W * 0.46;
    const x = W / 2 + Math.cos(a) * d, y = W / 2 + Math.sin(a) * d * 0.8, s = 2.5 + rnd() * 4;
    g.fillStyle = col(.5 + rnd() * .9);
    g.beginPath(); g.ellipse(x, y, s, s * .5, rnd() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (tcache[key] = t);
}

/**
 * Rain tree / gulmohar: thick trunk, limbs that fork into sub-branches, each ending in a flattened
 * foliage pad. Pads sit at several heights with sky between them, so the canopy reads open and layered.
 * Leaf sprays (alpha cards) fringe every pad for a ragged silhouette and dappled shade.
 */
export function rainTreeGeo(seed, height = 12, spread = 13) {
  const rnd = mulberry32(seed);
  const trunkParts = [], massParts = [], sprayParts = [];
  const trunkH = height * (0.3 + rnd() * 0.1);
  const lean = new THREE.Vector3((rnd() - .5) * 0.8, 0, (rnd() - .5) * 0.8);
  const limb = (a, b, r0, r1) => {
    const dir = b.clone().sub(a); const L = dir.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, 6);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    g.translate(a.x, a.y, a.z); trunkParts.push(g);
  };
  const base = new THREE.Vector3(0, 0, 0), top = new THREE.Vector3(lean.x, trunkH, lean.z);
  limb(base, top, 0.55, 0.38);
  const flare = new THREE.CylinderGeometry(0.5, 0.95, 0.6, 9); flare.translate(0, 0.3, 0); trunkParts.push(flare);
  const R = spread / 2;
  const pads = [];
  const nl = 5 + (rnd() * 3 | 0);
  for (let i = 0; i < nl; i++) {
    const a = (i / nl) * Math.PI * 2 + (rnd() - .5) * 0.9;
    const reach = R * (0.35 + rnd() * 0.25);
    const mid = new THREE.Vector3(top.x + Math.cos(a) * reach, trunkH + height * (0.15 + rnd() * 0.15), top.z + Math.sin(a) * reach);
    limb(top, mid, 0.3, 0.16);
    const forks = 2 + (rnd() < .4 ? 1 : 0);
    for (let f = 0; f < forks; f++) {
      const b = a + (f - (forks - 1) / 2) * (0.5 + rnd() * 0.4);
      const r2 = R * (0.62 + rnd() * 0.38);
      const end = new THREE.Vector3(Math.cos(b) * r2, height * (0.6 + rnd() * 0.32), Math.sin(b) * r2);
      limb(mid, end, 0.15, 0.06);
      pads.push(end);
    }
  }
  // a couple of high crown pads over the trunk
  for (let k = 0; k < 2; k++) pads.push(new THREE.Vector3(top.x + (rnd() - .5) * 2.5, height * (0.88 + rnd() * 0.1), top.z + (rnd() - .5) * 2.5));
  const center = new THREE.Vector3(0, height * 0.7, 0);
  for (const c of pads) {
    const r = R * (0.22 + rnd() * 0.14);
    const g = new THREE.IcosahedronGeometry(r, 2);
    const p = g.attributes.position;
    const ph = rnd() * 10, flat = 0.5 + rnd() * 0.15;
    for (let j = 0; j < p.count; j++) {
      const v = new THREE.Vector3(p.getX(j), p.getY(j), p.getZ(j));
      const n = 1 + 0.22 * Math.sin(v.x * 1.3 + ph) * Math.sin(v.z * 1.6 + ph) + 0.08 * Math.sin(v.x * 7.3 + v.y * 5.1 + v.z * 6.7);
      v.multiplyScalar(n); v.y *= flat;
      if (v.y < 0) v.y *= 0.5;                     // flatter undersides, like real pads
      p.setXYZ(j, v.x + c.x, v.y + c.y, v.z + c.z);
    }
    const nrm = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      const v = new THREE.Vector3(p.getX(j), p.getY(j), p.getZ(j));
      const a = v.clone().sub(center).normalize(), b = v.clone().sub(c).normalize();
      const n = a.multiplyScalar(0.4).add(b.multiplyScalar(0.6)); n.y += 0.35; n.normalize();
      nrm[j * 3] = n.x; nrm[j * 3 + 1] = n.y; nrm[j * 3 + 2] = n.z;
    }
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    const uv = g.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 3, uv.getY(j) * 2);
    const col = new Float32Array(p.count * 3);
    const tint = new THREE.Color().setHSL(0.25 + (rnd() - .5) * .04, 0.22, 0.84 + (rnd() - .5) * .12);
    for (let j = 0; j < p.count; j++) {
      const ao = THREE.MathUtils.clamp(0.55 + (p.getY(j) - (c.y - r * flat)) / (r * flat * 2) * 0.6, 0.5, 1.1);
      col[j * 3] = tint.r * ao; col[j * 3 + 1] = tint.g * ao; col[j * 3 + 2] = tint.b * ao;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    massParts.push(g);
    for (let s = 0; s < 9; s++) {
      const a = rnd() * Math.PI * 2, el = rnd() * 0.9 - 0.1;
      const dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
      const pos = c.clone().add(new THREE.Vector3(dir.x * r * 1.0, dir.y * r * flat * 1.1, dir.z * r * 1.0));
      const q = new THREE.PlaneGeometry(r * 0.95, r * 0.75);
      q.rotateX(-Math.PI / 2 + (rnd() - .5) * 0.9); q.rotateY(rnd() * 6.28);
      q.translate(pos.x, pos.y, pos.z);
      const nq = q.attributes.normal; for (let j = 0; j < nq.count; j++) nq.setXYZ(j, dir.x * .8, Math.max(0.2, dir.y) * 0.8 + 0.2, dir.z * .8);
      paint(q, new THREE.Color().setHSL(0.25, 0.2, 0.62 + (rnd() - .5) * .14));
      sprayParts.push(q);
    }
  }
  return { trunk: merge(trunkParts), mass: merge(massParts), spray: merge(sprayParts) };
}

/** Far-tree stand-in: two crossed quads with a painted canopy silhouette. */
export function treeBillboard() {
  if (tcache.bb) return tcache.bb;
  const W = 256, H = 256, rnd = mulberry32(88);
  const [c, g] = canvas(W, H);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#5b4f43'; g.lineWidth = 9; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, H * 0.55); g.stroke();
  g.lineWidth = 4; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2, H * .6); g.lineTo(W / 2 + s * 60, H * .38); g.stroke(); }
  for (let i = 0; i < 1800; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd());
    const x = W / 2 + Math.cos(a) * d * W * 0.46, y = H * 0.33 + Math.sin(a) * d * H * 0.2 - (1 - d) * 18;
    const l = 22 + rnd() * 26 + (y < H * .3 ? 10 : 0);
    g.fillStyle = `hsl(${88 + rnd() * 14},${30 + rnd() * 15}%,${l}%)`;
    g.beginPath(); g.ellipse(x, y, 3 + rnd() * 3, 2 + rnd() * 2, rnd() * 3, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const q1 = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), q2 = q1.clone().rotateY(Math.PI / 2);
  const geo = merge([q1, q2]); paint(geo, 0xffffff);
  const nb = geo.attributes.normal; for (let i = 0; i < nb.count; i++) nb.setXYZ(i, 0, 1, 0);
  const mat = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, vertexColors: true });
  return (tcache.bb = { geo, mat });
}

let _treeMats;
export function treeMats() {
  if (_treeMats) return _treeMats;
  const bark = barkTex();
  const trunk = new THREE.MeshStandardMaterial({ map: bark, color: '#a89c8c', roughness: 0.95 });
  const mass = addWind(new THREE.MeshStandardMaterial({ map: leafMassTex('rainmass', '#5a8a3a'), vertexColors: true, roughness: 0.9 }), 0.12, 10);
  const spray = addWind(new THREE.MeshStandardMaterial({ map: leafSprayTex('rainspray', '#4f7d35'), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), 0.15, 10);
  return (_treeMats = { trunk, mass, spray });
}
function barkTex() {
  if (tcache.bark) return tcache.bark;
  const W = 128, H = 256, rnd = mulberry32(5);
  const [c, g] = canvas(W, H);
  g.fillStyle = '#6b5f52'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(30,25,20,.45)' : 'rgba(170,160,140,.3)'; g.lineWidth = 1 + rnd() * 3; const x = rnd() * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 20, H); g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(190,180,150,.25)'; g.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 16, 4 + rnd() * 10); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return (tcache.bark = t);
}

/* ---------------- palms ---------------- */
function frondTex() {
  if (tcache.frond) return tcache.frond;
  const W = 128, H = 512;
  const [c, g] = canvas(W, H);
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#8a7a3a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, 0); g.stroke();
  for (let y = 10; y < H - 20; y += 13) {
    const t = y / H, len = W * 0.48 * Math.sin(t * Math.PI) ** 0.6;
    for (const sgn of [-1, 1]) {
      g.strokeStyle = `hsl(${88 + Math.random() * 14}, ${45 + Math.random() * 15}%, ${28 + Math.random() * 14}%)`;
      g.lineWidth = 6.5;
      g.beginPath(); g.moveTo(W / 2, y); g.quadraticCurveTo(W / 2 + sgn * len * .6, y + 6, W / 2 + sgn * len, y + 26); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (tcache.frond = t);
}
/** kind: 'coconut' | 'date' | 'areca' (clustered, smaller) */
export function palmGeo(seed, kind = 'coconut', height = 9) {
  const rnd = mulberry32(seed);
  const trunk = [], fronds = [];
  const lean = new THREE.Vector3((rnd() - .5) * (kind === 'coconut' ? 1.6 : .4), 0, (rnd() - .5) * (kind === 'coconut' ? 1.6 : .4));
  const segs = 8;
  const pts = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push(new THREE.Vector3(lean.x * t * t, t * height, lean.z * t * t)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const r0 = kind === 'date' ? 0.32 : kind === 'areca' ? 0.07 : 0.2;
  const tg = new THREE.TubeGeometry(curve, 10, r0, 7, false);
  paint(tg, kind === 'date' ? '#7a6248' : '#8f8676');
  trunk.push(tg);
  if (kind === 'date') { // knobbly leaf-base texture: rings
    for (let i = 1; i < 9; i++) { const p = curve.getPoint(i / 9); const ring = new THREE.TorusGeometry(r0 * 1.08, r0 * 0.18, 4, 8); ring.rotateX(Math.PI / 2); ring.translate(p.x, p.y, p.z); paint(ring, '#6a5440'); trunk.push(ring); }
  }
  const top = curve.getPoint(1);
  const n = kind === 'date' ? 22 : kind === 'areca' ? 7 : 16;
  const flen = kind === 'date' ? 3.4 : kind === 'areca' ? 1.6 : 4.2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * .3;
    const droop = kind === 'date' ? 0.25 + rnd() * 0.9 : 0.5 + rnd() * 0.9;
    const L = flen * (0.8 + rnd() * .3);
    const g = new THREE.PlaneGeometry(L * 0.32, L, 1, 5);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) / L + .5;
      p.setY(k, t * L * Math.cos(droop * t));
      p.setZ(k, -t * t * L * Math.sin(droop) * 0.9);
      p.setX(k, p.getX(k) * (1 - t * 0.3));
    }
    g.rotateX(-Math.PI / 2 + 0.9); g.rotateY(a); g.translate(top.x, top.y, top.z);
    paint(g, new THREE.Color().setHSL(0.22 + (rnd() - .5) * .04, .25, .82 + (rnd() - .5) * .12));
    fronds.push(g);
  }
  return { trunk: merge(trunk), fronds: merge(fronds) };
}
let _palmMats;
export function palmMats() {
  if (_palmMats) return _palmMats;
  const bark = barkTex();
  return (_palmMats = {
    trunk: new THREE.MeshStandardMaterial({ map: bark, vertexColors: true, roughness: 0.95 }),
    fronds: addWind(new THREE.MeshStandardMaterial({ map: frondTex(), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }), 0.18, 8),
  });
}

/* ---------------- bed catalogue (colour blocks) ---------------- */
// Photo 08: mostly green leaf with flowers as scattered dots; colours slightly muted.
export const BED_TYPES = {
  shevanti: { name: 'Shevanti (yellow)', arch: ['mound', { leaf: '#4d8434', flowers: ['#EDC23A', '#f2cf55', '#dcae2a'], dots: 430, heads: 3, r: 0.15, flat: 0.95, headR: 0.03 }], far: ['#EDC23A', '#f2cf55'], fd: 0.5 },
  shevantiW: { name: 'Shevanti (white)', arch: ['mound', { leaf: '#4a8034', flowers: ['#f1efe6', '#ffffff', '#e9e1c8'], dots: 400, heads: 3, r: 0.15, flat: 0.95, headR: 0.03 }], far: ['#f1efe6', '#fff'], fd: 0.45 },
  shevantiP: { name: 'Shevanti (pink)', arch: ['mound', { leaf: '#4a8034', flowers: ['#d9709a', '#c4527e', '#e899b6'], dots: 380, heads: 3, r: 0.15, flat: 0.95, headR: 0.03 }], far: ['#d9709a', '#c4527e'], fd: 0.42 },
  marigold: { name: 'Marigold', arch: ['mound', { leaf: '#44802f', flowers: ['#E8872E', '#efa03a', '#d9741c'], dots: 380, heads: 4, r: 0.15, flat: 1.0, headR: 0.034 }], far: ['#E8872E', '#efa03a'], fd: 0.45 },
  salvia: { name: 'Salvia', arch: ['salvia', { leaf: '#3f8034', flower: '#D7263D', spikes: 7 }], far: ['#D7263D', '#c81f35'], fd: 0.55 },
  vinca: { name: 'Vinca', arch: ['mound', { leaf: '#3d7f35', flowers: ['#e88ab4', '#ffffff', '#c86aa0', '#f4c4da'], dots: 170, heads: 2, r: 0.14, flat: 0.8, headR: 0.026 }], far: ['#e88ab4', '#fff'], fd: 0.25 },
  petunia: { name: 'Petunia', arch: ['mound', { leaf: '#4c8a37', flowers: ['#9a5ab4', '#d070a6', '#fff'], dots: 220, heads: 3, r: 0.14, flat: 0.75, headR: 0.028 }], far: ['#9a5ab4', '#d070a6'], fd: 0.3 },
  hibiscus: { name: 'Hibiscus', arch: ['shrub', { leaf: '#3a7a30', flowers: ['#e34a50', '#ee7d5c'], blooms: 6, r: 0.21, h: 0.6 }], far: ['#e34a50'], fd: 0.12, tall: true },
  bougain: { name: 'Bougainvillea', arch: ['shrub', { leaf: '#4a7f33', flowers: ['#c43a84', '#d24f94'], blooms: 4, r: 0.22, h: 0.7 }], far: ['#c43a84', '#d24f94'], fd: 0.25, tall: true },
  green: { name: 'Green shrubs', arch: ['shrub', { leaf: '#4b8a36', r: 0.21, h: 0.5 }], far: [], fd: 0, tall: true },
  ixora: { name: 'Ixora', arch: ['shrub', { leaf: '#36722e', flowers: ['#e9603a'], blooms: 4, r: 0.19, h: 0.5 }], far: ['#e9603a'], fd: 0.15, tall: true },
  poinsettia: { name: 'Poinsettia', arch: ['shrub', { leaf: '#3c6e2e', r: 0.2, h: 0.5 }], far: ['#c8202e', '#d8303a'], fd: 0.6, tall: true },
  acalypha: { name: 'Acalypha', arch: ['shrub', { leaf: '#4d7a36', palette: ['#a2504a', '#c47466', '#7d3a3e', '#b9865a'], r: 0.18, h: 0.45 }], far: ['#a2504a', '#c47466'], fd: 0.5, tall: true },
  young: { name: 'Young stock', arch: ['mound', { leaf: '#57963d', flowers: [], dots: 0, heads: 0, r: 0.11, flat: 0.8 }], far: [], fd: 0 },
};
