// ORÁCULO 68 (independiente, de datos): cantidades de Curar (HEAL) y de «retirar [DAMAGE]N» de TODAS las capacidades automáticas.
// Del texto de la carta se extraen las cantidades por cláusula ([HEAL][HEAL][HEAL] = 3; [HEAL2] = 2; [HEAL] = 1; «remove [DAMAGE]2» = 2) sin leer la implementación;
// de la implementación (impl) se recogen todas las cantidades de curación que declara (claves heal*, op 'heal'/'remove_damage' con n, ops DSL con 'heal').
// Violación: una cantidad del texto que NO aparece en la implementación (y no es el valor implícito 1 de una implementación sin cantidad), o una cantidad en impl que no está en el texto.
import fs from 'fs';
const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url)));
const textQty=t=>{const q=[];let m;const rHeal=/((?:\[HEAL\]){1,6})|\[HEAL(\d)\]/g;while((m=rHeal.exec(t))){q.push(m[1]?m[1].length/6:+m[2]);}
 const rDam=/remove(?:s)?\s+\[DAMAGE\](\d)?/gi;while((m=rDam.exec(t)))q.push(m[1]?+m[1]:1);return q;};
const implQty=o=>{const q=[];let implicit=false;const walk=(x,k)=>{if(Array.isArray(x)){let run=0;for(const y of x){if(y&&y.op&&/^personal/.test(y.op)&&y.token==='HEAL')run++;else{if(run){q.push(run);run=0;}walk(y,k);}}if(run)q.push(run);return;}
  if(x&&typeof x==='object'){const op=x.op||x.type||'';if(/heal|remove_damage|damage_remove/i.test(op)){const n=x.n??x.count??x.amount;if(typeof n==='number')q.push(n);else implicit=true;}
   for(const [kk,v] of Object.entries(x)){if(/heal|remove_damage|damage_remove/i.test(kk)&&!/heal_range/.test(kk)&&typeof v==='number')q.push(v);else if(kk==='dmg'&&typeof v==='number'&&/heal|remove/.test(op))q.push(v);else if(/heal/i.test(kk)&&v===true)implicit=true;walk(v,kk);}}
  else if(typeof x==='string'&&/heal|remove_damage/i.test(x)&&/^(heal|remove_damage|status_heal|focus_dash_heal|heal_to_cond)/i.test(x))implicit=true;};
 walk(o,'');return{q,implicit};};
const V=[],cnt={habilidades:0,conCantidad:0,implicito:0};
for(const n of Object.keys(D))for(const a of D[n].abilityImpl||[]){if(a.status!=='auto'||!a.impl)continue;const T=textQty(a.text||'');if(!T.length&&!/heal|remove_damage/i.test(JSON.stringify(a.impl)))continue;
 cnt.habilidades++;const I=implQty(a.impl),s=JSON.stringify(a.impl);const kind=a.impl.type||'';
 // la curación puede estar implícita en el nombre del tipo (p. ej. focus_dash_heal = «[DASH] y [HEAL][HEAL]» de Bo-Katan) o gestionada por el motor con su número fijo
 if(I.q.length){cnt.conCantidad++;for(const x of T)if(!I.q.includes(x))V.push({n,id:a.id,motivo:'cantidad del texto ausente en impl',texto:T,impl:I.q,tipo:kind});
   for(const x of I.q)if(!T.includes(x))V.push({n,id:a.id,motivo:'cantidad de impl ausente en el texto',texto:T,impl:I.q,tipo:kind});}
 else if(I.implicit||/heal/i.test(kind)||/heal/i.test(s)){cnt.implicito++;if(T.some(x=>x!==1)&&!/focus_dash_heal|status_heal|heal_to_cond|momentum_pay_heal|active_ops|multi/.test(kind+s))V.push({n,id:a.id,motivo:'impl sin cantidad pero el texto cura >1',texto:T,tipo:kind});}
}
// Cantidades fijadas en el motor para los tipos implícitos (el texto de la carta decide el número esperado)
const SRC=n=>fs.readFileSync(new URL('../ui/engine/'+n,import.meta.url),'utf8');
const E=[['Hera 468 retira 3 de daño',SRC('deploy.js'),/Math\.min\(3,T\.damage\)/],['Jyn 396 cura 2',SRC('game.js'),/g\.used\[key\]=1;let h=2;/],
 ['Mace 175 cura 3',SRC('game.js'),/queue:\[M\.id,M\.id,M\.id\]/],['Bo-Katan 32 cura 2',SRC('actions.js'),/fdash:true,fheal:2/],['Obi-Wan 198 cura 3',SRC('actions.js')+SRC('game.js')+SRC('deploy.js')+SRC('attack.js'),/reserve_heal|HEAL\]\[HEAL\]\[HEAL/]];
for(const [k,src,re] of E)if(!re.test(src))V.push({n:k,motivo:'cantidad fija del motor no encontrada/distinta'});
// Mutación: cambiar una cantidad en los datos debe disparar el oráculo
{const M=JSON.parse(JSON.stringify(D));const a=M['Chief Chirpa'].abilityImpl.find(x=>x.id===191);a.impl.die_roll.heal=3;const t=textQty(a.text),i=implQty(a.impl).q;cnt.mutacion_detectada=!i.every(x=>t.includes(x));}
console.log(JSON.stringify({cnt,violaciones:V.length,lista:V.slice(0,30)},null,1));fs.writeFileSync('/tmp/oracle68.json',JSON.stringify(V));process.exit(V.length?1:0);
