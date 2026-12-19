import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import './style.css';

const $ = s => document.querySelector(s);
const mount = $('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa8aa);
scene.fog = new THREE.Fog(0x9aa8aa, 38, 125);

const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .1, 180);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4edf1, 0x3d4747, 2));
const sun = new THREE.DirectionalLight(0xffe1bd, 2.2);
sun.position.set(-25, 45, 22);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const mat = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mat(0x626c67));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = mat(0x303638);
const road = new THREE.Mesh(new THREE.BoxGeometry(180, .06, 13), roadMat);
road.position.y = .03;
road.receiveShadow = true;
scene.add(road);
const road2 = new THREE.Mesh(new THREE.BoxGeometry(13, .06, 180), roadMat);
road2.position.y = .03;
road2.receiveShadow = true;
scene.add(road2);

// Poly Haven Asphalt 01 — CC0 PBR diffuse texture, loaded at 1K for mobile.
const textureLoader = new THREE.TextureLoader();
textureLoader.load(
  'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/asphalt_01_diff_1k.jpg',
  texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(12, 1);
    road.material.map = texture;
    road.material.color.set(0xffffff);
    road.material.needsUpdate = true;
    road2.material.map = texture.clone();
    road2.material.map.repeat.set(1, 12);
    road2.material.map.needsUpdate = true;
    road2.material.color.set(0xffffff);
    road2.material.needsUpdate = true;
  },
  undefined,
  () => console.info('STRIKE_ZONE: asphalt texture unavailable; using fallback material.')
);

const dash = mat(0xd2b978);
for (let z = -85; z < 85; z += 7) {
  const line = new THREE.Mesh(new THREE.BoxGeometry(.14, .025, 2.5), dash);
  line.position.set(0, .07, z);
  scene.add(line);
}

const buildingMats = [0x687477, 0x8b8980, 0x4b5a60, 0x77776e, 0x566164].map(c => mat(c));
const glass = mat(0x283f49, .35, .22);
function building(x, z, w, d, h, i) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMats[i % buildingMats.length]);
  b.position.y = h / 2;
  b.castShadow = true;
  b.receiveShadow = true;
  g.add(b);
  const rows = Math.min(6, Math.floor(h / 3.2));
  const cols = Math.max(2, Math.floor(w / 2.8));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(.82, 1.05, .055), glass);
    win.position.set(-w / 2 + (c + .7) * w / (cols + .2), 2 + r * 3.05, -d / 2 - .04);
    g.add(win);
  }
  g.position.set(x, 0, z);
  scene.add(g);
  return g;
}

const buildingSpots = [
  [-19, -20, 12, 12, 23], [-4, -23, 9, 11, 16], [19, -22, 15, 12, 28],
  [33, -3, 12, 14, 19], [-25, 18, 15, 13, 19], [-6, 24, 12, 12, 25],
  [20, 23, 15, 13, 22], [-39, -3, 10, 12, 14], [42, 23, 12, 12, 17]
];
const fallbackBuildings = buildingSpots.map((b, i) => building(...b, i));

// Real CC0 city-kit GLB models. Procedural buildings stay as a fallback if a host is unavailable.
const gltfLoader = new GLTFLoader();
const cityBase = 'https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/';
const cityAssets = [
  { file: 'comercial/escritorio.glb', spot: 0, kind: 'building' },
  { file: 'comercial/loja_esquina.glb', spot: 2, kind: 'building' },
  { file: 'industrial/galpao.glb', spot: 3, kind: 'building' },
  { file: 'residencial/casa_media.glb', spot: 4, kind: 'building' },
  { file: 'comercial/mercado.glb', spot: 5, kind: 'building' },
  { file: 'industrial/fabrica.glb', spot: 6, kind: 'building' },
  { file: 'mobiliario/poste_luz.glb', x: -8, z: -8, kind: 'prop' },
  { file: 'mobiliario/semaforo.glb', x: 8, z: 8, kind: 'prop' }
];
cityAssets.forEach(asset => {
  gltfLoader.load(cityBase + asset.file, gltf => {
    const model = gltf.scene;
    model.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          obj.material.side = THREE.FrontSide;
          if ('roughness' in obj.material) obj.material.roughness = Math.max(.55, obj.material.roughness ?? .8);
        }
      }
    });
    const [x, z] = asset.kind === 'building'
      ? [buildingSpots[asset.spot][0], buildingSpots[asset.spot][1]]
      : [asset.x, asset.z];
    const originalBounds = new THREE.Box3().setFromObject(model);
    const originalSize = originalBounds.getSize(new THREE.Vector3());
    const footprint = Math.max(originalSize.x, originalSize.z, .1);
    const targetWidth = asset.kind === 'building' ? 10.5 : 1.5;
    const scale = targetWidth / footprint;
    model.scale.setScalar(scale);
    const scaledBounds = new THREE.Box3().setFromObject(model);
    const center = scaledBounds.getCenter(new THREE.Vector3());
    model.position.set(x - center.x, -scaledBounds.min.y, z - center.z);
    scene.add(model);
    if (asset.kind === 'building') fallbackBuildings[asset.spot].visible = false;
  }, undefined, err => console.info('STRIKE_ZONE: optional city model skipped:', asset.file, err?.message || 'load failed'));
});

const prop = mat(0x333d3d, .7, .2);
for (const [x, z] of [[-9, -8], [10, -8], [-9, 9], [10, 9]]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, 5, 8), prop);
  pole.position.set(x, 2.5, z);
  scene.add(pole);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.7, .12, .25), mat(0xd6c49a));
  lamp.position.set(x, 5, z);
  scene.add(lamp);
}

// Optional animated ambient character from the Three.js example assets.
const pedestrianMixers = [];
gltfLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/RobotExpressive/RobotExpressive.glb', gltf => {
  if (!gltf.scene || !gltf.animations?.length) return;
  const actor = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(actor);
  const size = bounds.getSize(new THREE.Vector3());
  actor.scale.setScalar(1.65 / Math.max(size.y, .001));
  const scaled = new THREE.Box3().setFromObject(actor);
  actor.position.y -= scaled.min.y;
  actor.traverse(obj => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  const group = new THREE.Group();
  group.position.set(-5, 0, -13);
  group.add(actor);
  scene.add(group);
  const mixer = new THREE.AnimationMixer(actor);
  const walk = gltf.animations.find(clip => /walk|walking/i.test(clip.name));
  const idle = gltf.animations.find(clip => /idle/i.test(clip.name));
  const action = walk || idle || gltf.animations[0];
  mixer.clipAction(action).play();
  pedestrianMixers.push({ mixer, actor: group });
}, undefined, err => console.info('STRIKE_ZONE: optional ambient animation unavailable:', err?.message || 'load failed'));

function makeCharacter() {
  const root = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.38, .78, 5, 10), mat(0x344d59));
  torso.position.y = 1.35;
  root.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.25, 16, 12), mat(0xc69d7c));
  head.position.y = 2.05;
  root.add(head);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(.48, .62, .24), mat(0x26343a));
  pack.position.set(0, 1.42, .35);
  root.add(pack);
  const limbs = [];
  for (const x of [-.22, .22]) {
    const leg = new THREE.Group();
    leg.position.set(x, .92, 0);
    const lm = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .62, 4, 8), mat(0x202d32));
    lm.position.y = -.34;
    leg.add(lm);
    root.add(leg);
    limbs.push(leg);
    const arm = new THREE.Group();
    arm.position.set(x * 1.8, 1.62, 0);
    const am = new THREE.Mesh(new THREE.CapsuleGeometry(.105, .52, 4, 8), mat(0x344d59));
    am.position.y = -.25;
    arm.add(am);
    root.add(arm);
    limbs.push(arm);
  }
  root.userData.limbs = limbs;
  root.userData.torso = torso;
  scene.add(root);
  return root;
}

const player = makeCharacter();
player.position.set(0, 0, 8);
player.visible = false;

let active = false, yaw = 0, pitch = -.12;
const move = { x: 0, y: 0 }, keys = {};
let lookPointer = null, joyPointer = null, lastX = 0, lastY = 0;
const clock = new THREE.Clock();

function setCamera() {
  camera.position.set(player.position.x, player.position.y + 1.68, player.position.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

function enterFullscreen() {
  const tg = window.Telegram?.WebApp;
  try {
    if (tg?.requestFullscreen) tg.requestFullscreen();
    else document.documentElement.requestFullscreen?.();
  } catch {}
}
$('#fullscreenBtn').addEventListener('click', enterFullscreen);

function start() {
  active = true;
  player.position.set(0, 0, 8);
  player.visible = false;
  resetJoy();
  $('#menu').classList.add('hidden');
  $('#hud').classList.remove('hidden');
  $('#touchControls').classList.remove('hidden');
  enterFullscreen();
  setCamera();
  if (matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock?.();
}
$('#playBtn').addEventListener('click', start);

$('#exitBtn').addEventListener('click', () => {
  active = false;
  resetJoy();
  Object.keys(keys).forEach(key => { keys[key] = false; });
  document.exitPointerLock?.();
  $('#hud').classList.add('hidden');
  $('#touchControls').classList.add('hidden');
  $('#menu').classList.remove('hidden');
});

document.addEventListener('keydown', e => { keys[e.code] = true; });
document.addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('mousemove', e => {
  if (active && document.pointerLockElement === renderer.domElement) {
    yaw -= e.movementX * .003;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * .002, -.45, .35);
  }
});

renderer.domElement.addEventListener('pointerdown', e => {
  if (active && e.pointerType !== 'mouse' && e.clientX > innerWidth * .36) {
    lookPointer = e.pointerId;
    renderer.domElement.setPointerCapture?.(e.pointerId);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});
renderer.domElement.addEventListener('pointermove', e => {
  if (active && lookPointer === e.pointerId) {
    yaw -= (e.clientX - lastX) * .005;
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - lastY) * .002, -.45, .35);
    lastX = e.clientX;
    lastY = e.clientY;
  }
});
const stopLook = e => { if (e.pointerId === lookPointer) lookPointer = null; };
renderer.domElement.addEventListener('pointerup', stopLook);
renderer.domElement.addEventListener('pointercancel', stopLook);

const joy = $('#joystick'), knob = $('#knob');
joy.addEventListener('pointerdown', e => { joyPointer = e.pointerId; joy.setPointerCapture(e.pointerId); moveJoy(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) moveJoy(e); });
const resetJoy = () => { joyPointer = null; move.x = move.y = 0; knob.style.transform = 'translate(0,0)'; };
joy.addEventListener('pointerup', e => { if (e.pointerId === joyPointer) resetJoy(); });
joy.addEventListener('pointercancel', resetJoy);
joy.addEventListener('lostpointercapture', resetJoy);
function moveJoy(e) {
  const r = joy.getBoundingClientRect();
  const dx = e.clientX - r.left - r.width / 2;
  const dy = e.clientY - r.top - r.height / 2;
  const len = Math.min(34, Math.hypot(dx, dy));
  const a = Math.atan2(dy, dx);
  move.x = Math.cos(a) * len / 34;
  move.y = Math.sin(a) * len / 34;
  knob.style.transform = 'translate(' + move.x * 34 + 'px,' + move.y * 34 + 'px)';
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), .04);
  if (active) {
    const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - move.y;
    const s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + move.x;
    const forward = new THREE.Vector3(Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
    const dir = forward.multiplyScalar(f).add(right.multiplyScalar(s));
    const moving = dir.lengthSq() > .01;
    if (moving) {
      dir.normalize();
      player.position.addScaledVector(dir, 5.2 * dt);
      player.rotation.y = Math.atan2(dir.x, dir.z);
      player.userData.limbs.forEach((l, i) => {
        l.rotation.x = Math.sin(clock.elapsedTime * 9 + (i % 2) * Math.PI) * (i < 2 ? .55 : .35);
      });
    } else {
      player.userData.limbs.forEach(l => { l.rotation.x = THREE.MathUtils.damp(l.rotation.x, 0, 8, dt); });
    }
    player.position.x = THREE.MathUtils.clamp(player.position.x, -42, 42);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -42, 42);
    player.userData.torso.position.y = 1.35 + (moving ? Math.abs(Math.sin(clock.elapsedTime * 9)) * .035 : 0);
    setCamera();
  }
  pedestrianMixers.forEach(({ mixer }) => mixer.update(dt));
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
});
addEventListener('blur', () => { resetJoy(); Object.keys(keys).forEach(key => { keys[key] = false; }); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { resetJoy(); Object.keys(keys).forEach(key => { keys[key] = false; }); } });
setCamera();
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor?.('#080d12');
  tg.setBackgroundColor?.('#080d12');
  tg.disableVerticalSwipes?.();
  tg.requestOrientationLock?.('portrait');
}
