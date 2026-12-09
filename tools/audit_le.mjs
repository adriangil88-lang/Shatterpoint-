// Auditoría de Legendary Encounters con partidas aleatorias (acciones legales al azar): no debe haber excepciones ni atascos.
import fs from 'fs';
import {mk,legalActions,apply} from './rt.mjs';
import {newLEGame,startLE} from '/home/claude/work/ui/engine/le.js';
const LU=JSON.parse(fs.readFileSync('/home/claude/work/data/le_units.json'));
const lu=(n,id,pos)=>{const d=LU[n];const st=d.stanceData.A;return{id,name:n,stamina:d.stamina,durability:d.durability,chars:pos.length,tags:d.tags,role:d.minion?'Minion':'Primary',abilityImpl:[],stances:{A:st},stance:st,positions:pos,minion:!!d.minion};};
const orders=JSON.parse(fs.readFileSync('/home/claude/work/data/le_anakin_orders_raw.json')).cards.map(c=>({name:c.n,refresh:c.refresh,copies:typeof c.copies==='number'?c.copies:(c.n==='Into the Fray'?3:1)}));
const N=+process.argv[2]||40,MAXA=4000;
const names=['General Obi-Wan Kenobi','Nossor Ri','Stormtroopers','B1 Battle Droids','Jedi Master Kit Fisto','Rebel Commandos','Shoretroopers','Wicket, Intrepid Warrior'];
function rnd(seed){let s=seed>>>0||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const res={cadre:0,legend:0,stuck:0,err:0,turns:[]};const errs=new Set();
for(let i=0;i<N;i++){
  const mission=i%2?'guests':'entrance',r=rnd(1000+i);
  const pos=(k)=>[{x:80+k*130,y:40+r()*30}];
  const mkC=(off)=>({force:4,units:names.slice(off,off+4).map((n,k)=>mk(n,[{x:60+k*150+off*20,y:40+off*10}]))});
  const seen=new Set();let g;try{
    g=newLEGame({seed:i+1,mission,cadres:[mkC(0),mkC(4)],legend:{legendId:'anakin',force:7,units:[lu('Anakin Skywalker, General of the Republic','anakin',[{x:450,y:850}]),lu('501st Clone Veteran','v501',[{x:400,y:850},{x:500,y:850}])],orders}});
    startLE(g);if(process.env.WEAK)for(const u of Object.values(g.players[1].units))if(u.id!=='anakin'&&!u.virtual&&u.stamina)u.damage=u.stamina-1;
    let n=0;while(g.winner==null&&n<MAXA){const la=legalActions(g);if(!la.length){res.stuck++;errs.add(`atascado ${mission} ${g.phase} ${g.pending&&g.pending.type}`);break;}
      // sesgo: preferir acciones distintas de END para que pasen cosas, pero terminar siempre que sea posible tras cierto número
      const pick=la[Math.floor(r()*la.length)];apply(g,pick);n++;for(const l of g.log.slice(-12)){if(seen.has(l))continue;seen.add(l);const t=l.text||'';if(/Hero of the Republic/.test(t))res.hero=(res.hero||0)+1;if(/queda Herida/.test(t)&&/501|Clone|Droid|Trooper|Minion/i.test(t))res.minW=(res.minW||0)+1;if(/Suppressing Fire/.test(t))res.sf2=(res.sf2||0)+1;if(/retira la ficha de Control del cadre/.test(t))res.sfRemoved2=(res.sfRemoved2||0)+1;}}
    if(g.winner==null&&n>=MAXA){res.stuck++;errs.add(`sin fin ${mission} turn ${g.turn} victoria ${g.le.victory.pos}`);}
    else if(g.winner===0)res.cadre++;else if(g.winner===1)res.legend++;
    res.turns.push(g.le.round);res.sf=(res.sf||0)+g.log.filter(l=>l.text&&/Suppressing Fire/.test(l.text)).length;res.sfRemoved=(res.sfRemoved||0)+g.log.filter(l=>l.text&&/retira la ficha de Control del cadre/.test(l.text)).length;res.hero=(res.hero||0)+(g.le.heroUsed!==undefined?1:0);
  }catch(e){res.err++;errs.add(String(e.message).slice(0,120)+" @ "+String(e.stack).split("\n")[1]);}
}
if(process.env.HERO)console.log("hero triggers",res.hero||0);
console.log(JSON.stringify({...res,turns:undefined,mediaRondas:res.turns.length?(res.turns.reduce((a,b)=>a+b,0)/res.turns.length).toFixed(1):0}));
console.log([...errs].join('\n')||'sin errores');
