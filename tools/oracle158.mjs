// ORÁCULO 158 (independiente): Boba Fett, On Contract, «Dead or Alive» (98, coste 0): «Cuando una Unidad PRIMARIA enemiga termina su activación, esta Unidad puede usar esta habilidad. Un personaje de esta Unidad
// puede [JUMP] HACIA un personaje de la Unidad Primaria enemiga.» Modelo desde el TEXTO: se ofrece sólo si la Unidad que termina es Primaria (no Secundaria ni de Apoyo); es opcional; el salto es del tipo JUMP y
// cada destino ofrecido acerca a Boba Fett a un personaje de esa Unidad; sin coste de Fuerza; una vez por activación del enemigo no se repite (se ofrece una vez); si se salta, la posición cambia.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,prim:0,noPrim:0,usa:0,salta:0,declina:0,sinMover:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=15801229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const BF='Boba Fett, On Contract';
const EXC=/"type":"(triggered|reactive)"[^}]*"(trigger|event)":"(start_activation|end_activation|enemy_end_activation_jump_toward)"/;
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&n!==BF&&!(D[n].abilityImpl||[]).some(a=>a.status==='auto'&&a.impl&&EXC.test(JSON.stringify(a.impl))&&(a.impl.trigger==='end_activation'||a.impl.event==='end_activation')));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
for(let i=0;i<2500;i++){
 const en=pick(pool),prim=D[en].role==='Primary',bf=D[BF],fu=pick([0,2,4]);
 const bx=pick([300,450,600,700]),by=pick([300,500,700]);
 const g=mkg({seed:158000+i,a:[[en,[{x:150,y:150}],{}]],b:[[BF,[{x:bx,y:by}],{}]],force:fu});
 g.players[0].deck=[{kind:'unit',unit:en},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 const la0=legalActions(g);if(!la0.some(x=>x.type==='END_ACTIVATION'))continue;
 g.players[1].force.cur=fu;
 const bc=Object.values(g.chars).find(c=>c.owner===1),b0={x:bc.x,y:bc.y},ec=Object.values(g.chars).find(c=>c.owner===0);
 apply(g,la0.find(x=>x.type==='END_ACTIVATION'));skipFx(g);
 const pd=g.pending,ofr=!!(pd&&pd.type==='END_EFFECT'&&pd.queue.some(q=>String(q.stage).startsWith('enemy_')));
 cnt.esc++;
 if(ofr!==prim){bad('98 se ofrece sii la Unidad enemiga que termina su activación es Primaria',{en,rol:D[en].role,ofr});continue;}
 if(!prim){cnt.noPrim++;continue;}
 cnt.prim++;
 if(pd.player!==1)bad('98 decide el dueño de Boba Fett',{player:pd.player});
 const f0=g.players[1].force.cur;
 if(rnd()<0.25){apply(g,legalActions(g).find(x=>x.type==='END_SKIP'));cnt.declina++;if(Math.hypot(bc.x-b0.x,bc.y-b0.y)>1e-9)bad('98 si no la usa no se mueve',{});continue;}
 apply(g,legalActions(g).find(x=>x.type==='END_USE'));cnt.usa++;
 if(g.players[1].force.cur!==f0)bad('98 coste 0 de Fuerza',{f0,ahora:g.players[1].force.cur});
 const mv=legalActions(g).filter(x=>x.type==='END_DASH');
 for(const m of mv){if(m.kind!=='jump')bad('98 el movimiento es un JUMP',{kind:m.kind});if(!(dist(m.dest,ec)<dist(b0,ec)-1e-9))bad('98 el salto es HACIA el personaje de la Unidad Primaria',{d0:dist(b0,ec),d1:dist(m.dest,ec)});}
 if(mv.length&&rnd()<0.8){const m=pick(mv);apply(g,m);cnt.salta++;if(Math.hypot(bc.x-b0.x,bc.y-b0.y)<1e-9)bad('98 tras saltar la posición cambia',{});}
 else{apply(g,legalActions(g).find(x=>x.type==='END_SKIP')||legalActions(g)[0]);cnt.sinMover++;}
}
if(cnt.prim<300||cnt.noPrim<300||cnt.salta<200||cnt.declina<50)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo Boba Fett «Dead or Alive»; la restricción «No puedes perder el control hasta el próximo Turno» de Krennic (lockTurn) se mide en oracle.mjs y su lectura queda RESUELTA por fuentes en la auditoría 178 (el bloqueo cubre la determinación de control al final del Turno en curso: el control se determina al final de cada Turno justo tras los efectos de fin de activación; sin entrada en la FAQ; coincide con la reseña de Goonhammer).','Alcance del salto = plantilla de JUMP del motor (medida en oracle145).']}));
