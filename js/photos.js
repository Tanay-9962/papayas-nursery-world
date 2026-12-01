// "See it for real": a lightbox showing the zone's real photos beside the live 3D view.
// photos.json and the images load only when the lightbox is first opened.
const BASE = './assets/photos/';
let cache = null, loading = null;

export async function loadPhotos() {
  if (cache) return cache;
  if (!loading) loading = fetch(BASE + 'photos.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(list => (cache = Array.isArray(list) ? list.filter(p => p && p.file) : []))
    .catch(() => (cache = []));
  return loading;
}
export function photosFor(zone) { return (cache || []).filter(p => p.zone === zone); }

const ZONE_NAMES = { Z0: 'Roadside lay-by', Z1: 'Entrance', Z2: 'Shop hut & pots', Z3: 'Bed field', Z4: 'Shade houses & aquarium', Z5: 'Greenhouse', Z6: 'Trees & palms', Z7: 'Potting yard' };

export class Lightbox {
  constructor({ onOpen, onClose } = {}) {
    this.onOpen = onOpen; this.onClose = onClose;
    const el = this.el = document.createElement('div');
    el.className = 'lightbox hidden';
    el.innerHTML = `
      <div class="lb-panel">
        <div class="lb-head"><span class="chip lb-zone"></span><span class="lb-count"></span><button class="lb-close" aria-label="Close">×</button></div>
        <div class="lb-stage">
          <button class="lb-arrow lb-prev" aria-label="Previous photo">‹</button>
          <figure><img alt=""><div class="lb-spin"></div></figure>
          <button class="lb-arrow lb-next" aria-label="Next photo">›</button>
        </div>
        <h3 class="lb-subject"></h3>
        <p class="lb-caption"></p>
        <p class="lb-source"></p>
        <div class="lb-thumbs"></div>
        <p class="lb-note">Real photo (left) · the live 3D model (right). Use ← → to flip.</p>
      </div>
      <div class="lb-3d-label">3D model</div>`;
    document.getElementById('ui').appendChild(el);
    this.img = el.querySelector('img');
    el.querySelector('.lb-close').onclick = () => this.close();
    el.querySelector('.lb-prev').onclick = () => this.show(this.i - 1);
    el.querySelector('.lb-next').onclick = () => this.show(this.i + 1);
    this.img.onload = () => el.classList.remove('loading');
    this.img.onerror = () => { el.classList.remove('loading'); };
    addEventListener('keydown', (e) => {
      if (el.classList.contains('hidden')) return;
      if (e.code === 'ArrowLeft') { this.show(this.i - 1); e.stopPropagation(); }
      if (e.code === 'ArrowRight') { this.show(this.i + 1); e.stopPropagation(); }
      if (e.code === 'Escape') this.close();
    }, true);
  }
  get open() { return !this.el.classList.contains('hidden'); }
  async openZone(zone, startId = null) {
    this.el.classList.remove('hidden'); this.el.classList.add('loading');
    this.el.querySelector('.lb-zone').textContent = `${zone} · ${ZONE_NAMES[zone] || ''}`;
    await loadPhotos();
    this.list = photosFor(zone);
    const thumbs = this.el.querySelector('.lb-thumbs'); thumbs.innerHTML = '';
    if (!this.list.length) {
      this.el.classList.remove('loading'); this.img.removeAttribute('src');
      this.el.querySelector('.lb-subject').textContent = 'Photos coming soon';
      this.el.querySelector('.lb-caption').textContent = 'The real-photo pack for this zone has not been added yet.';
      this.el.querySelector('.lb-source').textContent = ''; this.el.querySelector('.lb-count').textContent = '';
      this.onOpen && this.onOpen(zone);
      return;
    }
    this.list.forEach((p, k) => { const b = document.createElement('button'); b.style.backgroundImage = `url("${BASE + p.file}")`; b.title = p.subject; b.onclick = () => this.show(k); thumbs.appendChild(b); });
    const i = startId ? Math.max(0, this.list.findIndex(p => p.id === startId)) : 0;
    this.show(i);
    this.onOpen && this.onOpen(zone);
  }
  show(i) {
    if (!this.list || !this.list.length) return;
    this.i = (i + this.list.length) % this.list.length;
    const p = this.list[this.i];
    this.el.classList.add('loading');
    this.img.src = BASE + p.file; this.img.alt = p.subject;
    this.el.querySelector('.lb-subject').textContent = p.subject;
    this.el.querySelector('.lb-caption').textContent = p.caption || '';
    this.el.querySelector('.lb-source').textContent = 'Source: ' + (p.source || 'unknown');
    this.el.querySelector('.lb-count').textContent = `${this.i + 1} / ${this.list.length}`;
    this.el.querySelectorAll('.lb-thumbs button').forEach((b, k) => b.classList.toggle('on', k === this.i));
  }
  close() { if (!this.open) return; this.el.classList.add('hidden'); this.onClose && this.onClose(); }
}

/** Gallery grid of every photo (for the Research panel). */
export async function buildGallery(container, onPick) {
  container.innerHTML = '<p class="muted">Loading photos…</p>';
  const list = await loadPhotos();
  if (!list.length) { container.innerHTML = '<p class="muted">The real-photo pack has not been added yet.</p>'; return; }
  container.innerHTML = '';
  const byZone = {};
  list.forEach(p => (byZone[p.zone] = byZone[p.zone] || []).push(p));
  for (const z of Object.keys(byZone).sort()) {
    const h = document.createElement('h4'); h.textContent = `${z} · ${ZONE_NAMES[z] || ''}`; container.appendChild(h);
    const row = document.createElement('div'); row.className = 'gal-row';
    for (const p of byZone[z]) {
      const b = document.createElement('button'); b.className = 'gal-item'; b.title = p.subject;
      b.innerHTML = `<span style="background-image:url('${BASE + p.file}')"></span><small>${p.subject}</small>`;
      b.onclick = () => onPick(p.zone, p.id);
      row.appendChild(b);
    }
    container.appendChild(row);
  }
}
export function firstPhoto(zone) { const l = photosFor(zone); return l.length ? BASE + l[0].file : null; }
