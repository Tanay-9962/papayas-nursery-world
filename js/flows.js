// Flows: animated dashed ribbons just above the ground — customers (green), staff & goods (orange), stock (grey).
import * as THREE from 'three';

const FLOWS = [
  { color: '#019645', speed: 1.4, pts: [[1, 39], [1, 29], [12, 26.2], [18.5, 26.2], [12, 25.0], [1.5, 24.6], [1.5, 18.75], [16.6, 18.75], [31.3, 18.9], [35.5, 18.5], [35.5, 8], [31.3, 0], [31.3, -21.8], [0, -21.8], [-38.5, -21.8], [-40, -12], [-47, -12], [-40.5, -8], [-38.6, 2], [-38.6, 24.6], [-10, 24.8], [12, 25.3], [18.5, 26.4], [12, 26.8], [1.5, 29], [1.5, 39]] },
  { color: '#E07A1F', speed: 1.1, pts: [[53, -25], [40, -22.2], [31.3, -22.2], [31.3, -4.3], [16.6, -4.3], [16.6, 12]] },
  { color: '#E07A1F', speed: 1.1, pts: [[17, 25.6], [6, 25.8], [2, 30], [2, 36.5], [6.4, 39]] },
  { color: '#8a8a86', speed: 0.9, pts: [[64.5, 39], [64.5, 34], [69, 30], [69, 10], [69, -14], [62, -22], [56, -25]] },
];

export class Flows {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group);
    this.uniforms = { uTime: { value: 0 } };
    for (const f of FLOWS) {
      const pos = [], uv = [], idx = [];
      let acc = 0;
      const P = f.pts.map(([x, z]) => new THREE.Vector2(x, z));
      for (let i = 0; i < P.length; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
        const dir = b.clone().sub(a).normalize(), n = new THREE.Vector2(-dir.y, dir.x).multiplyScalar(0.45);
        if (i > 0) acc += P[i].distanceTo(P[i - 1]);
        pos.push(P[i].x + n.x, 0.22, P[i].y + n.y, P[i].x - n.x, 0.22, P[i].y - n.y);
        uv.push(acc, 0, acc, 1);
        if (i > 0) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uTime: this.uniforms.uTime, uColor: { value: new THREE.Color(f.color) }, uSpeed: { value: f.speed } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform float uTime; uniform vec3 uColor; uniform float uSpeed; varying vec2 vUv;
          void main(){ float d = fract(vUv.x * 0.55 - uTime * uSpeed * 0.55); float dash = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.5, 0.58, d));
            float edge = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
            // arrow-ish head at the front of each dash
            gl_FragColor = vec4(uColor * 1.15, dash * edge * 0.92); }`,
      });
      const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 5; mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }
  set visible(v) { this.group.visible = v; }
  get visible() { return this.group.visible; }
  update(t) { if (this.group.visible) this.uniforms.uTime.value = t; }
}
