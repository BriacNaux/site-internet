// Scène 3D "crépuscule violet" : collines fleuries low poly, pic à gauche, 3 lunes, pylônes, cirrus.
// Rendu pleine résolution, textures basse définition, éclairage simple façon jeu PC du début des années 2000.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DAY_PITCH = .16, NIGHT_PITCH = .8, CAM_Z = 6, OBJ_Y = 1.6 + CAM_Z * Math.tan(DAY_PITCH);
const rnd = (a = 1, b = 0) => b + Math.random() * a;
const MOUNDS = [[-9, 2, 3.2, 7], [7, -3, 2.1, 6], [-4, -14, 4.6, 10], [12, -22, 3.4, 10], [-26, -34, 5, 14]];
const PEAKS = [[-14, -72, 15, 34], [26, -92, 10, 38], [-48, -88, 9, 36]]; // pic principal légèrement à gauche
function H(x, z) {
  let y = -1.2;
  for (const [mx, mz, h, r] of MOUNDS) y += h * Math.exp(-((x - mx) ** 2 + (z - mz) ** 2) / (r * r));
  for (const [px, pz, h, r] of PEAKS) y += h * Math.exp(-Math.hypot(x - px, z - pz) / r * 1.3);
  return y;
}
const C = (r, g, b) => new THREE.Color(r, g, b);
const dir = (az, el, d) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(d);

export async function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 450);
  cam.position.set(0, 1.6, CAM_Z); cam.rotation.order = 'YXZ';
  scene.fog = new THREE.Fog(0x9a4fa8, 25, 230);

  // ---- ciel (dégradé crépuscule -> nuit)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(320, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uNight: { value: 0 } },
    vertexShader: 'varying float vY;void main(){vY=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uNight;varying float vY;
      void main(){
        vec3 h=mix(vec3(.80,.32,.60),vec3(.04,.03,.12),uNight), m=mix(vec3(.34,.22,.78),vec3(.03,.03,.11),uNight), t=mix(vec3(.15,.14,.62),vec3(.008,.012,.045),uNight);
        vec3 c=mix(h,m,smoothstep(.0,.13,vY)); c=mix(c,t,smoothstep(.1,.6,vY));
        gl_FragColor=vec4(c,1.);}`
  }));
  scene.add(sky);

  // ---- terrain
  const g = new THREE.PlaneGeometry(260, 260, 86, 86); g.rotateX(-Math.PI / 2); g.translate(0, 0, -60);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = H(p.getX(i), p.getZ(i)); p.setY(i, y);
    const t = Math.pow(Math.min(Math.max((y + 1.2) / 6, 0), 1), .7);
    col.set([.30 + .45 * t, .38 + .57 * t, .80 + 0 * t], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const tc = document.createElement('canvas'); tc.width = tc.height = 64; const x = tc.getContext('2d');
  x.fillStyle = '#1f5a34'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 40; i++) { x.fillStyle = Math.random() < .5 ? '#2a6e3e' : '#17482a'; x.fillRect(rnd(64), rnd(64), rnd(6, 3), rnd(4, 2)); }
  for (let i = 0; i < 130; i++) { x.fillStyle = ['#c9a0ff', '#9d6bff', '#ffffff', '#7a4fe0'][i % 4]; x.fillRect(Math.floor(rnd(64)), Math.floor(rnd(64)), 1 + (i % 5 === 0), 1); }
  const tex = new THREE.CanvasTexture(tc); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(70, 70); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, flatShading: true }));
  scene.add(terrain);
  const hemi = new THREE.HemisphereLight(0x8a7bff, 0x2a1a60, 2.2), sun = new THREE.DirectionalLight(0xff9fd0, 1.3); sun.position.set(-6, 5, 8);
  scene.add(hemi, sun);

  // ---- lunes (3 croissants très fins)
  const mc = document.createElement('canvas'); mc.width = mc.height = 64; const m = mc.getContext('2d');
  m.fillStyle = '#fff'; m.beginPath(); m.arc(32, 32, 20, 0, 6.3); m.fill();
  m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(38, 28, 18.5, 0, 6.3); m.fill();
  const mt = new THREE.CanvasTexture(mc);
  [[-.10, .50, 20, .7], [.04, .47, 15, -.5], [.17, .52, 10, .2]].forEach(([az, el, s, r]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, rotation: r, fog: false, depthWrite: false, color: 0xfff4e0 }));
    sp.position.copy(dir(az, el, 290)); sp.scale.set(s, s, 1); scene.add(sp);
  });

  // ---- cirrus (très peu, très transparents)
  const cc = document.createElement('canvas'); cc.width = 128; cc.height = 24; const c2 = cc.getContext('2d');
  for (let i = 0; i < 7; i++) {
    const xx = rnd(50), w = rnd(60, 40), gr = c2.createLinearGradient(xx, 0, xx + w, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, `rgba(255,255,255,${rnd(.4, .3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c2.fillStyle = gr; c2.fillRect(xx, rnd(14, 4), w, rnd(2.2, .8));
  }
  const ct = new THREE.CanvasTexture(cc);
  const cirrus = [[-.35, .30, 170], [.15, .38, 130], [.45, .27, 150]].map(([az, el, w]) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: .3, fog: false, depthWrite: false, color: 0xffc8f0 }));
    sp.scale.set(w, w * .19, 1); sp.userData = { az, el }; scene.add(sp); return sp;
  });

  // ---- ligne haute tension : du bord droit vers l'horizon, un peu à droite du centre
  const ink = 0x14122e, mat = new THREE.MeshBasicMaterial({ color: ink }), up = new THREE.Vector3(0, 1, 0);
  const box = (w, h, d, px, py, pz) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(px, py, pz); return b; };
  function pylon() {
    const T = new THREE.Group(), Hh = 7, W = 1.1, top = .25;
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => {
      const A = new THREE.Vector3(a * W, 0, b * W), B = new THREE.Vector3(a * top, Hh, b * top), len = A.distanceTo(B);
      const l = box(.1, len, .1, 0, 0, 0); l.position.copy(A).add(B).multiplyScalar(.5); l.quaternion.setFromUnitVectors(up, B.clone().sub(A).normalize()); T.add(l);
    });
    [1.2, 2.8, 4.6].forEach(y => { const k = W + (top - W) * (y / Hh); T.add(box(2 * k, .06, .06, 0, y, k), box(2 * k, .06, .06, 0, y, -k), box(.06, .06, 2 * k, k, y, 0), box(.06, .06, 2 * k, -k, y, 0)); });
    T.add(box(5.2, .12, .12, 0, Hh * .78, 0), box(3.4, .12, .12, 0, Hh * .95, 0));
    return T;
  }
  const tips = [[-2.6, 5.46, 0], [2.6, 5.46, 0], [1.7, 6.65, 0]], towers = [], N = 9;
  for (let i = 0; i < N; i++) {
    const tx = 9.5 - 4.5 * (i / (N - 1)), tz = 3 - 11 * i, P = pylon();
    P.position.set(tx, H(tx, tz) - .2, tz); P.rotation.y = Math.atan(-4.5 / (N - 1) / 11 * -1); scene.add(P); towers.push(P);
  }
  const pts = [];
  for (let i = 0; i < N - 1; i++) for (const tp of tips) {
    const a = towers[i].localToWorld(new THREE.Vector3(...tp)), b = towers[i + 1].localToWorld(new THREE.Vector3(...tp));
    let prev = a.clone();
    for (let s = 1; s <= 10; s++) { const u = s / 10, q = a.clone().lerp(b, u); q.y -= 1.1 * 4 * u * (1 - u); pts.push(prev.x, prev.y, prev.z, q.x, q.y, q.z); prev = q; }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: ink })));

  // ---- objet / personnage (Emerald.glb, ou un personnage avec animations "idle" et "move")
  const obj = new THREE.Group(); obj.position.set(0, OBJ_Y, 0); scene.add(obj);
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
  const cFog = [C(.62, .30, .65), C(.03, .03, .10)], cSky = [C(.54, .48, 1), C(.1, .1, .3)], cGnd = [C(.16, .1, .38), C(.02, .02, .06)], cSun = [C(1, .62, .82), C(.2, .2, .45)];
  const tmp = new THREE.Color();
  function draw(t, dt) {
    cirrus.forEach(c => { c.userData.az += dt * .004; c.position.copy(dir(c.userData.az, c.userData.el, 280)); c.material.opacity = .3 * (1 - night * .6); });
    if (mixer) mixer.update(dt);
    sx += (tx - sx) * .25; sy += (ty - sy) * .25; sc += ((pressed ? .9 : 1) - sc) * .25;
    obj.position.set(sx * K() + Math.sin(t / 1300) * .06, OBJ_Y - sy * K() + (pressed ? 0 : Math.sin(t / 900) * .12), 0);
    if (mixer) obj.rotation.set(0, 0, -sx * K() * .2); else obj.rotation.set(sy * K() * .35, Math.sin(t / 1800) * .35, -sx * K() * .35);
    obj.scale.setScalar(sc * (pressed && !mixer ? 1 + Math.sin(t / 40) * .015 : 1));
    obj.visible = night < .7;
    scene.fog.color.copy(cFog[0]).lerp(cFog[1], night);
    hemi.color.copy(cSky[0]).lerp(cSky[1], night); hemi.groundColor.copy(cGnd[0]).lerp(cGnd[1], night); sun.color.copy(cSun[0]).lerp(cSun[1], night);
    sun.intensity = 1.3 * (1 - night * .8);
    sky.material.uniforms.uNight.value = night; cam.rotation.x = pitch;
    R.render(scene, cam);
  }
  function frame(t) { if (!run) return; requestAnimationFrame(frame); if (t - last < (pressed ? 15 : 33)) return; const dt = Math.min((t - last) / 1000, .1); last = t; draw(t, dt); }
  function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); if (!run) draw(performance.now(), 0); }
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
