import * as THREE from "three";

const canvas = document.querySelector("#scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x07100d, 0.038);
const camera = new THREE.PerspectiveCamera(32, innerWidth/innerHeight, 0.1, 100);
camera.position.set(0, 1.4, 10);

scene.add(new THREE.HemisphereLight(0xd9ffe2, 0x08120c, 2));
const key = new THREE.DirectionalLight(0xeaffd2, 3.5);
key.position.set(-4, 7, 6); key.castShadow = true; scene.add(key);
const rim = new THREE.PointLight(0xa6ff00, 25, 12);
rim.position.set(3, 2, -2); scene.add(rim);

const colors = { green:0xa6ff00, pink:0xd778ff, blue:0x55d7ff };
let accent = colors.pink;

const world = new THREE.Group();
world.position.set(innerWidth > 800 ? 1.15 : 0.8, -0.8, 0);
scene.add(world);

function mat(color, rough=.45, metal=0) {
  return new THREE.MeshStandardMaterial({ color, roughness:rough, metalness:metal });
}

function mesh(geometry, material, position, rotation) {
  const m = new THREE.Mesh(geometry, material);
  if (position) m.position.set(...position);
  if (rotation) m.rotation.set(...rotation);
  m.castShadow = true; m.receiveShadow = true;
  world.add(m); return m;
}

// Character silhouette
const skin = mat(0xf0cbb7);
const dark = mat(0x101d16);
const hairMat = mat(0x18251d);
const outfit = mat(0x26382a);
const auraMat = new THREE.MeshStandardMaterial({color:accent, emissive:accent, emissiveIntensity:2, roughness:.25});

const body = mesh(new THREE.CapsuleGeometry(.72,1.55,8,16), outfit, [0,-.05,0]);
body.scale.set(.82,1, .62);
const chest = mesh(new THREE.SphereGeometry(.78,20,16), outfit, [0,.95,0]); chest.scale.set(.92,.55,.58);
const neck = mesh(new THREE.CylinderGeometry(.25,.31,.45,16), skin, [0,1.55,0]);

// Head and face
const head = mesh(new THREE.SphereGeometry(.68,32,24), skin, [0,2.25,-.03]); head.scale.set(.88,1.08,.82);
const hair = mesh(new THREE.SphereGeometry(.74,32,24,0,Math.PI*2,0,Math.PI*.66), hairMat, [0,2.48,-.04]); hair.scale.set(.96,1.08,.88);
const fringeGeo = new THREE.ConeGeometry(.18,.9,5);
for (let i=-2;i<=2;i++) {
  const f=mesh(fringeGeo,hairMat,[i*.22,2.18,.57],[Math.PI*.7+i*.04,0,i*.09]); f.scale.set(.75,1,.5);
}
// Hair tails
for (const s of [-1,1]) {
  const tail=mesh(new THREE.CapsuleGeometry(.24,1.1,6,10),hairMat,[s*.72,1.65,-.25],[0,0,s*.22]);
  tail.scale.set(.72,1,.65);
}
// Eyes
for (const s of [-1,1]) {
  const eye=mesh(new THREE.SphereGeometry(.105,16,10),mat(0xd3ffad,.2),[s*.29,2.27,.58]); eye.scale.set(1,.62,.25);
  const pupil=mesh(new THREE.SphereGeometry(.055,12,8),mat(0x10130e),[s*.29,2.27,.67]); pupil.scale.set(.7,1,.2);
  const lash=mesh(new THREE.BoxGeometry(.22,.025,.012),dark,[s*.29,2.38,.66]);
}
// Arms and legs
for (const s of [-1,1]) {
  const upper=mesh(new THREE.CapsuleGeometry(.18,1.05,8,12),outfit,[s*.8,.55,.02],[0,0,s*.14]);
  const fore=mesh(new THREE.CapsuleGeometry(.16,.82,8,12),skin,[s*1.02,-.45,.12],[0,0,s*.28]);
  const hand=mesh(new THREE.SphereGeometry(.22,16,12),skin,[s*1.19,-.96,.2]); hand.scale.set(.75,1,.55);
  const leg=mesh(new THREE.CapsuleGeometry(.29,1.25,8,12),dark,[s*.36,-1.55,.02]);
  leg.scale.set(.82,1,.75);
  const boot=mesh(new THREE.CapsuleGeometry(.32,.48,8,12),outfit,[s*.37,-2.35,.18],[Math.PI/2,0,0]);
  boot.scale.set(.9,.8,1);
}

// Floating green spirit arcs
const ribbonGroup=new THREE.Group();
world.add(ribbonGroup);
for(let i=0;i<3;i++){
  const curve=new THREE.EllipseCurve(0,0,1.45+i*.32,2.15+i*.42,0,Math.PI*1.45,false,0);
  const points=curve.getPoints(80);
  const geom=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(p.x,p.y,0)));
  const line=new THREE.Line(geom,new THREE.LineBasicMaterial({color:accent,transparent:true,opacity:.55-i*.12}));
  line.position.z=-.5+i*.08; line.rotation.z=-.35+i*.28;
  ribbonGroup.add(line);
}

// Fire/sparks
const sparks=[];
for(let i=0;i<90;i++){
  const s=mesh(new THREE.SphereGeometry(.018+Math.random()*0.025,6,4),auraMat,
    [(Math.random()-.5)*5,(Math.random()-.3)*4.5,(Math.random()-.5)*2]);
  s.userData={base:s.position.clone(),speed:.4+Math.random()*1.2,phase:Math.random()*6};
  sparks.push(s);
}

// Ground halo
const ground=mesh(new THREE.RingGeometry(1.05,1.12,64),auraMat,[0,-2.72,.1],[-Math.PI/2,0,0]);
const disc=mesh(new THREE.CircleGeometry(2.5,64),new THREE.MeshStandardMaterial({color:0x0d1710,roughness:.8,transparent:true,opacity:.8}),[0,-2.76,.1],[-Math.PI/2,0,0]);

let targetX=0,targetY=0,dragging=false,lastX=0;
canvas.addEventListener("pointerdown",e=>{dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{
  if(dragging){targetY+=(e.clientX-lastX)*.008;lastX=e.clientX}
  else {targetX=(e.clientX/innerWidth-.5)*.25;targetY+=(e.clientX/innerWidth-.5)*.08-targetY*.02}
});
canvas.addEventListener("pointerup",()=>dragging=false);

document.querySelectorAll(".color").forEach(btn=>{
  btn.addEventListener("click",()=>{
    document.querySelectorAll(".color").forEach(b=>b.classList.remove("active"));btn.classList.add("active");
    accent=colors[btn.dataset.color];
    auraMat.color.setHex(accent);auraMat.emissive.setHex(accent);
    rim.color.setHex(accent);
    document.documentElement.style.setProperty("--accent","#"+accent.toString(16).padStart(6,"0"));
  });
});

document.querySelector("#summonBtn").addEventListener("click",()=>{
  world.scale.set(1.02,1.02,1.02);
  ribbonGroup.rotation.z+=.7;
  document.body.style.backgroundImage='url("./assets/scene-2.jpg")';
  setTimeout(()=>world.scale.set(1,1,1),180);
});

let audioCtx=null,ambient=null;
document.querySelector("#soundBtn").addEventListener("click",()=>{
  if(!audioCtx){
    audioCtx=new AudioContext();
    ambient=audioCtx.createOscillator();const gain=audioCtx.createGain();
    ambient.type="sine";ambient.frequency.value=55;gain.gain.value=.025;
    ambient.connect(gain).connect(audioCtx.destination);ambient.start();
    document.querySelector("#soundIcon").textContent="◉";
  } else if(audioCtx.state==="running"){audioCtx.suspend();document.querySelector("#soundIcon").textContent="○"}
  else {audioCtx.resume();document.querySelector("#soundIcon").textContent="◉"}
});

const searchInput=document.querySelector("#searchInput");
searchInput?.addEventListener("input",()=>{
  const query=searchInput.value.trim();
  document.querySelectorAll(".character-card").forEach(card=>{
    card.classList.toggle("hidden",Boolean(query)&&!card.dataset.name.includes(query));
  });
});
searchInput?.addEventListener("keydown",(event)=>{
  if(event.key==="Enter"){
    event.preventDefault();
    const visible=[...document.querySelectorAll(".character-card:not(.hidden)")];
    visible[0]?.click();
  }
});

document.querySelectorAll(".character-card").forEach(card=>{
  card.addEventListener("click",()=>{
    document.querySelectorAll(".character-card").forEach(item=>item.classList.remove("active"));
    card.classList.add("active");
    document.body.style.backgroundImage=`url("${card.dataset.bg}")`;
    const names={تانجيرو:"تانجيرو كامادو",نيزوكو:"نيزوكو كامادو",زينيتسو:"زينيتسو أجوتسو"};
    const title=document.querySelector(".hero-copy h1");
    title.innerHTML=`${names[card.dataset.name]}<br /><em>قريبًا</em>`;
  });
});

document.querySelectorAll("nav a").forEach(link=>{
  link.addEventListener("click",(event)=>{
    event.preventDefault();
    document.querySelectorAll("nav a").forEach(item=>item.classList.remove("active"));
    link.classList.add("active");
    const target=document.querySelector(link.getAttribute("href"));
    target?.scrollIntoView({behavior:"smooth",block:"nearest"});
    if(link.dataset.nav==="characters"){
      document.querySelector("#characters")?.animate(
        [{transform:"translateX(-50%) translateY(25px)"},{transform:"translateX(-50%) translateY(0)"}],
        {duration:450,easing:"ease-out"}
      );
    }
  });
});

document.querySelector(".brand")?.addEventListener("click",(event)=>{
  event.preventDefault();
  document.querySelector("nav [data-nav='home']")?.click();
  document.body.style.backgroundImage='url("./assets/scene-1.jpg")';
});

function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  world.position.x=innerWidth>800?1.15:.8;
}
addEventListener("resize",resize);resize();

const clock=new THREE.Clock();
function animate(){
  const t=clock.getElapsedTime();
  world.rotation.y+=(targetY+targetX-world.rotation.y)*.045;
  world.position.y=-.8+Math.sin(t*1.2)*.035;
  head.rotation.z=Math.sin(t*.7)*.025;
  ribbonGroup.rotation.z=.1+Math.sin(t*.35)*.12;
  rim.intensity=20+Math.sin(t*2)*5;
  sparks.forEach(p=>{
    p.position.y=p.userData.base.y+Math.sin(t*p.userData.speed+p.userData.phase)*.35;
    p.position.x=p.userData.base.x+Math.sin(t*.3+p.userData.phase)*.12;
  });
  ground.rotation.z=t*.08;
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
animate();
setTimeout(()=>document.querySelector("#loader").classList.add("hidden"),900);
