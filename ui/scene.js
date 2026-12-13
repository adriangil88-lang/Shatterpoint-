import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
// Calidad autodetectada: móvil / iPad (tablet) / PC. Parámetros de render por nivel.
export function detectQuality(){
  const ua=navigator.userAgent,touch=navigator.maxTouchPoints>1;
  const ipad=/iPad/.test(ua)||(navigator.platform==='MacIntel'&&touch);
  const phone=/iPhone|Android.*Mobile/.test(ua)||(touch&&Math.min(screen.width,screen.height)<500);
  let pref='auto';try{pref=new URLSearchParams(location.search).get('q')||JSON.parse(localStorage.getItem('sp_settings')||'{}').gfx||'auto';}catch(e){}
  const dpr=devicePixelRatio||1;
  // Perfiles. «ultra» = MÁXIMA calidad: supersampling (≥2×), sombras 4096 suaves (PCFSoft), entorno PBR (reflejos), anisotropía máxima,
  // geometría y texturas originales (assets_hq/ si existe) y malla de peana fina. Es el nivel por defecto en todos los dispositivos.
  const P={low:{pr:Math.min(dpr,2),shadow:0,aa:false,tex:384,seg:20,env:false,hq:false},
    mid:{pr:Math.min(dpr,2.5),shadow:1024,aa:true,tex:1024,seg:28,env:false,hq:false},
    high:{pr:Math.min(dpr,3),shadow:2048,aa:true,tex:1024,seg:40,env:true,hq:false},
    ultra:{pr:Math.min(Math.max(dpr,2),3),shadow:4096,aa:true,tex:4096,seg:96,env:true,hq:true,soft:true}};
  const auto='ultra';const lvl=P[pref]?pref:auto;
  const hqOk=P[lvl].hq&&!phone&&!ipad||/[?&]hq=1/.test(location.search);return{...P[lvl],hq:hqOk,lvl,phone,ipad};
}
export let ANISO=1;
const S=0.01; // 1 unidad de escena = 100 mm
export const toScene=(x,y,z=0)=>new THREE.Vector3((x-450)*S,z*S,(y-450)*S);
export function createScene(canvas,Q,onPick){
  const R=new THREE.WebGLRenderer({canvas,antialias:Q.aa,powerPreference:'high-performance'});
  R.setPixelRatio(Q.pr);R.shadowMap.enabled=Q.shadow>0;R.shadowMap.type=Q.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;ANISO=R.capabilities.getMaxAnisotropy();R.toneMappingExposure=1.05;R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;
  const sc=new THREE.Scene();sc.background=new THREE.Color(0x0b0d12);sc.fog=new THREE.Fog(0x0b0d12,16,34);
  const cam=new THREE.PerspectiveCamera(45,1,0.1,80);cam.position.set(0,9.6,7.4);
  const ctl=new OrbitControls(cam,canvas);ctl.enableDamping=true;ctl.dampingFactor=.12;ctl.maxPolarAngle=Math.PI*0.47;ctl.minDistance=1.5;ctl.maxDistance=20;ctl.target.set(0,0,1.1);ctl.screenSpacePanning=false;
  ctl.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
  sc.add(new THREE.HemisphereLight(0xbfd2ff,0x202636,0.9));
  const sun=new THREE.DirectionalLight(0xfff1d8,2.2);sun.position.set(6,12,5);sc.add(sun);
  if(Q.shadow){sun.castShadow=true;sun.shadow.mapSize.set(Q.shadow,Q.shadow);const c=sun.shadow.camera;c.left=-7;c.right=7;c.top=7;c.bottom=-7;c.near=1;c.far=30;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.02;if(Q.soft)sun.shadow.radius=2;}
  if(Q.env){const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;sc.environmentIntensity=0.55;pm.dispose();}
  // Tablero 900x900 mm con cuadrícula de alcances (cada 25.4 mm ≈ 1 alcance)
  const cv=document.createElement('canvas');cv.width=cv.height=1024;const g=cv.getContext('2d');
  const gr=g.createLinearGradient(0,0,1024,1024);gr.addColorStop(0,'#1b2233');gr.addColorStop(1,'#10151f');g.fillStyle=gr;g.fillRect(0,0,1024,1024);
  g.strokeStyle='#ffffff10';g.lineWidth=1;for(let i=0;i<=36;i++){const p=i*1024/36;g.beginPath();g.moveTo(p,0);g.lineTo(p,1024);g.moveTo(0,p);g.lineTo(1024,p);g.stroke();}
  g.strokeStyle='#e8b84a55';g.lineWidth=4;g.strokeRect(2,2,1020,1020);
  const bt=new THREE.CanvasTexture(cv);bt.colorSpace=THREE.SRGBColorSpace;bt.anisotropy=R.capabilities.getMaxAnisotropy();
  const board=new THREE.Mesh(new THREE.BoxGeometry(9,0.2,9),new THREE.MeshStandardMaterial({map:bt,roughness:.85,metalness:.05}));board.position.y=-0.1;board.receiveShadow=true;sc.add(board);
  const world=new THREE.Group();sc.add(world);
  function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
  addEventListener('resize',resize);resize();
  // picking: toque sin arrastre
  const ray=new THREE.Raycaster(),ptr=new THREE.Vector2();let down=null;
  canvas.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()};});
  canvas.addEventListener('pointerup',e=>{if(!down)return;const d=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(d>8)return;
    ptr.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);ray.setFromCamera(ptr,cam);onPick(ray,e);});
  
  // Enfoque suave de cámara (respeta prefers-reduced-motion)
  function focus(x,y){const to=toScene(x,y);const off=cam.position.clone().sub(ctl.target);const f0=ctl.target.clone(),c0=cam.position.clone(),c1=to.clone().add(off);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){ctl.target.copy(to);cam.position.copy(c1);return;}
    const t0=performance.now();const step=()=>{const k=Math.min(1,(performance.now()-t0)/450),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;ctl.target.lerpVectors(f0,to,e);cam.position.lerpVectors(c0,c1,e);if(k<1)requestAnimationFrame(step);};step();}
  return{R,sc,cam,ctl,world,board,Q,focus};
}
// Pieza: peana + standee con recorte derecho de la carta (personaje) + etiqueta de daño
const texCache=new Map();
export function loadTex(url){if(texCache.has(url))return texCache.get(url);const t=new THREE.TextureLoader().load(url);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;texCache.set(url,t);return t;}
// Escala física: 1 unidad de escena = 100 mm. Peana = diámetro real (40 mm; 50 mm B1/B2/Grievous/Ewoks/Wrecker). Plinto 4 mm.
const PL=0.04,STD_H=0.46;   // miniatura de escala 40 mm ≈ 46 mm de alto
export const MINI={k:1};     // factor VISUAL de ampliación de la miniatura (la peana, el alcance y la física NO cambian)
export function setMiniScale(grp,k){const u=grp.userData;if(u.model)u.model.scale.setScalar(k);if(u.st){u.st.scale.setScalar(k);u.st.position.y=PL+STD_H*k/2;}u.sp.position.y=PL+STD_H*k*1.25+0.1;}
export function makePiece(ch,color,imgUrl,Q){
  const grp=new THREE.Group();const r=ch.r*S;
  const base=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.03,PL,Q.seg),new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.3}));base.position.y=PL/2;base.castShadow=true;base.receiveShadow=true;base.userData.charId=ch.id;grp.add(base);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.02,0.02,8,Q.seg),new THREE.MeshBasicMaterial({color:0xffffff}));ring.rotation.x=Math.PI/2;ring.position.y=PL+0.005;ring.visible=false;grp.add(ring);
  let st=null;
  if(imgUrl){const t=new THREE.TextureLoader().load(imgUrl);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;t.repeat.set(0.36,1);t.offset.set(0.64,0); // columna derecha de la carta (personaje)
    const h=STD_H,w=h*0.36*1.45;st=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.7,side:THREE.DoubleSide,alphaTest:.02}));st.position.y=PL+h/2;st.castShadow=Q.shadow>0;st.userData.charId=ch.id;st.userData.standee=true;grp.add(st);}
  const lab=document.createElement('canvas');lab.width=128;lab.height=64;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(lab),transparent:true,depthTest:false}));sp.scale.set(0.62,0.31,1);sp.position.y=PL+STD_H*1.25+0.1;sp.renderOrder=10;grp.add(sp);
  grp.userData={ch,base,ring,st,sp,lab};return grp;
}
export function setLabel(grp,text,color='#fff'){const c=grp.userData.lab,g=c.getContext('2d');g.clearRect(0,0,128,64);g.fillStyle='#000a';g.roundRect(4,8,120,48,10);g.fill();g.fillStyle=color;g.font='bold 30px system-ui';g.textAlign='center';g.fillText(text,64,43);grp.userData.sp.material.map.needsUpdate=true;}
export function billboard(grp,cam){const st=grp.userData.st;if(st)st.rotation.y=Math.atan2(cam.position.x-grp.position.x,cam.position.z-grp.position.z);}
export {THREE,S};

// Modelos 3D reales del mod (GLB exportados de los assetbundles). Cada GLB puede contener varias minis: el personaje k usa el nodo k.
const gl=new GLTFLoader(),glCache=new Map();
let GM={};const gmP=fetch('data/glb_urls.json').then(r=>r.ok?r.json():{}).then(j=>{GM=j}).catch(()=>{});
let HQ=false,HQP=Promise.resolve(false);export function setHQ(v){HQ=!!v;if(HQ)HQP=fetch('assets_hq/.ok',{method:'HEAD'}).then(r=>r.ok).catch(()=>false);}
let HQTP=null;const hqTiles=()=>HQTP||(HQTP=fetch('assets_hq/tiles.json').then(r=>r.json()).catch(()=>({})));
const fixTex=sc=>{sc.traverse(o=>{if(o.isMesh&&o.material){for(const k of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){const t=o.material[k];if(t){t.anisotropy=ANISO;t.needsUpdate=true;}}}});return sc;};
function loadGLB(url){if(!glCache.has(url))glCache.set(url,gmP.then(()=>new Promise((res,rej)=>{
  const ok=g=>res(fixTex(g.scene));const std=()=>{const u=GM[url.replace(/^assets\//,'')];if(u)gl.load(u,ok,undefined,()=>gl.load(url,ok,undefined,rej));else gl.load(url,ok,undefined,rej);};
  const rel=url.replace(/^assets\//,'');if(HQ&&GM['hq/'+rel]){gl.load(GM['hq/'+rel],g=>res(fixTex(g.scene)),undefined,std);return;}
  HQP.then(ok=>{if(HQ&&ok&&/^assets\//.test(url))gl.load(url.replace(/^assets\//,'assets_hq/'),g=>res(fixTex(g.scene)),undefined,std);else std();});})));return glCache.get(url);}
export async function attachModel(grp,urls,k,Q){
  try{const url=urls[k%urls.length];const root=await loadGLB(url);
    const node=root.clone(true);const sc=0.254;   // 1 u de TTS = 1 pulgada = 25,4 mm = 0,254 u de escena (escala física exacta; la peana del modelo mide 1,575 u = 40 mm o 1,969 u = 50 mm)
    node.scale.multiplyScalar(sc);node.updateMatrixWorld(true);
    const b0=new THREE.Box3().setFromObject(node);const bx=new THREE.Box3();node.traverse(o=>{if(o.isMesh&&/^default/i.test(o.name))bx.expandByObject(o);});const ref=bx.isEmpty()?b0:bx;const lo=ref.min.y+0.02;const bb=new THREE.Box3();const v=new THREE.Vector3();
    node.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.y<=lo)bb.expandByPoint(v);}}});
    const c=bb.isEmpty()?ref.getCenter(new THREE.Vector3()):bb.getCenter(new THREE.Vector3());   // centro de la PEANA del modelo (no de armas/efectos que sobresalgan)
    const holder=new THREE.Group();holder.add(node);node.position.x-=c.x;node.position.z-=c.z;node.position.y-=ref.min.y;holder.position.y=PL;
    node.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.userData.charId=grp.userData.ch.id;if(o.material){const mt=o.material;mt.side=THREE.DoubleSide;mt.metalness=0.05;mt.roughness=Math.max(mt.roughness||0.8,0.6);if(mt.color)mt.color.setScalar(1);}}});
    grp.add(holder);grp.userData.model=holder;const st=grp.userData.st;if(st){st.visible=false;}setMiniScale(grp,MINI.k);
  }catch(e){console.warn('GLB',e);}
}
// Mapa del mod: piezas reales (OBJ+textura / assetbundle) y tiles (tapete y marcas) con la transformación de TTS.
// Convención: Unity (izq.) -> escena (der.) con x invertida; los GLB ya vienen espejados en X y con el orden de caras invertido.
export async function addMapRender(world,list,Q){
  const grp=new THREE.Group();world.add(grp);const D=Math.PI/180;let k=0;
  await Promise.all(list.map(async(r,i)=>{try{
    const w=new THREE.Group();w.rotation.set(r.rx*D,-r.ry*D,-r.rz*D,'YXZ');w.position.copy(toScene(r.x,r.y,0));w.position.y=r.h*S;
    if(r.asset[0]==='T'){
      const geo=new THREE.PlaneGeometry(2*r.sx*0.254,2*r.sz*0.254);geo.rotateX(-Math.PI/2);geo.rotateY(Math.PI);
      const png=r.ext==='png';const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:loadTex(`assets/maps/${r.asset}.${r.ext||'jpg'}`),roughness:1,metalness:0,transparent:png,alphaTest:png?0.02:0,polygonOffset:true,polygonOffsetFactor:-1-i*0.01,polygonOffsetUnits:-1}));
      m.position.y=0.002+i*0.0002;m.receiveShadow=true;w.add(m);
      HQP.then(async ok=>{if(!(HQ&&ok))return;const man=await hqTiles();const e=man[r.asset];if(!e)return;new THREE.TextureLoader().load(`assets_hq/maps/${r.asset}.${e}`,t=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANISO;m.material.map=t;m.material.needsUpdate=true;});});
    }else{
      const root=await loadGLB(`assets/maps/${r.asset}.glb`);const n=root.clone(true);n.scale.set(r.sx*0.254,r.sy*0.254,r.sz*0.254);
      n.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.receiveShadow=true;if(o.material){o.material=o.material.clone();o.material.side=THREE.DoubleSide;o.material.metalness=0.05;o.material.roughness=Math.max(o.material.roughness||0.8,0.7);}}});
      w.add(n);
    }
    grp.add(w);k++;
  }catch(e){console.warn('mapa',r.asset,e);}}));
  return grp;}
export function addPoly(world,t,Q){ // parte de terreno poligonal de los mapas del mod: prisma con su altura real
  const sh=new THREE.Shape();t.pts.forEach((q,i)=>{const v=toScene(q.x,q.y);if(i)sh.lineTo(v.x,-v.z);else sh.moveTo(v.x,-v.z);});
  const h=Math.max(0.03,t.top*S);const geo=new THREE.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const col=t.impassable?(t.obstructed?0x6b6f78:0x7d7a6a):0x8a8f62;
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col,roughness:.85,metalness:.05,transparent:!t.obstructed,opacity:t.obstructed?1:.78}));
  m.castShadow=Q.shadow>0;m.receiveShadow=true;world.add(m);return m;}
export async function addTerrain(world,item,Q){ // item: {url,x,y,rot,scale,h}
  try{const root=await loadGLB(item.url);const n=root.clone(true);n.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(n);const sz=box.getSize(new THREE.Vector3());const sc=(item.h||0.8)/Math.max(sz.y,1e-6);
    n.scale.multiplyScalar(sc);n.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(n);const c=b2.getCenter(new THREE.Vector3());n.position.set(-c.x,-b2.min.y,-c.z);
    const g=new THREE.Group();g.add(n);g.position.copy(toScene(item.x,item.y));g.rotation.y=item.rot||0;n.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.receiveShadow=true;if(o.material){o.material.metalness=0.05;o.material.roughness=Math.max(o.material.roughness||0.8,0.7);o.material.side=THREE.DoubleSide;if(o.material.color)o.material.color.setScalar(1);}}});world.add(g);}catch(e){console.warn('terreno',e);}
}
