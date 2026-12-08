// Scène 3D "crépuscule violet", vue en survol (25 m) : collines fleuries, pic à gauche, 3 lunes,
// ligne haute tension avec balises rouges, cirrus. Rendu façon jeu PC du début des années 2000
// (couleurs 16 bits tramées, grain, textures sans lissage de près).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CAM_Y = 25, CAM_Z = 0, DAY_PITCH = .035, NIGHT_PITCH = .7, OBJ_D = 6;
const rnd = (a = 1, b = 0) => b + Math.random() * a;
const MOUNDS = [[-70, -85, 9, 26], [48, -80, 7, 24], [5, -62, 3.5, 16], [-20, -150, 8, 36], [95, -140, 9, 34], [-120, -130, 8, 32]];
const PEAKS = [[-20, -112, 15.6, 55], [80, -200, 9, 70], [-100, -215, 8, 75]]; // le premier est le pic principal (~40 % de l'écran)
function H(x, z) {
  let y = 0;
  for (const [mx, mz, h, r] of MOUNDS) y += h * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / (r * r));
  for (const [px, pz, h, r] of PEAKS) y += h * Math.exp(-Math.hypot(x - px, z - pz) / r * 1.3);
  const d = Math.hypot(x, z - CAM_Z); if (d > 120) y -= (d - 120) ** 2 * .0006; // le monde s'affaisse au loin
  return y;
}
const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
const dir = (az, el, d) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d);

// look "vieux jeu PC" : contraste dur, grain, couleurs 5 bits tramées, bruit par texel
function oldPC(mat, key, texelNoise) {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float n=h21(floor(gl_FragCoord.xy/1.5));
        vec3 c=gl_FragColor.rgb;
        c=(c-.5)*1.14+.5;
        c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.9);
        c+=(n-.5)*.05;
        c=floor(c*31.+n)/31.;
        gl_FragColor.rgb=clamp(c,0.,1.);`);
    if (texelNoise) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=.78+.44*h21(floor(vMapUv*512.));');
  };
}

export async function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .5, 700);
  cam.position.set(0, CAM_Y, CAM_Z); cam.rotation.order = 'YXZ';
  scene.fog = new THREE.Fog(C(.86, .36, .62), 80, 430);

  // ---- ciel : bleu-violet profond, large bande rose au coucher du soleil
  const sky = new THREE.Mesh(new THREE.SphereGeometry(520, 24, 16), new THREE.ShaderMaterial({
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

  // ---- terrain (grande étendue, facettes visibles)
  const g = new THREE.PlaneGeometry(700, 620, 140, 124); g.rotateX(-Math.PI / 2); g.translate(0, 0, -250);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i), Z = p.getZ(i), y = H(X, Z), t = Math.pow(Math.min(Math.max(y / 16, 0), 1), .7), v = .9 + .1 * Math.sin(X * .21 + Z * .13) * Math.sin(X * .09 - Z * .17);
    p.setY(i, y); col.set([(.30 + .45 * t) * v, (.38 + .57 * t) * v, .80 * v], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const S = 512, tc = document.createElement('canvas'); tc.width = tc.height = S; const x = tc.getContext('2d');
  x.fillStyle = '#215c34'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd(30, 10) | 0},${rnd(70, 70) | 0},${rnd(40, 30) | 0},.35)`; x.fillRect(rnd(S), rnd(S), rnd(10, 3), rnd(18, 5)); }
  for (let i = 0; i < 2600; i++) { const px = rnd(S), py = rnd(S); x.strokeStyle = `rgba(${rnd(60, 20) | 0},${rnd(90, 90) | 0},${rnd(50, 30) | 0},.55)`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rnd(3, -1.5), py - rnd(9, 3)); x.stroke(); }
  const pal = ['#c9a0ff', '#9d6bff', '#ffffff', '#7a4fe0', '#e6c8ff', '#b58cff'];
  for (let i = 0; i < 760; i++) { const px = rnd(S), py = rnd(S), r = rnd(2.2, .9); x.fillStyle = pal[i % pal.length]; x.beginPath(); x.arc(px, py, r, 0, 6.3); x.fill(); if (r > 1.7) { x.fillStyle = '#f6e27a'; x.fillRect(px - .5, py - .5, 1.3, 1.3); } }
  const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(40, 40); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.magFilter = THREE.NearestFilter;
  const tmat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: true }); oldPC(tmat, 'terrain', true);
  scene.add(new THREE.Mesh(g, tmat));
  const hemi = new THREE.HemisphereLight(0x8a7bff, 0x2a1a60, 2.6), sun = new THREE.DirectionalLight(0xff9fd0, 1.6); sun.position.set(-20, 30, 10);
  scene.add(hemi, sun);

  // ---- lunes : trois croissants très fins, repositionnés pour rester à ~1/4 de l'écran depuis la gauche
  const mc = document.createElement('canvas'); mc.width = mc.height = 64; const m = mc.getContext('2d');
  m.fillStyle = '#fff'; m.beginPath(); m.arc(32, 32, 20, 0, 6.3); m.fill();
  m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(38, 28, 18.5, 0, 6.3); m.fill();
  const mt = new THREE.CanvasTexture(mc);
  const moons = [[-.56, .375, 31, .7], [-.50, .345, 23, -.5], [-.40, .395, 15, .2]].map(([ndc, el, s, r]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, rotation: r, fog: false, depthWrite: false, color: 0xfff4e0 }));
    sp.scale.set(s, s, 1); sp.userData = { ndc, el }; scene.add(sp); return sp;
  });
  function placeMoons() {
    const tx = Math.tan(25 * Math.PI / 180) * cam.aspect;
    moons.forEach(sp => {
      const { ndc, el } = sp.userData, k = ndc * tx; let az = Math.atan(k);
      for (let i = 0; i < 6; i++) az = Math.asin(Math.max(-1, Math.min(1, k * (Math.cos(az) * Math.cos(DAY_PITCH) + Math.tan(el) * Math.sin(DAY_PITCH)))));
      sp.position.copy(dir(az, el, 450));
    });
  }

  // ---- cirrus (très peu, très transparents)
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 24; const c2 = cc.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const xx = rnd(50), w = rnd(60, 40), gr = c2.createLinearGradient(xx, 0, xx + w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${rnd(.4, .3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = gr; c2.fillRect(xx, rnd(14, 4), w, rnd(2.2, .8));
  }
  const ct = new THREE.CanvasTexture(cc);
  const cirrus = [[-.35, .28, 260], [.15, .36, 200], [.45, .25, 230]].map(([az, el, w]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .3, fog: false, depthWrite: false, color: 0xffc8f0 }));
    sp.scale.set(w, w * .19, 1); sp.userData = { az, el }; scene.add(sp); return sp;
  });

  // ---- pylônes gris (un seul maillage fusionné) + câbles + balises rouges désynchronisées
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
  const arms = [[.64, 5.2], [.78, 4.4], [.9, 3.4]], tips = [];
  arms.forEach(([f, L]) => {
    const y = f * PH; strut(new THREE.Vector3(-L, y, 0), new THREE.Vector3(L, y, 0), .24);
    [-1, 1].forEach(s => {
      strut(new THREE.Vector3(s * 1, y - 1.8, 0), new THREE.Vector3(s * L, y, 0), .12);
      strut(new THREE.Vector3(s * L, y, 0), new THREE.Vector3(s * L, y - 1.2, 0), .16); // isolateur
      tips.push([s * L, y - 1.3, 0]);
    });
  });
  strut(new THREE.Vector3(0, PH, 0), new THREE.Vector3(0, PH * 1.1, 0), .14); tips.push([0, PH * 1.1, 0]);
  const pgeo = mergeGeometries(parts);
  const pmat = new THREE.MeshLambertMaterial({ color: 0x9fa1ab, flatShading: true }); oldPC(pmat, 'pylon', false);
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 32; const gx = glowC.getContext('2d');
  const gg = gx.createRadialGradient(16, 16, 0, 16, 16, 16); gg.addColorStop(0, 'rgba(255,70,50,1)'); gg.addColorStop(.35, 'rgba(255,40,30,.7)'); gg.addColorStop(1, 'rgba(255,20,10,0)');
  gx.fillStyle = gg; gx.fillRect(0, 0, 32, 32); const glow = new THREE.CanvasTexture(glowC);

  const N = 9, pos = Array.from({ length: N }, (_, i) => [42 - 28 * (i / (N - 1)), -55 - 28 * i]), towers = [], leds = [];
  pos.forEach(([tx, tz], i) => {
    const P = new THREE.Mesh(pgeo, pmat), nx = pos[Math.min(i + 1, N - 1)], pv = pos[Math.max(i - 1, 0)];
    P.position.set(tx, H(tx, tz) - .4, tz); P.rotation.y = Math.atan((nx[0] - pv[0]) / (nx[1] - pv[1]));
    scene.add(P); P.updateMatrixWorld(true); towers.push(P);
    const led = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, sizeAttenuation: false }));
    led.scale.set(.014, .014, 1); led.position.set(tx, P.position.y + PH * 1.1 + .5, tz); scene.add(led);
    leds.push({ led, phase: Math.random() * 2, period: 1.7 + Math.random() * .7 });
  });
  const pts = [];
  for (let i = 0; i < N - 1; i++) for (const tp of tips) {
    const a = towers[i].localToWorld(new THREE.Vector3(...tp)), b = towers[i + 1].localToWorld(new THREE.Vector3(...tp));
    let prev = a.clone();
    for (let s = 1; s <= 12; s++) { const u = s / 12, q = a.clone().lerp(b, u); q.y -= 1.8 * 4 * u * (1 - u); pts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q; }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4a4c58 })));

  // ---- objet / personnage (Emerald.glb, ou un personnage avec animations "idle" et "move")
  const obj = new THREE.Group(); scene.add(obj);
  const gltf = await new GLTFLoader().loadAsync('./Emerald.glb');
  gltf.scene.traverse(o => { if (o.isMesh) { o.material.flatShading = true; o.material.needsUpdate = true; } });
  obj.add(gltf.scene);
  let mixer = null; const A = {};
  if (gltf.animations.length) {
    mixer = new THREE.AnimationMixer(gltf.scene);
    gltf.animations.forEach(a => { A[a.name.toLowerCase()] = mixer.clipAction(a); });
    A.idle?.play();
  }

  // ---- état et boucle
  let night = 0, pitch = DAY_PITCH, pressed = false, tx = 0, ty = 0, sx = 0, sy = 0, sc = 1, run = false, last = 0;
  const K = () => 5.6 / innerHeight;
  const cFog = [C(.86, .36, .62), C(.03, .03, .10)], cSky = [C(.54, .48, 1), C(.1, .1, .3)], cGnd = [C(.16, .1, .38), C(.02, .02, .06)], cSun = [C(1, .62, .82), C(.2, .2, .45)];
  function draw(t, dt) {
    cirrus.forEach(c => { c.userData.az += dt * .0052; c.position.copy(dir(c.userData.az, c.userData.el, 430)); c.material.opacity = .3 * (1 - night * .6); });
    leds.forEach(l => { const u = ((t / 1000 + l.phase) % l.period) / l.period; l.led.material.opacity = .08 + .92 * (u < .16 ? Math.sin(u / .16 * Math.PI) : 0); });
    if (mixer) mixer.update(dt);
    sx += (tx - sx) * .25; sy += (ty - sy) * .25; sc += ((pressed ? .9 : 1) - sc) * .25;
    // l'objet reste au centre de l'écran, à OBJ_D devant la caméra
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
  function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); placeMoons(); if (!run) draw(performance.now(), 0); }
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
