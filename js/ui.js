// Catalogue-style interface: bottom bar, hotspots with smart zoom, info cards, area switcher, zone labels,
// minimap, flows, research panel (with Real vs 3D gallery), help, seasons, mobile controls, and the
// Explore / Present switch.
import * as THREE from 'three';
import { ARRIVAL } from './player.js';
import { HOTSPOTS, AREAS, ZONES, RESEARCH } from './content.js';
import { Lightbox, buildGallery, loadPhotos } from './photos.js';
import { focusTargets } from './interiors.js';

const I = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
const ICONS = {
  walk: I('<circle cx="12" cy="4.5" r="2"/><path d="M12 7v6l-3 7M12 13l3 7M8 10l4-2 4 2"/>'),
  overview: I('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 12l9 4 9-4M3 17l9 4 9-4"/>'),
  present: I('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M10 8l5 2.5-5 2.5zM8 20h8M12 16v4"/>'),
  areas: I('<path d="M12 21s-6-5.5-6-10a6 6 0 0112 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>'),
  day: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  night: I('<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>'),
  seasons: I('<path d="M12 3v18M5 7c4 0 7 2 7 6M19 7c-4 0-7 2-7 6"/>'),
  flows: I('<path d="M4 17c4 0 4-10 8-10s4 10 8 10" stroke-dasharray="3 2.5"/><path d="M17 14l3 3-3 3"/>'),
  research: I('<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4M8 12h8M8 16h6"/>'),
  sound: I('<path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11"/>'),
  mute: I('<path d="M4 10v4h4l5 4V6L8 10zM17 9l5 6M22 9l-5 6"/>'),
  full: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  reset: I('<path d="M3 12a9 9 0 109-9"/><path d="M3 4v5h5"/>'),
  quality: I('<path d="M4 18h4M4 12h8M4 6h12"/><circle cx="18" cy="6" r="2"/><circle cx="14" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>'),
  help: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 .5c0 2-2.5 2-2.5 4M12 17h.01"/>'),
};
const LEAF_SVG = '<svg viewBox="0 0 20 20"><path d="M10 17c-1-4 0-9 5-12-1 5-2 9-5 12z" fill="#E3141B"/><path d="M10 17c-.5-3-.2-6 2.5-9" stroke="#fff" stroke-width="1" fill="none"/></svg>';
const ZONE_CENTRES = { Z0: [5, 38.5], Z1: [1, 31], Z2: [27, 29], Z3: [-4, 2], Z4: [51, 5], Z5: [-55, -16], Z6: [-55, 20], Z7: [51, -26] };

export class UI {
  constructor(ctx) {
    Object.assign(this, ctx);   // renderer, scene, camera, env, player, quality, isTouch, setQuality, audio, flows, seasons
    this.root = document.getElementById('ui');
    this.bar = document.getElementById('bar');
    this.toastEl = document.getElementById('toast');
    this.buttons = {};
    this.lightbox = new Lightbox({ onOpen: (z) => this.onLightboxOpen(z), onClose: () => this.onLightboxClose() });
    this.buildTop();
    this.buildBar();
    this.buildHotspots();
    this.buildZoneLabels();
    this.buildCard();
    this.buildMenus();
    this.buildMinimap();
    this.buildPanels();
    this.buildRing();
    if (this.isTouch) this.buildTouch();
    this.raycaster = new THREE.Raycaster();
    addEventListener('keydown', (e) => this.onKey(e));
    this.renderer.domElement.addEventListener('click', (e) => this.onCanvasClick(e));
  }

  /* ================= top: brand + Explore/Present switch ================= */
  buildTop() {
    const t = document.createElement('div'); t.className = 'modeswitch';
    t.innerHTML = '<button class="ms-explore on">Explore</button><button class="ms-present">▶ Present</button>';
    this.root.appendChild(t);
    t.querySelector('.ms-explore').onclick = () => { if (this.present.active) this.present.exit(); };
    t.querySelector('.ms-present').onclick = () => this.startPresent();
    this.modeSwitch = t;
  }
  startPresent(fromLoader = false) {
    this.closeCard(false); this.lightbox.close(); this.hideMenus();
    this.present.start(fromLoader);
    this.modeSwitch.querySelector('.ms-present').classList.add('on'); this.modeSwitch.querySelector('.ms-explore').classList.remove('on');
  }

  /* ================= bottom bar ================= */
  btn(id, label, icon, fn, parent = this.bar) {
    const b = document.createElement('button');
    b.innerHTML = ICONS[icon] + `<span>${label}</span>`; b.title = label;
    b.addEventListener('click', (e) => { e.stopPropagation(); fn(b); });
    parent.appendChild(b); this.buttons[id] = b; return b;
  }
  sep() { const s = document.createElement('i'); s.className = 'sep'; this.bar.appendChild(s); }
  buildBar() {
    this.btn('walk', 'Walkthrough', 'walk', () => this.toWalk());
    this.btn('overview', 'Overview', 'overview', () => { this.closeCard(false); this.player.toOverview(); });
    this.btn('present', 'Present', 'present', () => this.startPresent());
    this.btn('areas', 'Areas ▾', 'areas', (b) => this.toggleMenu('menu-areas', b));
    this.sep();
    this.btn('night', 'Night', 'night', () => { this.env.toggleNight(); this.syncNight(); });
    this.btn('seasons', 'Seasons ▾', 'seasons', (b) => this.toggleMenu('menu-seasons', b));
    this.btn('flows', 'Flows', 'flows', () => this.toggleFlows());
    this.btn('research', 'Research', 'research', () => this.togglePanel('research'));
    this.sep();
    this.btn('sound', 'Sound', 'sound', () => { this.audio.toggle(); this.syncSound(); });
    this.btn('full', 'Fullscreen', 'full', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); });
    this.btn('quality', this.quality.low ? 'Low' : 'High', 'quality', () => { this.setQuality(!this.quality.low); this.buttons.quality.querySelector('span').textContent = this.quality.low ? 'Low' : 'High'; this.toast(this.quality.low ? 'Low quality: fewer shadows, no bloom' : 'High quality'); });
    this.btn('reset', 'Reset', 'reset', () => { this.closeCard(false); this.player.toWalk({ pos: ARRIVAL.pos.clone(), yaw: ARRIVAL.yaw, pitch: ARRIVAL.pitch }); });
    this.btn('help', 'Help', 'help', () => this.togglePanel('help'));
    this.onMode('walk');
  }
  syncNight() { const n = this.env.isNight, b = this.buttons.night; b.innerHTML = ICONS[n ? 'day' : 'night'] + `<span>${n ? 'Day' : 'Night'}</span>`; }
  syncSound() { const on = this.audio.enabled, b = this.buttons.sound; b.innerHTML = ICONS[on ? 'sound' : 'mute'] + `<span>Sound</span>`; b.classList.toggle('on', on); this.present && this.present.syncSound(); }
  toggleFlows() { this.flows.visible = !this.flows.visible; this.buttons.flows.classList.toggle('on', this.flows.visible); document.getElementById('flows-legend').classList.toggle('hidden', !this.flows.visible); }

  /* ================= menus ================= */
  buildMenus() {
    const areas = document.getElementById('menu-areas');
    for (const a of AREAS) {
      const row = document.createElement('div'); row.className = 'menu-row';
      const go = document.createElement('button'); go.innerHTML = `${a.name}<small>${a.sub}</small>`;
      go.onclick = () => { this.hideMenus(); this.goArea(a.id); };
      const ph = document.createElement('button'); ph.className = 'photo-btn'; ph.title = 'See it for real'; ph.textContent = '📷';
      ph.onclick = () => { this.hideMenus(); this.lightbox.openZone(a.zone); };
      row.append(go, ph); areas.appendChild(row);
    }
    const seasons = document.getElementById('menu-seasons');
    for (const [id, name, sub] of [['winter', 'Winter / Diwali', 'Shevanti, marigold toran, diyas at night'], ['monsoon', 'Monsoon', 'Overcast, rain, wet earth'], ['summer', 'Summer', 'Harsh sun, pale earth']]) {
      const b = document.createElement('button'); b.innerHTML = `${name}<small>${sub}</small>`; b.dataset.id = id;
      b.onclick = () => { this.seasons.set(id); seasons.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.hideMenus(); };
      if (id === 'winter') b.classList.add('on');
      seasons.appendChild(b);
    }
    addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu') && !e.target.closest('#bar')) this.hideMenus(); });
  }
  toggleMenu(id, b) {
    const m = document.getElementById(id), open = m.classList.contains('hidden');
    this.hideMenus();
    if (open) { m.classList.remove('hidden'); const r = b.getBoundingClientRect(); if (innerWidth > 720) m.style.left = Math.max(8, r.left + r.width / 2 - 120) + 'px'; this.player.releaseLock(); }
  }
  hideMenus() { document.querySelectorAll('.menu').forEach(m => m.classList.add('hidden')); }
  goArea(id) {
    const h = HOTSPOTS.find(x => x.id === id); if (!h) return;
    this.closeCard(false);
    if (this.player.mode === 'overview') this.player.toOverview(h.view.look.clone().setY(0), 45);
    else this.player.toWalk({ pos: h.view.pos.clone(), look: h.view.look.clone() });
  }

  /* ================= hotspots ================= */
  buildHotspots() {
    const layer = document.getElementById('hotspot-layer');
    this.hs = HOTSPOTS.map(h => {
      const el = document.createElement('button'); el.className = 'hs'; el.innerHTML = LEAF_SVG + `<span class="hs-label">${h.title}</span>`;
      el.setAttribute('aria-label', h.title);
      el.addEventListener('click', (e) => { e.stopPropagation(); this.openHotspot(h); });
      layer.appendChild(el);
      return { h, el, v: new THREE.Vector3() };
    });
    this.lookHint = document.getElementById('look-hint');
  }
  updateHotspots(t) {
    const cam = this.camera, mode = this.player.mode;
    const hidden = this.present.active || mode === 'glide' || this.cardOpen || this.lightbox.open;
    const W = innerWidth, H = innerHeight;
    const cands = [];
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    for (const o of this.hs) {
      o.v.copy(o.h.marker); o.v.y += Math.sin(t * 2 + o.h.marker.x) * 0.08;      // gentle bob
      const d = cam.position.distanceTo(o.v);
      const toV = o.v.clone().sub(cam.position).normalize();
      const front = toV.dot(fwd);
      const range = mode === 'overview' ? 400 : 25;
      if (hidden || front < 0.2 || d > range) { o.el.style.opacity = 0; o.el.style.pointerEvents = 'none'; o.show = false; continue; }
      cands.push([o, d, front]);
    }
    cands.sort((a, b) => a[1] - b[1]);
    const visible = new Set(cands.slice(0, 6).map(c => c[0]));
    let best = null;
    for (const [o, d, front] of cands) {
      if (!visible.has(o)) { o.el.style.opacity = 0; o.el.style.pointerEvents = 'none'; continue; }
      const p = o.v.clone().project(cam);
      const x = (p.x * 0.5 + 0.5) * W, y = (-p.y * 0.5 + 0.5) * H;
      const near = mode === 'walk' ? THREE.MathUtils.smoothstep(d, 1.5, 4) : 1;
      const far = mode === 'walk' ? 1 - THREE.MathUtils.smoothstep(d, 20, 25) : 1;
      o.el.style.transform = `translate(${x}px, ${y}px) scale(${mode === 'overview' ? 0.9 : THREE.MathUtils.clamp(9 / d, 0.65, 1.15)})`;
      o.el.style.opacity = (near * far).toFixed(2);
      o.el.style.pointerEvents = near * far > 0.3 ? 'auto' : 'none';
      // look-at target for the E key (walk mode, near the screen centre)
      if (mode === 'walk' && d < 14 && Math.abs(p.x) < 0.18 && Math.abs(p.y) < 0.25 && (!best || d < best[1])) best = [o, d];
    }
    this.lookTarget = best ? best[0].h : null;
    this.hs.forEach(o => o.el.classList.toggle('focus', !!best && o === best[0]));
    this.lookHint.classList.toggle('hidden', !this.lookTarget || this.isTouch);
    if (this.lookTarget) this.lookHint.querySelector('span').textContent = this.lookTarget.title;
  }

  /* ================= smart zoom + info card ================= */
  buildCard() {
    this.card = document.getElementById('card');
    const actions = this.card.querySelector('.card-actions');
    const ph = document.createElement('button'); ph.className = 'photo-btn wide'; ph.innerHTML = '📷 Real photo';
    actions.insertBefore(ph, document.getElementById('card-close'));
    ph.onclick = () => { if (this.openH) this.lightbox.openZone(this.openH.zone); };
    document.getElementById('card-back').onclick = () => this.closeCard(true);
    document.getElementById('card-close').onclick = () => this.closeCard(false);
  }
  openHotspot(h) {
    if (this.present.active) return;
    this.player.releaseLock();
    if (!this.cardOpen) this.prev = { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone(), mode: this.player.mode === 'glide' ? 'walk' : this.player.mode, target: this.player.orbit.target.clone() };
    this.openH = h; this.cardOpen = true;
    this.player.mode = 'glide';
    this.player.glide({ pos: h.view.pos.clone(), look: h.view.look.clone() }, 1.2, () => { this.player.mode = 'inspect'; });
    document.getElementById('card-zone').textContent = `${h.zone} · ${ZONES[h.zone]}`;
    document.getElementById('card-title').textContent = h.title;
    document.getElementById('card-body').textContent = h.body;
    this.card.classList.remove('hidden');
    this.highlight(h);
  }
  closeCard(back) {
    if (!this.cardOpen) return;
    this.cardOpen = false; this.card.classList.add('hidden'); this.highlight(null);
    const prev = this.prev; this.prev = null;
    if (back && prev) {
      this.player.mode = 'glide';
      const fwd = new THREE.Vector3(0, 0, -5).applyQuaternion(prev.quat).add(prev.pos);
      this.player.glide({ pos: prev.pos, look: fwd }, 1.2, () => {
        if (prev.mode === 'overview') { this.player.mode = 'overview'; this.player.orbit.target.copy(prev.target); this.player.orbit.enabled = true; }
        else { this.player.mode = 'walk'; this.player.adoptCamera(); this.player.pos.y = 1.6; }
        this.onMode(this.player.mode);
      });
    } else {
      // keep exploring from here: walk at this spot (or orbit if it's an aerial view)
      if (this.camera.position.y > 6 || (prev && prev.mode === 'overview')) { this.player.mode = 'overview'; this.player.toOverview(this.openH.view.look.clone().setY(0), 40, 1.0); }
      else this.player.toWalk({ pos: this.camera.position.clone(), quat: true }, 0.6);
    }
  }
  buildRing() {
    const g = new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#2fd36f', transparent: true, opacity: 0, depthWrite: false });
    this.ringMesh = new THREE.Mesh(g, this.ringMat); this.ringMesh.position.y = 0.06; this.ringMesh.renderOrder = 6; this.ringMesh.visible = false;
    this.scene.add(this.ringMesh);
  }
  highlight(h) {
    if (!h) { this.ringMesh.visible = false; return; }
    const [x, z, r] = h.ring; this.ringMesh.position.set(x, 0.06, z); this.ringMesh.scale.setScalar(r); this.ringMesh.visible = true; this.ringT = 0;
  }

  /* ================= zone labels (overview) with 📷 ================= */
  buildZoneLabels() {
    const layer = document.getElementById('hotspot-layer');
    this.zl = Object.entries(ZONE_CENTRES).map(([z, [x, zz]]) => {
      const el = document.createElement('div'); el.className = 'zone-label';
      el.innerHTML = `<b>${z}</b> ${ZONES[z]} <button title="See it for real">📷</button>`;
      el.querySelector('button').onclick = (e) => { e.stopPropagation(); this.lightbox.openZone(z); };
      layer.appendChild(el);
      return { z, el, v: new THREE.Vector3(x, 3, zz) };
    });
  }
  updateZoneLabels() {
    const show = this.player.mode === 'overview' && !this.present.active && !this.lightbox.open;
    for (const o of this.zl) {
      if (!show) { o.el.style.display = 'none'; continue; }
      const p = o.v.clone().project(this.camera);
      if (p.z > 1) { o.el.style.display = 'none'; continue; }
      o.el.style.display = 'flex';
      o.el.style.transform = `translate(${(p.x * 0.5 + 0.5) * innerWidth}px, ${(-p.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
    }
  }

  /* ================= lightbox: real photo beside the live 3D view ================= */
  onLightboxOpen(zone) {
    document.body.classList.add('lightbox-open');
    this.player.releaseLock();
    const h = HOTSPOTS.find(x => x.zone === zone);
    if (h && !this.present.active) {
      if (!this.lbPrev) this.lbPrev = { pos: this.camera.position.clone(), quat: this.camera.quaternion.clone(), mode: this.player.mode };
      this.player.mode = 'glide';
      this.player.glide({ pos: h.view.pos.clone(), look: h.view.look.clone() }, 1.2, () => { this.player.mode = 'inspect'; });
    }
    setTimeout(() => this.onResize && this.onResize(), 30);
  }
  onLightboxClose() {
    document.body.classList.remove('lightbox-open');
    const prev = this.lbPrev; this.lbPrev = null;
    if (prev && !this.present.active && !this.cardOpen) {
      if (prev.mode === 'overview') { this.player.toOverview(); }
      else { this.player.toWalk({ pos: this.camera.position.clone(), quat: true }, 0.4); }
    } else if (this.cardOpen) this.player.mode = 'inspect';
    setTimeout(() => this.onResize && this.onResize(), 30);
  }

  /* ================= minimap ================= */
  buildMinimap() {
    this.mm = document.getElementById('minimap');
    this.mmCtx = this.mm.getContext('2d');
    this.mm.addEventListener('click', (e) => {
      const r = this.mm.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
      const x = -70 + u * 140, z = -35 + v * 70 * (200 / 180) - 0;   // map covers z −35…42 roughly
      this.closeCard(false);
      this.player.toOverview(new THREE.Vector3(x, 0, Math.min(40, z)), 50);
    });
  }
  drawPlan(g, W, H, opts = {}) {
    const sx = W / 144, sz = H / 80, X = (x) => (x + 72) * sx, Z = (z) => (z + 37) * sz;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#F6F2E7'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e3d6c0'; g.fillRect(X(-70), Z(-35), 140 * sx, 70 * sz);
    const rect = (x0, x1, z0, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * sx, (z1 - z0) * sz); };
    rect(-38, 30, -20, 24, '#e9b98f'); rect(-38, 30, -35, -22, '#a8c98c');
    rect(-70, -40, -35, 2, '#f4efe2'); rect(-58.5, -53.5, -22, -6, '#3FB6B2');
    rect(-70, -40, 5, 35, '#8fbf72'); rect(32, 70, -12, 22, '#4a4d48'); rect(58, 68, 12, 21, '#3a8fb8');
    rect(32, 70, -35, -14, '#c9b28a'); rect(-10, 12, 27, 35, '#c27b54'); rect(14, 26, 26, 34, '#8a5a3a'); rect(28, 40, 24, 34, '#5a4a40'); rect(-18, -12, 28, 34, '#b5573a');
    rect(-200, 200, 42, 56, '#7a7a78'); rect(-45, 60, 35.2, 42, '#d8c4a4');
    g.strokeStyle = '#8E4333'; g.lineWidth = Math.max(1, W / 180); g.strokeRect(X(-70), Z(-35), 140 * sx, 70 * sz);
    g.fillStyle = '#0B5D1E'; g.font = `600 ${Math.max(8, W / 26)}px "Source Sans 3"`; g.textAlign = 'center';
    if (opts.labels !== false) for (const [z, [x, zz]] of Object.entries(ZONE_CENTRES)) g.fillText(z, X(x), Z(zz) + 3);
    // hotspot dots
    g.fillStyle = '#019645';
    for (const h of HOTSPOTS) { g.beginPath(); g.arc(X(h.marker.x), Z(h.marker.z), Math.max(1.6, W / 110), 0, 7); g.fill(); }
    return { X, Z };
  }
  updateMinimap() {
    if (!this.mmBase) { const c = document.createElement('canvas'); c.width = this.mm.width; c.height = this.mm.height; this.drawPlan(c.getContext('2d'), c.width, c.height); this.mmBase = c; }
    const g = this.mmCtx, W = this.mm.width, H = this.mm.height;
    g.drawImage(this.mmBase, 0, 0);
    const X = (x) => (x + 72) * W / 144, Z = (z) => (z + 37) * H / 80;
    const p = this.camera.position, fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const a = Math.atan2(fwd.x, fwd.z);
    g.save(); g.translate(X(THREE.MathUtils.clamp(p.x, -72, 72)), Z(THREE.MathUtils.clamp(p.z, -37, 43))); g.rotate(-a + Math.PI);
    g.fillStyle = '#E3141B'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.stroke(); g.fill();
    g.restore();
  }

  /* ================= research & help panels ================= */
  buildPanels() {
    const r = document.getElementById('research');
    r.innerHTML = `<button class="close" aria-label="Close">×</button>
      <h2>Research &amp; Assumptions</h2>
      <p class="muted">How this model was built, what is known, and what is assumed.</p>
      <h3>Zone plan</h3><canvas width="720" height="400"></canvas>
      <h3>Real vs 3D gallery</h3><p class="muted">Tap a photo to see it beside the live 3D view.</p><div class="gallery"></div>
      <h3>Sources</h3><ul>${RESEARCH.sources.map(s => `<li>${s}</li>`).join('')}</ul>
      <h3>Assumptions</h3><ol>${RESEARCH.assumptions.map(s => `<li>${s}</li>`).join('')}</ol>
      <h3>Estimated numbers (marked approx. or *)</h3><ul>${RESEARCH.estimates.map(s => `<li>${s}</li>`).join('')}</ul>
      <h3>Deliberate differences from the brief</h3><ul>${RESEARCH.deviations.map(s => `<li>${s}</li>`).join('')}</ul>
      <p class="muted">Facts in the info cards come from the nursery's website, Google reviews, Instagram and YouTube. Anything imagined (people, the café furniture, exact layouts) is visual only.</p>`;
    r.querySelector('.close').onclick = () => this.togglePanel('research');
    this.drawPlan(r.querySelector('canvas').getContext('2d'), 720, 400);
    const h = document.getElementById('help');
    h.innerHTML = `<button class="close" aria-label="Close">×</button><h2>Controls</h2>
      <h3>Keyboard &amp; mouse</h3><table>
      <tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> / arrows</td><td>Walk</td></tr>
      <tr><td><kbd>Shift</kbd></td><td>Sprint</td></tr><tr><td>Click the view</td><td>Look around (mouse)</td></tr>
      <tr><td><kbd>Esc</kbd></td><td>Release the mouse / leave Present</td></tr><tr><td><kbd>E</kbd></td><td>Open the leaf marker you are looking at</td></tr>
      <tr><td><kbd>N</kbd></td><td>Day / night</td></tr><tr><td><kbd>O</kbd></td><td>Overview</td></tr><tr><td><kbd>H</kbd></td><td>Hide the interface</td></tr>
      <tr><td><kbd>P</kbd></td><td>Start Present mode</td></tr></table>
      <h3>Present mode</h3><table><tr><td><kbd>Space</kbd></td><td>Pause / play</td></tr><tr><td><kbd>←</kbd> <kbd>→</kbd></td><td>Previous / next stop</td></tr><tr><td><kbd>Esc</kbd></td><td>Back to Explore at the current spot</td></tr></table>
      <h3>Touch</h3><table><tr><td>Left thumb</td><td>Joystick to walk</td></tr><tr><td>Drag on the right</td><td>Look around</td></tr><tr><td>Tap a leaf marker</td><td>Glide there and read about it</td></tr><tr><td>Pinch / drag (Overview)</td><td>Zoom / orbit</td></tr></table>`;
    h.querySelector('.close').onclick = () => this.togglePanel('help');
  }
  togglePanel(id) {
    const el = document.getElementById(id), open = el.classList.contains('hidden');
    ['research', 'help'].forEach(x => document.getElementById(x).classList.add('hidden'));
    if (open) {
      el.classList.remove('hidden'); this.player.releaseLock();
      if (id === 'research') buildGallery(el.querySelector('.gallery'), (zone, pid) => { this.lightbox.openZone(zone, pid); });
    }
    this.buttons[id] && this.buttons[id].classList.toggle('on', open);
  }

  /* ================= touch controls ================= */
  buildTouch() {
    const joy = document.getElementById('joystick'); joy.classList.remove('hidden');
    const knob = joy.querySelector('.knob');
    let jid = null, cx = 0, cy = 0;
    joy.addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; jid = t.identifier; const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) if (t.identifier === jid) {
        let dx = t.clientX - cx, dy = t.clientY - cy; const L = Math.hypot(dx, dy), m = 50; if (L > m) { dx *= m / L; dy *= m / L; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`; this.player.move.x = dx / m; this.player.move.y = -dy / m;
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === jid) { jid = null; knob.style.transform = ''; this.player.move.x = this.player.move.y = 0; } };
    joy.addEventListener('touchend', end); joy.addEventListener('touchcancel', end);
    const cv = this.renderer.domElement; let lid = null, lx = 0, ly = 0;
    cv.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) if (t.clientX > innerWidth * 0.35 && lid === null && this.player.mode === 'walk') { lid = t.identifier; lx = t.clientX; ly = t.clientY; } }, { passive: true });
    cv.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) if (t.identifier === lid) { this.player.look(t.clientX - lx, t.clientY - ly); lx = t.clientX; ly = t.clientY; } }, { passive: true });
    cv.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === lid) lid = null; });
  }

  /* ================= input ================= */
  onKey(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (this.present.active || this.lightbox.open) return;
    if (e.code === 'KeyH') document.body.classList.toggle('ui-hidden');
    if (e.code === 'KeyN') { this.env.toggleNight(); this.syncNight(); }
    if (e.code === 'KeyO') { this.closeCard(false); this.player.toOverview(); }
    if (e.code === 'KeyP') this.startPresent();
    if (this.talk && this.talk.talking && ['KeyE', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); this.talk.next(); return; }
    if (this.talk && this.talk.talking && e.code === 'Escape') { this.talk.close(); return; }
    if (e.code === 'KeyE' && this.talk && this.talk.near) { this.talk.open(this.talk.near); return; }
    if (e.code === 'KeyE' && this.lookTarget) this.openHotspot(this.lookTarget);
    if (e.code === 'Escape' && this.cardOpen) this.closeCard(false);
  }
  /** Click on the scene: directly clickable objects (via proxy boxes), otherwise grab the mouse for looking. */
  onCanvasClick(e) {
    if (this.present.active || this.lightbox.open) return;
    if (this.talk && this.talk.talking && this.player.locked) { this.talk.next(); return; }
    const ndc = this.player.locked ? new THREE.Vector2(0, 0) : new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const proxies = [
      ['billing', focusTargets.billing], ['pots', focusTargets.urn], ['greenhouse', focusTargets.alocasia], ['aquarium', focusTargets.tank], ['shade', focusTargets.shade],
      ['shevanti', { center: new THREE.Vector3(9.7, 0.4, 21.5), size: 4.5 }], ['entrance', { center: new THREE.Vector3(-5.6, 1.9, 35.3), size: 3 }],
      ['potting', { center: new THREE.Vector3(57, 1.2, -31), size: 5 }], ['shade', { center: new THREE.Vector3(42.5, 2.45, 0), size: 2.5 }],
    ];
    let hit = null, best = 1e9;
    for (const [id, f] of proxies) {
      if (!f) continue;
      const b = new THREE.Box3().setFromCenterAndSize(f.center, new THREE.Vector3(f.size, f.size * 0.6, f.size));
      const p = this.raycaster.ray.intersectBox(b, new THREE.Vector3());
      if (p) { const d = p.distanceTo(this.camera.position); if (d < best && d < 30) { best = d; hit = id; } }
    }
    if (hit && (this.player.locked || this.player.mode !== 'walk' || this.isTouch || true)) {
      const h = HOTSPOTS.find(x => x.id === hit);
      if (h && (this.player.mode !== 'walk' || this.player.locked || best < 12)) { this.openHotspot(h); return; }
    }
    if (this.player.mode === 'walk' && !this.player.locked) this.player.requestLock();
  }

  /* ================= lifecycle ================= */
  start(present = false) {
    this.root.classList.remove('hidden');
    if (present) { this.startPresent(true); return; }
    this.toast(this.isTouch ? 'Left thumb to walk · drag right side to look · tap a leaf marker to learn more' : 'Click to look around · WASD to walk · Click a leaf marker to learn more', 6500);
  }
  toWalk() { this.closeCard(false); if (this.player.mode !== 'walk') this.player.toWalk(); }
  toast(msg, ms = 3000) {
    const t = this.toastEl; t.textContent = msg; t.classList.remove('hidden', 'fade');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.add('fade'), ms);
  }
  onLock(l) { document.getElementById('crosshair').style.opacity = l ? 1 : 0.35; }
  onMode(m) {
    for (const k of ['walk', 'overview']) this.buttons[k] && this.buttons[k].classList.toggle('on', k === m);
    document.getElementById('crosshair').classList.toggle('hidden', m !== 'walk');
    if (this.modeSwitch && !(this.present && this.present.active)) { this.modeSwitch.querySelector('.ms-explore').classList.add('on'); this.modeSwitch.querySelector('.ms-present').classList.remove('on'); }
  }
  onStep(surface, sprint) { this.audio && this.audio.step(surface, sprint); }
  update(dt, t) {
    this.updateHotspots(t);
    this.updateZoneLabels();
    if (!this._mmT || t - this._mmT > 0.1) { this.updateMinimap(); this._mmT = t; }
    if (this.ringMesh.visible) { this.ringT += dt; this.ringMat.opacity = 0.35 + 0.3 * Math.sin(this.ringT * 4); }
  }
}
