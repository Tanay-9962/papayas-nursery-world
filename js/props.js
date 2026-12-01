// Small props: hose, watering can, wheelbarrow, crates, sacks, polybag stacks.
import * as THREE from 'three';
import { StaticBatch, paint, merge, mulberry32, rr } from './util.js';
import { addBoxCollider } from './colliders.js';

export const propMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.05 });
export const propMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 });

function cratePattern() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#000';
  for (let y = 10; y < 56; y += 12) for (let x = 8; x < 120; x += 14) g.fillRect(x, y, 9, 6);
  g.fillRect(40, 2, 48, 5);                     // handle slot
  const t = new THREE.CanvasTexture(c); return t;
}
let _crateMat;
export function crateMat() {
  return _crateMat || (_crateMat = new THREE.MeshStandardMaterial({ color: '#1f5fb4', roughness: 0.55, alphaMap: cratePattern(), alphaTest: 0.5, side: THREE.DoubleSide }));
}

/** Blue plastic crate (open top), 0.6 × 0.4 × 0.3. */
export function crateGeo() {
  const parts = [];
  const w = 0.6, d = 0.4, h = 0.3;
  const side = (pw, ph, x, z, ry) => { const g = new THREE.PlaneGeometry(pw, ph); g.rotateY(ry); g.translate(x, h / 2, z); parts.push(g); };
  side(w, h, 0, d / 2, 0); side(w, h, 0, -d / 2, Math.PI); side(d, h, w / 2, 0, Math.PI / 2); side(d, h, -w / 2, 0, -Math.PI / 2);
  const b = new THREE.PlaneGeometry(w, d); b.rotateX(-Math.PI / 2); b.translate(0, 0.02, 0);
  const uv = b.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.02, 0.02); parts.push(b);
  return merge(parts);
}

/** Garden hose lying across the ground along points [[x,z],...]. */
export function hoseGeo(pts, y = 0.025) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)));
  const g = new THREE.TubeGeometry(curve, pts.length * 12, 0.018, 6, false);
  return paint(g, '#2e9a3c');
}

export function wateringCanGeo(color = '#2f8f3a') {
  const body = new THREE.CylinderGeometry(0.13, 0.15, 0.3, 12); body.translate(0, 0.15, 0);
  const top = new THREE.CylinderGeometry(0.06, 0.13, 0.05, 12); top.translate(0, 0.325, 0);
  const spout = new THREE.CylinderGeometry(0.012, 0.022, 0.42, 6); spout.rotateZ(-0.9); spout.translate(0.27, 0.27, 0);
  const rose = new THREE.CylinderGeometry(0.035, 0.02, 0.04, 8); rose.rotateZ(-0.9); rose.translate(0.43, 0.39, 0);
  const handle = new THREE.TorusGeometry(0.11, 0.012, 5, 12, Math.PI); handle.rotateY(Math.PI / 2); handle.translate(-0.02, 0.33, 0);
  return paint(merge([body, top, spout, rose, handle], false), color);
}

export function wheelbarrowGeo() {
  const parts = [];
  const tray = new THREE.CylinderGeometry(0.42, 0.26, 0.32, 10, 1, true); tray.scale(1.3, 1, 0.9); tray.translate(0, 0.52, 0);
  parts.push(paint(tray, '#2a5b8f'));
  const bottom = new THREE.CircleGeometry(0.26, 10); bottom.scale(1.3, 1, 0.9); bottom.rotateX(-Math.PI / 2); bottom.translate(0, 0.37, 0); parts.push(paint(bottom, '#244e7a'));
  const soil = new THREE.CircleGeometry(0.38, 10); soil.scale(1.3, 1, 0.9); soil.rotateX(-Math.PI / 2); soil.translate(0, 0.62, 0); parts.push(paint(soil, '#7a3f26'));
  const wheel = new THREE.TorusGeometry(0.17, 0.05, 6, 14); wheel.translate(0.72, 0.2, 0); parts.push(paint(wheel, '#1a1a1a'));
  for (const s of [-1, 1]) {
    const h = new THREE.CylinderGeometry(0.018, 0.018, 1.55, 6); h.rotateZ(Math.PI / 2 - 0.22); h.translate(-0.1, 0.42, s * 0.24); parts.push(paint(h, '#555b60'));
    const leg = new THREE.CylinderGeometry(0.015, 0.015, 0.4, 5); leg.translate(-0.35, 0.18, s * 0.22); parts.push(paint(leg, '#555b60'));
  }
  return merge(parts, false);
}

export function sackGeo(color = '#f2efe6') {
  const g = new THREE.SphereGeometry(0.3, 10, 6); g.scale(1, 0.7, 0.75);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.1) p.setY(i, -0.1 - (p.getY(i) + 0.1) * 0.2);
  g.translate(0, 0.14, 0); g.computeVertexNormals();
  return paint(g, color);
}

/** Props that make the hero aisle (z 18…19.5, east of the spine) feel worked-in. */
export function buildAisleProps(scene) {
  const sb = new StaticBatch();
  // hose snaking from a standpipe across the aisle
  sb.add(hoseGeo([[29.8, 19.6], [27.5, 19.1], [25, 18.4], [23, 19.0], [21.5, 18.6], [20.2, 18.9], [19.4, 18.3]]), propMat, null, { cast: true });
  sb.add(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6).translate(0, 0.4, 0), propMetal, new THREE.Matrix4().makeTranslation(30.1, 0, 19.6));
  paintLast(sb, '#9aa2a6');
  // watering can, wheelbarrow, crates
  sb.add(wateringCanGeo(), propMat, new THREE.Matrix4().makeRotationY(0.6).setPosition(24.2, 0, 19.25));
  sb.add(wheelbarrowGeo(), propMat, new THREE.Matrix4().makeRotationY(2.9).setPosition(18.4, 0, 19.0));
  addBoxCollider(18.4, 19.0, 1.2, 0.7);
  sb.build(scene, 'aisle-props');
  const cm = crateMat(), cg = crateGeo();
  const crates = new StaticBatch();
  crates.add(cg, cm, new THREE.Matrix4().makeRotationY(0.15).setPosition(23.0, 0, 19.25), { receive: true });
  crates.add(cg, cm, new THREE.Matrix4().makeRotationY(-0.1).setPosition(23.05, 0.3, 19.2));
  crates.build(scene, 'crates');
  addBoxCollider(23.0, 19.25, 0.65, 0.45);
}
function paintLast(sb, color) {
  for (const g of sb.groups.values()) { const geo = g.geos[g.geos.length - 1]; if (geo && !geo.attributes.color) paint(geo, color); }
}
