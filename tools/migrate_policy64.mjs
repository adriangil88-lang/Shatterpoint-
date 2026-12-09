// Migra pesos de políticas al nuevo vector de características (se conserva lo aprendido; los descriptores nuevos empiezan en 0)
import fs from 'fs';
const OLD=35,NEW=86,NBK=24,NKO_OLD=8;
const arr=w=>Array.isArray(w)?w:Object.keys(w).sort((a,b)=>a-b).map(k=>w[k]);
function mig(w,kind){w=arr(w);const dOld=kind==='ko'?OLD+NBK+NKO_OLD:OLD,dNew=kind==='ko'?NEW+NBK+NKO_OLD:NEW;if(w.length!==dOld*4){console.log('SALTA',kind,w.length);return w;}
  const o=new Array(dNew*4).fill(0);for(let k=0;k<4;k++){for(let i=0;i<OLD;i++)o[k*dNew+i]=w[k*dOld+i];if(kind==='ko')for(let i=OLD;i<dOld;i++)o[k*dNew+NEW+(i-OLD)]=w[k*dOld+i];}return o;}
const P='/home/claude/work/ui/data/';
let j=JSON.parse(fs.readFileSync(P+'policy.json'));j.w=mig(j.w,'std');fs.writeFileSync(P+'policy.json',JSON.stringify(j));
j=JSON.parse(fs.readFileSync(P+'policy_le.json'));for(const k of ['cadre','legend'])j[k].w=mig(j[k].w,'std');fs.writeFileSync(P+'policy_le.json',JSON.stringify(j));
j=JSON.parse(fs.readFileSync(P+'policy_ko.json'));for(const k of ['aggressor','sentinel'])j[k].w=mig(j[k].w,'ko');fs.writeFileSync(P+'policy_ko.json',JSON.stringify(j));
console.log('ok');
