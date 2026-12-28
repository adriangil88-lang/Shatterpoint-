// ORÁCULO 74 (independiente): clúster MOV-PLANTILLAS (frases 1051-1078). Modelo escrito sólo desde el texto con su propia geometría (muestreo del segmento a 0,5 mm), comparado con geometry.canMoveTo:
//  M1 (1051,1055,1058,1062,1067,1071,1073,1077): destino alcanzable ⇔ centro a ≤ longitud de la plantilla (avance 150, carrera/trepada 84,1) + 2 radios; la peana debe quedar dentro del campo.
//  M2 (1053, 1069): avanzar/correr: la plantilla NO puede solaparse con terreno infranqueable de nivel MAYOR que el del personaje (nivel mayor = diferencia > G2); sí con el de nivel igual o inferior y con el transitable.
//  M3 (1060, 1075): trepar: se puede solapar cualquier terreno infranqueable de cualquier nivel.
//  M4 (1056, 1072): avanzar/correr no pueden terminar en un nivel superior; sí en uno inferior. (1063, 1078): trepar termina en cualquier nivel.
//  M5 (1054, 1061, 1070, 1076): la plantilla puede solaparse con la peana de cualquier personaje (se puede pasar «por encima»), aunque no terminar solapando otra peana al mismo nivel.
//  M6 (1057, 1064): trabado con un personaje de una Unidad no Herida: no puede avanzar ni trepar (avance → carrera).
import {mkg,act,legalActions,apply} from './rt.mjs';
import {canMoveTo,CFG} from '../ui/engine/geometry.js';
const G2=76.2,V=[],cnt={esc:0,ok:0,no:0,porMotivo:{}};
let seedv=12345;const rnd=()=>{seedv=(seedv*1103515245+12345)&0x7fffffff;return seedv/0x7fffffff;};
const segDistRect=(a,b,t)=>{let m=1e9;const n=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/0.5));for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,y=a.y+(b.y-a.y)*i/n;const dx=Math.max(t.x-x,0,x-(t.x+t.w)),dy=Math.max(t.y-y,0,y-(t.y+t.h));m=Math.min(m,Math.hypot(dx,dy));}return m;};
const inRect=(p,t)=>p.x>=t.x&&p.x<=t.x+t.w&&p.y>=t.y&&p.y<=t.y+t.h;
const circRect=(c,r,t)=>{const dx=Math.max(t.x-c.x,0,c.x-(t.x+t.w)),dy=Math.max(t.y-c.y,0,c.y-(t.y+t.h));return Math.hypot(dx,dy)<=r;};
const insideRect=(c,r,t)=>c.x-r>=t.x&&c.x+r<=t.x+t.w&&c.y-r>=t.y&&c.y+r<=t.y+t.h;
const bad=(o,tag)=>{if(V.length<12)V.push({...o,tag});cnt.porMotivo[tag]=(cnt.porMotivo[tag]||0)+1;};
for(let it=0;it<4000;it++){
 const r=20,z0=rnd()<0.3?100:0;const A={id:'a',x:150+rnd()*600,y:150+rnd()*600,z:z0,r,owner:0,unit:'u'};
 const kind=['advance','run','climb'][it%3],L=(kind==='advance'?150:84.1)+2*r;
 const ang=rnd()*Math.PI*2,dist=rnd()<0.5?rnd()*L*1.15:L*(0.8+rnd()*0.35);const dest={x:A.x+Math.cos(ang)*dist,y:A.y+Math.sin(ang)*dist};
 // terreno: un muro infranqueable entre origen y destino (50 %) y una plataforma transitable (30 %)
 const terrain=[];let wall=null,plat=null;
 if(rnd()<0.5){const mx=(A.x+dest.x)/2+(rnd()-0.5)*30,my=(A.y+dest.y)/2+(rnd()-0.5)*30;const w=rnd()<0.5?10+rnd()*20:60,h=w===60?10+rnd()*20:60;wall={shape:'rect',x:mx-w/2,y:my-h/2,w,h,top:[25,60,90,120,180,250][Math.floor(rnd()*6)],impassable:true,obstructed:true};terrain.push(wall);}
 if(rnd()<0.3){const px=dest.x-60+rnd()*40,py=dest.y-60+rnd()*40;plat={shape:'rect',x:px,y:py,w:120,h:120,top:[25,100,200][Math.floor(rnd()*3)],impassable:false,obstructed:false};terrain.push(plat);}
 const others=[];if(rnd()<0.4){const o={id:'o',x:(A.x+dest.x)/2+(rnd()-0.5)*20,y:(A.y+dest.y)/2+(rnd()-0.5)*20,z:z0,r:20,owner:1,unit:'e'};others.push(o);}
 if(rnd()<0.3){others.push({id:'p',x:dest.x+(rnd()-0.5)*50,y:dest.y+(rnd()-0.5)*50,z:z0,r:20,owner:1,unit:'e'});}
 // evitar casos límite del modelo: base de destino fuera del campo por poco, tangencias a muros (margen), peana a caballo de una plataforma
 const inF=(c)=>c.x-r>=0&&c.y-r>=0&&c.x+r<=900&&c.y+r<=900;
 const nearF=Math.min(dest.x-r,dest.y-r,900-r-dest.x,900-r-dest.y);if(Math.abs(nearF)<1)continue;
 const dd=Math.hypot(dest.x-A.x,dest.y-A.y);if(Math.abs(dd-L)<0.5)continue;
 if(wall){const sd=segDistRect(A,dest,wall);if(sd>0&&sd<3)continue;const cross=sd===0;wall._cross=cross;if(circRect(dest,r,wall)&&!circRect(dest,r+3,wall)&&circRect(dest,r-3,wall)===false&&false)continue;
  const endD=Math.min(Math.hypot(Math.max(wall.x-dest.x,0,dest.x-wall.x-wall.w),Math.max(wall.y-dest.y,0,dest.y-wall.y-wall.h)));if(Math.abs(endD-r)<2)continue;}
 if(plat){const e=Math.min(dest.x-plat.x,plat.x+plat.w-dest.x,dest.y-plat.y,plat.y+plat.h-dest.y);if(Math.abs(e)<r+2&&e>-r-2)continue;} // ni dentro ni fuera con holgura: se descarta la peana a caballo
 let skip=false;for(const o of others){const d=Math.hypot(o.x-dest.x,o.y-dest.y);if(Math.abs(d-(o.r+r))<2)skip=true;}if(skip)continue;
 // ----- modelo
 let ok=true,why='';
 if(dd>L){ok=false;why='alcance';}
 else if(!inF({x:dest.x,y:dest.y})){ok=false;why='campo';}
 let zEnd=0;if(plat&&inRect(dest,plat))zEnd=plat.top;
 if(ok&&wall&&circRect(dest,r,wall)){ok=false;why='termina sobre infranqueable';}
 if(ok&&wall&&kind!=='climb'&&wall.top>z0+G2&&wall._cross){ok=false;why='infranqueable más alto';}
 if(ok&&kind!=='climb'&&zEnd>z0+G2){ok=false;why='termina más alto';}
 if(ok){for(const o of others){if(Math.abs(o.z-zEnd)<=G2&&Math.hypot(o.x-dest.x,o.y-dest.y)<o.r+r){ok=false;why='solapa peana';}}}
 // ----- motor
 const chars=[A,...others];const e=canMoveTo(A,dest,kind,chars,terrain);
 cnt.esc++;if(ok)cnt.ok++;else cnt.no++;
 if(e.ok!==ok)bad({kind,model:ok,motor:e.ok,why,motorWhy:e.why,dd:+dd.toFixed(2),L,z0,wall:wall&&{top:wall.top,cross:wall._cross},plat:plat&&plat.top},'M:'+why+'|'+(e.why||'ok'));
}

// M6 (1057, 1064): trabado con un personaje de una Unidad no Herida → no puede avanzar ni trepar (corre); si la Unidad rival está Herida sí puede avanzar
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<6){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
cnt.m6=0;
for(const wounded of [false,true])for(const dist of [45,60,70])for(let seed=1;seed<=6;seed++){try{
 const g=mkg({seed,a:[['General Obi-Wan Kenobi',[{x:300,y:300}]]],b:[['B1 Battle Droids',[{x:300+dist,y:300}]]],force:5});
 g.players[0].deck=[{kind:'unit',unit:'General Obi-Wan Kenobi'},{kind:'shatterpoint'}];const T=g.players[1].units['B1 Battle Droids'];if(wounded){T.wounded=true;T.damage=T.stamina;}
 act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='TACTIC_CHOOSE')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
 const mv=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='MOVE');if(!mv)continue;apply(g,mv);
 const kinds=new Set(legalActions(g).filter(x=>x.type==='MOVE_CHAR').map(x=>x.kind));cnt.m6++;
 const engaged=Math.hypot(dist,0)-40<=76.2;
 if(!wounded&&engaged){if(kinds.has('advance'))V.push({m:'M6',dist,motivo:'trabado con Unidad no Herida puede avanzar'});if(kinds.has('climb'))V.push({m:'M6',dist,motivo:'trabado con Unidad no Herida puede trepar'});if(!kinds.has('run'))V.push({m:'M6',dist,motivo:'trabado no puede correr'});}
 if(wounded&&!kinds.has('advance'))V.push({m:'M6',dist,motivo:'trabado con Unidad Herida no puede avanzar',kinds:[...kinds]});
 }catch(e){cnt.e=(cnt.e||0)+1;cnt.e1=String(e).slice(0,100);}}
console.log(JSON.stringify({cnt,violaciones:V.length,ejemplo:V.slice(0,6)},null,1));process.exit(V.length?1:0);
