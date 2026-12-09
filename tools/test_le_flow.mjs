// Flujo básico de Legendary Encounters: cadres A/B, turno del Legend (2 órdenes), minions, redespliegue, marcador.
import fs from 'fs';
import {D,mk,legalActions,apply} from './rt.mjs';
import {newLEGame,startLE} from '/home/claude/work/ui/engine/le.js';
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos,extra)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability==='-'?'-':d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion,...(extra||{})};};
const orders=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const cadre=(k,x)=>({force:4,units:[mk('General Obi-Wan Kenobi',[{x,y:300}]),mk('Nossor Ri',[{x:x+50,y:300}]),mk('Stormtroopers',[{x:x+100,y:300}]),mk('B1 Battle Droids',[{x:x+150,y:300}])].map(u=>({...u,role:u.role}))});
const g=newLEGame({seed:7,cadres:[cadre(0,100),cadre(1,100)].map((c,k)=>({...c,units:c.units.map((u,i)=>({...u,id:u.id,positions:u.positions.map(p=>({x:p.x+(k*0),y:p.y+k*60}))}))})),
  legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:800,y:700}]),lu('501st Clone Veteran','v501',[{x:700,y:700},{x:700,y:760}],{})],orders},
  objectives:[]});
console.log(g.phase,g.pending&&g.pending.type);
startLE(g);
console.log(g.pending);
for(let i=0;i<60&&g.winner==null;i++){const la=legalActions(g);if(!la.length){console.log('sin acciones',g.phase,JSON.stringify(g.pending).slice(0,200));break;}
  const a=la[0];apply(g,a);if(g.log.length&&i<30)console.log(i,a.type,g.active,g.phase);}
console.log(g.log.slice(-12).map(l=>l.text).join('\n'));
