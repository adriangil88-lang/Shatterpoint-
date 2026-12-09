// Galería de miniaturas: visor 3D de cada modelo con la calidad gráfica activa, para comprobar su renderizado.
import {THREE,detectQuality,attachModel,MINI,setMiniScale,ANISO} from './scene.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {T} from './i18n.js';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let open_=false;
export async function openGallery(DATA){
  if(open_)return;open_=true;
  const Q=detectQuality();
  const names=Object.keys(DATA).filter(n=>DATA[n]&&DATA[n].glb&&DATA[n].glb.length).sort((a,b)=>a.localeCompare(b));
  const ov=document.createElement('div');ov.id='gal';
  ov.style.cssText='position:fixed;inset:0;z-index:60;background:#0b0d12;color:var(--tx);display:flex;flex-direction:column;font:14px system-ui,sans-serif';
  ov.innerHTML=`<div style="display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid var(--bd);flex-wrap:wrap">
<b style="color:var(--ac)">${esc(T('Galería de miniaturas'))}</b><span id="gN" style="color:var(--mu)">${names.length}</span>
<input id="gQ" placeholder="${esc(T('Buscar'))}…" style="flex:1;min-width:120px;padding:6px;border-radius:8px;border:1px solid var(--bd);background:#151a24;color:var(--tx)">
<button id="gX" style="padding:6px 12px">✕</button></div>
<div style="flex:1;display:flex;min-height:0;flex-wrap:wrap">
<div id="gL" style="width:240px;max-width:100%;overflow:auto;border-right:1px solid var(--bd);flex:0 0 auto;max-height:100%"></div>
<div style="flex:1;position:relative;min-width:220px;min-height:260px"><canvas id="gC" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas>
<div id="gI" style="position:absolute;left:8px;top:8px;background:#151a24ee;border:1px solid var(--bd);border-radius:8px;padding:6px 8px;font-size:12px;line-height:1.4;max-width:70%"></div>
<div id="gT" style="position:absolute;left:8px;bottom:8px;display:flex;gap:6px;flex-wrap:wrap"></div></div></div>`;
  document.body.appendChild(ov);
  const $=s=>ov.querySelector(s);
  const cv=$('#gC');
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:Q.aa,powerPreference:'high-performance'});
  R.setPixelRatio(Q.pr);R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
  R.shadowMap.enabled=Q.shadow>0;R.shadowMap.type=Q.soft?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
  const sc=new THREE.Scene();sc.background=new THREE.Color(0x141a26);
  if(Q.env){const pm=new THREE.PMREMGenerator(R);sc.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;sc.environmentIntensity=0.55;pm.dispose();}
  sc.add(new THREE.HemisphereLight(0xbfd2ff,0x202636,0.9));
  const sun=new THREE.DirectionalLight(0xfff1d8,2.2);sun.position.set(3,6,4);sun.castShadow=Q.shadow>0;
  if(Q.shadow){sun.shadow.mapSize.set(Math.min(Q.shadow,2048),Math.min(Q.shadow,2048));const c=sun.shadow.camera;c.left=-3;c.right=3;c.top=3;c.bottom=-3;c.near=.5;c.far=20;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.02;}
  sc.add(sun);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(4,64),new THREE.MeshStandardMaterial({color:0x1b2233,roughness:.85}));floor.rotation.x=-Math.PI/2;floor.position.y=-0.001;floor.receiveShadow=true;sc.add(floor);
  const grid=new THREE.GridHelper(8,8*1,0x3a4660,0x252d3e);grid.position.y=0.001;sc.add(grid);
  const cam=new THREE.PerspectiveCamera(40,1,0.05,60);cam.position.set(0,2.2,4);
  const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.target.set(0,1,0);ctl.minDistance=.6;ctl.maxDistance=14;ctl.maxPolarAngle=Math.PI*0.495;
  const resize=()=>{const r=cv.getBoundingClientRect();R.setSize(r.width,r.height,false);cam.aspect=r.width/Math.max(1,r.height);cam.updateProjectionMatrix();};
  addEventListener('resize',resize);
  let cur=null,wire=false,spin=true,grp=null,variant=0,tload=0,raf=0,alive=true;
  const list=$('#gL');
  const draw=f=>{list.innerHTML=names.filter(n=>n.toLowerCase().includes(f)).map(n=>`<div class="gi" data-n="${esc(n)}" style="padding:7px 10px;border-bottom:1px solid #1d2433;cursor:pointer">${esc(n)}</div>`).join('');
    list.querySelectorAll('.gi').forEach(e=>e.onclick=()=>show(e.dataset.n,0));};
  draw('');$('#gQ').oninput=e=>draw(e.target.value.toLowerCase());
  const mkBtn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='padding:6px 10px';b.onclick=fn;$('#gT').appendChild(b);return b;};
  const bW=mkBtn('▦ '+T('Malla'),()=>{wire=!wire;applyWire();}),bS=mkBtn('⟳ '+T('Girar'),()=>{spin=!spin;bS.style.opacity=spin?1:.5;});
  const bP=mkBtn('◀',()=>step(-1)),bN=mkBtn('▶',()=>step(1)),bV=mkBtn('1/1',()=>{if(!cur)return;variant=(variant+1)%DATA[cur].glb.length;show(cur,variant);});
  const step=d=>{const f=$('#gQ').value.toLowerCase();const l=names.filter(n=>n.toLowerCase().includes(f));if(!l.length)return;const i=(l.indexOf(cur)+d+l.length)%l.length;show(l[i],0);};
  function applyWire(){if(!grp)return;grp.traverse(o=>{if(o.isMesh&&o.material)o.material.wireframe=wire;});}
  async function show(n,k){
    cur=n;variant=k;const my=++tload;
    list.querySelectorAll('.gi').forEach(e=>e.style.background=e.dataset.n===n?'#243049':'');
    const sel=list.querySelector('.gi[data-n="'+CSS.escape(n)+'"]');if(sel)sel.scrollIntoView({block:'nearest'});
    if(grp){sc.remove(grp);grp.traverse(o=>{if(o.geometry)o.geometry.dispose();});grp=null;}
    const d=DATA[n];bV.textContent=(k+1)+'/'+d.glb.length;
    $('#gI').textContent=n+' — '+T('cargando')+'…';
    const g=new THREE.Group();g.userData={ch:{id:'gal'},st:null,sp:new THREE.Object3D()};
    const t0=performance.now();
    await attachModel(g,d.glb,k,Q);
    if(my!==tload||!alive)return;
    setMiniScale(g,1);
    const m=g.userData.model;if(!m){$('#gI').textContent=n+' — '+T('sin modelo 3D');return;}
    // la peana de la miniatura va a y=PL; el visor la apoya en el suelo
    g.position.y=-m.position.y;
    sc.add(g);grp=g;applyWire();
    let tri=0,mesh=0,maxTex=0;const tex=new Set();
    g.traverse(o=>{if(o.isMesh){mesh++;const gm=o.geometry;tri+=(gm.index?gm.index.count:gm.attributes.position.count)/3;
      if(o.material)for(const kk of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){const t=o.material[kk];if(t&&t.image){tex.add(t);maxTex=Math.max(maxTex,t.image.width||0,t.image.height||0);}}}});
    const bb=new THREE.Box3().setFromObject(g),sz=bb.getSize(new THREE.Vector3()),ct=bb.getCenter(new THREE.Vector3());
    ctl.target.set(0,ct.y,0);const dist=Math.max(sz.y,sz.x,sz.z)*2.1+.6;cam.position.set(dist*.55,ct.y+dist*.2,dist*.85);ctl.update();
    $('#gI').innerHTML=`<b>${esc(n)}</b> · ${T('modelo')} ${k+1}/${d.glb.length}<br>${T('Peana')}: ${DATA[n].base||40} mm · ${Math.round(tri).toLocaleString()} ${T('triángulos')} · ${mesh} ${T('mallas')} · ${tex.size} ${T('texturas')} (${T('máx.')} ${maxTex}px)<br>${T('Altura')}: ${(sz.y/0.254*25.4).toFixed(0)} mm · ${T('carga')} ${Math.round(performance.now()-t0)} ms<br><span style="color:var(--mu)">${T('Calidad')}: ${esc(Q.lvl||'')} · px×${R.getPixelRatio().toFixed(1)} · ${T('sombras')} ${Q.shadow||0} · ${T('anisotropía')} ×${ANISO} · ${Q.hq?'HQ':'std'} · ${esc(String(d.glb[k]).split('/').pop())}</span>`;
    // peana reglamentaria (40/50 mm, SWP_BASE_SIZES) bajo la miniatura, igual que en la partida; el modelo apoya sobre su plinto de 4 mm
    {const bm=DATA[n].base||40,r=bm/200,PLn=0.04;const disc=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.03,PLn,64),new THREE.MeshStandardMaterial({color:0x2f6fb5,roughness:.5,metalness:.3}));disc.position.y=m.position.y-PLn/2;g.add(disc);g.userData.disc=disc;}
  }
  const loop=()=>{if(!alive)return;raf=requestAnimationFrame(loop);if(spin&&grp)grp.rotation.y+=0.006;ctl.update();R.render(sc,cam);};
  const close=()=>{alive=false;cancelAnimationFrame(raf);removeEventListener('resize',resize);ctl.dispose();if(grp)grp.traverse(o=>{if(o.geometry)o.geometry.dispose();});R.dispose();ov.remove();open_=false;};
  $('#gX').onclick=close;
  addEventListener('keydown',function k(e){if(!alive){removeEventListener('keydown',k);return;}if(e.key==='Escape')close();else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1);});
  resize();loop();if(names.length)show(names[0],0);
}
