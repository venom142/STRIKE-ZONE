import * as THREE from 'three';
import './style.css';

const mount = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87949a);
scene.fog = new THREE.FogExp2(0x87949a, 0.012);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(30, 23, 38);
camera.lookAt(0, 7, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce8ed, 0x3a4144, 2.1));
const sun = new THREE.DirectionalLight(0xffe2bd, 3.2);
sun.position.set(-35, 55, 25);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x555c5d, roughness: 0.96 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x252b2e, roughness: 0.9 });
function road(x, z, w, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), roadMat);
  m.position.set(x, 0.045, z);
  m.receiveShadow = true;
  scene.add(m);
}
road(0, 0, 220, 12);
road(0, 0, 12, 220);

const lineMat = new THREE.MeshBasicMaterial({ color: 0xd2b76e });
for (let i = -100; i <= 100; i += 8) {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.025, 0.18), lineMat);
  dash.position.set(i, 0.1, 0);
  scene.add(dash);
}

const buildingMaterials = [0x626b6e, 0x777b78, 0x4d585d, 0x8b8173, 0x50565a].map(color =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.88 })
);
const windowMat = new THREE.MeshStandardMaterial({ color: 0x283b45, metalness: 0.25, roughness: 0.4 });
function building(x, z, w, d, h, index) {
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMaterials[index % buildingMaterials.length]);
  body.position.set(x, h / 2, z);
  body.castShadow = true;
  body.receiveShadow = true;
  scene.add(body);
  const rows = Math.min(5, Math.floor(h / 3.5));
  const cols = Math.max(2, Math.floor(w / 2.8));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 0.07), windowMat);
      win.position.set(x - w / 2 + (col + 0.7) * (w / (cols + 0.2)), 2.1 + row * 3.1, z - d / 2 - 0.045);
      scene.add(win);
    }
  }
}
const blocks = [
  [-23,-24,13,12,24],[-5,-25,10,13,16],[21,-24,17,12,30],[35,-4,12,15,20],
  [-29,20,16,15,19],[-7,25,13,12,27],[22,24,16,13,22],[-43,-4,10,13,14],[45,26,12,12,17]
];
blocks.forEach((b,i) => building(...b,i));

const detailMat = new THREE.MeshStandardMaterial({ color: 0x30393b, metalness: 0.35, roughness: 0.65 });
function streetLight(x,z) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,6,8), detailMat);
  pole.position.set(x,3,z); scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6,0.12,0.12),detailMat);
  arm.position.set(x+0.7,5.8,z); scene.add(arm);
}
[[-10,-10],[12,-10],[-10,10],[12,10]].forEach(([x,z])=>streetLight(x,z));

const grid = new THREE.GridHelper(220, 44, 0x8d9a99, 0x687475);
grid.position.y = 0.025;
grid.material.transparent = true;
grid.material.opacity = 0.13;
scene.add(grid);

let selectedMode = 'team';
document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.mode-card').forEach(item => item.classList.remove('selected'));
    card.classList.add('selected');
    selectedMode = card.dataset.mode;
    const labels = { team: 'КОМАНДНЫЙ БОЙ', ffa: 'КАЖДЫЙ ЗА СЕБЯ', royale: 'КОРОЛЕВСКАЯ БИТВА' };
    document.querySelector('#notice').textContent = 'ВЫБРАН РЕЖИМ: ' + labels[selectedMode] + ' · ПРОТОТИП';
  });
});
document.querySelector('#deployButton').addEventListener('click', () => {
  document.querySelector('#notice').textContent = 'ОПЕРАЦИЯ ПОКА НЕДОСТУПНА · ИГРОВОЙ ПРОЦЕСС В РАЗРАБОТКЕ';
});
document.querySelector('#soundButton').addEventListener('click', event => {
  event.currentTarget.classList.toggle('muted');
  event.currentTarget.textContent = event.currentTarget.classList.contains('muted') ? '×' : '♫';
});

const telegram = window.Telegram?.WebApp;
if (telegram) {
  telegram.ready();
  telegram.expand();
  telegram.setHeaderColor?.('#080d12');
  telegram.setBackgroundColor?.('#080d12');
}

function animate() {
  requestAnimationFrame(animate);
  const t = performance.now() * 0.00008;
  camera.position.x = 30 + Math.sin(t) * 1.8;
  camera.position.z = 38 + Math.cos(t) * 1.8;
  camera.lookAt(0, 7, 0);
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
});
