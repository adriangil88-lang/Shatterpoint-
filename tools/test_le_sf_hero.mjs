// Pruebas dirigidas LE: «Suppressing Fire» (501st) y «Hero of the Republic» (Anakin)
// Reglas de Legendary Encounters (ids 4101-4110 del registro)
import fs from 'fs';
import {mk,legalActions,apply,R,fin} from './rt.mjs';
import {xc} from '/home/claude/work/ui/engine/xc.js';
import {newLEGame,startLE,leCover,validateCadre} from '/home/claude/work/ui/engine/le.js';
import {moveKinds} from '/home/claude/work/ui/engine/actions.js';
import {LEH} from '/home/claude/work/ui/engine/effects.js';
import {applyDamage} from '/home/claude/work/ui/engine/effects.js';
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion};};
const orders=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const cadre=()=>({force:4,units:[mk('General Obi-Wan Kenobi',[{x:100,y:300}]),mk('Nossor Ri',[{x:150,y:300}]),mk('Stormtroopers',[{x:200,y:300}]),mk('B1 Battle Droids',[{x:250,y:300}])]});
const mkLE=(seed,ex={})=>{const g=newLEGame({seed,...ex,cadres:[cadre(),cadre()],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:800,y:700}]),lu('501st Clone Veteran','v501',[{x:700,y:700},{x:700,y:760}])],orders},objectives:[]});startLE(g);return g;};
import {contesting} from '/home/claude/work/ui/engine/objectives.js';
import {attackFlow} from '/home/claude/work/ui/engine/attack.js';
const act=(g,t,x)=>{const a=legalActions(g).find(q=>q.type===t&&(!x||Object.entries(x).every(([k,v])=>q[k]===v)));if(!a)throw new Error('no legal '+t+' entre '+legalActions(g).map(q=>q.type));apply(g,a);return a;};
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const drive=(gen,ans={})=>{let s=gen.next(),seen=[],n=0;while(!s.done&&n++<300){const rq=s.value;seen.push(rq.type+(rq.kind?':'+rq.kind:''));let a;
  if(rq.type==='TARGET_CHOICE')a={id:(ans.choice&&rq.options.find(o=>ans.choice(o)))?rq.options.find(o=>ans.choice(o)).id:rq.options[0].id};
  s=gen.next(a);}return seen;};
const setup=()=>{const g=mkLE(3);act(g,'LE_PICK_CADRE',{cadre:0});g.objectives=[{id:'t1_1',tier:1,x:450,y:450,z:0,active:true,control:null}];return g;};
{const g=setup();const ob=g.objectives.find(o=>o.active);
 const dch=Object.values(g.chars).find(c=>c.owner===0&&!c.defeated);const ach=Object.values(g.chars).find(c=>c.owner===1&&g.players[1].units[c.unit].minion&&!c.defeated);
 T(!!ob&&!!dch&&!!ach,'LE: objetivo, defensor y Minion existen');
 if(ob&&dch&&ach){dch.x=ob.x;dch.y=ob.y;ach.x=ob.x+40;ach.y=ob.y;
  const A=g.players[1].units[ach.unit],D=g.players[0].units[dch.unit];
  T((A.abilityImpl||[]).some(x=>x.id==='le:sf'),'Suppressing Fire: la unidad 501st la tiene');
  T(contesting(g,ob)[0].some(x=>x.id===dch.id),'el defensor disputa el objetivo');
  ob.control=0;g.players[1].force.cur=4;const F0=g.players[1].force.cur;
  D.damage=D.stamina-1;
  const gen=attackFlow(g,{attacker:{owner:1,unit:A.id,char:ach.id,stance:A.stance,extraDice:12,combatAction:true},defender:{owner:0,unit:D.id,char:dch.id,stance:D.stance},kind:'ranged'});
  drive(gen);
  const log=JSON.stringify(g.log||[]);
  T(/Suppressing Fire/.test(log),'Suppressing Fire: se anuncia el objetivo elegido');
  T(D.wounded,'el defensor queda Herido en la prueba');
  T(ob.control===null&&g.players[1].force.cur===F0-1,'Suppressing Fire: sin enemigos disputando, la Legend gasta 1 de Fuerza y retira el Control: control='+ob.control+' fuerza '+g.players[1].force.cur);}}
// Hero of the Republic: una vez por Turno, cuando otro personaje aliado de la Legend queda Herido por un ataque, un personaje de Anakin puede Avanzar hacia el atacante
{const g=setup();const an=g.players[1].units.anakin,V=g.players[1].units.v501;
 T((an.abilityImpl||[]).some(x=>x.id==='le:hero'),'Hero of the Republic: Anakin la tiene');
 const ach=g.chars['0:c0:Nossor Ri:0'],dch=g.chars['1:v501:0'],anc=Object.values(g.chars).find(c=>c.owner===1&&c.unit==='anakin');
 ach.x=300;ach.y=300;dch.x=340;dch.y=300;anc.x=700;anc.y=700;const Aa=g.players[0].units['c0:Nossor Ri'];
 const run=()=>{V.damage=V.stamina-1;V.wounded=false;const gen=attackFlow(g,{attacker:{owner:0,unit:Aa.id,char:ach.id,stance:Aa.stance,extraDice:14,combatAction:true},defender:{owner:1,unit:V.id,char:dch.id,stance:V.stance},kind:'ranged'});
  let s=gen.next(),seen=[],n=0;while(!s.done&&n++<300){const rq=s.value;seen.push(rq);s=gen.next(rq.type==='TARGET_CHOICE'?{id:rq.options[0].id}:undefined);}return seen;};
 const s1=run();T(V.wounded,'Hero: el aliado queda Herido');
 const hp=s1.find(r=>r.type==='PERSONAL'&&r.token==='ADVANCE'&&r.toward&&r.toward.chars&&r.toward.chars.includes(ach.id));
 T(!!hp&&hp.chars.every(id=>g.chars[id].unit==='anakin'),'Hero: se ofrece ADVANCE hacia el atacante a un personaje de Anakin');
 T(g.le.heroUsed===g.le.round,'Hero: marcada como usada en este Turno');
 const s2=run();T(!s2.some(r=>r.type==='PERSONAL'&&r.token==='ADVANCE'&&r.toward),'Hero: no se repite en el mismo Turno');}
console.log(`${ok} ok ${f} fallos`);
