import './style.css';
import { DATA, CATS } from './data.js';
import { startStars } from './stars.js';

const $ = s => document.querySelector(s);
const body = document.body, win = $('#win'), list = $('#list'), menu = $('#menu'), hold = $('#hold'), gl = $('#gl');
let scene = null, mode = 'day', cat = null, busy = false;
const tween = (ms, f) => new Promise(r => { const t0 = performance.now(); (function s(t) { const k = Math.min(1, (t - t0) / ms); f(k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(s) : r(); })(t0); });
// les étoiles n'apparaissent que quand le ciel est assez sombre, et glissent depuis le haut avec le tilt de la caméra
const setStars = k => { body.style.setProperty('--stars', Math.min(1, Math.max(0, (k - .4) / .45))); body.style.setProperty('--lift', 1 - k); };
async function getScene() { if (!scene) scene = await (await import('./scene.js')).createScene(gl); return scene; }
startStars($('#stars'));

/* ---------- fenêtres Netscape ---------- */
const parse = () => { const [c, i] = location.hash.slice(1).split('/'); return DATA[c] ? { c, i } : null; };
const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

function buildShell(c) {
  cat = c; const items = DATA[c].items;
  win.innerHTML = `<div class="tb"><span class="nlogo">N</span><b id="ttl"></b><span class="wb"><i>_</i><i>▢</i><i id="x">✕</i></span></div>
  <div class="menubar">File&nbsp;&nbsp;Edit&nbsp;&nbsp;View&nbsp;&nbsp;Go&nbsp;&nbsp;Bookmarks&nbsp;&nbsp;Help</div>
  <div class="tools"><button id="bk">◀ Back</button><button id="fw">Forward ▶</button><button id="rl">⟳ Reload</button><button id="hm">⌂ Home</button></div>
  <div class="loc"><label>Location:</label><input id="url" readonly></div>
  ${items.length > 1 ? `<div class="wheelbox"><div class="wheel">${items.map(it => `<div data-id="${it.id}">${esc(it.title)}</div>`).join('')}</div></div>` : ''}
  <div id="content"></div><div class="status">Document: Done</div>`;
  list.innerHTML = `<div class="tb"><span class="nlogo">N</span><b>${DATA[c].label}</b></div><div class="lst">${items.map(it => `<a href="#${c}/${it.id}" data-id="${it.id}">/ ${esc(it.title)}</a>`).join('')}</div>`;
  list.style.display = items.length > 1 ? '' : 'none';
  $('#x').onclick = $('#hm').onclick = close; $('#bk').onclick = () => history.back(); $('#fw').onclick = () => history.forward(); $('#rl').onclick = () => show(cat, parse()?.i);
  const wheel = $('.wheel'); if (wheel) { let t; wheel.onscroll = () => { clearTimeout(t); t = setTimeout(() => { const it = items[Math.max(0, Math.min(items.length - 1, Math.round(wheel.scrollTop / 28)))]; if (it && it.id !== parse()?.i) location.hash = `${c}/${it.id}`; }, 120); }; }
}
function show(c, id) {
  if (cat !== c || !win.firstChild) buildShell(c);
  const items = DATA[c].items, k = Math.max(0, items.findIndex(x => x.id === id)), it = items[k];
  $('#ttl').textContent = `Netscape: ${it.title}`;
  $('#url').value = `briac-naux.fr/${c}/${it.id}`;
  $('#content').innerHTML = `<h1>// ${it.title}</h1>${it.meta ? `<h4>/ ${it.meta}</h4>` : ''}${it.p.map(p => `<p>${p}</p>`).join('')}${(it.links || []).map(([l, u]) => `<p><a href="${u}" target="_blank" rel="noopener">-&gt; ${l}</a></p>`).join('')}`;
  $('#content').scrollTop = 0;
  document.querySelectorAll('.lst a').forEach(a => a.classList.toggle('on', a.dataset.id === it.id));
  const w = $('.wheel'); if (w && Math.round(w.scrollTop / 28) !== k) w.scrollTo({ top: k * 28, behavior: 'smooth' });
  document.title = `${it.title} — Briac Naux`; body.classList.add('win-open');
}
addEventListener('hashchange', () => { const r = parse(); if (r && mode === 'night') show(r.c, r.i); });
document.addEventListener('click', e => { const a = e.target.closest('.lst a'); if (a) { e.preventDefault(); location.hash = `${cat}/${a.dataset.id}`; } });

/* ---------- transitions jour / nuit ---------- */
async function goNight(c) {
  if (busy) return; busy = true; mode = 'night'; body.classList.add('night');
  const s = await getScene(); s.start();
  await tween(2400, k => { s.setNight(k); s.setPitch(k); setStars(k); });
  s.stop();
  history.pushState(null, '', `#${c}/${DATA[c].items[0].id}`); cat = null; show(c, DATA[c].items[0].id); busy = false;
}
async function close() {
  if (busy) return; busy = true; body.classList.remove('win-open'); history.replaceState(null, '', location.pathname + location.search);
  const s = await getScene(); gl.classList.remove('off'); s.start(); body.classList.remove('night'); document.title = 'Briac Naux';
  await tween(1500, k => { s.setNight(1 - k); s.setPitch(1 - k); setStars(1 - k); });
  mode = 'day'; busy = false;
}

/* ---------- menu radial ---------- */
let sel = -1;
const spans = [...menu.children];
function sector(dx, dy) { const a = Math.atan2(dy, dx) * 180 / Math.PI; return a > -135 && a < -45 ? 0 : a >= -45 && a < 45 ? 1 : a >= 45 && a < 135 ? 2 : 3; }
hold.addEventListener('pointerdown', e => {
  if (mode !== 'day' || busy || !scene) return;
  hold.setPointerCapture(e.pointerId); menu.classList.add('on'); $('#hint').style.opacity = 0; scene.press(true); navigator.vibrate?.(10);
});
hold.addEventListener('pointermove', e => {
  if (!menu.classList.contains('on')) return;
  const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight / 2, d = Math.hypot(dx, dy), k = d ? Math.min(d, 90) / d : 0;
  scene.drag(dx * k, dy * k); const n = d > 50 ? sector(dx, dy) : -1;
  if (n !== sel) { sel = n; spans.forEach((s, i) => s.classList.toggle('hot', i === n)); if (n >= 0) navigator.vibrate?.(5); }
  menu.classList.toggle('sel', n >= 0);
});
const release = ok => {
  if (!menu.classList.contains('on')) return;
  scene.press(false); scene.drag(0, 0); menu.classList.remove('on', 'sel'); spans.forEach(s => s.classList.remove('hot'));
  const n = sel; sel = -1; if (ok && n >= 0) { scene.pop(); goNight(CATS[n]); }
};
hold.addEventListener('pointerup', () => release(true));
hold.addEventListener('pointercancel', () => release(false));
hold.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- démarrage ---------- */
const r0 = parse();
if (r0) { mode = 'night'; body.classList.add('night'); gl.classList.add('off'); setStars(1); show(r0.c, r0.i); }  // lien direct : pas de 3D chargée
else getScene().then(s => s.start());
