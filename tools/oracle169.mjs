// Oráculo 169 — nº de personajes y rol de las Unidades, y coherencia estructural de las tablas de dados de las Posturas.
// Fuente visual: cartas de lista de DOC50 v1.3/v1.4 (rol y nº de personajes impresos): Bo-Katan Secondary(1), Clan Kryze Supporting(2), Hondo Primary(1), Bounty Hunters Supporting(2), ES-04 Secondary(1).
import {mkg,D} from './rt.mjs';
const V=[];const viol=(id,m)=>{if(V.length<40)V.push(id+' '+m);};const cnt={};const c=k=>{cnt[k]=(cnt[k]||0)+1;};
const pin={'Bo-Katan Kryze':['Secondary',1],'Clan Kryze Mandalorians':['Supporting',2],'Hondo, Honest Businessman':['Primary',1],'Bounty Hunters':['Supporting',2],'ES-04, Firebrand':['Secondary',1]};
for(const [n,[r,k]] of Object.entries(pin)){const d=D[n];if(!d){viol('sin-unidad',n);continue;}if(d.role!==r||d.chars!==k)viol('rol',`${n}: datos ${d.role}/${d.chars} carta ${r}/${k}`);c('pin');}
const rng=s=>{const m=/^(\d+)(?:-(\d+)|(\+))?$/.exec(s);if(!m)return null;return [+m[1],m[3]?Infinity:(m[2]?+m[2]:+m[1])];};
const tabOk=(t,n,w)=>{ // filas consecutivas desde 1, sin huecos ni solapes, la última abierta (+)
  let next=1;for(let i=0;i<t.length;i++){const r=rng(t[i][0]);if(!r){viol('fila',`${n} ${w}: ${t[i][0]}`);return;}
    if(r[0]!==next)viol('hueco',`${n} ${w}: fila ${t[i][0]} esperaba ${next}`);
    if(r[1]===Infinity&&i!==t.length-1)viol('abierta',`${n} ${w}`);next=r[1]+1;}
  if(t.length&&rng(t[t.length-1][0])[1]!==Infinity)viol('cierre',`${n} ${w}: la última fila no es abierta`);c('tabla');};
for(const n in D){const d=D[n];c('unidad');
  const ok=(d.role==='Supporting'&&(d.chars===1||d.chars===2))||(['Primary','Secondary'].includes(d.role)&&d.chars===1);if(!ok)viol('rol-chars',`${n}: ${d.role}/${d.chars}`);
  for(const [k,s] of Object.entries(d.stanceData||{})){c('postura');
    if(s.ranged&&s.ranged.table)tabOk(s.ranged.table,n+' '+k,'ataque a distancia');
    if(s.melee&&s.melee.table)tabOk(s.melee.table,n+' '+k,'cuerpo a cuerpo');
    if(s.defense&&s.defense.table)tabOk(s.defense.table,n+' '+k,'defensa');}
  // el motor crea tantos personajes como indica la carta (cada personaje parte con la Stamina de la carta)
}
for(const n of ['Chewie','B1 Battle Droids','Bounty Hunters','Del Meeko, Inferno Squad','Hondo, Honest Businessman']){
  const g=mkg({a:[[n,[{x:300,y:300},{x:340,y:300}].slice(0,D[n].chars)]],b:[['B2 Battle Droids',[{x:700,y:700}]]],force:3});
  const U=Object.values(g.players[0].units)[0];const nc=U.chars;if(nc!==D[n].chars||U.role!==D[n].role||(U.characters||[]).length!==D[n].chars)viol('motor',`${n}: motor ${nc} carta ${D[n].chars}`);c('motor');}
console.log(JSON.stringify({cnt,violaciones:V.length,V,limites:['Rol y nº de personajes: sólo 5 unidades con carta de lista visible en DOC50 verificadas contra imagen; las demás quedan con coherencia estructural (Primary/Secondary=1, Supporting=1-2). Las imágenes de la carta de peana (campo card/cardBack) son URLs remotas de TTS y no están en el repositorio.','Valores de dados de cada Postura no comparados con la imagen (no hay copia local); sólo se comprueba que las filas de cada tabla cubran 1..∞ sin huecos ni solapes.']}));
