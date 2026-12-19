import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

const $ = s => document.querySelector(s);
const ui = {
  menu: $('#menu'), hud: $('#hud'), settings: $('#settings'), pause: $('#pauseScreen'),
  touch: $('#touchControls'), error: $('#errorScreen'), hint: $('#hintToast'),
  objective: $('#objectiveCount'), caption: $('#objectiveCaption'), modeLabel: $('#modeLabel')
};
const sceneRoot = $('#scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
} catch (error) {
  ui.error.classList.remove('hidden');
  throw error;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = false;
sceneRoot.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aaeb0);
scene.fog = new THREE.Fog(0x9aaeb0, 48, 145);
const camera = new THREE.PerspectiveCamera(73, innerWidth / innerHeight, .1, 190);
camera.rotation.order = 'YXZ';

const hemi = new THREE.HemisphereLight(0xeaf4f0, 0x46504a, 2.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6c6, 2.1);
sun.position.set(-32, 55, 24);
scene.add(sun);

const material = (color, roughness = .82, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const basic = color => new THREE.MeshBasicMaterial({ color });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), material(0x737c72));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -.08;
scene.add(ground);

const roadMaterial = material(0x343c3d);
const roadTextureLoader = new THREE.TextureLoader();
roadTextureLoader.load(
  'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/asphalt_01/asphalt_01_diff_1k.jpg',
  texture => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(14, 1);
    roadMaterial.map = texture;
    roadMaterial.color.set(0xffffff);
    roadMaterial.needsUpdate = true;
  },
  undefined,
  () => console.info('STRIKE_ZONE: using procedural road material.')
);
const roadX = new THREE.Mesh(new THREE.BoxGeometry(190, .08, 14), roadMaterial);
roadX.position.y = -.015;
scene.add(roadX);
const roadZ = new THREE.Mesh(new THREE.BoxGeometry(14, .08, 190), roadMaterial.clone());
roadZ.position.y = -.014;
scene.add(roadZ);

const sidewalkMat = material(0x9b9d91);
for (const z of [-8.2, 8.2]) {
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(190, .18, 2.3), sidewalkMat);
  sidewalk.position.set(0, .02, z);
  scene.add(sidewalk);
}
for (const x of [-8.2, 8.2]) {
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(2.3, .18, 190), sidewalkMat);
  sidewalk.position.set(x, .02, 0);
  scene.add(sidewalk);
}
const lineMat = material(0xd8d2a8);
for (let p = -88; p < 88; p += 8) {
  const a = new THREE.Mesh(new THREE.BoxGeometry(.13, .025, 3.1), lineMat);
  a.position.set(0, .045, p);
  scene.add(a);
  const b = new THREE.Mesh(new THREE.BoxGeometry(3.1, .025, .13), lineMat);
  b.position.set(p, .046, 0);
  scene.add(b);
}
const crossingMat = material(0xd9d9cc);
for (let i = -3; i <= 3; i++) {
  const stripeA = new THREE.Mesh(new THREE.BoxGeometry(.72, .03, 4.8), crossingMat);
  stripeA.position.set(i * 1.1, .055, 9.6);
  scene.add(stripeA);
  const stripeB = new THREE.Mesh(new THREE.BoxGeometry(4.8, .03, .72), crossingMat);
  stripeB.position.set(-9.6, .056, i * 1.1);
  scene.add(stripeB);
}

const buildingColors = [0x657579, 0x898b82, 0x526269, 0x777c75, 0x59666a, 0x9a9280];
const windowMat = material(0x263f49, .38, .18);
const trimMat = material(0x343e40);
const buildingSpots = [
  [-20,-22,13,13,24],[-4,-25,10,12,17],[20,-23,15,13,29],
  [34,-3,12,14,20],[-25,20,15,13,20],[-5,25,12,12,25],
  [21,24,15,13,22],[-40,-3,10,12,15],[42,23,12,12,18],
  [-37,34,12,12,16],[37,-35,13,12,19],[-21,43,12,11,14]
];
const colliders = [];
const fallbackBuildings = [];
function makeBuilding(data, index) {
  const [x,z,w,d,h] = data;
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material(buildingColors[index % buildingColors.length]));
  body.position.y = h/2;
  body.castShadow = false;
  group.add(body);
  const floors = Math.max(2, Math.min(7, Math.floor(h/3.2)));
  const columns = Math.max(2, Math.floor(w/2.8));
  for (let floor = 0; floor < floors; floor++) {
    for (let col = 0; col < columns; col++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(.88,1.05,.06), windowMat);
      win.position.set(-w/2 + (col+.7)*w/(columns+.2), 2.1 + floor*3.0, -d/2-.04);
      group.add(win);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w+.25,.22,d+.25), trimMat);
  roof.position.y = h+.1;
  group.add(roof);
  group.position.set(x,0,z);
  scene.add(group);
  colliders.push({ minX:x-w/2-.65, maxX:x+w/2+.65, minZ:z-d/2-.65, maxZ:z+d/2+.65 });
  return group;
}
buildingSpots.forEach((spot,index)=>fallbackBuildings.push(makeBuilding(spot,index)));

// Licensed low-poly city kit is an enhancement; the procedural city remains if a file cannot load.
const loader = new GLTFLoader();
const cityBase = 'https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/models/';
const cityFiles = [
  {file:'comercial/escritorio.glb',spot:0},{file:'comercial/loja_esquina.glb',spot:2},
  {file:'industrial/galpao.glb',spot:3},{file:'residencial/casa_media.glb',spot:4},
  {file:'comercial/mercado.glb',spot:5},{file:'industrial/fabrica.glb',spot:6}
];
cityFiles.forEach(item=>{
  loader.load(cityBase+item.file,gltf=>{
    const model=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(model);
    const size=bounds.getSize(new THREE.Vector3());
    const scale=10.5/Math.max(size.x,size.z,.1);
    model.scale.setScalar(scale);
    const fitted=new THREE.Box3().setFromObject(model);
    const center=fitted.getCenter(new THREE.Vector3());
    model.position.set(buildingSpots[item.spot][0]-center.x,-fitted.min.y,buildingSpots[item.spot][1]-center.z);
    model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
    scene.add(model);
    fallbackBuildings[item.spot].visible=false;
  },undefined,err=>console.info('STRIKE_ZONE: optional city asset skipped',item.file,err?.message||'unavailable'));
});

// Street furniture, trees and a small central plaza.
const poleMat=material(0x303b3c,.55,.3);
const lampMat=material(0xe5d8a7,.35,.15);
for(const [x,z] of [[-10,-10],[10,-10],[-10,10],[10,10],[-31,0],[31,0]]) {
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,5.4,8),poleMat);
  pole.position.set(x,2.7,z);scene.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.85,.1,.13),poleMat);
  arm.position.set(x+.3,5.25,z);scene.add(arm);
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(.45,.16,.3),lampMat);
  lamp.position.set(x+.55,5.17,z);scene.add(lamp);
}
const trunkMat=material(0x594a3b),leafMats=[material(0x4d7055),material(0x587a59),material(0x6c845d)];
for(const [x,z] of [[-15,-13],[15,-14],[-15,14],[15,15],[-32,15],[32,-16],[-34,-25],[34,34]]) {
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.2,7),trunkMat);
  trunk.position.set(x,1.1,z);scene.add(trunk);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.45,1),leafMats[Math.abs(Math.round(x+z))%leafMats.length]);
  crown.position.set(x,2.7,z);crown.scale.y=1.12;scene.add(crown);
}
const plaza=new THREE.Mesh(new THREE.CylinderGeometry(5.8,5.8,.12,32),material(0x879187));
plaza.position.set(0,.06,0);scene.add(plaza);
const plazaCenter=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.18,24),material(0x566a64));
plazaCenter.position.set(0,.17,0);scene.add(plazaCenter);
for(let i=0;i<8;i++){
  const angle=i*Math.PI/4;
  const bollard=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,.8,8),poleMat);
  bollard.position.set(Math.cos(angle)*4.8,.45,Math.sin(angle)*4.8);scene.add(bollard);
}

const targets=[];
const targetPositions=[[0,2.5,-15],[10,2.8,-22],[-11,2.4,-25],[23,2.8,-8],[-23,2.5,-8],[14,2.7,21],[-15,2.6,22]];
targetPositions.forEach((p,index)=>{
  const group=new THREE.Group();
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),new THREE.MeshStandardMaterial({color:0x8cecff,emissive:0x167da0,emissiveIntensity:2,roughness:.28,metalness:.15}));
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.78,.055,8,28),new THREE.MeshBasicMaterial({color:0x9df4ff,transparent:true,opacity:.9}));
  group.add(core,halo);group.position.set(p[0],p[1],p[2]);scene.add(group);
  targets.push({group,core,halo,position:new THREE.Vector3(p[0],p[1],p[2]),found:false,index});
});
const checkpoints=[];
const checkpointPositions=[[0,0,0],[16,0,-14],[-15,0,-16],[18,0,16],[-18,0,15]];
const ringMat=new THREE.MeshBasicMaterial({color:0xd5f36a,transparent:true,opacity:.9});
const coreMat=new THREE.MeshBasicMaterial({color:0xf3ffb8});
checkpointPositions.forEach((p,index)=>{
  const group=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.8,.075,8,28),ringMat.clone());
  ring.rotation.x=Math.PI/2;
  ring.position.y=1.25;
  const core=new THREE.Mesh(new THREE.OctahedronGeometry(.28,1),coreMat.clone());
  core.position.y=1.25;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.65,.85,.12,16),material(0x293a34));
  base.position.y=.08;
  group.add(ring,core,base);
  group.position.set(p[0],0,p[2]);
  scene.add(group);
  checkpoints.push({group,ring,core,position:new THREE.Vector3(p[0],0,p[2]),found:false,index});
});

const player={position:new THREE.Vector3(0,0,8)};
let active=false,paused=false,selectedMode='range',yaw=0,pitch=-.08;
let sensitivity=6,quality='medium',hints=true,foundCount=0,startedAt=0;
const move={x:0,y:0},keys=Object.create(null);
let joyPointer=null,lookPointer=null,lastLookX=0,lastLookY=0;
const clock=new THREE.Clock();

function setCamera(){
  camera.position.set(player.position.x,1.68,player.position.z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
function resetInput(){
  joyPointer=null;lookPointer=null;move.x=0;move.y=0;
  $('#knob').style.transform='translate(0,0)';
  Object.keys(keys).forEach(k=>keys[k]=false);
}
function setHint(message){
  ui.hint.textContent=message;
  ui.hint.classList.remove('hidden');
}
function updateObjective(){
  ui.objective.textContent=foundCount+' / '+checkpoints.length;
}
function chooseMode(mode){
  selectedMode=mode;
  document.querySelectorAll('.mode-card').forEach(card=>card.classList.toggle('active',card.dataset.mode===mode));
}
document.querySelectorAll('.mode-card').forEach(card=>card.addEventListener('click',()=>chooseMode(card.dataset.mode)));

function enterFullscreen(){
  const tg=window.Telegram?.WebApp;
  try{if(tg?.requestFullscreen)tg.requestFullscreen();else document.documentElement.requestFullscreen?.();}catch{}
}
$('#fullscreenBtn').addEventListener('click',enterFullscreen);

function startSession(){
  active=true;paused=false;foundCount=0;startedAt=performance.now();
  checkpoints.forEach(point=>{
    point.found=false;point.group.visible=true;
    point.ring.material.color.set(0xd5f36a);
    point.core.material.color.set(0xf3ffb8);
  });
  targets.forEach(target=>{target.found=false;target.group.visible=true;});
  player.position.set(0,0,8);yaw=0;pitch=-.08;resetInput();setCamera();
  ui.menu.classList.add('hidden');ui.settings.classList.add('hidden');ui.pause.classList.add('hidden');
  ui.hud.classList.remove('hidden');ui.touch.classList.remove('hidden');
  ui.modeLabel.textContent=selectedMode==='range'?'ПОЛИГОН':selectedMode==='route'?'МАРШРУТ':'СВОБОДНОЕ ИССЛЕДОВАНИЕ';
  ui.caption.textContent=selectedMode==='range'?'ТРЕНИРОВОЧНЫЕ ЦЕЛИ':selectedMode==='route'?'КОНТРОЛЬНЫЕ ТОЧКИ':'СВОБОДНЫЙ РЕЖИМ';
  updateObjective();
  if(selectedMode==='range')ui.objective.textContent='0 / '+targets.length;
  if(selectedMode==='free')ui.objective.textContent='—';
  $('#interactBtn').classList.toggle('hidden',selectedMode==='free');
  $('#interactBtn').innerHTML=selectedMode==='range'?'ИМПУЛЬС <b>✦</b>':'ОТМЕТИТЬ <b>✦</b>';
  setHint(selectedMode==='range'?'НАВЕДИСЬ НА СВЕТОВОЙ ДРОН И НАЖМИ «ИМПУЛЬС»':selectedMode==='route'?'НАЙДИ СВЕТЯЩИЕСЯ КОНТРОЛЬНЫЕ ТОЧКИ':'ИССЛЕДУЙ ГОРОД В СВОЁМ ТЕМПЕ');
  enterFullscreen();
  if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();
}
function pauseSession(){
  if(!active||paused)return;
  paused=true;resetInput();ui.pause.classList.remove('hidden');
  document.exitPointerLock?.();
}
function resumeSession(){
  if(!active)return;
  paused=false;ui.pause.classList.add('hidden');
  if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();
}
function returnToMenu(){
  active=false;paused=false;resetInput();document.exitPointerLock?.();
  ui.pause.classList.add('hidden');ui.hud.classList.add('hidden');ui.touch.classList.add('hidden');ui.menu.classList.remove('hidden');
}
$('#playBtn').addEventListener('click',startSession);
$('#pauseBtn').addEventListener('click',pauseSession);
$('#resumeBtn').addEventListener('click',resumeSession);
$('#restartBtn').addEventListener('click',startSession);
$('#menuBtn').addEventListener('click',returnToMenu);
document.addEventListener('keydown',event=>{
  keys[event.code]=true;
  if(event.code==='Escape'&&active){event.preventDefault();if(paused)resumeSession();else pauseSession();}
  if(event.code==='KeyE'&&active&&!paused)interact();
});
document.addEventListener('keyup',event=>{keys[event.code]=false;});
document.addEventListener('mousemove',event=>{
  if(active&&!paused&&document.pointerLockElement===renderer.domElement){
    yaw-=event.movementX*(sensitivity*.00055);
    pitch=THREE.MathUtils.clamp(pitch-event.movementY*(sensitivity*.00035),-.58,.48);
  }
});

const joy=$('#joystick'),knob=$('#knob');
function updateJoystick(event){
  const rect=joy.getBoundingClientRect();
  const dx=event.clientX-rect.left-rect.width/2;
  const dy=event.clientY-rect.top-rect.height/2;
  const distance=Math.max(1,Math.hypot(dx,dy));
  const radius=Math.min(34,distance);
  move.x=dx/distance*(radius/34);
  move.y=dy/distance*(radius/34);
  knob.style.transform='translate('+move.x*34+'px,'+move.y*34+'px)';
}
joy.addEventListener('pointerdown',event=>{
  if(!active||paused)return;
  joyPointer=event.pointerId;joy.setPointerCapture(event.pointerId);updateJoystick(event);
});
joy.addEventListener('pointermove',event=>{if(event.pointerId===joyPointer)updateJoystick(event);});
const releaseJoy=event=>{if(!event||event.pointerId===joyPointer){joyPointer=null;move.x=0;move.y=0;knob.style.transform='translate(0,0)';}};
joy.addEventListener('pointerup',releaseJoy);joy.addEventListener('pointercancel',releaseJoy);joy.addEventListener('lostpointercapture',releaseJoy);

const lookZone=$('#lookZone');
lookZone.addEventListener('pointerdown',event=>{
  if(!active||paused)return;
  lookPointer=event.pointerId;lastLookX=event.clientX;lastLookY=event.clientY;
  lookZone.setPointerCapture(event.pointerId);
});
lookZone.addEventListener('pointermove',event=>{
  if(event.pointerId!==lookPointer||!active||paused)return;
  const dx=event.clientX-lastLookX,dy=event.clientY-lastLookY;
  yaw-=dx*(sensitivity*.0008);
  pitch=THREE.MathUtils.clamp(pitch-dy*(sensitivity*.00055),-.58,.48);
  lastLookX=event.clientX;lastLookY=event.clientY;
});
const releaseLook=event=>{if(event.pointerId===lookPointer)lookPointer=null;};
lookZone.addEventListener('pointerup',releaseLook);lookZone.addEventListener('pointercancel',releaseLook);lookZone.addEventListener('lostpointercapture',releaseLook);

function interact(){
  if(!active||paused||selectedMode==='free')return;
  if(selectedMode==='range'){
    const raycaster=new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
    const visibleTargets=targets.filter(target=>!target.found).map(target=>target.core);
    const hit=raycaster.intersectObjects(visibleTargets,false)[0];
    if(hit&&hit.distance<65){
      const target=targets.find(item=>item.core===hit.object);
      if(target){target.found=true;target.group.visible=false;foundCount++;ui.objective.textContent=foundCount+' / '+targets.length;
        setHint(foundCount===targets.length?'ПОЛИГОН ЗАВЕРШЁН · ВСЕ ЦЕЛИ ОТМЕЧЕНЫ':'ПОПАДАНИЕ · '+foundCount+' / '+targets.length);
      }
    }else setHint('ЦЕЛЬ НЕ ПОПАЛА В ПРИЦЕЛ · ПОПРОБУЙ ЕЩЁ');
    return;
  }
  let nearest=null,nearestDistance=Infinity;
  checkpoints.forEach(point=>{
    if(point.found)return;
    const distance=player.position.distanceTo(point.position);
    if(distance<nearestDistance){nearest=point;nearestDistance=distance;}
  });
  if(nearest&&nearestDistance<3.1){
    nearest.found=true;nearest.group.visible=false;foundCount++;updateObjective();
    if(foundCount===checkpoints.length){
      setHint('МАРШРУТ ЗАВЕРШЁН · ВСЕ ТОЧКИ НАЙДЕНЫ');
      $('#objectiveCaption').textContent='ГОТОВО';
    }else setHint('КОНТРОЛЬНАЯ ТОЧКА '+foundCount+' / '+checkpoints.length+' ОТМЕЧЕНА');
  }else setHint('ПОДОЙДИ БЛИЖЕ К СВЕТЯЩЕЙСЯ ТОЧКЕ');
}
$('#interactBtn').addEventListener('click',interact);

function collides(x,z){
  const radius=.42;
  return colliders.some(box=>x+radius>box.minX&&x-radius<box.maxX&&z+radius>box.minZ&&z-radius<box.maxZ);
}
function movePlayer(dx,dz){
  const nextX=THREE.MathUtils.clamp(player.position.x+dx,-84,84);
  if(!collides(nextX,player.position.z))player.position.x=nextX;
  const nextZ=THREE.MathUtils.clamp(player.position.z+dz,-84,84);
  if(!collides(player.position.x,nextZ))player.position.z=nextZ;
}
function applyQuality(){
  const ratio=quality==='low'?.8:quality==='high'?1.5:1.15;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));
  renderer.shadowMap.enabled=false;
  renderer.setSize(innerWidth,innerHeight);
}
$('#settingsOpen').addEventListener('click',()=>ui.settings.classList.remove('hidden'));
$('#settingsClose').addEventListener('click',()=>ui.settings.classList.add('hidden'));
$('#sensitivity').addEventListener('input',event=>{
  sensitivity=Number(event.target.value);$('#sensitivityValue').textContent=String(sensitivity);
});
$('#quality').addEventListener('change',event=>{quality=event.target.value;applyQuality();});
$('#hintsToggle').addEventListener('change',event=>{
  hints=event.target.checked;
  if(!hints)ui.hint.classList.add('hidden');
  else if(active)ui.hint.classList.remove('hidden');
});

function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.04);
  const time=clock.elapsedTime;
  targets.forEach(target=>{
    if(target.found)return;
    target.group.position.y=target.position.y+Math.sin(time*1.7+target.index)*.35;
    target.group.rotation.y=time*.75+target.index;
    target.halo.rotation.x=time*.65;
  });
  checkpoints.forEach(point=>{
    if(point.found)return;
    point.ring.rotation.z=time*.7+point.index;
    point.core.rotation.y=time*1.2;
    point.core.position.y=1.25+Math.sin(time*2+point.index)*.13;
  });
  if(active&&!paused){
    const forwardInput=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y;
    const sideInput=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;
    const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));
    const right=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw));
    const direction=forward.multiplyScalar(forwardInput).add(right.multiplyScalar(sideInput));
    if(direction.lengthSq()>.001){
      direction.normalize();
      const speed=(keys.ShiftLeft||keys.ShiftRight)?6.4:4.6;
      movePlayer(direction.x*speed*dt,direction.z*speed*dt);
    }
    setCamera();
  }
  renderer.render(scene,camera);
}
animate();

function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);applyQuality();
}
window.addEventListener('resize',resize);
window.addEventListener('blur',()=>{resetInput();if(active&&!paused)pauseSession();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(active&&!paused)pauseSession();}});
setCamera();
const tg=window.Telegram?.WebApp;
if(tg){
  tg.ready();tg.expand();tg.setHeaderColor?.('#080d12');tg.setBackgroundColor?.('#080d12');
  tg.disableVerticalSwipes?.();tg.requestOrientationLock?.('portrait');
}
