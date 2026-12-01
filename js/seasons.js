// Seasons (visual only): Winter / Diwali (default: marigold toran on the gate, diyas at night),
// Monsoon (overcast, rain, wet glossy earth), Summer (harsh sun, pale dry earth).
import * as THREE from 'three';
import { M } from './world.js';
import { bulbMat, registerLamp } from './lamps.js';
import { StaticBatch, paint, merge } from './util.js';

export class Seasons {
  constructor(scene, env) {
    this.env = env; this.id = 'winter';
    // marigold toran across the gate pillars
    const beads = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, x = -1.8 + t * 5.6, y = 2.75 - Math.sin(t * Math.PI) * 0.45;
      beads.push(paint(new THREE.SphereGeometry(0.06, 6, 4).translate(x, y, 35.32), i % 3 ? '#f28c28' : '#f4c430'));
      if (i % 5 === 2) for (let k = 1; k < 4; k++) beads.push(paint(new THREE.SphereGeometry(0.05, 6, 4).translate(x, y - k * 0.11, 35.32), k % 2 ? '#f4c430' : '#f28c28'));
      if (i % 4 === 0) beads.push(paint(new THREE.PlaneGeometry(0.12, 0.2).translate(x, y - 0.1, 35.34), '#3f8a2c'));
    }
    this.toran = new THREE.Mesh(merge(beads, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
    this.toran.castShadow = true; scene.add(this.toran);
    // diyas (clay lamps) along the sign walls and the court edge — visible at night in winter
    const sb = new StaticBatch(), flames = new StaticBatch();
    const clay = new THREE.MeshStandardMaterial({ color: '#9a5a34', roughness: 0.9 });
    const flame = bulbMat('#ffb347', 0.0, 4.0);
    const spots = [];
    for (let x = -8.8; x < -3.4; x += 0.7) spots.push([x, 36.42]);
    for (let x = 4.3; x < 11; x += 0.7) spots.push([x, 36.42]);
    for (let x = -9.5; x < 11.5; x += 1.1) spots.push([x, 27.75]);
    for (const [x, z] of spots) {
      sb.add(new THREE.CylinderGeometry(0.05, 0.03, 0.04, 8).translate(x, 0.18, z), clay, null, { cast: false });
      flames.add(new THREE.ConeGeometry(0.015, 0.05, 6).translate(x, 0.225, z), flame, null, { cast: false });
    }
    this.diyas = new THREE.Group(); scene.add(this.diyas);
    sb.build(this.diyas, 'diyas'); flames.build(this.diyas, 'diya-flames');
    registerLamp(new THREE.Vector3(-6, 0.35, 36.6), '#ffa040', 2.5, 4);
    registerLamp(new THREE.Vector3(7.6, 0.35, 36.6), '#ffa040', 2.5, 4);
    // monsoon rain: falling streaks around the camera
    const n = 2500, pos = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 60, y = Math.random() * 25, z = (Math.random() - .5) * 60; pos.set([x, y, z, x + 0.03, y - 0.45, z], i * 6); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#cfd8de', transparent: true, opacity: 0.45 }));
    this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    this.earthBase = M.earth.color.clone(); this.dustBase = M.dust.color.clone();
    this.apply();
  }
  set(id) { this.id = id; this.env.setSeason(id); this.apply(); }
  apply() {
    const id = this.id;
    this.toran.visible = id === 'winter';
    this.rain.visible = id === 'monsoon';
    // wet, glossy earth in the monsoon; pale and dry in summer
    M.earth.color.copy(this.earthBase).multiplyScalar(id === 'monsoon' ? 0.62 : id === 'summer' ? 1.18 : 1);
    M.earth.roughness = id === 'monsoon' ? 0.45 : 1;
    M.dust.color.copy(this.dustBase).multiplyScalar(id === 'monsoon' ? 0.7 : id === 'summer' ? 1.12 : 1);
  }
  update(dt, cam) {
    this.diyas.visible = this.id === 'winter' && this.env.night > 0.3;
    if (this.rain.visible) {
      this.rain.position.set(Math.round(cam.x / 10) * 10, 0, Math.round(cam.z / 10) * 10);
      const p = this.rain.geometry.attributes.position, a = p.array;
      for (let i = 0; i < a.length; i += 6) { a[i + 1] -= dt * 14; a[i + 4] -= dt * 14; if (a[i + 4] < 0) { a[i + 1] += 25; a[i + 4] += 25; } }
      p.needsUpdate = true;
    }
  }
}
