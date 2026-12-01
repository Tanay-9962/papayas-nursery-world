// Shared helpers: seeded random, colour jitter, easing, geometry merging.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const rand = mulberry32(19900);          // the nursery's founding year
export const rr = (a, b, r = rand) => a + (b - a) * r();
export const pick = (arr, r = rand) => arr[Math.floor(r() * arr.length)];

export const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;

const _c = new THREE.Color();
const _hsl = {};
/** Colour with ±h hue, ±s/l jitter. */
export function jitterColor(hex, h = .03, s = .06, l = .06, r = rand) {
  _c.set(hex).getHSL(_hsl);
  return new THREE.Color().setHSL(
    (_hsl.h + (r() * 2 - 1) * h + 1) % 1,
    clamp(_hsl.s + (r() * 2 - 1) * s, 0, 1),
    clamp(_hsl.l + (r() * 2 - 1) * l, 0, 1));
}

/** Paint a whole geometry one vertex colour (creates the attribute). */
export function paint(geo, color) {
  const c = color instanceof THREE.Color ? color : new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

/** Make geometry non-indexed-compatible and strip attributes so merges line up. */
export function normalizeGeo(g, keepUV = true) {
  let geo = g.index ? g.toNonIndexed() : g;
  if (!keepUV && geo.attributes.uv) geo.deleteAttribute('uv');
  if (keepUV && !geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  }
  for (const k of Object.keys(geo.attributes)) {
    if (!['position', 'normal', 'uv', 'color'].includes(k)) geo.deleteAttribute(k);
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

export function merge(list, keepUV = true) {
  const norm = list.map(g => normalizeGeo(g, keepUV));
  const hasColor = norm.some(g => g.attributes.color);
  if (hasColor) norm.forEach(g => { if (!g.attributes.color) paint(g, 0xffffff); });
  return mergeGeometries(norm, false);
}

/**
 * StaticBatch collects transformed geometries per material and merges them at the end,
 * keeping the draw-call count low.
 */
export class StaticBatch {
  constructor() { this.groups = new Map(); }
  add(geo, material, matrix, opts = {}) {
    const key = material.uuid + (opts.cast === false ? '-nc' : '') + (opts.receive === false ? '-nr' : '');
    if (!this.groups.has(key)) this.groups.set(key, { material, geos: [], cast: opts.cast !== false, receive: opts.receive !== false });
    const g = geo.clone();
    if (matrix) g.applyMatrix4(matrix);
    this.groups.get(key).geos.push(g);
  }
  box(material, w, h, d, x, y, z, ry = 0, opts) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (opts && opts.uvScale) scaleBoxUV(g, w, h, d, opts.uvScale);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
    this.add(g, material, m, opts);
  }
  build(parent, name = 'static') {
    const meshes = [];
    for (const { material, geos, cast, receive } of this.groups.values()) {
      const merged = merge(geos, true);
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = cast; mesh.receiveShadow = receive;
      mesh.name = name;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix();
      parent.add(mesh); meshes.push(mesh);
    }
    this.groups.clear();
    return meshes;
  }
}

/** World-scaled UVs on a box so textures tile at real size (uvScale = metres per texture repeat). */
export function scaleBoxUV(g, w, h, d, s) {
  const uv = g.attributes.uv;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z ; each 4 verts
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [a, b] = dims[f];
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * a / s, uv.getY(i) * b / s);
    }
  }
  uv.needsUpdate = true;
  return g;
}
