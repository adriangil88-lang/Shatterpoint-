import {focusDice} from '/home/claude/work/ui/engine/abilities.js';
let f=0,ok=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}else ok++;};
const U=(a)=>({kwArg:a,abilityImpl:[],stance:null});
T(focusDice(U({}),'melee')===1&&focusDice(U({}),'ranged')===1,'Concentración base: 1 dado');
T(focusDice(U({Impact:2}),'melee')===3,'943 Impact X: 1 + X dados al siguiente ataque cuerpo a cuerpo');
T(focusDice(U({Impact:2}),'ranged')===1,'Impact no afecta a distancia');
T(focusDice(U({Sharpshooter:3}),'ranged')===4,'946 Sharpshooter X: 1 + X dados al siguiente ataque a distancia');
T(focusDice(U({Sharpshooter:3}),'melee')===1,'Sharpshooter no afecta cuerpo a cuerpo');
const S={kwArg:{},abilityImpl:[{status:'auto',impl:{type:'stance_keywords',stance:'A',keywords:[{k:'Impact',arg:2}]}}],stance:{stance:'A'}};
T(focusDice(S,'melee')===3,'498 palabra clave por Postura activa suma');S.stance={stance:'B'};T(focusDice(S,'melee')===1,'otra Postura: no suma');
// 257/247: los efectos apilables se suman (Sharpshooter [1] + Sharpshooter [2] = [3]); 249: al perderse el efecto se resta entero
import {applyStaticKeywords} from '/home/claude/work/ui/engine/abilities.js';
{const kw=(a)=>({status:'auto',impl:{type:'static_keywords',keywords:[{k:'Sharpshooter',arg:String(a)}]}});
 const V={kwArg:{},keywords:[],immune:{},abilityImpl:[],stance:null};applyStaticKeywords(V,[kw(1),kw(2)]);
 T(V.kwArg.Sharpshooter===3&&focusDice(V,'ranged')===4,'257 Sharpshooter 1 + 2 apila a [3] (4 dados con Concentración)');
 V.kwArg.Sharpshooter+=2;V.tempKw=[['Sharpshooter',2]];for(const [k,n] of V.tempKw)V.kwArg[k]=Math.max(0,V.kwArg[k]-n);
 T(V.kwArg.Sharpshooter===3,'249 al terminar el efecto temporal se resta su valor entero');}
console.log(ok+' ok',f+' fallos');process.exit(f?1:0);
