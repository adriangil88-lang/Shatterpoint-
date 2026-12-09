// Regla 4101: sesión LE de 3 jugadores en línea (cadre A, cadre B, Legend) con transporte simulado; juega partidas completas con decisiones aleatorias por asiento y comprueba el consenso.
import fs from 'fs';
import {Session3,seatsOf} from '/home/claude/work/engine/net/session3.js';
import {MockTransport} from '/home/claude/work/engine/net/transport.js';
import {stateHash} from '/home/claude/work/engine/net/hash.js';
import {newLEGame,startLE} from '/home/claude/work/engine/le.js';
import {mk as mkRT} from './rt.mjs';
const LU0=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const LORD0=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const LN=['General Obi-Wan Kenobi','Nossor Ri','Stormtroopers','B1 Battle Droids','Jedi Master Kit Fisto','Rebel Commandos','Shoretroopers','Wicket, Intrepid Warrior'];
const mk=seed=>()=>{const LU=JSON.parse(JSON.stringify(LU0)),LORD=JSON.parse(JSON.stringify(LORD0)); // cada par tiene su propia copia de los datos
  const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,...(d.legend?{legend:true}:{})};};
  const mkC=off=>({force:4,units:LN.slice(off,off+4).map((n,k)=>mkRT(n,[{x:60+k*150+off*20,y:40+off*10}]))});
  const g=newLEGame({seed,mission:seed%2?'guests':'entrance',cadres:[mkC(0),mkC(4)],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders:LORD}});startLE(g);return g;};
let ok=0,bad=0;const T=(c,m)=>{if(c)ok++;else{bad++;console.log('FALLO',m);}};
const tick=()=>new Promise(r=>setTimeout(r,0));
for(const seed of [11,12,13,14]){
  const [a1,b1]=MockTransport.pair(),[a2,b2]=MockTransport.pair();
  const S=[new Session3({seat:0,links:[a1,a2],makeGame:mk(seed)}),new Session3({seat:1,links:[b1],makeGame:mk(seed)}),new Session3({seat:2,links:[b2],makeGame:mk(seed)})];
  let r=seed*7919,rnd=()=>(r=(r*1103515245+12345)&0x7fffffff)/0x7fffffff,steps=0,amb=0;
  while(S[0].g.winner==null&&steps<6000&&!S.some(s=>s.desync)){
    const seats=seatsOf(S[0].g);if(seats.length>1)amb++;
    for(const s of S){if(s.myTurnToDecide){const la=s.legal();if(la.length)await s.act(la[(rnd()*la.length)|0]);}}
    await tick();await tick();steps++;}
  await tick();await tick();await tick();
  T(!S.some(s=>s.desync),`seed ${seed}: sin desincronización ${S.map(s=>s.lastError).join('|')}`);
  const h=S.map(s=>stateHash(s.g));T(h[0]===h[1]&&h[1]===h[2],`seed ${seed}: mismo estado en los 3 pares`);
  T(S[0].g.winner!=null,`seed ${seed}: la partida termina (pasos ${steps})`);
  console.log(`seed ${seed}: ganador=${S[0].g.winner} acciones=${S[0].n} decisiones ambiguas=${amb}`);
}
// asiento incorrecto: el invitado 1 no puede decidir por el Legend
{const [a1,b1]=MockTransport.pair(),[a2,b2]=MockTransport.pair();const S=[new Session3({seat:0,links:[a1,a2],makeGame:mk(5)}),new Session3({seat:1,links:[b1],makeGame:mk(5)}),new Session3({seat:2,links:[b2],makeGame:mk(5)})];
 let threw=false;const seats=seatsOf(S[0].g);const wrong=S.find(s=>!seats.includes(s.seat));try{await wrong.act({type:'END'});}catch(e){threw=true;}T(threw,'un asiento que no decide no puede actuar');}
console.log(`${ok} ok ${bad} fallos`);process.exit(bad?1:0);
