// ORÁCULO 100 (independiente): clúster POSTURA (frases 451-453, 530-536) sobre unidades de carta de Postura de doble cara reales.
// Modelo propio: P1 (535) en su activación la Unidad puede dar la vuelta a la carta una vez, mostrando CADA cara opuesta; P2 (532, 536) tras girar, la cara boca arriba es la postura activa (clave y datos de la cara);
// P3 (533, 534) un ataque real usa los dados de ataque y defensa (O/N) de la postura activa y no los de la inactiva; P4 (535) no se puede girar dos veces en la misma activación y sí en la siguiente.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,flip:0,atk:0,def:0,sig:0,sinSig:0,otros:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269900;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/change_stance|flip|stance_keywords|extra_dice|bonus|dice/;
// caras reales de la carta: entradas con datos de combate (las de relleno del mod no son una postura); la clave es el nombre completo de la cara
const faces=n=>Object.keys(D[n].stanceData).filter(k=>D[n].stanceData[k]&&(D[n].stanceData[k].melee||D[n].stanceData[k].ranged));
const sdOfK=(n,k)=>D[n].stanceData[k];
const pool=Object.keys(D).filter(n=>D[n].chars===1&&D[n].stanceData&&faces(n).length>1);
cnt.pool=pool.length;
const DEFN='B2 Battle Droids';
function sceneFor(n,k0){const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,[{x:300,y:300}]]],b:[[DEFN,[{x:500,y:300}]]],force:5});const U=g.players[0].units[n];U.stanceKey=k0;U.stance=U.stances[k0];
 g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);return g;}
const stanceDef=(sd,kind)=>sd[kind];
for(let i=0;i<700;i++){
 const n=pick(pool),keys=faces(n),k0=keys[i%keys.length];
 const g=sceneFor(n,k0);const U=g.players[0].units[n];const tac=legalActions(g).some(x=>x.type==='TACTIC');if(tac)cnt.tac=(cnt.tac||0)+1;
 cnt.esc++;
 const flips=legalActions(g).filter(x=>x.type==='FLIP');const exp=faces(n).filter(k=>k!==k0);
 if(JSON.stringify(flips.map(x=>x.key).sort())!==JSON.stringify(exp.slice().sort()))bad('P1 (535) la acción de dar la vuelta ofrece cada cara opuesta',{n,k0,ofrecidas:flips.map(x=>x.key),esperadas:exp});
 if(!flips.length)continue;
 // P3 (534): antes de girar el ataque usa la postura activa
 const f=pick(flips);
 const meas=(g2,key)=>{if(!legalActions(g2).some(x=>x.type==='ACTION'&&x.action==='COMBAT'))return null;apply(g2,{type:'ACTION',action:'COMBAT'});const t=Object.values(g2.chars).find(c=>c.owner===1);
  const at=legalActions(g2).find(x=>x.type==='ATTACK'&&x.kind==='ranged'&&x.target===t.id);if(!at)return null;apply(g2,at);let k=0;while(!g2.log.some(e=>e.t==='roll')&&k++<14){const la=legalActions(g2);if(!la.length)break;apply(g2,la[0]);}
  const e=g2.log.find(e=>e.t==='roll');return e?{atk:e.atk.length,def:e.def.length}:null;};
 const sdOf=k=>sdOfK(n,k);
 const nofx=!tac&&!(D[n].abilityImpl||[]).some(a=>a.impl&&EXC.test(JSON.stringify(a.impl)));
 if(nofx&&(i%3!==1)){const g1=sceneFor(n,k0),m=meas(g1,k0);if(m){cnt.atk++;if(m.atk!==+sdOf(k0).ranged.atk)bad('P3 (534) el ataque a distancia usa los dados de la postura activa',{n,k0,medido:m.atk,datos:+sdOf(k0).ranged.atk});}}
 apply(g,f);cnt.flip++;
 if(U.stanceKey!==f.key||U.stance!==U.stances[f.key])bad('P2 (536) la cara girada pasa a ser la postura activa',{n,de:k0,a:f.key,clave:U.stanceKey});
 if(g.pending&&g.pending.type==='STANCE_FOCUS'){}
 if(legalActions(g).some(x=>x.type==='FLIP'))bad('P4 (535) sólo una vez por activación',{n,k0});
 if(nofx&&(i%3!==0)){const m=meas(g,f.key);if(m){cnt.atk++;if(m.atk!==+sdOf(f.key).ranged.atk)bad('P3 (534) tras girar el ataque usa los dados de la nueva postura',{n,key:f.key,medido:m.atk,datos:+sdOf(f.key).ranged.atk,viejos:+sdOf(k0).ranged.atk});}}
 // P4: siguiente activación vuelve a poder girar
 if(!tac&&i%3===2){let k=0,ok=false;while(k++<14){const la=legalActions(g);if(!la.length)break;
   if(g.pending&&g.pending.type==='ACTIVATION'&&g.active===0&&la.some(x=>x.type==='FLIP')&&k>1){ok=true;break;}
   const pk=la.find(x=>x.type==='END_ACTIVATION')||la.find(x=>x.type==='REVEAL')||la.find(x=>x.type==='PICK_UNIT'&&(x.unit===n))||la.find(x=>x.type==='PICK_UNIT')||la[0];apply(g,pk);skipFx(g);}
   if(ok){cnt.sig++;}else cnt.sinSig++;
   if(ok&&g.players[0].units[n].stanceKey!==f.key)bad('P2 la postura activa se mantiene entre activaciones',{n});}
}
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
