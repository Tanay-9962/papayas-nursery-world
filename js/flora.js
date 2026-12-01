// Realistic plants: alpha-cut leaf cards from a painted leaf atlas (with a normal map), clustered 6–14 per plant;
// real flower shapes (chrysanthemum / marigold pompoms, five-petal vinca, salvia spikes, hibiscus, bougainvillea
// bracts, ixora balls) as instanced meshes with per-instance colour; a cheap backlight term so leaves glow with the
// low sun behind them; wind sway that grows towards the tips; and hi/lo detail levels.
import * as THREE from 'three';
import { mulberry32, rr, merge, paint } from './util.js';
import { windUniforms } from './plants.js';

/* ======================= shared shader uniforms ======================= */
export const floraUniforms = {
  uSunView: { value: new THREE.Vector3(0, 1, 0) },   // sun direction in view space (updated each frame)
  uSunCol: { value: new THREE.Color('#ffd9a0') },
  uBack: { value: 0.55 },                            // backlight strength (fades at night)
};
export function updateFloraUniforms(camera, sunDir, sunColor, night) {
  floraUniforms.uSunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
  floraUniforms.uSunCol.value.copy(sunColor);
  floraUniforms.uBack.value = 0.55 * (1 - night);
}

/**
 * Plant material: MeshStandard + wind (stronger at the tips) + backlit translucency.
 * heightRef: local height that counts as "tip"; strength: sway in metres at the tip.
 */
export function plantMaterial({ map, normalMap = null, strength = 0.03, heightRef = 0.4, back = 1, roughness = 0.62, alphaTest = 0.45, side = THREE.DoubleSide, flat = false }) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, alphaTest, side, roughness, metalness: 0, vertexColors: true });
  if (normalMap) m.normalScale = new THREE.Vector2(0.9, 0.9);
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTime: windUniforms.uTime, uWind: windUniforms.uWind, ...floraUniforms, uBackK: { value: back } });
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      {
        vec4 wp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        float h = ${flat ? '1.0' : `clamp(position.y / ${heightRef.toFixed(3)}, 0.0, 1.3)`};
        float ph = wp.x * 0.43 + wp.z * 0.29;
        float gust = 0.65 + 0.35 * sin(uTime * 0.37 + wp.x * 0.05);
        float s = (sin(uTime * 1.9 + ph) * 0.6 + sin(uTime * 3.7 + ph * 1.9) * 0.25) * gust;
        transformed.x += s * ${strength.toFixed(4)} * h * h * uWind;
        transformed.z += cos(uTime * 1.5 + ph * 1.3) * ${(strength * 0.6).toFixed(4)} * h * h * uWind;
        transformed.y += sin(uTime * 2.3 + ph) * ${(strength * 0.15).toFixed(4)} * h * uWind;
      }`);
    sh.fragmentShader = 'uniform vec3 uSunView; uniform vec3 uSunCol; uniform float uBack; uniform float uBackK;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      {
        // light scattering through thin leaves when the sun is behind them
        float toward = max(dot(-geometryViewDir, uSunView), 0.0);
        float thin = 0.45 + 0.55 * max(dot(-normal, uSunView), 0.0);
        outgoingLight += diffuseColor.rgb * uSunCol * pow(toward, 3.0) * thin * uBack * uBackK * 1.6;
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `plant-${strength}-${heightRef}-${back}-${flat}`;
  return m;
}

/* ======================= canvases ======================= */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
/** Normal map from a greyscale height canvas (Sobel). */
function normalFromHeight(hc, strength = 2.5) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  const [nc, ng] = cnv(w, h), out = ng.createImageData(w, h);
  const H = (x, y) => src[((Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4)] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  return nc;
}
function texOf(c, srgb) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

/* ======================= leaf atlas (4 × 4 cells) ======================= */
export const LEAF = { chrys: 0, ovate: 1, salvia: 2, marigold: 3, croton: 4, acalypha: 5, heart: 6, vinca: 7, agla: 8, young: 9, bougain: 10, strap: 11, petunia: 12, dracaena: 13, palmlet: 14, fern: 15 };
const CELL = 256;
let _leafAtlas;
function leafOutline(g, kind, rnd) {
  // all leaves: base at the bottom centre (128, 250), tip at the top (128, ~8)
  const W = CELL, B = 250;
  g.beginPath();
  switch (kind) {
    case 'marigold': {           // pinnate: narrow leaflets along a rachis (drawn as filled leaflets)
      g.moveTo(126, B); g.lineTo(130, B);
      for (let i = 0; i < 9; i++) {
        const y = B - 22 - i * 25, L = 64 - i * 5;
        for (const s of [-1, 1]) { g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * 0.5, y - 16, 128 + s * L, y - 26); g.quadraticCurveTo(128 + s * L * 0.55, y - 2, 128, y + 6); }
      }
      g.moveTo(128, 30); g.quadraticCurveTo(112, 20, 128, 4); g.quadraticCurveTo(144, 20, 128, 30);
      break;
    }
    case 'strap': g.moveTo(112, B); g.quadraticCurveTo(100, 120, 128, 4); g.quadraticCurveTo(156, 120, 144, B); break;
    case 'dracaena': g.moveTo(104, B); g.quadraticCurveTo(80, 120, 128, 4); g.quadraticCurveTo(176, 120, 152, B); break;
    case 'croton': g.moveTo(128, B); g.bezierCurveTo(84, 190, 84, 70, 128, 6); g.bezierCurveTo(172, 70, 172, 190, 128, B); break;
    case 'agla': g.moveTo(128, B); g.bezierCurveTo(70, 180, 76, 60, 128, 6); g.bezierCurveTo(180, 60, 186, 180, 128, B); break;
    case 'heart': g.moveTo(128, 60); g.bezierCurveTo(70, 10, 10, 90, 40, 150); g.bezierCurveTo(70, 205, 110, 222, 128, 248); g.bezierCurveTo(146, 222, 186, 205, 216, 150); g.bezierCurveTo(246, 90, 186, 10, 128, 60);
      break;
    case 'palmlet': g.moveTo(124, B); g.quadraticCurveTo(110, 120, 128, 4); g.quadraticCurveTo(146, 120, 132, B); break;
    case 'fern': {
      g.moveTo(126, B); g.lineTo(130, B);
      for (let i = 0; i < 12; i++) { const y = B - 14 - i * 19, L = 70 * Math.sin((i + 1) / 13 * Math.PI) + 8; for (const s of [-1, 1]) { g.moveTo(128, y); g.quadraticCurveTo(128 + s * L * 0.6, y - 10, 128 + s * L, y - 14); g.quadraticCurveTo(128 + s * L * 0.5, y + 2, 128, y + 8); } }
      break;
    }
    default: {                   // ovate family with optional serration
      const wide = { ovate: 84, salvia: 78, acalypha: 90, vinca: 66, young: 88, bougain: 74, petunia: 80, chrys: 92 }[kind] || 76;
      const serr = { salvia: 9, acalypha: 11, ovate: 4, petunia: 0, chrys: 5 }[kind] || 0;
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const t = i / 40, y = B - (B - 8) * t;
        let w = wide * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.9);
        if (kind === 'chrys') w *= 1 - 0.38 * Math.pow(Math.abs(Math.sin(t * Math.PI * 3.5)), 2);   // lobed
        if (serr && i % 2) w -= serr * Math.sin(Math.PI * t);
        pts.push([w, y]);
      }
      g.moveTo(128, B);
      for (const [w, y] of pts) g.lineTo(128 - w, y);
      for (const [w, y] of pts.slice().reverse()) g.lineTo(128 + w, y);
    }
  }
  g.closePath();
}
function paintLeaf(g, h, kind, rnd) {
  const pal = {
    chrys: ['#4c7a3a', '#5f8f48', '#3c6630'], ovate: ['#3f6f32', '#55873f', '#2f5a28'], salvia: ['#3f6b33', '#527f40', '#30562a'],
    marigold: ['#3d6a2f', '#4f7e3a', '#2f5626'], croton: ['#2f6a2a', '#5a8f34', '#2a5522'], acalypha: ['#9a3e3c', '#c8705e', '#7a5a34'],
    heart: ['#8fae3a', '#b9cd52', '#6f9030'], vinca: ['#2f5e2c', '#467a3a', '#244a22'], agla: ['#3c6a3a', '#d06a7e', '#2d5530'],
    young: ['#6a9a46', '#82b055', '#557f38'], bougain: ['#4a7a36', '#5f8e44', '#3a6430'], strap: ['#4f8a34', '#6da244', '#3c6c2a'],
    petunia: ['#5f8e44', '#73a052', '#4c7838'], dracaena: ['#5c8c32', '#b8cc5a', '#3f6a28'], palmlet: ['#4b7a32', '#619040', '#3a6228'], fern: ['#4f8a38', '#64a044', '#3b6a2a'],
  }[kind];
  // colour
  const grd = g.createLinearGradient(40, 0, 216, 0);
  grd.addColorStop(0, pal[2]); grd.addColorStop(0.5, pal[1]); grd.addColorStop(1, pal[0]);
  g.fillStyle = grd; g.fill();
  g.save(); g.clip();
  // mottling
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,255,220' : '0,20,0'},${0.03 + rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * CELL, rnd() * CELL, 4 + rnd() * 18, 0, 7); g.fill(); }
  // special patterns
  if (kind === 'croton') { g.strokeStyle = '#d8b630'; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const y = 220 - i * 26; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(150, y - 10, 165, y - 24); g.stroke(); g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(106, y - 10, 91, y - 24); g.stroke(); } g.fillStyle = 'rgba(196,72,40,.55)'; g.beginPath(); g.ellipse(128, 170, 22, 70, 0, 0, 7); g.fill(); }
  if (kind === 'agla') { g.fillStyle = 'rgba(214,96,120,.85)'; g.beginPath(); g.ellipse(128, 140, 26, 100, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(232,140,160,.6)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(100 + rnd() * 56, 60 + rnd() * 160, 6, 3, 0.5, 0, 7); g.fill(); } }
  if (kind === 'heart') { g.fillStyle = 'rgba(240,240,150,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(50 + rnd() * 156, 60 + rnd() * 160, 6 + rnd() * 12, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); } }
  if (kind === 'acalypha') { g.fillStyle = 'rgba(214,150,110,.35)'; g.beginPath(); g.ellipse(128, 150, 50, 80, 0, 0, 7); g.fill(); }
  if (kind === 'dracaena') { g.fillStyle = 'rgba(214,226,120,.75)'; g.fillRect(116, 0, 24, 256); }
  // midrib + veins
  const vein = { croton: '#e2c23a', agla: '#f2b4c0', vinca: '#cfe0b0', acalypha: '#d9a08a', heart: '#d4e090' }[kind] || 'rgba(220,240,180,.7)';
  g.strokeStyle = vein; g.lineWidth = kind === 'strap' || kind === 'palmlet' ? 2 : 3.5;
  g.beginPath(); g.moveTo(128, 250); g.quadraticCurveTo(130, 130, 128, 8); g.stroke();
  if (!['strap', 'palmlet', 'marigold', 'fern', 'dracaena'].includes(kind)) {
    g.lineWidth = 1.4; g.globalAlpha = 0.55;
    for (let i = 0; i < 7; i++) { const y = 225 - i * 30; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 34, y - 14, 128 + s * 66, y - 40); g.stroke(); } }
    g.globalAlpha = 1;
  }
  g.restore();
  // height: domed body, sunken midrib, raised veins
  h.save(); leafOutline(h, kind, rnd); h.clip();
  const hg = h.createLinearGradient(40, 0, 216, 0);
  hg.addColorStop(0, '#555'); hg.addColorStop(0.45, '#c8c8c8'); hg.addColorStop(0.5, '#8a8a8a'); hg.addColorStop(0.55, '#c8c8c8'); hg.addColorStop(1, '#555');
  h.fillStyle = hg; h.fillRect(0, 0, CELL, CELL);
  h.strokeStyle = '#5a5a5a'; h.lineWidth = 4; h.beginPath(); h.moveTo(128, 250); h.lineTo(128, 8); h.stroke();
  h.strokeStyle = '#e0e0e0'; h.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const y = 225 - i * 30; for (const s of [-1, 1]) { h.beginPath(); h.moveTo(128, y); h.quadraticCurveTo(128 + s * 34, y - 14, 128 + s * 66, y - 40); h.stroke(); } }
  h.restore();
}
export function leafAtlas() {
  if (_leafAtlas) return _leafAtlas;
  const S = CELL * 4, rnd = mulberry32(4242);
  const [c, g] = cnv(S, S), [hc, hg] = cnv(S, S);
  g.clearRect(0, 0, S, S); hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S);
  for (const [kind, idx] of Object.entries(LEAF)) {
    const cx = (idx % 4) * CELL, cy = Math.floor(idx / 4) * CELL;
    g.save(); g.translate(cx, cy); hg.save(); hg.translate(cx, cy);
    leafOutline(g, kind, rnd); paintLeaf(g, hg, kind, rnd);
    g.restore(); hg.restore();
  }
  const map = texOf(c, true), normalMap = texOf(normalFromHeight(hc, 3), false);
  return (_leafAtlas = { map, normalMap });
}
/** UV rectangle of an atlas cell (flipY textures: v counts from the bottom). */
function cellUV(idx, cols = 4, rows = 4) {
  const cx = idx % cols, cy = Math.floor(idx / cols);
  return [cx / cols, 1 - (cy + 1) / rows, (cx + 1) / cols, 1 - cy / rows];
}

/* ======================= flower atlas (4 × 2 cells), painted white/grey so instance colour tints it ======================= */
export const FLOWER = { pompom: 0, marigold: 1, vinca: 2, hibiscus: 3, spike: 4, bract: 5, ixora: 6, petunia: 7 };
let flowerAtlas;
export function flowerAtlasTex() {
  if (flowerAtlas) return flowerAtlas;
  const [c, g] = cnv(CELL * 4, CELL * 2), [hc, hg] = cnv(CELL * 4, CELL * 2);
  g.clearRect(0, 0, c.width, c.height); hg.fillStyle = '#000'; hg.fillRect(0, 0, c.width, c.height);
  const rnd = mulberry32(77);
  const cell = (idx, fn) => { const x = (idx % 4) * CELL, y = Math.floor(idx / 4) * CELL; g.save(); g.translate(x, y); hg.save(); hg.translate(x, y); fn(g, hg); g.restore(); hg.restore(); };
  const petalRing = (g, hgc, n, r0, r1, w, shade, rot = 0) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rot + rnd() * 0.15;
      g.save(); g.translate(128, 128); g.rotate(a);
      const k = 0.82 + rnd() * 0.18;
      g.fillStyle = `rgb(${255 * k * shade | 0},${255 * k * shade | 0},${255 * k * shade | 0})`;
      g.beginPath(); g.ellipse((r0 + r1) / 2, 0, (r1 - r0) / 2, w, 0, 0, 7); g.fill();
      g.restore();
      hgc.save(); hgc.translate(128, 128); hgc.rotate(a); hgc.fillStyle = '#ccc'; hgc.beginPath(); hgc.ellipse((r0 + r1) / 2, 0, (r1 - r0) / 2, w * 0.6, 0, 0, 7); hgc.fill(); hgc.restore();
    }
  };
  // 0: chrysanthemum pompom (top view, dense incurved petals) — used on domes
  cell(0, (g, h) => { g.fillStyle = '#d9d9d9'; g.fillRect(0, 0, CELL, CELL); for (let r = 6; r >= 1; r--) petalRing(g, h, 10 + r * 5, 0, 22 * r, 7, 0.75 + r * 0.04, r * 0.3); });
  // 1: marigold ruffles
  cell(1, (g, h) => { g.fillStyle = '#cfcfcf'; g.fillRect(0, 0, CELL, CELL); for (let i = 0; i < 260; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * 125; g.fillStyle = `rgb(${200 + rnd() * 55 | 0},${200 + rnd() * 55 | 0},${200 + rnd() * 55 | 0})`; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 9, 5, a, 0, 7); g.fill(); h.fillStyle = rnd() < .5 ? '#ddd' : '#888'; h.beginPath(); h.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 9, 5, a, 0, 7); h.fill(); } });
  // 2: vinca — five rounded petals, dark eye (alpha)
  cell(2, (g, h) => { petalRing(g, h, 5, 18, 120, 46, 1.0, 0.3); g.fillStyle = '#7a7a7a'; g.beginPath(); g.arc(128, 128, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 6, 0, 7); g.fill(); });
  // 3: hibiscus — five broad overlapping petals, dark throat, stamen
  cell(3, (g, h) => { petalRing(g, h, 5, 10, 124, 58, 1.0, 0.2); const r = g.createRadialGradient(128, 128, 4, 128, 128, 52); r.addColorStop(0, 'rgba(60,0,10,.8)'); r.addColorStop(1, 'rgba(60,0,10,0)'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 52, 0, 7); g.fill(); g.strokeStyle = '#f4e3a0'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(150, 96); g.stroke(); });
  // 4: salvia spike (side view): tubular florets up a stem
  cell(4, (g, h) => { g.strokeStyle = '#999'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 20); g.stroke(); for (let i = 0; i < 16; i++) { const y = 236 - i * 13.5, s = (i % 2 ? 1 : -1), L = 34 - i * 1.4; g.fillStyle = `rgb(${225 + rnd() * 30 | 0},${225 + rnd() * 30 | 0},${225 + rnd() * 30 | 0})`; g.beginPath(); g.ellipse(128 + s * L * 0.55, y - 4, L * 0.55, 8, s * -0.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, y, 13, 9, 0, 0, 7); g.fill(); } });
  // 5: bougainvillea papery bracts (three-lobed clusters)
  cell(5, (g, h) => { for (let k = 0; k < 7; k++) { const x = 60 + rnd() * 136, y = 60 + rnd() * 136; for (let i = 0; i < 3; i++) { const a = i * 2.09 + k; g.fillStyle = `rgb(${215 + rnd() * 40 | 0},${215 + rnd() * 40 | 0},${215 + rnd() * 40 | 0})`; g.beginPath(); g.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 24, 18, a, 0, 7); g.fill(); } g.fillStyle = '#eee'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
  // 6: ixora ball (top view: many small four-petal florets)
  cell(6, (g, h) => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, CELL, CELL); for (let i = 0; i < 70; i++) { const a = rnd() * 7, d = Math.sqrt(rnd()) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.fillStyle = '#f2f2f2'; for (let p = 0; p < 4; p++) { const b = p * Math.PI / 2 + a; g.beginPath(); g.ellipse(x + Math.cos(b) * 7, y + Math.sin(b) * 7, 7, 4, b, 0, 7); g.fill(); } } });
  // 7: petunia trumpet (five fused lobes, veined throat)
  cell(7, (g, h) => { g.fillStyle = '#f2f2f2'; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI * 2; g.quadraticCurveTo(128 + Math.cos(a - 0.6) * 140, 128 + Math.sin(a - 0.6) * 140, 128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); } g.fill(); g.strokeStyle = 'rgba(90,90,90,.6)'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const a = i / 10 * 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); g.stroke(); } g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(128, 128, 16, 0, 7); g.fill(); });
  const map = texOf(c, true), normalMap = texOf(normalFromHeight(hc, 2), false);
  return (flowerAtlas = { map, normalMap });
}

/* ======================= geometry ======================= */
/**
 * One leaf card, folded along the midrib and curled, base at the origin, tip towards +y.
 * hi = 2×3 segments (12 tris), lo = 1×2 (4 tris).
 */
function leafCard(cellIdx, len, wid, hi, fold = 0.25, curl = 0.3) {
  const sx = hi ? 2 : 1, sy = hi ? 3 : 2;
  const g = new THREE.PlaneGeometry(wid, len, sx, sy);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position, uv = g.attributes.uv;
  const [u0, v0, u1, v1] = cellUV(cellIdx);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), t = y / len;
    p.setZ(i, -Math.abs(x) * fold * 2 + t * t * len * curl);
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
  return g;
}
/** Vertex AO: darker at the plant base and on inner leaves. */
function aoPaint(g, base = 0.42, top = 1.0, ref = 0.3, tint = null) {
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  const tc = tint ? new THREE.Color(tint) : new THREE.Color(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const k = base + (top - base) * THREE.MathUtils.clamp(p.getY(i) / ref, 0, 1);
    col[i * 3] = k * tc.r; col[i * 3 + 1] = k * tc.g; col[i * 3 + 2] = k * tc.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * Leaf cluster: n cards arranged as a mound / upright bush / rosette / fountain.
 * Returns geometry in plant space (base at y=0).
 */
export function leafCluster({ leaf = 'chrys', n = 10, len = 0.16, wid = 0.1, form = 'mound', height = 0.22, spread = 0.14, seed = 1, hi = true, mix = null }) {
  const rnd = mulberry32(seed * 131 + n);
  const parts = [];
  for (let i = 0; i < n; i++) {
    const kind = mix && rnd() < 0.5 ? mix[(rnd() * mix.length) | 0] : leaf;
    const a = (i / n) * Math.PI * 2 * 2.39996 + rnd() * 0.4;     // golden-angle spiral
    const layer = i / n;
    const L = len * rr(0.75, 1.2, rnd), Wd = L * (wid / len < 0.6 ? 0.55 : 1) * rr(0.9, 1.1, rnd);
    let tilt, y0, r0;
    if (form === 'ball') {                   // clipped shevanti dome: leaves radiate from a hemisphere (photo: shevanti mounds)
      const u = rnd(), v = rnd();
      const dy = 0.15 + 0.85 * u, rr2 = Math.sqrt(1 - dy * dy), az = v * Math.PI * 2;
      const dir = new THREE.Vector3(Math.cos(az) * rr2, dy, Math.sin(az) * rr2);
      const c = new THREE.Vector3(0, height * 0.45, 0).addScaledVector(dir, spread * 0.45);
      const g = leafCard(LEAF[kind], L, Wd, hi, 0.2, -0.25);
      g.rotateX(-Math.acos(dy) * 0.9 - 0.15); g.rotateY(-az - Math.PI / 2);
      g.translate(c.x, c.y, c.z);
      parts.push(g); continue;
    }
    switch (form) {
      case 'upright': tilt = rr(0.35, 1.0, rnd); y0 = height * (0.15 + layer * 0.8); r0 = spread * rr(0.2, 0.7, rnd); break;
      case 'rosette': tilt = rr(1.0, 1.35, rnd); y0 = rr(0, 0.03, rnd); r0 = rr(0, 0.02, rnd); break;
      case 'fountain': tilt = rr(0.2, 0.9, rnd); y0 = 0; r0 = 0.01; break;
      default: tilt = 0.35 + layer * 0.95 + rr(-0.15, 0.15, rnd); y0 = height * (1 - layer) * rr(0.6, 1, rnd); r0 = spread * layer * rr(0.6, 1.1, rnd);
    }
    const g = leafCard(LEAF[kind], L, Wd, hi, form === 'fountain' ? 0.12 : 0.22, form === 'fountain' ? -0.9 : form === 'rosette' ? 0.15 : -0.3);
    g.rotateX(-tilt);                       // tip leans outwards (towards -z, then spun)
    g.rotateY(a);
    g.translate(Math.sin(a) * -r0, y0, Math.cos(a) * -r0);
    parts.push(g);
  }
  if (form === 'ball') {                     // dense leafy core so the clipped dome reads solid
    const core = new THREE.IcosahedronGeometry(spread * 0.62, hi ? 1 : 0);
    const p = core.attributes.position, uv = core.attributes.uv;
    const [u0, v0, u1, v1] = cellUV(LEAF[leaf]);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.08 * Math.sin(x * 40 + z * 31) + 0.06 * Math.sin(y * 37 + x * 23);
      p.setXYZ(i, x * k, Math.max(y * 0.85 * k, -0.02) + height * 0.42, z * k);
      uv.setXY(i, u0 + (0.42 + 0.16 * ((x / spread + 1) % 1)) * (u1 - u0), v0 + (0.4 + 0.2 * ((z / spread + 1) % 1)) * (v1 - v0));
    }
    core.computeVertexNormals();
    parts.push(core);
  }
  const geo = merge(parts);
  aoPaint(geo, 0.38, 1.0, height + len * 0.6);
  geo.computeBoundingSphere();
  return geo;
}

/** Flower geometries (unit-ish, sitting at origin, facing up). */
export function flowerGeo(type, size) {
  const [u0, v0, u1, v1] = cellUV(FLOWER[type], 4, 2);
  const mapUV = (g, planar = false) => {
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const u = planar ? p.getX(i) / (2 * size) + 0.5 : uv.getX(i), v = planar ? -p.getZ(i) / (2 * size) + 0.5 : uv.getY(i);
      uv.setXY(i, u0 + THREE.MathUtils.clamp(u, 0, 1) * (u1 - u0), v0 + THREE.MathUtils.clamp(v, 0, 1) * (v1 - v0));
    }
    return g;
  };
  let g;
  switch (type) {
    case 'pompom': case 'marigold': case 'ixora': {
      g = new THREE.SphereGeometry(size, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
      g.scale(1, type === 'marigold' ? 0.8 : 0.65, 1); mapUV(g, true);
      break;
    }
    case 'vinca': case 'hibiscus': case 'petunia': case 'bract': {
      g = new THREE.PlaneGeometry(size * 2, size * 2, 2, 2);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)) / size; p.setZ(i, r * r * size * (type === 'hibiscus' ? 0.45 : type === 'petunia' ? 0.5 : 0.15)); }
      mapUV(g); g.rotateX(-Math.PI / 2);
      break;
    }
    case 'spike': {
      const a = new THREE.PlaneGeometry(size * 0.9, size * 2).translate(0, size, 0), b = a.clone().rotateY(Math.PI / 2);
      mapUV(a); mapUV(b); g = merge([a, b]);
      break;
    }
  }
  aoPaint(g, 0.85, 1.0, size);
  return g;
}

/* ======================= plant catalogue (beds + hero plants) ======================= */
// leaves: cluster spec;  flowers: [type, size, perPlantMin, perPlantMax, colours]
export const FLORA = {
  shevanti: { leaves: { leaf: 'chrys', n: 34, len: 0.09, wid: 0.09, form: 'ball', height: 0.2, spread: 0.17 }, flowers: ['pompom', 0.024, 7, 12, ['#E8BE34', '#f0cc4e', '#d9a826']] },
  shevantiW: { leaves: { leaf: 'chrys', n: 34, len: 0.09, wid: 0.09, form: 'ball', height: 0.2, spread: 0.17 }, flowers: ['pompom', 0.024, 7, 12, ['#f3f1e8', '#ffffff', '#ebe3cc']] },
  shevantiP: { leaves: { leaf: 'chrys', n: 34, len: 0.09, wid: 0.09, form: 'ball', height: 0.2, spread: 0.17 }, flowers: ['pompom', 0.024, 7, 12, ['#d76f99', '#c45580', '#e590b0']] },
  marigold: { leaves: { leaf: 'marigold', n: 15, len: 0.17, wid: 0.17, height: 0.2, spread: 0.14 }, flowers: ['marigold', 0.034, 2, 5, ['#E8872E', '#f0a03c', '#d8731c', '#f2b040']] },
  salvia: { leaves: { leaf: 'salvia', n: 12, len: 0.15, wid: 0.15, height: 0.1, spread: 0.12 }, flowers: ['spike', 0.12, 4, 6, ['#D7263D', '#c81f35', '#e0313f']] },
  vinca: { leaves: { leaf: 'vinca', n: 18, len: 0.11, wid: 0.11, height: 0.17, spread: 0.14 }, flowers: ['vinca', 0.022, 3, 6, ['#e98ab5', '#ffffff', '#c86aa0', '#f2c3da', '#d14f8c']] },
  petunia: { leaves: { leaf: 'petunia', n: 14, len: 0.13, wid: 0.13, height: 0.15, spread: 0.14 }, flowers: ['petunia', 0.03, 2, 5, ['#9a5ab4', '#d070a6', '#f4f0f4', '#7c3f9a']] },
  hibiscus: { leaves: { leaf: 'ovate', n: 26, len: 0.14, wid: 0.14, form: 'upright', height: 0.55, spread: 0.2 }, flowers: ['hibiscus', 0.055, 1, 3, ['#e34a50', '#ee7d5c', '#d8343e']], tall: true },
  bougain: { leaves: { leaf: 'bougain', n: 28, len: 0.12, wid: 0.12, form: 'upright', height: 0.62, spread: 0.2 }, flowers: ['bract', 0.05, 3, 6, ['#c43a84', '#d24f94', '#b02d72']], tall: true },
  green: { leaves: { leaf: 'ovate', n: 26, len: 0.14, wid: 0.14, form: 'upright', height: 0.45, spread: 0.2 }, flowers: null, tall: true },
  ixora: { leaves: { leaf: 'ovate', n: 24, len: 0.12, wid: 0.12, form: 'upright', height: 0.45, spread: 0.17 }, flowers: ['ixora', 0.04, 1, 3, ['#e9603a', '#d84a2e', '#f07848']], tall: true },
  poinsettia: { leaves: { leaf: 'ovate', n: 20, len: 0.14, wid: 0.14, form: 'upright', height: 0.42, spread: 0.18 }, flowers: ['bract', 0.07, 2, 4, ['#c8202e', '#d8303a', '#b81a28']], tall: true },
  acalypha: { leaves: { leaf: 'acalypha', n: 24, len: 0.14, wid: 0.14, form: 'upright', height: 0.4, spread: 0.18, mix: ['acalypha', 'croton'] }, flowers: null, tall: true },
  young: { leaves: { leaf: 'young', n: 8, len: 0.1, wid: 0.1, height: 0.09, spread: 0.08 }, flowers: null },
};

const geoCache = {};
/** Cached hi/lo leaf geometry for a catalogue entry. */
export function floraGeo(type, hi) {
  const k = type + (hi ? 'H' : 'L');
  if (geoCache[k]) return geoCache[k];
  const spec = FLORA[type].leaves;
  const n = hi ? spec.n : Math.max(5, Math.ceil(spec.n * (spec.form === 'ball' ? 0.3 : 0.5)));
  const scale = hi ? 1 : (spec.form === 'ball' ? 1.35 : 1.2);               // fewer, slightly bigger cards at mid distance
  return (geoCache[k] = leafCluster({ ...spec, n, len: spec.len * scale, wid: spec.wid * scale, seed: type.length + (hi ? 7 : 3), hi }));
}
let _leafMat, _flowerMat;
export function leafMat() {
  if (_leafMat) return _leafMat;
  const a = leafAtlas();
  return (_leafMat = plantMaterial({ map: a.map, normalMap: a.normalMap, strength: 0.035, heightRef: 0.35 }));
}
export function flowerMat() {
  if (_flowerMat) return _flowerMat;
  const a = flowerAtlasTex();
  return (_flowerMat = plantMaterial({ map: a.map, normalMap: a.normalMap, strength: 0.035 / 1.69, flat: true, back: 0.7, roughness: 0.7, alphaTest: 0.4 }));
}
const fgCache = {};
export function flowerGeoCached(type, size) { const k = type + size; return fgCache[k] || (fgCache[k] = flowerGeo(type, size)); }

/* ======================= hero plants (entrance, greenhouse, shade house) ======================= */
export function heroBushGeo(kind, hi, seed = 1) {
  const spec = {
    croton: { leaf: 'croton', mix: ['croton', 'ovate'], n: 70, len: 0.2, wid: 0.2, form: 'mound', height: 0.62, spread: 0.3 },
    acalypha: { leaf: 'acalypha', mix: ['acalypha', 'acalypha', 'ovate'], n: 76, len: 0.17, wid: 0.17, form: 'mound', height: 0.58, spread: 0.32 },
    spider: { leaf: 'strap', n: 26, len: 0.7, wid: 0.06, form: 'fountain', height: 0, spread: 0 },
    dracaena: { leaf: 'dracaena', n: 20, len: 0.75, wid: 0.11, form: 'fountain', height: 0, spread: 0 },
    pothos: { leaf: 'heart', n: 16, len: 0.13, wid: 0.13, form: 'upright', height: 0.16, spread: 0.1 },
    raphis: { leaf: 'strap', n: 26, len: 0.6, wid: 0.3, form: 'fountain', height: 0, spread: 0 },
    agla: { leaf: 'agla', n: 11, len: 0.2, wid: 0.11, form: 'upright', height: 0.12, spread: 0.06 },
    fern: { leaf: 'fern', n: 12, len: 0.4, wid: 0.22, form: 'fountain', height: 0, spread: 0 },
    areca: { leaf: 'fern', n: 12, len: 1.0, wid: 1.0, form: 'fountain', height: 0, spread: 0 },
    syngonium: { leaf: 'heart', n: 10, len: 0.14, wid: 0.12, form: 'upright', height: 0.15, spread: 0.08 },
  }[kind];
  const k = 'hero' + kind + hi + seed;
  if (geoCache[k]) return geoCache[k];
  const n = hi ? spec.n : Math.max(5, Math.ceil(spec.n * 0.4));
  const sc = hi ? 1 : 1.3;
  return (geoCache[k] = leafCluster({ ...spec, n, len: spec.len * sc, wid: spec.wid * (hi ? 1 : 1.2), seed, hi }));
}

/**
 * Distance LOD for individually placed plants: instances within `near` m of the camera use the hi geometry.
 * items: [{x,y,z,s,ry,...}]
 */
export class LODPlants {
  constructor(parent, hiGeo, loGeo, mat, items, { near = 8, cast = true, colorJitter = 0.06 } = {}) {
    this.items = items; this.near = near; this.t = Math.random() * 0.25; this.key = '';   // staggered timers: no shared spike
    this.hi = new THREE.InstancedMesh(hiGeo, mat, items.length);
    this.lo = new THREE.InstancedMesh(loGeo, mat, items.length);
    for (const m of [this.hi, this.lo]) { m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); }
    const rnd = mulberry32(items.length * 7);
    this.mats = items.map(it => new THREE.Matrix4().compose(new THREE.Vector3(it.x, it.y || 0, it.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(it.tx || 0, it.ry || 0, it.tz || 0)), new THREE.Vector3(it.sx || it.s || 1, it.sy || it.s || 1, it.sz || it.s || 1)));
    this.cols = items.map(it => it.color || new THREE.Color().setHSL(0.3 + (rnd() - .5) * colorJitter * 0.5, 0.06, 0.94 + (rnd() - .5) * colorJitter));
    LODPlants.all.push(this);
    this.update(new THREE.Vector3(0, 1.6, 40), 1, true);
  }
  update(cam, dt, force = false) {
    this.t -= dt; if (!force && this.t > 0) return; this.t = 0.25;
    const n2 = (cam.y > 20 || LODPlants.forceLo ? 0 : this.near) ** 2;
    // only rewrite (and re-upload) the instance buffers when the near set actually changed
    let key = '';
    for (let i = 0; i < this.items.length; i++) { const it = this.items[i], dx = it.x - cam.x, dz = it.z - cam.z; if (dx * dx + dz * dz < n2) key += i + ','; }
    if (!force && key === this.key) return;
    this.key = key;
    let h = 0, l = 0;
    this.items.forEach((it, i) => {
      const dx = it.x - cam.x, dz = it.z - cam.z;
      if (dx * dx + dz * dz < n2) { this.hi.setMatrixAt(h, this.mats[i]); this.hi.setColorAt(h++, this.cols[i]); }
      else { this.lo.setMatrixAt(l, this.mats[i]); this.lo.setColorAt(l++, this.cols[i]); }
    });
    this.hi.count = h; this.lo.count = l;
    for (const m of [this.hi, this.lo]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
LODPlants.all = [];
LODPlants.forceLo = false;
export function updateAllLOD(cam, dt) { for (const l of LODPlants.all) l.update(cam, dt); }
