// ORÁCULO 108 (independiente): TERRENO-NIVELES (frases 1346, 1347, 1353, 1357) sobre movimientos y Trabado reales.
// N1 (1357, 1347, 1353): la altura de un objeto es la de la parte de terreno sobre la que se solapa (la más alta si hay varias, cada parte con sus propias cualidades), o 0 si no se solapa con ninguna; la altura de la propia miniatura no cuenta. Se mide tras mover de verdad (MOVE_CHAR trepar).
// N2 (1355, 1357, 1346): mismo nivel si la distancia vertical es menor de G2: un enemigo a alcance 2 en la misma posición del plano está Trabado sólo si la parte sobre la que está cada uno difiere en menos de G2 (efecto observable: avanzar se convierte en correr y no se puede trepar).
import {mkg,act,legalActions,apply,D} from './rt.mjs';
const V=[],cnt={n1:0,n1alto:0,n1pila:0,n1suelo:0,n2:0,n2eng:0,n2no:0};
const bad=(p,o)=>{if(V.length<20)V.push({regla:p,...o});};
const G2=76.2,A='B1 Battle Droids',B='B2 Battle Droids';
const skipFx=g=>{let k=0;while(g.pending&&g.pending.type==='EFFECT_OPT'&&k++<8){const la=legalActions(g);apply(g,la.find(x=>x.type==='EFFECT_SKIP')||la[0]);}};
const rect=(x,y,w,h,top,o={})=>({shape:'rect',x,y,w,h,top,...o});
const start=(g,n)=>{g.players[0].deck=[{kind:'unit',unit:n},{kind:'shatterpoint'}];act(g,'REVEAL');skipFx(g);act(g,'ACTIVATE');skipFx(g);};
const inR=(t,x,y)=>x>=t.x&&x<=t.x+t.w&&y>=t.y&&y<=t.y+t.h;
// N1
const PILAS=[[rect(330,270,120,70,150)],[rect(330,270,120,70,150),rect(334,272,112,66,300)],[rect(330,270,120,70,40),rect(350,280,50,50,500,{impassable:true,obstructed:true})],[rect(330,270,120,70,2000)]];
for(let i=0;i<80;i++){
 const T=PILAS[i%PILAS.length].map(p=>({...p}));
 const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[B,[{x:800,y:850}]]],force:5,terrain:T});start(g,A);
 if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;apply(g,{type:'ACTION',action:'MOVE'});
 const ms=legalActions(g).filter(x=>x.type==='MOVE_CHAR');if(!ms.length)continue;
 const onT=ms.filter(x=>T.some(t=>!t.impassable&&inR(t,x.dest.x,x.dest.y)));const m=(i%4<3&&onT.length)?onT[i%onT.length]:ms[i%ms.length];apply(g,m);cnt.n1++;
 const c=Object.values(g.chars).find(c=>c.owner===0);
 const exp=Math.max(0,...T.filter(t=>!t.impassable&&inR(t,c.x,c.y)).map(t=>t.top));
 if(Math.abs((c.z||0)-exp)>1e-6)bad('N1 (1357) la altura del objeto es la de la parte de terreno sobre la que se solapa (0 en el suelo)',{T:T.length,x:c.x,y:c.y,z:c.z,exp,kind:m.kind});
 if(exp>0)cnt.n1alto++;else cnt.n1suelo++;if(T.length>1&&exp>0)cnt.n1pila++;
}
// N2: Trabado según el nivel de cada objeto (parte sobre la que está)
for(const hA of [0,40,70,80,100,150,400])for(const hB of [0,60,150])for(const wounded of [false]){
 const T=[];if(hA)T.push(rect(250,250,100,100,hA));if(hB)T.push(rect(366-30,250,60,100,hB));
 const g=mkg({a:[[A,[{x:300,y:300}]]],b:[[B,[{x:366,y:300}]]],force:5,terrain:T});
 const ca=Object.values(g.chars).find(c=>c.owner===0),cb=Object.values(g.chars).find(c=>c.owner===1);ca.z=hA;cb.z=hB;
 start(g,A);if(!legalActions(g).some(x=>x.type==='ACTION'&&x.action==='MOVE'))continue;
 apply(g,{type:'ACTION',action:'MOVE'});cnt.n2++;
 const ks=[...new Set(legalActions(g).filter(x=>x.type==='MOVE_CHAR').map(x=>x.kind))];
 const same=Math.abs(hA-hB)<G2;
 if(same){cnt.n2eng++;if(ks.includes('advance')||ks.includes('climb'))bad('N2 (1355) mismo nivel (diferencia < G2) y a alcance 2: Trabado, avanzar se convierte en correr',{hA,hB,ks});if(!ks.includes('run'))bad('N2 Trabado puede correr',{hA,hB,ks});}
 else{cnt.n2no++;if(!ks.includes('advance'))bad('N2 (1351-1357) niveles distintos (diferencia mayor que G2): no hay Trabado y se puede avanzar',{hA,hB,ks});}
}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Diferencia exactamente igual a G2 (76,2 mm): el texto dice «menor de G2» = mismo nivel y «superior a G2» = distinto; el igual no está definido y el motor lo trata como mismo nivel (duda anotada).','Sólo terreno rectangular; la regla de la plantilla G2 erguida sobre la misma superficie se modela como diferencia de cotas.']}));
