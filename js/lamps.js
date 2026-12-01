// Night lighting: every lamp registers an emissive bulb; a small pool of real PointLights follows the
// camera and sits on the nearest lamps, so the scene stays cheap however many lamps there are.
import * as THREE from 'three';

export const lamps = [];          // {pos: Vector3, color, intensity, distance}
const pool = [];
let env;

export function registerLamp(pos, color = '#FFB46B', intensity = 6, distance = 9) {
  lamps.push({ pos: pos.clone(), color: new THREE.Color(color), intensity, distance });
}
let halo;
/** Soft additive halos on every registered lamp (night only): makes lamps read from far away and from the overview. */
export function buildLampHalos(scene, softDot) {
  const pos = new Float32Array(lamps.length * 3), col = new Float32Array(lamps.length * 3);
  lamps.forEach((l, i) => { pos.set([l.pos.x, l.pos.y + 0.15, l.pos.z], i * 3); col.set([l.color.r, l.color.g, l.color.b], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  halo = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, map: softDot, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  halo.frustumCulled = false; scene.add(halo);
}
export function initLampPool(scene, environment, n = 6) {
  env = environment;
  for (let i = 0; i < n; i++) {
    const l = new THREE.PointLight('#FFB46B', 0, 9, 1.6);
    l.castShadow = false; l.visible = false;
    scene.add(l); pool.push(l);
  }
}
let t = 0;
export function updateLamps(cam, dt) {
  if (!env) return;
  const n = env.night;
  if (halo) { halo.material.opacity = 0.85 * n; halo.visible = n > 0.02; halo.material.size = cam.y > 20 ? 3.5 : 1.6; }
  if (n < 0.02) { for (const l of pool) l.visible = false; return; }
  for (const l of pool) l.visible = true;
  t -= dt;
  if (t <= 0) {
    t = 0.3;
    const sorted = lamps.map(l => [l, l.pos.distanceToSquared(cam)]).sort((a, b) => a[1] - b[1]);
    pool.forEach((pl, i) => {
      const e = sorted[i];
      // never toggle a single light's visibility at night: a change in light count recompiles every lit shader (stutter)
      if (!e || e[1] > 70 * 70) { pl.visible = true; pl.intensity = 0; pl.userData.lamp = null; return; }
      pl.userData.lamp = e[0]; pl.position.copy(e[0].pos); pl.color.copy(e[0].color); pl.distance = e[0].distance; pl.visible = true;
    });
  }
  for (const pl of pool) if (pl.userData.lamp) pl.intensity = pl.userData.lamp.intensity * n;
}
/** Shared glowing-bulb material (bloom picks it up at night). */
const bulbMats = {};
export function bulbMat(color = '#FFD49A', day = 0.15, night = 2.6) {
  const k = color + day + night;
  if (bulbMats[k]) return bulbMats[k];
  const m = new THREE.MeshStandardMaterial({ color: '#fff6e8', emissive: new THREE.Color(color), emissiveIntensity: day, roughness: 0.4 });
  bulbMats[k] = m;
  if (env) env.glow(m, day, night); else (bulbMat.pending = bulbMat.pending || []).push([m, day, night]);
  return m;
}
export function flushPendingGlows(environment) {
  env = env || environment;
  for (const [m, d, n] of bulbMat.pending || []) environment.glow(m, d, n);
  bulbMat.pending = [];
}

/** For shader warm-up: show/hide the whole pool at once (day and night light counts). */
export function setLampPoolVisible(v) { for (const l of pool) l.visible = v; }
