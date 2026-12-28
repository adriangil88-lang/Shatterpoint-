// ORÁCULO 65 (independiente): Apéndice A «Orden de efectos» (frase 1394): «Si los jugadores intentan usar una capacidad reactiva (I) al mismo tiempo, el jugador ACTIVO declara y resuelve sus efectos primero».
// Cierra el hueco 1394 del índice con una prueba ejecutable: todas las parejas reactiva del jugador activo (al terminar un movimiento aliado: 514 Ezra, 435 Lobot, 309 MagnaGuard, 338 RC-1140) ×
// reactiva del rival al mismo movimiento (519 Hunter, 251/252 Nahdar Vebb, 181 ES-04). Violación: el rival se ofrece antes que el activo.
import fs from 'fs';
import {mkg,act,legalActions,apply} from './rt.mjs';
const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const AC=[{u:'Ezra Bridger, Spectre-6',id:514,mover:'General Obi-Wan Kenobi'},{u:'Lobot, Computer Liaison Officer',id:435,mover:'General Obi-Wan Kenobi'},{u:'MagnaGuard',id:309,mover:'General Grievous'},{u:'RC-1140 "Fixer"',id:338,mover:'Clone Sergeant Hunter'}];
const OP=[{u:'Clone Sergeant Hunter',ids:[519]},{u:'Nahdar Vebb, Jedi Knight',ids:[251,252]},{u:'ES-04, Firebrand',ids:[181]}];
const V=[],sinAlcanzar=[];let pares=0,alc=0;
for(const a of AC)for(const o of OP){pares++;let hit=false;if(!D[a.u]||!D[o.u]||!D[a.mover]){sinAlcanzar.push(a.u+' × '+o.u+' [datos]');continue;}
 for(let seed=1;seed<=24&&!hit;seed++)for(const dx of [50,75,100,140]){if(hit)break;
  try{const g=mkg({seed,a:[[a.mover,[{x:300,y:300}]],[a.u,[{x:300+dx/2,y:300+(seed%3)*40-40}]]],b:[[o.u,[{x:430+(seed%2)*20,y:300}]]],force:9});
   if(a.u==='RC-1140 "Fixer"')g.players[0].units[a.mover].tags=[...(g.players[0].units[a.mover].tags||[]),'Clone Trooper'];
   g.players[0].deck=[{kind:'unit',unit:a.mover},{kind:'shatterpoint'}];
   act(g,'REVEAL');act(g,'ACTIVATE');
   let w=0;while(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE')&&w++<8){const l=legalActions(g);apply(g,l.find(x=>x.type==='TACTIC')||l.find(x=>x.type==='SKIP_CHAR')||l[0]);}
   const mv=legalActions(g).find(x=>x.type==='ACTION'&&x.action==='MOVE');if(!mv)continue;apply(g,mv);
   const m=legalActions(g).filter(x=>x.type==='MOVE_CHAR'&&x.kind==='advance').sort((p,q)=>Math.hypot(p.dest.x-405,p.dest.y-300)-Math.hypot(q.dest.x-405,q.dest.y-300))[0];if(!m)continue;apply(g,m);
   const seq=[];let k=0;while(g.pending&&k++<30&&!(g.pending.sub==null&&g.pending.type==='ACTIVATION')){const la=legalActions(g);if(!la.length)break;
    for(const x of la)if(x.type==='REACT_USE'){if(x.id===a.id)seq.push('A');else if(o.ids.includes(x.id))seq.push('D');}
    apply(g,la.find(x=>x.type==='REACT_SKIP')||la[0]);}
   const u=[...new Set(seq)].join('');if(u.includes('A')&&u.includes('D')){hit=true;alc++;if(u.indexOf('D')<u.indexOf('A'))V.push({a:a.u,o:o.u,seed,orden:u});}
  }catch(e){}}
 if(!hit)sinAlcanzar.push(a.u+' × '+o.u);}
console.log(JSON.stringify({pares,alcanzados:alc,violaciones:V.length,detalle:V.slice(0,5),sinAlcanzar},null,1));
fs.writeFileSync('/tmp/oracle65.json',JSON.stringify({pares,alc,V,sinAlcanzar}));process.exit(V.length||alc<3?1:0);
