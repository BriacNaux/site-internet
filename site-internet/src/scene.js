// Scène 3D style PS1 : colline façon "Bliss", ciel jour/nuit, nuages, objet Emerald.glb
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createScene(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 300);
  cam.position.set(0, 1.5, 6); cam.rotation.order = 'YXZ';
  const SCALE = 4; // résolution divisée par 4 -> pixels PS1 + léger
  const K = () => 5.6 / innerHeight * SCALE / SCALE; // px -> unités monde à l'objet
  function size() { R.setSize(Math.ceil(innerWidth / SCALE), Math.ceil(innerHeight / SCALE), false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();

  // ciel
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 16, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uNight: { value: 0 } },
    vertexShader: 'varying float vY;void main(){vY=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uNight;varying float vY;void main(){float t=clamp(vY*1.6,0.,1.);vec3 d=mix(vec3(.62,.82,1.),vec3(.12,.36,.82),t);vec3 n=mix(vec3(.04,.07,.18),vec3(.008,.012,.04),t);gl_FragColor=vec4(mix(d,n,uNight),1.);}'
  }));
  scene.add(sky);

  // colline verte
  const g = new THREE.PlaneGeometry(120, 120, 36, 36); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); p.setY(i, 2.2 * Math.cos(X * .06) * Math.cos((Z - 10) * .05) + .5 * Math.sin(X * .3 + Z * .2) - 2.2); }
  g.computeVertexNormals();
  const hill = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x4caf2e, flatShading: true }));
  scene.add(hill);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-4, 8, 5); scene.add(sun);
  const amb = new THREE.AmbientLight(0xbfd8ff, 1.1); scene.add(amb);

  // nuages pixelisés
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 14; const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; [[6, 8, 6], [13, 6, 7], [20, 8, 6], [26, 9, 4], [14, 9, 9]].forEach(([a, b, r]) => { cx.beginPath(); cx.arc(a, b, r, 0, 6.3); cx.fill(); });
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter;
  const clouds = Array.from({ length: 7 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
    s.scale.set(16 + Math.random() * 10, 7 + Math.random() * 4, 1);
    s.position.set(-60 + Math.random() * 120, 6 + Math.random() * 14, -45 - Math.random() * 20);
    s.userData.v = .4 + Math.random() * .8; scene.add(s); return s;
  });

  // objet
  const obj = new THREE.Group(); obj.position.set(0, 1.5, 0); scene.add(obj);
  const gltf = await new GLTFLoader().loadAsync('./Emerald.glb');
  gltf.scene.traverse(o => { if (o.isMesh) { const m = o.material; m.flatShading = true; m.needsUpdate = true; } });
  obj.add(gltf.scene);

  // état
  let night = 0, pitch = 0, pressed = false, tx = 0, ty = 0, sx = 0, sy = 0, sc = 1, run = false, last = 0, spin = 0;
  function frame(t) {
    if (!run) return; requestAnimationFrame(frame);
    if (t - last < 33) return; const dt = Math.min((t - last) / 1000, .1); last = t;
    clouds.forEach(c => { c.position.x += c.userData.v * dt * 2; if (c.position.x > 70) c.position.x = -70; c.material.opacity = 1 - night; });
    spin += dt * (pressed ? 5 : .9);
    sx += (tx - sx) * .25; sy += (ty - sy) * .25;
    const target = pressed ? .88 : 1; sc += (target - sc) * .25;
    obj.position.set(sx * K(), 1.5 - sy * K() + (pressed ? 0 : Math.sin(t / 700) * .08), 0);
    obj.rotation.set(sy * K() * .35, spin, -sx * K() * .35);
    obj.scale.setScalar(sc * (pressed ? 1 + Math.sin(t / 40) * .015 : 1));
    obj.visible = night < .6;
    sun.intensity = 2.2 * (1 - night * .92); amb.intensity = 1.1 * (1 - night * .9);
    hill.material.color.setRGB(.3 * (1 - night * .85), .69 * (1 - night * .85), .18 * (1 - night * .7));
    sky.material.uniforms.uNight.value = night;
    cam.rotation.x = pitch;
    R.render(scene, cam);
  }
  return {
    start() { if (!run) { run = true; requestAnimationFrame(frame); } },
    stop() { run = false; },
    setNight(v) { night = v; }, setPitch(v) { pitch = v; },
    press(v) { pressed = v; }, drag(dx, dy) { tx = dx; ty = dy; },
    pop() { sc = 1.3; }
  };
}
