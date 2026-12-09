// Reglas de Legendary Encounters (ids 4101-4110 del registro)
import fs from 'fs';
import {mk,legalActions,apply,R,fin} from '/home/claude/work/tools/rt.mjs';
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
const act=(g,t,x)=>{const a=legalActions(g).find(q=>q.type===t&&(!x||Object.entries(x).every(([k,v])=>q[k]===v)));if(!a)throw new Error('no legal '+t+' entre '+legalActions(g).map(q=>q.type));apply(g,a);return a;};
// jugar un turno de cadre hasta su fin (revela, activa, termina)
const endAct=(g)=>{for(let i=0;i<20;i++){const la=legalActions(g);if(la.some(q=>q.type==='END_ACTIVATION')){apply(g,la.find(q=>q.type==='END_ACTIVATION'));return;}if(!la.length)throw new Error('atascado');apply(g,la[0]);}throw new Error('no termina');};
export {mkLE,act,endAct,lu,LU};
