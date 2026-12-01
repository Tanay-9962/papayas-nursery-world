// Talking to people: a floating "💬 Talk" prompt over whoever is near, then a speech bubble with a
// typewriter effect, 2–4 lines, Next to continue. The person stops, turns to face you, then goes back to work.
import * as THREE from 'three';
import { DIALOGUE } from './dialogue.js';

const md = (s) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

export class Talk {
  constructor(crowd, ui) {
    this.crowd = crowd; this.ui = ui; this.active = null; this.near = null;
    const root = document.getElementById('ui');
    this.prompt = document.createElement('button'); this.prompt.className = 'talk-prompt hidden';
    this.prompt.innerHTML = '💬 Talk <kbd>E</kbd>';
    this.prompt.onclick = (e) => { e.stopPropagation(); if (this.near) this.open(this.near); };
    root.appendChild(this.prompt);
    const b = this.bubble = document.createElement('aside'); b.className = 'talk-bubble hidden';
    b.innerHTML = `<div class="tb-head"><b class="tb-name"></b><span class="tb-role"></span><button class="tb-close" aria-label="Close">×</button></div>
      <p class="tb-text"></p><div class="tb-foot"><span class="tb-count"></span><button class="tb-next">Next ▸</button></div>`;
    root.appendChild(b);
    b.querySelector('.tb-next').onclick = (e) => { e.stopPropagation(); this.next(); };
    b.querySelector('.tb-close').onclick = (e) => { e.stopPropagation(); this.close(); };
  }
  get talking() { return !!this.active; }

  open(p) {
    const d = DIALOGUE[p.id]; if (!d) return;
    this.active = { p, d, line: 0 };
    p.talking = true; p.talkTo = this.ui.camera.position.clone();
    this.bubble.querySelector('.tb-name').textContent = d.name;
    this.bubble.querySelector('.tb-role').textContent = d.role;
    this.bubble.classList.remove('hidden');
    this.prompt.classList.add('hidden');
    this.showLine();
  }
  showLine() {
    const { d, line } = this.active;
    const html = md(d.lines[line]);
    this.full = html; this.shown = 0; this.typing = true;
    // count visible characters only (tags are revealed whole)
    this.tokens = html.match(/<[^>]+>|&[a-z]+;|[^<&]/g) || [];
    this.bubble.querySelector('.tb-count').textContent = `${line + 1} / ${d.lines.length}`;
    this.bubble.querySelector('.tb-next').textContent = line < d.lines.length - 1 ? 'Next ▸' : 'Bye 👋';
  }
  next() {
    if (!this.active) return;
    if (this.typing) { this.shown = this.tokens.length; return; }        // first press completes the line
    if (this.active.line < this.active.d.lines.length - 1) { this.active.line++; this.showLine(); }
    else this.close();
  }
  close() {
    if (!this.active) return;
    this.active.p.talking = false;
    this.active = null;
    this.bubble.classList.add('hidden');
  }

  /** Each frame: find who is near, place the prompt over their head, type out the current line. */
  update(dt, mode, blocked) {
    const cam = this.ui.camera;
    if (this.active) {
      const p = this.active.p;
      if (cam.position.distanceTo(new THREE.Vector3(p.pos.x, 1.6, p.pos.z)) > 5 || mode !== 'walk' && mode !== 'inspect') this.close();
      else {
        if (this.typing) {
          this.shown = Math.min(this.tokens.length, this.shown + dt * 45);
          let n = 0, out = '';
          for (const t of this.tokens) { if (n >= Math.floor(this.shown)) break; out += t; if (t[0] !== '<') n++; }
          // keep any open <b> balanced
          if ((out.match(/<b>/g) || []).length > (out.match(/<\/b>/g) || []).length) out += '</b>';
          this.bubble.querySelector('.tb-text').innerHTML = out;
          if (n >= this.tokens.filter(t => t[0] !== '<').length) { this.typing = false; this.bubble.querySelector('.tb-text').innerHTML = this.full; }
        }
        this.place(this.bubble, p, 2.15, true);
      }
      return;
    }
    this.near = null;
    if (mode === 'walk' && !blocked) {
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion); fwd.y = 0; fwd.normalize();
      let best = 1e9;
      for (const p of this.crowd.people) {
        if (!DIALOGUE[p.id]) continue;
        const dx = p.pos.x - cam.position.x, dz = p.pos.z - cam.position.z, d = Math.hypot(dx, dz);
        if (d > 2.8) continue;
        const facing = (dx * fwd.x + dz * fwd.z) / Math.max(d, 0.01);
        if (facing < 0.35) continue;
        if (d < best) { best = d; this.near = p; }
      }
    }
    if (this.near) { this.prompt.classList.remove('hidden'); this.place(this.prompt, this.near, 2.0 * this.near.scale, false); }
    else this.prompt.classList.add('hidden');
  }
  /** Project a DOM element above a person's head (bubble docks to the bottom on narrow screens). */
  place(el, p, h, bubble) {
    if (bubble && innerWidth < 720) { el.style.transform = ''; el.classList.add('docked'); return; }
    el.classList.remove('docked');
    const v = new THREE.Vector3(p.pos.x, h, p.pos.z).project(this.ui.camera);
    if (v.z > 1) { el.style.opacity = 0; return; }
    el.style.opacity = 1;
    const r = this.ui.renderer.domElement.getBoundingClientRect();
    let x = r.left + (v.x * 0.5 + 0.5) * r.width, y = r.top + (-v.y * 0.5 + 0.5) * r.height;
    const w = el.offsetWidth || 300, hgt = el.offsetHeight || 120;
    x = Math.max(8 + w / 2, Math.min(innerWidth - 8 - w / 2, x));
    y = Math.max(8 + hgt, Math.min(innerHeight - 90, y));
    el.style.transform = `translate(${x - w / 2}px, ${y - hgt}px)`;
  }
}
