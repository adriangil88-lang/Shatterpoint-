// «One With the Force» (AMG, 07/02/2024): evento de juego organizado. Reglas 2 págs.
// Implementado: Resonance Abilities (6, Primary), Code Deck/Code Tracker (2 de las 5 cartas aparecen impresas en el reglamento; las otras 3 NO están en ningún PDF
// proporcionado → no se inventan), Resonance Tracker y Allegiance (progresión entre partidas) y reparto de premios.
// Glifos (leídos de la imagen): ⧓=FALLO (MISS) · ◆=PERICIA (XP) · copa/⬥=CRÍTICO · ✚=CURAR · daño=Q.
const announce=(g,t)=>g.log.push({t:'announce',text:t});

export const RESONANCE={
  Compassion:{side:'light',text:'Cuando otro personaje aliado a G3 sufre daño por un ataque, tras resolver el efecto, un personaje de esta Unidad puede curar 1 por cada resultado de FALLO de la tirada de defensa.'},
  Control:{side:'light',text:'Cuando reveles una Carta de Punto de fractura, si la Carta de Orden de esta Unidad está en el Mazo de Órdenes, puedes buscarla en tu Mazo de Órdenes y revelarla en su lugar. Luego baraja el Mazo de Órdenes.'},
  Calm:{side:'light',text:'Mientras la Carta de Orden de esta Unidad esté en el Mazo de Órdenes o en reserva, los personajes de esta Unidad añaden 1 resultado de PERICIA a sus tiradas de defensa.'},
  Passion:{side:'dark',text:'Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, añade 1 resultado CRÍTICO a la tirada de ataque.'},
  Malice:{side:'dark',text:'Cuando un personaje de esta Unidad hace un ataque contra una Unidad cuya Carta de Orden está en el Mazo de Órdenes o en reserva, puede repetir hasta dos resultados de FALLO de la tirada de ataque.'},
  Hate:{side:'dark',text:'Cuando un personaje de esta Unidad fuera a hacer un ataque de 5 dados, puede atacar en su lugar con todo su atributo de ataque.'}};

// Cartas de Código impresas en el reglamento (cada una: una capacidad de Lado Luminoso y otra de Lado Oscuro).
export const CODE_CARDS=[
  {id:'emotion_peace',
   light:{name:'There Is No Emotion, There Is Peace',timing:'attack',text:'Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, antes de tirar los dados, esta Unidad puede usar esta capacidad. Quita 1 dado de la tirada de ataque. Tras resolver el ataque, un personaje de esta Unidad puede curar 1 por cada resultado de FALLO de la tirada de ataque.'},
   dark:{name:'Peace Is a Lie, There Is Only Passion',timing:'attack',text:'Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, antes de tirar los dados, esta Unidad puede usar esta capacidad. Añade dos dados a la tirada de ataque. Tras resolver el ataque, esta Unidad sufre 1 de daño por cada resultado de FALLO de la tirada de ataque.'}},
  {id:'knowledge_strength',
   light:{name:'There Is No Ignorance, There Is Knowledge',timing:'defense',text:'Cuando un personaje de esta Unidad se defiende, antes de tirar los dados, esta Unidad puede usar esta capacidad. El personaje que se defiende puede cambiar su Postura activa, si puede; luego añade 1 dado a su tirada de defensa.'},
   dark:{name:'Through Passion, I Gain Strength',timing:'attack',text:'Cuando un personaje de esta Unidad hace un ataque como parte de una acción de combate, antes de tirar los dados, esta Unidad puede usar esta capacidad. Antes de modificar la tirada de ataque, quita todos los dados con resultado CRÍTICO y añade 1 de daño a la Reserva de Daño por cada dado quitado así.'}}];

const impls=ab=>ab.impl&&ab.impl.type==='multi'?ab.impl.parts:(ab.impl?[ab.impl]:[]);
export const hasPart=(U,t)=>(U.abilityImpl||[]).some(ab=>ab.status==='auto'&&impls(ab).some(i=>i.type===t));
// la Carta de Orden de la Unidad está en el Mazo de Órdenes o en reserva (no revelada ni descartada ni retirada)
export const cardInDeckOrReserve=(g,owner,unitId)=>{const P=g.players[owner];
  if(P.reserve&&P.reserve.unit===unitId)return true;
  if(P.revealed&&P.revealed.unit===unitId)return false;
  if(P.discard.some(c=>c.unit===unitId)||P.removed.some(c=>c.unit===unitId))return false;
  return P.deck.some(c=>c.unit===unitId);};
const IMPL={
  Calm:{type:'cond_def_face',face:'XP',cond:{card_in_deck_or_reserve:true}},
  Passion:{type:'owtf_passion'},Malice:{type:'owtf_malice'},Hate:{type:'owtf_hate'},
  Compassion:{type:'owtf_compassion'},Control:{type:'owtf_control'}};

// cfg = [null|{side:'light'|'dark', resonance:'Calm'|…, allegiance?:'light'|'dark', code?:true, tracker?:{light,dark}}, …] (índice = jugador)
export function attachOwtf(g,cfg){
  if(!cfg)return;g.owtf=[null,null];
  cfg.forEach((c,p)=>{if(!c)return;
    const R=RESONANCE[c.resonance];
    if(c.allegiance&&c.side!==c.allegiance)throw new Error('Con Allegiance sólo se puede elegir ese Lado de la Fuerza como Resonancia primaria');
    if(R&&R.side!==c.side)throw new Error('La Resonancia '+c.resonance+' es del Lado '+R.side);
    const S={side:c.side,resonance:c.resonance||null,allegiance:c.allegiance||null,deck:[],revealed:null,discard:[],tracker:{light:0,dark:0}};
    if(R){for(const U of Object.values(g.players[p].units)){if(U.role!=='Primary')continue;
      U.abilityImpl=[...(U.abilityImpl||[]),{id:'owtf:'+c.resonance,name:c.resonance,kind:'I',status:'auto',owtf:true,text:R.text,impl:IMPL[c.resonance]}];}
      announce(g,`Jugador ${p+1}: Resonancia primaria ${c.side==='light'?'Lado Luminoso':'Lado Oscuro'} · «${c.resonance}» aplicada a sus Unidades Primarias.`);}
    if(c.code)S.deck=CODE_CARDS.map(x=>x.id);
    g.owtf[p]=S;});
}
const codeById=id=>CODE_CARDS.find(c=>c.id===id);
// «Después de revelarse la primera Carta de Confrontación»: baraja el Mazo de Códigos y revela la superior. Al final de cada Turno, si no hay carta revelada, revela otra (refrescando el mazo si hace falta).
export function codeReveal(g,p,rng){const S=g.owtf&&g.owtf[p];if(!S||S.revealed||(!S.deck.length&&!S.discard.length))return;
  if(!S.deck.length){S.deck=S.discard;S.discard=[];}
  if(rng)for(let i=S.deck.length-1;i>0;i--){const j=rng.int(i+1);[S.deck[i],S.deck[j]]=[S.deck[j],S.deck[i]];}
  S.revealed=S.deck.shift()||null;if(S.revealed)announce(g,`Jugador ${p+1} revela su Carta de Código «${codeById(S.revealed).light.name} / ${codeById(S.revealed).dark.name}».`);}
export function owtfStart(g,rng){if(!g.owtf)return;for(const p of [0,1]){const S=g.owtf[p];if(S&&S.deck.length&&!S.started){S.started=true;codeReveal(g,p,rng);}}}
export function owtfEndTurn(g,p,rng){if(!g.owtf||!g.owtf[p])return;codeReveal(g,p,rng);}
// Opciones de capacidad de Código utilizables (una vez por Turno, cualquier Unidad aliada)
export function codeOptions(g,p,timing){const S=g.owtf&&g.owtf[p];if(!S||!S.revealed||(g.used&&g.used['owtf:code:'+p]))return[];
  const cc=codeById(S.revealed);const out=[];
  for(const side of ['light','dark']){if(S.allegiance&&S.allegiance!==side)continue;if(cc[side].timing===timing)out.push({id:`owtf:code:${side}`,side,card:cc});}
  return out;}
export function codeUse(g,p,side){const S=g.owtf[p];const cc=codeById(S.revealed);g.used=g.used||{};g.used['owtf:code:'+p]=1;announce(g,`Jugador ${p+1} usa la Carta de Código «${cc[side].name}».`);return cc;}
// «Después de resolver el efecto»: ficha de Fuerza en el Code Tracker y descarte de la carta.
export function codeSpend(g,p,side){const S=g.owtf[p];S.tracker[side]++;S.discard.push(S.revealed);S.revealed=null;announce(g,`Jugador ${p+1}: ficha de Fuerza en el Code Tracker (Lado ${side==='light'?'Luminoso':'Oscuro'}); descarta la Carta de Código.`);}

// ===== Resonance Tracker (entre partidas) =====
export const newResonanceTracker=()=>({light:{Compassion:0,Control:0,Calm:0},dark:{Passion:0,Malice:0,Hate:0},order:{light:['Compassion','Control','Calm'],dark:['Passion','Malice','Hate']},stickers:{light:0,dark:0},allegiance:null});
// Fin de cada partida: se comparan las fichas del Code Tracker; se pone UNA pegatina en el siguiente espacio del lado con más fichas (empate: ninguna).
export function endOfGameSticker(rt,tracker){const L=tracker.light,D=tracker.dark;if(L===D)return null;const side=L>D?'light':'dark';
  if(rt.allegiance&&rt.allegiance!==side)return null;
  if(rt.stickers[side]>=6)return null;rt.stickers[side]++;return side;}
// Una habilidad se desbloquea cuando sus DOS espacios contiguos tienen pegatina: la habilidad k del lado se desbloquea con 2k pegatinas
export const unlockedAbilities=(rt,side)=>{const n=Math.floor(rt.stickers[side]/2);return rt.order[side].slice(0,n);};
export const totalUnlocked=rt=>unlockedAbilities(rt,'light').length+unlockedAbilities(rt,'dark').length;
// Allegiance: al completar todos los espacios de un lado (6 pegatinas) puede canjear el Resonance Tracker por la Allegiance Card (una sola vez)
export function declareAllegiance(rt,side){if(rt.allegiance)throw new Error('Ya tiene una Allegiance');if(rt.stickers[side]<6)throw new Error('Debe completar todos los espacios de ese lado');rt.allegiance=side;return rt;}
// Premios: 1.º con 1 habilidad desbloqueada … 4.º con 4; 5.º con una Allegiance o con cinco habilidades
export function prizesEarned(rt){const n=totalUnlocked(rt)+0;let k=Math.min(4,n);if(rt.allegiance||n>=5)k=5;return k;}

// ===== Ganchos de combate (usados por attack.js) =====
// Antes de tirar: Hate (ataque de 5 dados), Cartas de Código (ataque/defensa). Devuelve {nA,nD,strength,post}.
export function* owtfPre(g,attacker,defender,kind,ctx){let {nA,nD}=ctx;const {A,D,as}=ctx;const out={nA,nD,strength:false,post:[]};
  if(attacker.fixedAtk===5&&hasPart(A,'owtf_hate')&&as&&as.atk!=null&&as.atk!==5){
    const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'no',label:'«Hate»: atacar con 5 dados'},{id:'yes',label:`«Hate»: atacar con todo su atributo de ataque (${as.atk} dados)`}]};
    if(c&&c.id==='yes'){out.nA+=as.atk-5;announce(g,`${A.name} («Hate»): ataca con todo su atributo de ataque (${as.atk} dados) en lugar de 5.`);}}
  // Código: atacante (sólo acción de combate)
  if(attacker.combatAction){const op=codeOptions(g,attacker.owner,'attack');
    if(op.length){const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:[{id:'no',label:'No usar la Carta de Código'},...op.map(o=>({id:o.side,label:`Carta de Código (${o.side==='light'?'Luminoso':'Oscuro'}): ${o.card[o.side].name}`}))]};
      if(c&&(c.id==='light'||c.id==='dark')){const cc=codeUse(g,attacker.owner,c.id);
        if(cc.id==='emotion_peace'&&c.id==='light'){out.nA=Math.max(0,out.nA-1);out.post.push('heal_per_miss');}
        if(cc.id==='emotion_peace'&&c.id==='dark'){out.nA+=2;out.post.push('dmg_per_miss');}
        if(cc.id==='knowledge_strength'&&c.id==='dark'){out.strength=true;}
        out.code=c.id;}}}
  // Código: defensor (cualquier ataque)
  {const op=codeOptions(g,defender.owner,'defense');
   if(op.length&&!D.defeated){const c=yield{type:'TARGET_CHOICE',player:defender.owner,kind:'choice',options:[{id:'no',label:'No usar la Carta de Código'},...op.map(o=>({id:o.side,label:`Carta de Código (${o.side==='light'?'Luminoso':'Oscuro'}): ${o.card[o.side].name}`}))]};
     if(c&&(c.id==='light'||c.id==='dark')){codeUse(g,defender.owner,c.id);
       const ks=Object.keys(D.stances||{}).filter(k=>k!==D.stanceKey);
       if(ks.length){const c2=yield{type:'STANCE_CHOICE',player:defender.owner,options:ks};if(c2&&c2.key){D.stance=D.stances[c2.key];D.stanceKey=c2.key;defender.stance=D.stance;announce(g,`${D.name} cambia su Postura activa a «${c2.key}».`);out.stanceChanged=true;}}
       out.nD+=1;announce(g,`${D.name} añade 1 dado a su tirada de defensa.`);out.defCode=c.id;}}}
  return out;}
// Malice: repetir hasta dos FALLO de la tirada de ataque si la Carta de Orden del defensor está en el mazo o en reserva. Devuelve la tirada nueva.
export function* owtfMalice(g,attacker,defender,atk,rngOf,saveRng){const A=g.players[attacker.owner].units[attacker.unit];
  if(!attacker.combatAction&&false)return atk;
  if(!hasPart(A,'owtf_malice')||!cardInDeckOrReserve(g,defender.owner,defender.unit)||!atk.includes('MISS'))return atk;
  const done=new Set();
  for(let k=0;k<2;k++){const o=[{id:'stop',label:'«Malice»: no repetir más dados'}];atk.forEach((f,i)=>{if(f==='MISS'&&!done.has(i))o.push({id:'d'+i,label:`«Malice»: repetir el dado ${i+1} (FALLO)`});});
    if(o.length<2)break;const c=yield{type:'TARGET_CHOICE',player:attacker.owner,kind:'choice',options:o};
    if(!c||c.id==='stop'||!/^d\d+$/.test(c.id))break;const i=+c.id.slice(1);done.add(i);
    const rr=rngOf(g);const rer=rr.int(8);const F=['CRIT','HIT','HIT','HIT','XP','XP','MISS','MISS'][rer];saveRng(rr);
    announce(g,`${A.name} («Malice»): el dado ${i+1} (FALLO) se repite: ${F}.`);atk[i]=F;}
  return atk;}
// Después de resolver el ataque: efectos posteriores de Código y Compassion.
export function* owtfPost(g,attacker,defender,OW,ctx){const {result,atk,def}=ctx;const A=g.players[attacker.owner].units[attacker.unit],D=g.players[defender.owner].units[defender.unit];
  const misses=atk.filter(f=>f==='MISS').length;
  const heal=function*(own,unit,n){const cs=Object.values(g.chars).filter(c=>c.owner===own&&c.unit===unit&&!c.defeated);
    for(let h=0;h<n&&cs.length;h++){const U=g.players[own].units[unit];if(!(U.damage>0&&!U.wounded)&&!Object.keys(U.status).length)break;yield{type:'PERSONAL',player:own,token:'HEAL',char:cs[0].id,chars:cs.map(x=>x.id)};}};
  if(OW&&OW.post.includes('heal_per_miss')&&misses>0&&!A.defeated){announce(g,`Carta de Código: un personaje de ${A.name} puede curar por cada FALLO (${misses}).`);yield* heal(attacker.owner,A.id,misses);}
  if(OW&&OW.post.includes('dmg_per_miss')&&misses>0&&!A.defeated){announce(g,`Carta de Código: ${A.name} sufre ${misses} de daño (1 por cada FALLO de la tirada de ataque).`);ctx.applyDamage(g,attacker.owner,A.id,misses);}
  if(OW&&OW.code)codeSpend(g,attacker.owner,OW.code);
  if(OW&&OW.defCode)codeSpend(g,defender.owner,OW.defCode);
  // Compassion: otro personaje aliado a G3 sufrió daño por un ataque
  if(result.dmg>0&&ctx.GeoB){const dch=g.chars[defender.char];const fm=def.filter(f=>f==='MISS').length;
    if(dch&&fm>0)for(const U2 of Object.values(g.players[defender.owner].units)){if(U2.defeated||!hasPart(U2,'owtf_compassion'))continue;
      const src=Object.values(g.chars).filter(x=>x.owner===defender.owner&&x.unit===U2.id&&!x.defeated&&x.id!==dch.id&&x.placed!==false&&ctx.GeoB.inRange(x,dch,3));
      if(!src.length)continue;announce(g,`${U2.name} («Compassion»): un personaje puede curar ${fm} (1 por cada FALLO de la tirada de defensa).`);yield* heal(defender.owner,U2.id,fm);}}
}
