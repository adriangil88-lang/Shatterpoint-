// ORÁCULO 9 (independiente del motor). Domina la PREPARACIÓN: construcción de escuadras, Primer Jugador, Reserva de Fuerza, estado inicial del marcador y DESPLIEGUE.
// Fuente: SWP01 CoreRules «Game Setup» (Squad Building, Strike Team, First Player, Setting Up the Game, Deployment) y los datos de las cartas de Unidad (data/api/units_api.json:
// tipo prim/sec/sup, eras FJ/RE/AR/NR, Fuerza f, Puntos de Escuadra sp, Coste pc, nombre único un). No usa código del motor.
//  A) ESCUADRAS: 2 escuadras de 3 Unidades = 1 Primaria + 1 Secundaria + 1 de Apoyo (`esc-*`); Era común a las tres; PC(Sec)+PC(Apoyo) ≤ SP(Primaria) (`esc-puntos`); sin Unidades ni Nombres Únicos repetidos (`esc-unico`).
//  B) PRIMER JUGADOR: críticos > impactos > pericias parseado del log (`primer-tirada`); él elige Set de Misión y Lado (`despl-elige-*`).
//  C) ESTADO INICIAL: Reserva de Fuerza = Σ Fuerza; Lucha en 0; Momentum 8/−8; 0 Cartas (`ini-*`).
//  D) DESPLIEGUE: escuadras alternando desde el Primer Jugador (`despl-alterna`); Primaria primero a Alcance 2 del borde propio (`despl-primaria-*`); resto a Alcance 1 de la Primaria, ampliado sólo por el
//     TEXTO «When deploying…[RANGE]N» (`despl-resto-g1`); zona saturada sólo si de verdad no cabe (`despl-saturado-injustificado`); dentro del campo (`despl-dentro`); lado (`despl-lado`).
//  E) POSTURAS y PRIMER TURNO: orden Primer Jugador primero, tras el despliegue (`postura-*`); empieza el Primer Jugador y el marcador no se ha movido (`turno1-*`).
import fs from 'fs';
export const O9={n:0,V:{},ok:{},ex:{},cov:{},S:{V:{},ok:{},ex:{},cov:{}}};
export const EXP={};
const bad=(k,m)=>{O9.V[k]=(O9.V[k]||0)+1;(O9.ex[k]=O9.ex[k]||[]).length<6&&O9.ex[k].push(m);};
const good=k=>{O9.ok[k]=(O9.ok[k]||0)+1;};
const cv=k=>{O9.cov[k]=(O9.cov[k]||0)+1;};
const sbad=(k,m)=>{O9.S.V[k]=(O9.S.V[k]||0)+1;(O9.S.ex[k]=O9.S.ex[k]||[]).length<10&&O9.S.ex[k].push(m);};
const sgood=k=>{O9.S.ok[k]=(O9.S.ok[k]||0)+1;};
const chk=(c,k,m)=>{if(c)good(k);else bad(k,m);};
export const NO_VERIFICADO9=[
 'TAMAÑO DEL CAMPO: el reglamento fija 36" × 36" (914,4 mm) y el motor usa 900 × 900 mm (CFG.field, FIELD, terreno y mapas TTS convertidos en ese marco). Diferencia de 14,4 mm (1,6 %): se declara y no se corrige porque obliga a reconvertir todo el terreno y los mapas; el oráculo mide los bordes con 900.',
 'Elección de Postura Activa: sólo se audita el ORDEN (Primer Jugador primero), que sea tras el despliegue y en unidades de doble cara, no qué postura se elige (decisión libre).',
 'Elección del Set de Misión «de cualquier equipo»: sólo se verifica que la elige el Primer Jugador, no que el set pertenezca a una Unidad del equipo.',
 'Unidades sin ficha en data/api/units_api.json (≈14: Baze Malbus y Chirrut Imwe, Deathtrooper Specialist, Lando Calrissian…): se omite la comprobación de coste, era y Fuerza.',
 'Modos Key Operations y Limited Engagement: el arnés no llama al gancho con la acción elegida, así que el oráculo 9 sólo corre en el modo estándar.',
 'Colisión de peanas y terreno en el despliegue: sólo se usan para decidir si una zona «saturada» tenía hueco; no se auditan de forma independiente.',
 'Desempate de la tirada del Primer Jugador (volver a tirar): el log sólo muestra la tirada final.',
];
const W='/home/claude/work/';
const rj=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){return null;}};
const API=rj(W+'data/api/units_api.json')||[];
const GD=rj(W+'ui/data/game_data.json');
const LC=n=>String(n).toLowerCase();
const byLC=new Map(API.map(u=>[LC(u.n),u]));
const byName={get:n=>byLC.get(LC(n))};
const G1=25.4,G2=76.2,EPS=.6,FIELD=900;
const TC={Primary:'prim',Secondary:'sec',Supporting:'sup'};
const ERA={FJ:'Fall of the Jedi',RE:'Reign of the Empire',AR:'Age of Rebellion',NR:'New Republic'};
const dSeg=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((px-a[0])*dx+(py-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-a[0]-t*dx,py-a[1]-t*dy);};
const pip=(px,py,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){if((P[i][1]>py)!==(P[j][1]>py)&&px<(P[j][0]-P[i][0])*(py-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;}return c;};
const P2=t=>(t.pts||[]).map(p=>Array.isArray(p)?p:[p.x,p.y]);
const terrHit=(t,x,y,r)=>{if(t.shape==='circle')return Math.hypot(t.x-x,t.y-y)<t.r+r;
  if(t.shape==='poly'){const P=P2(t);return pip(x,y,P)||P.some((a,i)=>dSeg(x,y,a,P[(i+1)%P.length])<r);}
  return x+r>t.x&&x-r<t.x+t.w&&y+r>t.y&&y-r<t.y+t.h;};
const terrIn=(t,x,y,r)=>{if(t.shape==='circle')return Math.hypot(t.x-x,t.y-y)+r<=t.r;
  if(t.shape==='poly'){const P=P2(t);return pip(x,y,P)&&P.every((a,i)=>dSeg(x,y,a,P[(i+1)%P.length])>=r);}
  return x-r>=t.x&&x+r<=t.x+t.w&&y-r>=t.y&&y+r<=t.y+t.h;};
const terrBad=(g,x,y,r)=>(g.terrain||[]).some(t=>(t.impassable&&terrHit(t,x,y,r))||(!t.impassable&&t.top>0&&t.top<=2*25.4+1e-9&&terrHit(t,x,y,r)&&!terrIn(t,x,y,r)));
export function staticAudit(){
  const miss=[],EK={},AK={};
  for(const u of Object.values(GD||{})){
    const n=u.name;const a=byName.get(n);
    if(!a){miss.push(n);continue;}
    const sq=u.squad||{};
    if(TC[u.role]===a.tc)sgood('datos-rol');else sbad('datos-rol',n+': motor '+u.role+' / API '+a.tn);
    if(a.tc==='prim'){if(sq.kind==='PE'&&sq.points===a.sp)sgood('datos-sp');else sbad('datos-sp',n+': motor '+sq.kind+' '+sq.points+' / API SP '+a.sp);}
    else{if(sq.kind==='CP'&&sq.points===a.pc)sgood('datos-pc');else sbad('datos-pc',n+': motor '+sq.kind+' '+sq.points+' / API PC '+a.pc);}
    if(sq.force==null||sq.force===a.f)sgood('datos-fuerza');else sbad('datos-fuerza',n+': motor '+sq.force+' / API '+a.f);
    if(sq.eras){const E=[...sq.eras].sort().join('|'),A=a.ec.map(e=>ERA[e]).sort().join('|');if(E===A)sgood('datos-eras');else sbad('datos-eras',n+': motor '+E+' / API '+A);}
    const ek=u.unique||n,ak=a.un||a.n;(EK[ek]=EK[ek]||new Set()).add(ak);(AK[ak]=AK[ak]||new Set()).add(ek);
  }
  for(const [k,v] of Object.entries(EK))if(v.size===1)sgood('datos-unico');else sbad('datos-unico','nombre único del motor «'+k+'» mezcla API '+[...v]);
  for(const [k,v] of Object.entries(AK))if(v.size===1)sgood('datos-unico');else sbad('datos-unico','nombre único API «'+k+'» partido en el motor '+[...v]);
  EXP.sinAPI=miss;
  if(miss.length)sgood('datos-sin-api-declarados');
}
export function installO9(){
  const prs=globalThis.__O4STEP;let CUR=null,D=null;
  const info=(g,id)=>{const [o,name]=id.split(':');const u=Object.values(g.players[+o].units).find(x=>x.name===name);return{o:+o,name,u,api:byName.get(name)};};
  const proc=(g,la,a)=>{try{
    if(!a||g.meter.ko||g.le||!g.mission)return;
    if(a.type==='DEPLOY_MSET'&&(CUR!==g||!D||D.msetSeen)){CUR=g;D={blocks:[],cur:null,side:null,msetSeen:true,start:false,t1:false};}
    if(CUR!==g||!D)return;
    O9.n++;
    const F=g.first;
    if(a.type==='DEPLOY_MSET'&&!D.start){D.start=true;cv('inicio');
      const t=g.log.slice(0,30).map(e=>String(e.text||'')).join('\n').match(/J1\s+(\d+)\/(\d+)\/(\d+).*?J2\s+(\d+)\/(\d+)\/(\d+)/);
      if(t){const A=[+t[1],+t[2],+t[3]],B=[+t[4],+t[5],+t[6]];let w=-1;for(let i=0;i<3;i++){if(A[i]!==B[i]){w=A[i]>B[i]?0:1;break;}}
        if(w>=0)chk(F===w,'primer-tirada','tirada '+A+' vs '+B+' → debía empezar J'+(w+1)+' y el motor dice J'+(F+1));else bad('primer-empate','tirada igual '+A+' / '+B);}
      else bad('primer-log','sin tirada de Primer Jugador en las 30 primeras líneas del log');
      chk(g.pending&&g.pending.player===F,'despl-elige-set','elige set el jugador '+(g.pending&&g.pending.player)+' y el primero es '+F);
      for(const p of [0,1]){
        const us=Object.values(g.players[p].units);
        const names=us.map(u=>u.name);
        chk(us.length===6,'esc-6-unidades','jugador '+p+' tiene '+us.length+' unidades');
        chk(new Set(names).size===names.length,'esc-unico','nombres repetidos '+names);
        const un=us.map(u=>byName.get(u.name)).filter(x=>x&&x.un).map(x=>x.un);
        chk(new Set(un).size===un.length,'esc-unico','nombre único repetido '+un);
        let fsum=0,known=true;
        for(const s of [0,1]){
          const q=us.filter(u=>u.squad===s);
          chk(q.length===3,'esc-3-unidades','escuadra '+s+' del jugador '+p+' tiene '+q.length);
          const api=q.map(u=>byName.get(u.name));
          chk(q.map(u=>u.role).sort().join()==='Primary,Secondary,Supporting','esc-composicion','escuadra '+q.map(u=>u.name+'('+u.role+')'));
          if(api.every(Boolean)){cv('esc-api');
            chk(api.map(x=>x.tc).sort().join()==='prim,sec,sup','esc-composicion-api','API '+q.map(u=>u.name));
            const P=api.find(x=>x.tc==='prim'),S=api.find(x=>x.tc==='sec'),U=api.find(x=>x.tc==='sup');
            if(P&&S&&U){
              chk(S.ec.some(e=>U.ec.includes(e)&&P.ec.includes(e)),'esc-era',P.n+'/'+S.n+'/'+U.n+' eras '+P.ec+'|'+S.ec+'|'+U.ec);
              chk(S.pc+U.pc<=P.sp,'esc-puntos',P.n+': SP '+P.sp+' < '+S.n+' '+S.pc+' + '+U.n+' '+U.pc);}
          }else cv('esc-sin-api');
        }
        for(const u of us){const x=byName.get(u.name);if(x)fsum+=x.f;else known=false;}
        if(known){const fm=g.players[p].force;chk(fm&&fm.max===fsum&&fm.cur===fsum,'ini-fuerza','jugador '+p+': Σ Fuerza '+fsum+' vs reserva '+JSON.stringify(fm));}
      }
      const mt=g.meter;
      chk(mt.conf===0,'ini-lucha-0','ficha de Lucha '+mt.conf);
      chk(JSON.stringify(mt.dom)==='{"0":[8],"1":[-8]}','ini-momentum','Momentum '+JSON.stringify(mt.dom));
      chk(mt.claimed[0]===0&&mt.claimed[1]===0,'ini-reclamadas','reclamadas '+mt.claimed);
    }
    if(a.type==='DEPLOY_MSET')chk(g.pending&&g.pending.player===F,'despl-elige-set','set elegido por '+(g.pending&&g.pending.player));
    if(a.type==='DEPLOY_SIDE'){chk(g.pending.player===F,'despl-elige-lado','lado elegido por '+g.pending.player+' y el primero es '+F);D.side=a.side;}
    if(a.type==='DEPLOY'){
      cv('deploy');
      if(!D.sideChk){D.sideChk=true;
        chk(D.side!=null&&g.side[F]===D.side&&g.side[1-F]===1-D.side,'despl-lado','lado elegido '+D.side+' → g.side '+g.side+' primero '+F);}
      const id=a.char,c=g.chars[id];const I=info(g,id);
      const key=I.o+'/'+(I.u&&I.u.squad);
      if(key!==D.cur){D.cur=key;
        const ord=D.blocks.length;
        D.blocks.push({o:I.o,s:I.u&&I.u.squad,n:0,anchor:null});
        chk(D.blocks.length<=4&&I.o===(ord%2===0?F:1-F),'despl-alterna','bloque '+ord+' desplegado por J'+(I.o+1)+' (Primer Jugador J'+(F+1)+')');
        chk(D.blocks.filter(b=>b.o===I.o&&b.s===(I.u&&I.u.squad)).length===1,'despl-alterna','escuadra repetida '+key);
        chk(I.api?I.api.tc==='prim':I.u&&I.u.role==='Primary','despl-primaria-primero','primera ficha de la escuadra: '+I.name);}
      const B=D.blocks[D.blocks.length-1];B.n++;(B.units=B.units||new Set()).add(I.name);
      const r=c.r||0;
      chk(a.x-r>=-EPS&&a.y-r>=-EPS&&a.x+r<=FIELD+EPS&&a.y+r<=FIELD+EPS,'despl-dentro',id+' en ('+a.x+','+a.y+') r '+r);
      if(B.n===1){B.anchor={x:a.x,y:a.y,r};
        const ey=g.side[I.o]===1?0:FIELD;const gap=Math.abs(a.y-ey)-r;
        chk(gap<=G2+EPS,'despl-primaria-borde',id+' a '+gap.toFixed(1)+' mm del borde propio (máx '+G2+')');
      }else if(B.anchor){
        let RG=1;const txt=u=>((u&&u.abilityImpl)||[]).map(x=>String(x.text||'')).filter(t=>/^When deploying/i.test(t));
        for(const t of txt(I.u)){const m=t.match(/\[RANGE\](\d)/);if(m)RG=Math.max(RG,+m[1]);}
        const rmm={1:G1,2:G2,3:152.4,4:203.2,5:254};
        let d=Math.hypot(a.x-B.anchor.x,a.y-B.anchor.y)-r-B.anchor.r;
        for(const V of Object.values(g.players[I.o].units)){if(V.squad!==I.u.squad||V.name===I.name)continue;
          if(txt(V).some(t=>/Clone Trooper Supporting/i.test(t))&&(I.u.tags||[]).includes('Clone Trooper')&&I.u.role==='Supporting')
            for(const o of Object.values(g.chars)){if(o.owner===I.o&&o.unit===V.id&&o.placed!==false&&o.id!==id)d=Math.min(d,Math.hypot(a.x-o.x,a.y-o.y)-r-o.r);}}
        const LIM=rmm[RG];
        if(d<=LIM+EPS)good('despl-resto-g1');
        else if(!a.far)bad('despl-resto-g1',(process.env.O9DBG&&console.log('O9DBG',JSON.stringify({a,anchor:B.anchor,squad:Object.values(g.players[I.o].units).filter(u=>u.squad===I.u.squad).map(u=>u.name+'/'+u.role),placed:Object.values(g.chars).filter(o=>o.owner===I.o&&o.placed!==false).map(o=>o.id+'@'+o.x+','+o.y),pend:g.pending&&{q:g.pending.queue,an:g.pending.anchor,first:g.pending.first}}))),id+' a '+d.toFixed(1)+' mm de la Primaria (máx '+LIM+') sin marca de zona saturada');
        else{cv('despl-saturado');
          let hole=null;const lim=B.anchor.r+r+LIM;
          for(let dx=-lim;dx<=lim&&!hole;dx+=2)for(let dy=-lim;dy<=lim&&!hole;dy+=2){const x=B.anchor.x+dx,y=B.anchor.y+dy;
            if(Math.hypot(dx,dy)-B.anchor.r-r>LIM||x-r<0||y-r<0||x+r>FIELD||y+r>FIELD)continue;
            let okp=true;for(const o of Object.values(g.chars)){if(o.id===id||o.placed===false)continue;if(Math.hypot(o.x-x,o.y-y)<o.r+r+0.5){okp=false;break;}}
            if(okp&&!terrBad(g,x,y,r))hole={x,y};}
          chk(!hole,'despl-saturado-injustificado',id+' marcado far a '+d.toFixed(1)+' mm pero cabe en ('+(hole&&hole.x.toFixed(0))+','+(hole&&hole.y.toFixed(0))+')');}
      }
      chk(B.units.size<=3,'despl-3-unidades','más de 3 unidades en '+key);
    }
    if(a.type==='CHOOSE_STANCE'){cv('postura');
      D.st=D.st||[];
      const U=Object.values(g.players[g.pending.player].units).find(u=>u.id===a.unit);
      chk(!!U&&Object.keys(U.stances||{}).length>=2,'postura-doble-cara','Postura en unidad sin doble cara: '+a.unit);
      D.st.push(g.pending.player);
      let seen2=false,okord=true;for(const p of D.st){if(p!==F)seen2=true;else if(seen2)okord=false;}
      chk(okord,'postura-orden','el Primer Jugador debe elegir primero: '+D.st);
      chk(U&&D.blocks.length===4,'postura-tras-despliegue','Postura antes de acabar el despliegue ('+D.blocks.length+' escuadras)');}
    if(!['DEPLOY','DEPLOY_MSET','DEPLOY_SIDE','DEPLOY_SQUAD','CHOOSE_STANCE'].includes(a.type)&&!D.t1&&D.blocks.length){
      D.t1=true;cv('turno1');
      chk(D.blocks.length===4,'despl-4-escuadras','escuadras desplegadas '+D.blocks.length);
      chk(g.turn<=1,'turno1-numero','turno '+g.turn);
      chk(g.active===F,'turno1-primer-jugador','activo '+g.active+' primero '+F);
      chk(g.meter.conf===0&&JSON.stringify(g.meter.dom)==='{"0":[8],"1":[-8]}','turno1-sin-marcador','marcador movido: '+g.meter.conf+' '+JSON.stringify(g.meter.dom));
    }
  }catch(e){bad('oraculo9-excepcion',String(e&&e.stack||e).slice(0,200));}};
  globalThis.__O4STEP=(g,la,a)=>{if(prs)prs(g,la,a);proc(g,la,a);};
}
