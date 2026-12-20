import * as THREE from 'three';
import { C, mat, box, mesh, rng } from './kit.js';

// Each builder returns a group about 2 units across, resting on y = 0.
// `ex` is where a part travels to when the object comes apart.
const part = (g, m, ex) => { m.userData.home = m.position.clone(); m.userData.ex = new THREE.Vector3(...ex); g.add(m); return m; };
const M = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = mesh(geo, c, x, y, z); m.rotation.set(rx, ry, rz); return m; };
const cyl = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r) => new THREE.SphereGeometry(r, 28, 20);
const PI = Math.PI;

const builders = {
  racer() {
    const g = new THREE.Group(), red = mat(0xe23a4e, { roughness: 0.3 }), dark = mat(0x1b2023);
    part(g, M(box(2.3, 0.34, 1, 0.14), red, 0, 0.42, 0), [0, 0.1, 0]);
    part(g, M(box(0.9, 0.36, 0.78, 0.15), dark, -0.1, 0.74, 0), [0, 0.95, 0]);
    part(g, M(box(0.62, 0.14, 0.84, 0.06), red, 0.8, 0.62, 0), [0.75, 0.5, 0]);
    const wing = new THREE.Group();
    wing.position.set(-1.02, 0.86, 0);
    mesh(box(0.34, 0.07, 1.15, 0.03), red, 0, 0.1, 0, wing);
    for (const z of [-0.4, 0.4]) mesh(box(0.08, 0.28, 0.06, 0.02), dark, 0, -0.06, z, wing);
    part(g, wing, [-0.6, 0.65, 0]);
    for (const x of [-0.72, 0.74]) for (const z of [-0.56, 0.56]) {
      const w = new THREE.Group();
      w.position.set(x, 0.3, z);
      w.add(M(cyl(0.3, 0.3, 0.24), dark, 0, 0, 0, PI / 2), M(cyl(0.15, 0.15, 0.26, 6), C.gold, 0, 0, 0, PI / 2));
      part(g, w, [Math.sign(x) * 0.35, 0, Math.sign(z) * 0.75]);
    }
    for (const z of [-0.22, 0.22]) part(g, M(cyl(0.09, 0.12, 0.4), C.steel, -1.2, 0.42, z, 0, 0, PI / 2), [-0.7, 0, z]);
    return g;
  },
  plane() {
    const g = new THREE.Group(), body = mat(0xdde5ea, { roughness: 0.35 }), blue = mat(0x3f78b5, { roughness: 0.4 });
    const y = 0.85;
    part(g, M(cyl(0.24, 0.27, 1.7), body, 0, y, 0, 0, 0, PI / 2), [0, 0, 0]);
    part(g, M(new THREE.ConeGeometry(0.24, 0.7, 28), blue, 1.2, y, 0, 0, 0, -PI / 2), [0.75, 0, 0]);
    const can = M(ball(0.22), mat(0x21465c, { roughness: 0.12 }), 0.4, y + 0.2, 0); can.scale.set(1.7, 0.9, 0.8);
    part(g, can, [0.1, 0.65, 0]);
    for (const k of [-1, 1]) {
      const s = new THREE.Shape([[0.45, 0], [-0.62, 0], [-0.75, 1.1], [-0.35, 1.1]].map(([a, b]) => new THREE.Vector2(a, b * k)));
      part(g, M(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), blue, 0, y, 0.2 * k, PI / 2), [0, 0, 0.7 * k]);
      const t = new THREE.Shape([[0.2, 0], [-0.3, 0], [-0.4, 0.5], [-0.15, 0.5]].map(([a, b]) => new THREE.Vector2(a, b * k)));
      part(g, M(new THREE.ExtrudeGeometry(t, { depth: 0.05, bevelEnabled: false }), body, -0.7, y, 0.2 * k, PI / 2), [-0.55, 0, 0.45 * k]);
    }
    const f = new THREE.Shape([[0.25, 0], [-0.3, 0], [-0.42, 0.62], [-0.15, 0.62]].map(([a, b]) => new THREE.Vector2(a, b)));
    part(g, M(new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: false }), blue, -0.6, y + 0.2, -0.025), [-0.35, 0.6, 0]);
    part(g, M(cyl(0.2, 0.25, 0.3), 0x2b3236, -0.98, y, 0, 0, 0, -PI / 2), [-0.75, 0, 0]);
    part(g, M(cyl(0.05, 0.3, 0.6), C.steel, 0, 0.3, 0), [0, -0.1, 0]);
    return g;
  },
  ant() {
    const g = new THREE.Group(), shell = mat(0x2d2f55, { roughness: 0.28 }), y = 0.62;
    const ab = M(ball(0.48), shell, -0.75, y + 0.1, 0); ab.scale.set(1.25, 0.95, 1);
    part(g, ab, [-0.75, 0.2, 0]);
    part(g, M(ball(0.28), shell, 0, y, 0), [0, 0.1, 0]);
    const head = new THREE.Group(); head.position.set(0.6, y + 0.08, 0);
    head.add(M(ball(0.33), shell, 0, 0, 0));
    for (const z of [-0.17, 0.17]) {
      head.add(M(ball(0.09), 0xf6f8f7, 0.23, 0.12, z));
      head.add(M(cyl(0.03, 0.03, 0.6, 8), 0x9dcb4a, 0.2, 0.46, z, z * 2, 0, -0.5));
      head.add(M(ball(0.07), 0x9dcb4a, 0.35, 0.74, z * 1.9));
    }
    part(g, head, [0.7, 0.2, 0]);
    for (const k of [-1, 1]) for (const i of [-1, 0, 1]) {
      const leg = new THREE.Group(); leg.position.set(i * 0.2, y, 0.18 * k); leg.rotation.y = -i * 0.55 * k;
      leg.add(M(cyl(0.045, 0.045, 0.62, 8), shell, 0, 0.16, 0.26 * k, k * 1.05));
      leg.add(M(cyl(0.045, 0.025, 0.98, 8), shell, 0, -0.14, 0.68 * k, -k * 0.38));
      part(g, leg, [i * 0.35, 0, 0.6 * k]);
    }
    return g;
  },
  alien() {
    const g = new THREE.Group(), green = mat(0x69b84c, { roughness: 0.45 }), pale = mat(0xd4efae), pink = mat(0xe05aa8);
    const b = M(ball(0.46), green, 0, 0.82, 0); b.scale.y = 1.15; part(g, b, [0, 0, 0]);
    const belly = M(ball(0.33), pale, 0, 0.78, 0.2); part(g, belly, [0, -0.05, 0.75]);
    const h = M(ball(0.56), green, 0, 1.62, 0); h.scale.y = 0.85; part(g, h, [0, 0.55, 0]);
    for (const [x, y] of [[-0.27, 1.68], [0.27, 1.68], [0, 1.88]]) {
      const e = new THREE.Group(); e.position.set(x, y, 0.42);
      e.add(M(ball(0.15), 0xffffff, 0, 0, 0), M(ball(0.075), 0x2a1640, 0, 0, 0.1));
      part(g, e, [x * 1.4, 0.75 + (x ? 0 : 0.35), 0.6]);
    }
    for (const k of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(0.22 * k, 2.02, 0);
      a.add(M(cyl(0.03, 0.03, 0.5, 8), green, 0.08 * k, 0.2, 0, 0, 0, -0.35 * k), M(ball(0.09), pink, 0.18 * k, 0.46, 0));
      part(g, a, [0.35 * k, 0.95, 0]);
      part(g, M(new THREE.CapsuleGeometry(0.09, 0.5, 6, 14), green, 0.6 * k, 1.05, 0, 0, 0, -0.95 * k), [0.6 * k, 0.1, 0]);
      part(g, M(new THREE.CapsuleGeometry(0.13, 0.2, 6, 14), green, 0.22 * k, 0.22, 0.04), [0.25 * k, -0.1, 0]);
    }
    return g;
  },
  can() {
    const g = new THREE.Group(), tin = mat(0xcfd6d4, { metalness: 0.75, roughness: 0.3 }), yellow = mat(0xf0c020, { roughness: 0.9 });
    part(g, M(cyl(0.6, 0.6, 1.3, 40), tin, 0, 0.67, 0), [0, 0, 0]);
    part(g, M(new THREE.CylinderGeometry(0.615, 0.615, 0.9, 40, 1, true), mat(0xd8582f, { side: THREE.DoubleSide }), 0, 0.67, 0), [0, 0, 0.95]);
    part(g, M(cyl(0.58, 0.58, 0.05, 40), tin, -0.35, 1.62, 0, 0, 0, 0.95), [-0.65, 0.5, 0]);
    const r = rng(3);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.9, q = 0.15 + r() * 0.35;
      part(g, M(ball(0.2 + r() * 0.16), yellow, Math.cos(a) * q, 1.45 + i * 0.085, Math.sin(a) * q), [Math.cos(a) * 0.75, 0.35 + r() * 0.6, Math.sin(a) * 0.75]);
    }
    return g;
  },
  knot() {
    const g = new THREE.Group();
    part(g, M(new THREE.TorusKnotGeometry(0.52, 0.17, 160, 22), mat(0xe9eef0, { metalness: 1, roughness: 0.12 }), 0, 1.1, 0), [0, 0.1, 0]);
    const r = rng(5), hues = [0x7c9cff, 0xff7ab8, 0x68d6c2, 0xf2ac14];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, y = 0.45 + r() * 1.2;
      part(g, M(new THREE.OctahedronGeometry(0.16 + r() * 0.08), mat(hues[i % 4], { roughness: 0.25 }), Math.cos(a) * 1.05, y, Math.sin(a) * 1.05), [Math.cos(a) * 0.7, (y - 1) * 0.8, Math.sin(a) * 0.7]);
    }
    part(g, M(cyl(0.7, 0.8, 0.16, 48), C.machine, 0, 0.08, 0), [0, -0.1, 0]);
    return g;
  },
  canvas() {
    const g = new THREE.Group(), wood = mat(0x2a2f2d);
    const c = document.createElement('canvas'); c.width = 512; c.height = 384;
    const x = c.getContext('2d'); x.fillStyle = '#fbfaf5'; x.fillRect(0, 0, 512, 384);
    const r = rng(11); x.lineWidth = 1.1;
    for (let i = 0; i < 520; i++) {
      let px = r() * 512, py = r() * 384; x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 46; k++) { const a = Math.sin(px * 0.011) * 1.9 + Math.cos(py * 0.014 + px * 0.004) * 1.7; px += Math.cos(a) * 3; py += Math.sin(a) * 3; x.lineTo(px, py); }
      x.strokeStyle = `rgba(${40 + r() * 30},${85 + r() * 40},${130 + r() * 40},.42)`; x.stroke();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    part(g, M(new THREE.BoxGeometry(2, 1.5, 0.05), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), 0, 1.08, 0), [0, 0.05, 0.75]);
    part(g, M(box(2, 1.5, 0.06, 0.02), 0xd9c9a6, 0, 1.08, -0.07), [0, 0.05, -0.45]);
    for (const k of [-1, 1]) {
      part(g, M(box(0.13, 1.76, 0.2, 0.03), wood, 1.06 * k, 1.08, 0), [0.5 * k, 0.05, 0]);
      part(g, M(box(2, 0.13, 0.2, 0.03), wood, 0, 1.08 + 0.81 * k, 0), [0, 0.45 * k + 0.05, 0]);
    }
    return g;
  },
  camera() {
    const g = new THREE.Group(), black = mat(0x24282b, { roughness: 0.55 }), glass = mat(0x315b7c, { roughness: 0.08, metalness: 0.4 });
    part(g, M(box(1.7, 1.05, 0.62, 0.14), black, 0, 0.56, 0), [0, 0, -0.25]);
    part(g, M(box(0.62, 0.3, 0.5, 0.08), black, 0, 1.2, 0), [0, 0.5, -0.2]);
    part(g, M(box(0.3, 0.9, 0.2, 0.08), 0x3d4347, -0.72, 0.55, 0.32), [-0.6, 0, 0.1]);
    part(g, M(cyl(0.1, 0.1, 0.12), C.bad, -0.6, 1.14, 0.05), [-0.25, 0.6, 0]);
    [[0.46, 0.3, 0.42, black, 0.5], [0.42, 0.1, 0.62, mat(C.gold, { metalness: 0.4 }), 0.85], [0.38, 0.22, 0.78, black, 1.2], [0.31, 0.04, 0.91, glass, 1.6]]
      .forEach(([rad, d, z, m, e]) => part(g, M(cyl(rad, rad, d, 40), m, 0.1, 0.56, z, PI / 2), [0, 0, e]));
    return g;
  },
};

export function createWorkshop(scene, ids) {
  const X = 100;
  const bench = new THREE.Group();
  bench.position.x = X;
  scene.add(bench);
  mesh(box(17.5, 0.5, 5.2, 0.12), 0xc79a63, 0, 2.05, 1, bench);
  mesh(box(17.5, 1.7, 2.6, 0.12), 0xd8b07c, 0, 2.95, -1.9, bench);
  for (const x of [-7.8, 7.8]) mesh(box(0.7, 2, 5, 0.08), C.machine, x, 1, -0.2, bench);
  mesh(box(15, 0.3, 4, 0.08), C.machine, 0, 0.6, -0.2, bench);

  const spot = new THREE.Vector3(0, 6.3, 3.6); // where a picked-up object floats
  const items = ids.map((id, i) => {
    const g = builders[id]();
    const back = i >= 4, k = i % 4;
    const home = new THREE.Vector3(-6.3 + k * 4.2, back ? 3.8 : 2.3, back ? -1.9 : 1.6);
    const holder = new THREE.Group();
    holder.position.copy(home);
    holder.add(g);
    holder.userData.id = id;
    bench.add(holder);
    const parts = g.children.filter((p) => p.userData.ex);
    return { id, holder, g, parts, home, lift: 0, hover: 0, rest: -0.45 + (k % 2) * 0.25 };
  });

  let selected = ids[0], hovered = null, time = 0;
  return {
    root: bench, items, X,
    select(id) { selected = id; },
    hover(id) { hovered = id; },
    get selected() { return selected; },
    update(dt, active, instant) {
      time += dt;
      for (const it of items) {
        const want = active && it.id === selected ? 1 : 0;
        it.lift = instant ? want : it.lift + (want - it.lift) * Math.min(1, dt * 4.2);
        it.hover += ((hovered === it.id && !want ? 1 : 0) - it.hover) * Math.min(1, dt * 9);
        const e = it.lift * it.lift * (3 - 2 * it.lift);
        it.holder.position.lerpVectors(it.home, spot, e);
        it.holder.position.y += it.hover * 0.35 + Math.sin(time * 1.3) * 0.08 * e;
        it.holder.scale.setScalar(1 + e * 0.75);
        it.holder.rotation.y = it.rest + e * (0.2 + Math.sin(time * 0.45) * 0.75);
        it.holder.rotation.x = e * 0.12;
        const burst = smoothPast(e);
        for (const p of it.parts) p.position.copy(p.userData.home).addScaledVector(p.userData.ex, burst * (0.85 + Math.sin(time * 0.9) * 0.1));
      }
    },
  };
}
const smoothPast = (e) => Math.max(0, (e - 0.35) / 0.65);
