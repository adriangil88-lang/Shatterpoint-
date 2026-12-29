// Oráculo 165 — Pago de Fuerza en Key Operations (fpay.js / momOk / fok) con MODELO PROPIO.
// Texto: carta 396 Jyn Erso «The Time to Fight Is Now» (Unidad aliada Rebel Alliance, si no hay Fuerza lista puede gastar 1 Momentum); Ventaja «Reckless»
// (DOC18: la Unidad que fuera a gastar Fuerza puede añadir 1 Momentum al Struggle Tracker); KO p.5: el Aggressor que «gasta Momentum» AÑADE 1 a cualquier lado,
// el Sentinel RETIRA 1 de cualquier lado; cada lado tiene 8 casillas; fuera de Key Operations no existe esta sustitución.
import {mkg,D} from './rt.mjs';
import {fok,fpay,momOk} from '../ui/engine/fpay.js';
let seed=+process.env.SEED||165;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};const RI=n=>Math.floor(R()*n);
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const JYN='Jyn Erso, Stardust';
const REB=['Ahsoka Tano, Fulcrum','Bodhi Rook','Boushh (Leia Organa)','Baze Malbus and Chirrut Imwe'];
const NON=['104th Wolfpack Troopers','212th Clone Troopers','501st Clone Troopers','Ahsoka Tano, Jedi No More','Aqua Droids'];
const tagsOf=n=>D[n].tags||[];
for(const n of REB)if(!tagsOf(n).includes('Rebel Alliance'))throw new Error('pool Rebel '+n);
for(const n of NON)if(tagsOf(n).includes('Rebel Alliance'))throw new Error('pool no Rebel '+n);
const fillDom=(p,n)=>{const s=p===0?1:-1;const a=[];for(let k=8;k>=9-n;k--)a.push(s*k);return a;};
for(let it=0;it<6000;it++){
  const ko=R()<.8,agg=RI(2),p=RI(2);
  const rebel=R()<.5,uname=(rebel?REB:NON)[RI(rebel?4:5)];
  // Jyn: ausente / viva aliada / derrotada / sólo en el rival
  const jyn=['no','vivo','derrotada','rival'][RI(4)];
  const mine=[[uname,[{x:300,y:300}]]];if(jyn==='vivo'||jyn==='derrotada')mine.push([JYN,[{x:350,y:300}]]);
  const theirs=[['B1 Battle Droids',[{x:700,y:700}]]];if(jyn==='rival')theirs.push([JYN,[{x:750,y:700}]]);
  const g=mkg(p===0?{a:mine,b:theirs,extra:ko?{mode:'keyops',aggressor:agg}:{}}:{a:theirs,b:mine,extra:ko?{mode:'keyops',aggressor:agg}:{}});
  const P=g.players[p],U=P.units[uname];if((U.tags||[]).includes('Rebel Alliance')!==rebel)viol('pool','etiquetas de '+uname);
  if(jyn==='derrotada')P.units[JYN].defeated=true;
  const reck=R()<.3;if(reck)U.advs=['Reckless'];
  if(ko){g.meter.dom[0]=fillDom(0,RI(10)>8?8:RI(9));g.meter.dom[1]=fillDom(1,RI(10)>8?8:RI(9));g.meter.struggle=R()<.3;}
  const cost=RI(5);P.force.cur=RI(5);
  // ---- modelo ----
  const isAgg=ko&&p===g.aggressor;
  const sides=!ko?[]:isAgg?[0,1].filter(s=>g.meter.dom[s].length<8):[0,1].filter(s=>g.meter.dom[s].length>0);
  const jynOk=jyn==='vivo';
  const momM=ko&&sides.length>0&&(reck||(rebel&&jynOk));
  const fokM=P.force.cur>=cost||(cost>0&&momM);
  if(!!momOk(g,P,U)!==momM)viol('momOk',`ko=${ko} agg=${agg} p=${p} ${uname} jyn=${jyn} reck=${reck} sides=${sides} motor=${momOk(g,P,U)} modelo=${momM}`);
  if(!!fok(g,P,U,cost)!==fokM)viol('fok',`cost=${cost} force=${P.force.cur} motor=${fok(g,P,U,cost)} modelo=${fokM}`);
  c('fok');
  if(!fokM)continue;
  const f0=P.force.cur,mq0=(g.momQueue||[]).length,aq0=(g.advQ||[]).length;
  fpay(g,P,U,cost);
  const mq=(g.momQueue||[]).length-mq0,aq=(g.advQ||[]).length-aq0;
  if(f0>=cost){
    if(P.force.cur!==f0-cost)viol('fpay-fuerza',`cost=${cost} ${f0}→${P.force.cur}`);
    if(mq!==0)viol('fpay-mom-sobra','con Fuerza suficiente se encoló Momentum');
    const askM=cost>0&&reck&&ko&&sides.length>0;
    if((aq===1)!==askM)viol('fpay-reckless-pregunta',`cost=${cost} reck=${reck} ko=${ko} sides=${sides.length} advQ+${aq}`);
    c('paga-fuerza');
  }else{
    if(P.force.cur!==f0)viol('fpay-fuerza-sin-fuerza',`se gastó Fuerza insuficiente ${f0}→${P.force.cur}`);
    if(mq!==1)viol('fpay-sin-momentum',`sin Fuerza: momQueue +${mq}`);
    else{const s=g.momSrc[g.momSrc.length-1];const want=isAgg?'add':'remove';if(s.mode!==want||s.kind!=='spend')viol('fpay-modo',`p=${p} agg=${agg} modo=${s.mode} kind=${s.kind} esperado ${want}`);}
    c('paga-momentum');}
}
if(cnt['paga-momentum']<500||cnt['paga-fuerza']<1500)viol('muestra',JSON.stringify(cnt));
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Sólo la sustitución de Fuerza por Momentum (fpay/fok/momOk); la elección del lado y la ventana ADV_ASK de Reckless se miden en test_adv_reckless y oráculos 47-50.','Jyn se modela como Unidad aliada viva con la capacidad; no se prueba el efecto de curación que acompaña.']}));
