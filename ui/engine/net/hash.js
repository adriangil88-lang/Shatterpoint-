// SHA-256 (WebCrypto en navegador y Node ≥ 18) y hash de estado canónico para detectar desincronización.
const subtle=globalThis.crypto&&globalThis.crypto.subtle;
export async function sha256(str){const b=await subtle.digest('SHA-256',new TextEncoder().encode(str));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');}
// «false» se omite igual que «undefined»: una bandera aún sin inicializar (p. ej. exemptWoundCost, que legalActions fija a false) y otra a false son el mismo estado
export function stable(o){if(o===null||typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return'['+o.map(stable).join(',')+']';return'{'+Object.keys(o).sort().filter(k=>o[k]!==undefined&&o[k]!==false&&typeof o[k]!=='function').map(k=>JSON.stringify(k)+':'+stable(o[k])).join(',')+'}';}
// FNV-1a de 32 bits sobre la vista pública del estado (los mazos sólo cuentan por longitud)
export function stateHash(g){
  const pub={rng:g.rngState,turn:g.turn,active:g.active,phase:g.phase,meter:g.meter,chars:g.chars,objectives:g.objectives,winner:g.winner,
    pending:g.pending&&{type:g.pending.type,player:g.pending.player,unit:g.pending.unit,actionsUsed:g.pending.actionsUsed,sub:g.pending.sub&&{action:g.pending.sub.action,queue:g.pending.sub.queue}},
    players:g.players.map(p=>({deckN:p.deck.length,discard:p.discard.map(c=>[c.kind,c.unit]),reserve:p.reserve&&[p.reserve.kind,p.reserve.unit],force:p.force,units:p.units}))};
  const s=stable(pub);let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16);
}
