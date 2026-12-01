// Every texture in the world is painted procedurally on a canvas (only the logo is a file).
import * as THREE from 'three';
import { mulberry32, clamp } from './util.js';

let maxAniso = 4;
export function setAnisotropy(a) { maxAniso = a; }

function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, { repeat = [1, 1], srgb = true, wrap = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = maxAniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const hex = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
function shade(hexStr, k) {
  const c = new THREE.Color(hexStr).convertLinearToSRGB();   // canvas paints in sRGB
  return hex(clamp(c.r * 255 * k, 0, 255), clamp(c.g * 255 * k, 0, 255), clamp(c.b * 255 * k, 0, 255));
}
/** Draw a blob that wraps around the tile edges (for seamless noise). */
function wrapBlob(g, w, h, x, y, r, fill) {
  g.fillStyle = fill;
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
    const cx = x + dx, cy = y + dy;
    if (cx + r < 0 || cx - r > w || cy + r < 0 || cy - r > h) continue;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
  }
}
function speckle(g, w, h, n, rnd, colors, rmin, rmax, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) wrapBlob(g, w, h, rnd() * w, rnd() * h, rmin + rnd() * (rmax - rmin), colors[(rnd() * colors.length) | 0]);
  g.globalAlpha = 1;
}

const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

/* ---------------- brick (stretcher bond with soldier bands, as on the real entrance) ---------------- */
export const brick = () => once('brick', () => {
  const W = 1024, H = 1024, rnd = mulberry32(7);
  const [c, g] = canvas(W, H);
  const [bc, bg] = canvas(W, H);                // bump
  // 1 texture = 0.96 m wide × 0.96 m high. Brick 230×75 mm + 10 mm joints → course 85 mm.
  const px = W / 0.96;
  const mortar = '#bfae9c';
  g.fillStyle = mortar; g.fillRect(0, 0, W, H);
  bg.fillStyle = '#3a3a3a'; bg.fillRect(0, 0, W, H);
  const joint = 0.007 * px;
  const courseH = 0.085 * px;
  let y = 0, row = 0;
  const palette = ['#9E5940', '#A66048', '#95533C', '#AB6649', '#8F4E3A', '#A46245', '#9B5A42'];
  while (y < H - 1) {
    const soldier = (row % 7 === 6);            // band of upright bricks
    const ch = soldier ? 0.240 * px : courseH;
    const bw = soldier ? 0.085 * px : 0.240 * px;
    const off = soldier ? 0 : (row % 2) * bw / 2;
    for (let x = -off; x < W; x += bw) {
      const col = palette[(rnd() * palette.length) | 0];
      const k = 0.9 + rnd() * 0.18;
      g.fillStyle = shade(col, k);
      const x0 = x + joint / 2, y0 = y + joint / 2, w = bw - joint, h = ch - joint;
      g.fillRect(x0, y0, w, h);
      // surface mottling
      g.globalAlpha = 0.18;
      for (let s = 0; s < 6; s++) {
        g.fillStyle = rnd() < .5 ? '#5d2a1e' : '#c4775a';
        g.fillRect(x0 + rnd() * w, y0 + rnd() * h, rnd() * w * 0.4, rnd() * h * 0.5);
      }
      g.globalAlpha = 1;
      // subtle top highlight / bottom shadow
      g.fillStyle = 'rgba(255,220,190,.10)'; g.fillRect(x0, y0, w, h * 0.18);
      g.fillStyle = 'rgba(40,10,0,.12)'; g.fillRect(x0, y0 + h * 0.8, w, h * 0.2);
      bg.fillStyle = `rgb(${200 + rnd() * 40 | 0},${200},${200})`; bg.fillRect(x0, y0, w, h);
      // wrap the brick that overflows the right edge
      if (x0 + w > W) { g.fillStyle = shade(col, k); g.fillRect(x0 - W, y0, w, h); bg.fillRect(x0 - W, y0, w, h); }
    }
    y += ch; row++;
  }
  const map = tex(c), bump = tex(bc, { srgb: false });
  return { map, bump };
});

/* ---------------- charcoal compound wall ---------------- */
export const charcoal = () => once('charcoal', () => {
  const W = 512, rnd = mulberry32(11);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#3A3A38'; g.fillRect(0, 0, W, W);
  speckle(g, W, W, 900, rnd, ['#454543', '#30302e', '#3f3d39', '#4a4844'], 2, 14, 0.35);
  // faint panel joints every ~3 m (texture = 3 m)
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 4, W);
  // rain streaks
  g.globalAlpha = .12;
  for (let i = 0; i < 40; i++) { g.fillStyle = '#222'; g.fillRect(rnd() * W, 0, 2 + rnd() * 3, W * (0.2 + rnd() * 0.5)); }
  g.globalAlpha = 1;
  return tex(c);
});

/* ---------------- red Deccan earth ---------------- */
export const earth = () => once('earth', () => {
  const W = 1024, rnd = mulberry32(23);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#9D6E46'; g.fillRect(0, 0, W, W);
  speckle(g, W, W, 260, rnd, ['#A67650', '#946640', '#a87b52', '#8f6240'], 20, 70, 0.35);
  speckle(g, W, W, 2600, rnd, ['#b4895f', '#7e5636', '#6E4A2E', '#c09468', '#8a5b38'], 1, 4, 0.55);
  // tiny pebbles
  speckle(g, W, W, 500, rnd, ['#d9c3a2', '#cbb08a', '#5a3d26'], 1.2, 2.6, 0.8);
  // footprints (pairs of ovals) and tyre/hose tracks
  g.globalAlpha = 0.14;
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = rnd() * W, a = rnd() * Math.PI * 2;
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#5b3a22';
    g.beginPath(); g.ellipse(0, 0, 9, 22, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(18, 34, 9, 22, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  g.globalAlpha = 0.10; g.strokeStyle = '#4e321d'; g.lineWidth = 6;
  for (let i = 0; i < 3; i++) { g.beginPath(); const y = rnd() * W; g.moveTo(0, y); g.bezierCurveTo(W * .3, y + rnd() * 120 - 60, W * .6, y + rnd() * 120 - 60, W, y); g.stroke(); }
  g.globalAlpha = 1;
  return tex(c);
});

/* ---------------- lay-by dusty earth (paler, compacted) ---------------- */
export const dust = () => once('dust', () => {
  const W = 512, rnd = mulberry32(29);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#A88462'; g.fillRect(0, 0, W, W);
  speckle(g, W, W, 160, rnd, ['#b8956f', '#9b7652', '#ad8a66'], 10, 40, 0.4);
  speckle(g, W, W, 1600, rnd, ['#c7a882', '#8a6747', '#d2b892', '#6f5038'], 1, 3, 0.6);
  return tex(c);
});

/* ---------------- terracotta pavers (stack bond, as in photo 01) ---------------- */
export const pavers = () => once('pavers', () => {
  const W = 512, rnd = mulberry32(31);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#8f7360'; g.fillRect(0, 0, W, W);
  // texture = 0.92 m; paver 230 × 115 (laid as running bond)
  const px = W / 0.92, pw = 0.23 * px, ph = 0.115 * px, j = 0.008 * px;
  for (let r = 0; r * ph < W; r++) {
    const off = (r % 2) * pw / 2;
    for (let x = -off; x < W; x += pw) {
      const k = 0.88 + rnd() * 0.22;
      g.fillStyle = shade(rnd() < .15 ? '#B48266' : '#BC8A68', k);
      g.fillRect(x + j / 2, r * ph + j / 2, pw - j, ph - j);
      g.globalAlpha = .12; g.fillStyle = '#5a3020';
      g.fillRect(x + j / 2 + rnd() * pw * .6, r * ph + j / 2, rnd() * pw * .4, ph - j);
      g.globalAlpha = 1;
      if (x + pw > W) { g.fillStyle = shade('#BC8A68', k); g.fillRect(x + j / 2 - W, r * ph + j / 2, pw - j, ph - j); }
    }
  }
  speckle(g, W, W, 600, rnd, ['#6d3c26', '#d08a62'], 1, 2.5, .35);
  return tex(c);
});

/* ---------------- asphalt road with faded lane dashes ---------------- */
export const asphalt = () => once('asphalt', () => {
  const W = 1024, H = 512, rnd = mulberry32(37);
  // one tile covers 28 m (x) × 14 m (road width, z)
  const [c, g] = canvas(W, H);
  g.fillStyle = '#4B4B4B'; g.fillRect(0, 0, W, H);
  speckle(g, W, H, 4000, rnd, ['#5a5a58', '#3d3d3c', '#626260', '#454543'], 0.6, 2, 0.6);
  // tyre polish bands
  g.globalAlpha = 0.10; g.fillStyle = '#2a2a2a';
  for (const z of [0.13, 0.33, 0.62, 0.84]) g.fillRect(0, H * z, W, H * 0.06);
  g.globalAlpha = 1;
  // dashes: lane lines at 1/4, 3/4; median double line at 1/2
  const dash = (zf) => { for (let x = 0; x < W; x += W / 4) { g.fillStyle = 'rgba(235,232,220,.62)'; g.fillRect(x + 10, H * zf - 3, W / 8, 6); } };
  dash(0.25); dash(0.75);
  g.fillStyle = 'rgba(232,226,200,.7)'; g.fillRect(0, H * .5 - 7, W, 4); g.fillRect(0, H * .5 + 3, W, 4);
  // edge lines
  g.fillStyle = 'rgba(230,226,210,.45)'; g.fillRect(0, 6, W, 5); g.fillRect(0, H - 11, W, 5);
  // patches
  g.globalAlpha = .18;
  for (let i = 0; i < 8; i++) { g.fillStyle = rnd() < .5 ? '#2f2f2f' : '#5f5f5d'; g.fillRect(rnd() * W, rnd() * H, 40 + rnd() * 120, 20 + rnd() * 60); }
  g.globalAlpha = 1;
  return tex(c);
});

/* ---------------- apartment facades (cream / pale blue, with windows & grilles) ---------------- */
export const facade = (base) => once('facade' + base, () => {
  const W = 256, H = 512, rnd = mulberry32(41 + base.length);
  // one tile = 1 bay (4 m) × 4 storeys (12 m)
  const [c, g] = canvas(W, H);
  const [lc, lg] = canvas(W, H);                 // emissive mask: some windows lit at night
  lg.fillStyle = '#000'; lg.fillRect(0, 0, W, H);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  speckle(g, W, H, 300, rnd, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)'], 3, 18);
  for (let f = 0; f < 4; f++) {
    const y0 = f * H / 4;
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y0 + H / 4 - 10, W, 8);       // slab band
    // window
    const wx = W * 0.25, wy = y0 + 30, ww = W * 0.5, wh = 56;
    g.fillStyle = '#3e4a52'; g.fillRect(wx, wy, ww, wh);
    if (rnd() < 0.5) { lg.fillStyle = rnd() < .7 ? '#ffc98a' : '#e8f0ff'; lg.fillRect(wx + 4, wy + 4, ww - 8, wh - 8); }
    g.fillStyle = rnd() < .5 ? '#6d7f8a' : '#8b9aa3'; g.fillRect(wx + 4, wy + 4, ww / 2 - 6, wh - 8);
    g.fillStyle = '#5c6d77'; g.fillRect(wx + ww / 2 + 2, wy + 4, ww / 2 - 6, wh - 8);
    g.strokeStyle = 'rgba(40,40,40,.7)'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(wx + i * ww / 6, wy); g.lineTo(wx + i * ww / 6, wy + wh); g.stroke(); }
    // sunshade chajja
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(wx - 8, wy - 8, ww + 16, 6);
    // stain below
    g.fillStyle = 'rgba(80,70,50,.08)'; g.fillRect(wx, wy + wh, ww, 30 + rnd() * 30);
    // occasional AC unit / clothes
    if (rnd() < .3) { g.fillStyle = '#e8e8e4'; g.fillRect(wx + ww + 6, wy + 20, 22, 16); }
  }
  const t = tex(c); t.userData.lit = tex(lc);
  return t;
});

/* ---------------- timber (grain) ---------------- */
export const timber = (base = '#6C5A42', key = 'timber') => once(key + base, () => {
  const W = 256, H = 512, rnd = mulberry32(43);
  const [c, g] = canvas(W, H);
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    const x = rnd() * W;
    g.strokeStyle = rnd() < .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,230,190,.10)';
    g.lineWidth = 0.6 + rnd() * 2;
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= H; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 3 + (rnd() - .5) * 1.5, y);
    g.stroke();
  }
  for (let i = 0; i < 4; i++) { const x = rnd() * W, y = rnd() * H; g.fillStyle = 'rgba(40,20,5,.35)'; g.beginPath(); g.ellipse(x, y, 4, 10, 0, 0, 7); g.fill(); }
  return tex(c);
});

/* ---------------- deck planks (orange) ---------------- */
export const deck = () => once('deck', () => {
  const W = 512, rnd = mulberry32(47);
  const [c, g] = canvas(W, W);
  // tile = 1.2 m; planks 0.15 m
  const n = 8, pw = W / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = shade('#C8782F', 0.88 + rnd() * 0.22); g.fillRect(i * pw, 0, pw, W);
    for (let k = 0; k < 18; k++) { g.strokeStyle = 'rgba(90,40,10,.18)'; g.lineWidth = 1; const x = i * pw + rnd() * pw; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 6, W); g.stroke(); }
    g.fillStyle = 'rgba(40,15,0,.65)'; g.fillRect(i * pw, 0, 3, W);
    const cut = rnd() * W; g.fillRect(i * pw, cut, pw, 3);
    g.fillStyle = 'rgba(30,20,10,.7)'; for (const yy of [cut - 14, cut + 14]) { g.fillRect(i * pw + 8, yy, 3, 3); g.fillRect(i * pw + pw - 11, yy, 3, 3); }
  }
  return tex(c);
});

/* ---------------- Mangalore clay tile roof (interlocking tiles, two ribs each, overlapping courses) ---------------- */
export const roofTile = (weather = 0.4, key = 'roof') => once(key, () => {
  const W = 512, H = 512, rnd = mulberry32(53 + key.length);
  const [c, g] = canvas(W, H);
  const [bc, bg] = canvas(W, H);
  // texture = 2 m × 2 m; course 0.333 m (6 rows), tile 0.25 m (8 per row), alternate rows offset half a tile
  const rows = 6, cols = 8, rh = H / rows, cw = W / cols;
  g.fillStyle = '#5a2a1a'; g.fillRect(0, 0, W, H);
  bg.fillStyle = '#222'; bg.fillRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * cw / 2;
    for (let k = -1; k < cols + 1; k++) {
      const x = k * cw + off, y = r * rh;
      const w = rnd() < weather ? 0.55 + rnd() * 0.4 : rnd() * 0.25;
      const base = new THREE.Color('#B5573A').lerp(new THREE.Color('#BF9483'), w).convertLinearToSRGB();
      const col = (m) => `rgb(${Math.min(255, base.r * 255 * m) | 0},${Math.min(255, base.g * 255 * m) | 0},${Math.min(255, base.b * 255 * m) | 0})`;
      const kk = 0.9 + rnd() * 0.18;
      // tile body (lower part visible; the course above overlaps the top)
      g.fillStyle = col(kk); g.fillRect(x + 1.5, y, cw - 3, rh - 2);
      // two raised ribs per tile
      for (const fx of [0.3, 0.7]) {
        g.fillStyle = col(kk * 1.18); g.fillRect(x + cw * fx - 4, y, 5, rh - 6);
        g.fillStyle = col(kk * 0.7); g.fillRect(x + cw * fx + 1, y, 3, rh - 6);
        bg.fillStyle = '#eee'; bg.fillRect(x + cw * fx - 4, y, 6, rh - 6);
      }
      // rounded nose at the bottom edge + shadow onto the course below
      g.fillStyle = col(kk * 0.95);
      g.beginPath(); g.moveTo(x + 1.5, y + rh - 8); g.quadraticCurveTo(x + cw / 2, y + rh + 2, x + cw - 1.5, y + rh - 8); g.lineTo(x + cw - 1.5, y + rh - 14); g.lineTo(x + 1.5, y + rh - 14); g.fill();
      g.fillStyle = 'rgba(30,8,0,.55)'; g.fillRect(x, y, cw, 6);                       // shadow cast by the course above
      bg.fillStyle = '#9a9a9a'; bg.fillRect(x + 2, y + 6, cw - 4, rh - 14);
      // lichen, soot and dust
      g.globalAlpha = .22;
      for (let s2 = 0; s2 < 4; s2++) { g.fillStyle = rnd() < .5 ? '#4b3a30' : '#d9c0ae'; g.beginPath(); g.arc(x + rnd() * cw, y + 8 + rnd() * (rh - 16), 1.5 + rnd() * 5, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      bg.fillStyle = '#000'; bg.fillRect(x, y, cw, 5); bg.fillRect(x, y, 2, rh);
    }
  }
  return { map: tex(c), bump: tex(bc, { srgb: false }) };
});

/* ---------------- timber lattice (diagonal trellis, alpha) ---------------- */
export const lattice = () => once('lattice', () => {
  const W = 256;
  const [c, g] = canvas(W, W);
  g.clearRect(0, 0, W, W);
  g.strokeStyle = '#4a3527'; g.lineWidth = 14; g.lineCap = 'square';
  // tile = 0.6 m; slats every 0.15 m both diagonals
  for (let i = -W; i <= 2 * W; i += W / 4) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W, W); g.stroke();
    g.beginPath(); g.moveTo(i, W); g.lineTo(i + W, 0); g.stroke();
  }
  g.strokeStyle = 'rgba(255,220,180,.12)'; g.lineWidth = 3;
  for (let i = -W; i <= 2 * W; i += W / 4) { g.beginPath(); g.moveTo(i - 4, 0); g.lineTo(i + W - 4, W); g.stroke(); }
  return tex(c);
});

/* ---------------- shade net (woven, alpha) ---------------- */
export const shadeNet = () => once('net', () => {
  const W = 256, rnd = mulberry32(59);
  const [c, g] = canvas(W, W);
  g.clearRect(0, 0, W, W);
  // dense weave with small holes; alpha ≈ 75 %
  g.fillStyle = 'rgba(43,46,43,1)'; g.fillRect(0, 0, W, W);
  g.globalCompositeOperation = 'destination-out';
  const s = 8;
  for (let y = 0; y < W; y += s) for (let x = 0; x < W; x += s) {
    if (rnd() < .82) { g.fillStyle = `rgba(0,0,0,${0.25 + rnd() * .3})`; g.fillRect(x + 2 + ((y / s) % 2), y + 2, 3, 3); }
  }
  g.globalCompositeOperation = 'source-over';
  // tape stripes (shade nets have a woven tape look)
  g.fillStyle = 'rgba(70,74,70,.5)';
  for (let y = 0; y < W; y += 16) g.fillRect(0, y, W, 1);
  return tex(c);
});

/* ---------------- polytech film (soft cream, faint seams and dust) ---------------- */
export const polyFilm = () => once('film', () => {
  const W = 512, rnd = mulberry32(61);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#F1EBDA'; g.fillRect(0, 0, W, W);
  speckle(g, W, W, 160, rnd, ['rgba(200,190,160,.25)', 'rgba(255,255,250,.3)'], 10, 50);
  g.fillStyle = 'rgba(170,160,130,.35)'; for (let x = 0; x < W; x += W / 4) g.fillRect(x, 0, 3, W);
  g.globalAlpha = .18; g.fillStyle = '#a2967a';
  for (let i = 0; i < 18; i++) g.fillRect(rnd() * W, 0, 1 + rnd() * 2, W);
  g.globalAlpha = 1;
  return tex(c);
});

/* ---------------- woven ground cover (green/black) ---------------- */
export const groundCover = (color = '#26382a', key = 'gcov') => once(key + color, () => {
  const W = 256, rnd = mulberry32(67);
  const [c, g] = canvas(W, W);
  g.fillStyle = color; g.fillRect(0, 0, W, W);
  for (let y = 0; y < W; y += 4) { g.fillStyle = `rgba(255,255,255,${0.02 + rnd() * .04})`; g.fillRect(0, y, W, 2); }
  for (let x = 0; x < W; x += 4) { g.fillStyle = `rgba(0,0,0,${0.04 + rnd() * .05})`; g.fillRect(x, 0, 2, W); }
  speckle(g, W, W, 60, rnd, ['rgba(130,90,60,.22)', 'rgba(120,80,50,.16)'], 1, 4);   // red dust
  return tex(c);
});

/* ---------------- galvanised sheet roof (corrugated) ---------------- */
export const sheetRoof = () => once('sheet', () => {
  const W = 256, rnd = mulberry32(71);
  const [c, g] = canvas(W, W);
  for (let x = 0; x < W; x += 16) {
    const grd = g.createLinearGradient(x, 0, x + 16, 0);
    grd.addColorStop(0, '#7f8588'); grd.addColorStop(.5, '#b9bfc1'); grd.addColorStop(1, '#7f8588');
    g.fillStyle = grd; g.fillRect(x, 0, 16, W);
  }
  g.globalAlpha = .3;
  for (let i = 0; i < 30; i++) { g.fillStyle = rnd() < .5 ? '#8a5a3a' : '#5c5f60'; g.fillRect(rnd() * W, rnd() * W, 10 + rnd() * 50, 4 + rnd() * 30); }
  g.globalAlpha = 1;
  return tex(c);
});

/* ---------------- water ripple normal map (tileable) ---------------- */
export const waterNormal = () => once('wnorm', () => {
  const W = 256;
  const [c, g] = canvas(W, W);
  const img = g.createImageData(W, W);
  const hgt = (x, y) => {
    const a = 2 * Math.PI / W;
    return Math.sin(x * a * 3 + Math.sin(y * a * 2) * 1.5) * .5 + Math.sin(y * a * 4 + x * a) * .35 + Math.sin((x + y) * a * 7) * .15 + Math.sin((x - 2 * y) * a * 5) * .2;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const dx = hgt(x + 1, y) - hgt(x - 1, y), dy = hgt(x, y + 1) - hgt(x, y - 1);
    const n = new THREE.Vector3(-dx * 3, -dy * 3, 1).normalize();
    const i = (y * W + x) * 4;
    img.data[i] = (n.x * .5 + .5) * 255; img.data[i + 1] = (n.y * .5 + .5) * 255; img.data[i + 2] = (n.z * .5 + .5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return tex(c, { srgb: false });
});

/* ---------------- caustics (for pool floor) ---------------- */
export const caustics = () => once('caus', () => {
  const W = 256, rnd = mulberry32(73);
  const [c, g] = canvas(W, W);
  g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.2;
  const pts = []; for (let i = 0; i < 40; i++) pts.push([rnd() * W, rnd() * W]);
  for (const [x, y] of pts) for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) {
    g.beginPath();
    for (let a = 0; a <= 7; a++) { const r = 14 + Math.sin(a * 2.3 + x) * 6; const ang = a / 7 * Math.PI * 2; const px = x + dx + Math.cos(ang) * r, py = y + dy + Math.sin(ang) * r; a ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  }
  return tex(c, { srgb: false });
});

/* ---------------- soft round sprite (particles, glow) ---------------- */
export const softDot = () => once('dot', () => {
  const W = 64; const [c, g] = canvas(W, W);
  const grd = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(.4, 'rgba(255,255,255,.5)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, W, W);
  return tex(c, { wrap: false });
});

/* ---------------- bed carpet: dense dots of leaf + flower colour seen from above ---------------- */
export function bedCarpet(leaf, flowers, density = 1, seed = 1) {
  const W = 256, H = 64, rnd = mulberry32(seed * 97 + 5);
  const [c, g] = canvas(W, H);
  g.fillStyle = shade(leaf, 0.55); g.fillRect(0, 0, W, H);
  speckle(g, W, H, 380, rnd, [shade(leaf, .7), shade(leaf, .9), shade(leaf, 1.1)], 2, 6);
  if (flowers.length) speckle(g, W, H, (260 * density) | 0, rnd, flowers, 1.5, 3.5);
  return tex(c, { wrap: false });
}

/* ---------------- generic sign board (canvas text) ---------------- */
export function signBoard(lines, { w = 1024, h = 256, bg = '#6C5A42', fg = '#F3EBD8', font = '700 64px "Roboto Slab"', grain = true, border = '#3e3226' } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (grain) {
    const rnd = mulberry32(83);
    for (let i = 0; i < 60; i++) { g.strokeStyle = rnd() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,240,210,.08)'; g.lineWidth = 1 + rnd() * 2; const y = rnd() * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - .5) * 8); g.stroke(); }
  }
  if (border) { g.strokeStyle = border; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = h / (lines.length + 0.2);
  lines.forEach((l, i) => {
    g.font = typeof font === 'function' ? font(i) : font;
    g.fillText(l, w / 2, lh * (i + 0.6));
  });
  const t = tex(c, { wrap: false });
  return t;
}

/* ---------------- raised-letter sign alpha (white letters, used in stacked layers) ---------------- */
export function letterSign(drawFn, w = 2048, h = 1024) {
  const [c, g] = canvas(w, h);
  g.clearRect(0, 0, w, h);
  drawFn(g, w, h);
  const t = tex(c, { wrap: false });
  t.generateMipmaps = true;
  return t;
}
