import './style.css';
import { DATA } from './data.js';
import { startStars } from './stars.js';

const $ = s => document.querySelector(s);
const body = document.body, win = $('#win'), list = $('#list'), gl = $('#gl');
let scene = null, mode = 'day', cat = null, busy = false, picking = false;
const tween = (ms, f, ease = k => k * k * (3 - 2 * k)) => new Promise(r => { const t0 = performance.now(); (function s(t) { const k = Math.min(1, (t - t0) / ms); f(ease(k)); k < 1 ? requestAnimationFrame(s) : r(); })(t0); });
// les étoiles n'apparaissent que quand le ciel est assez sombre, et glissent depuis le haut avec le tilt de la caméra
const setStars = k => { body.style.setProperty('--stars', Math.min(1, Math.max(0, (k - .4) / .45))); body.style.setProperty('--lift', 1 - k); };
async function getScene() { if (!scene) scene = await (await import('./scene.js')).createScene(gl); return scene; }
startStars($('#stars'));

/* ---------- photos : src/img/PREFIXE_1.webp, PREFIXE_2.webp ... (découvertes automatiquement) ---------- */
const IMG = (() => {
  const m = {}, g = import.meta.glob('./img/*.{webp,jpg,jpeg,png}', { eager: true, query: '?url', import: 'default' });
  for (const [p, u] of Object.entries(g)) { const r = /\/([^/_]+)_(\d+)\.\w+$/.exec(p); if (r) (m[r[1].toUpperCase()] ||= []).push([+r[2], u]); }
  for (const k in m) m[k] = m[k].sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return m;
})();
const WIZ = (Object.values(import.meta.glob('./wizard.txt', { eager: true, query: '?raw', import: 'default' }))[0] || '').replace(/\s+$/, '').replace(/^\n+/, ''); // ASCII art de la page À propos (src/wizard.txt)
function fitWiz() { const z = $('.wiz'); if (!z) return; z.style.fontSize = '12px'; const av = z.parentElement.clientWidth - 32; if (z.scrollWidth > av && av > 0) z.style.fontSize = Math.max(3, 12 * av / z.scrollWidth) + 'px'; }
addEventListener('resize', fitWiz);
let car = null; // carrousel en cours : { list, k, title }

/* ---------- fenêtres Netscape ---------- */
const parse = () => { const [c, i] = location.hash.slice(1).split('/'); return DATA[c] ? { c, i } : null; };
const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));

function buildShell(c) {
  cat = c; const items = DATA[c].items;
  win.innerHTML = `<div class="tb"><span class="nlogo">N</span><b id="ttl"></b><span class="wb"><i>_</i><i>▢</i><i id="x">✕</i></span></div>
  <div class="menubar">File&nbsp;&nbsp;Edit&nbsp;&nbsp;View&nbsp;&nbsp;Go&nbsp;&nbsp;Bookmarks&nbsp;&nbsp;Help</div>
  <div class="tools"><button id="bk"><i class="tri l"></i> Back</button><button id="fw">Forward <i class="tri r"></i></button><button id="rl">⟳ Reload</button><button id="hm">⌂ Home</button></div>
  <div class="loc"><label>Location:</label><input id="url" readonly></div>
  ${items.length > 1 ? `<div class="wheelbox"><button class="wa wl" aria-label="Précédent"><i class="tri l"></i></button><div class="wheelc"><div class="wheel">${[0, 1, 2].map(() => items.map(it => `<div data-id="${it.id}">${esc(it.title)}</div>`).join('')).join('')}</div><div class="wsel"></div></div><button class="wa wr" aria-label="Suivant"><i class="tri r"></i></button></div>` : ''}
  <div id="content"></div><div class="status">Document: Done</div>`;
  list.innerHTML = `<div class="tb"><span class="nlogo">N</span><b>${DATA[c].label}</b></div><div class="lst">${items.map(it => `<a href="#${c}/${it.id}" data-id="${it.id}">/ ${esc(it.title)}</a>`).join('')}</div>`;
  win.style.cssText = ''; list.style.cssText = ''; // remet les fenêtres à leur place d'origine
  list.style.display = items.length > 1 ? '' : 'none';
  $('#x').onclick = $('#hm').onclick = close; $('#bk').onclick = () => history.back(); $('#fw').onclick = () => history.forward(); $('#rl').onclick = () => show(cat, parse()?.i);
  const wheel = $('.wheel'); if (wheel) { // roue infinie : trois copies de la liste, on saute discrètement d'une copie à l'autre
    const n = items.length, W = () => wheel.firstElementChild?.offsetWidth || 1; let t;
    wheel.onscroll = () => { clearTimeout(t); t = setTimeout(() => {
      const w = W(), i = Math.round(wheel.scrollLeft / w), it = items[((i % n) + n) % n];
      if (i < n || i >= 2 * n) { wheel.style.scrollSnapType = 'none'; wheel.scrollLeft += (i < n ? n : -n) * w; requestAnimationFrame(() => { wheel.style.scrollSnapType = ''; }); }
      if (it && it.id !== parse()?.i) location.hash = `${c}/${it.id}`; }, 120); };
    $('.wl').onclick = () => wheel.scrollBy({ left: -W(), behavior: 'smooth' }); $('.wr').onclick = () => wheel.scrollBy({ left: W(), behavior: 'smooth' });
  }
}
function show(c, id) {
  if (cat !== c || !win.firstChild) buildShell(c);
  const items = DATA[c].items, k = Math.max(0, items.findIndex(x => x.id === id)), it = items[k];
  $('#ttl').textContent = `Netscape: ${it.title}`;
  $('#url').value = `briac-naux.fr/${c}/${it.id}`;
  const imgs = IMG[(it.img || '').toUpperCase()] || []; car = imgs.length ? { list: imgs, k: 0, title: it.title } : null;
  $('#content').innerHTML = `<h1>${it.title}${it.meta ? ` <span class="dt">${it.meta}</span>` : ''}</h1>${car ? `<div class="car"><div class="cbar"><span>Images</span><span class="cn"></span></div><div class="cbody"><img class="cimg" alt="${esc(it.title)}"><button class="cb cp" aria-label="Précédent"><i class="tri l"></i><span class="tx">Précédent</span></button><button class="cb cnx" aria-label="Suivant"><span class="tx">Suivant</span><i class="tri r"></i></button></div><div class="cst">Cliquez sur l'image pour l'agrandir</div></div>` : ''}${it.p.map(p => `<p>${p}</p>`).join('')}${it.ascii && WIZ ? `<pre class="wiz">${esc(WIZ)}</pre>` : ''}${(it.links || []).map(([l, u]) => `<p><a href="${u}" target="_blank" rel="noopener">-&gt; ${l}</a></p>`).join('')}`;
  $('#content').scrollTop = 0; if (car) { setCar(0); fitCar(); }
  document.querySelectorAll('.lst a').forEach(a => a.classList.toggle('on', a.dataset.id === it.id));
  document.title = `${it.title} — Briac Naux`; body.classList.add('win-open');
  const w = $('.wheel'); if (w) { const ww = w.firstElementChild?.offsetWidth || 1, n = items.length;
    if (!w.dataset.init) { w.dataset.init = 1; w.style.scrollSnapType = 'none'; w.scrollLeft = (n + k) * ww; requestAnimationFrame(() => { w.style.scrollSnapType = ''; }); }
    else if ((Math.round(w.scrollLeft / ww) % n + n) % n !== k) w.scrollTo({ left: (n + k) * ww, behavior: 'smooth' }); }
  fitWiz();
}
addEventListener('hashchange', () => { const r = parse(); if (r && mode === 'night') show(r.c, r.i); });
document.addEventListener('click', e => { const a = e.target.closest('.lst a'); if (a) { e.preventDefault(); location.hash = `${cat}/${a.dataset.id}`; } });

/* ---------- carrousel (petit, dans la page) et visionneuse plein écran ---------- */
const fs = document.createElement('div'); fs.id = 'fs';
fs.innerHTML = `<div class="fsw"><div class="tb"><span class="nlogo">N</span><b id="fst"></b><span class="wb"><i id="fsx">✕</i></span></div><div class="fsb"><img id="fsi" alt=""><button class="cb" id="fsp" aria-label="Précédent"><i class="tri l"></i><span class="tx">Précédent</span></button><button class="cb" id="fsn" aria-label="Suivant"><span class="tx">Suivant</span><i class="tri r"></i></button></div><div class="status" id="fsc"></div></div>`;
body.appendChild(fs);
const DIM = {}; // format des photos : le cadre s'adapte à la photo la plus haute de la série (sur téléphone)
function fitCar() {
  const list = car?.list; if (!list) return;
  Promise.all(list.map(u => DIM[u] || (DIM[u] = new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth / i.naturalHeight); i.onerror = () => r(1.5); i.src = u; })))).then(rs => {
    const im = $('.cimg'); if (im && car?.list === list) im.style.aspectRatio = Math.min(...rs).toFixed(4);
  });
}
function setCar(k) {
  if (!car) return; const n = car.list.length; car.k = (k + n) % n;
  const im = $('.cimg'); if (im) { im.src = car.list[car.k]; $('.cn').textContent = `${car.k + 1} / ${n}`; }
  new Image().src = car.list[(car.k + 1) % n];
  const cs = $('.cst'); if (cs) cs.textContent = `${car.k + 1} / ${n} - Cliquez sur l'image pour l'agrandir`;
  if (body.classList.contains('fs-open')) { $('#fsi').src = car.list[car.k]; $('#fsc').textContent = `Image ${car.k + 1} / ${n}`; }
}
const openFs = () => { if (!car) return; $('#fst').textContent = `Netscape: ${car.title}`; body.classList.add('fs-open'); setCar(car.k); };
const closeFs = () => body.classList.remove('fs-open');
document.addEventListener('click', e => {
  const hb = e.target.closest('.cb, .wa'); if (hb) { hb.classList.add('hit'); setTimeout(() => hb.classList.remove('hit'), 160); } // bleu Netscape très bref
  if (e.target.closest('.cp')) setCar(car.k - 1); else if (e.target.closest('.cnx')) setCar(car.k + 1); else if (e.target.closest('.cimg')) openFs();
  else if (e.target.closest('#fsp')) setCar(car.k - 1); else if (e.target.closest('#fsn')) setCar(car.k + 1); else if (e.target.closest('#fsx') || e.target === fs) closeFs();
});
addEventListener('keydown', e => { if (!body.classList.contains('fs-open')) return; if (e.key === 'ArrowLeft') setCar(car.k - 1); else if (e.key === 'ArrowRight') setCar(car.k + 1); else if (e.key === 'Escape') closeFs(); });
{ let x0 = null; const fb = fs.querySelector('.fsb');
  fb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  fb.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) setCar(car.k + (dx < 0 ? 1 : -1)); }); }

/* ---------- ordinateur : les fenêtres se déplacent en tenant la barre de titre ---------- */
let zTop = 5;
document.addEventListener('pointerdown', e => {
  const tb = e.target.closest('#win .tb, #list .tb'), w = tb?.parentElement;
  if (!w || e.button || e.target.closest('.wb') || innerWidth < 700) return;
  const r = w.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
  w.style.transform = 'none'; w.style.inset = 'auto'; w.style.left = r.left + 'px'; w.style.top = r.top + 'px'; w.style.width = r.width + 'px'; if (w === win) w.style.height = r.height + 'px'; w.style.zIndex = ++zTop;
  const mv = ev => { w.style.left = Math.min(innerWidth - 80, Math.max(80 - r.width, ev.clientX - dx)) + 'px'; w.style.top = Math.min(innerHeight - 30, Math.max(0, ev.clientY - dy)) + 'px'; };
  const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); e.preventDefault();
});

/* ---------- transitions jour / nuit ---------- */
async function goNight(c) {
  if (busy) return; busy = true; mode = 'night'; body.classList.add('night');
  const s = await getScene(); s.start();
  await tween(1700, k => { s.setNight(k); s.setPitch(k); setStars(k); }, k => 1 - (1 - k) ** 3); // démarre à pleine vitesse : aucune latence
  s.stop();
  history.pushState(null, '', `#${c}/${DATA[c].items[0].id}`); cat = null; show(c, DATA[c].items[0].id); busy = false;
}
async function close() {
  if (busy) return; busy = true; body.classList.remove('win-open'); history.replaceState(null, '', location.pathname + location.search);
  const s = await getScene(); s.flash(null); s.hover(null); $('#hint').style.opacity = ''; gl.classList.remove('off'); s.start(); body.classList.remove('night'); document.title = 'Briac Naux';
  await tween(1500, k => { s.setNight(1 - k); s.setPitch(1 - k); setStars(1 - k); });
  mode = 'day'; busy = false;
}

/* ---------- menu : on touche un des panneaux du poteau ---------- */
document.querySelectorAll('#hold,#menu').forEach(el => el.remove());   // anciens éléments de l'ancien menu, au cas où
// le survol (liseret jaune) est géré dans scene.js ; ici : le clic. Écoute sur document pour que rien ne puisse le bloquer.
document.addEventListener('click', e => {
  if (mode !== 'day' || busy || !scene || e.target.closest('#win,#list')) return;
  const c = scene.pick(e.clientX, e.clientY); if (!c) return;
  $('#hint').style.opacity = 0; navigator.vibrate?.(15);
  scene.flash(c);                                   // liseret qui clignote rouge/jaune
  goNight(c);                                       // la caméra se lève tout de suite
});

/* ---------- démarrage ---------- */
const r0 = parse();
if (r0) { mode = 'night'; body.classList.add('night'); gl.classList.add('off'); setStars(1); show(r0.c, r0.i); }  // lien direct : pas de 3D chargée
else getScene().then(s => s.start());
