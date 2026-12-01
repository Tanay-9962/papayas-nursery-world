// Nursery name placards on stakes for every bed and plant group. All placard faces share one canvas atlas
// (one draw call); walking within ~3 m of a placard, or looking straight at it, opens an info card.
import * as THREE from 'three';
import { PLANTS, SUN, WATER, HERO_PLACARDS } from './plantData.js';
import { bedLayout } from './beds.js';
import { StaticBatch, merge, paint } from './util.js';

const CW = 512, CH = 200, COLS = 4;

/** Fit text into maxW: shrink the font, and if it still does not fit, wrap onto two lines. */
function fitText(g, text, maxW, size, min, weight, family, style = '') {
  let s = size;
  for (; s >= min; s -= 2) { g.font = `${style} ${weight} ${s}px ${family}`; if (g.measureText(text).width <= maxW) return [[text], s]; }
  // wrap at the space nearest the middle
  const words = text.split(' ');
  let best = null;
  for (let i = 1; i < words.length; i++) { const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '); const w = Math.max(g.measureText(a).width, g.measureText(b).width); if (!best || w < best[2]) best = [a, b, w]; }
  s = size * 0.85;
  if (best) for (; s >= min * 0.8; s -= 2) { g.font = `${style} ${weight} ${s}px ${family}`; if (Math.max(g.measureText(best[0]).width, g.measureText(best[1]).width) <= maxW) return [[best[0], best[1]], s]; }
  return [[text], min];
}
function drawCard(g, x, y, p) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#fbf8f0'; g.fillRect(4, 4, CW - 8, CH - 8);
  g.fillStyle = '#019645'; g.fillRect(4, 4, CW - 8, 16);
  g.strokeStyle = '#c9bfa8'; g.lineWidth = 3; g.strokeRect(4, 4, CW - 8, CH - 8);
  g.fillStyle = '#E3141B'; g.beginPath(); g.ellipse(CW - 30, 12, 9, 5, -0.6, 0, 7); g.fill();     // red leaf accent
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#0B5D1E';
  const [lines, s] = fitText(g, p.common, CW - 40, 54, 30, 800, '"Roboto Slab"');
  let yy = lines.length === 2 ? 52 : 64;
  for (const l of lines) { g.font = `800 ${s}px "Roboto Slab"`; g.fillText(l, CW / 2, yy); yy += s * 1.02; }
  if (p.local) { g.fillStyle = '#3d3a33'; const [ll, ls] = fitText(g, p.local, CW - 40, 34, 22, 700, '"Noto Sans Devanagari"'); g.font = `700 ${ls}px "Noto Sans Devanagari"`; g.fillText(ll.join(' '), CW / 2, Math.max(yy + 8, 122)); }
  g.fillStyle = '#5a5246'; const [bl, bs] = fitText(g, p.botanical, CW - 40, 30, 20, 400, '"Noto Serif"', 'italic');
  g.font = `italic 400 ${bs}px "Noto Serif"`; g.fillText(bl.join(' '), CW / 2, 168);
  g.restore();
}

export class Placards {
  constructor(scene, ui) {
    this.ui = ui;
    const keys = [...new Set([...bedLayout().map(b => b.type), ...HERO_PLACARDS.map(h => h[0])])].filter(k => PLANTS[k]);
    const rows = Math.ceil(keys.length / COLS);
    const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * rows; const g = c.getContext('2d');
    this.cell = {};
    keys.forEach((k, i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; drawCard(g, x, y, PLANTS[k]); this.cell[k] = [x / c.width, 1 - (y + CH) / c.height, (x + CW) / c.width, 1 - y / c.height]; });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    // placements
    this.items = [];
    for (const b of bedLayout()) {
      if (!PLANTS[b.type]) continue;
      const west = (b.x0 + b.x1) / 2 < 1.5;
      const x = west ? b.x1 + 0.32 : b.x0 - 0.32, z = (b.z0 + b.z1) / 2 + 0.9;
      this.items.push({ key: b.type, x, z, yaw: west ? Math.PI / 2 : -Math.PI / 2 });
    }
    for (const [key, x, z, yaw] of HERO_PLACARDS) this.items.push({ key, x, z, yaw });
    // geometry: angled card face (atlas) + plain back + bamboo stake
    const faces = [], backs = [], stakes = [];
    const W = 0.42, H = W * CH / CW;
    for (const it of this.items) {
      const m = new THREE.Matrix4().makeRotationY(it.yaw).setPosition(it.x, 0, it.z);
      const tilt = new THREE.Matrix4().makeRotationX(-0.28);
      const f = new THREE.PlaneGeometry(W, H); f.applyMatrix4(tilt); f.translate(0, 0.78, 0.012);
      const [u0, v0, u1, v1] = this.cell[it.key]; const uv = f.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      f.applyMatrix4(m); faces.push(f);
      const bk = new THREE.BoxGeometry(W + 0.02, H + 0.02, 0.012); bk.applyMatrix4(tilt); bk.translate(0, 0.78, 0); bk.applyMatrix4(m); backs.push(paint(bk, '#e8e0cc'));
      const st = new THREE.CylinderGeometry(0.012, 0.015, 0.72, 5); st.translate(0, 0.36, -0.02); st.applyMatrix4(m); stakes.push(paint(st, '#b89a62'));
      it.pos = new THREE.Vector3(it.x, 0.78, it.z);
    }
    const face = new THREE.Mesh(merge(faces), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
    const rest = new THREE.Mesh(merge([...backs, ...stakes], false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
    face.receiveShadow = true; rest.castShadow = true; rest.receiveShadow = true;
    scene.add(face, rest);
    this.buildCard();
    this.t = 0; this.current = null;
  }

  buildCard() {
    const el = this.el = document.createElement('aside');
    el.className = 'placard-card hidden';
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `<div class="pl-top"><h3></h3><span class="pl-price"></span></div>
      <p class="pl-local"></p><p class="pl-bot"></p><p class="pl-desc"></p>
      <div class="pl-care"><span class="pl-sun"></span><span class="pl-water"></span></div>
      <div class="pl-actions"><button class="photo-btn pl-photo">📷 Real photo <kbd>R</kbd></button></div>`;
    document.getElementById('ui').appendChild(el);
    el.querySelector('.pl-photo').onclick = () => this.openPhoto();
    addEventListener('keydown', (e) => { if (e.code === 'KeyR' && this.current && !this.ui.lightbox.open && !this.ui.present.active) this.openPhoto(); });
  }
  async openPhoto() {
    const p = this.current && PLANTS[this.current.key]; if (!p || !p.photo) return;
    this.ui.player.releaseLock();
    const { loadPhotos } = await import('./photos.js');
    const list = await loadPhotos(); const ph = list.find(x => x.id === p.photo);
    if (ph) this.ui.lightbox.openZone(ph.zone, ph.id);
  }
  show(it) {
    if (this.current === it) return;
    this.current = it;
    if (!it) { this.el.classList.add('hidden'); return; }
    const p = PLANTS[it.key], el = this.el;
    el.querySelector('h3').textContent = p.common;
    el.querySelector('.pl-price').textContent = `₹${p.price.toLocaleString('en-IN')} approx.${p.priceUnit ? ' ' + p.priceUnit : ''}`;
    el.querySelector('.pl-local').textContent = p.local || '';
    el.querySelector('.pl-local').classList.toggle('hidden', !p.local);
    el.querySelector('.pl-bot').textContent = p.botanical;
    el.querySelector('.pl-desc').textContent = p.desc;
    el.querySelector('.pl-sun').textContent = '☀ ' + SUN[p.sun];
    el.querySelector('.pl-water').textContent = '💧 ' + WATER[p.water];
    el.querySelector('.pl-actions').classList.toggle('hidden', !p.photo);
    el.classList.remove('hidden'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  update(dt, cam, mode, blocked) {
    this.t -= dt; if (this.t > 0) return; this.t = 0.12;
    if (mode !== 'walk' || blocked) { this.show(null); return; }
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.ui.camera.quaternion);
    let best = null, bd = 1e9;
    for (const it of this.items) {
      const d = it.pos.distanceTo(cam);
      if (d > 8) continue;
      const dir = it.pos.clone().sub(cam).normalize();
      const looked = dir.dot(fwd) > 0.985;                // within ~10° of the view centre
      if (d < 3 || looked) { const score = looked ? d * 0.6 : d; if (score < bd) { bd = score; best = it; } }
    }
    this.show(best);
  }
}
