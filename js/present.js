// Presentation mode: a cinematic auto-tour along the customer journey. Smooth Catmull-Rom flights with gentle
// banking between stops, a slow drift at every stop, captions with a real-photo thumbnail and a timer ring.
import * as THREE from 'three';
import { STOPS } from './content.js';
import { loadPhotos, firstPhoto } from './photos.js';
import { easeInOut, clamp } from './util.js';
import { bedLOD } from './beds.js';
import { LODPlants } from './flora.js';

const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const md = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const ICON = {
  shevanti: '<circle cx="12" cy="12" r="7" fill="#e8be34"/><circle cx="12" cy="12" r="3" fill="#c99a1a"/>',
  marigold: '<circle cx="12" cy="12" r="7.5" fill="#e8872e"/><circle cx="12" cy="12" r="4" fill="#f0a03c"/>',
  pothos: '<path d="M12 20C5 14 5 7 12 5c7 2 7 9 0 15z" fill="#a8cc3a"/><path d="M12 6v13" stroke="#e8f0a0" stroke-width="1.2"/>',
  areca: '<path d="M12 21V10M12 10C8 8 5 9 3 12M12 10c4-2 7-1 9 2M12 10c-2-3-2-6 0-8M12 10c2-3 5-4 7-3M12 10c-2-3-5-4-7-3" stroke="#4f8a36" stroke-width="2" fill="none" stroke-linecap="round"/>',
  tulsi: '<path d="M12 21V6" stroke="#4f7a32" stroke-width="1.6"/><ellipse cx="8.5" cy="10" rx="3" ry="1.8" fill="#5f9a3a"/><ellipse cx="15.5" cy="13" rx="3" ry="1.8" fill="#5f9a3a"/><ellipse cx="8.5" cy="16" rx="3" ry="1.8" fill="#5f9a3a"/><path d="M12 6l-1.5-3h3z" fill="#8a4a8a"/>',
  rose: '<circle cx="12" cy="10" r="6" fill="#d8344a"/><path d="M9 10c1-3 5-3 6 0-2 2-4 2-6 0z" fill="#b8243a"/><path d="M12 16v6" stroke="#3f7a32" stroke-width="1.6"/>',
  poinsettia: '<g fill="#c8202e">' + [0, 72, 144, 216, 288].map(a => `<ellipse cx="12" cy="6.5" rx="2.6" ry="5.5" transform="rotate(${a} 12 12)"/>`).join('') + '</g><circle cx="12" cy="12" r="1.8" fill="#e8c840"/>',
  succulent: [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="12" cy="7" rx="2.6" ry="5" fill="#8fb88a" transform="rotate(${a} 12 12)"/>`).join('') + '<circle cx="12" cy="12" r="2.5" fill="#a9c99a"/>',
  agla: '<path d="M12 21C6 15 6 7 12 3c6 4 6 12 0 18z" fill="#3c6a3a"/><path d="M12 19C9 14 9 8 12 5c3 3 3 9 0 14z" fill="#d06a7e"/>',
};
/** Big stat / counters / icon list / logo for a slide. */
function extraHTML(s) {
  const num = (c) => c.text ? `<span class="pc-num">${md(c.text)}</span>` :
    `<span class="pc-num">${c.prefix || ''}<span data-count="${c.value}" data-dec="${c.decimals || 0}" data-plain="${c.plain ? 1 : 0}">0</span>${c.suffix || ''}${c.approx ? '<sup>*</sup>' : ''}</span>`;
  let h = '';
  if (s.stat) h += `<div class="pc-stat">${num(s.stat)}<span class="pc-lab">${md(s.stat.label)}${s.stat.approx ? ' (approx.)' : ''}</span></div>`;
  if (s.counters) h += `<div class="pc-counters">${s.counters.map(c => `<div>${num(c)}<span class="pc-lab">${md(c.label)}${c.approx ? ' (approx.)' : ''}</span></div>`).join('')}</div>`;
  if (s.list) h += `<ol class="pc-list">${s.list.map(([ic, name, sub]) => `<li><svg viewBox="0 0 24 24">${ICON[ic] || ''}</svg><span>${md(name)}<small>${sub}</small></span></li>`).join('')}</ol>`;
  if (s.note) h += `<p class="pc-note">${md(s.note)}</p>`;
  if (s.logo) h += `<img class="pc-logo" src="./assets/logo.jpg" alt="Papaya's Nursery logo">`;
  return h;
}

export class Presentation {
  constructor({ camera, player, env, ui, audio, scene }) {
    Object.assign(this, { camera, player, env, ui, audio, scene });
    this.buildJourney();
    this.active = false; this.paused = false; this.i = 0; this.hold = 12; this.state = 'idle';
    this.buildDOM();
    addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.code === 'Space') { e.preventDefault(); this.togglePause(); }
      else if (e.code === 'ArrowRight') { e.preventDefault(); this.next(); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); this.prev(); }
      else if (e.code === 'Escape') { e.preventDefault(); this.exit(); }
    }, true);
  }

  /** The visitor route drawn on the ground for the customer-journey slide, revealed progressively. */
  buildJourney() {
    const P = [[6.4, 39.6], [1, 36.5], [1, 30], [12, 26.4], [17.2, 25.6], [1.5, 24.6], [1.5, 7.2], [16.6, 7.2], [16.6, 18.75], [21, 18.75], [27, 18.9], [27, 24.2], [21.5, 26.2], [23.4, 27.9], [18, 26.8], [6, 27.4], [2, 30], [2, 36.5], [9.5, 39.8]].map(([x, z]) => new THREE.Vector3(x, 0.35, z));
    const curve = new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0.2);
    const pts = curve.getSpacedPoints(400), pos = [], uv = [], idx = [];
    let acc = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const d = b.clone().sub(a).setY(0).normalize(), n = new THREE.Vector3(-d.z, 0, d.x).multiplyScalar(1.1);
      if (i) acc += p.distanceTo(pts[i - 1]);
      pos.push(p.x + n.x, p.y, p.z + n.z, p.x - n.x, p.y, p.z - n.z); uv.push(acc, 0, acc, 1);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    });
    this.journeyLen = acc;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.jU = { uReveal: { value: 0 }, uTime: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.jU,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uReveal; uniform float uTime; varying vec2 vUv;
        void main(){ if (vUv.x > uReveal) discard; float edge = smoothstep(0.0,0.25,vUv.y)*smoothstep(1.0,0.75,vUv.y);
          float head = smoothstep(uReveal - 6.0, uReveal, vUv.x); float pulse = 0.75 + 0.25*sin(vUv.x*0.6 - uTime*6.0);
          gl_FragColor = vec4(mix(vec3(0.0,0.59,0.27), vec3(0.75,1.0,0.8), head*0.7), edge * (0.65 + 0.35*pulse)); }` });
    this.journey = new THREE.Mesh(g, m); this.journey.visible = false; this.journey.renderOrder = 7; this.journey.frustumCulled = false;
    this.scene.add(this.journey);
    // step pins along the route: [label, x, z, fraction of the route]
    const steps = [['Arrive', 6.4, 39.6, 0.0], ['Browse the beds', 1.5, 12, 0.3], ['Ask staff', 21, 18.75, 0.55], ['Bill', 23.4, 27.9, 0.72], ['Leave with plants', 9.5, 39.8, 0.98]];
    this.pins = steps.map(([label, x, z, f], i) => {
      const el = document.createElement('div'); el.className = 'journey-pin hidden'; el.innerHTML = `<b>${i + 1}</b> ${label}`;
      document.getElementById('ui').appendChild(el);
      return { el, v: new THREE.Vector3(x, 1.5, z), f };
    });
  }
  updateJourney(dt) {
    this.journeyT += dt;
    const f = clamp(this.journeyT / Math.max(4, (this.hold || 12) * 0.75), 0, 1);
    this.jU.uReveal.value = f * this.journeyLen + 0.01; this.jU.uTime.value += dt;
    const r = this.ui.renderer.domElement.getBoundingClientRect();
    for (const p of this.pins) {
      const v = p.v.clone().project(this.camera);
      p.el.classList.toggle('on', f >= p.f);
      p.el.style.transform = `translate(${r.left + (v.x * 0.5 + 0.5) * r.width}px, ${r.top + (-v.y * 0.5 + 0.5) * r.height}px) translate(-50%, -120%)`;
    }
  }
  buildDOM() {
    const ui = document.getElementById('ui');
    this.bar = document.createElement('div'); this.bar.className = 'pres-bar hidden';
    this.bar.innerHTML = `
      <button class="pb-prev" title="Previous (←)">⏮</button>
      <button class="pb-play" title="Play / pause (Space)">❚❚</button>
      <button class="pb-next" title="Next (→)">⏭</button>
      <span class="pb-count">1 / ${STOPS.length}</span>
      <label class="pb-hold">Hold <select><option value="10">10 s</option><option value="12" selected>12 s</option><option value="15">15 s</option><option value="0">Manual</option></select></label>
      <button class="pb-sound" title="Ambient sound">♪ Sound</button>
      <button class="pb-exit" title="Back to Explore (Esc)">✕ Explore</button>`;
    ui.appendChild(this.bar);
    this.progress = document.createElement('div'); this.progress.className = 'pres-progress hidden'; this.progress.innerHTML = '<i></i>';
    ui.appendChild(this.progress);
    this.card = document.createElement('aside'); this.card.className = 'pres-card hidden';
    this.card.innerHTML = `
      <div class="pc-text"><span class="chip pc-step"></span><h2 class="pc-title"></h2><div class="pc-lines"></div><div class="pc-extra"></div></div>
      <div class="pc-photo"><img alt=""><small>Real photo</small></div>
      <svg class="pc-ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="bg"/><circle cx="20" cy="20" r="16" class="fg"/></svg>`;
    ui.appendChild(this.card);
    this.ring = this.card.querySelector('.fg');
    this.bar.querySelector('.pb-prev').onclick = () => this.prev();
    this.bar.querySelector('.pb-next').onclick = () => this.next();
    this.bar.querySelector('.pb-play').onclick = () => this.togglePause();
    this.bar.querySelector('.pb-exit').onclick = () => this.exit();
    this.bar.querySelector('select').onchange = (e) => { this.hold = +e.target.value; };
    this.bar.querySelector('.pb-sound').onclick = () => { this.audio && this.audio.toggle(); this.syncSound(); };
    this.card.querySelector('.pc-photo').onclick = () => { const s = STOPS[this.i]; this.ui.lightbox.openZone(s.zone); if (!this.paused) this.togglePause(); };
  }
  syncSound() { this.bar.querySelector('.pb-sound').classList.toggle('on', !!(this.audio && this.audio.enabled)); }

  start(fromLoader = false) {
    this.active = true; this.paused = false; this.i = 0;
    document.body.classList.add('presenting');
    this.bar.classList.remove('hidden'); this.progress.classList.remove('hidden');
    this.player.releaseLock(); this.player.tween = null; this.player.orbit.enabled = false;
    this.player.mode = 'present';
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* ignore */ }
    loadPhotos();
    this.env.setNight(0);
    if (fromLoader) { this.camera.position.set(150, 115, 160); this.camera.lookAt(-5, 0, -2); }
    this.syncSound();
    this.flyTo(0);
  }
  exit() {
    if (!this.active) return;
    this.active = false; this.state = 'idle';
    document.body.classList.remove('presenting');
    this.bar.classList.add('hidden'); this.card.classList.add('hidden'); this.progress.classList.add('hidden');
    bedLOD.forceLo = false; LODPlants.forceLo = false;
    this.journey.visible = false; this.pins.forEach(p => p.el.classList.add('hidden'));
    this.camera.up.set(0, 1, 0);
    if (this.camera.position.y > 12) { this.player.mode = 'walk'; this.player.toOverview(null, null, 1.2); }
    else { this.player.adoptCamera(); this.player.mode = 'walk'; this.ui.onMode('walk'); }
  }
  togglePause() {
    this.paused = !this.paused;
    this.bar.querySelector('.pb-play').textContent = this.paused ? '▶' : '❚❚';
  }
  next() { if (this.i < STOPS.length - 1) this.flyTo(this.i + 1); }
  prev() { if (this.i > 0) this.flyTo(this.i - 1); }

  /** Build a flight from the current camera to stop k. */
  flyTo(k) {
    this.i = k;
    const s = STOPS[k];
    this.card.classList.add('hidden');
    const p0 = this.camera.position.clone(), p1 = s.pos.clone();
    const l0 = this.currentLook || new THREE.Vector3().copy(this.camera.position).add(new THREE.Vector3(0, 0, -10).applyQuaternion(this.camera.quaternion));
    const d = p0.distanceTo(p1);
    // arc over walls and roofs: lift the middle of the flight, more for longer flights
    const lift = Math.max(p0.y, p1.y) + clamp(d * 0.18, 2, 30);
    const mid = p0.clone().lerp(p1, 0.5); mid.y = Math.max(mid.y, lift);
    const a = p0.clone().lerp(mid, 0.4); a.y = THREE.MathUtils.lerp(p0.y, lift, 0.75);
    const b = p1.clone().lerp(mid, 0.4); b.y = THREE.MathUtils.lerp(p1.y, lift, 0.75);
    let pts = d < 6 ? [p0, p1] : [p0, a, mid, b, p1];
    if (s.via) pts = [p0, ...s.via.map(v => v.clone()), p1];          // e.g. down to the lay-by and in through the gate
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    this.via = !!s.via;
    this.lookFrom = l0.clone(); this.lookTo = s.look.clone();
    this.dur = s.via ? 9 : clamp(2.8 + d / 30, 3, 5);
    this.t = 0; this.state = 'fly'; this.prevHeading = null; this.roll = 0;
    bedLOD.forceLo = true; LODPlants.forceLo = true;              // lighter plants while flying
    this.journey.visible = false; this.pins.forEach(p => p.el.classList.add('hidden'));
    if (!s.night && this.env.isNight) this.env.setNight(0);
    this.bar.querySelector('.pb-count').textContent = `${k + 1} / ${STOPS.length}`;
  }

  arrive() {
    const s = STOPS[this.i];
    this.state = 'hold'; this.holdT = 0; this.driftT = 0;
    bedLOD.forceLo = false; LODPlants.forceLo = false;
    if (s.night) this.env.setNight(1);
    // caption card
    this.card.querySelector('.pc-step').textContent = `${this.i + 1} / ${STOPS.length}`;
    this.card.querySelector('.pc-title').textContent = s.title;
    this.card.querySelector('.pc-lines').innerHTML = s.lines.map(l => `<p>${md(l)}</p>`).join('');
    this.card.querySelector('.pc-extra').innerHTML = extraHTML(s);
    this.card.classList.toggle('wide', !!(s.counters || s.list));
    this.countUps = [...this.card.querySelectorAll('[data-count]')].map(el => ({ el, to: +el.dataset.count, dec: +(el.dataset.dec || 0), plain: el.dataset.plain === '1', t: 0 }));
    if (s.season && this.ui.seasons && this.ui.seasons.id !== s.season) this.ui.seasons.set(s.season);
    this.journey.visible = !!s.journey; this.journeyT = 0;
    this.pins.forEach(p => p.el.classList.toggle('hidden', !s.journey));
    const src = firstPhoto(s.zone);
    const ph = this.card.querySelector('.pc-photo');
    if (src) { ph.classList.remove('hidden'); ph.querySelector('img').src = src; } else ph.classList.add('hidden');
    this.card.classList.remove('hidden');
    this.card.classList.remove('fadein'); void this.card.offsetWidth; this.card.classList.add('fadein');
  }

  update(dt) {
    if (!this.active) return;
    const s = STOPS[this.i];
    if (this.state === 'fly') {
      if (!this.paused) this.t = Math.min(1, this.t + dt / this.dur);
      const k = ease(this.t);
      const p = this.curve.getPointAt(k);
      let look = this.lookFrom.clone().lerp(this.lookTo, easeInOut(Math.min(1, this.t * 1.15)));
      if (this.via) {                      // look along the path while flying through, then settle on the subject
        const ahead = this.curve.getPointAt(Math.min(1, k + 0.06)); ahead.y -= 0.3;
        const w = THREE.MathUtils.smoothstep(k, 0.0, 0.12) * (1 - THREE.MathUtils.smoothstep(k, 0.72, 0.98));
        look = look.lerp(ahead, w);
      }
      this.camera.position.copy(p);
      // gentle banking from the change of heading
      const tan = this.curve.getTangentAt(Math.min(0.999, k));
      const heading = Math.atan2(tan.x, tan.z);
      if (this.prevHeading !== null && dt > 0) {
        let dh = heading - this.prevHeading; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
        this.roll = THREE.MathUtils.lerp(this.roll, clamp(-dh / dt * 0.05, -0.12, 0.12), Math.min(1, dt * 3));
      }
      this.prevHeading = heading;
      this.roll *= (1 - Math.max(0, k - 0.85) * 4 * dt * 10);       // level out at the end
      this.camera.up.set(Math.sin(this.roll), Math.cos(this.roll), 0);
      this.camera.lookAt(look); this.currentLook = look;
      this.camera.up.set(0, 1, 0);
      if (this.t >= 1) { this.roll = 0; this.arrive(); }
    } else if (this.state === 'hold') {
      if (!this.paused) { this.holdT += dt; this.driftT += dt; }
      // slow drift so the frame never freezes
      const u = this.driftT * 0.06;
      const pos = s.pos.clone(), look = s.look.clone();
      if (s.drift === 'orbit') { const off = pos.clone().sub(look); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(u) * 0.22); pos.copy(look).add(off); }
      else if (s.drift === 'dolly') { pos.lerp(look, 0.12 * Math.sin(Math.min(u * 1.2, Math.PI / 2))); }
      else { const off = look.clone().sub(pos); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(u) * 0.12); look.copy(pos).add(off); }
      this.camera.position.lerp(pos, Math.min(1, dt * 2));
      this.currentLook = (this.currentLook || look).lerp(look, Math.min(1, dt * 2));
      this.camera.lookAt(this.currentLook);
      // count-up numbers
      if (this.countUps) for (const c of this.countUps) {
        c.t = Math.min(1, c.t + dt / 1.4); const k = 1 - Math.pow(1 - c.t, 3), v = c.to * k;
        c.el.textContent = c.plain ? Math.round(v).toString() : v.toLocaleString('en-IN', { minimumFractionDigits: c.dec, maximumFractionDigits: c.dec });
      }
      if (s.journey) this.updateJourney(dt);
      // timer ring
      const frac = this.hold ? clamp(this.holdT / this.hold, 0, 1) : 0;
      this.ring.style.strokeDashoffset = String(100.5 * (1 - frac));
      this.card.classList.toggle('manual', !this.hold);
      if (this.hold && this.holdT >= this.hold && !this.paused) {
        if (this.i < STOPS.length - 1) this.flyTo(this.i + 1); else { this.paused = true; this.bar.querySelector('.pb-play').textContent = '▶'; }
      }
    }
    const overall = (this.i + (this.state === 'fly' ? this.t * 0.3 : 0.3 + 0.7 * (this.hold ? clamp(this.holdT / this.hold, 0, 1) : 0))) / STOPS.length;
    this.progress.firstChild.style.width = (overall * 100).toFixed(2) + '%';
  }
}
