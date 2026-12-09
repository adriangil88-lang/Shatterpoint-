// Cartas de Táctica de Batalla (se incluyen en el Mazo de Órdenes). Texto leído de las imágenes oficiales de las cartas (shatterpointdb.com).
// Efecto: al revelarla se resuelve y luego se revela otra carta de Orden. No son cartas de Orden de Unidad (no pueden ir a la reserva).
export const BT_CARDS={
 PRIM:{name:'Trampas Ewok (Artificio primitivo)',text:'Elige un objetivo Activo y tira un dado de ataque: CRIT: cada Unidad enemiga que disputa el objetivo gana INMOVILIZADO; luego empuja Alcance 2 alejándolo del objetivo a cada personaje enemigo que lo disputa; cada personaje empujado sufre 2 de daño. HIT: cada personaje enemigo que disputa el objetivo sufre 2 de daño. XP: cada Unidad enemiga que lo disputa gana INMOVILIZADO y sufre 2 de daño. MISS: cada personaje enemigo que lo disputa gana INMOVILIZADO.',
  ops:[{op:'choose_obj',active:true,any:true},{op:'bt_traps'}]},
 GS_TURN:{name:'Vuelve su fuerza contra ellos (Gran Estrategia)',text:'Elige y resuelve uno de los siguientes efectos.',modes:[
  {id:'a',label:'A: durante la activación de la siguiente Unidad, la primera vez que un personaje aliado Galactic Empire ataque en una acción de combate contra un objetivo que disputa un objetivo Activo, puede añadir un resultado XP a su tirada de ataque por cada resultado XP de la tirada de defensa; si lo hace, tras la acción la Unidad activa gana EXTENUADO. Puedes activar una Unidad de la reserva en lugar de revelar la siguiente carta.',ops:[{op:'bt_flag'},{op:'bt_xp_buff'}]},
  {id:'b',label:'B: un personaje aliado puede hacer ADVANCE (si es Galactic Empire, Mercenary o Bounty Hunter puede en su lugar hacer REPOSITION); después gana EXTENUADO.',ops:[{op:'choose',what:{rel:'allied'}},{op:'move',move:'advance',who:{scope:'chosen'},one:true},{op:'bt_strain_chosen'}]}]},
 GS_BRUTAL:{name:'A veces la brutalidad sirve a un propósito (Gran Estrategia)',text:'Elige y resuelve uno de los siguientes efectos.',modes:[
  {id:'a',label:'A: elige un objetivo Activo a Alcance 5 de Thrawn. Cada personaje a Alcance 2 de ese objetivo puede hacer DASH. Luego cada Unidad a Alcance 2 de ese objetivo sufre 2 de daño y retira todas sus fichas de Resguardo. Puedes activar una Unidad de la reserva en lugar de revelar la siguiente carta.',ops:[{op:'bt_flag'},{op:'choose_obj',active:true,range:5},{op:'area_dash',range:2},{op:'area_dmg_cover',range:2,n:2}]},
  {id:'b',label:'B: elige un personaje enemigo y una Unidad aliada Galactic Empire de apoyo. La Unidad puede sufrir 2 de daño; si lo hace, cada personaje de la Unidad puede hacer DASH hacia el personaje enemigo elegido.',ops:[{op:'choose',what:{rel:'enemy'},store:'foe'},{op:'choose',what:{rel:'allied',unit:true,tags:['Galactic Empire'],role:['Supporting']}},{op:'bt_gs2b'}]}]},
 GS_RESULTS:{name:'Espero resultados, no perfección (Gran Estrategia)',text:'Elige y resuelve uno de los siguientes efectos.',modes:[
  {id:'a',label:'A: durante la activación de la siguiente Unidad aliada, gana la capacidad «Apuesta temeraria» (activa): elige un personaje aliado y un personaje enemigo con el que esté Enzarzado; empuja al enemigo Alcance 2 alejándolo del aliado y luego el aliado sufre 3 de daño. Puedes activar una Unidad de la reserva en lugar de revelar la siguiente carta.',ops:[{op:'bt_flag'},{op:'bt_grant_gambit'}]},
  {id:'b',label:'B: elige una Unidad aliada Galactic Empire de apoyo o secundaria. Cada personaje de la Unidad puede hacer DASH y luego la Unidad pierde todas sus fichas de Resguardo.',ops:[{op:'choose',what:{rel:'allied',unit:true,tags:['Galactic Empire'],role:['Supporting','Secondary']}},{op:'dash_chosen_unit_all'},{op:'bt_cover_chosen'}]}]}
};
export function btDeckCards(pl){
  const out=[];
  let one=null; // Apéndice D (2026): sólo las Tácticas de Batalla de UNA Unidad pueden ir en el Mazo de Órdenes (pl.btUnit, o la primera que las aporte)
  for(const u of pl.units||[]){const ab=(u.abilityImpl||[]).find(a=>a.impl&&a.impl.type==='battle_tactics');if(!ab)continue;
    if(pl.btUnit?pl.btUnit!==u.id:(one&&one!==u.id))continue;one=u.id;
    const all=ab.impl.cards,pick=(pl.btCards&&pl.btCards[u.id])||all.slice(0,ab.impl.max);
    for(const c of pick.filter(x=>all.includes(x)).slice(0,ab.impl.max))out.push({kind:'bt',card:c,src:u.id});}
  return out;}

// Capacidad Activa temporal concedida por «Espero resultados, no perfección» (A)
export const GAMBIT={id:'bt_gambit',name:'Apuesta temeraria',kind:'A',status:'auto',force:0,text:'Elige un personaje aliado y un personaje enemigo Enzarzado con él. Empuja al enemigo Alcance 2 alejándolo del aliado; luego el aliado sufre 3 de daño.',
  impl:{type:'active_ops',ops:[{op:'bt_pair'},{op:'push',n:2,dir:'away'},{op:'bt_own_damage',n:3}]}};
