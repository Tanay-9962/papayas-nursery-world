// Sky, sun, fog and the day / night / season mood.
import * as THREE from 'three';
import { lerp, clamp, easeInOut } from './util.js';

const DAY = {
  sun: new THREE.Color('#FFD9A0'), sunI: 3.6,
  hemiSky: new THREE.Color('#BFD8F0'), hemiGround: new THREE.Color('#8A5A3A'), hemiI: 1.5,
  fog: new THREE.Color('#D3D8D6'), fogNear: 60, fogFar: 330,
  top: new THREE.Color('#5E97CF'), horizon: new THREE.Color('#F4E0B8'), exposure: 1.0,
};
const NIGHT = {
  sun: new THREE.Color('#8FA6D8'), sunI: 0.22,
  hemiSky: new THREE.Color('#33457a'), hemiGround: new THREE.Color('#2a1c14'), hemiI: 0.55,
  fog: new THREE.Color('#1B2140'), fogNear: 40, fogFar: 200,
  top: new THREE.Color('#0B1030'), horizon: new THREE.Color('#2E3466'), exposure: 1.05,
};
// Seasons tint the day state only.
const SEASON = {
  winter: { sunI: 1, haze: 0, earthWet: 0 },
  monsoon: { sunI: 0.35, haze: 1, earthWet: 1 },
  summer: { sunI: 1.25, haze: -0.4, earthWet: -0.5 },
};

export class Env {
  constructor(scene, renderer, quality) {
    this.scene = scene; this.renderer = renderer; this.quality = quality;
    this.night = 0; this.nightTarget = 0; this.nightFrom = 0; this.nightT = 1;
    this.season = 'winter';
    this.hero = 0;          // 0..1: soft, even light in the hero-08 aisle (photo 08 look)
    this.glows = [];       // {mat, day, night, color?}
    this.nightLights = []; // point/spot lights that fade in at night
    this.nightObjects = []; // objects visible only at night (fireflies, diyas)
    this.dayObjects = [];
    this.listeners = [];

    // sun: low, from the west-south-west, 25° up
    const elev = THREE.MathUtils.degToRad(25), az = THREE.MathUtils.degToRad(241); // from north, clockwise
    this.sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
    this.sun = new THREE.DirectionalLight(DAY.sun, DAY.sunI);
    this.sun.castShadow = true;
    const sm = quality.shadowSize;
    this.sun.shadow.mapSize.set(sm, sm);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.shadowHalf = 34;
    this.setShadowBox(this.shadowHalf);
    scene.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight(DAY.hemiSky, DAY.hemiGround, DAY.hemiI);
    scene.add(this.hemi);

    scene.fog = new THREE.Fog(DAY.fog.clone(), DAY.fogNear, DAY.fogFar);
    this.buildSky();
    this.apply();
  }

  setShadowBox(half) {
    const cam = this.sun.shadow.camera;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam.near = 1; cam.far = 260;
    cam.updateProjectionMatrix();
    this.shadowHalf = half;
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(900, 32, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: DAY.top.clone() }, horizon: { value: DAY.horizon.clone() },
        sunDir: { value: this.sunDir.clone() }, night: { value: 0 }, haze: { value: 0 }, fogc: { value: DAY.fog.clone() },
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform float night; uniform float haze; uniform vec3 fogc;
        varying vec3 vDir;
        float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        void main(){
          float h = clamp(vDir.y, -0.2, 1.0);
          float t = pow(clamp(h, 0.0, 1.0), 0.55);
          vec3 col = mix(horizon, top, t);
          col = mix(col, vec3(0.80,0.80,0.78), haze*0.65);
          float s = max(dot(normalize(vDir), sunDir), 0.0);
          vec3 sunGlow = vec3(1.0,0.78,0.45) * (pow(s, 8.0)*0.35 + pow(s, 64.0)*0.6) * (1.0-night) * (1.0-haze*0.8);
          float disc = smoothstep(0.9993, 0.9997, s) * (1.0-night) * (1.0-haze);
          col += sunGlow + vec3(1.0,0.92,0.75)*disc*2.0;
          // stars
          vec3 d = normalize(vDir);
          vec3 cell = floor(d*220.0);
          float st = step(0.9975, hash(cell)) * smoothstep(0.05, 0.3, h);
          col += vec3(st) * night * (0.6 + 0.4*hash(cell+3.0));
          // the horizon band dissolves into the fog colour so the ground never shows a seam
          col = mix(fogc, col * 1.22, smoothstep(-0.02, 0.07, vDir.y));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.sky = new THREE.Mesh(geo, this.skyMat);
    this.sky.frustumCulled = false; this.sky.renderOrder = -1;
    this.scene.add(this.sky);
  }

  /** Register an emissive material whose intensity changes between day and night. */
  glow(mat, day, night) { this.glows.push({ mat, day, night }); mat.emissiveIntensity = lerp(day, night, this.night); }
  nightLight(light, intensity) { light.userData.nightI = intensity; light.intensity = 0; light.visible = false; this.nightLights.push(light); }
  onChange(fn) { this.listeners.push(fn); }

  toggleNight() { this.setNight(this.nightTarget > .5 ? 0 : 1); }
  setNight(v, instant = false) {
    this.nightFrom = this.night; this.nightTarget = v; this.nightT = instant ? 1 : 0;
    if (instant) { this.night = v; this.apply(); }
  }
  setSeason(s) { this.season = s; this.apply(); this.listeners.forEach(f => f({ season: s })); }
  get isNight() { return this.nightTarget > .5; }

  update(dt, focus, camY = 1.6) {
    if (this.nightT < 1) {
      this.nightT = Math.min(1, this.nightT + dt / 3);
      this.night = lerp(this.nightFrom, this.nightTarget, easeInOut(this.nightT));
      this.apply();
    }
    // soften the light around the hero-08 aisle (x 8…30, z ≈ 18.75)
    if (focus) {
      const cx = Math.max(8, Math.min(30, focus.x)), d = Math.hypot(focus.x - cx, focus.z - 18.75);
      const h = focus.y > 12 ? 0 : 1 - THREE.MathUtils.smoothstep(d, 5, 13);
      if (Math.abs(h - this.hero) > 0.01) { this.hero += (h - this.hero) * Math.min(1, dt * 2.5); this.apply(); }
    }
    // keep the shadow camera on the player, snapped to shadow texels to stop shimmer
    if (focus) {
      const texel = (this.shadowHalf * 2) / this.sun.shadow.mapSize.x;
      const fx = Math.round(focus.x / texel) * texel, fz = Math.round(focus.z / texel) * texel;
      this.sun.target.position.set(fx, 0, fz);
      this.sun.position.set(fx, 0, fz).addScaledVector(this.sunDir, 120);
    }
    this.sky.position.copy(focus || this.sky.position);
    // from high above, push the haze back so the whole compound stays readable (day and night)
    const ov = THREE.MathUtils.smoothstep(camY, 15, 60);
    this.hemi.intensity = this.hemiBase * (1 + ov * this.night * 1.6);
    this.scene.fog.near = this.fogNear + ov * 70; this.scene.fog.far = this.fogFar + ov * (this.night > .5 ? 260 : 70);
  }

  apply() {
    const n = this.night, se = SEASON[this.season];
    this.sun.color.copy(DAY.sun).lerp(NIGHT.sun, n);
    if (this.season === 'monsoon') this.sun.color.lerp(new THREE.Color('#d8dde0'), (1 - n) * .7);
    if (this.season === 'summer') this.sun.color.lerp(new THREE.Color('#fff4e0'), (1 - n) * .6);
    const hb = this.hero * (1 - n);
    this.sun.intensity = lerp(DAY.sunI * se.sunI, NIGHT.sunI, n) * (1 - 0.3 * hb);
    this.hemi.color.copy(DAY.hemiSky).lerp(NIGHT.hemiSky, n);
    this.hemi.groundColor.copy(DAY.hemiGround).lerp(NIGHT.hemiGround, n);
    this.hemi.intensity = lerp(DAY.hemiI * (this.season === 'monsoon' ? 1.25 : 1), NIGHT.hemiI, n) * (1 + 0.4 * hb);
    this.hemiBase = this.hemi.intensity;
    const fog = this.scene.fog;
    fog.color.copy(DAY.fog).lerp(NIGHT.fog, n);
    if (this.season === 'monsoon') fog.color.lerp(new THREE.Color('#b9bdb8'), (1 - n) * .8);
    fog.color.lerp(new THREE.Color('#E8DAC0'), hb * 0.6);
    this.fogNear = fog.near = lerp(DAY.fogNear - se.haze * 25, NIGHT.fogNear, n) - hb * 15;
    this.fogFar = fog.far = lerp(DAY.fogFar - se.haze * 80, NIGHT.fogFar, n);
    this.skyMat.uniforms.top.value.copy(DAY.top).lerp(NIGHT.top, n);
    this.skyMat.uniforms.horizon.value.copy(DAY.horizon).lerp(NIGHT.horizon, n);
    this.skyMat.uniforms.night.value = n;
    this.skyMat.uniforms.fogc.value.copy(fog.color);
    this.skyMat.uniforms.haze.value = clamp(se.haze, 0, 1) * (1 - n);
    this.renderer.toneMappingExposure = lerp(DAY.exposure, NIGHT.exposure, n);
    for (const g of this.glows) g.mat.emissiveIntensity = lerp(g.day, g.night, n);
    for (const l of this.nightLights) { l.intensity = l.userData.nightI * n; l.visible = n > 0.02; }
    for (const o of this.nightObjects) o.visible = n > 0.3;
    for (const o of this.dayObjects) o.visible = n < 0.7;
    this.listeners.forEach(f => f({ night: n }));
  }
}
