// §8 Construcción de escuadras. Función pura y determinista (sirve a UI, red e IA).
// info[nombre]={role:'Primary'|'Secondary'|'Supporting', points, kind:'PE'|'CP', eras:[...], unique}
export function roleOf(i){return i&&i.role==='Support'?'Supporting':(i&&i.role)||null;}
// Valida una escuadra [primaria, secundaria, apoyo] con la época elegida (era). Devuelve lista de errores en español.
export function validateSquad(names,info,era,bonus=0){
  const e=[];if(!Array.isArray(names)||names.length!==3)return['Una escuadra se compone de exactamente 3 unidades: 1 Primaria, 1 Secundaria y 1 de Apoyo.'];
  const [p,s,a]=names,I=n=>info[n];
  for(const n of names)if(!I(n))e.push(`Unidad desconocida: ${n}.`);
  if(e.length)return e;
  const want=['Primary','Secondary','Supporting'];
  names.forEach((n,k)=>{if(roleOf(I(n))!==want[k])e.push(`${n} no es una unidad ${['Primaria','Secundaria','de Apoyo'][k]}.`);});
  if(new Set(names).size!==3)e.push('No puede repetirse el nombre de una unidad.');
  const u=names.map(n=>I(n).unique||n);if(new Set(u).size!==3)e.push('No puede haber dos unidades con el mismo nombre único.');
  const eras=I(p).eras;
  if(!era)e.push('Elige una época para la escuadra.');
  else{
    if(eras&&!eras.includes(era))e.push(`${p} no pertenece a la época ${era}.`);
    for(const n of [s,a]){const x=I(n).eras;if(x&&!x.includes(era))e.push(`${n} no pertenece a la época ${era}.`);}
  }
  const pe=I(p).points,cp=(I(s).points??0)+(I(a).points??0);
  if(pe!=null&&I(s).points!=null&&I(a).points!=null&&cp>pe+bonus)e.push(`Los PC de Secundaria + Apoyo (${cp}) superan los PE de la Primaria (${pe}).`);
  return e;
}
// Unidades elegibles para un puesto dado el resto de la escuadra ya elegida (para filtrar el selector).
export function candidates(role,chosen,info,era){
  return Object.keys(info).filter(n=>roleOf(info[n])===role&&!chosen.includes(n)&&!chosen.some(c=>(info[c].unique||c)===(info[n].unique||n))&&(!era||!info[n].eras||info[n].eras.includes(era)));
}
// Escuadra válida pseudoaleatoria (para IA / red). rnd:()=>[0,1)
export function randomSquad(info,rnd,ok=()=>true){
  for(let t=0;t<500;t++){
    const P=Object.keys(info).filter(n=>roleOf(info[n])==='Primary'&&ok(n)&&info[n].points!=null);if(!P.length)return null;
    const p=P[Math.floor(rnd()*P.length)],eras=info[p].eras||[];const era=eras[Math.floor(rnd()*eras.length)];
    const S=candidates('Secondary',[p],info,era).filter(ok),A0=candidates('Supporting',[p],info,era).filter(ok);if(!S.length||!A0.length)continue;
    const s=S[Math.floor(rnd()*S.length)];const A=A0.filter(n=>n!==s&&(info[n].unique||n)!==(info[s].unique||s));if(!A.length)continue;
    const a=A[Math.floor(rnd()*A.length)];
    if(!validateSquad([p,s,a],info,era).length)return{names:[p,s,a],era};
  }
  return null;
}
// Equipo de asalto (§8): 2 escuadras; pueden ser de épocas distintas.
export function validateTeam(squads,info){const e=[];if(squads.length!==2)e.push('Un equipo de asalto tiene 2 escuadras.');squads.forEach((q,i)=>validateSquad(q.names,info,q.era).forEach(m=>e.push(`Escuadra ${i+1}: ${m}`)));
  const all=squads.flatMap(q=>q.names);if(new Set(all).size!==all.length)e.push('El equipo no puede repetir el nombre de una unidad.');
  const u=all.map(n=>(info[n]&&info[n].unique)||n);if(new Set(u).size!==u.length)e.push('El equipo no puede incluir dos unidades con el mismo nombre único.');return e;}
// Equipo completo (2 escuadras) pseudoaleatorio y válido
export function randomTeam(info,rnd,ok=()=>true){for(let t=0;t<200;t++){const a=randomSquad(info,rnd,ok);if(!a)continue;
  const tk=a.names;const b=randomSquad(info,rnd,n=>ok(n)&&!tk.some(x=>x===n||(info[x].unique||x)===(info[n].unique||n)));
  if(b&&!validateTeam([a,b],info).length)return[a,b];}return null;}
