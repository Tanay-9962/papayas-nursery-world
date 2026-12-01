// First-person walkthrough, overview orbit, and eased camera glides between them.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { resolve, surfaceAt } from './colliders.js';
import { easeInOut, clamp, lerp } from './util.js';

const EYE = 1.6, WALK = 2.2, SPRINT = 4.0, RADIUS = 0.28;
export const ARRIVAL = { pos: new THREE.Vector3(-2.2, EYE, 40.6), yaw: THREE.MathUtils.degToRad(12), pitch: THREE.MathUtils.degToRad(2) };
export const OVERVIEW = { pos: new THREE.Vector3(58, 72, 92), target: new THREE.Vector3(-4, 0, -2) };

export class Player {
  constructor(camera, dom, hooks = {}) {
    this.camera = camera; this.dom = dom; this.hooks = hooks;
    this.mode = 'walk';            // 'walk' | 'overview' | 'glide' | 'tour'
    this.pos = ARRIVAL.pos.clone();
    this.yaw = ARRIVAL.yaw; this.pitch = ARRIVAL.pitch;
    this.vel = new THREE.Vector3();
    this.keys = {};
    this.bobT = 0; this.bobAmp = 0; this.lastStepPhase = 0;
    this.move = { x: 0, y: 0 };      // touch joystick
    this.locked = false;
    this.tween = null;
    this.enabled = false;

    this.orbit = new OrbitControls(camera, dom);
    this.orbit.enabled = false;
    this.orbit.enableDamping = true; this.orbit.dampingFactor = 0.08;
    this.orbit.minDistance = 12; this.orbit.maxDistance = 170;
    this.orbit.maxPolarAngle = THREE.MathUtils.degToRad(82);
    this.orbit.target.copy(OVERVIEW.target);
    this.orbit.screenSpacePanning = false;

    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; this.keys[e.code] = true; });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === dom;
      hooks.onLock && hooks.onLock(this.locked);
    });
    document.addEventListener('mousemove', e => {
      if (!this.locked || this.mode !== 'walk') return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch = clamp(this.pitch - e.movementY * 0.0022, -1.35, 1.35);
    });
    this.applyCamera();
  }

  requestLock() {
    if (this.mode !== 'walk' || this.hooks.isTouch) return;
    try { const p = this.dom.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
  }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  /** Look delta from touch drag (pixels). */
  look(dx, dy) { if (this.mode !== 'walk') return; this.yaw -= dx * 0.005; this.pitch = clamp(this.pitch - dy * 0.005, -1.3, 1.3); }

  forward() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }

  applyCamera(bob = 0) {
    this.camera.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
  }

  /** Eased glide of the camera to a pose. pose: {pos, look} or {pos, yaw, pitch}. */
  glide(pose, dur = 1.2, done) {
    const fromP = this.camera.position.clone(), fromQ = this.camera.quaternion.clone();
    const toP = pose.pos.clone();
    let toQ;
    if (pose.look) { const m = new THREE.Matrix4().lookAt(toP, pose.look, new THREE.Vector3(0, 1, 0)); toQ = new THREE.Quaternion().setFromRotationMatrix(m); }
    else toQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.pitch || 0, pose.yaw || 0, 0, 'YXZ'));
    this.tween = { fromP, fromQ, toP, toQ, t: 0, dur, done };
    this.orbit.enabled = false;
  }

  /** Set walk pose from a camera pose (keeps yaw/pitch consistent after a glide). */
  adoptCamera() {
    const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.yaw = e.y; this.pitch = clamp(e.x, -1.35, 1.35);
    this.pos.set(this.camera.position.x, EYE, this.camera.position.z);
  }

  toWalk(pose = null, dur = 1.5) {
    const target = pose || { pos: this.pos.clone().setY(EYE), yaw: this.yaw, pitch: this.pitch };
    if (target.quat) { const e = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ'); target.yaw = e.y; target.pitch = clamp(e.x, -0.6, 0.6); }
    if (target.look) { const p = target.pos.clone().setY(EYE), d = target.look.clone().sub(p); target.yaw = Math.atan2(-d.x, -d.z); target.pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.6, 0.4); target.look = null; }
    this.mode = 'glide';
    this.glide({ pos: target.pos.clone().setY(EYE), yaw: target.yaw, pitch: target.pitch, look: target.look }, dur, () => {
      this.mode = 'walk'; this.adoptCamera();
      if (target.pos) { const r = resolve(target.pos.x, target.pos.z, RADIUS); this.pos.set(r.x, EYE, r.z); }
      this.hooks.onMode && this.hooks.onMode('walk');
    });
    this.hooks.onMode && this.hooks.onMode('walk');
  }
  toOverview(target = null, dist = null, dur = 1.5) {
    this.releaseLock();
    const tgt = target ? target.clone() : OVERVIEW.target.clone();
    const pos = target ? tgt.clone().add(new THREE.Vector3(30, 42, 40).normalize().multiplyScalar(dist || 60)) : OVERVIEW.pos.clone();
    this.mode = 'glide';
    this.glide({ pos, look: tgt }, dur, () => {
      this.mode = 'overview';
      this.orbit.target.copy(tgt); this.orbit.enabled = true; this.orbit.update();
      this.hooks.onMode && this.hooks.onMode('overview');
    });
    this.hooks.onMode && this.hooks.onMode('overview');
  }

  update(dt) {
    // glide tween
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt / tw.dur);
      const k = easeInOut(tw.t);
      this.camera.position.lerpVectors(tw.fromP, tw.toP, k);
      this.camera.quaternion.slerpQuaternions(tw.fromQ, tw.toQ, k);
      if (tw.t >= 1) { this.tween = null; tw.done && tw.done(); }
      return;
    }
    if (this.mode === 'overview') {
      this.orbit.update();
      // keep the orbit camera above ground and inside a sensible box
      const c = this.camera.position;
      c.y = Math.max(c.y, 4);
      this.orbit.target.x = clamp(this.orbit.target.x, -75, 75);
      this.orbit.target.z = clamp(this.orbit.target.z, -40, 50);
      this.orbit.target.y = 0;
      return;
    }
    if (this.mode !== 'walk' || !this.enabled) return;

    // input → desired velocity (eased acceleration)
    let ix = 0, iz = 0;
    const k = this.keys;
    if (k.KeyW || k.ArrowUp) iz += 1;
    if (k.KeyS || k.ArrowDown) iz -= 1;
    if (k.KeyA || k.ArrowLeft) ix -= 1;
    if (k.KeyD || k.ArrowRight) ix += 1;
    ix += this.move.x; iz += this.move.y;
    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    const sprint = k.ShiftLeft || k.ShiftRight || Math.hypot(this.move.x, this.move.y) > 0.95;
    const speed = sprint ? SPRINT : WALK;
    const f = this.forward(), r = new THREE.Vector3(-f.z, 0, f.x);
    const want = new THREE.Vector3().addScaledVector(f, iz * speed).addScaledVector(r, ix * speed);
    const acc = want.lengthSq() > 0.01 ? 7 : 9;
    this.vel.lerp(want, 1 - Math.exp(-acc * dt));

    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const res = resolve(nx, nz, RADIUS);
    // world bounds: compound + lay-by
    res.x = clamp(res.x, -69.5, 69.5); res.z = clamp(res.z, -34.5, 41.4);
    const actual = Math.hypot(res.x - this.pos.x, res.z - this.pos.z) / Math.max(dt, 1e-4);
    this.pos.x = res.x; this.pos.z = res.z;

    // head bob + footsteps
    const sp = Math.min(actual, SPRINT);
    this.bobAmp = lerp(this.bobAmp, sp > 0.3 ? 1 : 0, 1 - Math.exp(-6 * dt));
    this.bobT += dt * (sp * 2.9);
    const bob = Math.sin(this.bobT * 2) * 0.03 * this.bobAmp;
    const phase = Math.floor(this.bobT / Math.PI);
    if (phase !== this.lastStepPhase && sp > 0.4) { this.lastStepPhase = phase; this.hooks.onStep && this.hooks.onStep(surfaceAt(this.pos.x, this.pos.z), sprint); }
    this.applyCamera(bob);
  }
}
