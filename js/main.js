// Papaya's Nursery, Nashik: entry point. Builds the world in stages behind the loader.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Env } from './env.js';
import { setAnisotropy } from './textures.js';
import * as World from './world.js';
import * as Bld from './buildings.js';
import { buildBeds, updateBedLOD } from './beds.js';
import { windUniforms } from './plants.js';
import { Player, ARRIVAL } from './player.js';
import { UI } from './ui.js';
import { buildAisleProps } from './props.js';
import { mulberry32 } from './util.js';
import { Traffic } from './vehicles.js';
import * as Int from './interiors.js';
import * as Zones from './zones.js';
import { Crowd } from './people.js';
import { Soundscape } from './audio.js';
import { Flows } from './flows.js';
import { Seasons } from './seasons.js';
import { Presentation } from './present.js';
import { Placards } from './placards.js';
import { Talk } from './talk.js';
import { Atmosphere, buildPathLamps } from './atmosphere.js';
import { initLampPool, updateLamps, flushPendingGlows, buildLampHalos, setLampPoolVisible } from './lamps.js';
import { softDot } from './textures.js';
import { updateFloraUniforms, updateAllLOD } from './flora.js';
let traffic, ghInterior, ghGroup, atmos, shade, aquarium, crowd, flows, seasons, present, placards, talk;
const audio = new Soundscape();

const params = new URLSearchParams(location.search);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const lowDefault = isTouch || params.get('q') === 'low';
const quality = {
  low: lowDefault,
  shadowSize: lowDefault ? 1024 : 2048,
  bloom: !lowDefault,
  particles: !lowDefault,
};

/* ---------------- renderer / scene ---------------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowDefault, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('capture') });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
setAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy()));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(isTouch ? 68 : 62, innerWidth / innerHeight, 0.1, 1200);
const env = new Env(scene, renderer, quality);

let composer, bloom;
function setupComposer() {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
setupComposer();

/* ---------------- loader ---------------- */
const fill = document.getElementById('loader-fill');
const status = document.getElementById('loader-status');
const enterBtn = document.getElementById('enter-btn');
const presentBtn = document.getElementById('present-btn');
const step = (pct, msg) => new Promise(r => { fill.style.width = pct + '%'; status.textContent = msg; requestAnimationFrame(() => setTimeout(r, 0)); });

const player = new Player(camera, canvas, {
  isTouch,
  onLock: (l) => ui && ui.onLock(l),
  onMode: (m) => ui && ui.onMode(m),
  onStep: (surface, sprint) => ui && ui.onStep(surface, sprint),
});
let ui;

async function build() {
  await step(5, 'Waking up the fonts…');
  await document.fonts.load('700 100px "Noto Sans Devanagari"', 'पापया नर्सरी');
  await document.fonts.load('800 100px "Roboto Slab"', 'PAPAYA');
  await document.fonts.load('italic 400 40px "Noto Serif"', 'Ocimum');
  await document.fonts.load('700 40px "Noto Sans Devanagari"', 'शेवंती Ab');
  await document.fonts.ready;
  await step(12, 'Laying the red Deccan earth…');
  World.materials(); World.buildGround(scene);
  await step(22, 'Building the brick walls…');
  World.buildBoundary(scene); World.buildNeighbours(scene, env);
  await step(32, 'Lettering the entrance…');
  await World.buildEntrance(scene, env);
  await step(42, 'Raising the huts and the pavilion…');
  initLampPool(scene, env, quality.low ? 4 : 6);
  Bld.buildShopHut(scene); Bld.buildPotsPavilion(scene); Bld.buildCafe(scene);
  Int.buildShopInterior(scene); Int.buildPavilionInterior(scene); Int.buildCafeFurniture(scene);
  await step(52, 'Stretching film over the greenhouse…');
  Bld.buildGreenhouse(scene, env);
  ghGroup = new THREE.Group(); scene.add(ghGroup);
  ghInterior = Int.buildGreenhouseInterior(ghGroup, env);
  await step(60, 'Pulling the shade nets tight…');
  Bld.buildShadeHouses(scene); Bld.buildPottingYard(scene); Bld.buildLattices(scene);
  await step(70, 'Filling thousands of polybags…');
  buildBeds(scene, quality);
  buildAisleProps(scene);
  await step(84, 'Planting rain trees and palms…');
  World.buildTrees(scene, TREES);
  World.buildPalms(scene, PALMS);
  traffic = new Traffic(scene, env);
  buildPathLamps(scene);
  atmos = new Atmosphere(scene, env, quality);
  flushPendingGlows(env);
  await step(90, 'Hanging the money plants…');
  shade = Zones.buildShadeInterior(scene, atmos);
  aquarium = Zones.buildAquarium(scene, env);
  Zones.buildZ6(scene); Zones.buildPottingDressing(scene);
  crowd = new Crowd(scene, atmos, quality);
  flushPendingGlows(env);
  buildLampHalos(scene, softDot());
  await step(94, 'Warming up the sun…');
  flows = new Flows(scene);
  seasons = new Seasons(scene, env);
  flushPendingGlows(env);
  ui = new UI({ renderer, scene, camera, env, player, quality, isTouch, setQuality, audio, flows, seasons });
  present = new Presentation({ camera, player, env, ui, audio, scene });
  ui.present = present; ui.onResize = onResize;
  placards = new Placards(scene, ui); talk = new Talk(crowd, ui); ui.talk = talk; ui.placards = placards;
  window.papaya.ui = ui;
  await step(97, 'Warming up the shaders…');
  warmup();
  await step(100, 'Ready.');
  enterBtn.disabled = false; presentBtn.disabled = false;
  enterBtn.focus();
  window.papaya.ready = true;
}

// Trees stand on the edges only (photo 08 / aerial 17): a dense line outside the boundary,
// the lay-by and road edge, one by the shop hut, and the Z6 tree-and-palm corner. [x, z, variant, scale, rot]
const TREES = (() => {
  const t = [], rnd = mulberry32(1234), r = (a, b) => a + (b - a) * rnd();
  for (let x = -82; x <= 82; x += 8.5) t.push([x + r(-2, 2), -39.5 + r(-1.5, 1.5), t.length % 3, r(0.85, 1.15), r(0, 6)]);   // north
  for (let z = -30; z <= 30; z += 8.5) t.push([-75 + r(-1.5, 1.5), z + r(-2, 2), t.length % 3, r(0.85, 1.15), r(0, 6)]);   // west
  for (let z = -30; z <= 30; z += 8.5) t.push([75 + r(-1.5, 1.5), z + r(-2, 2), t.length % 3, r(0.85, 1.15), r(0, 6)]);    // east
  for (let x = -90; x <= 90; x += 11) t.push([x + r(-3, 3), 61 + r(-1, 2), t.length % 3, r(0.8, 1.1), r(0, 6)]);           // across the road
  for (const x of [-38, -24, 14, 31, 47, 58]) t.push([x + r(-1, 1), 38.8 + r(-0.6, 0.6), t.length % 3, r(0.9, 1.1), r(0, 6)]); // lay-by / road edge
  t.push([12.6, 25.6, 1, 0.78, 2.4]);                                                                                         // by the shop hut
  t.push([-60, 26.8, 2, 0.9, 1.1], [-41.5, 31.5, 0, 0.8, 3.3]);                                                                     // Z6
  return t;
})();
const PALMS = [
  [26.9, 25.1, 'date', 6.5], [13.3, 26.4, 'coconut', 8.5], [27.1, 33.6, 'coconut', 9.5],                     // beside the shop hut (photo 08)
  [-19.5, 26.5, 'coconut', 9], [-10.5, 26, 'date', 6], [-20.5, 34.2, 'coconut', 10],                          // café / entrance
  [-62, 31, 'coconut', 11], [-52, 31, 'coconut', 9], [-66, 18, 'date', 6], [-44, 22, 'date', 5.5],             // Z6
];

/* ---------------- quality ---------------- */
function setQuality(low) {
  quality.low = low; quality.bloom = !low; quality.particles = !low;
  renderer.shadowMap.enabled = true;
  const sz = low ? 1024 : 2048;
  if (env.sun.shadow.mapSize.x !== sz) { env.sun.shadow.mapSize.set(sz, sz); env.sun.shadow.map && env.sun.shadow.map.dispose(); env.sun.shadow.map = null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1.25 : (isTouch ? 1.5 : 2)));
  onResize();
}

/* ---------------- shader warm-up ----------------
   Every shader variant is compiled behind the loader, so nothing compiles mid-walk:
   hidden LOD levels, the greenhouse interior, day and night light counts, shadow depth and bloom. */
function warmup() {
  const hidden = [];
  scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  const nl = env.nightLights.map(l => l.visible);
  for (const on of [false, true]) {
    setLampPoolVisible(on); env.nightLights.forEach(l => (l.visible = on));
    renderer.compile(scene, camera);
  }
  // one real render from high up (wide shadow box) compiles the shadow-depth and bloom programs
  const p = camera.position.clone(), q = camera.quaternion.clone();
  camera.position.set(58, 72, 92); camera.lookAt(-4, 0, -2);
  env.setShadowBox(85);
  try { renderer.render(scene, camera); if (composer) composer.render(); } catch (e) { console.warn(e); }
  setLampPoolVisible(false); env.nightLights.forEach((l, i) => (l.visible = nl[i]));
  hidden.forEach(o => (o.visible = false));
  camera.position.copy(p); camera.quaternion.copy(q);
  env.setShadowBox(34);
  renderer.render(scene, camera);
}

/* ---------------- loop ---------------- */
const clock = new THREE.Clock();
let fpsAcc = 0, fpsN = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  windUniforms.uTime.value = t;
  player.update(dt);
  present && present.update(dt);
  const focus = player.mode === 'overview' || (player.mode === 'glide' && camera.position.y > 20)
    ? new THREE.Vector3(camera.position.x * 0.3 - 4, 0, camera.position.z * 0.3 - 6) : camera.position;
  // wide shadow box from above, tight box at eye level
  const half = camera.position.y > 20 ? 85 : 34;
  if (env.shadowHalf !== half) env.setShadowBox(half);
  env.update(dt, focus, camera.position.y);
  updateBedLOD(camera.position, dt);
  updateAllLOD(camera.position, dt);
  updateFloraUniforms(camera, env.sunDir, env.sun.color, env.night);
  World.updateTreeLOD(camera.position, dt);
  traffic && traffic.update(dt);
  if (ghInterior) {
    const d = Math.hypot(camera.position.x + 55, camera.position.z + 16);
    ghGroup.visible = camera.position.y < 20 && d < 46;
    if (ghGroup.visible) ghInterior.update(t);
  }
  updateLamps(camera.position, dt);
  atmos && atmos.update(dt, t, camera.position);
  shade && shade.update(dt);
  crowd && crowd.update(dt, t, player.mode === 'walk' ? camera.position : null);
  aquarium && aquarium.update(t, camera.position);
  ui && ui.update(dt, t);
  flows && flows.update(t);
  if (talk) { const busy = !ui || ui.cardOpen || ui.lightbox.open || present.active; talk.update(dt, player.mode, busy); placards.update(dt, camera.position, player.mode, busy || talk.talking); }
  seasons && seasons.update(dt, camera.position);
  audio.update(dt, camera.position, env.night);
  if (quality.bloom && (env.night > 0.05)) composer.render(); else renderer.render(scene, camera);
  fpsAcc += dt; fpsN++;
  if (fpsAcc > 1) { window.papaya.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  requestAnimationFrame(frame);
}

function onResize() {
  const r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width || innerWidth)), h = Math.max(1, Math.round(r.height || innerHeight));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
}
addEventListener('resize', onResize);

function enterWorld(presentMode) {
  document.getElementById('loader').classList.add('fade');
  setTimeout(() => { const l = document.getElementById('loader'); l && l.remove(); }, 900);
  audio.start(); ui.syncSound();
  player.enabled = true;
  ui.start(presentMode);
  if (!presentMode) player.requestLock();
}
enterBtn.addEventListener('click', () => enterWorld(false));
presentBtn.addEventListener('click', () => enterWorld(true));

/* ---------------- test / screenshot hooks ---------------- */
window.papaya = {
  ready: false, fps: 0, scene, camera, renderer, env, player, THREE,
  info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, fps: window.papaya.fps, pr: renderer.getPixelRatio(), programs: renderer.info.programs.length }),
  view(px, py, pz, tx, ty, tz) {
    player.tween = null; player.mode = 'walk';
    camera.position.set(px, py, pz); camera.lookAt(tx, ty, tz);
    player.adoptCamera(); player.pos.y = py; player.pos.set(px, py, pz);
    player.applyCamera();
  },
  enter() { enterWorld(false); },
  present: () => present,
  overviewNow(px = 58, py = 72, pz = 92, tx = -4, tz = -2) {
    player.tween = null; player.mode = 'overview';
    camera.position.set(px, py, pz); player.orbit.target.set(tx, 0, tz); player.orbit.enabled = true; player.orbit.update();
    ui && ui.onMode('overview');
  },
};

player.applyCamera();
requestAnimationFrame(frame);
build().catch(err => { console.error(err); status.textContent = 'Something went wrong while building: ' + err.message; });
