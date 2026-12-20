import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { projects, apps, gallery } from './projects.js';
import { credentials, areas, total } from './credentials.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let stage = null, paused = reduced.matches;

/* ── arcade: the GitHub Pages site, live inside this one ── */
const tabs = $('tabs'), screen = $('screen');
let frame = null, current = null;
function show(app) {
  current = app;
  [...tabs.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === app.id));
  frame?.remove(); // a fresh frame, so the last game stops completely
  frame = Object.assign(document.createElement('iframe'), { src: app.url, title: `${app.name}, from AI-3.js on GitHub Pages` });
  frame.allow = 'fullscreen; gamepad; autoplay';
  screen.append(frame);
  $('open').href = app.url;
  $('screen-note').textContent = app.blurb ?? 'Choose an app above, or click one in the gallery.';
}
for (const app of [gallery, ...apps]) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: app.name });
  b.dataset.id = app.id;
  b.setAttribute('aria-pressed', 'false');
  b.onclick = () => { show(app); };
  tabs.append(b);
}
$('full').onclick = () => { if (!current) show(gallery); (screen.requestFullscreen ?? screen.webkitRequestFullscreen)?.call(screen); };
if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('full').hidden = true;
const near = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { near.disconnect(); if (!current) show(gallery); } }, { rootMargin: '300px' });
near.observe(screen);

/* ── workshop list and detail ── */
const picks = $('picks'), detail = $('detail');
function choose(id) {
  const p = projects.find((x) => x.id === id);
  [...picks.children].forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  stage?.workshop.select(id);
  const h = Object.assign(document.createElement('h3'), { textContent: p.name });
  const t = Object.assign(document.createElement('p'), { textContent: p.blurb });
  const m = Object.assign(document.createElement('p'), { textContent: `Made with ${p.made}`, className: 'made' });
  const a = Object.assign(document.createElement('p'), { className: 'actions' });
  if (p.url) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: p.id === 'knot' ? 'Open it below' : 'Play it below' });
    b.onclick = () => { show(p); $('arcade').scrollIntoView(); tabs.querySelector(`[data-id="${p.id}"]`).focus({ preventScroll: true }); };
    a.append(b);
  } else a.append(Object.assign(document.createElement('a'), { className: 'btn', href: p.link, target: '_blank', rel: 'noopener', textContent: 'Open the site' }));
  detail.replaceChildren(h, t, m, a);
  wake();
}
for (const p of projects) {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: p.name });
  b.dataset.id = p.id;
  b.onclick = () => choose(p.id);
  b.onpointerenter = () => stage?.workshop.hover(p.id);
  b.onpointerleave = () => stage?.workshop.hover(null);
  picks.append(b);
}

/* ── credentials: a short list, with the rest one click away ── */
const credItem = (c, why) => {
  const li = document.createElement('li');
  li.append(Object.assign(document.createElement(why ? 'strong' : 'div'), { textContent: c.name }), Object.assign(document.createElement('span'), { textContent: `${c.by}, ${c.when}` }));
  if (why) li.append(Object.assign(document.createElement('em'), { textContent: c.why }));
  return li;
};
$('top-creds').append(...credentials.filter((c) => c.top).map((c) => credItem(c, true)));
$('creds-note').textContent = `Chosen from ${total}`;
$('all-label').textContent = `See all ${total}, by area`;
$('all-creds').append(...areas.map((name, i) => {
  const s = document.createElement('section'), ul = document.createElement('ul');
  ul.append(...credentials.filter((c) => c.area === i).map((c) => credItem(c)));
  s.append(Object.assign(document.createElement('h4'), { textContent: name }), ul);
  return s;
}));

/* ── nav highlight ── */
const links = [...document.querySelectorAll('.top nav a')];
function mark() {
  let on = null;
  for (const a of links) if (document.querySelector(a.hash).getBoundingClientRect().top <= innerHeight * 0.4) on = a;
  links.forEach((a) => (a === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', mark, { passive: true });
mark();

/* ── the 3D model, loaded after the words are on screen ── */
let wake = () => {};
choose(projects[0].id);

async function start() {
  const canvas = $('stage');
  try {
    const { createStage } = await import('./scene/stage.js');
    await Promise.race([document.fonts.load('800 40px "Archivo Variable"'), new Promise((r) => setTimeout(r, 1500))]);
    stage = createStage(canvas, projects.map((p) => p.id), reduced.matches);
  } catch (err) {
    console.warn('3D model unavailable, showing the plain page.', err);
    document.documentElement.classList.add('no-gl');
    return;
  }
  const { pipeline, workshop } = stage;
  workshop.select(picks.querySelector('[aria-pressed="true"]').dataset.id);

  /* gate and wall controls */
  const pct = (v) => `${Math.round(v * 100)}%`;
  pipeline.listeners.stats = (s) => {
    $('r-caught').textContent = s.caught.toLocaleString('en-US');
    $('r-before').textContent = pct(s.before);
    $('r-after').textContent = pct(s.after);
    $('r-after').classList.toggle('low', s.after < 0.95);
    $('r-before').classList.toggle('low', s.before < 0.7);
  };
  pipeline.listeners.wall = (t) => { $('wall-msg').textContent = t; };
  pipeline.redraw();
  const toggle = $('gate-toggle');
  const gateOn = () => toggle.getAttribute('aria-checked') === 'true';
  toggle.onclick = () => {
    const on = !gateOn();
    toggle.setAttribute('aria-checked', on);
    pipeline.setGate(on);
    $('gate-msg').textContent = on ? 'Gate on. Bad records go in the bin again.' : 'Gate off. Follow the red ones: they end up in the reports.';
    resume();
  };
  $('inject').onclick = () => {
    const n = pipeline.inject();
    $('gate-msg').textContent = gateOn() ? `${n} more bad records on the way. Watch the gate.` : `${n} more bad records, and nothing to stop them.`;
    resume();
  };
  $('break').onclick = () => { pipeline.breakSome(); resume(); };

  /* pointer */
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const hit = stage.pick(e.clientX, e.clientY);
    if (hit?.project) choose(hit.project);
    if (hit && 'tile' in hit) { pipeline.breakTile(hit.tile); resume(); }
  });
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    stage.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (e.target !== canvas) { canvas.style.cursor = ''; return; }
    const hit = stage.pick(e.clientX, e.clientY);
    canvas.style.cursor = hit ? 'pointer' : '';
    workshop.hover(hit?.project ?? null);
  }, { passive: true });

  /* motion control */
  const motion = $('motion');
  const label = () => { motion.textContent = paused ? 'Play motion' : 'Pause motion'; };
  motion.onclick = () => { paused = !paused; label(); wake(); };
  function resume() { if (paused) { paused = false; label(); } wake(); }
  label();

  /* loop: stops when the model is off screen, the tab is hidden, or nothing moves */
  const solid = document.querySelector('.solid');
  const visible = () => !document.hidden && solid.getBoundingClientRect().top > 0;
  let raf = 0, last = 0, slow = 0, count = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (!paused && ++count > 40) { // give weak graphics chips fewer pixels
      slow = slow * 0.95 + (now - last) * 0.05;
      if (slow > 30) { stage.lowerQuality(); slow = 0; count = 0; }
    }
    last = now;
    stage.frame(dt, paused);
    if (visible() && !paused) raf = requestAnimationFrame(tick);
  }
  wake = () => {
    const v = visible();
    motion.hidden = !v;
    if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  // While paused the camera still has to follow the scroll, so ease for a moment after each one
  let settle = 0;
  const follow = () => { wake(); if (paused) { clearInterval(settle); let n = 0; settle = setInterval(() => { wake(); if (++n > 60) clearInterval(settle); }, 16); } };
  addEventListener('scroll', follow, { passive: true });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', () => { stage.resize(); wake(); });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => wake());
  wake();
  document.documentElement.classList.add('ready');
  window.__site = stage; // a handle for the console and for tests
}
start();
