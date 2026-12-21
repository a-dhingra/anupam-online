import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, ShaderMaterial, GLSL3, DataTexture,
  FloatType, RGBAFormat, Mesh, Group, Color, Vector3, DoubleSide,
} from 'three';
import { tone } from './tone.js';

/* 120 strands of yarn. Every shape is a table of points (strand × position), stored in a texture.
   The graphics chip blends from one table to the next, so a whole untangling costs almost nothing. */
export const N = 120, P = 110;

// yarn colours; the fourth value of every point picks one. Two sets, from the same four colours:
// light yarn for dark grounds, dark yarn for light ones. 0 = ordinary, 1 = wrong, 2 = the result.
const YARN = {
  dark: ['#77b1d4', '#517891', '#f4fafe', '#90d5ff', '#57b9ff', '#d6eefb'],
  light: ['#77b1d4', '#57b9ff', '#1b2b36', '#517891', '#3e5d71', '#2b4252'],
};
const CREAM = 0, CORAL = 1, GOLD = 2;
const TARGET = 35; // the report cell being traced

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const mixn = (a, b, t) => a + (b - a) * t;
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Build a table from fn(strand, u, random) → [x, y, z, colour], with u running 0..1 along the strand. */
function table(fn) {
  const d = new Float32Array(N * P * 4);
  for (let i = 0; i < N; i++) {
    const r = rng(i * 977 + 13), c = Array.from({ length: 12 }, r);
    for (let k = 0; k < P; k++) d.set(fn(i, k / (P - 1), c), (i * P + k) * 4);
  }
  return d;
}

const TAU = Math.PI * 2;
export const shapes = {
  // the problem: a knot
  tangle: { data: table((i, u, c) => {
    const a = u * TAU;
    const w = (p, q, r) => Math.sin(a * (0.8 + c[p] * 1.5) + c[q] * TAU) * 0.72 + Math.sin(a * (1.8 + c[r] * 1.6) + c[p] * TAU) * 0.42;
    let x = w(0, 1, 2), y = w(3, 4, 5), z = w(6, 7, 8);
    const l = Math.hypot(x, y, z) || 1, k = (2.75 * Math.tanh(l * 0.95)) / l;
    const stray = i % 9 === 0 ? ease(0.82, 1, u) * 1.5 : 0; // a few loose ends
    const swell = 1 + stray * 0.2;
    x *= k * swell; y *= k * swell; z *= k * swell;
    const p = c[9] * TAU, q = c[10] * TAU; // turn each strand its own way, so the knot is round
    [x, y] = [x * Math.cos(p) - y * Math.sin(p), x * Math.sin(p) + y * Math.cos(p)];
    [y, z] = [y * Math.cos(q) - z * Math.sin(q), y * Math.sin(q) + z * Math.cos(q)];
    x *= 1.1;
    return [x, y, z, i % 5];
  }), wobble: 0.07, labels: [] },

  // the solution, when someone has told me theirs: a wound ball
  ball: { data: table((i, u, c) => {
    const a = u * TAU, inc = (i % 6) * 0.52 + 0.25, yaw = Math.floor(i / 20) * 0.9, off = ((i % 20) / 19 - 0.5) * 1.7;
    const R = 2.5 + (i % 6) * 0.035, r = Math.sqrt(R * R - off * off);
    let x = Math.cos(a) * r, y = Math.sin(a) * r, z = off;
    [y, z] = [y * Math.cos(inc) - z * Math.sin(inc), y * Math.sin(inc) + z * Math.cos(inc)];
    [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
    return [x, y, z, (i % 6) % 5];
  }), wobble: 0.01, labels: [] },

  // fifteen months, eight strands each, climbing
  roadmap: { data: table((i, u) => {
    const m = Math.floor(i / 8), s = i % 8, x0 = -4.5 + m * 0.6, y = -2.5 + m * 0.335;
    return [x0 + u * 0.6, y + (s - 3.5) * 0.062, (s % 2) * 0.05, m === 14 ? GOLD : m % 2 ? 3 : CREAM];
  }), wobble: 0.008, labels: [['Month 1', -4.5, -2.95, 'start'], ['Month 15', 4.5, 2.68, 'end']] },

  // 100 records meet a gate; 15 are bad, one slips through
  bad: { flow: 1, data: table((i, u, c) => {
    if (i >= 100) { // the other 20 strands are the gate
      const s = (i - 100) / 19, a = u * TAU;
      return [0.1 + Math.cos(a) * 0.16 + (s - 0.5) * 0.12, Math.sin(a) * 2.95, Math.cos(a) * 0.5 + (s - 0.5) * 0.3, GOLD];
    }
    const y = 2.6 - i * 0.0525, bad = i % 6 === 3 && i < 90, nth = Math.floor(i / 6), slip = nth === 6;
    const x = -4.6 + u * 9.2;
    if (!bad || slip) return [x, y, bad ? 0.08 : 0, bad ? CORAL : CREAM];
    const t = Math.max(0, (u - 0.5) / 0.5); // caught: falls away at the gate
    const fall = ease(0, 0.75, t);
    return [u < 0.5 ? x : -0.05 - t * 0.5 - Math.sin(t * 9 + nth) * 0.42 * fall, mixn(y, -3.15 + c[1] * 0.28, fall), 0.08 + fall * (0.55 + c[2] * 0.5), CORAL];
  }), wobble: 0.01, labels: [['85% right', -4.6, 2.95, 'start'], ['99% right', 4.6, 2.95, 'end'], ['caught', -1.4, -3.1, 'end']] },

  // one value in a report, traced back through its logic to the source data
  release: { flow: 1, data: table((i, u) => {
    if (i < 80) { // the report: a grid of cells, each a small box
      const col = i % 10, row = Math.floor(i / 10), x = 1.15 + col * 0.36, y = 2.1 - row * 0.6;
      const hit = i === TARGET, p = u * 4, side = Math.floor(Math.min(p, 3.999)), f = p - side, w = hit ? 0.36 : 0.28, h = hit ? 0.5 : 0.4;
      const [cx, cy] = [[f * w, 0], [w, f * h], [w - f * w, h], [0, h - f * h]][side];
      return [x - (hit ? 0.04 : 0) + cx, y - h / 2 + cy, hit ? 0.18 : 0, hit ? GOLD : CREAM];
    }
    // the lineage: three sources, wound into one piece of logic, then into the value
    const s = i - 80, src = s % 3, ys = 2.1 - src * 2.1, tx = 1.15 + (TARGET % 10) * 0.36, ty = 2.1 - Math.floor(TARGET / 10) * 0.6;
    const bez = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
    const first = u < 0.5, v = first ? u * 2 : (u - 0.5) * 2;
    const x = first ? bez(-4.6, -3.2, -2.5, -1.1, v) : bez(-1.1, 0.1, tx - 1.4, tx, v);
    const y = first ? bez(ys, ys, 0, 0, v) : bez(0, 0, ty, ty, v);
    const spread = first ? 0.06 + Math.sin(Math.PI * v) * 0.12 : Math.sin(Math.PI * v) * 0.16 * (1 - v * 0.6);
    const a = s * 2.4 + u * 26, coil = Math.exp(-(((u - 0.5) / 0.045) ** 2)) * 0.3, b = u * 70 + s * 0.5; // the logic: a tight coil
    return [x + Math.sin(b) * coil * 0.5, y + Math.cos(a) * spread + Math.cos(b) * coil, Math.sin(a) * spread + Math.sin(b) * coil + (first ? 0 : Math.sin(Math.PI * v) * 0.35), first ? 4 : GOLD];
  }), wobble: 0.006, labels: [['Source data', -4.6, 2.65, 'start'], ['Logic', -1.1, -0.55, 'start'], ['300 reports', 4.75, 2.75, 'end']] },

  // 85 controls: 55 standing already, 30 added; the rest tie them together
  regulator: { data: table((i, u) => {
    if (i >= 85) { const s = i - 85; return [-4.6 + u * 9.2, -2.2 + (s % 7) * 0.05 - 0.15, (Math.floor(s / 7) - 2) * 0.1, 5]; }
    const added = i >= 55, x = -4.5 + i * 0.1 + (added ? 0.45 : 0) ;
    return [x, -2.1 + u * 3.9 + (added ? 0.35 : 0), Math.sin(i * 1.7) * 0.05, added ? GOLD : CREAM];
  }), wobble: 0.008, labels: [['55 controls', -4.5, 2.25, 'start'], ['30 more', 4.4, 2.6, 'end'], ['0 audit findings', -4.5, -2.75, 'start']] },

  // five bundles become one
  match: { data: table((i, u) => {
    const b = i % 5, s = Math.floor(i / 5), a = (s / 24) * TAU * 3, r = 0.08 + (s / 24) * 0.3, j = ease(0.28, 0.68, u);
    const ga = i * 2.399, gr = 0.052 * Math.sqrt(i);
    return [-4.6 + u * 9.2, mixn((2 - b) * 1.25 + Math.sin(a + u * 3) * r, Math.sin(ga + u * 2.4) * gr, j), mixn(Math.cos(a + u * 3) * r, Math.cos(ga + u * 2.4) * gr, j), u < 0.48 + s * 0.004 ? [0, 1, 3, 4, 5][b] : GOLD];
  }), wobble: 0.01, labels: [['5 systems', -4.6, 3.2, 'start'], ['1 golden source', 4.6, 0.95, 'end']] },

  // 120 applications, each with its own wave, settle into one
  language: { flow: 1, data: table((i, u, c) => {
    const j = 1 - ease(0.3, 0.62, u), y = 2.75 - i * 0.0462;
    const own = Math.sin(u * TAU * (2 + c[0] * 5) + c[1] * TAU) * (0.3 + c[2] * 0.6) * j;
    return [-4.6 + u * 9.2, y * mixn(1, 0.86, j) + own, (c[3] - 0.5) * 1.8 * j, j > 0.4 ? i % 5 : CREAM];
  }), wobble: 0.01, labels: [['120 applications', -4.6, 3.25, 'start'], ['One protocol', 4.6, 3.1, 'end']] },
};

const vert = /* glsl */ `
  in float aPoint; in float aSide; in float aStrand;
  uniform sampler2D uFrom, uTo; uniform float uT, uTime, uWobble, uShadow, uRadius, uSweep;
  uniform vec3 uYarn[6];
  out float vSide; out float vAlong; out vec3 vColor; out vec3 vAcross; out vec3 vFacing;
  float stagger(float s, float k) {
    // each strand starts at its own moment; flowing shapes instead sweep in from left to right
    float d = mix(fract(sin(s * 12.9898) * 43758.5453), k / ${P - 1}.0, uSweep) * 0.45;
    float t = clamp((uT - d) / 0.55, 0.0, 1.0);
    return t * t * t * (t * (6.0 * t - 15.0) + 10.0);
  }
  vec3 at(float k, float t) {
    ivec2 id = ivec2(int(clamp(k, 0.0, ${P - 1}.0)), int(aStrand));
    vec3 p = mix(texelFetch(uFrom, id, 0).xyz, texelFetch(uTo, id, 0).xyz, t);
    p.z += sin(t * 3.14159) * (fract(aStrand * 0.618) - 0.3) * 3.2;         // strands lift past each other
    // the gentle sway travels along each strand: leftward by default, rightward on flowing shapes
    float a = k * 0.09 * (1.0 - 2.0 * uSweep) + aStrand * 1.7;
    return p + uWobble * vec3(sin(uTime * 0.8 + a), cos(uTime * 0.7 + a * 1.3), sin(uTime * 0.6 + a * 0.8));
  }
  void main() {
    float t = stagger(aStrand, aPoint);
    vec3 p = at(aPoint, t);
    vec3 d = at(aPoint + 1.0, t) - at(aPoint - 1.0, t);
    ivec2 id = ivec2(int(aPoint), int(aStrand));
    vColor = mix(uYarn[int(texelFetch(uFrom, id, 0).w + 0.5)], uYarn[int(texelFetch(uTo, id, 0).w + 0.5)], t);
    vec4 w = modelMatrix * vec4(p, 1.0);
    vec3 dir = normalize(mat3(modelMatrix) * d + vec3(1e-5, 0.0, 0.0));
    if (uShadow > 0.5) { w.xyz = vec3(w.x + 0.35 + (w.z + 3.4) * 0.12, w.y - 0.45 - (w.z + 3.4) * 0.14, -3.4); dir = normalize(vec3(dir.xy, 0.0) + vec3(1e-5, 0.0, 0.0)); }
    vec3 eye = normalize(cameraPosition - w.xyz);
    vec3 across = normalize(cross(dir, eye) + vec3(0.0, 1e-5, 0.0));
    w.xyz += across * aSide * uRadius * (uShadow > 0.5 ? 1.25 : 1.0);
    vSide = aSide; vAlong = aPoint; vAcross = across; vFacing = eye;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const frag = /* glsl */ `
  precision highp float;
  in float vSide; in float vAlong; in vec3 vColor; in vec3 vAcross; in vec3 vFacing;
  uniform float uShadow, uFlow, uTime; uniform vec3 uGround;
  out vec4 color;
  void main() {
    if (uShadow > 0.5) { color = vec4(uGround * 0.78, 1.0); return; }
    vec3 n = normalize(vAcross * vSide + vFacing * sqrt(max(0.0, 1.0 - vSide * vSide)));
    float light = 0.62 + 0.5 * max(0.0, dot(n, normalize(vec3(-0.35, 0.8, 0.6))));
    float ply = 0.93 + 0.07 * sin(vAlong * 5.5 + vSide * 2.4);                // the twist in the yarn
    float edge = mix(0.72, 1.0, smoothstep(0.0, 0.55, 1.0 - abs(vSide)));
    float pulse = pow(0.5 + 0.5 * sin(vAlong * 0.32 - uTime * 2.6), 8.0);  // light running left to right
    color = vec4(mix(uGround * 0.6, vColor, edge) * light * ply * (1.0 + uFlow * 0.15 * pulse), 1.0);  // a faint glow, not a beam
  }`;

export function createThreads(canvas, still) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // colours are authored as they should appear, so skip conversion both ways
  gl.outputColorSpace = 'srgb-linear';
  const plain = (hex) => { const n = parseInt(hex.slice(1), 16); return new Color().setRGB((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 'srgb-linear'); };
  const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 1, 80), rig = new Group();
  scene.add(rig);

  const geo = new BufferGeometry(), V = N * P * 2;
  const pt = new Float32Array(V), side = new Float32Array(V), strand = new Float32Array(V), index = [];
  for (let i = 0, v = 0; i < N; i++) for (let k = 0; k < P; k++) {
    for (const s of [-1, 1]) { pt[v] = k; side[v] = s; strand[v++] = i; }
    if (k < P - 1) { const a = (i * P + k) * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  geo.setAttribute('position', new BufferAttribute(new Float32Array(V * 3), 3));
  geo.setAttribute('aPoint', new BufferAttribute(pt, 1));
  geo.setAttribute('aSide', new BufferAttribute(side, 1));
  geo.setAttribute('aStrand', new BufferAttribute(strand, 1));
  geo.setIndex(index);

  const tex = (d) => { const t = new DataTexture(d, P, N, RGBAFormat, FloatType); t.needsUpdate = true; return t; };
  const from = tex(shapes.tangle.data.slice()), to = tex(shapes.tangle.data.slice());
  const shared = {
    uFrom: { value: from }, uTo: { value: to }, uT: { value: 1 }, uTime: { value: 0 }, uWobble: { value: 0.07 }, uRadius: { value: 0.034 }, uSweep: { value: 0 }, uFlow: { value: 0 },
    uYarn: { value: YARN.dark.map(plain) }, uGround: { value: plain('#1b2b36') },
  };
  const make = (shadow) => {
    const m = new Mesh(geo, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: vert, fragmentShader: frag, side: DoubleSide, uniforms: { ...shared, uShadow: { value: shadow } } }));
    m.frustumCulled = false;
    rig.add(m);
  };
  make(1); make(0);

  let current = 'tangle', speed = 1, held = null, time = 0;
  let yarnTo = YARN.dark.map(plain);
  const groundTo = plain('#1b2b36'), spin = { y: 0, x: 0, vy: 0 }, lean = { x: 0, y: 0 };
  let ratio = Math.min(devicePixelRatio || 1, 2);
  let W = 1, H = 1, area = { x: 0, y: 0, w: 1, h: 1 }, zoomed = 0;

  const staggered = (i, k, T) => { // same curve as the shader, for catching a half-finished move
    const s = Math.sin(i * 12.9898) * 43758.5453, d = mixn(s - Math.floor(s), k / (P - 1), shared.uSweep.value) * 0.45;
    const t = Math.min(1, Math.max(0, (T - d) / 0.55));
    return t * t * t * (t * (6 * t - 15) + 10);
  };
  function freeze() {
    const a = from.image.data, b = to.image.data, T = shared.uT.value;
    for (let i = 0; i < N; i++) for (let k = 0; k < P; k++) {
      const t = staggered(i, k, T), o = (i * P + k) * 4;
      for (let q = 0; q < 3; q++) a[o + q] = mixn(a[o + q], b[o + q], t);
      if (t > 0.5) a[o + 3] = b[o + 3];
    }
    from.needsUpdate = true;
  }

  const api = {
    renderer: gl,
    get shape() { return current; },
    get settled() { return shared.uT.value >= 1; },
    /** Move to a shape. With `hold`, progress is driven by setProgress instead of time. */
    to(name, { hold = false, seconds = 2.4, from: start } = {}) {
      if (start) { from.image.data.set(shapes[start].data); from.needsUpdate = true; } else freeze();
      to.image.data.set(shapes[name].data); to.needsUpdate = true;
      current = name; held = hold ? 0 : null; speed = 1 / seconds; shared.uSweep.value = shapes[name].flow ?? 0;
      shared.uT.value = still && !hold ? 1 : 0;
    },
    setProgress(v) { held = v; },
    ground(hex, now) {
      groundTo.copy(plain(hex)); yarnTo = YARN[tone(hex) === 'dark' ? 'dark' : 'light'].map(plain);
      if (now || still) { shared.uGround.value.copy(groundTo); shared.uYarn.value.forEach((c, i) => c.copy(yarnTo[i])); }
    },
    /** The part of the canvas, in pixels, that the yarn should fill. */
    layout(w, h, free) {
      W = w; H = h; area = free;
      gl.setPixelRatio(ratio);
      gl.setSize(w, h, false);
      camera.aspect = w / h;
      const cx = free.x + free.w / 2, cy = free.y + free.h / 2;
      camera.setViewOffset(w, h, w / 2 - cx, h / 2 - cy, w, h);
      camera.updateProjectionMatrix();
    },
    /** Fewer pixels for slower graphics chips. */
    lighter() { if (ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); this.layout(W, H, area); } },
    turn(dx, dy) { if (current === 'tangle' || current === 'ball') { spin.y += dx * 0.008; spin.x = Math.max(-0.9, Math.min(0.9, spin.x + dy * 0.006)); spin.vy = dx * 0.4; } },
    point(x, y) { lean.x = still ? 0 : x; lean.y = still ? 0 : y; },
    /** Screen position of a point in the yarn's own space, for labels. */
    project(x, y) { const v = new Vector3(x, y, 0).applyMatrix4(rig.matrixWorld).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; },
    frame(dt) {
      time += still ? 0 : dt;
      const u = shared;
      if (held === null) u.uT.value = Math.min(1, u.uT.value + dt * speed);
      else u.uT.value += (held - u.uT.value) * (still ? 1 : Math.min(1, dt * 3));
      u.uTime.value = time;
      const loose = current === 'tangle' || current === 'ball';
      u.uWobble.value += (shapes[current].wobble - u.uWobble.value) * Math.min(1, dt * 2);
      u.uFlow.value += ((still ? 0 : shapes[current].flow ?? 0) * (u.uT.value >= 1 ? 1 : 0) - u.uFlow.value) * Math.min(1, dt * 2);
      u.uGround.value.lerp(groundTo, Math.min(1, dt * 3));
      u.uYarn.value.forEach((c, i) => c.lerp(yarnTo[i], Math.min(1, dt * 3)));
      // knots turn freely; charts face the reader
      spin.vy *= Math.exp(-dt * 2);
      if (loose && !still) spin.y += dt * (0.12 + spin.vy);
      const k = still ? 1 : Math.min(1, dt * 3.2);
      if (!loose) { spin.y = Math.atan2(Math.sin(spin.y), Math.cos(spin.y)); spin.y += (-0.16 + lean.x * 0.14 - spin.y) * k; spin.x += (0.06 + lean.y * 0.07 - spin.x) * k; }
      rig.rotation.set(spin.x, spin.y, 0);
      // stand back far enough for the shape to fit its part of the screen
      const size = loose ? [7.4, 6.6] : [10.1, 7.4], vh = 2 * Math.tan((camera.fov * Math.PI) / 360);
      const dist = Math.max(size[0] / (vh * (H ? area.w / H : 1)), size[1] / (vh * (area.h / H || 1)));
      zoomed = zoomed && !still ? zoomed + (dist - zoomed) * Math.min(1, dt * 3) : dist;
      camera.position.set(0, 0, zoomed);
      rig.updateMatrixWorld();
      gl.render(scene, camera);
    },
    settle() { zoomed = 0; spin.y = current === 'tangle' || current === 'ball' ? spin.y : -0.16; spin.x = 0.06; if (held === null) shared.uT.value = 1; shared.uGround.value.copy(groundTo); shared.uYarn.value.forEach((c, i) => c.copy(yarnTo[i])); },
  };
  return api;
}
