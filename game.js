
'use strict';
(() => {
const $ = id => document.getElementById(id);
const clamp = THREE.MathUtils.clamp;
const damp = (a,b,k,dt) => a+(b-a)*(1-Math.exp(-k*dt));
const rnd = (()=>{let n=2317;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)})();
const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60,1,.09,470);
let renderer;
try { renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'}); }
catch { $('start').disabled=true; $('start').textContent='WebGL unavailable'; document.querySelector('.desc').textContent='Enable hardware acceleration or open this file in a WebGL-capable browser.';return; }
$('world').appendChild(renderer.domElement);
renderer.outputEncoding=THREE.sRGBEncoding;
world.fog=new THREE.FogExp2(0xa896a0,.006);
const mat=(color,extras={})=>new THREE.MeshStandardMaterial({color,...extras});
const glow=color=>new THREE.MeshBasicMaterial({color});
const cube=new THREE.BoxGeometry(1,1,1);
function mesh(parent,geo,material,x=0,y=0,z=0){
 const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m;
}
function box(parent,m,x,y,z,w,h,d){
 const o=mesh(parent,cube,m,x,y,z);o.scale.set(w,h,d);return o;
}
function texture(canvas){
 const t=new THREE.CanvasTexture(canvas);t.encoding=THREE.sRGBEncoding;return t;
}
function surface(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));return texture(c);
}
// A luminous dusk horizon and a directional key give the bodywork distinct highlights.
const skyMap=surface(16,256,c=>{
 const g=c.createLinearGradient(0,0,0,256);[[0,'#192a49'],[.38,'#566485'],[.47,'#b8939b'],[.51,'#ffc39f'],[.58,'#8994a6'],[1,'#35404e']].forEach(([p,v])=>g.addColorStop(p,v));c.fillStyle=g;c.fillRect(0,0,16,256);
});
mesh(world,new THREE.SphereGeometry(410,32,24),new THREE.MeshBasicMaterial({map:skyMap,side:THREE.BackSide,fog:false,depthWrite:false}));
world.add(new THREE.HemisphereLight(0xffe6d3,0x8898b1,1.1));
const sun=new THREE.DirectionalLight(0xffe2b6,2);sun.position.set(-30,40,-22);world.add(sun);
const rim=new THREE.DirectionalLight(0xaedcff,1.1);rim.position.set(16,9,18);world.add(rim);
const roadMap=surface(256,512,c=>{
 const p=c.createImageData(256,512);for(let i=0;i<p.data.length;i+=4){const n=42+rnd()*22;p.data.set([n,n+3,n+6,255],i)}c.putImageData(p,0,0);
 for(let i=0;i<900;i++){c.fillStyle='rgba(10,16,20,.09)';c.fillRect(rnd()*256,rnd()*512,1,4+rnd()*28)}
});
roadMap.wrapS=roadMap.wrapT=THREE.RepeatWrapping;roadMap.repeat.set(4,72);roadMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const road=mesh(world,new THREE.PlaneGeometry(16,576),mat(0xffffff,{map:roadMap,roughness:.82}),0,0,-212);road.rotation.x=-Math.PI/2;
const asphalt=mat(0x47515c), steel=mat(0x526575),line=glow(0xd9d7be), amber=glow(0xffca58),lamp=glow(0xffedbd);
const props=new THREE.Group();world.add(props);
// Batch stationary geometry into instances; translate one repeating road section as the car moves.
const batches=new Map();
function instance(material,x,y,z,w,h,d){
 if(!batches.has(material))batches.set(material,[]);
 batches.get(material).push(new THREE.Matrix4().makeScale(w,h,d).setPosition(x,y,z));
}
const facade=surface(128,256,c=>{
 c.fillStyle='#303946';c.fillRect(0,0,128,256);
 for(let y=3;y<256;y+=10)for(let x=3;x<128;x+=10){const v=rnd();c.fillStyle=v>.78?'#f6ca88':v>.6?'#91baca':v>.36?'#526674':'#29333e';c.fillRect(x,y,6,5)}
});
const building=mat(0xa4acb7,{map:facade,emissive:0xffffff,emissiveMap:facade,emissiveIntensity:.48}),roof=mat(0x384755);
const period=384;
for(let z=-period;z<64;z+=8){
 for(let x of [-4,0,4])instance(line,x,.013,z,.11,.015,3);
}
for(let side of [-1,1]){
 box(world,asphalt,side*8.27,.28,-212,.55,.56,576);box(world,steel,side*8.31,.72,-212,.19,.16,576);
 box(world,amber,side*7.68,.014,-212,.1,.015,576);
 for(let z=-period;z<64;z+=24){
 instance(steel,side*8.35,3.8,z,.12,7.6,.12);instance(steel,side*7.36,7.55,z,2.1,.14,.14);
 instance(lamp,side*6.58,7.45,z,.85,.11,.38);
 instance(amber,side*8.02,.43,z,.06,.12,.4);
 }
}
for(const [m,items] of batches){const o=new THREE.InstancedMesh(cube,m,items.length);items.forEach((a,i)=>o.setMatrixAt(i,a));props.add(o)}
const city=new THREE.Group();world.add(city);
for(let side of [-1,1])for(let i=0;i<40;i++){
 const far=i%2,w=8+rnd()*12,h=8+rnd()*62,d=9+rnd()*12;
 const x=side*(19+far*26+rnd()*10),z=48-Math.floor(i/2)*20-far*7;
 box(city,building,x,h/2-6,z,w,h,d);box(city,roof,x,h-5.8,z,w+.3,.55,d+.3);
 if(i%4===0)box(city,steel,x,h-3,z,.15,6,.15);
}
function signTexture(){return surface(512,128,c=>{c.fillStyle='#164c49';c.fillRect(0,0,512,128);c.strokeStyle='#d5e6d8';c.lineWidth=4;c.strokeRect(6,6,500,116);c.fillStyle='#fff';c.font='bold 45px Arial';c.fillText('Harbor District',26,66);c.font='23px Arial';c.fillText('EXPRESSWAY     ↓      ↓      ↓',28,103)})}
const gantry=new THREE.Group();world.add(gantry);
for(let x of [-8.5,8.5])box(gantry,steel,x,4,0,.28,8,.28);
box(gantry,steel,0,7.8,0,17,.34,.32);
box(gantry,glow(0x234942),0,7.65,.15,8,2,.2);
mesh(gantry,new THREE.PlaneGeometry(8,2),new THREE.MeshBasicMaterial({map:signTexture()}),0,7.65,.26);
const levelDistances=[500,500,500];
function finishSignTexture(levelNumber,meters){return surface(768,192,c=>{
 c.fillStyle='#111d27';c.fillRect(0,0,768,192);
 c.strokeStyle='#f2f0df';c.lineWidth=8;c.strokeRect(8,8,752,176);
 for(let row=0;row<2;row++)for(let col=0;col<24;col++)if((row+col)%2===0){c.fillStyle='#f2f0df';c.fillRect(18+col*30,18+row*18,30,18)}
 c.fillStyle='#f2f0df';c.font='900 82px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('FINISH',384,105);
 c.fillStyle='#ddff63';c.font='700 20px monospace';c.fillText(`LEVEL ${levelNumber}  ·  ${meters} M`,384,157);
})}
function finishLineTexture(){return surface(512,64,c=>{
 for(let row=0;row<2;row++)for(let col=0;col<16;col++){
 c.fillStyle=(row+col)%2===0?'#f5f3e9':'#17212a';c.fillRect(col*32,row*32,32,32);
 }
})}
const finishGate=new THREE.Group();world.add(finishGate);
for(const side of [-1,1]){
 box(finishGate,steel,side*8.15,3.4,0,.38,6.8,.48);
 box(finishGate,amber,side*8.15,6.82,0,.5,.18,.6);
}
box(finishGate,steel,0,6.85,0,16.6,.42,.5);
box(finishGate,glow(0x14232d),0,5.47,.29,12.2,1.75,.2);
const finishSignMaterial=new THREE.MeshBasicMaterial({map:finishSignTexture(1,levelDistances[0]),side:THREE.DoubleSide});
mesh(finishGate,new THREE.PlaneGeometry(12,1.7),finishSignMaterial,0,5.47,.405);
const finishStripe=mesh(finishGate,new THREE.PlaneGeometry(16,2.4),new THREE.MeshBasicMaterial({map:finishLineTexture(),side:THREE.DoubleSide}),0,.028,.05);
finishStripe.rotation.x=-Math.PI/2;
// Longitudinal body stations describe half-width, sill height and upper deck height.
function shell(group,stations,material){
 const verts=[],idx=[];
 for(const [z,w,lower,upper] of stations){
 const ring=[[-w*.86,lower],[-w,lower+.1],[-w*.96,upper-.055],[-w*.77,upper],[w*.77,upper],[w*.96,upper-.055],[w,lower+.1],[w*.86,lower]];
 ring.forEach(([x,y])=>verts.push(x,y,z));
 }
 for(let j=0;j<stations.length-1;j++)for(let k=0;k<8;k++){
 const a=j*8+k,b=j*8+(k+1)%8;idx.push(a,b,a+8,b,b+8,a+8);
 }
 for(let k=1;k<7;k++){const e=(stations.length-1)*8;idx.push(0,k+1,k,e,e+k,e+k+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();material.side=THREE.DoubleSide;return mesh(group,geo,material);
}
const black=mat(0x171d23),glass=mat(0x283e50,{metalness:.38,roughness:.16}),rubber=mat(0x15181c),alloy=mat(0xadbdc7,{metalness:.55,roughness:.23}),head=glow(0xe7ffff);
const wheelGeo=new THREE.CylinderGeometry(.34,.34,.23,20);wheelGeo.rotateZ(Math.PI/2);
const hubGeo=new THREE.CylinderGeometry(.235,.235,.24,16);hubGeo.rotateZ(Math.PI/2);
const shadowTex=surface(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(0,0,0,.8)');g.addColorStop(.65,'rgba(0,0,0,.5)');g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(0,0,64,64)});
const shade=new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false});
function car(color,hero=false){
 const g=new THREE.Group(),paint=mat(color,{metalness:.28,roughness:.24}),tail=glow(0xff3941);
 const shadow=mesh(g,new THREE.PlaneGeometry(3.2,6.1),shade,0,.025,0);shadow.rotation.x=-Math.PI/2;
 shell(g,[[-2.22,.83,.28,.52],[-1.82,1.04,.26,.7],[-.72,1.06,.25,.81],[.82,1.05,.26,.84],[1.65,1.08,.28,.88],[2.13,.96,.34,.76]],paint);
 shell(g,[[-.83,.85,.74,.82],[-.25,.75,.78,1.26],[.56,.74,.81,1.29],[1.35,.88,.8,.87]],glass);
 shell(g,[[-.25,.74,1.21,1.27],[.52,.74,1.24,1.31],[.68,.74,1.18,1.23]],paint);
 box(g,black,0,.37,-2.225,1.47,.13,.07);box(g,black,0,.41,2.12,1.57,.21,.09);
 const wheels=[];
 for(let s of [-1,1]){
 box(g,head,s*.64,.54,-2.205,.41,.058,.12);
 box(g,tail,s*.66,.69,2.13,.55,.067,.06);
 box(g,black,s*1.04,.29,0,.09,.11,2.1);box(g,paint,s*.99,.91,-.45,.23,.12,.2);
 for(let z of [-1.35,1.33]){
 const pivot=new THREE.Group();pivot.position.set(s*.96,.35,z);g.add(pivot);
 const roll=new THREE.Group();pivot.add(roll);mesh(roll,wheelGeo,rubber);mesh(roll,hubGeo,black,s*.014);
 if(hero)for(let j=0;j<5;j++){const spoke=box(roll,alloy,s*.139,0,0,.027,.41,.035);spoke.rotation.x=j*Math.PI/5}
 wheels.push({pivot,roll,front:z<0});
 }
 }
 if(hero){
 for(const s of [-1,1]){box(g,black,s*.69,.92,1.76,.07,.23,.12);
 const light=new THREE.SpotLight(0xffedce,1.8,45,.31,.54,1);light.position.set(s*.73,.57,-2);light.target.position.set(s*1.4,0,-17);g.add(light,light.target)}
 box(g,black,0,1.03,1.8,2.12,.07,.34);
 box(g,alloy,0,.57,2.17,.46,.115,.025);
 }
 world.add(g);return {g,wheels,tail};
}
const player=car(0xe32636,true),lanes=[-6,-2,2,6];
const traffic=Array.from({length:8},(_,i)=>({...car([0x3694ac,0xe6e1d2,0x554777,0xcc9845,0x42716d,0xb4424e,0x708aa1,0xd3c4bd][i]),lane:i%4}));
// Audio is synthesized locally. A user gesture unlocks the context on mobile browsers.
let audio=null,muted=false;
function unlock(){
 try{
 if(!audio){
 const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain(),motor=ac.createGain(),filter=ac.createBiquadFilter();
 master.gain.value=0;master.connect(ac.destination);filter.type='lowpass';filter.frequency.value=460;filter.connect(motor);motor.connect(master);
 const voices=[1,1.5,2].map((ratio,i)=>{const o=ac.createOscillator();o.type=i===1?'triangle':'sawtooth';o.frequency.value=36*ratio;o.connect(filter);o.start();return o});
 const buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const noise=ac.createBufferSource(),band=ac.createBiquadFilter(),skid=ac.createGain();noise.buffer=buffer;noise.loop=true;band.type='bandpass';band.frequency.value=2100;band.Q.value=3;noise.connect(band);band.connect(skid);skid.gain.value=0;skid.connect(master);noise.start();
 audio={ac,master,motor,filter,voices,skid};
 }
 audio.ac.resume().catch(()=>{});
 }catch{/* Driving remains available on devices without Web Audio. */}
}
function soundUpdate(revs=900,throttle=false,slip=0){
 if(!audio)return;
 const {ac,master,motor,filter,voices,skid}=audio,t=ac.currentTime;
 master.gain.setTargetAtTime(!muted&&mode==='race'?.42:0,t,.055);
 motor.gain.setTargetAtTime(throttle?.095:.047,t,.09);
 voices.forEach((o,i)=>o.frequency.setTargetAtTime(revs/48*[1,1.5,2][i],t,.055));
 filter.frequency.setTargetAtTime(240+revs*.19,t,.08);skid.gain.setTargetAtTime(.26*slip,t,.055);
}
const keys=new Set(),fingers=new Map();
const held=(...codes)=>codes.some(c=>keys.has(c)||[...fingers.values()].includes(c));
function clearInput(){keys.clear();fingers.clear();document.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))}
let mode='intro',hood=false,speed=0,x=-2,lateral=0,steer=0,yaw=0,distance=0,nitro=1,lockBoost=false,points=0,passes=0,elapsed=0,cooldown=0,messageTime=0,braking=false,currentLevel=0,finish=levelDistances[0];
function message(s){$('notice').textContent=s;messageTime=1.4}
function updateTrafficPositions(){
 traffic.forEach(t=>t.g.position.set(lanes[t.lane],0,distance-t.meters));
}
function setLevel(index){
 currentLevel=index;finish=levelDistances[currentLevel];
 clearInput();speed=lateral=steer=yaw=distance=cooldown=messageTime=0;x=-2;nitro=1;lockBoost=braking=false;
 traffic.forEach((t,i)=>{t.lane=[2,0,3,1,0,2,1,3][i];t.meters=42+i*28;t.cruise=12+i%4*2.3+currentLevel*2.3;t.velocity=t.cruise;t.scored=false});
 finishSignMaterial.map.dispose();finishSignMaterial.map=finishSignTexture(currentLevel+1,finish);finishSignMaterial.needsUpdate=true;
 updateTrafficPositions();player.g.position.set(x,0,0);player.g.rotation.set(0,0,0);player.tail.color.setHex(0xff3941);
 $('notice').textContent='';hud(0);scenery();
}
function reset(){points=passes=elapsed=0;setLevel(0)}
function hud(gear){
 $('speed').textContent=Math.round(speed*3.6);$('gear').textContent=gear?'D'+gear:'N';const completedDistance=levelDistances.slice(0,currentLevel).reduce((sum,meters)=>sum+meters,0);$('score').textContent=String(Math.max(0,Math.floor(points+(completedDistance+distance)*.3))).padStart(6,'0');
 $('boost').style.transform='scaleX('+nitro+')';$('progress').style.transform='scaleX('+distance/finish+')';$('distance').textContent=`Level ${currentLevel+1}/3 · ${Math.floor(distance)} / ${finish} m`;
}
function layout(){
 const active=mode==='race',menu=mode==='intro';$('intro').hidden=!menu;$('hud').hidden=$('route').hidden=menu;
 $('view').hidden=$('pause').hidden=$('touch').hidden=!active;$('dialog').hidden=active||menu;
 $('view').textContent=hood?'Hood':'Chase';$('resume').hidden=mode!=='pause'&&mode!=='levelclear';$('resume').textContent=mode==='levelclear'?'Next level':'Resume';soundUpdate();
}
function start(){unlock();reset();mode='race';layout();cameraPose(1,true)}
function pause(){if(mode!=='race')return;clearInput();mode='pause';$('title').textContent='Paused';$('summary').textContent='Harbor Expressway';$('notice').textContent='';layout()}
function resume(){
 if(mode==='levelclear'){unlock();setLevel(currentLevel+1);mode='race';layout();cameraPose(1,true);return}
 if(mode!=='pause')return;unlock();mode='race';layout()
}
function changeView(){if(mode==='race'){hood=!hood;$('view').textContent=hood?'Hood':'Chase';cameraPose(1,true)}}
$('start').onclick=$('restart').onclick=start;$('pause').onclick=pause;$('resume').onclick=resume;$('view').onclick=changeView;
$('sound').onclick=()=>{unlock();muted=!muted;$('sound').textContent=muted?'Audio off':'Audio on';soundUpdate()};
const driving=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight','KeyW','KeyA','KeyS','KeyD'];
window.addEventListener('keydown',e=>{
 if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){if(mode==='pause')resume();else pause();return}
 if(mode!=='race')return;
 if(driving.includes(e.code)){e.preventDefault();keys.add(e.code)}
 if(e.code==='KeyC'&&!e.repeat)changeView();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.querySelectorAll('[data-key]').forEach(b=>{
 b.onpointerdown=e=>{if(mode!=='race')return;e.preventDefault();b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.key);b.classList.add('held')};
 const release=e=>{fingers.delete(e.pointerId);if(!held(b.dataset.key))b.classList.remove('held')};b.onlostpointercapture=b.onpointercancel=b.onpointerup=release;
});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function scenery(){
 roadMap.offset.y=(distance/576)*72;props.position.z=distance%24;gantry.position.z=32-((152-distance%180+180)%180);finishGate.position.z=distance-finish;
 city.children.forEach(o=>{if(o.userData.base===undefined)o.userData.base=o.position.z;o.position.z=55-((55-o.userData.base-distance)%400+400)%400});
}
function step(dt){
 elapsed+=dt;const gas=held('KeyW','ArrowUp'),brake=held('KeyS','ArrowDown'),turn=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'));
 if(lockBoost&&nitro>.22)lockBoost=false;
 const boost=held('ShiftLeft','ShiftRight')&&!lockBoost&&nitro>0&&!brake;
 nitro=clamp(nitro+dt*(boost?-.23:.052),0,1);if(nitro===0)lockBoost=true;
 const drifting=held('Space')&&speed>9,oldSpeed=speed;
 const drive=(gas||boost)?10.4*(1-.54*speed/75):0;
 speed=clamp(speed+(drive+(boost?11:0)-(brake?18:0)-(drifting?2.9:0)-.85-.00125*speed*speed)*dt,0,boost?78:Math.max(61,speed));
 steer=damp(steer,turn,6,dt);
 const targetSide=steer*Math.min(speed*.78,drifting?16:11);
 lateral=damp(lateral,targetSide,drifting?1.65:5.5,dt);
 x+=lateral*dt;
 if(Math.abs(x)>6.92){x=clamp(x,-6.92,6.92);speed=Math.max(0,speed-7*dt);lateral=0}
 yaw=damp(yaw,-steer*Math.min(speed/25,1)*(drifting?.37:.11),5,dt);
 distance=Math.min(finish,distance+(speed+oldSpeed)*.5*dt);
 player.g.position.x=x;player.g.rotation.set(brake&&speed>1?-.016:0,yaw,-steer*Math.min(speed/40,1)*.036);
 if(braking!==brake){braking=brake;player.tail.color.setHex(brake?0xffa89f:0xff3941)}
 player.wheels.forEach(w=>{w.roll.rotation.x-=speed*dt/.34;if(w.front)w.pivot.rotation.y=-steer*.32});
 cooldown=Math.max(0,cooldown-dt);
 for(const t of traffic){
 const before=t.meters-(distance-(speed+oldSpeed)*.5*dt);
 let target=t.cruise;
 for(const other of traffic){const gap=other.meters-t.meters;if(other!==t&&other.lane===t.lane&&gap>0&&gap<20)target=Math.min(target,Math.max(0,other.velocity+(gap-11)*.7))}
 t.velocity=damp(t.velocity,target,2,dt);t.meters+=t.velocity*dt;const gap=t.meters-distance;
 if(Math.abs(gap)<3.98&&Math.abs(x-lanes[t.lane])<1.86&&!cooldown){
 mode='crash';clearInput();speed=0;hud(0);$('title').textContent='Wrecked.';$('summary').textContent='Traffic collision · '+$('distance').textContent+' · '+$('score').textContent+' points';layout();break;
 }
 if(!t.scored&&before>=-4&&gap< -4){t.scored=true;passes++;points+=100;message('Clean pass · +100')}
 if(gap< -25||gap>340){
 let spawn=distance+165+rnd()*75,lane=Math.floor(rnd()*4);
 while(traffic.some(o=>o!==t&&o.lane===lane&&Math.abs(o.meters-spawn)<16))spawn+=19;
 t.meters=spawn;t.lane=lane;t.scored=false;
 }
 }
 if(mode!=='race')return;
 updateTrafficPositions();scenery();
 const shifts=[0,12,22,33,44,56],gear=1+shifts.slice(1).filter(v=>speed>=v).length;
 const revs=1100+clamp((speed-shifts[gear-1])/((shifts[gear]||79)-shifts[gear-1]),0,1)*5100+(gear>1?900:0);
 soundUpdate(revs,gas||boost,drifting?Math.min(1,Math.abs(lateral)/7):0);hud(speed>.25?gear:0);
 if(messageTime>0&&(messageTime-=dt)<=0)$('notice').textContent='';
 if(distance>=finish){
  clearInput();$('notice').textContent='';
  if(currentLevel<levelDistances.length-1){
   mode='levelclear';$('title').textContent=`Level ${currentLevel+1} complete!`;
   $('summary').textContent=`${finish} m cleared · ${passes} clean passes · ${$('score').textContent} points`;
  }else{
   mode='finish';$('title').textContent='All 3 levels finished!';
   $('summary').textContent=`1.5 km · ${elapsed.toFixed(1)} s · ${passes} clean passes · ${$('score').textContent} points`;
  }
  layout();
 }
}
const aim=new THREE.Vector3(),eye=new THREE.Vector3(),target=new THREE.Vector3();
function cameraPose(dt,snap=false){
 if(mode==='intro'){
 const small=innerWidth<=650;eye.set(x+(small?4.6:4.1),small?2.8:1.9,small?6.4:4.8);target.set(x-(small?.1:1.65),small?-.05:.8,0);
 }else if(hood){
 eye.set(x-.52*Math.sin(yaw),1.17,-.52*Math.cos(yaw));target.set(x-17*Math.sin(yaw),.91,-25);
 }else{
 eye.set(x*.86,2.85+speed*.006,5.9+speed*.009);target.set(x*.95,.74,-8.2);
 }
 const a=snap?1:1-Math.exp(-dt*(hood?26:9));camera.position.lerp(eye,a);aim.lerp(target,a);camera.lookAt(aim);
 const fov=mode==='intro'?48:(hood?69:60)+speed*.11;
 if(Math.abs(fov-camera.fov)>.02){camera.fov=damp(camera.fov,fov,8,snap?1:dt);camera.updateProjectionMatrix()}
}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();cameraPose(1,true)}
reset();layout();resize();window.addEventListener('resize',resize);
let previous=performance.now(),bank=0;
function frame(now){
 const dt=Math.min(.1,Math.max(0,(now-previous)/1000));previous=now;
 if(mode==='race'){
 bank+=dt;while(bank>=1/90&&mode==='race'){step(1/90);bank-=1/90}
 cameraPose(dt);
 }else bank=0;
 renderer.render(world,camera);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();

