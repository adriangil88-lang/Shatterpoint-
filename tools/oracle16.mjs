// ORÁCULO 16 (decimosexta auditoría; independiente de oracle.mjs y oracle9..15.mjs). Domina las TABLAS DE PERICIA (Expertise Charts) y el reparto de resultados del ataque.
// Fuente: SWP01 CoreRules p.14 y 30-33 (632-642 caras de dados; 633-635 «se suman los resultados de pericia y se consulta la Tabla de pericia de la Unidad»; 654-655 y 678-683 reserva de daño;
//  700-721 pasos del ataque: 707-708 la Tabla de pericia de ataque y luego la de defensa añaden o cambian resultados; 709 «se retira 1 impacto (A) por cada bloqueo (E); los críticos (B) no se bloquean» (631, 638);
//  712 «éxitos = críticos + impactos restantes»; 717-718 los efectos restantes de las Tablas se resuelven DESPUÉS del ataque).
//  A) TABLA DE PERICIA: con la tirada del registro (resultados XP de ataque y de defensa) se recalcula, con un buscador de rangos PROPIO, la fila de la Tabla de la Unidad y se compara el reparto final del ataque
//     (críticos, impactos, bloqueos, éxitos) en los ataques «limpios» (sin otra capacidad que modifique dados entre la tirada y el final).
//  B) EFECTOS DE TABLA: los iconos de efecto (Empujar, condiciones, Curar, movimientos) que la fila contiene aparecen en `post` (después del ataque) y los de daño «Dn» de la defensa se anuncian.
//  C) DATOS: todas las Tablas de pericia de los datos tienen rangos ordenados, sin huecos ni solapes, empiezan en 1, acaban en «N+» y sólo usan iconos conocidos (ESCENARIO sobre los 1000 stances).
//  D) CALCULO DE ÉXITOS: bloqueos retiran sólo impactos (nunca críticos) y los éxitos = críticos + impactos restantes (comprobación aritmética de todo ataque, limpio o no).
export const O16={n:0,ataques:0,V:{},ok:{},ex:{},cov:{}};
const bad=(k,m)=>{O16.V[k]=(O16.V[k]||0)+1;let x='';try{const g=globalThis.__O16G;if(g&&process.env.O16CTX&&(O16.ex[k]||[]).length<3)x=' || LOG: '+g.log.slice(-16).map(e=>e&&e.text).filter(Boolean).join(' // ');}catch(e){}
  (O16.ex[k]=O16.ex[k]||[]).length<6&&O16.ex[k].push(String(m).slice(0,900)+x);};
const good=k=>{O16.ok[k]=(O16.ok[k]||0)+1;};
const cv=k=>{O16.cov[k]=(O16.cov[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO16=[
  'Ataques con capacidades que añaden/quitan/repiten/cambian dados entre la tirada y el final (se detectan por el texto ««…»» del registro): sólo se comprueba la aritmética de bloqueos y éxitos (D), no el reparto por la Tabla.',
  'Qué dado concreto cambia una entrada «X>Y» (la elige el motor/jugador): sólo se compara el reparto final por caras, no cuál dado se tocó.',
  'Defensor con Tabla compartida (share_defense_chart) o Tabla de otra Unidad: se omite el ataque.',
  'Daño de las entradas Dn del ATAQUE (reserva de daño 678-683, Impact, Protección, Steadfast…): el daño total lo acota el oráculo 11 por abajo; aquí sólo se verifica el Dn de la defensa cuando se anuncia.',
  'Efectos de Tabla que son movimientos personales (Avanzar, Correr, Saltar, Reposicionar): se verifica que aparezcan en `post`, no su ejecución (oráculos 1, 12 y 14).',
  'Recuento de resultados XP añadidos por capacidades (Resguardo, Battle Tactics): se acepta el recuento del registro como base; los ataques con capacidades se tratan como no limpios.',
  'KO/LE: el arnés sólo conecta el modo estándar.',
];
// buscador de rangos PROPIO (no el del motor): «1-2», «3», «4+»
const filaT=(tabla,n)=>{if(!tabla||n<=0)return null;for(const [k,v] of tabla){const m=/^(\d+)(?:(-)(\d+)|(\+))?$/.exec(String(k).trim());if(!m)continue;const lo=+m[1],hi=m[2]?+m[3]:m[4]?Infinity:lo;if(n>=lo&&n<=hi)return String(v).split(',').map(s=>s.trim()).filter(Boolean);}return null;};
const cuenta=(arr,f)=>arr.reduce((a,x)=>a+(x===f?1:0),0);
export function installO16(){
  const p0=globalThis.__ORACLE0,p1=globalThis.__ORACLE;
  const stdOnly=g=>!(g.meter&&g.meter.ko)&&!g.le&&!!g.mission;
  const LK=new Map(),live=[];
  globalThis.__ORACLE0=(g,ctx)=>{if(p0)p0(g,ctx);try{
    if(!stdOnly(g))return;
    const A=g.players[ctx.attacker.owner].units[ctx.attacker.unit],D=g.players[ctx.defender.owner].units[ctx.defender.unit];
    const rec={logIdx:g.log.length,an:A.name,dn:D.name,kind:ctx.kind,nested:live.length>0};for(const q of live)q.nested=true;live.push(rec);LK.set(ctx.attacker,rec);
  }catch(e){bad('oraculo16-excepcion',String(e&&e.stack||e).slice(0,260));}};
  globalThis.__ORACLE=(g,res,ctx)=>{if(p1)p1(g,res,ctx);try{
    const P=LK.get(ctx.attacker);if(!P)return;LK.delete(ctx.attacker);const i=live.indexOf(P);if(i>=0)live.splice(i,1);if(!stdOnly(g))return;
    O16.ataques++;O16.n++;globalThis.__O16G=g;
    // D) aritmética de éxitos (todo ataque)
    if(res&&Array.isArray(res.atk)&&Array.isArray(res.def)){
      const bl=cuenta(res.def,'BLOCK'),cr=cuenta(res.atk,'CRIT'),hi=cuenta(res.atk,'HIT');cv('aritmetica');
      chk(res.blocks===bl,'bloqueos-cuenta',`bloqueos ${res.blocks} ≠ resultados BLOCK de la tirada de defensa ${bl}`);
      chk(res.crits===cr,'criticos-cuenta',`críticos ${res.crits} ≠ resultados CRIT de la tirada ${cr}`);
      chk(res.hits===Math.max(0,hi-bl),'impactos-restantes',`impactos restantes ${res.hits} ≠ max(0, ${hi} − ${bl} bloqueos) (los críticos no se bloquean, 631/638)`);
      chk(res.successes===cr+Math.max(0,hi-bl),'exitos-suma',`éxitos ${res.successes} ≠ críticos ${cr} + impactos restantes ${Math.max(0,hi-bl)} (712)`);}
    // A,B) reparto por Tabla de pericia
    let roll=null;for(let k=P.logIdx;k<g.log.length;k++){const e=g.log[k];if(e&&e.t==='roll'&&e.att===P.an&&e.tgt===P.dn&&e.kind===P.kind){roll=e;break;}}
    if(!roll||P.nested||ctx.attacker.fixedAtk!=null)return;
    const as=ctx.attacker.stance&&ctx.attacker.stance[ctx.kind];const ds=ctx.defender.stance&&ctx.defender.stance.defense;
    if(!as||!ds)return;
    const defP=g.players[ctx.defender.owner];
    if(Object.values(defP.units).some(u=>/share_defense_chart/.test(JSON.stringify(u.abilityImpl||[]))))return;
    const slice=g.log.slice(P.logIdx).map(e=>e&&e.text).filter(Boolean);
    const TABLA=/^.+: su tabla de pericia (cambia un resultado|inflige)|: no hay ningún dado .+ que cambiar a /;
    const otras=slice.filter(t=>!TABLA.test(t));
    const mod=otras.some(t=>/«|añade|repite|reroll|vuelve a tirar|dados? (a|de)|XP|retira \d+ ficha|Concentración|Resguardo/i.test(t)&&!/^(.+) (sufre|recibe|queda)/.test(t)&&!/^Jugador \d: ya usó/.test(t));
    const A={...{}};const atk=roll.atk.slice(),def=roll.def.slice();
    const atkXP=cuenta(atk,'XP'),defXP=cuenta(def,'XP');
    const tk=filaT(as.table,atkXP)||[],td=filaT(ds.table,defXP)||[];
    const C={CRIT:cuenta(atk,'CRIT'),HIT:cuenta(atk,'HIT'),MISS:cuenta(atk,'MISS'),XP:atkXP},E={BLOCK:cuenta(def,'BLOCK'),MISS:cuenta(def,'MISS'),XP:defXP};
    const post={atk:[],def:[]};let cambios=0,defDmg=0;
    const ap=(t,lado)=>{const m=/^([A-Z]+)>([A-Z]+)$/.exec(t);
      if(t==='CRIT'||t==='HIT'){if(lado==='atk')C[t]++;return;}
      if(t==='BLOCK'){if(lado==='def')E.BLOCK++;return;}
      if(/^D\d+$/.test(t)){if(lado==='def')defDmg+=+t.slice(1);return;}
      if(m){const X=m[1],Y=m[2];const enDef=(X==='BLOCK')||(X!=='CRIT'&&X!=='HIT'&&lado==='atk');const R=enDef?E:C;
        if(R[X]>0){R[X]--;R[Y]=(R[Y]||0)+1;cambios++;}return;}
      post[lado].push(t);};
    for(const t of tk)ap(t,'atk');for(const t of td)ap(t,'def');
    const hiR=Math.max(0,C.HIT-E.BLOCK),exp={crits:C.CRIT,hits:hiR,blocks:E.BLOCK,successes:C.CRIT+hiR};
    cv('tabla-ataque');if(tk.length)cv('tabla-ataque-con-fila');if(td.length)cv('tabla-defensa-con-fila');
    if(mod){cv('ataque-modificado');
      // aun modificado: los efectos de Tabla esperados deben estar en post
    }else{
      cv('ataque-limpio');
      chk(res.crits===exp.crits,'tabla-criticos',`${P.an}→${P.dn}: críticos ${res.crits}; Tabla (XP atq ${atkXP}: [${tk}], XP def ${defXP}: [${td}]) da ${exp.crits}`);
      chk(res.hits===exp.hits,'tabla-impactos',`${P.an}→${P.dn}: impactos restantes ${res.hits}; Tabla da ${exp.hits}`);
      chk(res.blocks===exp.blocks,'tabla-bloqueos',`${P.an}→${P.dn}: bloqueos ${res.blocks}; Tabla da ${exp.blocks}`);
      chk(res.successes===exp.successes,'tabla-exitos',`${P.an}→${P.dn}: éxitos ${res.successes}; Tabla da ${exp.successes}`);
      const nCamb=slice.filter(t=>/su tabla de pericia cambia un resultado/.test(t)).length;
      chk(nCamb===cambios,'tabla-cambios-anunciados',`${P.an}→${P.dn}: ${nCamb} cambios de dado anunciados; la Tabla produce ${cambios}`);
      const dl=slice.filter(t=>/su tabla de pericia inflige \d+ de daño/.test(t)).map(t=>+/inflige (\d+)/.exec(t)[1]).reduce((a,b)=>a+b,0);
      if(defDmg>0&&dl>0){cv('tabla-dano-defensa');chk(dl===defDmg,'tabla-dano-defensa',`${P.dn}: la Tabla de defensa inflige ${dl}; esperado ${defDmg}`);}
    }
    // B) efectos de Tabla en post (siempre)
    if(Array.isArray(res.post)){
      const real=res.post.map(x=>x.side+':'+x.token).sort(),esp=[...post.atk.map(t=>'atk:'+t),...post.def.map(t=>'def:'+t)].sort();
      if(esp.length||real.length)cv('efectos-tabla');
      const faltan=esp.filter(e=>{const k=real.indexOf(e);if(k<0)return true;real.splice(k,1);return false;});
      if(!mod)chk(faltan.length===0,'tabla-efectos-presentes',`${P.an}→${P.dn}: faltan efectos de Tabla en post: ${faltan} (real ${JSON.stringify(res.post.map(x=>x.side+':'+x.token))})`);
      if(!mod)chk(real.length===0,'tabla-efectos-sobran',`${P.an}→${P.dn}: efectos en post no previstos por la Tabla: ${real}`);}
  }catch(e){bad('oraculo16-excepcion',String(e&&e.stack||e).slice(0,260));}};
}
export async function staticAudit16(){
  try{
    const fs=await import('fs');const D=JSON.parse(fs.readFileSync(new URL('../ui/data/game_data.json',import.meta.url),'utf8'));
    const ICON=new Set(['CRIT','HIT','BLOCK','HEAL','DISPLACE','PIN','DASH','JUMP','REPOSITION','DISARM','STRAIN','EXPOSE','CLIMB','ADVANCE']);
    let nT=0;
    const revisa=(n,s,lbl,t)=>{if(!t)return;nT++;cv('datos-tabla');
      let prev=0,ultimo=false;for(const [k,v] of t){const m=/^(\d+)(?:(-)(\d+)|(\+))?$/.exec(String(k).trim());
        if(!m){bad('datos-tabla-formato',`${n}/${s}/${lbl}: rango «${k}» ilegible`);continue;}
        const lo=+m[1],hi=m[2]?+m[3]:m[4]?Infinity:lo;
        chk(lo===prev+1,'datos-tabla-continua',`${n}/${s}/${lbl}: rango «${k}» no continúa tras ${prev} (hueco o solape)`);
        chk(hi>=lo,'datos-tabla-orden',`${n}/${s}/${lbl}: rango «${k}» invertido`);
        chk(!ultimo,'datos-tabla-fin',`${n}/${s}/${lbl}: rango «${k}» tras uno abierto «N+»`);
        if(hi===Infinity)ultimo=true;prev=hi===Infinity?prev:hi;
        for(const raw of String(v).split(',').map(x=>x.trim()).filter(Boolean)){
          const ok=ICON.has(raw)||/^D\d+$/.test(raw)||/^(CRIT|HIT|BLOCK|MISS)>(CRIT|HIT|BLOCK|MISS)$/.test(raw)||raw.split('+').every(x=>ICON.has(x.trim()));
          chk(ok,'datos-tabla-icono',`${n}/${s}/${lbl}: icono «${raw}» desconocido`);}}
      chk(ultimo||t.length===0,'datos-tabla-abierta',`${n}/${s}/${lbl}: la última fila no es «N+» (resultados XP altos sin fila)`);};
    for(const [n,u] of Object.entries(D))for(const [s,sd] of Object.entries(u.stanceData||{})){
      for(const k of ['melee','ranged'])if(sd[k]&&sd[k].table)revisa(n,s,k,sd[k].table);
      if(sd.defense&&sd.defense.table)revisa(n,s,'defensa',sd.defense.table);}
    chk(nT>=400,'datos-tablas-cantidad',`pocas Tablas de pericia en los datos: ${nT}`);
    // buscador propio sobre valores a mano
    const T=[['1-2','CRIT'],['3','CRIT,HIT'],['4+','CRIT,CRIT,HIT']];
    for(const [n,exp] of [[0,null],[1,'CRIT'],[2,'CRIT'],[3,'CRIT,HIT'],[4,'CRIT,CRIT,HIT'],[9,'CRIT,CRIT,HIT']]){const f=filaT(T,n);chk((f?f.join(','):null)===exp,'escenario-fila',`XP ${n}: fila ${f} (esperada ${exp})`);}
  }catch(e){bad('oraculo16-excepcion-escenario',String(e&&e.stack||e).slice(0,300));}
}
