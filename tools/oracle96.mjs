// ORÁCULO 96 (independiente): clúster FUERZA-COSTE (frases 435-437, 439). Modelo propio desde el texto:
//  F1 (435, 436): para usar una capacidad ACTIVA la unidad gasta tanta Fuerza como su coste; con menos fichas preparadas no puede usarla.
//  F2 (437): coste adicional de 1 por cada ficha de Herida y de Lesión de la unidad.
//  F3 (439): cada capacidad activa se usa como máximo una vez por turno.
//  Coste esperado = coste de la carta + (Herida ? 1 : 0) + Lesiones. Se excluyen unidades con descuentos/pagos alternativos de Fuerza.
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={esc:0,bajo:0,bajoNoOfrece:0,exacto:0,exactoOfrece:0,alto:0,gastoOk:0,reuso:0,wc:0,cero:0,tac:0,exc:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
let s=20269696;const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;};const pick=a=>a[Math.floor(rnd()*a.length)];
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const EXC=/first_discount|cover_discount|pay_force_with_damage|reserve_discount|cost_discount|spend_force_dice|momentum_pay|no_wound_cost|reduce_cost|free_ability|hedged|reserve|submerge/;
const idle=g=>g.pending&&g.pending.type==='ACTIVATION'&&!g.pending.sub&&!g.pending.tac;
function finish(g){let k=0;while(k++<80&&g.pending&&!idle(g)&&g.pending.type==='ACTIVATION'){const la=legalActions(g);const p=la.find(x=>x.type==='TREE_PICK'&&x.id==='stop')||la.find(x=>x.type==='SKIP_CHAR')||la.find(x=>/SKIP|NONE|NO$/.test(x.type))||la.find(x=>/ROLL|TARGET|PICK|CHOOSE/.test(x.type))||la[0];apply(g,p);skipFx(g);}}
const mp=(n,x0,y0)=>Array.from({length:D[n].chars||1},(_,i)=>({x:x0+i*40,y:y0}));
const units=Object.keys(D).filter(n=>(D[n].abilityImpl||[]).some(a=>a.kind==='A'&&a.status==='auto'&&a.impl));
cnt.unidades=units.length;
for(const n of units){
 if(EXC.test(JSON.stringify(D[n].abilityImpl||[]))){cnt.exc++;continue;}
 for(const ab of D[n].abilityImpl.filter(a=>a.kind==='A'&&a.status==='auto'&&a.impl)){
  for(const modo of ['bajo','exacto','alto']){
   const wound=rnd()<0.5,inj=Math.floor(rnd()*(Math.min(2,(+D[n].durability||2)-1)+1));
   const other=pick(Object.keys(D).filter(x=>x!==n&&D[x].chars));
   const g=mkg({seed:1+Math.floor(rnd()*1e6),a:[[n,mp(n,300,300)],[other,mp(other,300,380)]],b:[['B1 Battle Droids',[{x:300,y:346}]],['B2 Battle Droids',[{x:360,y:346}]]],force:5});
   g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];
   act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);
   if(!idle(g)){cnt.tac++;continue;}
   const U=g.players[0].units[n],P=g.players[0];U.wounded=wound;U.injuries=inj;
   const cost=(ab.force||0)+(wound?1:0)+inj;cnt.esc++;if(wound||inj)cnt.wc++;if((ab.force||0)===0)cnt.cero++;
   const f=modo==='bajo'?cost-1:modo==='exacto'?cost:cost+2;
   if(f<0){continue;}
   P.force.max=Math.max(P.force.max,f+1);P.force.cur=f;
   const offered=legalActions(g).filter(x=>x.type==='USE_ABILITY'&&x.id===ab.id&&!x.cov&&!x.pay);
   if(modo==='bajo'){cnt.bajo++;if(offered.length)bad('F1/F2 sin Fuerza preparada suficiente (coste + Herida + Lesiones) no se puede usar la capacidad',{n,ab:ab.name,coste:cost,base:ab.force,wound,inj,fuerza:f});else cnt.bajoNoOfrece++;continue;}
   if(modo==='exacto')cnt.exacto++;else cnt.alto++;
   if(!offered.length)continue;if(modo==='exacto')cnt.exactoOfrece++;
   apply(g,offered[0]);skipFx(g);finish(g);
   const spent=f-P.force.cur;
   if(spent!==cost)bad('F1/F2 la Fuerza gastada es el coste + 1 por Herida + 1 por Lesión',{n,ab:ab.name,gastada:spent,esperada:cost,wound,inj});else cnt.gastoOk++;
   if(idle(g)&&!/"times":[2-9]/.test(JSON.stringify(ab.impl))){cnt.reuso++;if(legalActions(g).some(x=>x.type==='USE_ABILITY'&&x.id===ab.id&&!x.free))bad('F3 una capacidad activa se usa como máximo una vez por turno',{n,ab:ab.name});}
  }}}
if(!units.length)console.log('SIN UNIDADES');
console.log(JSON.stringify({cnt,violaciones:V.length}));console.log(JSON.stringify({violaciones:V.length,detalle:V.slice(0,10)}).slice(0,2500));
