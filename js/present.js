// Presentation mode: a cinematic auto-tour along the customer journey. Smooth Catmull-Rom flights with gentle
// banking between stops, a slow drift at every stop, captions with a real-photo thumbnail and a timer ring.
import * as THREE from 'three';
import { STOPS } from './content.js';
import { loadPhotos, firstPhoto } from './photos.js';
import { easeInOut, clamp } from './util.js';
import { bedLOD } from './beds.js';
import { LODPlants } from './flora.js';

const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export class Presentation {
  constructor({ camera, player, env, ui, audio }) {
    Object.assign(this, { camera, player, env, ui, audio });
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
      <div class="pc-text"><span class="chip pc-step"></span><h2 class="pc-title"></h2><p class="pc-l1"></p><p class="pc-l2"></p></div>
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
    const pts = d < 6 ? [p0, p1] : [p0, a, mid, b, p1];
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    this.lookFrom = l0.clone(); this.lookTo = s.look.clone();
    this.dur = clamp(2.8 + d / 30, 3, 5);
    this.t = 0; this.state = 'fly'; this.prevHeading = null; this.roll = 0;
    bedLOD.forceLo = true; LODPlants.forceLo = true;              // lighter plants while flying
    if (!s.night && this.env.isNight) this.env.setNight(0);
    this.bar.querySelector('.pb-count').textContent = `${k + 1} / ${STOPS.length}`;
  }

  arrive() {
    const s = STOPS[this.i];
    this.state = 'hold'; this.holdT = 0; this.driftT = 0;
    bedLOD.forceLo = false; LODPlants.forceLo = false;
    if (s.night) this.env.setNight(1);
    // caption card
    this.card.querySelector('.pc-step').textContent = `Stop ${this.i + 1} of ${STOPS.length}`;
    this.card.querySelector('.pc-title').textContent = s.title;
    this.card.querySelector('.pc-l1').textContent = s.lines[0] || '';
    this.card.querySelector('.pc-l2').textContent = s.lines[1] || '';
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
      const look = this.lookFrom.clone().lerp(this.lookTo, easeInOut(Math.min(1, this.t * 1.15)));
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
