// A low-poly globe with HTML markers, after https://pmndrs.github.io/examples/html-markers/.
// It draws only while something is moving.
import { WebGLRenderer, Scene, PerspectiveCamera, IcosahedronGeometry, BufferAttribute, Mesh, MeshLambertMaterial, HemisphereLight, DirectionalLight, Color, Vector3 } from 'three';
import { land } from './land.js';

const RAD = Math.PI / 180, SEA = 1, SHORE = 1.012;
const bits = Uint8Array.from(atob(land), (c) => c.charCodeAt(0));
const at = (lat, lon, r = 1) => new Vector3(Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)).multiplyScalar(r);
function isLand(x, y, z) {
  const lat = Math.asin(y / Math.hypot(x, y, z)) / RAD, lon = Math.atan2(x, z) / RAD;
  const i = Math.min(179, Math.floor(90 - lat)) * 360 + Math.min(359, Math.floor(lon + 180));
  return (bits[i >> 3] >> (7 - (i & 7))) & 1;
}
// the same position always gives the same number, so facets that share a corner stay joined
const noise = (x, y, z) => { const n = Math.sin(Math.round(x * 1e4) * 0.0129 + Math.round(y * 1e4) * 0.0782 + Math.round(z * 1e4) * 0.0377) * 43758.5; return n - Math.floor(n); };

function earth() {
  const geo = new IcosahedronGeometry(SEA, 48), p = geo.attributes.position, color = new Float32Array(p.count * 3), c = new Color();
  for (let i = 0; i < p.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = i; k < i + 3; k++) { x += p.getX(k) / 3; y += p.getY(k) / 3; z += p.getZ(k) / 3; }
    c.set(isLand(x, y, z) ? '#a9dcfb' : '#456a82').multiplyScalar(0.94 + 0.12 * noise(x, y, z));
    for (let k = i; k < i + 3; k++) c.toArray(color, k * 3);
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = isLand(x, y, z) ? SHORE + 0.006 * noise(x, y, z) : SEA;
    p.setXYZ(i, x * r, y * r, z * r);
  }
  geo.setAttribute('color', new BufferAttribute(color, 3));
  geo.computeVertexNormals();
  return new Mesh(geo, new MeshLambertMaterial({ vertexColors: true }));
}

/** `markers` are elements in the same order as `places`; each is moved to its city and hidden behind the globe. */
export function createGlobe(canvas, places, markers, still) {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 10);
  const sun = new DirectionalLight('#ffffff', 2.2);
  sun.position.set(-1.5, 1.6, 2);
  camera.add(sun);
  scene.add(earth(), new HemisphereLight('#ffffff', '#517891', 1.5), camera);

  const spots = places.map((p) => at(p.lat, p.lon, SHORE + 0.004)), v = new Vector3();
  // the US and Europe together; India is round the back, so the opening move starts there and follows the career west
  const home = { lat: 40, lon: -60, far: canvas.clientWidth < canvas.clientHeight * 1.2 ? 4.3 : 3.4 }; // further back on a phone
  const now = still ? { ...home } : { lat: 16, lon: 70, far: 3.8 };
  let goal = { ...now }, w = 0, h = 0, raf = 0, last = 0;

  function draw() {
    if (!w || !h) return;
    camera.position.copy(at(now.lat, now.lon, now.far));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    gl.render(scene, camera);
    spots.forEach((s, i) => {
      const seen = s.dot(camera.position) > 1.06; // in front of the horizon
      v.copy(s).project(camera);
      markers[i].style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`;
      markers[i].classList.toggle('behind', !seen);
    });
  }
  function tick(t) {
    // a frame can be stamped earlier than the call that asked for it, hence the max
    const k = 1 - Math.exp(-Math.max(0, Math.min(0.05, (t - last) / 1000)) * 4.5);
    let left = 0;
    last = t;
    for (const key of ['lat', 'lon', 'far']) { const d = goal[key] - now[key]; now[key] += d * k; left = Math.max(left, Math.abs(d)); }
    const done = left < 0.002;
    if (done) Object.assign(now, goal);
    draw();
    raf = done ? 0 : requestAnimationFrame(tick);
  }
  function go(to) {
    goal = { ...goal, ...to };
    goal.lon = now.lon + ((((goal.lon - now.lon + 180) % 360) + 360) % 360) - 180; // the short way round
    if (still) { Object.assign(now, goal); draw(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const s = (25 * (now.far - 1)) / h; // degrees per pixel, so the ground stays under the pointer
    now.lon -= (e.clientX - drag[0]) * s;
    now.lat = Math.max(-80, Math.min(80, now.lat + (e.clientY - drag[1]) * s));
    drag = [e.clientX, e.clientY];
    goal = { ...now, far: goal.far };
    if (!raf) draw();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', draw);

  return {
    /** Fly to a city, or back to the opening view with no argument. */
    show(i) { go(places[i] ? { lat: places[i].lat, lon: places[i].lon, far: 2.3 } : home); },
    size() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      gl.setPixelRatio(Math.min(2, devicePixelRatio));
      gl.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();
    },
  };
}
