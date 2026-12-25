// ORÁCULO 42 (cuadragésima segunda auditoría; independiente). MOVIMIENTO de personajes (reglas 499-541), medido sobre CADA acción de movimiento ejecutada (MOVE_CHAR / PERSONAL_MOVE) comparando la foto de posiciones antes y después, con geometría propia (oracle40):
//  m-alcance      : desplazamiento del centro ≤ longitud de la plantilla (Advance 150 mm, Dash 84,1 mm; Salto con Dash salvo jumpAdv) + 2 radios (la peana parte y termina en contacto con la plantilla) [500, 503, 506, 508, 540]
//  m-elevacion    : avanzar/correr terminan a la misma Elevación o inferior (z final ≤ z inicial + Alcance 2) [501, 507]; trepar/saltar sin restricción
//  m-pared        : avanzar/correr no atraviesan (segmento centro-centro) una parte Infranqueable de Elevación mayor que la de salida, salvo que la peana ya la solape [826-828, 504/509 para trepar/saltar]
//  m-trabado-tipo : un personaje Trabado (enemigo a Alcance 2, misma Elevación, con LOS, Unidad no Herida) no avanza (se convierte en Dash) ni trepa, salvo capacidades que lo permiten [502, 505]
//  m-fantasma     : una acción de movimiento sólo cambia la posición del personaje indicado (ningún otro personaje se mueve sin causa)
//  m-campo        : el destino queda dentro del campo 900×900 [538]
import fs from 'fs';
import {hits,overlap40,engaged} from './oracle40.mjs';
export const O42={n:0,V:{},ok:{},ex:{},cov:{}};
export const NO_VERIFICADO42=[
 'Trayectoria real: sólo se comprueba el segmento centro-centro (el motor modela el avance en línea recta); un rodeo legal alrededor de un muro no se ofrece (el motor es conservador: no se audita la exhaustividad).',
 'Saltos con efectos que ignoran terreno o colocan (Place/Redeploy/Ingress): no se auditan.',
 'Movimientos que ocurren por empujes/atracciones: oráculos 12 y 17.',
 'Elevación del punto de salida/llegada: se toma la z del estado (oráculo 17 audita su coherencia con el terreno).',
];
const bad=(k,m)=>{O42.V[k]=(O42.V[k]||0)+1;(O42.ex[k]=O42.ex[k]||[]).length<6&&O42.ex[k].push(String(m).slice(0,900));};
const good=k=>{O42.ok[k]=(O42.ok[k]||0)+1;};const cv=k=>{O42.cov[k]=(O42.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,typeof m==='function'?m():m);};
const D=JSON.parse(fs.readFileSync('/home/claude/work/ui/data/game_data.json','utf8'));
const parts=a=>a&&a.impl?(a.impl.type==='multi'?a.impl.parts:[a.impl]):[];
const GRANT=/engaged_advance|climb_engaged|aura_climb_engaged|climb_engaged|aura_climb|redeploy|dash_to_advance|dash_adv|jump_instead|Scale|Escal/i;
export function installO42(){
  const ps=globalThis.__O4STEP,pa=globalThis.__O4AFT;const std=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;let CUR=null,PRE=null;
  globalThis.__O4STEP=(g,la,a)=>{if(ps)ps(g,la,a);PRE=null;try{if(!std(g))return;if(CUR!==g){CUR=g;O42.n++;}
    if(!a||(a.type!=='MOVE_CHAR'&&a.type!=='PERSONAL_MOVE'))return;
    const pd=g.pending;const cid=a.type==='MOVE_CHAR'?(pd&&pd.sub&&pd.sub.queue&&pd.sub.queue[0]):(a.char||(pd&&pd.sub&&pd.sub.request&&pd.sub.request.char));if(!cid||!g.chars[cid])return;
    const snap=Object.fromEntries(Object.values(g.chars).map(c=>[c.id,{x:c.x,y:c.y,z:c.z||0,r:c.r,owner:c.owner,unit:c.unit,d:!!c.defeated,vis:c.placed!==false&&!c.mounted&&!c.hidden&&!c.defeated,jumpAdv:!!c.jumpAdv}]));
    const U=g.players[g.chars[cid].owner].units[g.chars[cid].unit];
    const grants=Object.values(g.players[g.chars[cid].owner].units).some(V=>!V.defeated&&((D[V.name]&&D[V.name].abilityImpl)||[]).some(ab=>ab.status==='auto'&&GRANT.test(JSON.stringify(ab.impl||{}).slice(0,600))))||/Scale|Escal/.test(JSON.stringify(U.keywords||[])+JSON.stringify(U.tempKw||[]))||(g.players[g.chars[cid].owner].units&&Object.values(g.players[g.chars[cid].owner].units).some(V=>/Scale|Escal/.test(JSON.stringify(V.keywords||[]))));
    const token=a.type==='PERSONAL_MOVE'&&pd&&pd.sub&&pd.sub.request&&pd.sub.request.token;
    const foes=Object.values(g.chars).filter(o=>o.owner!==g.chars[cid].owner&&snap[o.id].vis&&!g.players[o.owner].units[o.unit].wounded);
    PRE={cid,snap,kind:a.kind,token,grants,T:(g.terrain||[]).slice(),pin:!!(U.status&&U.status.PIN),
      eng:foes.some(o=>engaged(snap[cid],snap[o.id],g.terrain||[])),dest:a.dest};
  }catch(e){console.log('O42ERR',e.stack||e);}};
  globalThis.__O4AFT=(g,a)=>{if(pa)pa(g,a);try{const P=PRE;PRE=null;if(!P||g!==CUR||!std(g))return;
    const c=g.chars[P.cid];if(!c||c.defeated)return;const s0=P.snap[P.cid];const dx=c.x-s0.x,dy=c.y-s0.y,d=Math.hypot(dx,dy);
    // el resto de personajes no se mueve
    for(const o of Object.values(g.chars)){if(o.id===P.cid||!P.snap[o.id])continue;const s=P.snap[o.id];if(Math.hypot(o.x-s.x,o.y-s.y)>1e-6){cv('m-otro-movido');chk(false,'m-fantasma',()=>`${P.cid} se mueve y ${o.id} cambia de posición ${Math.hypot(o.x-s.x,o.y-s.y).toFixed(1)} mm (acción ${a.type}/${a.kind||P.token})`);break;}}
    if(d<1e-6){cv('m-sin-mover');return;}
    const kind=P.kind||(P.token==='ADVANCE'?'advance':P.token==='DASH'?'run':P.token==='CLIMB'?'climb':P.token==='JUMP'?'jump':null);if(!kind)return;cv('m-'+kind);
    const tool=(kind==='advance'||(kind==='jump'&&s0.jumpAdv))?150:84.1;
    chk(d<=tool+2*s0.r+1e-6,'m-alcance',()=>`${P.cid} ${kind}: ${d.toFixed(1)} mm > ${(tool+2*s0.r).toFixed(1)}`);
    chk(c.x-c.r>=-1e-6&&c.y-c.r>=-1e-6&&c.x+c.r<=900+1e-6&&c.y+c.r<=900+1e-6,'m-campo',()=>`${P.cid} termina en (${c.x.toFixed(1)},${c.y.toFixed(1)})`);
    if(kind==='advance'||kind==='run'){chk((c.z||0)<=s0.z+76.2+1e-9,'m-elevacion',()=>`${P.cid} ${kind} sube de z ${s0.z} a ${c.z}`);
      const A={x:s0.x,y:s0.y},B={x:c.x,y:c.y};let hit=null;for(const t of P.T){if(!t.impassable||!(t.top>s0.z+76.2+1e-9))continue;if(overlap40({x:s0.x,y:s0.y,r:s0.r},t))continue;if(hits(A,B,t)){hit=t;break;}}
      cv('m-pared-evaluada');chk(!hit,'m-pared',()=>`${P.cid} ${kind} atraviesa un Infranqueable de cima ${hit&&hit.top} (salida z ${s0.z})`);}
    // 502/505: Trabado
    if(P.eng&&!P.grants&&P.token!=='REPOSITION'&&(kind==='advance'||kind==='climb')){cv('m-trabado-tipo-eval');chk(false,'m-trabado-tipo',()=>`${P.cid} Trabado ejecuta ${kind} tok=${P.token} unit=${g.chars[P.cid].unit} (502/505) sin capacidad que lo permita; acción ${a.type}`);}
    else if(P.eng)cv('m-trabado-ok');
  }catch(e){console.log('O42ERR',e.stack||e);}};
}
export function staticAudit42(){}
