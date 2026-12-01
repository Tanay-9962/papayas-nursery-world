// Ambient life: dust motes in the sun, butterflies over the beds, birds crossing the sky,
// falling leaves, fireflies at night, mist bursts in the shade houses, spray particles.
import * as THREE from 'three';
import { mulberry32, rr } from './util.js';
import { softDot } from './textures.js';

function pointsMat(color, size, opacity = 1, additive = true) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: { value: 0 }, uMap: { value: softDot() }, uColor: { value: new THREE.Color(color) }, uSize: { value: size }, uOpacity: { value: opacity }, uScale: { value: innerHeight / 2 } },
    vertexShader: `
      uniform float uTime; uniform float uSize; uniform float uScale;
      attribute float aSeed; varying float vA; varying float vSeed;
      void main(){
        vec3 p = position;
        p.x += sin(uTime*0.4 + aSeed*6.3) * 0.6 + sin(uTime*0.9 + aSeed*11.0)*0.15;
        p.y += sin(uTime*0.5 + aSeed*3.1) * 0.35;
        p.z += cos(uTime*0.35 + aSeed*5.7) * 0.6;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uScale / -mv.z;
        vA = 0.5 + 0.5*sin(uTime*(1.5+aSeed) + aSeed*20.0); vSeed = aSeed;
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uColor; uniform float uOpacity; varying float vA; varying float vSeed;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uColor, t.a * uOpacity * vA); }`,
  });
}

export class Atmosphere {
  constructor(scene, env, quality) {
    this.scene = scene; this.env = env; this.quality = quality;
    const rnd = mulberry32(99);
    // ---------- fireflies over the beds (night) ----------
    const nF = 260, fp = new Float32Array(nF * 3), fs = new Float32Array(nF);
    for (let i = 0; i < nF; i++) { fp[i * 3] = rr(-38, 30, rnd); fp[i * 3 + 1] = rr(0.4, 2.2, rnd); fp[i * 3 + 2] = rr(-22, 24, rnd); fs[i] = rnd(); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aSeed', new THREE.BufferAttribute(fs, 1));
    this.fireflyMat = pointsMat('#d8ff7a', 0.22, 1.0);
    this.fireflies = new THREE.Points(fg, this.fireflyMat); this.fireflies.frustumCulled = false;
    scene.add(this.fireflies); env.nightObjects.push(this.fireflies);
    // ---------- dust motes in the low sun (day) ----------
    const nD = 500, dp = new Float32Array(nD * 3), ds = new Float32Array(nD);
    for (let i = 0; i < nD; i++) { dp[i * 3] = rr(-14, 14, rnd); dp[i * 3 + 1] = rr(0.3, 4, rnd); dp[i * 3 + 2] = rr(-14, 14, rnd); ds[i] = rnd(); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aSeed', new THREE.BufferAttribute(ds, 1));
    this.dustMat = pointsMat('#ffe2a8', 0.028, 0.35);
    this.dust = new THREE.Points(dg, this.dustMat); this.dust.frustumCulled = false;
    scene.add(this.dust); env.dayObjects.push(this.dust);

    // ---------- butterflies (orange and white): two flapping wing quads each ----------
    this.butterflies = [];
    const wingTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 22, 26, 20, 0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(26, 48, 16, 13, -0.3, 0, 7); g.fill();
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(46, 12, 10, 6, 0.4, 0, 7); g.fill();
      const t = new THREE.CanvasTexture(c); return t;
    })();
    const wingGeo = new THREE.PlaneGeometry(0.07, 0.07).translate(0.035, 0, 0).rotateX(-Math.PI / 2);
    for (let i = 0; i < 11; i++) {
      const col = i % 3 === 0 ? '#f5f2e8' : '#ef8a1e';
      const m = new THREE.MeshBasicMaterial({ map: wingTex, color: col, alphaTest: 0.4, side: THREE.DoubleSide });
      const g = new THREE.Group();
      const l = new THREE.Mesh(wingGeo, m), r = new THREE.Mesh(wingGeo, m); r.scale.x = -1;
      g.add(l, r); scene.add(g); env.dayObjects.push(g);
      this.butterflies.push({ g, l, r, c: new THREE.Vector3(rr(-34, 26, rnd), 0, rr(-18, 22, rnd)), ph: rnd() * 10, sp: rr(0.25, 0.5, rnd), rad: rr(1.5, 4, rnd) });
    }
    // ---------- birds crossing the sky ----------
    this.birds = [];
    const birdGeo = new THREE.BufferGeometry();
    birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.35, 0, 0.1, 0, 0, -0.1, 0, 0, 0.12, 0.35, 0, 0.1, 0, 0, -0.1, 0, 0, 0.12], 3));
    const birdMat = new THREE.MeshBasicMaterial({ color: '#2a2a2a', side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(birdGeo.clone(), birdMat); scene.add(b); env.dayObjects.push(b);
      this.birds.push({ b, t: rnd() * 40, y: rr(18, 32, rnd), z: rr(-60, 40, rnd), sp: rr(7, 11, rnd), dir: rnd() < .5 ? 1 : -1, ph: rnd() * 6 });
    }
    // ---------- falling leaves near the boundary trees ----------
    const nL = 40;
    this.leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.08, 0.05), new THREE.MeshStandardMaterial({ color: '#9a8a3a', side: THREE.DoubleSide, roughness: 0.9 }), nL);
    this.leafData = [];
    for (let i = 0; i < nL; i++) {
      const edge = rnd() < 0.5 ? [rr(-70, 70, rnd), rr(-35, -30, rnd)] : [rr(-45, 60, rnd), rr(35, 41, rnd)];
      this.leafData.push({ x: edge[0], z: edge[1], y: rr(0, 9, rnd), ph: rnd() * 6, sp: rr(0.4, 0.8, rnd) });
    }
    this.leaves.frustumCulled = false; scene.add(this.leaves); env.dayObjects.push(this.leaves);
    // ---------- mist bursts (shade houses) & spray (hose) pools ----------
    this.mists = [];
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
  }

  /** A spray emitter (hose / mister). Returns an object with .setOrigin(v, dir) and .active */
  addSpray(n = 120, color = '#dff4ff', size = 0.05) {
    const pos = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) seed[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.7, depthWrite: false, map: softDot(), sizeAttenuation: true });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.scene.add(pts);
    const s = { pts, origin: new THREE.Vector3(), dir: new THREE.Vector3(1, 0.4, 0), active: true, life: new Float32Array(n), vel: new Float32Array(n * 3), speed: 4, spread: 0.25, gravity: 9 };
    for (let i = 0; i < n; i++) s.life[i] = Math.random();
    this.mists.push(s); return s;
  }

  update(dt, t, cam) {
    const night = this.env.night;
    this.fireflyMat.uniforms.uTime.value = t; this.dustMat.uniforms.uTime.value = t;
    this.fireflyMat.uniforms.uOpacity.value = night;
    // dust follows the camera loosely (it's everywhere in the light)
    this.dust.position.set(Math.round(cam.x / 4) * 4, 0, Math.round(cam.z / 4) * 4);
    this.dustMat.uniforms.uOpacity.value = 0.3 * (1 - night) * (this.quality.particles ? 1 : 0.4);
    if (night < 0.7) {
      for (const b of this.butterflies) {
        const a = t * b.sp + b.ph;
        const x = b.c.x + Math.cos(a) * b.rad + Math.sin(a * 2.3) * 0.6, z = b.c.z + Math.sin(a * 1.3) * b.rad;
        const y = 0.7 + Math.sin(a * 3.1) * 0.3 + Math.sin(t * 9 + b.ph) * 0.04;
        const nx = b.c.x + Math.cos(a + 0.05) * b.rad, nz = b.c.z + Math.sin((a + 0.05) * 1.3) * b.rad;
        b.g.position.set(x, y, z); b.g.rotation.y = Math.atan2(nx - x, nz - z) + Math.PI / 2;
        const flap = Math.sin(t * 22 + b.ph) * 0.9;
        b.l.rotation.z = flap; b.r.rotation.z = -flap;
      }
      for (const b of this.birds) {
        b.t += dt;
        const x = -160 + ((b.t * b.sp) % 320);
        b.b.position.set(b.dir * x, b.y + Math.sin(b.t * 0.5 + b.ph) * 1.5, b.z);
        b.b.rotation.y = b.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        const p = b.b.geometry.attributes.position, f = Math.sin(b.t * 9 + b.ph) * 0.18;
        p.setY(0, f); p.setY(3, f); p.needsUpdate = true;
      }
      this.leafData.forEach((l, i) => {
        l.y -= dt * l.sp; if (l.y < 0.02) { l.y = rr(6, 10); }
        this._p.set(l.x + Math.sin(t * 0.8 + l.ph) * 0.8, l.y, l.z + Math.cos(t * 0.6 + l.ph) * 0.5);
        this._q.setFromEuler(this._e.set(t * 1.5 + l.ph, t + l.ph, 0));
        this._m.compose(this._p, this._q, this._s); this.leaves.setMatrixAt(i, this._m);
      });
      this.leaves.instanceMatrix.needsUpdate = true;
    }
    // sprays / mists
    for (const s of this.mists) {
      const p = s.pts.geometry.attributes.position;
      const n = s.life.length;
      for (let i = 0; i < n; i++) {
        s.life[i] += dt * 1.2;
        if (s.life[i] > 1) {
          if (!s.active) { p.setXYZ(i, 0, -50, 0); continue; }
          s.life[i] = 0;
          p.setXYZ(i, s.origin.x, s.origin.y, s.origin.z);
          s.vel[i * 3] = s.dir.x * s.speed + (Math.random() - .5) * s.spread * s.speed;
          s.vel[i * 3 + 1] = s.dir.y * s.speed + (Math.random() - .5) * s.spread * s.speed;
          s.vel[i * 3 + 2] = s.dir.z * s.speed + (Math.random() - .5) * s.spread * s.speed;
        }
        s.vel[i * 3 + 1] -= s.gravity * dt;
        p.setXYZ(i, p.getX(i) + s.vel[i * 3] * dt, Math.max(0.02, p.getY(i) + s.vel[i * 3 + 1] * dt), p.getZ(i) + s.vel[i * 3 + 2] * dt);
      }
      p.needsUpdate = true;
    }
  }
}

/** Lamp posts along the main spine, gate uplights. */
import { registerLamp, bulbMat } from './lamps.js';
import { StaticBatch } from './util.js';
import { addBoxCollider } from './colliders.js';
export function buildPathLamps(scene) {
  const sb = new StaticBatch();
  const pole = new THREE.MeshStandardMaterial({ color: '#1c1c1c', roughness: 0.5, metalness: 0.5 });
  const glow = bulbMat('#FFC27A', 0.05, 3.4);
  let i = 0;
  for (let z = 24.5; z > -22; z -= 7.5) {
    const x = (i++ % 2) ? 3.45 : -0.45;                                          // staggered either side of the spine
    addBoxCollider(x, z, 0.15, 0.15);
    sb.add(new THREE.CylinderGeometry(0.04, 0.06, 2.8, 6).translate(x, 1.4, z), pole, null);
    sb.add(new THREE.CylinderGeometry(0.16, 0.1, 0.22, 6).translate(x, 2.95, z), pole, null);
    sb.add(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 8).translate(x, 2.75, z), glow, null, { cast: false });
    registerLamp(new THREE.Vector3(x, 2.6, z), '#FFB46B', 6, 10);
  }
  // uplights at the gate pillars (photo 16: the lit pillar)
  for (const x of [-1.8, 3.8]) for (const zz of [35.55, 34.45]) {
    sb.add(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 8).translate(x, 0.03, zz), glow, null, { cast: false });
  }
  registerLamp(new THREE.Vector3(-1.8, 0.4, 35.9), '#FFB060', 5, 5);
  registerLamp(new THREE.Vector3(3.8, 0.4, 35.9), '#FFB060', 5, 5);
  registerLamp(new THREE.Vector3(-1.8, 0.4, 34.1), '#FFB060', 4, 5);
  sb.build(scene, 'path-lamps');
}
