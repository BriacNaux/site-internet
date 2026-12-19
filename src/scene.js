// Scène "route de campagne au crépuscule" : caméra à 2 m, légère contre-plongée sur une montée,
// route goudronnée en S, talus herbeux, poteaux télégraphiques en bois avec câbles, bornes blanches à bande rouge.
// Ciel, lunes, cirrus, étoiles et rendu "vieux jeu PC" inchangés.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CAM_Y = 2, CAM_Z = 0, YAW = .14, NIGHT_PITCH = .8, OBJ_D = 6, CREST_ELEV = .0253, ROAD_W = 7, ASPHALT = .858;
const rnd = (a = 1, b = 0) => b + Math.random() * a;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const dir = (az, el, d) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d);

// ---------- topographie : q = distance devant la caméra (q = -z)
const RP = [[-30, -24], [-12, -16], [0, -9.5], [5, -6.2], [10, -3.5], [20, -1], [35, 2], [60, 4], [100, 11], [140, 21], [170, 26], [230, 33], [300, 37]]; // la route arrive par le coin gauche de la caméra
function xc(q) { // axe de la route : S doux (Catmull-Rom)
  if (q <= RP[0][0]) return RP[0][1]; if (q >= RP[RP.length - 1][0]) return RP[RP.length - 1][1];
  let i = 0; while (q > RP[i + 1][0]) i++;
  const p0 = RP[Math.max(i - 1, 0)][1], p1 = RP[i][1], p2 = RP[i + 1][1], p3 = RP[Math.min(i + 2, RP.length - 1)][1], t = (q - RP[i][0]) / (RP[i + 1][0] - RP[i][0]), t2 = t * t, t3 = t2 * t;
  return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
const hr = q => 6 * Math.exp(-(((q - 170) / 105) ** 2)); // profil de la montée : la crête (q ~ 140-170) fait l'horizon
const nn = (x, z) => (Math.sin(x * .083 + z * .047) + Math.sin(x * .041 - z * .093 + 1.7) + .5 * Math.sin(x * .21 + z * .17 + .6)) / 2.5;
function H(x, z) {
  const q = -z, dxs = x - xc(q), dx = Math.abs(dxs), h0 = hr(q);
  let y = h0 + (dxs < 0 ? 3 : 2) * Math.exp(-Math.max(q, 0) / 32) * sstep(3, 20, dx) * (1 + .25 * nn(x * .5, z * .5)); // talus, plus marqués près de la caméra
  y += .4 * nn(x, z) + .12 * nn(x * 3.1, z * 3.1) + 1.2 * nn(x * .3, z * .3) * sstep(60, 170, q); // ondulations, crête vallonnée
  const w = 1 - sstep(3.7, 11, dx); return y * (1 - w) + h0 * w; // la route est creusée dans la pente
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
  cam.position.set(0, CAM_Y, CAM_Z); cam.rotation.order = 'YXZ'; cam.rotation.y = -YAW; // caméra légèrement tournée vers la droite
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
    const u = ix / NX * 2 - 1, s = iz / NZ, X = Math.sign(u) * u * u * 1500, Z = 12 - 1500 * Math.pow(s, 2.2), q = -Z, dx = Math.abs(X - xc(q));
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
  const qs = []; for (let q = -12; q <= 230; q += q < 60 ? 1 : q < 160 ? 2 : 4) qs.push(q);
  const us = [0, .035, .071, .12, .3, .5, .7, .88, .929, .965, 1], NU = us.length, rp = [], ruv = [], ri = []; let sAcc = 0;
  qs.forEach((q, j) => {
    const x0 = xc(q), x1 = xc(q + .5), n = new THREE.Vector2(1, (x1 - x0) / .5).normalize(); if (j) sAcc += Math.hypot(x0 - xc(qs[j - 1]), q - qs[j - 1]);
    us.forEach(u => {
      const o = (u - .5) * ROAD_W, d = Math.abs(u - .5), yy = d <= ASPHALT / 2 ? .05 + .07 * (1 - (d / (ASPHALT / 2)) ** 2) : .05 - .09 * ((d - ASPHALT / 2) / (.5 - ASPHALT / 2));
      rp.push(x0 + n.x * o, hr(q) + yy, -q + n.y * o); ruv.push(u, sAcc / 13);
    });
  });
  for (let j = 0; j < qs.length - 1; j++) for (let i = 0; i < NU - 1; i++) { const a = j * NU + i, b = a + 1, c = a + NU, d = c + 1; ri.push(a, b, c, b, d, c); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(ruv, 2)); rg.setIndex(ri); rg.computeVertexNormals();
  const rmat = new THREE.MeshLambertMaterial({ map: roadTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); oldPC(rmat, 'road');
  const road = new THREE.Mesh(rg, rmat); road.frustumCulled = false; scene.add(road);

  // ---- lumières : soleil bas, chaud, venant de la gauche
  const hemi = new THREE.HemisphereLight(0x8a7bff, 0x3a2a48, 1.9), sun = new THREE.DirectionalLight(0xffa585, 2.1); sun.position.set(-60, 25, 30);
  scene.add(hemi, sun);

  // ---- poteaux télégraphiques en bois + câbles
  const wmat = new THREE.MeshLambertMaterial({ map: woodTex }); oldPC(wmat, 'wood');
  const imat = new THREE.MeshLambertMaterial({ color: 0xb8bcc0 }); oldPC(imat, 'insul');
  const PH = 9, poleGeo = new THREE.CylinderGeometry(.11, .15, PH, 8), armGeo = new THREE.BoxGeometry(2.4, .12, .13), braceGeo = new THREE.BoxGeometry(.9, .07, .08), insGeo = new THREE.CylinderGeometry(.04, .06, .2, 6);
  poleGeo.translate(0, PH / 2, 0); poleGeo.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v * 3; });
  const poles = [], line = [10.5, 26], step = [-27.5, 14], att = [[-.9, PH - .1, 0], [.9, PH - .1, 0], [0, PH + .32, 0]];
  for (let k = -1; k <= 4; k++) {
    const px = line[0] + step[0] * k, pq = line[1] + step[1] * k, G = new THREE.Group();
    G.add(new THREE.Mesh(poleGeo, wmat));
    const arm = new THREE.Mesh(armGeo, wmat); arm.position.y = PH - .35; G.add(arm);
    [-1, 1].forEach(s => { const b = new THREE.Mesh(braceGeo, wmat); b.position.set(s * .55, PH - .75, 0); b.rotation.z = s * -.7; G.add(b); });
    att.forEach(([ax, ay]) => { const i = new THREE.Mesh(insGeo, imat); i.position.set(ax, ay - .08 + (ax === 0 ? .2 : 0), 0); G.add(i); });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.15, .2, 8), wmat); cap.position.y = PH + .1; G.add(cap);
    G.position.set(px, H(px, -pq) - .2, -pq); G.rotation.y = Math.atan(step[0] / -step[1]); G.updateMatrixWorld(true); scene.add(G); poles.push(G);
  }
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
  for (let i = 0; i < poles.length - 1; i++) for (const a of att) {
    const p0 = poles[i].localToWorld(new THREE.Vector3(...a)), p1 = poles[i + 1].localToWorld(new THREE.Vector3(...a)), pts = [];
    for (let s = 0; s <= 24; s++) { const u = s / 24, p = p0.clone().lerp(p1, u); p.y -= 1.5 * 4 * u * (1 - u); pts.push(p); }
    const tg2 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .018, 4, false), nv = tg2.attributes.position.count, au = new Float32Array(nv), ph = new Float32Array(nv).fill(rnd(6.28));
    for (let v = 0; v < nv; v++) au[v] = Math.floor(v / 5) / 24; // 5 sommets par anneau (4 segments radiaux + 1)
    tg2.setAttribute('aU', new THREE.BufferAttribute(au, 1)); tg2.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    scene.add(new THREE.Mesh(tg2, wireMat));
  }

  // ---- bornes blanches à bande rouge, au bord gauche de la route
  const bw = new THREE.MeshLambertMaterial({ color: 0xe9e7e2 }), br = new THREE.MeshLambertMaterial({ color: 0xcc1a14, emissive: 0x2a0402 }); oldPC(bw, 'bw'); oldPC(br, 'br');
  const bBody = new THREE.CylinderGeometry(.07, .075, .78, 10), bCap = new THREE.SphereGeometry(.075, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), bBand = new THREE.CylinderGeometry(.0725, .0725, .13, 10);
  [16, 55, 100, 150].forEach(q => {
    const bx = xc(q) + 4.15, G = new THREE.Group();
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

  // ---- poteau de panneaux (Panneaux.glb) : les 4 panneaux sont le menu. Légèrement décentré vers la gauche, à ~9 m de la caméra.
  const post = new THREE.Group(); scene.add(post);
  const pg = await new GLTFLoader().loadAsync('./Panneaux.glb');
  const KEYS = { 'Projets': 'projets', 'FILMS': 'films', 'Collaborations': 'collaborations', 'A propos': 'apropos' }, signs = [], signMats = [];
  pg.scene.traverse(o => {
    if (!o.isMesh) return;
    const old = o.material, isSign = !!old.map;
    const mm = new THREE.MeshLambertMaterial({ color: isSign ? 0xffffff : 0x8a8c92, map: old.map || null, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: old.map || null, emissiveIntensity: isSign ? .22 : 0 });
    oldPC(mm, isSign ? 'sign' : 'post'); o.material = mm; signMats.push(mm);
    if (KEYS[o.name]) signs.push({ mesh: o, key: KEYS[o.name], faceZ: (o.name === 'Projets' || o.name === 'Collaborations') ? 1 : -1 });
  });
  post.add(pg.scene); post.position.set(.66, H(.66, -9) - .05, -9);
  // halo rouge autour du panneau choisi
  const hcv = document.createElement('canvas'); hcv.width = 512; hcv.height = 128; const hx = hcv.getContext('2d');
  const rr = (x, y, w, h, r) => { hx.beginPath(); hx.moveTo(x + r, y); hx.arcTo(x + w, y, x + w, y + h, r); hx.arcTo(x + w, y + h, x, y + h, r); hx.arcTo(x, y + h, x, y, r); hx.arcTo(x, y, x + w, y, r); hx.closePath(); };
  hx.shadowColor = '#ff1010'; hx.shadowBlur = 38; hx.strokeStyle = '#ff2a2a'; hx.lineWidth = 12; rr(51, 21, 410, 85, 10); hx.stroke(); hx.stroke(); hx.fillStyle = 'rgba(255,20,20,.22)'; hx.fill();
  const haloTex = new THREE.CanvasTexture(hcv); let haloState = null;
  function setHalo(key) {
    if (haloState) { haloState.mesh.parent?.remove(haloState.mesh); haloState.mesh.material.dispose(); haloState = null; }
    const sg = key && signs.find(x => x.key === key); if (!sg) return;
    const mat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3), mat); mesh.position.z = 1.35 * sg.faceZ; mesh.renderOrder = 10; sg.mesh.add(mesh); haloState = { mesh, t0: performance.now() };
  }
  // quel panneau est sous le doigt / la souris ? (rectangle écran du panneau, élargi pour le tactile)
  const pv = new THREE.Vector3();
  function pick(cx, cy) {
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

  // ---- état et boucle
  let night = 0, prog = 0, pitchDay = .1, pitch = .1, TH = Math.tan(25 * Math.PI / 180), run = false, last = 0;
  const cFog = [C(.86, .36, .62), C(.03, .03, .10)], cSky = [C(.54, .48, 1), C(.1, .1, .3)], cGnd = [C(.23, .16, .32), C(.02, .02, .06)], cSun = [C(1, .65, .52), C(.2, .2, .45)];
  function draw(t, dt) {
    cirrus.forEach(c => { c.userData.az += dt * .0052; if (c.userData.az > 1.05) c.userData.az = -1.05; c.position.copy(dir(c.userData.az, c.userData.el, 430)); c.material.opacity = .3 * (1 - night * .6); });
    wireT.value = t / 1000;
    const fade = 1 - sstep(.45, .8, night); post.visible = night < .85; signMats.forEach(m => { m.transparent = fade < 1; m.opacity = fade; });
    if (haloState) haloState.mesh.material.opacity = Math.min(1, (t - haloState.t0) / 150) * (.85 + .15 * Math.sin(t / 90)) * fade;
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
    pitchDay = CREST_ELEV + Math.atan(.16 * TH); pitch = pitchDay + prog * (NIGHT_PITCH - pitchDay); // la crête reste à ~42 % de la hauteur d'écran
    post.scale.setScalar(.3 + .12 * sstep(1.2, .6, cam.aspect)); // panneaux plus grands (plus faciles à toucher) en portrait
    const tx2 = TH * cam.aspect;
    moons.forEach(sp => {
      const { nx, ny } = sp.userData, k = nx * tx2, el = pitchDay + Math.atan(ny * TH); let az = Math.atan(k);
      for (let i = 0; i < 6; i++) az = Math.asin(Math.max(-1, Math.min(1, k * (Math.cos(az) * Math.cos(pitchDay) + Math.tan(el) * Math.sin(pitchDay)))));
      sp.position.copy(dir(az + YAW, el, 450));
    });
    if (!run) draw(performance.now(), 0);
  }
  addEventListener('resize', size); size();
  return {
    start() { if (!run) { run = true; requestAnimationFrame(frame); } },
    stop() { run = false; },
    setNight(v) { night = v; }, setPitch(v) { prog = v; pitch = pitchDay + v * (NIGHT_PITCH - pitchDay); },
    pick, halo: setHalo
  };
}
