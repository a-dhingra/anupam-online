import '@fontsource-variable/bricolage-grotesque';
import './styles.css';
import { problems } from './problems.js';
import { credentials, areas, total, perYear } from './credentials.js';
import { projects } from './projects.js';
import { places } from './places.js';
import { tone } from './tone.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const HOME = '#1b2b36';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const knot = $('top'), canvas = $('yarn'), labels = $('labels'), slot = $('slot');
let yarn = null, shapes = {}, paused = reduced.matches, at = -1, wake = () => {};

/* ── pick a problem ── */
problems.forEach((p, i) => $('asks').append(el('li', {}, el('button', { type: 'button', onclick: () => open(i) }, el('span', { textContent: `“${p.ask}”` })))));

function paint(hex) {
  knot.style.setProperty('--bg', hex);
  const t = tone(hex);
  for (const k of ['dark', 'light', 'silver']) knot.classList.toggle(`tone-${k}`, t === k);
  document.querySelector('meta[name="theme-color"]').content = hex;
  yarn?.ground(hex);
}
function setLabels(name) {
  labels.classList.remove('on');
  labels.replaceChildren(...(shapes[name]?.labels ?? []).map(([t]) => el('span', { textContent: t })));
}
function open(i) {
  at = i;
  const p = problems[i];
  $('a-ask').textContent = `“${p.ask}”`;
  $('a-figure').textContent = p.figure; $('a-note').textContent = p.note;
  $('a-story').textContent = p.story; $('a-result').textContent = p.result; $('a-result').hidden = !p.result;
  $('a-role').textContent = p.role; $('a-where').textContent = p.where;
  $('ask').hidden = true; $('ask-h').hidden = true; $('answer').hidden = false;
  $('next').textContent = i === problems.length - 1 ? 'Tell me yours' : 'Next tangle';
  paint(p.ground); setLabels(p.id);
  yarn?.to(p.id);
  scrollTo({ top: 0 });
  $('a-ask').focus({ preventScroll: true });
  place(); wake();
}
function tangle() {
  const was = at; at = -1;
  $('answer').hidden = true; $('ask').hidden = false; $('ask-h').hidden = false;
  paint(HOME); setLabels('tangle'); yarn?.to('tangle', { seconds: 1.8 });
  place(); wake();
  $('asks').children[Math.max(0, was)].firstChild.focus({ preventScroll: true });
}
$('back').onclick = tangle;
$('next').onclick = () => { if (at < problems.length - 1) open(at + 1); else { $('contact').scrollIntoView(); $('mess').focus({ preventScroll: true }); } };
$('home').onclick = () => { if (at >= 0) tangle(); };

/* ── career: an analysis strand, joined by a product strand in 2020 ── */
function strands() {
  const svg = $('strands'), w = svg.clientWidth, h = svg.clientHeight, rows = [...$('roles').children];
  const joinRow = rows.filter((r) => r.dataset.pm).at(-1), join = joinRow.offsetTop + joinRow.offsetHeight - 10;
  const path = (sign, end) => {
    let d = '';
    for (let y = 8; y <= end; y += 6) {
      const together = Math.min(1, Math.max(0, (join + 40 - y) / 130)); // how far the two are wound together here
      const x = w / 2 + Math.sin(y * 0.034) * w * 0.3 * (sign > 0 ? 0.35 + 0.65 * together : -1) ;
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y}`;
    }
    return d;
  };
  const line = (d, c) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('stroke', c); return p; };
  svg.replaceChildren(line(path(1, h - 10), '#90d5ff'), line(path(-1, join), '#f4fafe'));
}

/* ── cities: the list is the real control; the globe beside it is decoration that follows along ── */
let globe = null, city = -1;
const cityRows = places.map((p, i) => el('button', { type: 'button', onclick: () => visit(i) },
  el('b', { textContent: p.city }), el('span', { textContent: p.region })));
const pins = places.map((p, i) => {
  const [x, y] = p.label, pin = el('div', { className: 'pin behind' }, el('i'), el('button', { type: 'button', tabIndex: -1, textContent: p.city, onclick: () => visit(i) }));
  pin.style.cssText = `--x: ${x}px; --y: ${y}px; --len: ${Math.hypot(x, y)}px; --turn: ${Math.atan2(y, x)}rad`;
  return pin;
});
$('cities').append(...cityRows.map((b) => el('li', {}, b)));
$('globe').append(...pins);
function visit(i) {
  city = i === city ? -1 : i; // choosing the same city again goes back to the opening view
  cityRows.forEach((b, k) => { b.setAttribute('aria-pressed', k === city); pins[k].classList.toggle('on', k === city); });
  $('globe-all').hidden = city < 0;
  globe?.show(city);
}
$('globe-all').onclick = () => visit(city);
cityRows.forEach((b) => b.setAttribute('aria-pressed', false));
new IntersectionObserver(async ([e], io) => {
  if (!e.isIntersecting) return;
  io.disconnect();
  try {
    const { createGlobe } = await import('./globe.js');
    globe = createGlobe($('earth'), places, pins, reduced.matches);
    new ResizeObserver(() => globe.size()).observe($('globe'));
    globe.size(); globe.show(city);
  } catch (err) {
    console.warn('Globe unavailable, showing the list of cities only.', err);
    $('places').classList.add('no-globe');
  }
}).observe($('globe'));

/* ── certificates: three reasons, two each; the rest in a dialog grouped by area ── */
const pick = (n) => credentials.find((c) => c.name.startsWith(n));
[['The job', '#1b2b36', ['Professional Scrum Product Owner', 'Professional Scrum Master', 'Meta Data Analyst']],
 ['The industry', '#517891', ['Accredited Mortgage Professional', 'Mortgage Banking Basics', 'Loan Production Basics']],
 ['The technology', '#57b9ff', ['SnowPro Core', 'Azure AI', 'Azure Fundamentals']]].forEach(([title, c, names]) => {
  const box = el('div', {}, el('h3', { textContent: title }), el('ul', {}, ...names.map(pick).map((x) => el('li', {}, el('b', { textContent: x.name }), el('span', { textContent: `${x.by}, ${x.when}` }), ...(x.via ? [el('span', { className: 'via', textContent: x.via })] : [])))));
  box.style.setProperty('--c', c);
  $('trio').append(box);
});
// the full count, and a bar per year to show it never stopped
const years = perYear(), most = Math.max(...years.map(([, n]) => n));
$('tally-n').textContent = total; $('tally-from').textContent = years[0][0];
$('tally-years').append(...years.map(([y, n]) => el('span', { className: 'yr' }, el('i', { style: `height: ${Math.round((n / most) * 100)}%` }), el('small', { textContent: `’${String(y).slice(2)}` }))));
$('certs-in').append(...areas.map((name, i) => el('section', {}, el('h3', { textContent: name }),
  el('ul', {}, ...credentials.filter((c) => c.area === i).map((c) => el('li', { textContent: c.name, className: c.partOf ? 'part' : '' }, el('span', { textContent: `${c.by}, ${c.when}` }), ...((c.via || c.partOf) ? [el('span', { className: 'via', textContent: c.via || c.partOf })] : [])))))));
$('all-certs').onclick = () => $('certs').showModal();

/* ── own projects: a quiet list; the 3D apps open here, the rest in a new tab ── */
for (const a of projects) {
  const inner = [el('b', { textContent: a.name }), el('span', { className: 'made', textContent: a.made }), el('span', { textContent: a.blurb.split('. ')[0].replace(/\.$/, '') + '.' }),
    el('span', { className: 'go', textContent: a.link ? 'Visit ↗' : 'Open' })];
  $('works').append(el('li', {}, a.link ? el('a', { href: a.link, target: '_blank', rel: 'noopener' }, ...inner) : el('button', { type: 'button', onclick: () => play(a) }, ...inner)));
}
function play(a) {
  $('player-h').textContent = a.name; $('player-open').href = a.url;
  $('player-in').replaceChildren(el('iframe', { src: a.url, title: `${a.name}, running from GitHub Pages`, allow: 'fullscreen; gamepad; autoplay' }));
  $('player').showModal();
}
$('player').addEventListener('close', () => { $('player-in').replaceChildren(); wake(); });
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });

/* ── contact ── */
const mess = $('mess');
$('form').onsubmit = (e) => {
  e.preventDefault();
  location.href = `mailto:anupamdhingra@gmail.com?subject=${encodeURIComponent('Something tangled')}&body=${encodeURIComponent(mess.value.trim())}`;
};
const wound = () => Math.min(1, mess.value.trim().length / 90);
mess.addEventListener('input', () => { if (where === 'contact') { yarn?.setProgress(wound()); wake(); } });

/* ── one canvas, shared by the opening and the contact section ── */
let where = 'top';
function place() {
  if (!yarn) return;
  const host = where === 'top' ? knot : $('contact'), w = host.clientWidth, h = host.clientHeight, narrow = innerWidth <= 860;
  const text = host.querySelector(where === 'top' ? '.say:not([hidden])' : '.contact-in').getBoundingClientRect();
  const left = text.right - host.getBoundingClientRect().left;
  // on the opening view the centred title sits above the knot, so start below it
  const title = where === 'top' && !$('ask-h').hidden ? $('ask-h').getBoundingClientRect().bottom - host.getBoundingClientRect().top : 0;
  const top = Math.max(narrow ? 58 : 70, title + 12);
  yarn.layout(w, h, narrow ? { x: 14, y: top, w: w - 28, h: innerHeight * 0.46 - 70 } : { x: left + w * 0.035, y: top, w: w - left - w * 0.075, h: Math.min(h, innerHeight) - 60 - top });
}
function move(to) {
  if (to === where || !yarn) return;
  where = to;
  if (to === 'contact') { slot.append(canvas); labels.classList.remove('on'); yarn.ground(HOME, true); yarn.to('ball', { hold: true, from: 'tangle' }); yarn.setProgress(wound()); }
  else { knot.prepend(canvas); const p = problems[at]; yarn.ground(p?.ground ?? HOME, true); yarn.to(p?.id ?? 'tangle', { from: p?.id ?? 'tangle', seconds: 0.1 }); setLabels(p?.id ?? 'tangle'); }
  place(); yarn.settle();
}

async function start() {
  try {
    const m = await import('./threads.js');
    shapes = m.shapes;
    yarn = m.createThreads(canvas, reduced.matches);
  } catch (err) {
    console.warn('3D yarn unavailable, showing the plain page.', err);
    document.documentElement.classList.add('no-gl');
    return;
  }
  if (at >= 0) { yarn.ground(problems[at].ground); yarn.to(problems[at].id); setLabels(problems[at].id); }
  place();

  const seen = { top: true, contact: false };
  const io = new IntersectionObserver((list) => {
    for (const e of list) seen[e.target.id] = e.isIntersecting;
    if (seen.contact && !seen.top) move('contact'); else if (seen.top && !seen.contact) move('top');
    wake();
  });
  io.observe(knot); io.observe($('contact'));

  const motion = $('motion');
  const say = () => { motion.textContent = paused ? 'Play motion' : 'Pause motion'; };
  motion.onclick = () => { paused = !paused; say(); wake(); };
  say();

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { yarn.turn(e.clientX - drag[0], e.clientY - drag[1]); drag = [e.clientX, e.clientY]; wake(); } });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { drag = null; });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') yarn.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });

  function pin() {
    const list = shapes[yarn.shape].labels, on = where === 'top' && list.length > 0 && yarn.settled;
    labels.classList.toggle('on', on);
    if (on) list.forEach(([, x, y, side], i) => {
      const s = labels.children[i], [px, py] = yarn.project(x, y);
      if (s) s.style.transform = `translate(${px}px, ${py}px) translate(${side === 'end' ? '-100%' : '0'}, -50%)`;
    });
  }
  let raf = 0, last = 0, until = 0, frames = 0, lag = 0;
  function tick(now) {
    raf = 0;
    const gap = now - last, dt = Math.min(0.1, gap / 1000 || 0.016);
    last = now;
    if (++frames > 30) { lag = lag * 0.94 + gap * 0.06; if (lag > 30) { yarn.lighter(); lag = 0; frames = 0; } }
    yarn.frame(dt); pin();
    // paused: finish the move in progress, then stop
    if (showing() && (!paused || now < until)) raf = requestAnimationFrame(tick);
  }
  const showing = () => !document.hidden && !document.querySelector('dialog[open]') && (where === 'top' ? seen.top : seen.contact);
  wake = () => { until = performance.now() + 3200; if (!raf && showing()) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', wake);
  document.fonts.ready.then(() => { place(); wake(); });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', wake);
  wake();
  document.documentElement.classList.add('ready');
  window.__yarn = yarn;
}
addEventListener('resize', () => { place(); strands(); wake(); });
document.fonts.ready.then(strands);
strands();
start();
