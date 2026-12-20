import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C = {
  paper: 0xe3e9e6, machine: 0x12312a, steel: 0xc4d0cb, white: 0xf6f8f7, belt: 0x24433b,
  bad: 0xee3a1a, gold: 0xf2ac14, ok: 0x7fa39b,
  feeds: [0x4c7ea8, 0x9a6f9e, 0x7c9a4e, 0xb98055, 0x3f9a94],
};

const cache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!cache.has(key)) cache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, ...o }));
  return cache.get(key);
}

export const box = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

export function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, typeof material === 'number' ? mat(material) : material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
}

/** A little sign: draw text to a canvas and use it as a texture. */
export function sign(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * 160);
  canvas.height = Math.round(h * 160);
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.userData.redraw = (...a) => { draw(ctx, canvas.width, canvas.height, ...a); tex.needsUpdate = true; };
  return m;
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

/** Small seeded random, so the model looks the same on every visit. */
export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
