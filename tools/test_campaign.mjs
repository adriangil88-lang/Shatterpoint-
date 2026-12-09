import {newCampaign,nextOperation,recordResult,unlockTiers,rollUnlock,unlock,setActive,activeAdvantages,PACKS} from '/home/claude/work/engine/campaign.js';
let f=0;const T=(c,m)=>{if(!c){f++;console.log('FALLO',m);}};
const vets=[{unit:'A',role:'Primary'},{unit:'B',role:'Secondary'}];
const mk=(ag=0)=>newCampaign({ops:['O1','O2','O3'],lastChance:'LCO',aggressor:ag,vets});
const rng=seq=>{let i=0;return{int:n=>seq[i++%seq.length]%n};};
// tabla de progresión (p.9): fila 1: Op1(A) Op2(S) LCO(A) Op3
let c=mk();T(nextOperation(c).name==='O1','empieza por Operación 1');
recordResult(c,true);T(nextOperation(c).name==='O2','Agg gana Op1 → Op2');
recordResult(c,false);T(nextOperation(c).kind==='lco','Agg pierde Op2 → Última Oportunidad en lugar de Op3');
recordResult(c,true);T(nextOperation(c).name==='O3','Agg gana LCO → Op3');
recordResult(c,true);T(c.concluded&&c.victor===0&&c.degree==='Desperate Victory','fin con 1 derrota: Desperate Victory (Agg)');
// fila 2: Op1(S) LCO(A) Op2(A) Op3
c=mk();recordResult(c,false);T(nextOperation(c).kind==='lco','Agg pierde Op1 → LCO');recordResult(c,true);T(nextOperation(c).name==='O2','LCO ganada → Op2');
recordResult(c,true);T(nextOperation(c).name==='O3','Op2 → Op3');recordResult(c,true);T(c.concluded&&c.degree==='Desperate Victory','fila 2 termina con Desperate');
// fila 3: Op1(A) Op2(A) Op3(A) → Heroic
c=mk();recordResult(c,true);recordResult(c,true);recordResult(c,true);T(c.concluded&&c.degree==='Heroic Victory'&&c.victor===0,'fila 3: Heroic Victory');
T(nextOperation(c)===null,'sin siguiente Operación al concluir');
// fila 4: Op1(S) LCO(S) → Lockdown (Sentinel)
c=mk(1);recordResult(c,false);recordResult(c,false);T(c.concluded&&c.victor===0&&c.degree==='Lockdown Victory','fila 4: Lockdown (gana el Sentinel = jugador 0 si Agg=1)');
// segunda derrota concluye aunque queden Operaciones
c=mk();recordResult(c,true);recordResult(c,false);recordResult(c,true);recordResult(c,false);T(c.concluded&&c.degree==='Lockdown Victory','dos derrotas concluyen la Campaña');
// Experiencia: 1 por ganar, 2 por perder; se conserva al desbloquear
c=mk();recordResult(c,true);T(c.players[0].xp===1&&c.players[1].xp===2,'XP: Agg gana: Agg+1, Sentinel+2');
// desbloqueo: no antes de la 1ª Operación; Tier con XP ≥ coste
let c2=mk();T(unlockTiers(c2,0).length===0,'sin desbloqueo antes de la 1ª Operación');
T(JSON.stringify(unlockTiers(c,0))==='[1]'&&JSON.stringify(unlockTiers(c,1))==='[1,2]','Tiers elegibles por XP');
// 2 dados de defensa: resultados distintos → Ventajas de esas caras; iguales → cualquiera del Tier
const rl=rollUnlock(c,1,2,rng([0,2]));// BLOCK(0), XP(2)
T(rl.dice[0]==='BLOCK'&&rl.dice[1]==='XP'&&rl.choices.sort().join()==='Driven,Vendetta','dados distintos: Ventajas de esas dos caras (Savvy Guard Tier 2: E Vendetta, F Driven)');
const rs=rollUnlock(c,1,2,rng([0,1]));T(rs.dice[0]==='BLOCK'&&rs.dice[1]==='BLOCK'&&rs.choices.length===3,'dados iguales: cualquier Ventaja bloqueada del Tier');
unlock(c,1,2,'Driven',rl);
// máximo 2 Ventajas por Tier
const rl2=rollUnlock(c,1,2,rng([0,1]));unlock(c,1,2,'Vendetta',rl2);T(!unlockTiers(c,1).includes(2),'un Tier con 2 Ventajas desbloqueadas no es elegible');
// la Experiencia no se gasta
T(c.players[1].xp===2,'la Experiencia se conserva al desbloquear');
// Ventaja Activa
setActive(c,1,'Driven');T(activeAdvantages(c,1).join()==='Driven','Ventaja Activa');
let thrown=false;try{setActive(c,1,'Imposing')}catch(e){thrown=true}T(thrown,'sólo puede ser Activa una Ventaja desbloqueada');
// Tier 4: desbloquea una de Tier N y queda activa en la siguiente Operación además de la elegida
let c3=mk();for(let i=0;i<2;i++){c3.players[0].xp=4;}recordResult(c3,true);c3.players[0].xp=4;
const r4=rollUnlock(c3,0,4,rng([0,2]));T(r4.bonus&&r4.choices.length===6&&r4.choices.includes('Covert Operations')&&r4.choices.includes('Vendetta')&&!r4.choices.includes('Deft'),'Tier 4 (Veteran Operative): E→elige de Tier 1, F→elige de Tier 2');
unlock(c3,0,4,'Vendetta',r4);T(activeAdvantages(c3,0).includes('Vendetta'),'Tier 4: activa en la siguiente Operación además de la elegida');
recordResult(c3,true);T(!activeAdvantages(c3,0).includes('Vendetta'),'sólo dura esa Operación');
// Tier 5 (sólo Sentinel): elige cualquiera sin tirar
let c5=mk();recordResult(c5,true);c5.players[1].xp=5;const r5=rollUnlock(c5,1,5,rng([0]));T(r5.dice===null&&r5.choices.length===9,'Tier 5: elige cualquier Ventaja sin tirar');
T(!PACKS.veteran_operative.tiers.some(t=>t.xp===5),'Veteran Operative no tiene Tier 5');
// Veterano: sólo Primaria o Secundaria
let bad=false;try{newCampaign({ops:['a','b','c'],lastChance:'l',aggressor:0,vets:[{unit:'x',role:'Supporting'},vets[1]]})}catch(e){bad=true}T(bad,'Veterano de Apoyo no permitido');
console.log(f?'FALLOS '+f:'campañas KO: todo OK');process.exit(f?1:0);
