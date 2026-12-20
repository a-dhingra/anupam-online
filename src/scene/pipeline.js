import * as THREE from 'three';
import { C, mat, box, mesh, sign, smooth, lerp, clamp01, rng } from './kit.js';

// The line runs along +x. `s` is a record's distance along it.
const LANES = 5, PER_LANE = 136, N = LANES * PER_LANE;
const END = 68, SPACING = END / PER_LANE;
const NORM = 12.5, GATE = 29, M0 = 37, M1 = 48, RECON = 57.5;
const MIRROR_Z = -5.8; // the other side's books, run alongside for reconciliation
const BELT_Y = 1.5, SPEED = 3;
const BAD_RATE = 0.15, LEAK_RATE = 0.05; // 15% bad in, under 1% gets past the gate
const BIN = new THREE.Vector3(GATE + 4.5, 0, 10.2);

const OK = 0, BAD = 1, THROWN = 2, PASSED = 3, GONE = 4;
const laneZ = (lane, s) => (lane - 2) * lerp(2.3, 0.46, smooth(M0, M1, s));

export const TILES = 300;
const COLS = 25, ROWS = 12;

export function createPipeline(scene) {
  const rand = rng(7);
  const root = new THREE.Group();
  scene.add(root);

  /* ── machinery ── */
  const stripe = beltTexture();
  const beltMat = new THREE.MeshStandardMaterial({ color: C.belt, map: stripe, roughness: 0.85 });
  for (let l = 0; l < LANES; l++) {
    const z = laneZ(l, 0);
    mesh(box(M0 - 0.5, 0.22, 1.5), beltMat, (M0 + 0.5) / 2, BELT_Y - 0.12, z, root);
    for (const dz of [-0.84, 0.84]) mesh(box(M0 - 0.5, 0.34, 0.12), C.white, (M0 + 0.5) / 2, BELT_Y - 0.08, z + dz, root);
    for (const x of [2, 18, 27, 36]) mesh(box(0.2, BELT_Y - 0.2, 1.3), C.steel, x, (BELT_Y - 0.2) / 2, z, root);

    // hopper
    const tint = C.feeds[l];
    const cone = mesh(new THREE.CylinderGeometry(1.45, 0.62, 1.9, 4, 1, true), mat(tint, { side: THREE.DoubleSide }), 0, 6.1, z, root);
    cone.rotation.y = Math.PI / 4;
    mesh(box(2.1, 0.22, 2.1), tint, 0, 7.1, z, root);
    mesh(new THREE.CylinderGeometry(0.46, 0.46, 1, 20), C.white, 0, 4.8, z, root);
    for (const dx of [-0.85, 0.85]) mesh(box(0.14, 7, 0.14), C.steel, dx, 3.5, z - 1, root);
  }

  // funnel table where the five lanes become one
  const funnel = new THREE.Shape();
  const half = (x) => laneZ(4, x) + lerp(0.9, 0.36, smooth(M0, M1, x));
  for (let i = 0; i <= 24; i++) { const x = lerp(M0, M1, i / 24); funnel[i ? 'lineTo' : 'moveTo'](x, half(x)); }
  for (let i = 24; i >= 0; i--) { const x = lerp(M0, M1, i / 24); funnel.lineTo(x, -half(x)); }
  const table = mesh(new THREE.ExtrudeGeometry(funnel, { depth: 0.22, bevelEnabled: false }), C.machine, 0, BELT_Y, 0, root);
  table.rotation.x = Math.PI / 2;
  for (const x of [M0 + 3, M0 + 8]) mesh(box(0.3, BELT_Y - 0.2, half(x) * 1.7), C.steel, x, (BELT_Y - 0.2) / 2, 0, root);

  // the single golden line
  const mainLen = END - M1 + 0.5;
  mesh(box(mainLen, 0.26, 2.6), beltMat, M1 + mainLen / 2, BELT_Y - 0.14, 0, root);
  for (const dz of [-1.4, 1.4]) mesh(box(mainLen, 0.5, 0.16), mat(C.gold, { metalness: 0.35, roughness: 0.35 }), M1 + mainLen / 2, BELT_Y - 0.04, dz, root);
  for (const x of [M1 + 2, M1 + 9, M1 + 17]) mesh(box(0.3, BELT_Y - 0.2, 2.2), C.steel, x, (BELT_Y - 0.2) / 2, 0, root);

  // normaliser: mixed shapes go in, one shape comes out
  const norm = new THREE.Group();
  norm.position.x = NORM;
  root.add(norm);
  mesh(box(4, 2.3, 13.4, 0.18), C.white, 0, 3.75, 0, norm);
  mesh(box(4.1, 0.34, 13.5, 0.1), C.machine, 0, 2.62, 0, norm);
  for (const z of [-6.5, 6.5]) mesh(box(3.4, 2.6, 0.5, 0.1), C.machine, 0, 1.3, z, norm);
  const rollers = [];
  for (const x of [-2.35, 2.35]) {
    const r = mesh(new THREE.CylinderGeometry(0.36, 0.36, 12.6, 8), mat(C.gold, { metalness: 0.35, roughness: 0.35, flatShading: true }), x, 2.75, 0, norm);
    r.rotation.x = Math.PI / 2;
    rollers.push(r);
  }
  for (const z of [-4.6, -2.3, 0, 2.3, 4.6]) mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 20), C.steel, 0, 5.1, z, norm);
  const normSign = sign(3.7, 1.35, (c, w, h) => {
    c.fillStyle = '#12312a'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f2b01e'; c.font = `800 ${h * 0.46}px "Archivo Variable", sans-serif`; c.fillText('120 apps', w / 2, h * 0.36);
    c.fillStyle = '#fff'; c.font = `600 ${h * 0.21}px "Archivo Variable", sans-serif`; c.fillText('one shared format', w / 2, h * 0.76);
  });
  normSign.position.set(0, 3.8, 6.74);
  norm.add(normSign);

  // reconciliation: our records and the counterparty's, side by side
  mesh(box(16, 0.22, 2.6), beltMat, M1 + 8, BELT_Y - 0.12, MIRROR_Z, root);
  for (const dz of [-1.4, 1.4]) mesh(box(16, 0.5, 0.16), C.white, M1 + 8, BELT_Y - 0.04, MIRROR_Z + dz, root);
  for (const x of [M1 + 2, M1 + 14]) mesh(box(0.3, BELT_Y - 0.2, 2.2), C.steel, x, (BELT_Y - 0.2) / 2, MIRROR_Z, root);
  const recon = new THREE.Group();
  recon.position.x = RECON;
  root.add(recon);
  for (const z of [-8, -2.9, 2.2]) mesh(box(0.7, 4.4, 0.5, 0.1), C.machine, 0, 2.2, z, recon);
  mesh(box(0.9, 0.8, 10.9, 0.12), C.machine, 0, 4.6, -2.9, recon);
  const reconBoard = sign(5, 2, (c, w, h, matched, breaks) => {
    c.fillStyle = '#f6f8f7'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center';
    [['matched', matched, '#12312a', 0.27], ['breaks', breaks, breaks ? '#c92f12' : '#12312a', 0.75]].forEach(([t, v, col, x]) => {
      c.fillStyle = col; c.font = `800 ${h * 0.4}px "Archivo Variable", sans-serif`; c.fillText(v.toLocaleString('en-US'), w * x, h * 0.4);
      c.font = `600 ${h * 0.16}px "Archivo Variable", sans-serif`; c.fillText(t, w * x, h * 0.78);
    });
  });
  reconBoard.position.set(0, 6.3, 2.6);
  recon.add(reconBoard);
  mesh(box(5.3, 2.3, 0.2), C.machine, 0, 6.3, 2.48, recon);

  // gate
  const gate = new THREE.Group();
  gate.position.x = GATE;
  root.add(gate);
  for (const z of [-6.6, 6.6]) mesh(box(1.1, 5.2, 0.8, 0.12), C.machine, 0, 2.6, z, gate);
  mesh(box(1.3, 1, 14, 0.14), C.machine, 0, 5.4, 0, gate);
  const beamMat = new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 3.4), beamMat);
  beam.rotation.y = Math.PI / 2;
  beam.position.y = 3.2;
  gate.add(beam);
  const lampMat = new THREE.MeshStandardMaterial({ color: C.gold, emissive: C.gold, emissiveIntensity: 0.12 });
  for (const z of [-6.6, 6.6]) mesh(new THREE.SphereGeometry(0.34, 20, 14), lampMat, 0, 6.1, z, gate);
  const board = sign(4.6, 1.9, (c, w, h, on, caught) => {
    c.fillStyle = on ? '#12312a' : '#c92f12'; c.fillRect(0, 0, w, h);
    c.fillStyle = on ? '#f2b01e' : '#fff';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${h * 0.5}px "Archivo Variable", sans-serif`;
    c.fillText(on ? caught.toLocaleString('en-US') : 'OFF', w / 2, h * 0.38);
    c.fillStyle = '#fff'; c.font = `600 ${h * 0.17}px "Archivo Variable", sans-serif`;
    c.fillText(on ? 'bad records caught' : 'nothing is being checked', w / 2, h * 0.8);
  });
  board.position.set(0, 7.2, 6.9);
  gate.add(board);
  const back = mesh(box(4.9, 2.2, 0.2), C.white, 0, 7.2, 6.78, gate);
  mesh(box(0.3, 1.2, 0.3), C.steel, 0, 6, 6.6, gate);
  back.receiveShadow = false;

  // reject bin
  const bin = new THREE.Group();
  bin.position.copy(BIN);
  root.add(bin);
  const binMat = mat(C.white);
  mesh(box(4.4, 0.2, 3.4), binMat, 0, 0.1, 0, bin);
  for (const z of [-1.7, 1.7]) mesh(box(4.4, 1.7, 0.16), binMat, 0, 0.85, z, bin);
  for (const x of [-2.2, 2.2]) mesh(box(0.16, 1.7, 3.4), binMat, x, 0.85, 0, bin);
  const PILE = 150;
  const pile = new THREE.InstancedMesh(box(0.38, 0.38, 0.38, 0.05), mat(C.bad), PILE);
  pile.castShadow = true;
  const tmp = new THREE.Object3D();
  for (let i = 0; i < PILE; i++) {
    const layer = i / PILE;
    tmp.position.set((rand() - 0.5) * lerp(3.8, 2, layer), 0.35 + layer * 1.9, (rand() - 0.5) * lerp(2.8, 1.4, layer));
    tmp.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    tmp.updateMatrix();
    pile.setMatrixAt(i, tmp.matrix);
  }
  pile.count = 34;
  bin.add(pile);

  /* ── control room ── */
  const desk = new THREE.Group();
  desk.position.set(76, 0, 0);
  root.add(desk);
  mesh(box(17, 2.3, 4.2, 0.14), C.machine, 0.4, 1.15, 0, desk);
  mesh(box(0.3, 1.1, 3), mat(0x06100d), -8.05, 1.9, 0, desk); // slot the belt feeds
  mesh(box(17, 7.9, 0.4, 0.14), C.white, 0.4, 6.1, -1.75, desk);
  const tiles = new THREE.InstancedMesh(box(0.52, 0.46, 0.14, 0.05), new THREE.MeshStandardMaterial({ roughness: 0.5 }), TILES);
  tiles.castShadow = true;
  const tileState = Array.from({ length: TILES }, () => ({ broken: 0, turn: 0 }));
  const tilePos = (i) => [-7.45 + (i % COLS) * 0.654, 9.2 - Math.floor(i / COLS) * 0.57, -1.45];
  desk.add(tiles);
  const bars = [];
  for (let i = 0; i < 12; i++) {
    const b = mesh(box(0.8, 1, 0.8, 0.05), new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.4, metalness: 0.2 }), -6.6 + i * 1.27, 2.3, 1.1, desk);
    b.geometry.translate(0, 0.5, 0);
    bars.push(b);
  }

  // dispatch: finished work goes out of the door
  mesh(box(19, 0.26, 2.6), beltMat, 94.5, BELT_Y - 0.14, 0, root);
  for (const dz of [-1.4, 1.4]) mesh(box(19, 0.34, 0.14), C.white, 94.5, BELT_Y - 0.1, dz, root);
  for (const x of [88, 95, 101]) mesh(box(0.3, BELT_Y - 0.2, 2.2), C.steel, x, (BELT_Y - 0.2) / 2, 0, root);
  const labels = [['$1.5M+', 'roadmap funded'], ['2nd lien', 'flow launched'], ['AI + BI', 'dashboards live'], ['90 min', 'releases'], ['300+', 'reports watched']];
  const crates = labels.map(([big, small], i) => {
    const g = new THREE.Group();
    mesh(box(2.5, 2.1, 2.1, 0.09), mat(C.gold, { metalness: 0.15, roughness: 0.45 }), 0, 1.05, 0, g);
    const l = sign(2.1, 1.3, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#12211d'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `800 ${h * 0.38}px "Archivo Variable", sans-serif`; c.fillText(big, w / 2, h * 0.38);
      c.font = `600 ${h * 0.19}px "Archivo Variable", sans-serif`; c.fillText(small, w / 2, h * 0.76);
    });
    l.position.set(0, 1.08, 1.07);
    l.userData.redraw();
    g.add(l);
    g.userData.at = i * 3.8;
    root.add(g);
    return g;
  });
  const truck = new THREE.Group();
  truck.position.set(108.2, 0, 0);
  root.add(truck);
  const tw = mat(C.white);
  mesh(box(8.6, 0.3, 3.8), C.machine, 0, 1.2, 0, truck);
  mesh(box(8.6, 0.2, 3.8), tw, 0, 5.1, 0, truck);
  for (const z of [-1.85, 1.85]) mesh(box(8.6, 3.8, 0.14), tw, 0, 3.2, z, truck);
  mesh(box(0.16, 3.8, 3.7), tw, 4.25, 3.2, 0, truck);
  mesh(box(2.5, 2.9, 3.6, 0.3), C.gold, 5.8, 2.5, 0, truck);
  mesh(box(0.9, 1.1, 3.1, 0.1), mat(0x1c3a44, { roughness: 0.15 }), 6.75, 3.2, 0, truck);
  for (const x of [-2.6, -1, 5.6]) for (const z of [-1.6, 1.6]) {
    const w = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 28), 0x1b2421, x, 0.72, z, truck);
    w.rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.54, 20), C.steel, x, 0.72, z, truck).rotation.x = Math.PI / 2;
  }
  const side = sign(6, 1.5, (c, w, h) => {
    c.fillStyle = '#f6f8f7'; c.fillRect(0, 0, w, h); c.fillStyle = '#12312a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${h * 0.62}px "Archivo Variable", sans-serif`; c.fillText('Shipped', w / 2, h / 2);
  });
  side.position.set(0, 3.3, 1.94);
  truck.add(side);
  side.userData.redraw();

  /* ── records ── */
  const cubes = new THREE.InstancedMesh(box(1, 1, 1, 0.14), new THREE.MeshStandardMaterial({ roughness: 0.48 }), N);
  cubes.castShadow = true;
  cubes.frustumCulled = false;
  cubes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(cubes);
  const twins = new THREE.InstancedMesh(box(1, 1, 1, 0.14), mat(C.white), N);
  twins.castShadow = true;
  twins.frustumCulled = false;
  twins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(twins);
  const col = new THREE.Color(), gold = new THREE.Color(C.gold), red = new THREE.Color(C.bad);
  const feed = C.feeds.map((c) => new THREE.Color(c));
  const records = [];
  for (let i = 0; i < N; i++) {
    records.push({
      lane: i % LANES, s: Math.floor(i / LANES) * SPACING, state: OK, t: 0, pop: 0,
      jz: rand() - 0.5, jx: rand() - 0.5, rx: rand() * 6, ry: rand() * 6, size: lerp(0.3, 0.62, rand()), spin: rand() - 0.5,
    });
  }

  const stats = { gateOn: true, caught: 0, after: [], passedBad: 0 };
  const listeners = { stats: () => {}, wall: () => {} };
  const roll = (r) => { r.state = rand() < BAD_RATE ? BAD : OK; };
  // Fill the line as though it had already been running
  for (const r of records) {
    roll(r);
    if (r.s > GATE && r.state === BAD) r.state = rand() < LEAK_RATE ? PASSED : GONE;
  }
  for (let i = 0; i < 400; i++) stats.after.push(i % 133 ? 1 : 0);
  stats.caught = 34; stats.matched = 1240; stats.breaks = 0;

  function cross(r) {
    let good = 1;
    if (r.state === BAD) {
      if (stats.gateOn && !(!r.injected && rand() < LEAK_RATE)) {
        r.state = THROWN; r.t = 0; stats.caught++;
        flash = 1;
        pile.count = Math.min(PILE, pile.count + 1);
        dirty = true;
        return;
      }
      r.state = PASSED; good = 0;
    }
    stats.after.push(good);
    if (stats.after.length > 400) stats.after.shift();
    dirty = true;
  }

  let flash = 0, dirty = true, lastPublish = -1, time = 0, heat = 0, scan = -1;
  const quat = new THREE.Quaternion(), eul = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), m4 = new THREE.Matrix4();

  function place(r, i) {
    const s = r.s, mess = 1 - smooth(NORM - 1, NORM + 1.2, s);
    let size = lerp(0.4, r.size, mess), y, z, x = s + r.jx * 0.35 * mess, tilt = mess;
    z = laneZ(r.lane, s) + r.jz * 0.75 * mess;
    y = BELT_Y + size / 2;
    if (s < 3) { const f = s / 3; y += 4.2 * (1 - f * f); x = lerp(r.jx * 0.5, x, f); z = lerp(laneZ(r.lane, 0), z, f); }
    col.copy(feed[r.lane]).lerp(gold, smooth(M0 + 2, M1 - 1, s));
    if (r.state === BAD || r.state === PASSED || r.state === THROWN) { col.copy(red); size *= 1.12; }
    if (r.pop > 0) size *= 1 + r.pop * 0.55;
    if (r.state === THROWN) {
      const u = clamp01(r.t / 0.95);
      const z0 = laneZ(r.lane, GATE);
      x = lerp(GATE + 0.3, BIN.x + r.jx * 2, u);
      z = lerp(z0, BIN.z + r.jz * 1.6, u);
      y = lerp(BELT_Y + 0.3, 1.5, u) + Math.sin(u * Math.PI) * 3.4;
      tilt = 1 + u * 5;
      if (u >= 1) r.state = GONE;
    }
    if (r.state === GONE) size = 0;
    eul.set(r.spin * 1.2 * tilt, r.ry * mess + r.spin * tilt, r.spin * 0.9 * tilt);
    m4.compose(pos.set(x, y, z), quat.setFromEuler(eul), scl.setScalar(Math.max(size, 1e-4)));
    cubes.setMatrixAt(i, m4);
    cubes.setColorAt(i, col);
    // its twin in the other side's books
    const t = r.state === GONE || r.state === THROWN ? 0 : smooth(M1 + 0.5, M1 + 1.5, s) * (1 - smooth(M1 + 14.6, M1 + 15.6, s)) * 0.4;
    m4.compose(pos.set(s, BELT_Y + 0.2, z + MIRROR_Z), quat.identity(), scl.setScalar(Math.max(t, 1e-4)));
    twins.setMatrixAt(i, m4);
  }

  const tColor = new THREE.Color(), healthy = new THREE.Color(0x2f7d69), healthy2 = new THREE.Color(0x3f9480);
  function drawWall() {
    for (let i = 0; i < TILES; i++) {
      const t = tileState[i], [x, y, z] = tilePos(i);
      tmp.position.set(x, y, z + t.turn * 0.35);
      tmp.rotation.set(0, t.turn * Math.PI, 0);
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      tiles.setMatrixAt(i, tmp.matrix);
      tColor.copy((i * 7) % 3 ? healthy : healthy2).lerp(red, t.turn);
      const near = scan >= 0 ? Math.max(0, 1 - Math.abs((i % COLS) - scan) / 1.4) : 0;
      if (near) tColor.lerp(gold, near);
      tiles.setColorAt(i, tColor);
    }
    tiles.instanceMatrix.needsUpdate = true;
    tiles.instanceColor.needsUpdate = true;
  }

  let wait = 0, misled = false;
  const brokenCount = () => tileState.reduce((n, t) => n + t.broken, 0);
  function breakTiles(list) {
    for (const i of list) tileState[i].broken = 1;
    wait = 1.6; scan = -1;
    listeners.wall(`${brokenCount()} of 300 reports broken. Finding the cause…`);
  }

  function update(dt) {
    time += dt;
    stripe.offset.x -= dt * SPEED / 2;
    flash = Math.max(0, flash - dt * 3);
    for (let i = 0; i < N; i++) {
      const r = records[i], before = r.s;
      r.s += SPEED * dt;
      r.pop = Math.max(0, r.pop - dt * 1.6);
      if (r.state === THROWN) r.t += dt;
      if (before < GATE && r.s >= GATE) cross(r);
      if (before < RECON && r.s >= RECON && r.state !== GONE) { r.state === PASSED ? stats.breaks++ : stats.matched++; dirty = true; }
      if (r.s >= END) {
        if (r.state === PASSED) heat = Math.min(1, heat + 0.07);
        r.s -= END; r.pop = 0; r.injected = false; roll(r);
      }
      place(r, i);
    }
    cubes.instanceMatrix.needsUpdate = twins.instanceMatrix.needsUpdate = true;
    for (const r of rollers) r.rotation.y -= dt * 5;
    for (const c of crates) {
      const u = (c.userData.at = (c.userData.at + dt * 1.1) % 19);
      c.position.set(85.2 + u, BELT_Y, 0);
      c.scale.setScalar(Math.max(0.001, smooth(0, 1, u)));
    }
    cubes.instanceColor.needsUpdate = true;

    beamMat.opacity = stats.gateOn ? 0.2 + flash * 0.3 + Math.sin(time * 3) * 0.04 : 0;
    lampMat.color.set(stats.gateOn ? C.gold : C.bad);
    lampMat.emissive.set(stats.gateOn ? C.gold : C.bad);
    lampMat.emissiveIntensity = 0.12 + flash * 0.8;

    // bad data reaching the end makes the numbers wrong
    heat = Math.max(0, heat - dt * 0.12);
    const wrong = smooth(0.15, 0.7, heat);
    if (!brokenCount() && wrong > 0.6 && !misled) { misled = true; listeners.wall('Every report runs, but the numbers are wrong. Bad data got in: turn the gate back on.'); }
    if (misled && wrong < 0.1) { misled = false; if (!brokenCount()) listeners.wall('Clean data again. All 300 reports healthy.'); }
    bars.forEach((b, i) => {
      const h = 0.7 + i * 0.13 + Math.sin(time * 0.9 + i * 0.8) * 0.16;
      const junk = 0.3 + Math.abs(Math.sin(time * 3.1 + i * 2.4)) * 2.6;
      b.scale.y = lerp(h, junk, wrong);
      b.material.color.copy(gold).lerp(red, wrong);
    });

    // wall: break, wait, then a scan sweeps across and repairs
    if (brokenCount()) {
      if (wait > 0) { wait -= dt; if (wait <= 0) scan = -2; }
      else {
        scan += dt * 14;
        tileState.forEach((t, i) => { if (i % COLS < scan) t.broken = 0; });
        if (!brokenCount()) { misled = false; listeners.wall(heat > 0.5 ? 'Reports fixed.' : 'Found and fixed. All 300 reports healthy.'); };
      }
    } else if (scan > -1) { scan += dt * 14; if (scan > COLS + 2) scan = -1; }
    for (const t of tileState) t.turn += (t.broken - t.turn) * Math.min(1, dt * 7);
    drawWall();

    if (dirty && time - lastPublish > 0.25) publish();
  }

  function publish() {
    dirty = false; lastPublish = time;
    board.userData.redraw(stats.gateOn, stats.caught);
    reconBoard.userData.redraw(stats.matched, stats.breaks);
    normSign.userData.redraw();
    const acc = stats.after.reduce((a, b) => a + b, 0) / stats.after.length;
    let up = 0, upBad = 0;
    for (const r of records) if (r.s < GATE) { up++; if (r.state === BAD) upBad++; }
    listeners.stats({ caught: stats.caught, before: 1 - upBad / up, after: acc, on: stats.gateOn });
  }

  update(0);

  return {
    update, listeners, tiles,
    redraw: () => { dirty = true; publish(); },
    inject() {
      let n = 0;
      for (const r of records) if (r.s > 8 && r.s < GATE - 1 && r.state === OK && rand() < 0.55) { r.state = BAD; r.injected = true; r.pop = 1; n++; }
      dirty = true;
      return n;
    },
    setGate(on) { stats.gateOn = on; dirty = true; },
    breakSome() { breakTiles(Array.from({ length: 22 }, () => Math.floor(rand() * TILES))); },
    breakTile(i) { breakTiles([i, i + 1, i - 1, i + COLS, i - COLS].filter((k) => k >= 0 && k < TILES && Math.abs((k % COLS) - (i % COLS)) <= 1)); },
    get heat() { return heat; },
  };
}

function beltTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 8);
  g.fillStyle = '#b4c2bc'; g.fillRect(0, 0, 5, 8);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(0.5, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
