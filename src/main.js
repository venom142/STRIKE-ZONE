import * as THREE from 'three';
import './style.css';
const $=s=>document.querySelector(s), mount=$('#scene');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9aa8aa);scene.fog=new THREE.Fog(0x9aa8aa,38,125);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,180);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe4edf1,0x3d4747,2));const sun=new THREE.DirectionalLight(0xffe1bd,2.5);sun.position.set(-25,45,22);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mat=(c,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(0x626c67));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const roadMat=mat(0x303638), road=new THREE.Mesh(new THREE.BoxGeometry(180,.06,13),roadMat);road.position.y=.03;scene.add(road);const road2=new THREE.Mesh(new THREE.BoxGeometry(13,.06,180),roadMat);road2.position.y=.03;scene.add(road2);
const dash=mat(0xd2b978);for(let z=-85;z<85;z+=7){const line=new THREE.Mesh(new THREE.BoxGeometry(.14,.025,2.5),dash);line.position.set(0,.07,z);scene.add(line);}
const buildingMats=[0x687477,0x8b8980,0x4b5a60,0x77776e,0x566164].map(c=>mat(c));
const glass=mat(0x283f49,.35,.22);
function building(x,z,w,d,h,i){const g=new THREE.Group();const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),buildingMats[i%buildingMats.length]);b.position.y=h/2;b.castShadow=true;b.receiveShadow=true;g.add(b);
const rows=Math.min(6,Math.floor(h/3.2)),cols=Math.max(2,Math.floor(w/2.8));for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const win=new THREE.Mesh(new THREE.BoxGeometry(.82,1.05,.055),glass);win.position.set(-w/2+(c+.7)*w/(cols+.2),2+r*3.05,-d/2-.04);g.add(win);}g.position.set(x,0,z);scene.add(g);}
[[-19,-20,12,12,23],[-4,-23,9,11,16],[19,-22,15,12,28],[33,-3,12,14,19],[-25,18,15,13,19],[-6,24,12,12,25],[20,23,15,13,22],[-39,-3,10,12,14],[42,23,12,12,17]].forEach((b,i)=>building(...b,i));
const prop=mat(0x333d3d,.7,.2);for(const [x,z] of [[-9,-8],[10,-8],[-9,9],[10,9]]){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,5,8),prop);pole.position.set(x,2.5,z);scene.add(pole);const lamp=new THREE.Mesh(new THREE.BoxGeometry(.7,.12,.25),mat(0xd6c49a));lamp.position.set(x,5,z);scene.add(lamp);}
function makeCharacter(){const root=new THREE.Group(), torso=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.78,5,10),mat(0x344d59));torso.position.y=1.35;torso.castShadow=true;root.add(torso);
const head=new THREE.Mesh(new THREE.SphereGeometry(.25,16,12),mat(0xc69d7c));head.position.y=2.05;head.castShadow=true;root.add(head);
const pack=new THREE.Mesh(new THREE.BoxGeometry(.48,.62,.24),mat(0x26343a));pack.position.set(0,1.42,.35);root.add(pack);
const limbs=[];for(const x of [-.22,.22]){const leg=new THREE.Group();leg.position.set(x,.92,0);const lm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.62,4,8),mat(0x202d32));lm.position.y=-.34;leg.add(lm);root.add(leg);limbs.push(leg);
const arm=new THREE.Group();arm.position.set(x*1.8,1.62,0);const am=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.52,4,8),mat(0x344d59));am.position.y=-.25;arm.add(am);root.add(arm);limbs.push(arm);}
root.userData.limbs=limbs;root.userData.torso=torso;scene.add(root);return root;}
const player=makeCharacter();player.position.set(0,0,8);
let active=false,yaw=0,pitch=-.12,move={x:0,y:0},keys={},lookPointer=null,lastX=0,lastY=0;const clock=new THREE.Clock();
function setCamera(dt){const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));const desired=player.position.clone().add(new THREE.Vector3(0,3.1,0)).addScaledVector(forward,-6.8);desired.y+=pitch*2.3;camera.position.lerp(desired,1-Math.exp(-7*dt));const look=player.position.clone().add(new THREE.Vector3(0,1.45,0)).addScaledVector(forward,3);camera.lookAt(look);}
function enterFullscreen(){const tg=window.Telegram?.WebApp;try{if(tg?.requestFullscreen)tg.requestFullscreen();else document.documentElement.requestFullscreen?.();}catch{}}
$('#fullscreenBtn').addEventListener('click',enterFullscreen);
function start(){active=true;$('#menu').classList.add('hidden');$('#hud').classList.remove('hidden');$('#touchControls').classList.remove('hidden');enterFullscreen();setCamera(.016);if(matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.();}
$('#playBtn').addEventListener('click',start);
$('#exitBtn').addEventListener('click',()=>{active=false;document.exitPointerLock?.();$('#hud').classList.add('hidden');$('#touchControls').classList.add('hidden');$('#menu').classList.remove('hidden');});
document.addEventListener('keydown',e=>keys[e.code]=true);document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(active&&document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.003;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.002,-.45,.35);}});
renderer.domElement.addEventListener('pointerdown',e=>{if(active&&e.pointerType!=='mouse'&&e.clientX>innerWidth*.36){lookPointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;}});
renderer.domElement.addEventListener('pointermove',e=>{if(active&&lookPointer===e.pointerId){yaw-=(e.clientX-lastX)*.005;pitch=THREE.MathUtils.clamp(pitch-(e.clientY-lastY)*.002,-.45,.35);lastX=e.clientX;lastY=e.clientY;}});
renderer.domElement.addEventListener('pointerup',e=>{if(e.pointerId===lookPointer)lookPointer=null;});
const joy=$('#joystick'),knob=$('#knob');joy.addEventListener('pointerdown',e=>{joy.setPointerCapture(e.pointerId);moveJoy(e);});joy.addEventListener('pointermove',e=>{if(e.buttons)moveJoy(e);});joy.addEventListener('pointerup',()=>{move.x=move.y=0;knob.style.transform='translate(0,0)';});
function moveJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,len=Math.min(34,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);move.x=Math.cos(a)*len/34;move.y=Math.sin(a)*len/34;knob.style.transform='translate('+move.x*34+'px,'+move.y*34+'px)';}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(active){const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-move.y,s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+move.x;const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw));const dir=forward.multiplyScalar(f).add(right.multiplyScalar(s));const moving=dir.lengthSq()>.01;if(moving){dir.normalize();player.position.addScaledVector(dir,5.2*dt);player.rotation.y=Math.atan2(dir.x,dir.z);player.userData.limbs.forEach((l,i)=>l.rotation.x=Math.sin(clock.elapsedTime*9+(i%2)*Math.PI)*(i<2?.55:.35));}else player.userData.limbs.forEach(l=>l.rotation.x=THREE.MathUtils.damp(l.rotation.x,0,8,dt));player.position.x=THREE.MathUtils.clamp(player.position.x,-42,42);player.position.z=THREE.MathUtils.clamp(player.position.z,-42,42);player.userData.torso.position.y=1.35+(moving?Math.abs(Math.sin(clock.elapsedTime*9))*.035:0);setCamera(dt);}
renderer.render(scene,camera);}
animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));});
const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#080d12');tg.setBackgroundColor?.('#080d12');tg.disableVerticalSwipes?.();tg.requestOrientationLock?.('portrait');}
