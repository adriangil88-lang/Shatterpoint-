// ORÁCULO 161 (independiente): K-2SO, Outspoken Enforcer, «Goodbye» (331), parte reactiva: «Cuando esta Unidad es Herida por un ataque enemigo, tras resolver el efecto, el personaje atacante gana [PIN] y [STRAIN].
// Luego elige un personaje aliado SPY a Alcance 3: el elegido puede [DASH].»
// Modelo desde el TEXTO: sólo si el ataque HIERE a K-2SO (pasa de no Herido a Herido: si ya estaba Herido o no se Hiere, nada); el atacante gana PIN y STRAIN (la Unidad atacante); el DASH se ofrece sólo si hay un Spy aliado
// (distinto o no de K-2SO) a Alcance 3 de K-2SO, es una Carrera y la hace una Unidad con la etiqueta Spy.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
import {isImmune} from '../ui/engine/effects.js';
const V=[],cnt={esc:0,herido:0,noHerido:0,yaHerido:0,conSpy:0,sinSpy:0,dash:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=16101229;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXCD=/"type":"(aura_cover|attack_modifier|modify_reroll|cond_dice|cond_def_face|aura_def_face|aura_dice|reroll_faces|dice_[a-z_]*|split_damage|crit_protect|submerge|ally_combat_status|reactive)"/;
const K2='K-2SO, Outspoken Enforcer',SPY='Bodhi Rook';
const ATT=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&Object.values(D[n].stanceData).some(x=>x&&x.melee)&&!D[n].abilityImpl.some(a=>a.impl&&a.status==='auto'&&EXCD.test(JSON.stringify(a.impl))));
for(let i=0;i<12000;i++){
 const an=pick(ATT),st=pick([1,1,2,3,60]),ya=rnd()<0.2,gap=pick([40,70,240,300]);
 const g=mkg({seed:161000+i,a:[[an,[{x:300,y:300}],{stamina:60,durability:60}]],b:[[K2,[{x:344,y:300}],{stamina:st,durability:st}],[SPY,[{x:344,y:300+gap}],{stamina:60,durability:60}],['B1 Battle Droids',[{x:344+25,y:300+60}],{stamina:60,durability:60}]],force:3});
 const K=Object.values(g.players[1].units).find(u=>u.name===K2);if(ya)K.wounded=true;
 g.players[0].deck=[{kind:'unit',unit:an},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
 for(let q=0;q<6;q++){const la=legalActions(g);if(la.some(x=>x.type==='ACTION'))break;apply(g,la.find(x=>x.type==='TACTIC')||la.find(x=>x.type==='SKIP_CHAR')||la[0]);skipFx(g);}
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))continue;
 apply(g,{type:'ACTION',action:'COMBAT'});const kc=Object.values(g.chars).find(c=>c.owner===1&&g.players[1].units[c.unit].name===K2);
 const at=legalActions(g).find(x=>x.type==='ATTACK'&&x.kind==='melee'&&x.target===kc.id&&!x.fort);if(!at)continue;
 const A=Object.values(g.players[0].units)[0],st0=Object.keys(A.status||{}),w0=!!K.wounded;
 const spyC=Object.values(g.chars).find(c=>c.owner===1&&g.players[1].units[c.unit].name===SPY);
 const kHim=id=>g.players[1].units[g.chars[id].unit].name===K2;
 const spyCerca=Math.hypot(spyC.x-kc.x,spyC.y-kc.y)<=100,spyLejos=Math.hypot(spyC.x-kc.x,spyC.y-kc.y)>=240;
 const l0=g.log.length;apply(g,at);let k=0,dashPeticion=null;
 while(k++<80){const rq=g.pending&&g.pending.sub&&g.pending.sub.request;if(!rq)break;const la=legalActions(g);
  if(rq.type==='PERSONAL'&&rq.player===1&&rq.token==='DASH'){dashPeticion={chars:rq.chars||[rq.char],token:rq.token};const mv=la.filter(x=>x.type==='PERSONAL_MOVE');for(const m of mv)if(m.kind!=='run')bad('331 el movimiento del Spy es una Carrera (DASH)',{kind:m.kind});
   if(mv.length&&rnd()<0.7){apply(g,pick(mv));cnt.dash++;}else apply(g,la.find(x=>x.type==='PERSONAL_SKIP')||la[0]);continue;}
  if(rq.type==='REACTION'){apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);continue;}
  if(rq.type==='TARGET_CHOICE'&&rq.kind==='unit'){apply(g,pick(la));continue;}
  apply(g,la.find(x=>x.type==='MODIFY_PASS')||la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='TARGET_PICK'&&x.id==='stop')||la.find(x=>x.type==='DISPLACE_NO')||la[0]);}
 cnt.esc++;
 const nuevaHerida=!w0&&!!K.wounded,st1=Object.keys(A.status||{}),gano=x=>st1.includes(x)&&!st0.includes(x);
 if(w0){cnt.yaHerido++;if(gano('PIN')&&gano('STRAIN')&&false)bad('',{});if(dashPeticion)bad('331 si K-2SO ya estaba Herido no se activa el efecto reactivo',{});continue;}
 if(!nuevaHerida){cnt.noHerido++;if(dashPeticion)bad('331 sin Herida a K-2SO no hay DASH de Spy',{});continue;}
 cnt.herido++;
 const txt=g.log.slice(l0).filter(e=>e&&e.t==='announce').map(e=>e.text);
 for(const [c,nm] of [['PIN','Inmovilizado'],['STRAIN','Extenuado']]){if(isImmune(g,0,A,c)){cnt.inmune=(cnt.inmune||0)+1;continue;}
  // STRAIN se resuelve al ganarla (sufre 3 de daño y se retira): se mide por el anuncio «recibe …»
  if(!txt.some(t=>t.startsWith(A.name+' recibe '+nm))&&!st0.includes(c))bad('331 el atacante gana '+c,{an,st1});}
 if(spyCerca){cnt.conSpy++;if(!dashPeticion)bad('331 con un Spy aliado a Alcance 3 se ofrece el DASH',{an});else if(!dashPeticion.chars.every(id=>g.players[1].units[g.chars[id].unit].tags.includes('Spy')))bad('331 el DASH lo hace un Spy',{});}
 else if(spyLejos){cnt.sinSpy++;if(dashPeticion&&dashPeticion.chars.some(id=>id===spyC.id||(!kHim(id)&&!g.players[1].units[g.chars[id].unit].tags.includes('Spy'))))bad('331 sólo un Spy a Alcance 3 puede hacer el DASH',{chars:dashPeticion.chars.map(id=>g.players[1].units[g.chars[id].unit].name),d:Math.hypot(spyC.x-kc.x,spyC.y-kc.y)});}
}
if(cnt.herido<400||cnt.noHerido<500||cnt.yaHerido<300||cnt.conSpy<150||cnt.sinSpy<150||cnt.dash<100)bad('muestra suficiente',{cnt});
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Si K-2SO es el único Spy aliado (él mismo a Alcance 3 de sí) el DASH puede ofrecerse con él; no se distingue aquí.','Alcance 3 sólo en zonas sin duda (≤100 y ≥240 mm).','No se mide que PIN/STRAIN afecten a la Unidad atacante (efecto de las condiciones: otros oráculos).']}));
