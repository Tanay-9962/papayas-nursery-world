// Axis-aligned box colliders on the ground plane, plus surface lookup for footsteps.
export const colliders = [];
const surfaces = [];   // {minX,maxX,minZ,maxZ,type,prio}

export function addCollider(minX, maxX, minZ, maxZ, tag = '') {
  colliders.push({ minX: Math.min(minX, maxX), maxX: Math.max(minX, maxX), minZ: Math.min(minZ, maxZ), maxZ: Math.max(minZ, maxZ), tag });
}
/** Collider from centre + size (+ optional rotation of 90° multiples). */
export function addBoxCollider(x, z, w, d, ry = 0, tag = '') {
  const swap = Math.abs(Math.sin(ry)) > 0.7;
  const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
  addCollider(x - hw, x + hw, z - hd, z + hd, tag);
}
export function addSurface(minX, maxX, minZ, maxZ, type, prio = 1) { surfaces.push({ minX, maxX, minZ, maxZ, type, prio }); }
export function surfaceAt(x, z) {
  let best = 'earth', bp = -1;
  for (const s of surfaces) if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ && s.prio > bp) { best = s.type; bp = s.prio; }
  return best;
}

/** Push a circle (x,z,r) out of every collider. Returns corrected {x,z}. */
export function resolve(x, z, r) {
  for (let iter = 0; iter < 2; iter++) {
    for (const c of colliders) {
      if (x + r < c.minX || x - r > c.maxX || z + r < c.minZ || z - r > c.maxZ) continue;
      const cx = Math.max(c.minX, Math.min(x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
      let dx = x - cx, dz = z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 > r * r) continue;
      if (d2 < 1e-8) {
        // centre is inside the box: push out along the shallowest axis
        const pl = x - c.minX, pr = c.maxX - x, pb = z - c.minZ, pf = c.maxZ - z;
        const m = Math.min(pl, pr, pb, pf);
        if (m === pl) x = c.minX - r; else if (m === pr) x = c.maxX + r; else if (m === pb) z = c.minZ - r; else z = c.maxZ + r;
      } else {
        const d = Math.sqrt(d2), push = r - d;
        x += dx / d * push; z += dz / d * push;
      }
    }
  }
  return { x, z };
}
export function blocked(x, z, r) {
  for (const c of colliders) if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) return true;
  return false;
}
