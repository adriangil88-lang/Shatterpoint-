// Dados de Shatterpoint (reglamento: dado de ataque 8 caras, dado de defensa 6 caras).
// Ataque: 1 Crítico, 3 Impacto, 2 Pericia, 2 Fallo.  Defensa: 2 Bloqueo, 2 Pericia, 2 Fallo.
export const ATK_FACES=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'];
export const DEF_FACES=['BLOCK','BLOCK','XP','XP','MISS','MISS'];
export const rollAttack=(rng,n)=>Array.from({length:n},()=>ATK_FACES[rng.int(8)]);
export const rollDefense=(rng,n)=>Array.from({length:n},()=>DEF_FACES[rng.int(6)]);
// Paso 7 del ataque: cada Bloqueo retira 1 Impacto (no Crítico). Éxitos = Críticos + Impactos restantes.
export function resolveDice(atk,def){
  const blocks=def.filter(f=>f==='BLOCK').length;
  let hits=atk.filter(f=>f==='HIT').length, crits=atk.filter(f=>f==='CRIT').length;
  hits=Math.max(0,hits-blocks);
  return{crits,hits,successes:crits+hits,atkXP:atk.filter(f=>f==='XP').length,defXP:def.filter(f=>f==='XP').length};
}
