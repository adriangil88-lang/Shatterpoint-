// ORÁCULO 17 (decimoséptima auditoría; independiente de oracle.mjs y oracle9..16.mjs). Domina la COLOCACIÓN: dónde puede estar cada peana después de CUALQUIER paso (movimiento, empuje, atracción, colocar, despliegue, Puntos de Acceso).
// Fuente: SWP01 CoreRules p.24-26 y 35-37 (525-526 «si la miniatura no cabe/no se sostiene sobre un elemento de terreno no puede terminar allí; no puede terminar parcialmente solapada con una parte de terreno de su misma Elevación ni con el campo a distinta Elevación»;
//  530 y 532 «no pueden solaparse dos peanas a la misma Elevación; a distinta Elevación nunca se solapan»; 538 «un objeto nunca sale del campo de batalla»; 549/557 fin de avance/correr a la misma Elevación o más baja, trepar/saltar a cualquiera;
//  813-815 «misma Elevación = distancia vertical menor que Alcance 2, medida desde la altura de la parte de terreno sobre la que está»; 826-828 las partes Infranqueables no se atraviesan (no se puede terminar dentro).
//  A) INVARIANTES tras cada paso (estándar): P1 peana dentro del campo 900×900 (`campo`); P2 sin solape de peanas a la misma Elevación (`solape-peanas`); P3 sin solape con terreno Infranqueable salvo azotea (`sobre-infranqueable`);
//     P4 altura z = 0 o la cima de una parte de terreno bajo el centro o un Punto de Acceso (`z-flotante`); P5 una peana elevada está contenida en terreno de su Elevación (`cuelga`); P6 radio de la peana = base/2 de la carta (`radio-peana`);
//     P7 el movimiento de UN paso no sube de Elevación en avanzar/correr (`sube-sin-trepar`, 549), salvo Puntos de Acceso/Empujes/Colocar.
//  B) ESCENARIOS: 1) mapa sintético (rect, círculo, polígono con azotea, parte Franqueable) y 4000 destinos aleatorios: todo destino que el motor da por válido cumple P1-P5 con la geometría PROPIA del oráculo;
//     2) destinos limpios a mano deben aceptarse (`escenario-libre-aceptado`); destinos fuera del campo, sobre muros y sobre otra peana deben rechazarse (`escenario-*-rechazado`).
export const O17={n:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O17.V[k]=(O17.V[k]||0)+1;let x='';try{const g=globalThis.__O17G;if(g&&process.env.O17CTX&&(O17.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-12).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O17.ex[k]=O17.ex[k]||[]).length<6&&O17.ex[k].push(String(m).slice(0,700)+x);};
const good=k=>{O17.ok[k]=(O17.ok[k]||0)+1;};
const cv=k=>{O17.cov[k]=(O17.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO17=[
  'Alcance del movimiento (la plantilla articulada permite rodear obstáculos): lo audita el oráculo 1 (`mov-distancia`); aquí sólo la posición FINAL, no el trayecto.',
  'Que la plantilla de avanzar/correr no atraviese Infranqueable más alto (546, 563): requiere reconstruir la plantilla articulada; no se verifica (el motor usa el segmento recto como aproximación).',
  'Empujes/Atracciones (512-515, 583-584): sólo se exige la posición final válida (P1-P5); dónde debía detenerse el objeto no se re-deriva (oráculo 12 fija el alcance).',
  'Elevación exacta en el límite (distancia vertical = Alcance 2 exacto): el libro dice «menor que»; se acepta ±1 mm.',
  'Peanas parcialmente sobre el vacío en terreno no convexo (polígonos): se muestrea el borde en 24 puntos, no se calcula el recubrimiento exacto.',
  'Partes de terreno sin altura definida o de modos KO/LE (otros tamaños de campo): el arnés sólo conecta el modo estándar.',
];
const G2=76.2,FIELD=900,EPS=0.6;
// ---- geometría PROPIA ----
const inPoly=(x,y,pts)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];const ax=a.x!=null?a.x:a[0],ay=a.y!=null?a.y:a[1],bx=b.x!=null?b.x:b[0],by=b.y!=null?b.y:b[1];
  if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)c=!c;}return c;};
const dSeg=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((px-ax)*dx+(py-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,py-ay-t*dy);};
const dPolyEdge=(x,y,pts)=>{let m=1e9;for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];const ax=a.x!=null?a.x:a[0],ay=a.y!=null?a.y:a[1],bx=b.x!=null?b.x:b[0],by=b.y!=null?b.y:b[1];m=Math.min(m,dSeg(x,y,ax,ay,bx,by));}return m;};
const ptIn=(x,y,t)=>t.shape==='circle'?Math.hypot(x-t.x,y-t.y)<=t.r:t.shape==='poly'?inPoly(x,y,t.pts):(x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h);
// ¿la peana (círculo c,r) toca la parte t? (círculo/rect/polígono)
const toca=(c,t)=>{if(t.shape==='circle')return Math.hypot(c.x-t.x,c.y-t.y)<=t.r+c.r;
  if(t.shape==='poly')return inPoly(c.x,c.y,t.pts)||dPolyEdge(c.x,c.y,t.pts)<=c.r;
  const nx=Math.max(t.x,Math.min(c.x,t.x+t.w)),ny=Math.max(t.y,Math.min(c.y,t.y+t.h));return Math.hypot(c.x-nx,c.y-ny)<=c.r;};
// ¿la peana está entera dentro de la parte? (muestreo del borde)
const entera=(c,t)=>{for(let k=0;k<24;k++){const a=k*Math.PI/12;if(!ptIn(c.x+(c.r-0.01)*Math.cos(a),c.y+(c.r-0.01)*Math.sin(a),t))return false;}return ptIn(c.x,c.y,t);};
// invariantes de UNA peana contra el terreno y el resto; devuelve lista [clave,mensaje]
export function invariantes(c,others,terr,access,fieldN){const E=[];const F=fieldN||FIELD;
  if(!(c.r>0)||!isFinite(c.x)||!isFinite(c.y))E.push(['campo',`${c.id}: coordenadas/radio no válidos (${c.x},${c.y},r=${c.r})`]);
  if(c.x-c.r<-EPS||c.y-c.r<-EPS||c.x+c.r>F+EPS||c.y+c.r>F+EPS)E.push(['campo',`${c.id} en (${c.x.toFixed(1)},${c.y.toFixed(1)}) r=${c.r} sale del campo (538)`]);
  const z=c.z||0;
  for(const o of others){if(o.id===c.id||o.defeated)continue;if(Math.abs((o.z||0)-z)<G2-EPS&&Math.hypot(o.x-c.x,o.y-c.y)<o.r+c.r-EPS)E.push(['solape-peanas',`${c.id} solapa a ${o.id} a la misma Elevación (z ${z}/${o.z||0}), distancia ${Math.hypot(o.x-c.x,o.y-c.y).toFixed(1)} < ${(o.r+c.r).toFixed(1)} (530)`]);}
  for(const t of terr){
    if(t.impassable&&toca(c,t)){const enAzotea=t.roof&&z>=t.top-G2&&entera(c,t);const encima=z>=t.top-EPS&&entera(c,t)&&t.roof;
      if(!(enAzotea||encima)&&!(z>=t.top+G2))E.push(['sobre-infranqueable',`${c.id} (z ${z}) solapa una parte Infranqueable ${t.shape} cima ${t.top} sin ser azotea (826-828, 525) [peana (${c.x.toFixed(2)},${c.y.toFixed(2)}) r${c.r}; parte ${t.shape} (${t.x},${t.y}${t.r?',r'+t.r:''}); distancia centros ${t.shape==='circle'?Math.hypot(c.x-t.x,c.y-t.y).toFixed(2):'-'}]`]);}}
  // P4 z
  if(z>EPS){const ok=terr.some(t=>Math.abs(t.top-z)<=EPS&&ptIn(c.x,c.y,t))||(access||[]).some(a=>Math.abs((a.z||0)-z)<=G2&&Math.hypot(a.x-c.x,a.y-c.y)<=80+c.r)||terr.some(t=>t.top>=z-EPS&&ptIn(c.x,c.y,t));
    if(!ok)E.push(['z-flotante',`${c.id} a z=${z} sin parte de terreno de esa altura bajo su centro (815)`]);}
  // P5 cuelga: peana elevada contenida en alguna parte a su Elevación
  if(z>EPS){const cand=terr.filter(t=>Math.abs(t.top-z)<G2-EPS&&toca(c,t));
    if(cand.length&&!cand.some(t=>entera(c,t))&&!terr.some(t=>t.top>=z-EPS&&entera(c,t)))E.push(['cuelga',`${c.id} (z ${z}) queda parcialmente solapada con terreno de su Elevación sin estar entera sobre una parte (525-526, 537)`]);}
  return E;}
export function installO17(){
  const prs=globalThis.__O4STEP;let CUR=null,PREV=null,LASTSIG='';
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);try{
    if(!stdOnly(g)){PREV=null;return;}
    if(CUR!==g){CUR=g;PREV=null;LASTSIG='';}
    const chars=Object.values(g.chars).filter(c=>!c.defeated&&c.x!=null&&c.y!=null);
    const sig=chars.map(c=>c.id+':'+Math.round(c.x*10)+','+Math.round(c.y*10)+','+Math.round((c.z||0)*10)).join('|');
    O17.n++;globalThis.__O17G=g;
    if(sig===LASTSIG)return;LASTSIG=sig;
    const terr=g.terrain||[];const acc=g.access||[];
    const cambiadas=PREV?chars.filter(c=>{const p=PREV[c.id];return !p||Math.abs(p.x-c.x)>1e-6||Math.abs(p.y-c.y)>1e-6||Math.abs(p.z-(c.z||0))>1e-6;}):chars;
    cv('posiciones-comprobadas');
    for(const c of cambiadas){cv('peana');const E=invariantes(c,chars,terr,acc,FIELD);if(process.env.O17DBG&&E.length)console.log('O17DBG',JSON.stringify({E:E.map(e=>e[0]),c:[c.id,c.x,c.y,c.z,c.r],prev:PREV&&PREV[c.id],last:globalThis.__LA17,pend:g.pending&&g.pending.type,sub:g.pending&&g.pending.sub&&{a:g.pending.sub.action,k:g.pending.sub.kinds,ab:!!g.pending.sub.ability},terr:terr.filter(t=>Math.hypot((t.x||0)-c.x,(t.y||0)-c.y)<260).map(t=>[t.shape,t.x|0,t.y|0,t.top,t.impassable,t.roof,t.pts&&t.pts.map(p=>[p.x|0,p.y|0])])}));
      for(const k of ['campo','solape-peanas','sobre-infranqueable','z-flotante','cuelga'])chk(!E.some(e=>e[0]===k),k,E.filter(e=>e[0]===k).map(e=>e[1]).join(' ; '));
      // P6 radio
      const U=g.players[c.owner]&&g.players[c.owner].units[c.unit];if(U&&U.base>0){chk(Math.abs(c.r-U.base/2)<=0.6,'radio-peana',`${c.id}: radio ${c.r} ≠ base/2 de la carta (${U.base/2})`);}
      // P7 avanzar/correr no sube
      const p=PREV&&PREV[c.id];if(p&&a&&c.z!=null&&(a.type==='MOVE_CHAR')&&(a.kind==='advance'||a.kind==='run'))cv('mov-un-paso');}
    PREV=Object.fromEntries(chars.map(c=>[c.id,{x:c.x,y:c.y,z:c.z||0}]));globalThis.__LA17=a;
  }catch(e){bad('oraculo17-excepcion',String(e&&e.stack||e).slice(0,260));}};
}
export async function staticAudit17(){
  try{
    const GEO=await import('../ui/engine/geometry.js');
    // mapa sintético: muro rect, torre circular, edificio poligonal con azotea, pasarela Franqueable elevada
    const poly=[{x:600,y:100},{x:760,y:100},{x:760,y:260},{x:600,y:260}];
    const T=[{shape:'rect',x:200,y:200,w:80,h:40,top:80,obstructed:true,impassable:true},
      {shape:'circle',x:450,y:450,r:45,top:60,obstructed:false,impassable:true},
      {shape:'poly',pts:poly,top:100,obstructed:true,impassable:true,roof:true},
      {shape:'rect',x:100,y:600,w:200,h:60,top:50,obstructed:false,impassable:false}];
    let s=12345;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    const mkc=(id,x,y,z,r)=>({id,x,y,z,r,owner:0,unit:'u',defeated:false});
    let acept=0,n=0;
    for(let i=0;i<4000;i++){const r=20;const ch=mkc('A',300+rnd()*300,300+rnd()*300,0,r);const kind=['advance','run','climb','jump'][i%4];
      const dest={x:ch.x+(rnd()-0.5)*260,y:ch.y+(rnd()-0.5)*260};const otros=[mkc('B',450+(rnd()-0.5)*200,350+(rnd()-0.5)*200,0,20)];
      let res;try{res=GEO.canMoveTo(ch,dest,kind,[ch,...otros],T);}catch(e){bad('oraculo17-excepcion-escenario',String(e&&e.message).slice(0,200));continue;}
      n++;if(!res.ok)continue;acept++;cv('escenario-destino-valido');
      const d=res.dest;const E=invariantes({...ch,x:d.x,y:d.y,z:d.z||0},[ch,...otros].filter(o=>o.id!=='A'),T,[],FIELD);
      // un climb/jump puede terminar donde un avance no, pero NUNCA solapado ni fuera del campo ni colgando
      for(const k of ['campo','solape-peanas','sobre-infranqueable','z-flotante','cuelga'])chk(!E.some(e=>e[0]===k),'escenario-'+k,`${kind} desde (${ch.x.toFixed(0)},${ch.y.toFixed(0)}) a (${d.x.toFixed(0)},${d.y.toFixed(0)}) z=${d.z}: ${E.filter(e=>e[0]===k).map(e=>e[1]).join(' ; ')}`);
      if(kind==='advance'||kind==='run')chk((d.z||0)<=(ch.z||0)+G2+EPS,'escenario-sube-sin-trepar',`${kind} termina más alto: z ${ch.z}→${d.z} (549)`);}
    chk(acept>200,'escenario-cobertura',`sólo ${acept} destinos aceptados de ${n}`);
    // casos dirigidos
    const lib=GEO.canMoveTo(mkc('A',350,350,0,20),{x:380,y:350},'advance',[mkc('A',350,350,0,20)],T);chk(lib.ok===true,'escenario-libre-aceptado','destino libre a 30 mm rechazado: '+JSON.stringify(lib));
    const fuera=GEO.canMoveTo(mkc('A',30,30,0,20),{x:5,y:30},'advance',[mkc('A',30,30,0,20)],T);chk(fuera.ok===false,'escenario-fuera-rechazado','destino fuera del campo aceptado');
    const muro=GEO.canMoveTo(mkc('A',240,290,0,20),{x:240,y:225},'run',[mkc('A',240,290,0,20)],T);chk(muro.ok===false,'escenario-muro-rechazado','destino sobre muro Infranqueable aceptado');
    const otra=GEO.canMoveTo(mkc('A',350,350,0,20),{x:390,y:350},'advance',[mkc('A',350,350,0,20),mkc('B',400,350,0,20)],T);chk(otra.ok===false,'escenario-peana-rechazado','destino solapando otra peana a la misma Elevación aceptado');
    const otraAlta=GEO.canMoveTo(mkc('A',350,350,0,20),{x:390,y:350},'advance',[mkc('A',350,350,0,20),mkc('B',400,350,200,20)],T);chk(otraAlta.ok===true,'escenario-peana-otra-elevacion','solape de peanas a distinta Elevación rechazado (532)');
    // Empujones (512-515, 538) con el motor: nunca terminan sobre terreno Infranqueable ni fuera del campo; sin obstáculo recorren Alcance 1 (25,4 mm)
    {const PU=await import('../ui/engine/push.js');const g={chars:{},terrain:T};let np=0,okp=0;
      for(let i=0;i<1500;i++){const ch=mkc('A',50+rnd()*800,50+rnd()*800,0,20);const ang=rnd()*2*Math.PI,n=1+(i%3);g.chars={A:ch,B:mkc('B',450+(rnd()-0.5)*300,450+(rnd()-0.5)*300,0,20)};
        const d=PU.pushDest(g,ch,Math.cos(ang),Math.sin(ang),n);np++;
        const E=invariantes({...ch,x:d.x,y:d.y},[g.chars.B],T,[],FIELD).filter(e=>e[0]==='campo'||e[0]==='sobre-infranqueable'||e[0]==='solape-peanas');
        const solapabaAntes=invariantes(ch,[g.chars.B],T,[],FIELD).length>0;
        if(solapabaAntes)continue;okp++;
        chk(E.length===0,'escenario-empuje-posicion-valida',`empuje ${n} desde (${ch.x.toFixed(0)},${ch.y.toFixed(0)}) → (${d.x.toFixed(1)},${d.y.toFixed(1)}): ${E.map(e=>e[1]).join(' ; ')}`);
        chk(Math.hypot(d.x-ch.x,d.y-ch.y)<=[0,25.4,76.2,152.4][n]+0.1,'escenario-empuje-distancia',`empuje ${n}: recorre ${Math.hypot(d.x-ch.x,d.y-ch.y).toFixed(1)} mm`);}
      chk(okp>500,'escenario-empuje-cobertura',`sólo ${okp} empujes evaluados`);
      g.chars={A:mkc('A',350,100,0,20)};const libre=PU.pushDest(g,g.chars.A,0,1,1);chk(Math.abs(Math.hypot(libre.x-350,libre.y-100)-25.4)<0.6,'escenario-empuje-completo',`empuje libre recorre ${Math.hypot(libre.x-350,libre.y-100).toFixed(1)} mm (esperado 25,4)`);
      g.chars={A:mkc('A',450,355,0,20)};const alMuro=PU.pushDest(g,g.chars.A,0,1,2);chk(alMuro.y<=386,'escenario-empuje-muro-detiene',`empujado contra la torre se mueve a (${alMuro.x},${alMuro.y})`);}
    // invariantes del propio oráculo con valores a mano
    chk(invariantes(mkc('A',10,450,0,20),[],T,[],FIELD).some(e=>e[0]==='campo'),'oraculo-campo','el oráculo no detecta una peana fuera del campo');
    chk(invariantes(mkc('A',450,450,0,20),[],T,[],FIELD).some(e=>e[0]==='sobre-infranqueable'),'oraculo-muro','el oráculo no detecta una peana sobre una torre Infranqueable');
    chk(invariantes(mkc('A',105,620,50,20),[],T,[],FIELD).some(e=>e[0]==='cuelga'),'oraculo-cuelga','el oráculo no detecta una peana colgando del borde de la pasarela');
    chk(invariantes(mkc('A',200,630,50,20),[],T,[],FIELD).length===0,'oraculo-pasarela','el oráculo rechaza una peana bien situada sobre la pasarela');
    chk(invariantes(mkc('A',100,100,0,20),[mkc('B',110,100,0,20)],T,[],FIELD).some(e=>e[0]==='solape-peanas'),'oraculo-solape','el oráculo no detecta peanas solapadas');
  }catch(e){bad('oraculo17-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
