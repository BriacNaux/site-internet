// Scène "route de campagne au crépuscule" : caméra à 2 m, légère contre-plongée sur une montée,
// route goudronnée en S, talus herbeux, poteaux télégraphiques en bois avec câbles, bornes blanches à bande rouge.
// Ciel, lunes, cirrus, étoiles et rendu "vieux jeu PC" inchangés.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CAM_Y = 2, CAM_Z = 0, YAW = .03, NIGHT_PITCH = .8, OBJ_D = 6, CREST_ELEV = .034, ROAD_W = 4.2, ASPHALT = .858;
const rnd = (a = 1, b = 0) => b + Math.random() * a;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const dir = (az, el, d) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d);

// ---------- topographie : q = distance devant la caméra (q = -z)
// Axe de la route (x, q) : arrive par la droite au premier plan, tourne vers le fond puis serpente en S (droite, gauche, droite...) jusqu'à la crête.
const CPA = [[40, 3.3], [22, 3.1], [11, 3.0], [5.8, 3.0], [2.7, 3.3], [1.15, 4.4], [.8, 6.3], [1.4, 9], [2.9, 12.5], [4.9, 16], [6.9, 20], [8.2, 25], [7.9, 31], [6.4, 37], [4.8, 43], [3.9, 50], [4.0, 58], [5.8, 68], [9, 80], [14, 94], [20, 108], [27, 122], [34, 138], [43, 156], [52, 178], [60, 210], [65, 260], [69, 320]];
const crv = cp => new THREE.CatmullRomCurve3(cp.map(([x, q]) => new THREE.Vector3(x, 0, q)), false, 'centripetal');
const PA = crv(CPA).getSpacedPoints(700), RPTS = PA;
const RX = RPTS.map(p => p.x), RQ = RPTS.map(p => p.z), GR = new Map(), gk = (a, b) => a * 4096 + b;
RX.forEach((x, i) => { const k = gk(Math.floor(x / 10) + 200, Math.floor(RQ[i] / 10) + 200); (GR.get(k) || GR.set(k, []).get(k)).push(i); });
let RD = 30, RI = -1; // distance à la route et indice du point d'axe le plus proche
function roadNear(x, q) {
  const cx = Math.floor(x / 10) + 200, cz = Math.floor(q / 10) + 200; let best = 900, bi = -1;
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const arr = GR.get(gk(cx + a, cz + b)); if (arr) for (const i of arr) { const d = (x - RX[i]) ** 2 + (q - RQ[i]) ** 2; if (d < best) { best = d; bi = i; } } }
  RD = Math.sqrt(best); RI = bi;
}
const roadX = q => { for (let i = 0; i < PA.length; i++) if (RQ[i] >= q && RQ[i] > 11) return RX[i]; return RX[PA.length - 1]; }; // x de l'axe à la distance q (partie qui monte)
const hr = q => 7.5 * Math.exp(-(((q - 170) / 105) ** 2)); // profil de la montée : la crête (q ~ 140-170) fait l'horizon
const nn = (x, z) => (Math.sin(x * .083 + z * .047) + Math.sin(x * .041 - z * .093 + 1.7) + .5 * Math.sin(x * .21 + z * .17 + .6)) / 2.5;
function H(x, z) {
  const q = -z; roadNear(x, q); const dist = RD, ri = RI, h0 = hr(q);
  let y = h0 + 3.2 * Math.exp(-Math.max(q, 0) / 55) * sstep(1.5, 14, dist) * (1 + .25 * nn(x * .5, z * .5)) * (1 - .85 * sstep(0, -30, x)); // talus : presque rien à gauche // talus, plus marqués près de la caméra
  y += .1 * x * sstep(8, 60, q); // plan légèrement incliné : l'horizon est une quasi-droite, plus haute à droite
  y += .4 * nn(x, z) + .12 * nn(x * 3.1, z * 3.1) + .35 * nn(x * .3, z * .3) * sstep(60, 170, q); // ondulations douces
  const w = 1 - sstep(2.2, 8, dist); return ri < 0 ? y : y * (1 - w) + hr(RQ[ri]) * w; // la route est creusée dans la pente
}

// look "vieux jeu PC" : contraste dur, grain, couleurs 5 bits tramées
function oldPC(mat, key) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float n=h21(floor(gl_FragCoord.xy/1.5));
        vec3 c=gl_FragColor.rgb;
        c=(c-.5)*1.1+.5;
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.92);
        c+=(n-.5)*.045;
        c=floor(c*31.+n)/31.;
        gl_FragColor.rgb=clamp(c,0.,1.);`);
  };
}
function wrapDraw(S, px, py, m, fn) { // dessin qui se raccorde sur les bords (texture sans couture)
  const xs = [0], ys = [0]; if (px < m) xs.push(S); else if (px > S - m) xs.push(-S); if (py < m) ys.push(S); else if (py > S - m) ys.push(-S);
  for (const a of xs) for (const b of ys) fn(px + a, py + b);
}
const canvasTex = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = o.clampS ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; return t; };

export async function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .3, 3000);
  cam.position.set(0, CAM_Y, CAM_Z); cam.rotation.order = 'YXZ'; 
  scene.fog = new THREE.Fog(C(.86, .36, .62), 40, 1100);

  // ---- ciel (inchangé)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2500, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uNight: { value: 0 } },
    vertexShader: 'varying float vY;void main(){vY=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uNight;varying float vY;
      void main(){
        vec3 h=mix(vec3(.86,.36,.62),vec3(.04,.03,.12),uNight), m=mix(vec3(.52,.25,.76),vec3(.03,.03,.11),uNight), t=mix(vec3(.15,.14,.62),vec3(.008,.012,.045),uNight);
        vec3 c=mix(h,m,smoothstep(.0,.2,vY)); c=mix(c,t,smoothstep(.12,.7,vY));
        float n=fract(sin(dot(floor(gl_FragCoord.xy/1.5),vec2(12.9898,78.233)))*43758.5453);
        c=floor(c*31.+n)/31.;
        gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(sky);

  // ---- texture gazon : brins, nuances sèches, quelques pâquerettes / pissenlits / trèfles
  const S = 512, gc = document.createElement('canvas'); gc.width = gc.height = S; const g = gc.getContext('2d');
  g.fillStyle = '#427f2c'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 520; i++) { const px = rnd(S), py = rnd(S), r = rnd(40, 12); g.fillStyle = `rgba(${rnd(50, 30) | 0},${rnd(70, 80) | 0},${rnd(30, 10) | 0},.16)`; wrapDraw(S, px, py, r, (x, y) => { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); }); }
  const greens = ['#2f6a22', '#3b7a29', '#4a8c32', '#5c9c3c', '#6fae48', '#85bd55', '#8f9b45', '#2a5c1f'];
  g.globalAlpha = .8;
  for (let i = 0; i < 9500; i++) { const px = rnd(S), py = rnd(S), L = rnd(8, 5), a = -Math.PI / 2 + rnd(1.1, -.55); g.strokeStyle = greens[(Math.random() * greens.length) | 0]; g.lineWidth = rnd(.8, .7); wrapDraw(S, px, py, 14, (x, y) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }); }
  g.globalAlpha = 1;
  for (let i = 0; i < 16; i++) wrapDraw(S, rnd(S), rnd(S), 6, (x, y) => { g.strokeStyle = '#f4f2ea'; g.lineWidth = 1.3; for (let k = 0; k < 8; k++) { const a = k * .785; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6); g.stroke(); } g.fillStyle = '#f2c230'; g.beginPath(); g.arc(x, y, 1.4, 0, 6.3); g.fill(); });
  for (let i = 0; i < 10; i++) wrapDraw(S, rnd(S), rnd(S), 5, (x, y) => { g.fillStyle = '#e8c416'; g.beginPath(); g.arc(x, y, 2.3, 0, 6.3); g.fill(); g.fillStyle = '#f6e45a'; g.fillRect(x - 1, y - 1, 1.5, 1.5); });
  for (let i = 0; i < 16; i++) wrapDraw(S, rnd(S), rnd(S), 4, (x, y) => { g.fillStyle = '#c487d4'; g.beginPath(); g.arc(x, y, 1.7, 0, 6.3); g.fill(); });
  const grassTex = canvasTex(gc);

  // ---- texture route : bitume granuleux, bandes d'usure, fissures, lignes blanches usées, accotements en gravier
  const RW = 256, RH = 512, rc = document.createElement('canvas'); rc.width = RW; rc.height = RH; const r = rc.getContext('2d');
  r.fillStyle = '#3b3b3f'; r.fillRect(0, 0, RW, RH);
  for (let i = 0; i < 260; i++) { const v = rnd(34, 36) | 0, y = rnd(RH), h = rnd(90, 14); r.fillStyle = `rgba(${v},${v},${v + 4},.33)`; for (const o of [0, -RH, RH]) r.fillRect(rnd(RW), y + o, rnd(70, 14), h); }
  for (let i = 0; i < 8000; i++) { const v = rnd(120, 30) | 0; r.fillStyle = `rgba(${v},${v},${v},.5)`; r.fillRect(rnd(RW), rnd(RH), 1, 1); r.fillStyle = 'rgba(14,14,16,.5)'; r.fillRect(rnd(RW), rnd(RH), 1, 1); }
  for (const cx of [77, 179]) { const gr = r.createLinearGradient(cx - 15, 0, cx + 15, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); r.fillStyle = gr; r.fillRect(cx - 15, 0, 30, RH); }
  for (let i = 0; i < 9; i++) { r.strokeStyle = 'rgba(12,12,15,.65)'; r.lineWidth = 1; r.beginPath(); let cx = rnd(RW - 60, 30), cy = rnd(RH); r.moveTo(cx, cy); for (let j = 0; j < 6; j++) { cx += rnd(12, -6); cy += rnd(26, 4); r.lineTo(cx, cy); } r.stroke(); }
  r.fillStyle = '#6d604d'; r.fillRect(0, 0, 18, RH); r.fillRect(238, 0, 18, RH); // accotements gravier
  for (let i = 0; i < 900; i++) { const v = rnd(90, 60) | 0; r.fillStyle = `rgba(${v + 20},${v + 8},${v - 10},.7)`; r.fillRect(rnd(18), rnd(RH), 2, 2); r.fillRect(238 + rnd(18), rnd(RH), 2, 2); }
  for (const x0 of [18, 238]) { const gr = r.createLinearGradient(x0 === 18 ? 18 : 238, 0, x0 === 18 ? 28 : 228, 0); gr.addColorStop(0, 'rgba(109,96,77,.8)'); gr.addColorStop(1, 'rgba(109,96,77,0)'); r.fillStyle = gr; r.fillRect(Math.min(x0, x0 === 18 ? 18 : 228), 0, 10, RH); }
  r.fillStyle = '#e6e3d6'; r.fillRect(27, 0, 4, RH); r.fillRect(225, 0, 4, RH); // lignes de rive
  for (let y = 30; y < RH; y += RH) r.fillRect(125, y, 6, 118); // tireté central : 3 m de trait pour 10 m d'intervalle
  for (let i = 0; i < 380; i++) { const v = rnd(8, 54) | 0; r.fillStyle = `rgba(${v},${v},${v + 4},.75)`; const k = Math.random(); r.fillRect(k < .3 ? 27 : k < .6 ? 225 : 125, rnd(k < .6 ? RH : 118) + (k < .6 ? 0 : 30), rnd(3, 1), rnd(6, 1)); } // usure de la peinture
  const roadTex = canvasTex(rc, { clampS: true });

  // ---- texture bois (poteaux)
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256; const w = wc.getContext('2d');
  w.fillStyle = '#4b3727'; w.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 160; i++) { const v = rnd(40, 20) | 0; w.fillStyle = `rgba(${v + 40},${v + 22},${v},.5)`; w.fillRect(rnd(64), rnd(256), rnd(2, 1), rnd(90, 20)); }
  for (let i = 0; i < 5; i++) { w.fillStyle = 'rgba(25,16,10,.7)'; w.beginPath(); w.ellipse(rnd(64), rnd(256), 3, 6, 0, 0, 6.3); w.fill(); }
  const woodTex = canvasTex(wc);

  // ---- terrain (maillage dense près de la caméra, très large au loin)
  const NX = 200, NZ = 260, NV = (NX + 1) * (NZ + 1), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), uv = new Float32Array(NV * 2);
  for (let iz = 0, k = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++, k++) {
    const u = ix / NX * 2 - 1, s = iz / NZ, X = Math.sign(u) * u * u * 1500, Z = 12 - 1500 * Math.pow(s, 2.2), q = -Z, dx = (roadNear(X, q), RD);
    const n1 = nn(X * .2, Z * .2), n2 = nn(X * 1.7, Z * 1.7), dry = sstep(.25, .85, n1), v = .92 + .1 * n2, vg = (1 - sstep(3.6, 6.5, dx)) * .8;
    pos.set([X, H(X, Z), Z], k * 3); uv.set([X / 5, Z / 5], k * 2);
    col.set([(1 + .18 * dry) * v * (1 - vg * .0) + vg * .0 + vg * (.0), (1 - .02 * dry) * v, (1 - .22 * dry) * v], k * 3);
    col[k * 3] = ((1 + .18 * dry) * (1 - vg) + 1.0 * vg) * v; col[k * 3 + 1] = ((1 - .02 * dry) * (1 - vg) + .84 * vg) * v; col[k * 3 + 2] = ((1 - .22 * dry) * (1 - vg) + .62 * vg) * v;
  }
  const idx = new Uint32Array(NX * NZ * 6);
  for (let iz = 0, q = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) { const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, b, c, b, d, c], q); q += 6; }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tg.setIndex(new THREE.BufferAttribute(idx, 1)); tg.computeVertexNormals();
  const tmat = new THREE.MeshLambertMaterial({ map: grassTex, vertexColors: true }); oldPC(tmat, 'terrain');
  const terrain = new THREE.Mesh(tg, tmat); terrain.frustumCulled = false; scene.add(terrain);

  // ---- route : ruban bombé qui suit l'axe, accotements en gravier
  const us = [0, .035, .071, .12, .3, .5, .7, .88, .929, .965, 1], NU = us.length;
  function ribbon(P, mat, lift) {
    const rp = [], ruv = [], ri = []; let sAcc = 0;
    P.forEach((Q, j) => {
      const A0 = P[Math.max(j - 1, 0)], B0 = P[Math.min(j + 1, P.length - 1)], tx = B0.x - A0.x, tq = B0.z - A0.z, L = Math.hypot(tx, tq) || 1, nx = tq / L, nq = -tx / L;
      if (j) sAcc += Math.hypot(Q.x - P[j - 1].x, Q.z - P[j - 1].z);
      us.forEach(u => {
        const o = (u - .5) * ROAD_W, d = Math.abs(u - .5), yy = d <= ASPHALT / 2 ? .05 + .07 * (1 - (d / (ASPHALT / 2)) ** 2) : .05 - .09 * ((d - ASPHALT / 2) / (.5 - ASPHALT / 2));
        rp.push(Q.x + nx * o, hr(Q.z) + yy + lift, -(Q.z + nq * o)); ruv.push(u, sAcc / 13);
      });
    });
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i, b = a + 1, c = a + NU, d = c + 1; ri.push(a, b, c, b, d, c); }
    { const a = ri[0], b = ri[1], c = ri[2], ux = rp[b * 3] - rp[a * 3], uz = rp[b * 3 + 2] - rp[a * 3 + 2], vx = rp[c * 3] - rp[a * 3], vz = rp[c * 3 + 2] - rp[a * 3 + 2];
      if (uz * vx - ux * vz < 0) for (let i = 0; i < ri.length; i += 3) { const t = ri[i + 1]; ri[i + 1] = ri[i + 2]; ri[i + 2] = t; } } // triangles tournés vers le haut
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); g.setIndex(ri); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m);
  }
  const rmat = new THREE.MeshLambertMaterial({ map: roadTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); oldPC(rmat, 'road');
  ribbon(PA, rmat, 0);

  // ---- lumières : soleil bas, chaud, venant de la gauche
  const hemi = new THREE.HemisphereLight(0x8a7bff, 0x3a2a48, 1.9), sun = new THREE.DirectionalLight(0xffa585, 2.1); sun.position.set(-60, 25, 30);
  scene.add(hemi, sun);

  // ---- poteaux télégraphiques en bois + câbles
  const wmat = new THREE.MeshLambertMaterial({ map: woodTex }); oldPC(wmat, 'wood');
  const imat = new THREE.MeshLambertMaterial({ color: 0xb8bcc0 }); oldPC(imat, 'insul');
  const PH = 9, poleGeo = new THREE.CylinderGeometry(.11, .15, PH, 8), armGeo = new THREE.BoxGeometry(2.4, .12, .13), braceGeo = new THREE.BoxGeometry(.9, .07, .08), insGeo = new THREE.CylinderGeometry(.04, .06, .2, 6);
  poleGeo.translate(0, PH / 2, 0); poleGeo.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v * 3; });
  const line = [16, 26], step = [-27.5, 14], att = [[-.9, PH - .1, 0], [.9, PH - .1, 0], [0, PH + .32, 0]]; let poles = [], poleRoot = null, poleVariant = null;
  const wireT = { value: 0 }, wireMat = new THREE.MeshBasicMaterial({ color: 0x17171d }); // léger vent : les câbles ondulent
  wireMat.customProgramCacheKey = () => 'wire';
  wireMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = wireT;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nattribute float aU;\nattribute float aPh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float sw=sin(3.14159*aU);
        transformed.y+=sin(uTime*1.3+aPh+aU*4.0)*sw*.07;
        transformed.x+=sin(uTime*.9+aPh*1.7+aU*2.5)*sw*.05;
        transformed.z+=sin(uTime*1.1+aPh*.6+aU*3.1)*sw*.05;`);
  };
  function buildPoles(phone) { // poteaux + câbles (reconstruits si on passe de l'ordinateur au téléphone, ex. rotation de l'écran)
    if (poleRoot) { scene.remove(poleRoot); poleRoot.traverse(o => { if (o.isMesh && o.material === wireMat) o.geometry.dispose(); }); }
    poleRoot = new THREE.Group(); scene.add(poleRoot); poles = []; poleVariant = phone;
  for (let k = -1; k <= 4; k++) {
    let px = line[0] + step[0] * k, pq = line[1] + step[1] * k; if (phone && k === 1) { px = -17.4; pq = 47.7; } const G = new THREE.Group(); // téléphone : le 2e poteau est éloigné (et à gauche) pour ne pas être caché par le panneau « À propos »
    G.add(new THREE.Mesh(poleGeo, wmat));
    const arm = new THREE.Mesh(armGeo, wmat); arm.position.y = PH - .35; G.add(arm);
    [-1, 1].forEach(s => { const b = new THREE.Mesh(braceGeo, wmat); b.position.set(s * .55, PH - .75, 0); b.rotation.z = s * -.7; G.add(b); });
    att.forEach(([ax, ay]) => { const i = new THREE.Mesh(insGeo, imat); i.position.set(ax, ay - .08 + (ax === 0 ? .2 : 0), 0); G.add(i); });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.15, .2, 8), wmat); cap.position.y = PH + .1; G.add(cap);
    G.position.set(px, H(px, -pq) - .2, -pq); G.rotation.y = Math.atan(step[0] / -step[1]); G.updateMatrixWorld(true); poleRoot.add(G); poles.push(G);
  }
  for (let i = 0; i < poles.length - 1; i++) for (const a of att) {
    const p0 = poles[i].localToWorld(new THREE.Vector3(...a)), p1 = poles[i + 1].localToWorld(new THREE.Vector3(...a)), pts = [];
    for (let s = 0; s <= 24; s++) { const u = s / 24, p = p0.clone().lerp(p1, u); p.y -= 1.5 * 4 * u * (1 - u); pts.push(p); }
    const tg2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .018, 4, false), nv = tg2.attributes.position.count, au = new Float32Array(nv), ph = new Float32Array(nv).fill(rnd(6.28));
    for (let v = 0; v < nv; v++) au[v] = Math.floor(v / 5) / 24; // 5 sommets par anneau (4 segments radiaux + 1)
    tg2.setAttribute('aU', new THREE.BufferAttribute(au, 1)); tg2.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    poleRoot.add(new THREE.Mesh(tg2, wireMat));
  }

  }

  // ---- bornes blanches à bande rouge
  const bw = new THREE.MeshLambertMaterial({ color: 0xe9e7e2 }), br = new THREE.MeshLambertMaterial({ color: 0xcc1a14, emissive: 0x2a0402 }); oldPC(bw, 'bw'); oldPC(br, 'br');
  const bBody = new THREE.CylinderGeometry(.07, .075, .78, 10), bCap = new THREE.SphereGeometry(.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), bBand = new THREE.CylinderGeometry(.0725, .0725, .13, 10);
  [[4.0, 6.6], ...[50, 95, 150].map(q => [roadX(q) - 2.6, q])].forEach(([bx, q]) => {
    const G = new THREE.Group();
    const b = new THREE.Mesh(bBody, bw); b.position.y = .39; const c = new THREE.Mesh(bCap, bw); c.position.y = .78; c.scale.y = 1.3; const e = new THREE.Mesh(bBand, br); e.position.y = .6;
    G.add(b, c, e); G.position.set(bx, H(bx, -q) - .03, -q); scene.add(G);
  });

  // ---- lunes (3 croissants fins) et cirrus : inchangés
  const mc = document.createElement('canvas'); mc.width = mc.height = 64; const m = mc.getContext('2d');
  m.fillStyle = '#fff'; m.beginPath(); m.arc(32, 32, 20, 0, 6.3); m.fill();
  m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(38, 28, 18.5, 0, 6.3); m.fill();
  const mt = new THREE.CanvasTexture(mc);
  const moons = [[-.56, .78, 31, .7], [-.50, .71, 23, -.5], [-.40, .825, 15, .2]].map(([nx, ny, s, rot]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, rotation: rot, fog: false, depthWrite: false, color: 0xfff4e0 }));
    sp.scale.set(s, s, 1); sp.userData = { nx, ny }; scene.add(sp); return sp;
  });
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 24; const c2 = cc.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const xx = rnd(50), ww = rnd(60, 40), gr = c2.createLinearGradient(xx, 0, xx + ww, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${rnd(.4, .3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = gr; c2.fillRect(xx, rnd(14, 4), ww, rnd(2.2, .8));
  }
  const ct = new THREE.CanvasTexture(cc);
  const cirrus = [[-.75, .30, 240], [-.2, .37, 200], [.3, .26, 230], [.8, .34, 210]].map(([az, el, wd]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .3, fog: false, depthWrite: false, color: 0xffc8f0 }));
    sp.scale.set(wd, wd * .19, 1); sp.userData = { az, el }; scene.add(sp); return sp;
  });

  // ---- poteau de panneaux (Panneaux.glb) : les 4 panneaux sont le menu. Au premier plan, penché d'environ 4° vers la gauche.
  const post = new THREE.Group(); scene.add(post);
  const pg = await new GLTFLoader().loadAsync('./Panneaux.glb');
  const KEYS = { 'Projets': 'projets', 'FILMS': 'films', 'Collaborations': 'collaborations', 'A propos': 'apropos', 'A_propos': 'apropos' }, signs = [], signMats = [];
  pg.scene.traverse(o => {
    if (!o.isMesh) return;
    const old = o.material, isSign = !!old.map;
    const mm = new THREE.MeshLambertMaterial({ color: isSign ? 0xffffff : 0x8a8c92, map: old.map || null, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: old.map || null, emissiveIntensity: isSign ? .22 : 0 });
    oldPC(mm, isSign ? 'sign' : 'post'); o.material = mm; signMats.push(mm);
    if (KEYS[o.name]) signs.push({ mesh: o, key: KEYS[o.name], faceZ: KEYS[o.name] === 'projets' || KEYS[o.name] === 'collaborations' ? 1 : -1 });
  });
  post.add(pg.scene); post.rotation.order = 'ZYX'; post.rotation.y = .419; post.rotation.z = .07; // tourné de 24° sur son axe (les panneaux tendent vers le fond) et penché de 4° vers la gauche
  // petit coffret électrique au pied du poteau (un peu à gauche), avec son chapeau de magicien qui frétille au vent
  const ag = await new GLTFLoader().loadAsync('./armoire.glb'); let hat = null; const hatQ = new THREE.Quaternion(), qTmp = new THREE.Quaternion(), eTmp = new THREE.Euler();
  ag.scene.traverse(o => {
    if (!o.isMesh) return; const old = o.material, isHat = o.name === 'Cone';
    const mm = new THREE.MeshLambertMaterial({ map: old.map, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: old.map, emissiveIntensity: .2 }); oldPC(mm, isHat ? 'hat' : 'cab'); o.material = mm; signMats.push(mm);
    if (isHat) { hat = o; hatQ.copy(o.quaternion); }
  });
  const cab = ag.scene; cab.rotation.y = 1.46; scene.add(cab); // tourné vers la droite de la caméra
  // liseret : copie du panneau légèrement agrandie, placée derrière lui => épouse exactement sa forme (pointe comprise)
  const RED = C(1, .1, .05), YEL = C(1, .85, .1);
  signs.forEach(sg => {
    const gg = sg.mesh.geometry; gg.computeBoundingBox(); const bb = gg.boundingBox, cxy = [(bb.max.x + bb.min.x) / 2, (bb.max.y + bb.min.y) / 2], hx = (bb.max.x - bb.min.x) / 2, hy = (bb.max.y - bb.min.y) / 2;
    const mt = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uColor: { value: YEL.clone() }, uOp: { value: 1 }, uTime: { value: 0 }, uC: { value: new THREE.Vector2(...cxy) }, uH: { value: new THREE.Vector2(hx, hy) }, uS: { value: new THREE.Vector2(sg.mesh.scale.x, sg.mesh.scale.y) } },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 uColor;uniform float uOp,uTime;uniform vec2 uC,uH,uS;varying vec2 vP;
        void main(){ // tirets qui suivent le contour : abscisse curviligne approchée sur le rectangle englobant
          vec2 p=(vP-uC)/uH; float a=uH.x*uS.x,b=uH.y*uS.y,d;
          if(abs(p.x)>=abs(p.y)){ d=p.x>0.?b*(p.y+1.):2.*b+2.*a+b*(1.-p.y); } else { d=p.y>0.?2.*b+a*(1.-p.x):4.*b+2.*a+a*(p.x+1.); }
          if(fract((d-uTime*1.6)/.9)>.55) discard;
          gl_FragColor=vec4(uColor,uOp);}` });
    const ol = new THREE.Mesh(gg, mt);
    ol.scale.set(1 + .22 / sg.mesh.scale.x, 1 + .22 / sg.mesh.scale.y, 1); ol.position.z = -sg.faceZ * .7; ol.visible = false; sg.mesh.add(ol); sg.outline = ol;
  });

  // ---- rouge-gorge posé sur le haut du panneau PROJETS (avant la pointe). Il regarde à gauche / à droite, cligne, remue la queue, sautille ; au clic il s'envole vers la droite.
  const prj = signs.find(g => g.key === 'projets');
  post.updateMatrixWorld(true); prj.mesh.updateWorldMatrix(true, false);
  const bbP = prj.mesh.geometry.boundingBox, toPost = post.matrixWorld.clone().invert().multiply(prj.mesh.matrixWorld);
  const perch = new THREE.Vector3(bbP.min.x + .78 * (bbP.max.x - bbP.min.x), bbP.max.y, (bbP.max.z + bbP.min.z) / 2).applyMatrix4(toPost);
  const RS = 1.7; // taille (unités du poteau) : un peu plus grand que nature pour rester lisible
  const rob = new THREE.Group(); rob.position.copy(perch); rob.scale.setScalar(RS); post.add(rob);
  const pitchG = new THREE.Group(), yawG = new THREE.Group(), bodyG = new THREE.Group(); rob.add(pitchG); pitchG.add(yawG); yawG.add(bodyG);
  const vcol = (geo, fn) => { const ps = geo.attributes.position, cs = new Float32Array(ps.count * 3), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i).normalize(); fn(v, c); cs[i * 3] = c.r; cs[i * 3 + 1] = c.g; cs[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(cs, 3)); return geo; };
  const mixc = (c, r, g, b, w) => { const t = new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace); c.lerp(t, Math.min(1, Math.max(0, w))); };
  const mkV = key => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 }); oldPC(m, key); signMats.push(m); return m; };
  const mkP = (hex, key) => { const m = new THREE.MeshLambertMaterial({ color: hex, side: THREE.DoubleSide }); oldPC(m, key); signMats.push(m); return m; };
  const bodyGeo = vcol(new THREE.SphereGeometry(.3, 18, 14), (n, c) => {
    c.setRGB(0, 0, 0); mixc(c, .34, .23, .13, 1);                       // dos brun olive
    mixc(c, .5, .42, .33, sstep(-.15, -.55, n.y));                    // flancs gris-brun
    mixc(c, 1, .3, .04, sstep(-.1, .3, -n.x) * sstep(-.8, -.3, n.y)); // poitrine orange
    mixc(c, .8, .76, .66, sstep(-.6, -.92, n.y)); // ventre clair
  });
  const body = new THREE.Mesh(bodyGeo, mkV('robinB')); body.scale.set(1.3, 1, .88); bodyG.add(body); bodyG.position.y = .4; bodyG.rotation.z = -.42;
  const headG = new THREE.Group(); headG.position.set(-.34, .12, 0); bodyG.add(headG); // le cou : on tourne ici
  const headGeo = vcol(new THREE.SphereGeometry(.19, 16, 12), (n, c) => {
    c.setRGB(0, 0, 0); mixc(c, .36, .25, .14, 1);
    mixc(c, 1, .3, .04, sstep(-.05, .35, -n.x) * sstep(.75, .25, n.y));  // face et gorge orange
    mixc(c, .62, .58, .52, sstep(.2, .6, -n.x) * sstep(.45, .05, Math.abs(n.y + .55)) * .0);
  });
  const head = new THREE.Mesh(headGeo, mkV('robinH')); head.position.set(-.06, .1, 0); headG.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.034, .13, 6), mkP(0x2a211b, 'robinK')); beak.rotation.z = Math.PI / 2; beak.position.set(-.27, .09, 0); headG.add(beak);
  const eyeM = mkP(0x050403, 'robinE'), eyes = [1, -1].map(z => { const e = new THREE.Mesh(new THREE.SphereGeometry(.036, 8, 6), eyeM); e.position.set(-.17, .15, z * .125); headG.add(e); return e; });
  const tailG = new THREE.Group(); tailG.position.set(.36, .0, 0); bodyG.add(tailG);
  const tailGeo = new THREE.BoxGeometry(.4, .03, .15); tailGeo.translate(.2, 0, 0); tailG.add(new THREE.Mesh(tailGeo, mkP(0x5a4230, 'robinT')));
  const wingM = mkP(0x5b4430, 'robinW'), wingGeo = new THREE.SphereGeometry(.2, 10, 8);
  const folded = [1, -1].map(z => { const w = new THREE.Mesh(wingGeo, wingM); w.scale.set(1.5, .75, .3); w.position.set(.06, .0, z * .2); w.rotation.z = .12; bodyG.add(w); return w; });
  const legM = mkP(0x3a2a20, 'robinL'), legs = [1, -1].map(z => { const l = new THREE.Mesh(new THREE.CylinderGeometry(.013, .013, .24, 5), legM); l.geometry.translate(0, .12, 0); l.position.set(-.02, 0, z * .08); rob.add(l); return l; });
  const fw = [1, -1].map(z => { const g2 = new THREE.Group(), m2 = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 6), wingM); m2.scale.set(1.2, .12, 2.1); m2.position.z = z * .42; g2.add(m2); g2.position.set(.02, .1, z * .1); g2.visible = false; bodyG.add(g2); return g2; });
  let rst = 'perch', yaw = 2.4, yawT = 2.4, hoff = 0, hFrom = 0, hTo = 0, hT0 = 0, hDur = .2, hRoll = 0, rollT = 0, hNext = 1.5, bNext = 3, b0 = -9, fNext = 4, f0 = -9, hopNext = 8, hop0 = -9, tFly = 0, tGone = 0, tBack = 0;
  const rr = (a, b) => a + Math.random() * (b - a), LOOK = [-2.1, -1.8, -1.2, -.6, 0, 0, .35, -.4]; // directions du regard relatives au corps (qui fait face à la droite de l'écran)
  const rv = new THREE.Vector3();
  function robinHit(cx, cy) {
    if (rst !== 'perch' || night > .02) return false; rob.getWorldPosition(rv); rv.y += .0; rv.project(cam); if (rv.z > 1) return false;
    const r2 = canvas.getBoundingClientRect(), X = (rv.x + 1) / 2 * r2.width + r2.left, Y = (1 - rv.y) / 2 * r2.height + r2.top - r2.height * .012;
    return Math.hypot(cx - X, cy - Y) < Math.max(30, r2.height * .045);
  }
  function robinFly() { if (rst !== 'perch') return; rst = 'fly'; tFly = performance.now() / 1000; yawT = Math.PI; hTo = hFrom = hoff; fw.forEach(g2 => g2.visible = true); folded.forEach(w => w.visible = false); }
  function updRobin(ts, dt) {
    const ez = k => 1 - (1 - k) ** 3;
    yaw += (yawT - yaw) * Math.min(1, dt * (rst === 'perch' ? 6 : 12)); yawG.rotation.y = yaw;
    if (rst === 'perch') {
      if (ts > hNext) { // coup d'œil : le cou pivote vite, puis s'immobilise
        hFrom = hoff; do { hTo = LOOK[(Math.random() * LOOK.length) | 0]; } while (Math.abs(hTo - hFrom) < .3);
        hT0 = ts; hDur = rr(.12, .26); rollT = rr(-.28, .28); hNext = ts + (Math.random() < .3 ? rr(.35, .8) : rr(1.6, 5));
      }
      const k = Math.min(1, (ts - hT0) / hDur); hoff = hFrom + (hTo - hFrom) * ez(k); hRoll += (rollT - hRoll) * Math.min(1, dt * 8);
      headG.rotation.y = hoff + Math.sin(ts * 5.3) * .02 * (1 - k * .5); headG.rotation.x = hRoll; headG.rotation.z = .05 * Math.sin(ts * 2.1) + (Math.abs(hoff) > 1.2 ? -.08 : 0);
      if (ts > bNext) { b0 = ts; bNext = ts + rr(2, 6.5); }
      const bk = ts - b0, bs = bk < .16 ? Math.max(.08, Math.abs(bk - .08) / .08) : 1; eyes.forEach(e => e.scale.y = bs);
      if (ts > fNext) { f0 = ts; fNext = ts + rr(2.5, 8); }
      const fk = ts - f0; tailG.rotation.z = fk < .9 ? Math.max(0, Math.sin(fk * 17)) * Math.exp(-fk * 3.2) * .55 : 0;
      tailG.rotation.z += Math.sin(ts * 1.7) * .02;
      if (ts > hopNext) { hop0 = ts; hopNext = ts + rr(9, 22); yawT = Math.min(2.8, Math.max(2.0, yawT + rr(-.35, .35))); }
      const hk = (ts - hop0) / .26; rob.position.y = perch.y + (hk >= 0 && hk < 1 ? .4 * 4 * hk * (1 - hk) : 0);
      bodyG.scale.y = 1 + .018 * Math.sin(ts * 3.3); pitchG.rotation.z = 0;
      folded.forEach(w => w.rotation.z = .12 + (hk >= 0 && hk < 1 ? .35 * Math.sin(hk * 3.14) : 0));
      return;
    }
    if (rst === 'fly') {
      const t = ts - tFly, a = .12 + .9 * Math.sin(t * 50);
      fw[0].rotation.x = -a; fw[1].rotation.x = a; headG.rotation.y += (0 - headG.rotation.y) * Math.min(1, dt * 12); headG.rotation.x = 0; eyes.forEach(e => e.scale.y = 1);
      const crouch = Math.min(1, t / .14); legs.forEach(l => l.scale.y = t < .1 ? 1 : Math.max(.25, 1 - (t - .1) * 6));
      rob.position.set(perch.x + 5 * t + 11 * t * t, perch.y + .35 * Math.sin(crouch * 1.57) + 2.6 * t + 1.6 * t * t, perch.z - 0.5 * t);
      pitchG.rotation.z = .32 * Math.min(1, t * 5); tailG.rotation.z = -.25;
      rob.getWorldPosition(rv); rv.project(cam);
      if (t > 4 || rv.x > 1.25 || rv.y > 1.2) { rst = 'gone'; tGone = ts; rob.visible = false; }
      return;
    }
    if (rst === 'gone') { if (ts - tGone > 22 && night < .02) { rst = 'return'; tBack = ts; rob.visible = true; yaw = 0; yawT = 0; fw.forEach(g2 => g2.visible = true); folded.forEach(w => w.visible = false); } return; }
    if (rst === 'return') { // il revient en volant de la droite et se repose
      const D = 2.8, k = Math.min(1, (ts - tBack) / D), e = 1 - (1 - k) ** 2.2, t = ts - tBack;
      const a = (k < .88 ? .12 + .8 * Math.sin(t * 50) : .1 + .3 * Math.sin(t * 50) * (1 - k) * 8) * (k < .97 ? 1 : 0);
      fw[0].rotation.x = -a; fw[1].rotation.x = a; headG.rotation.y = 0; hoff = 0;
      rob.position.set(perch.x + 70 * (1 - e), perch.y + 16 * (1 - e) ** 1.5, perch.z - 3 * (1 - e));
      pitchG.rotation.z = -.2 * (1 - k) + .25 * Math.sin(k * 3.14) * (k > .8 ? 1 : 0); legs.forEach(l => l.scale.y = k > .75 ? Math.min(1, .25 + (k - .75) * 3) : .25);
      tailG.rotation.z = .3 * Math.sin(k * 3.14);
      if (k >= 1) { rst = 'perch'; yawT = 2.4; fw.forEach(g2 => g2.visible = false); folded.forEach(w => w.visible = true); legs.forEach(l => l.scale.y = 1); rob.position.copy(perch); pitchG.rotation.z = 0; hNext = ts + 1; }
    }
  }
  let hoverKey = null, flashKey = null, flashT0 = 0, gustT0 = -1e9;
  // quel panneau est sous le doigt / la souris ? (rectangle écran du panneau, élargi pour le tactile)
  const pv = new THREE.Vector3();
  function pick(cx, cy) {
    if (robinHit(cx, cy)) return null; // cliquer sur l'oiseau ne déclenche pas le panneau
    const rc2 = canvas.getBoundingClientRect(); let best = null, bd = 1e9;
    for (const sg of signs) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, ok = true;
      for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) {
        pv.set(a, b, c).applyMatrix4(sg.mesh.matrixWorld).project(cam); if (pv.z > 1) ok = false;
        const X = (pv.x + 1) / 2 * rc2.width + rc2.left, Y = (1 - pv.y) / 2 * rc2.height + rc2.top; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y);
      }
      if (!ok) continue;
      const px = Math.max(8, (x1 - x0) * .06), py = Math.max(14, (y1 - y0) * .6);
      if (cx >= x0 - px && cx <= x1 + px && cy >= y0 - py && cy <= y1 + py) { const d = Math.hypot((cx - (x0 + x1) / 2) * .3, cy - (y0 + y1) / 2); if (d < bd) { bd = d; best = sg.key; } }
    }
    return best;
  }

  const hp = new THREE.Vector3();
  function hatHit(cx, cy) { // le chapeau est-il sous le doigt / la souris ?
    if (!hat || night > .02) return false; hat.getWorldPosition(hp); hp.y += .12 * cab.scale.x / .195; hp.project(cam); if (hp.z > 1) return false;
    const r2 = canvas.getBoundingClientRect(), X = (hp.x + 1) / 2 * r2.width + r2.left, Y = (1 - hp.y) / 2 * r2.height + r2.top;
    return Math.hypot(cx - X, cy - Y) < Math.max(34, r2.height * .05);
  }
  addEventListener('click', e => { if (hatHit(e.clientX, e.clientY)) gustT0 = performance.now(); if (robinHit(e.clientX, e.clientY)) robinFly(); });
  addEventListener('pointermove', e => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const k = night > .02 ? null : pick(e.clientX, e.clientY);
    if (k !== hoverKey) hoverKey = k; document.body.style.cursor = k || hatHit(e.clientX, e.clientY) || robinHit(e.clientX, e.clientY) ? 'pointer' : '';
  });
  document.documentElement.addEventListener('mouseleave', () => { hoverKey = null; document.body.style.cursor = ''; });

  // ---- avions très haut : on ne voit pas les avions, seulement leurs traînées blanches qui persistent longtemps.
  // Un avion apparaît hors de l'écran toutes les 20 s ; au démarrage, un premier avion est déjà dans le ciel visible, avec sa traînée déjà formée.
  const TR_R = 2300, TR_H = 9500, TR_V = 500, TR_MAX = 260, trails = [];
  const trMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, uniforms: { uNow: { value: 0 }, uNight: { value: 0 }, uPx: { value: 2 } },
    vertexShader: `attribute vec3 aPerp; attribute float aBirth; attribute float aSide; uniform float uNow; uniform float uPx; varying float vA; varying float vS;
      void main(){ float age=max(uNow-aBirth,0.); float hd=smoothstep(0.,5.,age); vec3 p=position+aPerp*(uPx*.85+age*.09); vS=aSide; /* largeur minimale ~1,7 px : jamais plus fin, sinon ça pixelise */ /* pointe très fine côté avion, s'élargit en vieillissant */
        vA=(.12+.88*hd)*pow(1.-smoothstep(3.,42.,age),1.25)*.7; /* s'efface progressivement */ gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float uNight; varying float vA; varying float vS;
      void main(){ vec3 c=mix(vec3(1.,.93,.97),vec3(.45,.5,.8),uNight); gl_FragColor=vec4(c,vA*(1.-.7*vS*vS)*(1.-.75*uNight)); }`
  });
  function makeTrail(S, V, preAges, ts) {
    const pos = new Float32Array(TR_MAX * 6), per = new Float32Array(TR_MAX * 6), bth = new Float32Array(TR_MAX * 2), sd = new Float32Array(TR_MAX * 2), idx = [];
    for (let i = 0; i < TR_MAX - 1; i++) { const a = 2 * i; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPerp', new THREE.BufferAttribute(per, 3)); g.setAttribute('aBirth', new THREE.BufferAttribute(bth, 1)); g.setAttribute('aSide', new THREE.BufferAttribute(sd, 1)); g.setIndex(idx);
    g.setDrawRange(0, 0); const mesh = new THREE.Mesh(g, trMat); mesh.frustumCulled = false; scene.add(mesh);
    const T = { mesh, g, S, V, t0: ts, n: 0, last: ts, done: false }, c3 = new THREE.Vector3(), d = new THREE.Vector3(), vp = new THREE.Vector3(), pr = new THREE.Vector3(), P = new THREE.Vector3();
    const write = (i, pt, birth) => { // écrit une paire de sommets (les deux bords du ruban) à l'emplacement i
      d.copy(pt).sub(cam.position).normalize(); c3.copy(cam.position).addScaledVector(d, TR_R);
      vp.copy(V).addScaledVector(d, -V.dot(d)).normalize(); pr.crossVectors(d, vp).normalize();
      for (let s2 = 0; s2 < 2; s2++) { const k = i * 2 + s2, sg = s2 ? 1 : -1; pos.set([c3.x, c3.y, c3.z], k * 3); per.set([pr.x * sg, pr.y * sg, pr.z * sg], k * 3); bth[k] = birth; sd[k] = sg; }
      ['position', 'aPerp', 'aBirth', 'aSide'].forEach(a => g.attributes[a].needsUpdate = true);
    };
    T.put = (k0, pt, birth) => { // écrit un point (paire de sommets) dans l'emplacement k0
      d.copy(pt).sub(cam.position).normalize(); c3.copy(cam.position).addScaledVector(d, TR_R);
      vp.copy(V).addScaledVector(d, -V.dot(d)).normalize(); pr.crossVectors(d, vp).normalize();
      for (let s2 = 0; s2 < 2; s2++) { const k = k0 * 2 + s2, sg = s2 ? 1 : -1; pos.set([c3.x, c3.y, c3.z], k * 3); per.set([pr.x * sg, pr.y * sg, pr.z * sg], k * 3); bth[k] = birth; sd[k] = sg; }
    };
    T.add = (pt, birth) => { if (T.n >= TR_MAX - 1) { T.done = true; return; } T.put(T.n, pt, birth); T.n++; T.flush(); };
    T.flush = () => { g.setDrawRange(0, T.n * 6); ['position', 'aPerp', 'aBirth', 'aSide'].forEach(a => g.attributes[a].needsUpdate = true); };
    T.head = ts2 => { if (T.n >= 1 && !T.done) { T.put(T.n, P.copy(S).addScaledVector(V, ts2 - T.t0), ts2); T.flush(); } }; // la pointe suit l'avion en continu : aucune saccade
    for (const age of preAges) T.add(P.copy(S).addScaledVector(V, -age), ts - age); // traînée déjà formée
    T.add(P.copy(S), ts);
    return T;
  }
  const skyPt = (az, el) => { const d = dir(az, el, 1), k = (TR_H - CAM_Y) / d.y; return d.multiplyScalar(k).add(cam.position); }; // point à l'altitude des avions dans cette direction du ciel
  const psi0 = rnd(6.283); // couloir aérien principal : la plupart des avions le suivent (dans un sens ou dans l'autre)
  function spawnPlane(ts, first) {
    const hf = Math.atan(TH * cam.aspect), elMax = pitchDay + Math.atan(TH) * .85;
    let S, V, tries = 0, ok = false;
    while (!ok && tries++ < 40) {
      const r = Math.random(), psi = psi0 + (r < .45 ? 0 : r < .8 ? Math.PI : r < .9 ? 1.57 + rnd(.5, -.25) : -1.57 + rnd(.5, -.25)) + rnd(.14, -.07), hv = new THREE.Vector3(Math.sin(psi), 0, -Math.cos(psi));
      V = hv.clone().multiplyScalar(TR_V);
      if (first) { S = skyPt(camYaw + rnd(1.8 * hf, -.9 * hf), rnd(elMax - .12, .12)); ok = true; }
      else { // vol en ligne droite à altitude constante : passe à une distance aléatoire de nous et entre dans le ciel visible par un bord
        const L = rnd(45000, -25000), perp = new THREE.Vector3(-hv.z, 0, hv.x), s0 = rnd(95000, 60000);
        S = cam.position.clone().addScaledVector(perp, L).addScaledVector(hv, -s0); S.y = TR_H;
        const d = S.clone().sub(cam.position), az = Math.atan2(d.x, -d.z);
        ok = Math.abs(az - camYaw) > hf + .06 && Math.abs(az - camYaw) < 1.7;
        if (ok) { const d2 = S.clone().addScaledVector(V, 180).sub(cam.position), a2 = Math.atan2(d2.x, -d2.z); ok = Math.abs(a2 - camYaw) < hf + .5; } // il doit traverser (ou frôler) le ciel visible
      }
    }
    if (!ok) { nextPlane = ts + 3; return; }
    const pre = []; if (first) for (let a = 43; a > 0; a -= .25) pre.push(a);
    trails.push(makeTrail(S, V, pre, ts));
  }
  let nextPlane = -1, planesInit = false;
  const P2 = new THREE.Vector3(), dd = new THREE.Vector3();
  function updTrails(ts) {
    trMat.uniforms.uNow.value = ts; trMat.uniforms.uNight.value = night;
    if (!planesInit) { planesInit = true; nextPlane = ts + 20; spawnPlane(ts, true); }
    else if (ts > nextPlane) { nextPlane = ts + 20; spawnPlane(ts, false); }
    for (let i = trails.length - 1; i >= 0; i--) {
      const T = trails[i];
      if (!T.done) {
        if (ts - T.last > 4) T.last = ts - .25;
        while (ts - T.last >= .25 && !T.done) { T.last += .25; P2.copy(T.S).addScaledVector(T.V, T.last - T.t0); T.add(P2, T.last);
          dd.copy(P2).sub(cam.position); const az = Math.atan2(dd.x, -dd.z); if (Math.abs(az - camYaw) > 1.9 || dd.length() > 160000) T.done = true; }
      }
      T.head(ts);
      if (ts - T.last > 44) { scene.remove(T.mesh); T.g.dispose(); trails.splice(i, 1); }
    }
  }

  // ---- oiseaux : passent au loin, seuls / à deux / à trois, dans toutes les directions, un groupe toutes les 3 à 7 s
  const bf = [1, 0, -1].map(a => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const b = c.getContext('2d'); b.strokeStyle = '#15121c'; b.fillStyle = '#15121c'; b.lineCap = 'round'; b.lineWidth = 3;
    b.beginPath(); b.moveTo(32, 18); b.quadraticCurveTo(21, 14 - 8 * a, 5, 17 - 12 * a); b.moveTo(32, 18); b.quadraticCurveTo(43, 14 - 8 * a, 59, 17 - 12 * a); b.stroke();
    b.beginPath(); b.ellipse(32, 18, 3.2, 2, 0, 0, 6.3); b.fill(); return new THREE.CanvasTexture(c);
  });
  const bseq = [0, 1, 2, 1], birds = Array.from({ length: 15 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bf[1], transparent: true, fog: false, depthWrite: false })); sp.visible = false; sp.scale.set(4, 2, 1); scene.add(sp); return { sp, on: false }; });
  let nextBird = 2000, camYaw = 0;
  function spawnBirds(t) {
    const n = [1, 1, 1, 2, 2, 3][(Math.random() * 6) | 0], az = camYaw + rnd(1.3, -.65), p0 = dir(az, rnd(.4, .06), rnd(120, 140)); p0.y += CAM_Y;
    const hd = rnd(6.283), sp = rnd(10, 6), life = rnd(5, 9) * 1.5, vel = new THREE.Vector3(Math.cos(hd) * sp, rnd(2, -1), Math.sin(hd) * sp);
    for (let i = 0; i < n; i++) {
      const b = birds.find(o => !o.on); if (!b) return;
      Object.assign(b, { on: true, t0: t, life, ph: rnd(10), p: p0.clone().add(new THREE.Vector3(rnd(10, -5), rnd(6, -3), rnd(10, -5))), v: vel.clone().multiplyScalar(rnd(.15, .93)) });
    }
  }

  // ---- état et boucle
  let night = 0, prog = 0, pitchDay = .1, pitch = .1, TH = Math.tan(25 * Math.PI / 180), run = false, last = 0;
  const cFog = [C(.86, .36, .62), C(.03, .03, .10)], cSky = [C(.54, .48, 1), C(.1, .1, .3)], cGnd = [C(.23, .16, .32), C(.02, .02, .06)], cSun = [C(1, .65, .52), C(.2, .2, .45)];
  function draw(t, dt) {
    cirrus.forEach(c => { c.userData.az += dt * .0052; if (c.userData.az > 1.05) c.userData.az = -1.05; c.position.copy(dir(c.userData.az, c.userData.el, 430)); c.material.opacity = .3 * (1 - night * .6); });
    wireT.value = t / 1000;
    if (hat) { // vent : léger balancement permanent + rafales de temps en temps où le chapeau frétille
      const ts = t / 1000, g = Math.pow(Math.max(0, Math.sin(ts * .5)), 30), gt = t - gustT0, ge = gt < 0 || gt > 1400 ? 0 : (gt < 60 ? gt / 60 : Math.exp(-(gt - 60) / 330)); // rafale ambiante brève + coup de vent au clic (vif, net)
      hat.quaternion.copy(hatQ).multiply(qTmp.setFromEuler(eTmp.set(Math.sin(ts * 1.3) * .012 + g * Math.sin(ts * 22) * .05 + ge * Math.sin(gt * .027) * .11, 0, Math.sin(ts * 1.1 + 1) * .015 + g * Math.sin(ts * 17 + 2) * .06 + ge * Math.sin(gt * .021 + 1) * .13)));
    }
    updRobin(t / 1000, dt);
    updTrails(t / 1000);
    const fade = 1 - sstep(.45, .8, night); post.visible = cab.visible = night < .85; signMats.forEach(m => { m.transparent = fade < 1; m.opacity = fade; });
    signs.forEach(sg => { // liseret jaune au survol ; clignote rouge / jaune au clic
      const fl = flashKey === sg.key && t - flashT0 < 1000; // clignotement : 1 seconde
      const c = fl ? (((t - flashT0) / 70 | 0) % 2 ? YEL : RED) : hoverKey === sg.key || flashKey === sg.key ? YEL : null;
      sg.outline.visible = !!c && fade > .02; if (c) { const u = sg.outline.material.uniforms; u.uColor.value.copy(c); u.uOp.value = fade; u.uTime.value = t / 1000; }
    });
    if (t > nextBird && night < .3) { spawnBirds(t); nextBird = t + 3000 + Math.random() * 4000; }
    birds.forEach(b => {
      if (!b.on) return; const age = (t - b.t0) / 1000; if (age > b.life) { b.on = false; b.sp.visible = false; return; }
      b.p.addScaledVector(b.v, dt); b.sp.position.set(b.p.x, b.p.y + Math.sin(age * 2 + b.ph) * .4, b.p.z); b.sp.visible = true;
      b.sp.material.map = bf[bseq[((t * .011 + b.ph) | 0) % 4]]; b.sp.material.opacity = Math.min(1, age / 1.5, (b.life - age) / 1.5) * (1 - night);
    });
    scene.fog.color.copy(cFog[0]).lerp(cFog[1], night);
    hemi.color.copy(cSky[0]).lerp(cSky[1], night); hemi.groundColor.copy(cGnd[0]).lerp(cGnd[1], night); sun.color.copy(cSun[0]).lerp(cSun[1], night);
    sun.intensity = 2.1 * (1 - night * .8);
    sky.material.uniforms.uNight.value = night; cam.rotation.x = pitch;
    R.render(scene, cam);
  }
  function frame(t) { if (!run) return; requestAnimationFrame(frame); if (t - last < 33) return; const dt = Math.min((t - last) / 1000, .1); last = t; draw(t, dt); }
  function size() {
    R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight;
    const half = Math.min(40, Math.max(25, Math.atan(Math.tan(32 * Math.PI / 180) / cam.aspect) * 180 / Math.PI)); // champ plus large en portrait
    cam.fov = half * 2; cam.updateProjectionMatrix(); TH = Math.tan(half * Math.PI / 180);
    camYaw = YAW * sstep(1.3, .7, cam.aspect); cam.rotation.y = -camYaw; // sur téléphone (portrait) : caméra tournée vers la droite pour voir la borne
    pitchDay = CREST_ELEV + Math.atan(.08 * TH); pitch = pitchDay + prog * (NIGHT_PITCH - pitchDay); // la crête reste à ~46 % de la hauteur d'écran
    const tp = sstep(1.2, .6, cam.aspect); if (poleVariant !== (tp > .5)) buildPoles(tp > .5); // 0 = ordinateur, 1 = téléphone en portrait
    const ps = .15 + .1 * tp, pq = 5.1 + .3 * tp, px = -2.3 + .75 * tp; // téléphone : poteau plus proche, plus grand
    cam.position.x = -1.75 * tp; // téléphone : caméra décalée à gauche => poteau et coffret restent sur le gazon, sans être rognés
    post.scale.setScalar(ps); post.position.set(px, H(px, -pq) - .05, -pq);
    const k = ps / .15, cx = px - (.28 + .07 * tp) * k * (1 - tp) - .8 * tp, cz = -pq + .6 + .5 * tp; // coffret : téléphone = à gauche et bien plus près que le poteau (pas dans le même axe)
    cab.rotation.y = 1.46 - .52 * tp; // téléphone : pivoté de 30° vers la gauche
    cab.scale.setScalar(.195 * k); cab.position.set(cx, H(cx, cz) - .02, cz);
    trMat.uniforms.uPx.value = 2 * TR_R * TH / innerHeight; // mètres par pixel à la distance des traînées
    const tx2 = TH * cam.aspect;
    moons.forEach(sp => {
      const { nx, ny } = sp.userData, k = nx * tx2, el = pitchDay + Math.atan(ny * TH); let az = Math.atan(k);
      for (let i = 0; i < 6; i++) az = Math.asin(Math.max(-1, Math.min(1, k * (Math.cos(az) * Math.cos(pitchDay) + Math.tan(el) * Math.sin(pitchDay)))));
      sp.position.copy(dir(az + camYaw, el, 450));
    });
    if (!run) draw(performance.now(), 0);
  }
  addEventListener('resize', size); size();
  return {
    start() { if (!run) { run = true; requestAnimationFrame(frame); } },
    stop() { run = false; },
    setNight(v) { night = v; }, setPitch(v) { prog = v; pitch = pitchDay + v * (NIGHT_PITCH - pitchDay); },
    pick, hover(k) { hoverKey = k; }, flash(k) { flashKey = k; flashT0 = performance.now(); }, halo(k) { flashKey = k; flashT0 = performance.now(); }
  };
}
