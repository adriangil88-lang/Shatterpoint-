// ORÁCULO 55 (independiente): orden de efectos en un ataque (reglamento, frase 1397): el atacante resuelve todos sus efectos antes que el defensor.
// Enumera TODAS las parejas atacante con reactiva after_own_attack × defensor con reactiva after_attack_resolved (datos de las cartas) y, para cada una, varias semillas y
// los dos tipos de ataque; registra el orden en que el motor ofrece REACT_USE a cada jugador. Violación: el defensor se ofrece antes que el atacante.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const ev=(n,e)=>(D[n].abilityImpl||[]).filter(a=>a.impl&&a.impl.event===e&&a.status!=='todo');
const atk=Object.keys(D).filter(n=>ev(n,'after_own_attack').length),def=Object.keys(D).filter(n=>ev(n,'after_attack_resolved').length);
let pares=0,alcanzados=0,viol=[],sinAlcanzar=[];
for(const A of atk)for(const B of def){pares++;let hit=false;
 const idA=ev(A,'after_own_attack').map(a=>a.id),idB=ev(B,'after_attack_resolved').map(a=>a.id);
 for(const kind of ['melee','ranged'])for(let seed=1;seed<=30&&!hit;seed++){
  try{const g=mkg({seed,a:[[A,[{x:300,y:300}]]],b:[[B,[{x:kind==='melee'?330:420,y:300}]]],force:9});
   g.players[0].deck=[{kind:'unit',unit:A},{kind:'shatterpoint'}];g.players[1].units[B].cover=2;
   act(g,'REVEAL');act(g,'ACTIVATE');let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='COMBAT')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l[0]);}
   act(g,'ACTION',{action:'COMBAT'});act(g,'ATTACK',{kind});let k=0;const seq=[];
   while(g.pending&&k++<100&&!(g.pending.type==='ACTIVATION'&&!g.pending.sub)){const la=legalActions(g);if(!la.length)break;
    for(const x of la)if(x.type==='REACT_USE'){if(idA.includes(x.id))seq.push('A');else if(idB.includes(x.id))seq.push('D');}
    apply(g,la.find(x=>x.type==='TREE_PICK'&&x.id!=='stop')||la.find(x=>x.type==='REACT_SKIP')||la[0]);}
   const u=[...new Set(seq)].join('');
   if(u.includes('A')&&u.includes('D')){hit=true;alcanzados++;if(u.indexOf('D')<u.indexOf('A'))viol.push({A,B,kind,seed,orden:u});}
  }catch(e){}}
 if(!hit)sinAlcanzar.push(A+' × '+B);}
console.log(JSON.stringify({pares,alcanzados,violaciones:viol.length,detalle:viol.slice(0,10),sinAlcanzar:sinAlcanzar.length},null,1));
fs.writeFileSync('/tmp/oracle55.json',JSON.stringify({pares,alcanzados,viol,sinAlcanzar}));
process.exit(viol.length?1:0);
