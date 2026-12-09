// Scène 3D "crépuscule violet", vue en survol (25 m) sur une immense plaine de collines fleuries,
// 3 lunes, ligne haute tension avec balises rouges, cirrus. Rendu façon jeu PC du début des années 2000.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CAM_Y = 25, CAM_Z = 0, DAY_PITCH = .075, NIGHT_PITCH = .65, OBJ_D = 6, TAN_HALF = Math.tan(25 * Math.PI / 180);
const rnd = (a = 1, b = 0) => b + Math.random() * a;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const dir = (az, el, d) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d);

// --- topographie : plaine plate à l'infini (horizon droit) + grandes collines. La plus grande est à 1/4 de l'écran depuis la gauche.
let MAINX = -100, LR = 0;
const MAIN_Z = -260, MAIN_H = 19.5; // sommet à ~40 % de la hauteur de l'écran
const mainXFor = a => -.5 * TAN_HALF * a * -MAIN_Z;
function H(x, z) {
  const hills = [[MAINX, MAIN_Z, MAIN_H, 120], [250, -420, 12, 150], [-420, -700, 8, 220], [520, -600, 11, 200], [140, -190, 11, 60], [-230, -200, 9, 70],
    [-90, -120, 6, 40], [70, -95, 5, 30], [-20, -75, 3, 22], [30, -130, 4, 35], [200, -150, 6, 50]];
  let y = 1.2 * Math.sin(x * .011 + z * .007) * Math.sin(z * .013 - x * .005); LR = 0;
  for (const [hx, hz, h, r] of hills) { const e = Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r)); y += h * e; if (h >= 8) LR = Math.max(LR, e); }
  return y;
}

// look "vieux jeu PC" : contraste dur, grain, couleurs 5 bits tramées, bruit par texel, et mélange herbe/roche selon l'altitude
function oldPC(mat, key, o = {}) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = s => {
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' + (o.rock ? '\nvarying float vRock;\nuniform sampler2D rockMap;' : ''))
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float n=h21(floor(gl_FragCoord.xy/1.5));
        vec3 c=gl_FragColor.rgb;
        c=(c-.5)*1.14+.5;
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.9);
        c+=(n-.5)*.05;
        c=floor(c*31.+n)/31.;
        gl_FragColor.rgb=clamp(c,0.,1.);`);
    if (o.rock) {
      f = f.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 rk=texture2D(rockMap,vMapUv*1.6).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb,rk,vRock*.92);
        diffuseColor.rgb*=.78+.44*h21(floor(vMapUv*512.));`);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRock;\nvarying float vRock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock=aRock;');
      s.uniforms.rockMap = { value: o.rock };
    }
    s.fragmentShader = f;
  };
}

export async function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .5, 3000);
  cam.position.set(0, CAM_Y, CAM_Z); cam.rotation.order = 'YXZ';
  scene.fog = new THREE.Fog(C(.86, .36, .62), 100, 1500);
  MAINX = mainXFor(innerWidth / innerHeight);

  // ---- ciel : bleu-violet profond, large bande rose au coucher du soleil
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

  // ---- terrain : maillage dense près de la caméra, très large au loin
  const NX = 220, NZ = 160, NV = (NX + 1) * (NZ + 1);
  const VX = new Float32Array(NV), VZ = new Float32Array(NV), pos = new Float32Array(NV * 3), col = new Float32Array(NV * 3), rock = new Float32Array(NV), uv = new Float32Array(NV * 2);
  for (let iz = 0, k = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++, k++) {
    const u = ix / NX * 2 - 1, s = iz / NZ; VX[k] = Math.sign(u) * u * u * 1700; VZ[k] = 10 - 2400 * s * s; uv[k * 2] = VX[k] / 18; uv[k * 2 + 1] = VZ[k] / 18;
  }
  const idx = new Uint32Array(NX * NZ * 6);
  for (let iz = 0, q = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) { const a = iz * (NX + 1) + ix, b = a + 1, c = a + NX + 1, d = c + 1; idx.set([a, b, c, b, d, c], q); q += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aRock', new THREE.BufferAttribute(rock, 1)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  function heights() {
    for (let k = 0; k < NV; k++) {
      const X = VX[k], Z = VZ[k], y = H(X, Z), t = Math.pow(Math.min(Math.max(y / 18, 0), 1), .7), v = .9 + .1 * Math.sin(X * .21 + Z * .13) * Math.sin(X * .09 - Z * .17);
      pos[k * 3] = X; pos[k * 3 + 1] = y; pos[k * 3 + 2] = Z; rock[k] = sstep(.5, .92, LR);
      col[k * 3] = (.30 + .45 * t) * v; col[k * 3 + 1] = (.38 + .57 * t) * v; col[k * 3 + 2] = .80 * v;
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.aRock.needsUpdate = true; g.computeVertexNormals();
  }
  heights();

  const S = 512, tc = document.createElement('canvas'); tc.width = tc.height = S; const x = tc.getContext('2d');
  x.fillStyle = '#215c34'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd(30, 10) | 0},${rnd(70, 70) | 0},${rnd(40, 30) | 0},.35)`; x.fillRect(rnd(S), rnd(S), rnd(10, 3), rnd(18, 5)); }
  for (let i = 0; i < 2600; i++) { const px = rnd(S), py = rnd(S); x.strokeStyle = `rgba(${rnd(60, 20) | 0},${rnd(90, 90) | 0},${rnd(50, 30) | 0},.55)`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd(3, -1.5), py - rnd(9, 3)); x.stroke(); }
  const pal = ['#c9a0ff', '#9d6bff', '#ffffff', '#7a4fe0', '#e6c8ff', '#b58cff'];
  for (let i = 0; i < 760; i++) { const px = rnd(S), py = rnd(S), r = rnd(2.2, .9); x.fillStyle = pal[i % pal.length]; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); if (r > 1.7) { x.fillStyle = '#f6e27a'; x.fillRect(px - .5, py - .5, 1.3, 1.3); } }
  const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.magFilter = THREE.NearestFilter;
  // roche : gris-brun, éclats, fissures, un peu de lichen
  const RS = 256, rc = document.createElement('canvas'); rc.width = rc.height = RS; const rx = rc.getContext('2d');
  rx.fillStyle = '#6f6a74'; rx.fillRect(0, 0, RS, RS);
  for (let i = 0; i < 700; i++) { const v = rnd(70, 70) | 0; rx.fillStyle = `rgba(${v},${v - 4},${v + 6},.45)`; rx.fillRect(rnd(RS), rnd(RS), rnd(9, 2), rnd(7, 2)); }
  for (let i = 0; i < 36; i++) { rx.strokeStyle = 'rgba(30,26,38,.55)'; rx.lineWidth = 1; rx.beginPath(); let cx = rnd(RS), cy = rnd(RS); rx.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += rnd(14, -7); cy += rnd(14, -4); rx.lineTo(cx, cy); } rx.stroke(); }
  for (let i = 0; i < 70; i++) { rx.fillStyle = 'rgba(110,128,84,.5)'; rx.fillRect(rnd(RS), rnd(RS), rnd(4, 1), rnd(3, 1)); }
  const rockTex = new THREE.CanvasTexture(rc); rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping; rockTex.colorSpace = THREE.SRGBColorSpace; rockTex.magFilter = THREE.NearestFilter;
  const tmat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: true }); oldPC(tmat, 'terrain', { rock: rockTex });
  const terrain = new THREE.Mesh(g, tmat); terrain.frustumCulled = false; scene.add(terrain);
  const hemi = new THREE.HemisphereLight(0x8a7bff, 0x2a1a60, 2.6), sun = new THREE.DirectionalLight(0xff9fd0, 1.6); sun.position.set(-20, 30, 10);
  scene.add(hemi, sun);

  // ---- lunes : trois croissants très fins, à ~1/4 de l'écran depuis la gauche
  const mc = document.createElement('canvas'); mc.width = mc.height = 64; const m = mc.getContext('2d');
  m.fillStyle = '#fff'; m.beginPath(); m.arc(32, 32, 20, 0, 6.3); m.fill();
  m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(38, 28, 18.5, 0, 6.3); m.fill();
  const mt = new THREE.CanvasTexture(mc);
  const moons = [[-.56, .415, 31, .7], [-.50, .385, 23, -.5], [-.40, .435, 15, .2]].map(([ndc, el, s, r]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, rotation: r, fog: false, depthWrite: false, color: 0xfff4e0 }));
    sp.scale.set(s, s, 1); sp.userData = { ndc, el }; scene.add(sp); return sp;
  });
  function placeMoons() {
    const tx = TAN_HALF * cam.aspect;
    moons.forEach(sp => {
      const { ndc, el } = sp.userData, k = ndc * tx; let az = Math.atan(k);
      for (let i = 0; i < 6; i++) az = Math.asin(Math.max(-1, Math.min(1, k * (Math.cos(az) * Math.cos(DAY_PITCH) + Math.tan(el) * Math.sin(DAY_PITCH)))));
      sp.position.copy(dir(az, el, 450));
    });
  }

  // ---- cirrus (peu nombreux, très transparents) : ils dérivent puis reviennent de l'autre côté, il y en a toujours
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 24; const c2 = cc.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const xx = rnd(50), w = rnd(60, 40), gr = c2.createLinearGradient(xx, 0, xx + w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${rnd(.4, .3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = gr; c2.fillRect(xx, rnd(14, 4), w, rnd(2.2, .8));
  }
  const ct = new THREE.CanvasTexture(cc);
  const cirrus = [[-.75, .30, 240], [-.2, .37, 200], [.3, .26, 230], [.8, .34, 210]].map(([az, el, w]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .3, fog: false, depthWrite: false, color: 0xffc8f0 }));
    sp.scale.set(w, w * .19, 1); sp.userData = { az, el }; scene.add(sp); return sp;
  });

  // ---- pylônes gris (un seul maillage fusionné), câbles, balises rouges désynchronisées
  const up = new THREE.Vector3(0, 1, 0), parts = [];
  const strut = (a, b, t) => {
    const d = b.clone().sub(a), len = d.length(), geo = new THREE.BoxGeometry(t, len, t);
    geo.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1)));
    parts.push(geo);
  };
  const PH = 20, lv = [[0, 3.4], [.3, 2.2], [.55, 1.3], [.8, .8], [.92, .5], [1, .35]], SG = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const cr = (i, k) => new THREE.Vector3(SG[k][0] * lv[i][1], lv[i][0] * PH, SG[k][1] * lv[i][1]);
  for (let i = 0; i < lv.length - 1; i++) for (let k = 0; k < 4; k++) {
    const k2 = (k + 1) % 4;
    strut(cr(i, k), cr(i + 1, k), .34 - .045 * i);
    strut(cr(i, k), cr(i + 1, k2), .1); strut(cr(i, k2), cr(i + 1, k), .1);
    strut(cr(i + 1, k), cr(i + 1, k2), .12);
  }
  const tips = [];
  [[.64, 5.2], [.78, 4.4], [.9, 3.4]].forEach(([f, L]) => {
    const y = f * PH; strut(new THREE.Vector3(-L, y, 0), new THREE.Vector3(L, y, 0), .24);
    [-1, 1].forEach(s => {
      strut(new THREE.Vector3(s, y - 1.8, 0), new THREE.Vector3(s * L, y, 0), .12);
      strut(new THREE.Vector3(s * L, y, 0), new THREE.Vector3(s * L, y - 1.2, 0), .16);
      tips.push([s * L, y - 1.3, 0]);
    });
  });
  strut(new THREE.Vector3(0, PH, 0), new THREE.Vector3(0, PH * 1.1, 0), .14); tips.push([0, PH * 1.1, 0]);
  const pgeo = mergeGeometries(parts);
  const pmat = new THREE.MeshLambertMaterial({ color: 0x9fa1ab, flatShading: true }); oldPC(pmat, 'pylon');
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 32; const gx = glowC.getContext('2d');
  const gg = gx.createRadialGradient(16, 16, 0, 16, 16, 16); gg.addColorStop(0, 'rgba(255,0,0,1)'); gg.addColorStop(.5, 'rgba(255,0,0,1)'); gg.addColorStop(1, 'rgba(255,0,0,0)');
  gx.fillStyle = gg; gx.fillRect(0, 0, 32, 32); const glow = new THREE.CanvasTexture(glowC);

  // espacement 60 (x2+), un pylône derrière la caméra (j = 0) pour que les câbles continuent hors champ
  const N = 8, plist = Array.from({ length: N }, (_, j) => { const i = j - 1; return [42 - 4 * i, -55 - 60 * i]; }), towers = [], leds = [];
  plist.forEach(([tx, tz], j) => {
    const P = new THREE.Mesh(pgeo, pmat), nx = plist[Math.min(j + 1, N - 1)], pv = plist[Math.max(j - 1, 0)];
    P.position.set(tx, 0, tz); P.rotation.y = Math.atan((nx[0] - pv[0]) / (nx[1] - pv[1])); scene.add(P); towers.push(P);
    const led = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
    led.scale.set(.014, .014, 1); led.material.opacity = 0; scene.add(led);
    leds.push({ led, phase: Math.random() * 2, period: 1.7 + Math.random() * .7 });
  });
  const SEG = 12, cab = new Float32Array((N - 1) * tips.length * SEG * 6), cabG = new THREE.BufferGeometry();
  cabG.setAttribute('position', new THREE.BufferAttribute(cab, 3));
  const cabLines = new THREE.LineSegments(cabG, new THREE.LineBasicMaterial({ color: 0x4a4c58 })); cabLines.frustumCulled = false; scene.add(cabLines);
  function placePylons() {
    towers.forEach((P, j) => { P.position.y = H(P.position.x, P.position.z) - .4; P.updateMatrixWorld(true); leds[j].led.position.set(P.position.x, P.position.y + PH * 1.1 + .5, P.position.z); });
    let o = 0;
    for (let i = 0; i < N - 1; i++) for (const tp of tips) {
      const a = towers[i].localToWorld(new THREE.Vector3(...tp)), b = towers[i + 1].localToWorld(new THREE.Vector3(...tp));
      let prev = a.clone();
      for (let s = 1; s <= SEG; s++) { const u = s / SEG, q = a.clone().lerp(b, u); q.y -= 2.2 * 4 * u * (1 - u); cab.set([prev.x, prev.y, prev.z, q.x, q.y, q.z], o); o += 6; prev = q; }
    }
    cabG.attributes.position.needsUpdate = true;
  }
  placePylons();

  // ---- objet / personnage (matériau remplacé : plus de rendu noir sans environnement)
  const obj = new THREE.Group(); scene.add(obj);
  const gltf = await new GLTFLoader().loadAsync('./Emerald.glb');
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const old = o.material, c = old.color ? old.color.clone() : new THREE.Color(0x19c37d);
    if (c.r + c.g + c.b < .06) c.set(0x19c37d);
    const mm = new THREE.MeshLambertMaterial({ color: c, map: old.map || null, flatShading: true, emissive: c.clone().multiplyScalar(.3), emissiveMap: old.map || null });
    oldPC(mm, 'obj'); o.material = mm;
  });
  obj.add(gltf.scene);
  let mixer = null; const A = {};
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(gltf.scene);
    gltf.animations.forEach(a => { A[a.name.toLowerCase()] = mixer.clipAction(a); });
    A.idle?.play();
  }

  // ---- état et boucle
  let night = 0, pitch = DAY_PITCH, pressed = false, tx = 0, ty = 0, sx = 0, sy = 0, sc = 1, run = false, last = 0, lastAspect = innerWidth / innerHeight;
  const K = () => 5.6 / innerHeight;
  const cFog = [C(.86, .36, .62), C(.03, .03, .10)], cSky = [C(.54, .48, 1), C(.1, .1, .3)], cGnd = [C(.16, .1, .38), C(.02, .02, .06)], cSun = [C(1, .62, .82), C(.2, .2, .45)];
  function draw(t, dt) {
    cirrus.forEach(c => { c.userData.az += dt * .0052; if (c.userData.az > 1.05) c.userData.az = -1.05; c.position.copy(dir(c.userData.az, c.userData.el, 430)); c.material.opacity = .3 * (1 - night * .6); });
    leds.forEach(l => { l.led.material.opacity = (((t / 1000 + l.phase) % l.period) / l.period) < .16 ? 1 : 0; }); // allumage / extinction instantanés
    if (mixer) mixer.update(dt);
    sx += (tx - sx) * .25; sy += (ty - sy) * .25; sc += ((pressed ? .9 : 1) - sc) * .25;
    obj.position.set(sx * K() + Math.sin(t / 1300) * .06, CAM_Y + Math.sin(pitch) * OBJ_D - sy * K() + (pressed ? 0 : Math.sin(t / 900) * .12) - night * 4, CAM_Z - Math.cos(pitch) * OBJ_D);
    if (mixer) obj.rotation.set(0, 0, -sx * K() * .2); else obj.rotation.set(sy * K() * .35, Math.sin(t / 1800) * .35, -sx * K() * .35);
    obj.scale.setScalar(sc * (pressed && !mixer ? 1 + Math.sin(t / 40) * .015 : 1));
    obj.visible = night < .7;
    scene.fog.color.copy(cFog[0]).lerp(cFog[1], night);
    hemi.color.copy(cSky[0]).lerp(cSky[1], night); hemi.groundColor.copy(cGnd[0]).lerp(cGnd[1], night); sun.color.copy(cSun[0]).lerp(cSun[1], night);
    sun.intensity = 1.6 * (1 - night * .8);
    sky.material.uniforms.uNight.value = night; cam.rotation.x = pitch;
    R.render(scene, cam);
  }
  function frame(t) { if (!run) return; requestAnimationFrame(frame); if (t - last < (pressed ? 15 : 33)) return; const dt = Math.min((t - last) / 1000, .1); last = t; draw(t, dt); }
  function size() {
    R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); placeMoons();
    if (Math.abs(cam.aspect - lastAspect) > .05) { lastAspect = cam.aspect; MAINX = mainXFor(cam.aspect); heights(); placePylons(); } // la grande colline reste à 1/4 de l'écran
    if (!run) draw(performance.now(), 0);
  }
  addEventListener('resize', size); size();
  return {
    start() { if (!run) { run = true; requestAnimationFrame(frame); } },
    stop() { run = false; },
    setNight(v) { night = v; }, setPitch(v) { pitch = DAY_PITCH + v * (NIGHT_PITCH - DAY_PITCH); },
    press(v) {
      if (v === pressed) return; pressed = v;
      if (A.idle && A.move) { const [a, b] = v ? [A.idle, A.move] : [A.move, A.idle]; b.reset().play(); a.crossFadeTo(b, .25, false); }
    },
    drag(dx, dy) { tx = dx; ty = dy; }, pop() { sc = 1.3; }
  };
}
