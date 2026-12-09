// Migra los pesos al vector con el nuevo bloque de identidad (NH2=32 dims tras los NG). Lo aprendido se conserva; las dims nuevas empiezan en 0.
import fs from 'fs';
const OLD=86,NH2=32,NB=24,NK=8;const arr=w=>Array.isArray(w)?w:Object.keys(w).sort((a,b)=>a-b).map(k=>w[k]);
function mig(w,ko){w=arr(w);const dO=ko?OLD+NB+NK:OLD,dN=OLD+NH2+(ko?NB+NK:0);if(w.length!==dO*4){console.log('SALTA',w.length);return w;}
  const o=new Array(dN*4).fill(0);for(let k=0;k<4;k++){for(let i=0;i<OLD;i++)o[k*dN+i]=w[k*dO+i];if(ko)for(let i=OLD;i<dO;i++)o[k*dN+NH2+i]=w[k*dO+i];}return o;}
const P='/home/claude/work/ui/data/';
for(const [f,keys,ko] of [['policy.json',null,0],['policy_audit.json',null,0],['policy_le.json',['cadre','legend'],0],['policy_ko.json',['aggressor','sentinel'],1]]){
  fs.copyFileSync(P+f,P+f+'.bak_h2');const j=JSON.parse(fs.readFileSync(P+f));if(keys)for(const k of keys)j[k].w=mig(j[k].w,ko);else j.w=mig(j.w,ko);fs.writeFileSync(P+f,JSON.stringify(j));}
console.log('ok');
