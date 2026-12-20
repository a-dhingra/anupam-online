import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPipeline } from './pipeline.js';
import { createWorkshop } from './objects.js';
import { smooth, lerp } from './kit.js';

// One camera position per section: where it looks, where it looks from.
const STOPS = {
  hero:      { at: [14.5, 2, 0],    from: [-9, 25, 47] },
  sources:   { at: [4.5, 3.2, 0],   from: [14, 11.5, 31] },
  normalize: { at: [13.5, 3, 0],    from: [20, 13, 33] },
  gate:      { at: [29.6, 3.6, 2.5], from: [19, 14, 37] },
  golden:    { at: [44.5, 1.2, 0],  from: [53, 15, 30] },
  reconcile: { at: [57.5, 3, -1.5], from: [67, 13, 29] },
  control:   { at: [76.6, 4.8, 0],  from: [73, 10, 41] },
  ship:      { at: [101.5, 3, 0],   from: [93, 12, 41] },
  workshop:  { at: [128, 4.5, 0],   from: [127, 10, 38] },
};

export function createStage(canvas, projectIds, still) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pm.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c9c2, 1.05));
  const sun = new THREE.DirectionalLight(0xfff3df, 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 26, bottom: -26, near: 1, far: 90 });
  scene.add(sun, sun.target);

  // The floor is only shadow, so the page colour shows straight through
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(340, 120), new THREE.ShadowMaterial({ color: 0x12312a, opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.x = 70;
  floor.receiveShadow = true;
  scene.add(floor);

  const pipeline = createPipeline(scene);
  const workshop = createWorkshop(scene, projectIds);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 260);

  const stops = [...document.querySelectorAll('[data-stop]')].map((el) => ({ el, ...STOPS[el.dataset.stop] }));
  const index = (name) => stops.findIndex((s) => s.el.dataset.stop === name);
  const BENCH = index('workshop') - 0.55, WALL = index('control');
  let W = 1, H = 1, narrow = false, ratio = Math.min(devicePixelRatio || 1, 1.75);
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    narrow = innerWidth <= 800;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // keep the subject clear of the words: right of them on desktop, above on phones
    const dx = narrow ? 0 : -W * 0.2, dy = narrow ? H * 0.28 : -H * 0.02;
    camera.setViewOffset(W, H, dx, dy, W, H);
    camera.updateProjectionMatrix();
  }

  const at = new THREE.Vector3(), from = new THREE.Vector3(), wantAt = new THREE.Vector3(), wantFrom = new THREE.Vector3();
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let f = 0;

  function aim() {
    // position along the stops; most of a section holds still, its end travels on
    f = 0;
    const y = scrollY;
    stops.forEach((s, i) => {
      const top = s.el.offsetTop, h = s.el.offsetHeight;
      if (y >= top) f = i + (i < stops.length - 1 ? smooth(0.42, 1, (y - top) / h) : 0);
    });
    if (still) f = Math.round(f);
    const i = Math.min(stops.length - 1, Math.floor(f)), j = Math.min(stops.length - 1, i + 1), t = f - i;
    for (let k = 0; k < 3; k++) {
      wantAt.setComponent(k, lerp(stops[i].at[k], stops[j].at[k], t));
      wantFrom.setComponent(k, lerp(stops[i].from[k], stops[j].from[k], t));
    }
    // step back when the frame is tall and thin, or the free space beside the words is
    const fit = narrow ? Math.max(1, 1.28 / Math.max(camera.aspect, 0.42) * 0.66) : Math.max(1, 1.6 / camera.aspect);
    wantFrom.sub(wantAt).multiplyScalar(fit).add(wantAt);
  }

  let first = true;
  function frame(dt, paused) {
    aim();
    const k = first || still ? 1 : 1 - Math.exp(-dt * 5);
    first = false;
    at.lerp(wantAt, k); from.lerp(wantFrom, k);
    tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 3);
    tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 3);
    camera.position.copy(from);
    camera.position.x += tilt.x * 1.6;
    camera.position.y -= tilt.y * 0.9;
    camera.lookAt(at);
    sun.target.position.set(at.x, 0, at.z);
    sun.position.set(at.x - 13, 30, at.z + 17);
    if (!paused) pipeline.update(dt);
    workshop.update(paused ? 0 : dt, f > BENCH, paused);
    renderer.render(scene, camera);
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (f > BENCH) {
      const hit = ray.intersectObjects(workshop.items.map((i) => i.holder), true)[0];
      if (!hit) return null;
      let o = hit.object; while (o && !o.userData.id) o = o.parent;
      return { project: o.userData.id };
    }
    if (Math.abs(f - WALL) < 0.6) {
      const hit = ray.intersectObject(pipeline.tiles)[0];
      if (hit) return { tile: hit.instanceId };
    }
    return null;
  }

  resize();
  return {
    renderer, pipeline, workshop, frame, resize, pick,
    lean(x, y) { if (!still) { tilt.tx = x; tilt.ty = y; } },
    lowerQuality() { if (ratio <= 0.8) return false; ratio = Math.max(0.8, ratio * 0.8); resize(); return true; },
    settle() { first = true; }, // jump straight to where the camera is heading
    get stop() { return f; },
  };
}
