// Auditoría de DECISIONES de la IA: cuántas decisiones opcionales no son aprendibles porque la política no puede distinguir entre las opciones
// (todas las opciones del mismo tipo tienen idéntico vector de características) => comportamiento uniforme/fijo, no autoaprendido.
export const DEC={n:0,byKey:{}};
const same=(a,b)=>{for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-9)return false;return true;};
export const FORCED={};
export function decStat(g,la,F,p,ctx){if(la&&la.length===1){const k=((g.pending||{}).type||'?')+'/'+la[0].type;FORCED[k]=(FORCED[k]||0)+1;}if(!la||la.length<2)return;const pd=g.pending||{};const key=(pd.type||'?');
  const fs=la.map(a=>F.featuresOf(g,a,p,ctx||{}));const groups={};la.forEach((a,i)=>{const k=a.type;(groups[k]=groups[k]||[]).push(i);});
  const rec=DEC.byKey[key]=DEC.byKey[key]||{dec:0,indist:0,tipos:{}};rec.dec++;DEC.n++;
  // indistinguible: existe al menos 2 opciones con idéntico vector (la política las trata igual)
  let ind=false;for(let i=1;i<fs.length&&!ind;i++)for(let j=0;j<i;j++)if(la[i].type===la[j].type&&same(fs[i],fs[j])){ind=true;rec.tipos[la[i].type]=(rec.tipos[la[i].type]||0)+1;if(!DEC.ej)DEC.ej={};const kk=la[i].type;if(!DEC.ej[kk]||DEC.ej[kk].length<2)(DEC.ej[kk]=DEC.ej[kk]||[]).push([la[i],la[j]]);break;}
  if(ind)rec.indist++;}
