// Capacidades: aplicación de las implementaciones data/abilities_impl.json. Aquí: palabras clave estáticas (App. B).
const IMM={PIN:'PIN',DISARM:'DISARM',EXPOSE:'EXPOSE',STRAIN:'STRAIN'};
export function applyStaticKeywords(u,impls){
  u.keywords=u.keywords||[];u.kwArg=u.kwArg||{};u.immune=u.immune||{};
  for(const im of impls){
    if(!im||!im.impl||im.status!=='auto')continue; // las parciales (con condiciones) las gestiona el intérprete por eventos
    const kws=im.impl.type==='static_keywords'?im.impl.keywords:im.impl.type==='multi'?im.impl.parts.filter(q=>q.type==='static_keywords').flatMap(q=>q.keywords):null;if(!kws)continue;
    for(const {k,arg} of kws){
      if(k==='Immunity'){const st=IMM[String(arg).toUpperCase()];if(st)u.immune[st]=true;continue;}
      if(!u.keywords.includes(k))u.keywords.push(k);
      if(arg!=null&&/^\d+$/.test(arg))u.kwArg[k]=(u.kwArg[k]||0)+Number(arg);
    }
  }
}
// Dados adicionales de la acción de Concentración (App. B): Tirador de primera X (a distancia), Contundencia = Impact X (cuerpo a cuerpo).
// Palabras clave que dependen de la Postura activa (498): impl 'stance_keywords' {stance, keywords:[{k,arg}]}
const sImpls=ab=>ab.impl&&ab.impl.type==='multi'?ab.impl.parts:(ab.impl?[ab.impl]:[]);
export const stanceKwList=u=>{const out=[];if(!u.stance)return out;for(const ab of (u.abilityImpl||[])){if(ab.status!=='auto')continue;for(const i of sImpls(ab))if(i.type==='stance_keywords'&&u.stance.stance===i.stance)out.push(...i.keywords);}return out;};
export const stanceKwArg=(u,kw)=>stanceKwList(u).filter(x=>x.k===kw).reduce((n,x)=>n+(+x.arg||0),0);
export const stanceKwHas=(u,kw)=>stanceKwList(u).some(x=>x.k===kw);
export const focusDice=(u,kind)=>1+(kind==='ranged'?((u.kwArg.Sharpshooter||0)+stanceKwArg(u,'Sharpshooter')):((u.kwArg.Impact||0)+stanceKwArg(u,'Impact')));
