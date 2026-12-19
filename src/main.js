import * as THREE from 'three';
import './style.css';

const $ = (s) => document.querySelector(s);
const mount = $('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9aa7aa);
scene.fog = new THREE.Fog(0x9aa7aa, 42, 145);

const camera = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, 0.08, 220);
camera.position.set(0, 1.7, 24);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdce8ef, 0x394044, 2.0));
const sun = new THREE.DirectionalLight(0xffe2c0, 2.7);
sun.position.set(-35, 55, 25); sun.castShadow = true; sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mats = (c,r=.86,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(220,220), mats(0x555d5c));
ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
const road = new THREE.Mesh(new THREE.BoxGeometry(220,.08,12),mats(0x252b2e)); road.position.y=.04; scene.add(road);
const crossRoad = new THREE.Mesh(new THREE.BoxGeometry(12,.08,220),mats(0x252b2e)); crossRoad.position.y=.04; scene.add(crossRoad);
const dashMat = new THREE.MeshBasicMaterial({color:0xcab16d});
for(let i=-100;i<=100;i+=8){const d=new THREE.Mesh(new THREE.BoxGeometry(3,.025,.16),dashMat);d.position.set(i,.1,0);scene.add(d);}

const buildingMats=[0x596367,0x777a75,0x485358,0x8b8173,0x4c5558].map(c=>mats(c));
const windowMat=mats(0x253b46,.36,.2);
function building(x,z,w,d,h,n){
 const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[n%buildingMats.length]);b.position.set(x,h/2,z);b.castShadow=true;b.receiveShadow=true;scene.add(b);
 const rows=Math.min(5,Math.floor(h/3.5)),cols=Math.max(2,Math.floor(w/3));
 for(let y=0;y<rows;y++)for(let c=0;c<cols;c++){const win=new THREE.Mesh(new THREE.BoxGeometry(.9,1.1,.07),windowMat);win.position.set(x-w/2+(c+.7)*w/(cols+.2),2.1+y*3.1,z-d/2-.05);scene.add(win);}
}
[[-23,-24,13,12,24],[-5,-25,10,13,16],[21,-24,17,12,30],[35,-4,12,15,20],[-29,20,16,15,19],[-7,25,13,12,27],[22,24,16,13,22],[-43,-4,10,13,14],[45,26,12,12,17]].forEach((b,i)=>building(...b,i));
const detail=mats(0x30393b,.6,.3);
for(const [x,z] of [[-10,-10],[12,-10],[-10,10],[12,10]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,6,8),detail);p.position.set(x,3,z);scene.add(p);}

const targetMat=mats(0x8d9a96,.7), targetDark=mats(0x303b3b);
const targets=[];
function spawnTarget(x,y,z){
 const group=new THREE.Group();group.position.set(x,0,z);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,4,8),targetMat);body.position.y=1.35;body.castShadow=true;group.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),targetDark);head.position.y=2.18;group.add(head);
 const plate=new THREE.Mesh(new THREE.BoxGeometry(.09,1.5,.55),mats(0xd0b46d));plate.position.set(0,1.4,-.45);group.add(plate);
 group.userData.hp=2;scene.add(group);targets.push(group);
}
[[-5,0,-10],[0,0,-14],[6,0,-18],[-12,0,-22],[13,0,-28],[0,0,-34]].forEach(p=>spawnTarget(...p));

const player={yaw:0,pitch:0,speed:7,score:0,ammo:30,reserve:90,health:100};
let active=false, keys={}, joystick={x:0,y:0}, lastShot=0;
const raycaster=new THREE.Raycaster();
const clock=new THREE.Clock();
const gun=new THREE.Group();camera.add(gun);scene.add(camera);
const gunBody=new THREE.Mesh(new THREE.BoxGeometry(.22,.2,.72),mats(0x242b2e,.45,.65));gunBody.position.set(.34,-.28,-.55);gun.add(gunBody);
const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.48,10),mats(0x111719,.35,.8));barrel.rotation.x=Math.PI/2;barrel.position.set(.34,-.23,-.99);gun.add(barrel);
const sight=new THREE.Mesh(new THREE.BoxGeometry(.08,.07,.1),mats(0x59615e,.35,.7));sight.position.set(.34,-.16,-.63);gun.add(sight);

function setNotice(t){$('#notice').textContent=t;}
async function enterFullscreen(){
 const tg=window.Telegram?.WebApp;
 try{
  if(tg?.requestFullscreen){await tg.requestFullscreen();return;}
  const root=document.documentElement;
  if(root.requestFullscreen) await root.requestFullscreen({navigationUI:'hide'});
  else if(root.webkitRequestFullscreen) root.webkitRequestFullscreen();
 }catch(e){setNotice('ПОЛНЫЙ ЭКРАН НЕДОСТУПЕН В ЭТОМ БРАУЗЕРЕ');}
}
$('#fullscreenBtn').addEventListener('click',enterFullscreen);
function startGame(){
 active=true;enterFullscreen();$('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#touchControls').classList.remove('hidden');
 setNotice('ТРЕНИРОВКА НАЧАЛАСЬ');updateHud();
 if(matchMedia('(pointer:fine)').matches) renderer.domElement.requestPointerLock?.();
}
$('#playBtn').addEventListener('click',startGame);
document.querySelectorAll('.mode-card').forEach(c=>c.addEventListener('click',()=>{
 document.querySelectorAll('.mode-card').forEach(x=>x.classList.remove('selected'));c.classList.add('selected');
 $('#selectedMode').textContent=c.dataset.mode==='team'?'КОМАНДНЫЙ БОЙ':c.dataset.mode==='ffa'?'КАЖДЫЙ ЗА СЕБЯ':'КОРОЛЕВСКАЯ БИТВА';
}));
function updateHud(){$('#ammo').textContent=player.ammo+' / '+player.reserve;$('#score').textContent=String(player.score).padStart(3,'0');$('#health').textContent=player.health+'%';}
function shoot(){
 if(!active||player.ammo<=0)return;const now=performance.now();if(now-lastShot<150)return;lastShot=now;player.ammo--;
 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const hits=raycaster.intersectObjects(targets.flatMap(t=>t.children),false);
 if(hits.length&&hits[0].distance<65){const target=hits[0].object.parent;target.userData.hp--;player.score+=target.userData.hp<=0?100:25;
 if(target.userData.hp<=0){scene.remove(target);targets.splice(targets.indexOf(target),1);setTimeout(()=>spawnTarget((Math.random()-.5)*24,0,-(12+Math.random()*24)),1200);}
 $('#hitmarker').classList.add('show');setTimeout(()=>$('#hitmarker').classList.remove('show'),90);
 }
 updateHud();gun.position.z=.08;setTimeout(()=>gun.position.z=0,65);
}
$('#fireBtn').addEventListener('pointerdown',e=>{e.preventDefault();shoot();});
$('#reloadBtn').addEventListener('click',()=>{if(player.reserve>0&&player.ammo<30){const n=Math.min(30-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;updateHud();}});
$('#exitBtn').addEventListener('click',()=>{active=false;document.exitPointerLock?.();$('#hud').classList.add('hidden');$('#touchControls').classList.add('hidden');$('#menu').classList.remove('hidden');});
window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'&&active)$('#reloadBtn').click();});
window.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*.002;player.pitch-=e.movementY*.002;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.15,1.15);}});
let lookId=null,lastX=0,lastY=0;
renderer.domElement.addEventListener('pointerdown',e=>{if(active&&e.pointerType!=='mouse'){lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;}});
renderer.domElement.addEventListener('pointermove',e=>{if(active&&lookId===e.pointerId){player.yaw-=(e.clientX-lastX)*.006;player.pitch-=(e.clientY-lastY)*.006;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.15,1.15);lastX=e.clientX;lastY=e.clientY;}});
renderer.domElement.addEventListener('pointerup',e=>{if(lookId===e.pointerId)lookId=null;});
const joy=$('#joystick'), knob=$('#knob');
joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);moveJoy(e);});
joy.addEventListener('pointermove',e=>{if(e.buttons)moveJoy(e);});
joy.addEventListener('pointerup',()=>{joystick.x=joystick.y=0;knob.style.transform='translate(0,0)';});
function moveJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.min(36,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);joystick.x=Math.cos(a)*len/36;joystick.y=Math.sin(a)*len/36;knob.style.transform='translate('+joystick.x*36+'px,'+joystick.y*36+'px)';}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(active){const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joystick.y;const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joystick.x;
 const dir=new THREE.Vector3(side,0,-forward);if(dir.lengthSq()>0){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);camera.position.addScaledVector(dir,player.speed*dt);}
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-48,48);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-48,48);
 camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
 }
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#090e12');tg.setBackgroundColor?.('#090e12');tg.disableVerticalSwipes?.();tg.requestOrientationLock?.('landscape');}
